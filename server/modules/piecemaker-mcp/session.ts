import path from 'node:path';

import type { DispatchSessionContext } from './dispatch.js';
import type { ExecutionProfile } from './profiles.js';

export type UnifiedSessionContext = {
  caseRoot: string;
  profile: ExecutionProfile;
  sessionKey: string | null;
  subagent: string | null;
  chat: string | null;
  turn: string | null;
};

export type UnifiedSessionRequest = {
  caseRoot: string;
  profile: string;
  root?: string;
  sessionKey?: string | null;
  subagent?: string | null;
  chat?: string | null;
  turn?: string | null;
};

export type UnifiedRoleFailure = 'invalid_session_key' | 'wrong_folder' | 'role_mismatch' | 'inactive_session';

export type UnifiedSessionRefusalReason = UnifiedRoleFailure | 'unknown_role' | 'missing_case_root' | 'missing_session_key' | 'subagent_role';

export type UnifiedSessionOutcome =
  | { ok: true; context: UnifiedSessionContext }
  | { ok: false; reason: UnifiedSessionRefusalReason; message: string };

export type UnifiedSessionRefusal = Extract<UnifiedSessionOutcome, { ok: false }>;

export type UnifiedSessionAuthority = {
  verifyUnifiedSessionRole(root: string, sessionKey: string, profile: 'fil' | 'coordinateur', caseRoot?: string): { ok: true } | { ok: false; reason: UnifiedRoleFailure };
};

const UNIFIED_SESSION_ROLES: readonly ExecutionProfile[] = ['dossier', 'fil', 'coordinateur'];
const PRIVILEGED_SESSION_ROLES: readonly ExecutionProfile[] = ['fil', 'coordinateur'];

const ROLE_FAILURE_MESSAGES: Record<UnifiedRoleFailure, string> = {
  invalid_session_key: 'Unknown, expired or replaced session key. Use the key from the current wake or first message.',
  wrong_folder: 'This session key does not allow access to this case folder. Use the key for this folder.',
  role_mismatch: 'The session key does not match the requested profile. Use the correct key for dossier, fil or coordinateur.',
  inactive_session: 'The session for this key has ended. Use an active session.',
};

const textOrNull = (value: unknown): string | null => (typeof value === 'string' && value ? value : null);

export function resolveUnifiedSession(request: UnifiedSessionRequest, authority: UnifiedSessionAuthority): UnifiedSessionOutcome {
  if (!request.caseRoot || !path.isAbsolute(request.caseRoot)) {
    return { ok: false, reason: 'missing_case_root', message: 'The session requires a case folder. Give its absolute path.' };
  }
  if (!(UNIFIED_SESSION_ROLES as readonly string[]).includes(request.profile)) {
    return { ok: false, reason: 'unknown_role', message: `Unknown profile "${request.profile}". Use dossier, fil or coordinateur.` };
  }
  const profile = request.profile as ExecutionProfile;
  const subagent = textOrNull(request.subagent);
  const sessionKey = textOrNull(request.sessionKey);
  if (PRIVILEGED_SESSION_ROLES.includes(profile)) {
    if (subagent) {
      return { ok: false, reason: 'subagent_role', message: `A subagent cannot inherit the ${profile} permissions of its parent. Ask the parent to call the tool.` };
    }
    if (!sessionKey) {
      return { ok: false, reason: 'missing_session_key', message: `The ${profile} profile requires a session key from the coordinator service. Use the key from the wake or the first message.` };
    }
    const verified = authority.verifyUnifiedSessionRole(request.root ?? request.caseRoot, sessionKey, profile as 'fil' | 'coordinateur', request.caseRoot);
    if (!verified.ok) {
      return { ok: false, reason: verified.reason, message: ROLE_FAILURE_MESSAGES[verified.reason] };
    }
  }
  return {
    ok: true,
    context: {
      caseRoot: request.caseRoot,
      profile,
      sessionKey,
      subagent,
      chat: textOrNull(request.chat),
      turn: textOrNull(request.turn),
    },
  };
}

export function unifiedDispatchContext(context: UnifiedSessionContext): DispatchSessionContext {
  return {
    caseRoot: context.caseRoot,
    profile: context.profile,
    subagent: context.subagent,
    chat: context.chat,
    turn: context.turn,
  };
}
