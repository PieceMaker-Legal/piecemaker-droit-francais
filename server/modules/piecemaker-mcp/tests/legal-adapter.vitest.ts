import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { createDispatchSession, createLegalAdapter } from '../index.js';
import { validateLegalArguments } from '../legal-adapter.js';
import type { DispatchOutcome } from '../index.js';

const mockScript = fileURLToPath(new URL('./fake-legal-server.mjs', import.meta.url));
const legifranceDir = fileURLToPath(new URL('../../../piecemaker/vendor/mcp/legifrance', import.meta.url));

const temporaryDirectories: string[] = [];
let savedEnv: Record<string, string | undefined> | null = null;

function useEnv(values: Record<string, string>) {
  savedEnv ??= {};
  for (const [key, value] of Object.entries(values)) {
    if (!(key in savedEnv)) savedEnv[key] = process.env[key];
    process.env[key] = value;
  }
}

function makeTemporaryDirectory(prefix: string) {
  const directory = mkdtempSync(path.join(os.tmpdir(), prefix));
  temporaryDirectories.push(directory);
  return directory;
}

function mockDispatchSession(root: string) {
  return createDispatchSession({ profile: 'dossier', caseRoot: root, legalServerScript: mockScript });
}

const resultOf = (outcome: DispatchOutcome) => {
  if (outcome.refused) throw new Error(outcome.message);
  return outcome.result;
};

const firstText = (result: { content: readonly unknown[] }) => {
  for (const block of result.content) {
    const text = (block as { text?: unknown }).text;
    if (typeof text === 'string') return text;
  }
  return '';
};

const pidsOf = (pidFile: string): number[] =>
  readFileSync(pidFile, 'utf8').trim().split('\n').filter(Boolean).map(Number);

async function expectProcessDead(pid: number, timeoutMs = 5000) {
  const deadline = Date.now() + timeoutMs;
  for (;;) {
    try {
      process.kill(pid, 0);
    } catch {
      return;
    }
    if (Date.now() >= deadline) throw new Error(`Processus ${pid} encore vivant après ${timeoutMs} ms.`);
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
}

function checkRealPython(): { available: true } | { available: false; reason: string } {
  const home = process.env.PIECEMAKER_HOME ?? path.join(os.homedir(), '.piecemaker');
  let config: { pythonPath?: unknown; pythonRuntime?: { kind?: unknown } } = {};
  try {
    config = JSON.parse(readFileSync(path.join(home, 'config.json'), 'utf8'));
  } catch {}
  if (typeof config.pythonPath === 'string' && existsSync(config.pythonPath) && config.pythonRuntime?.kind === 'shared') {
    const probe = spawnSync(config.pythonPath, ['-c', 'import requests, dotenv, truststore'], { timeout: 30_000 });
    return probe.status === 0
      ? { available: true }
      : { available: false, reason: `environnement Python partagé sans les dépendances du serveur (sortie ${String(probe.status)})` };
  }
  const venv = path.join(home, 'mcp-legifrance', '.venv');
  const venvPython = path.join(venv, process.platform === 'win32' ? 'Scripts/python.exe' : 'bin/python');
  try {
    if (!existsSync(venvPython)) return { available: false, reason: 'venv Légifrance absent : le démarrage installerait des paquets' };
    const stamp = readFileSync(path.join(venv, '.requirements.sha256'), 'utf8').trim();
    const digest = createHash('sha256').update(readFileSync(path.join(legifranceDir, 'requirements.txt'))).digest('hex');
    return stamp === digest
      ? { available: true }
      : { available: false, reason: 'venv Légifrance périmé : le démarrage réinstallerait des paquets' };
  } catch {
    return { available: false, reason: 'environnement Python Légifrance non vérifiable' };
  }
}

afterEach(() => {
  if (savedEnv) {
    for (const [key, value] of Object.entries(savedEnv)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    savedEnv = null;
  }
  for (const directory of temporaryDirectories.splice(0)) rmSync(directory, { recursive: true, force: true });
});

it('reports legal argument types and empty schemas without a final period', () => {
  const inputSchema = { properties: {
    query: { type: 'string' }, courts: { type: 'array', items: { type: 'string' } },
    page: { type: 'integer' }, count: { type: 'number', maximum: 10 },
  } };
  expect(validateLegalArguments({ name: 'test', inputSchema }, { query: 1, courts: 'a', page: 1.5, count: 11 })).toEqual({
    ok: false, issues: ['query: must be a string', 'courts: must be an array of strings', 'page: must be a whole number', 'count: must be at most 10'],
  });
  expect(validateLegalArguments({ name: 'test', inputSchema: {} }, { foo: 1 })).toEqual({
    ok: false, issues: ['Unknown parameter: foo. This tool takes no parameters. Call it with {}'],
  });
});

describe('adaptateur Légifrance à démarrage différé', () => {
  it('ne démarre le moteur qu’au premier appel juridique et partage un seul démarrage entre appels concurrents', async () => {
    const directory = makeTemporaryDirectory('pm-legal-differe-');
    const pidFile = path.join(directory, 'pids.txt');
    useEnv({ FAKE_LEGAL_MODE: 'serve', FAKE_LEGAL_PIDFILE: pidFile });
    const session = mockDispatchSession(path.join(directory, 'dossier'));
    try {
      const node = await session.call('read', 'features.Feature.list', {});
      expect(node.refused).toBe(false);
      expect(resultOf(node).isError).not.toBe(true);
      expect(existsSync(pidFile)).toBe(false);

      const pair = await Promise.all([
        session.call('act', 'legal.connexion', { etape: 'client_id' }),
        session.call('act', 'legal.connexion', { etape: 'client_id' }),
      ]);
      for (const outcome of pair) {
        expect(outcome.refused).toBe(false);
        expect(resultOf(outcome).isError).not.toBe(true);
      }
      expect(pidsOf(pidFile)).toHaveLength(1);
    } finally {
      await session.close();
    }
  });

  it('refuse un outil absent de tools/list puis l’exécute après connexion et list_changed', async () => {
    const directory = makeTemporaryDirectory('pm-legal-dispo-');
    const pidFile = path.join(directory, 'pids.txt');
    useEnv({ FAKE_LEGAL_MODE: 'serve', FAKE_LEGAL_PIDFILE: pidFile });
    const session = mockDispatchSession(path.join(directory, 'dossier'));
    try {
      const before = await session.call('read', 'legal.consulter_article', { article_id: 'LEGIARTI0000123456' });
      expect(before).toMatchObject({ refused: true, reason: 'tool_unavailable' });
      expect(before.refused && before.message).toBe(
        'consulter_article is not available. The PISTE connection is not set up or the tool was removed. Use legal.connexion.',
      );

      const connect = await session.call('act', 'legal.connexion', { etape: 'client_id' });
      expect(connect.refused).toBe(false);
      expect(resultOf(connect).isError).not.toBe(true);

      const after = await session.call('read', 'legal.consulter_article', { article_id: 'LEGIARTI0000123456' });
      expect(after.refused).toBe(false);
      expect(firstText(resultOf(after))).toContain('Résultat fictif de consulter_article');
    } finally {
      await session.close();
    }
  });

  it('valide strictement les arguments contre le contrat juridique sans démarrer le moteur', async () => {
    const directory = makeTemporaryDirectory('pm-legal-contrat-');
    const pidFile = path.join(directory, 'pids.txt');
    useEnv({ FAKE_LEGAL_MODE: 'serve', FAKE_LEGAL_PIDFILE: pidFile });
    const session = mockDispatchSession(path.join(directory, 'dossier'));
    try {
      const emptyArticle = await session.call('read', 'legal.consulter_article', { article_id: '' });
      expect(emptyArticle).toMatchObject({ refused: true, reason: 'invalid_arguments' });
      expect(emptyArticle.refused && emptyArticle.message).toBe('Invalid arguments. article_id: must not be empty.');

      const missing = await session.call('act', 'legal.connexion', {});
      expect(missing).toMatchObject({ refused: true, reason: 'invalid_arguments' });
      expect(missing.refused && missing.message).toContain('etape');

      const badEnum = await session.call('act', 'legal.connexion', { etape: 'autre' });
      expect(badEnum).toMatchObject({ refused: true, reason: 'invalid_arguments' });

      const unknown = await session.call('read', 'legal.dictionnaire_juridique', { terme: 'délai', inconnu: 1 });
      expect(unknown).toMatchObject({ refused: true, reason: 'invalid_arguments' });
      expect(unknown.refused && unknown.message).toContain('inconnu');

      const tooBig = await session.call('read', 'legal.Historique_Judiciaire', { text_id: 'JURITEXT0000123456', max_decisions: 61 });
      expect(tooBig).toMatchObject({ refused: true, reason: 'invalid_arguments' });

      const badArray = await session.call('read', 'legal.Search_Jurisprudence', { query: '« résiliation »', juridictions: [] });
      expect(badArray).toMatchObject({ refused: true, reason: 'invalid_arguments' });

      expect(badArray.refused && badArray.message).toBe('Invalid arguments. juridictions: must not be empty.');
      const invalid = await session.call('read', 'legal.Search_Jurisprudence', {
        juridictions: ['invalid'], page_size: 101, page_number: 0, foo: true,
      });
      expect(invalid.refused && invalid.message).toContain('query: required string. Unknown parameter: foo. Parameters: query, juridictions,');
      expect(invalid.refused && invalid.message).toContain('juridictions[0]: must be one of: cassation, appel, premiere_instance, conseil_etat, caa.');
      expect(invalid.refused && invalid.message).toContain('page_size: must be between 1 and 100. page_number: must be at least 1.');

      const reserved = await session.call('read', 'legal.consulter_article', { article_id: 'LEGIARTI0000123456', dossier: '/tmp/ailleurs' });
      expect(reserved).toMatchObject({ refused: true, reason: 'session_parameter' });

      expect(existsSync(pidFile)).toBe(false);
    } finally {
      await session.close();
    }
  });

  it('ferme le processus au délai d’appel, sans rejouer l’appel, puis redémarre proprement', async () => {
    const directory = makeTemporaryDirectory('pm-legal-delai-');
    const pidFile = path.join(directory, 'pids.txt');
    useEnv({ FAKE_LEGAL_MODE: 'slow', FAKE_LEGAL_PIDFILE: pidFile });
    const session = mockDispatchSession(path.join(directory, 'dossier'));
    try {
      const timedOut = await session.call('act', 'legal.connexion', { etape: 'client_id' }, { timeoutMs: 300 });
      expect(timedOut.refused).toBe(false);
      expect(resultOf(timedOut).isError).toBe(true);
      expect(firstText(resultOf(timedOut))).toContain('délai de 300 ms dépassé');
      expect(firstText(resultOf(timedOut))).toContain('n’est pas rejoué');

      const firstPids = pidsOf(pidFile);
      expect(firstPids).toHaveLength(1);
      await expectProcessDead(firstPids[0]);

      await new Promise((resolve) => setTimeout(resolve, 300));
      expect(pidsOf(pidFile)).toHaveLength(1);

      process.env.FAKE_LEGAL_MODE = 'serve';
      const retry = await session.call('act', 'legal.connexion', { etape: 'client_id' });
      expect(retry.refused).toBe(false);
      expect(resultOf(retry).isError).not.toBe(true);
      expect(pidsOf(pidFile)).toHaveLength(2);
    } finally {
      await session.close();
    }
  });

  it('ferme le processus quand le délai expire pendant le démarrage, sans bloquer un appel concurrent', async () => {
    const directory = makeTemporaryDirectory('pm-legal-delai-demarrage-');
    const pidFile = path.join(directory, 'pids.txt');
    useEnv({ FAKE_LEGAL_MODE: 'hang-initialize', FAKE_LEGAL_PIDFILE: pidFile });
    const session = mockDispatchSession(path.join(directory, 'dossier'));
    try {
      const [timedOut, concurrent] = await Promise.all([
        session.call('act', 'legal.connexion', { etape: 'client_id' }, { timeoutMs: 300 }),
        session.call('act', 'legal.connexion', { etape: 'client_id' }, { timeoutMs: 5000 }),
      ]);
      expect(timedOut.refused).toBe(false);
      expect(resultOf(timedOut).isError).toBe(true);
      expect(firstText(resultOf(timedOut))).toContain('délai de 300 ms dépassé');
      expect(firstText(resultOf(timedOut))).toContain('n’est pas rejoué');
      expect(concurrent.refused).toBe(false);
      expect(resultOf(concurrent).isError).toBe(true);

      const pids = pidsOf(pidFile);
      expect(pids).toHaveLength(1);
      await expectProcessDead(pids[0]);

      process.env.FAKE_LEGAL_MODE = 'serve';
      const retry = await session.call('act', 'legal.connexion', { etape: 'client_id' });
      expect(retry.refused).toBe(false);
      expect(resultOf(retry).isError).not.toBe(true);
      expect(pidsOf(pidFile)).toHaveLength(2);
    } finally {
      await session.close();
    }
  });

  it('ferme le processus quand l’annulation survient pendant le démarrage puis repart d’un démarrage neuf', async () => {
    const directory = makeTemporaryDirectory('pm-legal-annulation-demarrage-');
    const pidFile = path.join(directory, 'pids.txt');
    useEnv({ FAKE_LEGAL_MODE: 'hang-initialize', FAKE_LEGAL_PIDFILE: pidFile });
    const session = mockDispatchSession(path.join(directory, 'dossier'));
    try {
      const controller = new AbortController();
      const pending = session.call('act', 'legal.connexion', { etape: 'client_id' }, { signal: controller.signal });
      await vi.waitFor(() => expect(pidsOf(pidFile)).toHaveLength(1), { timeout: 5000 });
      controller.abort();
      const cancelled = await pending;
      expect(cancelled.refused).toBe(false);
      expect(resultOf(cancelled).isError).toBe(true);
      expect(firstText(resultOf(cancelled))).toContain('annulation demandée');
      expect(firstText(resultOf(cancelled))).toContain('n’est pas rejoué');

      const pids = pidsOf(pidFile);
      expect(pids).toHaveLength(1);
      await expectProcessDead(pids[0]);

      process.env.FAKE_LEGAL_MODE = 'serve';
      const retry = await session.call('act', 'legal.connexion', { etape: 'client_id' });
      expect(retry.refused).toBe(false);
      expect(resultOf(retry).isError).not.toBe(true);
      expect(pidsOf(pidFile)).toHaveLength(2);
    } finally {
      await session.close();
    }
  });

  it('ferme le processus à l’annulation et refuse sans démarrer un signal déjà interrompu', async () => {
    const directory = makeTemporaryDirectory('pm-legal-annulation-');
    const pidFile = path.join(directory, 'pids.txt');
    useEnv({ FAKE_LEGAL_MODE: 'hang', FAKE_LEGAL_PIDFILE: pidFile });
    const session = mockDispatchSession(path.join(directory, 'dossier'));
    try {
      const controller = new AbortController();
      const pending = session.call('act', 'legal.connexion', { etape: 'client_id' }, { signal: controller.signal });
      await vi.waitFor(() => expect(pidsOf(pidFile)).toHaveLength(1), { timeout: 5000 });
      controller.abort();
      const cancelled = await pending;
      expect(cancelled.refused).toBe(false);
      expect(resultOf(cancelled).isError).toBe(true);
      expect(firstText(resultOf(cancelled))).toContain('annulation demandée');
      expect(firstText(resultOf(cancelled))).toContain('n’est pas rejoué');

      const pids = pidsOf(pidFile);
      expect(pids).toHaveLength(1);
      await expectProcessDead(pids[0]);

      const aborted = await session.call('read', 'legal.consulter_article', { article_id: 'LEGIARTI0000123456' }, { signal: AbortSignal.abort() });
      expect(aborted.refused).toBe(false);
      expect(resultOf(aborted).isError).toBe(true);
      expect(firstText(resultOf(aborted))).toContain('annulé avant tout envoi');
      expect(pidsOf(pidFile)).toHaveLength(1);
    } finally {
      await session.close();
    }
  });

  it('renvoie isError quand le moteur ne démarre pas, garde les outils Node utilisables et retente un démarrage neuf', async () => {
    const directory = makeTemporaryDirectory('pm-legal-panne-');
    const pidFile = path.join(directory, 'pids.txt');
    useEnv({ FAKE_LEGAL_MODE: 'exit', FAKE_LEGAL_PIDFILE: pidFile });
    const session = mockDispatchSession(path.join(directory, 'dossier'));
    try {
      const failed = await session.call('read', 'legal.consulter_article', { article_id: 'LEGIARTI0000123456' });
      expect(failed.refused).toBe(false);
      expect(resultOf(failed).isError).toBe(true);
      expect(firstText(resultOf(failed))).toContain('Démarrage du moteur Légifrance impossible');
      const deadPids = pidsOf(pidFile);
      expect(deadPids).toHaveLength(1);
      await expectProcessDead(deadPids[0]);

      const node = await session.call('read', 'features.Feature.list', {});
      expect(node.refused).toBe(false);
      expect(resultOf(node).isError).not.toBe(true);

      process.env.FAKE_LEGAL_MODE = 'serve';
      const retry = await session.call('read', 'legal.consulter_article', { article_id: 'LEGIARTI0000123456' });
      expect(retry).toMatchObject({ refused: true, reason: 'tool_unavailable' });
      expect(pidsOf(pidFile)).toHaveLength(2);
    } finally {
      await session.close();
    }
  });

  it('signale la sortie prématurée du moteur pendant un appel et garde les outils Node utilisables', async () => {
    const directory = makeTemporaryDirectory('pm-legal-sortie-');
    const pidFile = path.join(directory, 'pids.txt');
    useEnv({ FAKE_LEGAL_MODE: 'exit-on-call', FAKE_LEGAL_PIDFILE: pidFile });
    const session = mockDispatchSession(path.join(directory, 'dossier'));
    try {
      const crashed = await session.call('act', 'legal.connexion', { etape: 'client_id' });
      expect(crashed.refused).toBe(false);
      expect(resultOf(crashed).isError).toBe(true);
      expect(firstText(resultOf(crashed))).toContain('s’est arrêté pendant connexion');
      const pids = pidsOf(pidFile);
      expect(pids).toHaveLength(1);
      await expectProcessDead(pids[0]);

      const node = await session.call('read', 'features.Feature.list', {});
      expect(node.refused).toBe(false);
      expect(resultOf(node).isError).not.toBe(true);
    } finally {
      await session.close();
    }
  });

  it('ferme le processus à la fermeture de session sans orphelin', async () => {
    const directory = makeTemporaryDirectory('pm-legal-fermeture-');
    const pidFile = path.join(directory, 'pids.txt');
    useEnv({ FAKE_LEGAL_MODE: 'serve', FAKE_LEGAL_PIDFILE: pidFile });
    const session = mockDispatchSession(path.join(directory, 'dossier'));
    await session.call('act', 'legal.connexion', { etape: 'client_id' });
    const pid = pidsOf(pidFile)[0];
    await session.close();
    await expectProcessDead(pid);

    const afterClose = await session.call('read', 'legal.consulter_article', { article_id: 'LEGIARTI0000123456' });
    expect(afterClose).toMatchObject({ refused: true, reason: 'session_closed' });
  });

  it('expose la liste d’outils et la ressource dictionnaire par l’adaptateur', async () => {
    const directory = makeTemporaryDirectory('pm-legal-adaptateur-');
    useEnv({ FAKE_LEGAL_MODE: 'serve', FAKE_LEGAL_PIDFILE: path.join(directory, 'pids.txt') });
    const adapter = createLegalAdapter({ legalServerScript: mockScript });
    try {
      const tools = await adapter.listTools();
      expect(tools).toEqual(['connexion']);
      const dictionnaire = await adapter.readDictionnaire();
      const block = dictionnaire.contents[0] as { uri?: string; mimeType?: string; text?: string };
      expect(block.uri).toBe('resource://dictionnaire-juridique');
      expect(block.mimeType).toBe('text/markdown');
      expect(block.text).toContain('Dictionnaire fictif');
    } finally {
      await adapter.close();
    }
  });
});

describe('échange réel avec le moteur Python', () => {
  const availability = checkRealPython();
  if (!availability.available) console.warn(`Échange réel Légifrance ignoré : ${availability.reason}.`);

  (availability.available ? it : it.skip)('liste seulement connexion sans PISTE et lit le dictionnaire', async () => {
    const directory = makeTemporaryDirectory('pm-legal-reel-');
    const envFile = path.join(directory, 'legifrance.env');
    writeFileSync(envFile, '');
    useEnv({ LEGIFRANCE_ENV_FILE: envFile, LEGIFRANCE_CLIENT_ID_PLUGIN: '', LEGIFRANCE_CLIENT_ID: '', LEGIFRANCE_CLIENT_SECRET_PLUGIN: '', LEGIFRANCE_CLIENT_SECRET: '' });
    const options = { timeoutMs: 60_000 };

    const adapter = createLegalAdapter();
    try {
      const tools = await adapter.listTools(options);
      expect(tools).toEqual(['connexion']);
      const dictionnaire = await adapter.readDictionnaire(options);
      const block = dictionnaire.contents[0] as { mimeType?: string; text?: string };
      expect(block.mimeType).toBe('text/markdown');
      expect((block.text ?? '').length).toBeGreaterThan(100);
    } finally {
      await adapter.close();
    }

    const session = createDispatchSession({ profile: 'dossier', caseRoot: path.join(directory, 'dossier') });
    try {
      const refused = await session.call('read', 'legal.consulter_article', { article_id: 'LEGIARTI000000000000' }, options);
      expect(refused).toMatchObject({ refused: true, reason: 'tool_unavailable' });
    } finally {
      await session.close();
    }
  }, 120_000);
});
