import { readNativeVibeHistory } from '@/modules/providers/list/mistral/mistral-native-history.js';
import { readVibeMessageTimes } from '@/modules/providers/list/mistral/mistral-message-times.js';
import { isVibePlanMessage } from '@/modules/providers/list/mistral/mistral-plan-messages.js';
import { readLegacyVibeSession, readLegacyVibeSessionOrigin } from '@/modules/providers/list/mistral/mistral-legacy-history.js';
import type { IProviderSessions } from '@/shared/interfaces.js';
import { prepareTranscriptMessages } from '@/shared/message-unification.js';
import type { AnyRecord, FetchHistoryOptions, FetchHistoryResult, NormalizedMessage } from '@/shared/types.js';
import {
  createNormalizedMessage,
  generateMessageId,
  normalizeProviderTimestamp,
  readObjectRecord,
  readOptionalString,
  sliceTailPage,
} from '@/shared/utils.js';

const PROVIDER = 'mistral';

/**
 * Extracts plain text from a Vibe `content` array (`[{ type: 'text', text }]`).
 * Vibe messages can also carry non-text content blocks (tool_use, tool_result);
 * this helper only concatenates the text blocks for display purposes.
 */
const extractContentText = (content: unknown): string => {
  if (typeof content === 'string') {
    return content;
  }

  if (!Array.isArray(content)) {
    return '';
  }

  return content
    .map((block) => {
      const record = readObjectRecord(block);
      if (!record) {
        return '';
      }
      if (readOptionalString(record.type) === 'text') {
        return readOptionalString(record.text) ?? '';
      }
      return '';
    })
    .filter(Boolean)
    .join('\n');
};

/**
 * Extracts tool_use blocks from a Vibe `content` array, if any.
 *
 * Block type confirmed as `tool_use` (not `tool_call`) by a third-party
 * transcript parser for Mistral Vibe's `.jsonl` format (kaizen-cli,
 * modern_jsonl_event.rs): `message.content[].type === 'tool_use' |
 * 'tool_result'`. The live `--output streaming` shape this app has actually
 * observed only reached a `role: 'user'` echo before hitting a 402 error, so
 * whether tool blocks sit under `content` directly or under `message.content`
 * in streaming mode is unconfirmed — this checks both locations.
 */
const extractToolUses = (raw: AnyRecord): AnyRecord[] => {
  const messageRecord = readObjectRecord(raw.message);
  const content = Array.isArray(raw.content) ? raw.content : messageRecord?.content;
  if (!Array.isArray(content)) {
    return [];
  }

  return content
    .map((block) => readObjectRecord(block))
    .filter((record): record is AnyRecord => Boolean(record) && readOptionalString(record?.type) === 'tool_use');
};

/**
 * Extracts tool_result blocks from a Vibe `content` array, if any.
 * See `extractToolUses` for the source of the `tool_result` type name and
 * the `content` vs `message.content` uncertainty.
 */
const extractToolResults = (raw: AnyRecord): AnyRecord[] => {
  const messageRecord = readObjectRecord(raw.message);
  const content = Array.isArray(raw.content) ? raw.content : messageRecord?.content;
  if (!Array.isArray(content)) {
    return [];
  }

  return content
    .map((block) => readObjectRecord(block))
    .filter((record): record is AnyRecord => Boolean(record) && readOptionalString(record?.type) === 'tool_result');
};

const formatToolContent = (value: unknown): string => {
  if (value === undefined || value === null) {
    return '';
  }
  if (typeof value === 'string') {
    return value;
  }
  try {
    return JSON.stringify(value, null, 2);
  } catch {
    return String(value);
  }
};

const parseToolArguments = (value: unknown): unknown => {
  if (typeof value !== 'string') return value ?? {};
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

const normalizeVibeLog = (records: AnyRecord[], sessionId: string, startTime: string, times: Record<string, string>): NormalizedMessage[] => {
  const messages: NormalizedMessage[] = [];
  const toolUses = new Map<string, NormalizedMessage>();
  let lastKnownTime = startTime;
  const timeOf = (id: string | undefined): string => {
    if (id && times[id]) lastKnownTime = normalizeProviderTimestamp(times[id]);
    return lastKnownTime;
  };
  records.forEach((record, index) => {
    if (record.injected === true) return;
    const role = readOptionalString(record.role);
    const baseId = readOptionalString(record.message_id) ?? `mistral_history_${index}`;
    const base = { sessionId, provider: PROVIDER } as const;
    if (role === 'user') {
      const content = extractContentText(record.content);
      if (content.trim()) messages.push(createNormalizedMessage({ ...base, timestamp: timeOf(baseId), id: baseId, kind: 'text', role: 'user', content }));
      return;
    }
    if (role === 'assistant') {
      const reasoning = readOptionalString(record.reasoning_content);
      const reasoningId = readOptionalString(record.reasoning_message_id);
      if (reasoning?.trim()) {
        messages.push(createNormalizedMessage({ ...base, timestamp: timeOf(reasoningId), id: reasoningId ?? `${baseId}_reasoning`, kind: 'thinking', content: reasoning }));
      }
      for (const call of Array.isArray(record.tool_calls) ? record.tool_calls : []) {
        const callRecord = readObjectRecord(call);
        const fn = readObjectRecord(callRecord?.function);
        const toolId = readOptionalString(callRecord?.id) ?? `${baseId}_tool_${toolUses.size}`;
        const toolUse = createNormalizedMessage({
          ...base,
          timestamp: timeOf(toolId),
          id: `${baseId}_${toolId}`,
          kind: 'tool_use',
          toolName: readOptionalString(fn?.name) ?? 'Tool',
          toolInput: parseToolArguments(fn?.arguments),
          toolId,
        });
        toolUses.set(toolId, toolUse);
        messages.push(toolUse);
      }
      const content = extractContentText(record.content);
      if (content.trim()) messages.push(createNormalizedMessage({ ...base, timestamp: timeOf(baseId), id: baseId, kind: 'text', role: 'assistant', content }));
      return;
    }
    if (role === 'tool') {
      const toolUse = toolUses.get(readOptionalString(record.tool_call_id) ?? '');
      if (!toolUse) return;
      const content = formatToolContent(record.content);
      toolUse.toolResult = { content, isError: content.trimStart().startsWith('<tool_error>') };
    }
  });
  return messages;
};

export class MistralSessionsProvider implements IProviderSessions {
  /**
   * Normalizes live `vibe -p ... --output streaming` NDJSON events into
   * frontend messages.
   *
   * Confirmed event shape (Vibe CLI, streaming output mode, from a live run):
   * {
   *   id, sessionId, turnId, createdAt, updatedAt,
   *   generationStatus: 'completed' | 'in_progress' | ...,
   *   type: 'message',
   *   role: 'user' | 'assistant' | 'tool',
   *   content: [{ type: 'text', text } | ...],
   *   source: 'turn_start' | ...,
   * }
   *
   * Only the `role: 'user'` echo with a `text` block has actually been
   * observed; the run hit a billing error before an assistant turn or any
   * tool call arrived. Tool block type names (`tool_use`/`tool_result`) are
   * carried over from Vibe's on-disk `.jsonl` transcript format via a
   * third-party parser (kaizen-cli), not from a confirmed streaming-mode
   * sample — see `extractToolUses` for detail.
   */
  normalizeMessage(rawMessage: unknown, sessionId: string | null): NormalizedMessage[] {
    const raw = readObjectRecord(rawMessage);
    if (!raw) {
      return [];
    }

    const eventSessionId = readOptionalString(raw.sessionId) ?? sessionId;
    const timestamp = normalizeProviderTimestamp(raw.updatedAt ?? raw.createdAt);
    const baseId = readOptionalString(raw.id) ?? generateMessageId('mistral');
    const role = readOptionalString(raw.role);
    const type = readOptionalString(raw.type);

    // Vibe echoes the user's own turn_start message back on stdout; the client
    // already renders an optimistic bubble for what it sent, so this must not
    // be re-emitted as a message.
    if (role === 'user') {
      return [];
    }

    if (type === 'callback') {
      const detail = readObjectRecord(raw.detail);
      if (readOptionalString(detail?.kind) !== 'approval') return [];
      const effect = readObjectRecord(detail?.effect);
      const action = readOptionalString(readObjectRecord(effect?.display)?.summary) ?? readOptionalString(effect?.toolName) ?? 'une action';
      return [createNormalizedMessage({
        id: baseId,
        sessionId: eventSessionId,
        timestamp,
        provider: PROVIDER,
        kind: 'error',
        content: `Mistral a demandé l’autorisation pour « ${action} ». La demande a été refusée : en mode normal, PieceMaker ne peut pas encore l’accorder. Pour l’autoriser, relancez la demande en mode « Contourner les permissions ».`,
      })];
    }

    if (type === 'effect') {
      const detail = readObjectRecord(raw.detail);
      const state = readObjectRecord(raw.state);
      const toolName = readOptionalString(detail?.toolName);
      if (!toolName || !state) return [];
      const status = readOptionalString(state.status);
      const terminal = ['completed', 'failed', 'cancelled', 'skipped'].includes(status ?? '');
      const error = readObjectRecord(state.error);
      return [createNormalizedMessage({
        id: baseId,
        sessionId: eventSessionId,
        timestamp,
        provider: PROVIDER,
        kind: 'tool_use',
        toolName,
        toolInput: detail?.input ?? {},
        toolId: baseId,
        ...(terminal ? { toolResult: {
          content: readOptionalString(state.outputText) || readOptionalString(error?.message) || readOptionalString(state.reason) || formatToolContent(state.output),
          isError: status !== 'completed',
        } } : {}),
      })];
    }

    if (type !== 'message') {
      return [];
    }

    const messages: NormalizedMessage[] = [];

    const toolUses = extractToolUses(raw);
    const toolResults = extractToolResults(raw);

    for (const toolUse of toolUses) {
      const toolId = readOptionalString(toolUse.id) ?? readOptionalString(toolUse.callId) ?? readOptionalString(toolUse.tool_use_id) ?? `${baseId}_tool`;
      messages.push(createNormalizedMessage({
        id: `${baseId}_${toolId}`,
        sessionId: eventSessionId,
        timestamp,
        provider: PROVIDER,
        kind: 'tool_use',
        toolName: readOptionalString(toolUse.name) ?? readOptionalString(toolUse.tool) ?? 'Tool',
        toolInput: toolUse.input ?? toolUse.arguments ?? {},
        toolId,
      }));
    }

    for (const toolResult of toolResults) {
      const toolId = readOptionalString(toolResult.id) ?? readOptionalString(toolResult.callId) ?? `${baseId}_tool`;
      messages.push(createNormalizedMessage({
        id: `${baseId}_${toolId}_result`,
        sessionId: eventSessionId,
        timestamp,
        provider: PROVIDER,
        kind: 'tool_use',
        toolName: readOptionalString(toolResult.name) ?? readOptionalString(toolResult.tool) ?? 'Tool',
        toolInput: {},
        toolId,
        toolResult: {
          content: formatToolContent(toolResult.output ?? toolResult.content ?? toolResult.error),
          isError: Boolean(toolResult.error) || readOptionalString(toolResult.status) === 'error',
        },
      }));
    }

    const text = extractContentText(raw.content ?? readObjectRecord(raw.message)?.content);
    if (text.trim()) {
      const planning = role === 'assistant' && isVibePlanMessage(eventSessionId, baseId);
      messages.push(createNormalizedMessage({
        id: baseId,
        sessionId: eventSessionId,
        timestamp,
        provider: PROVIDER,
        ...(planning ? {
          kind: 'tool_use',
          toolName: 'ExitPlanMode',
          toolId: baseId,
          toolInput: { plan: text },
          toolResult: { content: '', isError: false },
        } : { kind: 'stream_delta', content: text }),
      }));
    }

    return messages;
  }

  async fetchHistory(
    sessionId: string,
    options: FetchHistoryOptions = {},
  ): Promise<FetchHistoryResult> {
    const { limit = null, offset = 0 } = options;
    const vibeSessionId = options.providerSessionId ?? sessionId;
    const directLog = await readLegacyVibeSession(vibeSessionId);
    const importedLog = directLog ? null : await readLegacyVibeSessionOrigin(vibeSessionId);
    const log = directLog ?? importedLog;
    const normalized = log
      ? normalizeVibeLog(log.records, sessionId, normalizeProviderTimestamp(log.startTime), readVibeMessageTimes(log.sessionId))
      : [];
    const native = await readNativeVibeHistory(vibeSessionId);
    const streamed = (native ?? []).flatMap((record) => {
      if (importedLog && typeof record.id === 'string' && /^imported-\d+$/.test(record.id)) return [];
      if (record.role === 'user') {
        const content = extractContentText(record.content);
        return content.trim() ? [createNormalizedMessage({
          sessionId, provider: PROVIDER, id: String(record.id), kind: 'text', role: 'user', content,
          timestamp: normalizeProviderTimestamp(record.createdAt),
        })] : [];
      }
      return this.normalizeMessage({ ...record, sessionId: vibeSessionId }, sessionId).map((message) => createNormalizedMessage({
        ...message,
        sessionId,
        ...(message.kind === 'stream_delta' ? { kind: 'text', role: 'assistant' } : {}),
      }));
    });
    const combined = new Map(normalized.map((message) => [message.id, message]));
    for (const message of streamed) combined.set(message.id, message);
    const transcript = prepareTranscriptMessages([...combined.values()]);
    const normalizedOffset = Math.max(0, offset);
    const normalizedLimit = limit === null ? null : Math.max(0, limit);
    const { page, hasMore } = sliceTailPage(transcript, normalizedLimit, normalizedOffset);
    return { messages: page, total: transcript.length, hasMore, offset: normalizedOffset, limit: normalizedLimit };
  }

  getProviderId(): string {
    return PROVIDER;
  }
}
