import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { StringDecoder } from 'node:string_decoder';

import crossSpawn from 'cross-spawn';

import { recordLegacyVibeSessionOrigin } from '@/modules/providers/list/mistral/mistral-legacy-history.js';
import { recordVibeMessageTime } from '@/modules/providers/list/mistral/mistral-message-times.js';
import { readPlanCommand } from '@/modules/providers/list/mistral/mistral-plan-command.js';
import { recordVibePlanMessage } from '@/modules/providers/list/mistral/mistral-plan-messages.js';
import { buildVibeModelsEnvironment } from '@/modules/providers/list/mistral/mistral-vibe-models.js';
import { notifyRunFailed, notifyRunStopped } from '@/modules/notifications/index.js';
import type { IProviderRuntime } from '@/shared/interfaces.js';
import type { AnyRecord, ProviderRuntimeContext, ProviderRuntimeWriter } from '@/shared/types.js';
import { createCompleteMessage, createNormalizedMessage, flattenPromptForWindowsShell } from '@/shared/utils.js';
import { isVibeInstalled, resolveVibeExecutable } from '@/shared/vibe-cli.js';

const require = createRequire(import.meta.url);
const TOML = require('@iarna/toml') as { parse(value: string): Record<string, unknown> };

// cross-spawn resolves .cmd shims/PATHEXT on Windows and delegates to
// child_process.spawn everywhere else.
const spawnFunction = crossSpawn;

const activeMistralProcesses = new Map<string, ReturnType<typeof spawnFunction> & { aborted?: boolean; sessionId?: string }>();

type RunNotificationInput = {
  userId: string | number | null;
  provider: string;
  sessionId?: string | null;
  sessionName?: string | null;
  stopReason?: string;
  error?: unknown;
};

// The notification orchestrator remains a JavaScript module. Its inferred
// default-parameter types are narrower than its runtime contract, so expose
// the actual provider-facing shape at this TypeScript boundary.
const notifyRunStoppedForProvider = notifyRunStopped as unknown as (input: RunNotificationInput) => void;
const notifyRunFailedForProvider = notifyRunFailed as unknown as (input: RunNotificationInput) => void;

let enabledSkillsWarned = false;

type VibeLaunchCommand = (executable: string) => { executable: string; args: string[] };

let vibeLaunchCommand: VibeLaunchCommand = (executable) => ({ executable, args: [] });

export function setVibeLaunchCommand(build: VibeLaunchCommand): void {
  vibeLaunchCommand = build;
}

type VibeUserEnvironment = (userId: string | number | null | undefined) => Record<string, string>;

let vibeUserEnvironment: VibeUserEnvironment = () => ({});

/**
 * Extra environment for one user's Vibe runs, such as the Mistral key that
 * PieceMaker's own sign-in stored for that user.
 */
export function setVibeUserEnvironment(build: VibeUserEnvironment): void {
  vibeUserEnvironment = build;
}

// Model ids of the former SDK runtime, still selected in older sessions.
const VIBE_ALIAS_BY_MODEL_ID: Record<string, string> = {
  'mistral-medium-latest': 'mistral-medium-3.5',
  'mistral-small-latest': 'mistral-small',
  'mistral-large-latest': 'mistral-large-4',
};

export function vibeModelAlias(model: string | null | undefined): string | undefined {
  if (!model || model === 'default') return undefined;
  return VIBE_ALIAS_BY_MODEL_ID[model] ?? model;
}

export function resolveVibeHome(): string {
  const home = process.env.VIBE_HOME?.trim();
  return home ? path.resolve(home.replace(/^~(?=$|[\\/])/, os.homedir())) : path.join(os.homedir(), '.vibe');
}

export function vibeUserConfigEnablesSkills(): boolean {
  try {
    const enabled = TOML.parse(fs.readFileSync(path.join(resolveVibeHome(), 'config.toml'), 'utf8')).enabled_skills;
    return Array.isArray(enabled) && enabled.length > 0;
  } catch {
    return false;
  }
}

export function isReplayedVibeHistoryEntry(record: unknown): boolean {
  return typeof record === 'object' && record !== null && 'turnId' in record && (record as { turnId: unknown }).turnId === null;
}

function escapeVibeGlob(name: string): string {
  return name.replace(/[[*?]/g, (char) => `[${char}]`);
}

export function buildVibeDisabledSkills(libraryDisabledSkills: unknown, inherited: string | undefined): string | undefined {
  if (!Array.isArray(libraryDisabledSkills)) return undefined;
  const seen = new Set<string>();
  const patterns: string[] = [];
  for (const skill of libraryDisabledSkills) {
    const name = typeof (skill as { name?: unknown } | null)?.name === 'string' ? (skill as { name: string }).name.trim() : '';
    if (!name || seen.has(name.toLowerCase())) continue;
    seen.add(name.toLowerCase());
    const pattern = escapeVibeGlob(name);
    patterns.push(/^re:/i.test(pattern) ? `[${pattern[0]}]${pattern.slice(1)}` : pattern);
  }
  if (!patterns.length) return undefined;
  let previous: string[] = [];
  if (inherited?.trim()) {
    try {
      const parsed: unknown = JSON.parse(inherited);
      if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === 'string')) return undefined;
      previous = parsed;
    } catch {
      return undefined;
    }
  }
  return JSON.stringify([...previous, ...patterns]);
}

function resolveMistralPermissionOptions(permissionMode: string | undefined): { args: string[] } {
  switch (permissionMode) {
    case 'plan':
      return { args: ['--agent', 'ask', '--enabled-tools', 'read_file', '--enabled-tools', 'grep', '--enabled-tools', 'skill'] };
    case 'bypassPermissions':
      return { args: ['--auto-approve'] };
    case 'acceptEdits':
      return { args: ['--agent', 'accept-edits'] };
    default:
      return { args: ['--agent', 'ask'] };
  }
}

function resolveMistralEffort(
  model: string | undefined,
  effort: string | undefined,
  modelsDefinition: { OPTIONS?: { value: string; effort?: { values?: { value: string }[] } }[] } | null | undefined,
): string | undefined {
  const selectedModel = modelsDefinition?.OPTIONS?.find((option) => option.value === model);
  const allowedEfforts = selectedModel?.effort?.values?.map((value) => value.value) || [];
  return typeof effort === 'string' && effort !== 'default' && allowedEfforts.includes(effort)
    ? effort
    : undefined;
}

export class MistralProviderRuntime implements IProviderRuntime {
  /**
   * Checks whether the Vibe CLI (`vibe`) is available on this host.
   *
   * Note: Vibe is the conversational/coding-agent binary that actually runs
   * chat turns. It is distinct from the `mistral` CLI, which only manages
   * account identity (`mistral login`/`whoami`) and has no chat runtime of
   * its own.
   */
  private checkInstalled(): boolean {
    return isVibeInstalled();
  }

  async run(
    command: string,
    options: AnyRecord,
    writer: ProviderRuntimeWriter,
    context: ProviderRuntimeContext,
  ): Promise<unknown> {
    return spawnVibe(command, options, writer, context, () => this.checkInstalled());
  }

  async abort(sessionId: string): Promise<boolean> {
    return abortMistralSession(sessionId);
  }
}

/**
 * Executes one Vibe CLI turn in programmatic streaming mode.
 *
 * Command shape (confirmed via `vibe --help` and a live run):
 *   vibe -p "<prompt>" --output streaming --trust [--resume <id> | --continue]
 *        [--workdir <dir>] [--agent <name>] [--auto-approve]
 *        [--max-turns N] [--max-price DOLLARS] [--max-tokens N]
 *
 * `--output streaming` emits one newline-delimited JSON object per message,
 * shaped like:
 *   { id, sessionId, turnId, createdAt, updatedAt, generationStatus,
 *     type: 'message', role, content: [{ type: 'text', text } | ...], source }
 *
 * Vibe has no SDK; every run is a CLI subprocess, and there is no separate
 * MCP/session-service layer to configure beyond the CLI's own `~/.vibe`
 * config and `vibe mcp` commands (out of scope for this first implementation).
 */
async function spawnVibe(
  command: string,
  options: AnyRecord,
  ws: ProviderRuntimeWriter,
  context: ProviderRuntimeContext,
  isInstalledSync: () => boolean,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const {
      sessionId,
      projectPath,
      cwd,
      model,
      effort,
      sessionSummary,
      permissionMode,
      maxTurns,
      maxPrice,
      maxTokens,
      libraryDisabledSkills,
      vibeEnvironment,
    } = options as {
      sessionId?: string;
      projectPath?: string;
      cwd?: string;
      model?: string;
      effort?: string;
      sessionSummary?: string;
      permissionMode?: string;
      maxTurns?: number;
      maxPrice?: number;
      maxTokens?: number;
      libraryDisabledSkills?: unknown;
      vibeEnvironment?: Record<string, string>;
    };

    // Callers pass the stable app session id; Vibe resumes with the
    // provider-native session id recorded on the session row.
    const storedSessionId = context.resolveProviderSessionId(sessionId);
    const providerSessionId = storedSessionId === sessionId ? null : storedSessionId;
    const workingDir = cwd || projectPath || process.cwd();
    const planCommand = readPlanCommand(command?.trim() || '');
    const planning = planCommand.plan || permissionMode === 'plan';
    // Process-map key: the app session id when the caller supplied one, so
    // abort-by-app-id always works even before Vibe reports its own id.
    const processKey = sessionId || Date.now().toString();
    let capturedSessionId = providerSessionId;
    let sessionCreatedSent = false;
    let sessionOriginWrite = Promise.resolve();
    let stdoutLineBuffer = '';
    let terminalNotificationSent = false;
    let vibeProcess: (ReturnType<typeof spawnFunction> & { aborted?: boolean; sessionId?: string }) | null = null;
    // Unified lifecycle contract: exactly one terminal `complete` per run
    // (close and error handlers can both fire for spawn failures).
    let completeSent = false;
    let planResponse: unknown;

    const notifyTerminalState = ({ code = null, error = null }: { code?: number | null; error?: unknown } = {}) => {
      if (terminalNotificationSent) {
        return;
      }
      terminalNotificationSent = true;
      const finalSessionId = sessionId || capturedSessionId || processKey;

      if (code === 0 && !error) {
        notifyRunStoppedForProvider({
          userId: ws?.userId || null,
          provider: 'mistral',
          sessionId: finalSessionId,
          sessionName: sessionSummary,
          stopReason: 'completed',
        });
        return;
      }

      notifyRunFailedForProvider({
        userId: ws?.userId || null,
        provider: 'mistral',
        sessionId: finalSessionId,
        sessionName: sessionSummary,
        error: error || `Vibe CLI exited with code ${code}`,
      });
    };

    const registerSession = (nextSessionId: string | null | undefined) => {
      if (!nextSessionId || capturedSessionId === nextSessionId) {
        return;
      }

      if (providerSessionId) {
        sessionOriginWrite = recordLegacyVibeSessionOrigin(nextSessionId, providerSessionId).catch(() => {
          console.error('[Mistral] Impossible de conserver la référence de l’historique précédent.');
        });
      }
      capturedSessionId = nextSessionId;
      // Legacy/direct callers without an app session id re-key the process
      // under the provider-native id once it is known.
      if (!sessionId && processKey !== capturedSessionId && vibeProcess) {
        activeMistralProcesses.delete(processKey);
        activeMistralProcesses.set(capturedSessionId, vibeProcess);
      }
      if (vibeProcess) {
        vibeProcess.sessionId = capturedSessionId;
      }

      if (ws.setSessionId && typeof ws.setSessionId === 'function') {
        ws.setSessionId(capturedSessionId);
      }

      if (!providerSessionId && !sessionCreatedSent) {
        sessionCreatedSent = true;
        ws.send(createNormalizedMessage({
          kind: 'session_created',
          newSessionId: capturedSessionId,
          sessionId: capturedSessionId,
          provider: 'mistral',
        }));
      }
    };

    const processVibeOutputLine = (line: string) => {
      if (!line || !line.trim()) {
        return;
      }

      let response: unknown;
      try {
        response = JSON.parse(line);
      } catch {
        // Vibe's text-mode fallback (or stray non-JSON stdout) — surface it
        // as a raw delta rather than dropping it silently.
        ws.send(createNormalizedMessage({
          kind: 'stream_delta',
          content: line,
          sessionId: capturedSessionId || sessionId || null,
          provider: 'mistral',
        }));
        return;
      }

      try {
        const record = response as { sessionId?: string } | null;
        registerSession(record?.sessionId ?? null);
        recordVibeMessageTime(response);
        const streamed = response as { type?: string; id?: string; createdAt?: number; content?: string };
        if (streamed?.type === 'piecemaker_reasoning') {
          ws.send(createNormalizedMessage({
            id: streamed.id,
            kind: 'thinking',
            content: streamed.content ?? '',
            timestamp: new Date(streamed.createdAt!).toISOString(),
            sessionId: capturedSessionId || sessionId || null,
            provider: 'mistral',
          }));
          return;
        }
        if (streamed?.type === 'piecemaker_text_delta' || streamed?.type === 'piecemaker_text_end') {
          ws.send(createNormalizedMessage({
            kind: streamed.type === 'piecemaker_text_delta' ? 'stream_delta' : 'stream_end',
            content: streamed.content ?? '',
            sessionId: capturedSessionId || sessionId || null,
            provider: 'mistral',
          }));
          return;
        }
        if (providerSessionId && isReplayedVibeHistoryEntry(response)) {
          return;
        }
        const normalized = context.normalizeMessage(response, capturedSessionId || sessionId || null);
        for (const msg of normalized) {
          if (planning && msg.kind === 'stream_delta') {
            planResponse = response;
            continue;
          }
          ws.send(msg);
        }
      } catch (error) {
        const errorContent = error instanceof Error ? error.message : String(error);
        console.error('[Mistral] Failed to process JSON output:', errorContent);
        ws.send(createNormalizedMessage({
          kind: 'error',
          content: errorContent,
          sessionId: capturedSessionId || sessionId || null,
          provider: 'mistral',
        }));
      }
    };

    void context.resolveResumeModel(sessionId, model).then(async (requestedModel) => {
      const resolvedModel = vibeModelAlias(requestedModel);
      let effortModels = null;
      try {
        effortModels = await context.getProviderModels();
      } catch (error) {
        console.warn('[Mistral] Unable to load provider models for effort validation:', error);
      }

      const resolvedEffort = resolveMistralEffort(resolvedModel, effort, effortModels);
      const permissionOptions = resolveMistralPermissionOptions(planCommand.plan ? 'plan' : permissionMode);

      const args: string[] = ['--output', 'streaming', '--trust'];

      if (providerSessionId) {
        args.push('--resume', providerSessionId);
      }

      args.push('--workdir', workingDir);
      args.push(...permissionOptions.args);

      if (resolvedModel) {
        // Vibe resolves the active model from its own config/profile system
        // rather than a CLI flag; VIBE_ACTIVE_MODEL is the documented env-var
        // override (see `vibe --help`, "Environment variables").
      }

      if (typeof maxTurns === 'number' && Number.isFinite(maxTurns)) {
        args.push('--max-turns', String(maxTurns));
      }
      if (typeof maxPrice === 'number' && Number.isFinite(maxPrice)) {
        args.push('--max-price', String(maxPrice));
      }
      if (typeof maxTokens === 'number' && Number.isFinite(maxTokens)) {
        args.push('--max-tokens', String(maxTokens));
      }

      const promptText = flattenPromptForWindowsShell(planning
        ? `Mode plan PieceMaker : analyse la demande et propose un plan, puis attends le prochain message. Utilise uniquement les outils de lecture disponibles. Ne modifie aucun fichier et n’exécute aucune commande.\n\n${planCommand.prompt}`
        : planCommand.prompt);
      // `-p` takes the prompt as its own value; Vibe also accepts it as a
      // trailing positional, but the explicit flag form is unambiguous.
      args.push('-p', promptText);

      const env: NodeJS.ProcessEnv = { ...process.env, PYTHONIOENCODING: 'utf-8', ...vibeUserEnvironment(ws?.userId) };
      if (resolvedModel) {
        env.VIBE_ACTIVE_MODEL = resolvedModel;
      }
      env.PIECEMAKER_DOSSIER = workingDir;
      if (providerSessionId) env.VIBE_CLI = 'python';
      Object.assign(env, vibeEnvironment);
      env.VIBE_MODELS = buildVibeModelsEnvironment(resolvedModel ?? undefined, resolvedEffort);
      const disabledSkills = buildVibeDisabledSkills(libraryDisabledSkills, process.env.VIBE_DISABLED_SKILLS);
      if (disabledSkills) {
        if (vibeUserConfigEnablesSkills()) {
          if (!enabledSkillsWarned) {
            enabledSkillsWarned = true;
            console.warn('[Mistral] enabled_skills est défini dans la config Vibe : les skills désactivés dans un dossier ne peuvent pas être masqués.');
          }
        } else {
          env.VIBE_DISABLED_SKILLS = disabledSkills;
        }
      }

      const streamingCommand = vibeLaunchCommand(resolveVibeExecutable());
      vibeProcess = spawnFunction(streamingCommand.executable, [...streamingCommand.args, ...args], {
        cwd: workingDir,
        stdio: ['ignore', 'pipe', 'pipe'],
        env,
      });

      activeMistralProcesses.set(processKey, vibeProcess);
      vibeProcess.sessionId = processKey;

      const stdoutDecoder = new StringDecoder('utf8');
      vibeProcess.stdout?.on('data', (data: Buffer) => {
        stdoutLineBuffer += stdoutDecoder.write(data);
        const completeLines = stdoutLineBuffer.split(/\r?\n/);
        stdoutLineBuffer = completeLines.pop() || '';

        completeLines.forEach((line) => {
          processVibeOutputLine(line.trim());
        });
      });

      let stderrBuffer = '';
      vibeProcess.stderr?.on('data', (data: Buffer) => {
        stderrBuffer += data.toString();
      });

      vibeProcess.on('close', async (code) => {
        stdoutLineBuffer += stdoutDecoder.end();
        const finalSessionId = sessionId || capturedSessionId || processKey;
        activeMistralProcesses.delete(finalSessionId);
        activeMistralProcesses.delete(processKey);

        if (stdoutLineBuffer.trim()) {
          processVibeOutputLine(stdoutLineBuffer.trim());
          stdoutLineBuffer = '';
        }

        await sessionOriginWrite;

        if (code === 0) {
          if (planning && planResponse && !vibeProcess?.aborted) {
            recordVibePlanMessage(planResponse);
            for (const message of context.normalizeMessage(planResponse, capturedSessionId || sessionId || null)) ws.send(message);
          }
          if (!completeSent && !vibeProcess?.aborted) {
            completeSent = true;
            ws.send(createCompleteMessage({ provider: 'mistral', sessionId: finalSessionId, exitCode: code }));
          }
          notifyTerminalState({ code });
          resolve();
          return;
        }

        // Non-zero exit: surface stderr (Vibe writes API/auth/payment errors
        // there — e.g. 402 Payment Required — as plain text, not JSON).
        if (!vibeProcess?.aborted) {
          const installed = code === 127 || code === null ? isInstalledSync() : true;
          const errorContent = !installed
            ? 'Mistral Vibe CLI is not installed. Install it with: curl -LsSf https://mistral.ai/vibe/install.sh | bash'
            : (stderrBuffer.trim() || `Vibe CLI exited with code ${code}`);

          ws.send(createNormalizedMessage({
            kind: 'error',
            content: errorContent,
            sessionId: capturedSessionId || sessionId || null,
            provider: 'mistral',
          }));

          if (!completeSent) {
            completeSent = true;
            ws.send(createCompleteMessage({ provider: 'mistral', sessionId: finalSessionId, exitCode: code ?? 1 }));
          }
        }

        notifyTerminalState({ code });
        reject(new Error(code === null ? 'Vibe CLI process was terminated' : `Vibe CLI exited with code ${code}`));
      });

      vibeProcess.on('error', async (error) => {
        const finalSessionId = sessionId || capturedSessionId || processKey;
        activeMistralProcesses.delete(finalSessionId);
        activeMistralProcesses.delete(processKey);

        const installed = isInstalledSync();
        const errorContent = !installed
          ? 'Mistral Vibe CLI is not installed. Install it with: curl -LsSf https://mistral.ai/vibe/install.sh | bash'
          : error.message;

        ws.send(createNormalizedMessage({
          kind: 'error',
          content: errorContent,
          sessionId: finalSessionId,
          provider: 'mistral',
        }));
        if (!completeSent && !vibeProcess?.aborted) {
          completeSent = true;
          ws.send(createCompleteMessage({ provider: 'mistral', sessionId: finalSessionId, exitCode: 1 }));
        }
        notifyTerminalState({ error });
        reject(error);
      });
    }).catch((error: unknown) => {
      const finalSessionId = sessionId || capturedSessionId || processKey;
      activeMistralProcesses.delete(processKey);
      console.error('[Mistral] Vibe n’a pas pu démarrer :', error);
      ws.send(createNormalizedMessage({
        kind: 'error',
        content: `Mistral Vibe n’a pas pu démarrer : ${error instanceof Error ? error.message : String(error)}`,
        sessionId: finalSessionId,
        provider: 'mistral',
      }));
      if (!completeSent) {
        completeSent = true;
        ws.send(createCompleteMessage({ provider: 'mistral', sessionId: finalSessionId, exitCode: 1 }));
      }
      notifyTerminalState({ error });
      reject(error);
    });
  });
}

function abortMistralSession(sessionId: string): boolean {
  const proc = activeMistralProcesses.get(sessionId);
  if (!proc) {
    return false;
  }

  // The abort handler sends the terminal complete (aborted: true); flag the
  // process so its close handler does not emit a second one.
  proc.aborted = true;
  proc.kill('SIGTERM');
  activeMistralProcesses.delete(sessionId);
  return true;
}

export const mistralRuntime = new MistralProviderRuntime();
