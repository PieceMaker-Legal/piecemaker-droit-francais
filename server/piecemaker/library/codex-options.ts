import path from 'node:path';

import type { CodexOptions } from '@openai/codex-sdk';

import { providerSessions } from '../provider-updates/sessions.js';

export function buildCodexClientOptions(libraryDisabledSkills: unknown, permissionMode?: string): CodexOptions {
  const paths = Array.isArray(libraryDisabledSkills)
    ? libraryDisabledSkills.map((skill) => (skill as { path?: unknown } | null)?.path).filter((file): file is string => typeof file === 'string' && path.isAbsolute(file))
    : [];
  const skills: NonNullable<CodexOptions['config']> = paths.length
    ? { skills: { config: [...new Set(paths)].map((file) => ({ path: file, enabled: false })) } }
    : {};
  const modeConfig: NonNullable<CodexOptions['config']> = permissionMode === 'bypassPermissions'
    ? { sandbox_mode: 'danger-full-access', approval_policy: 'never' }
    : permissionMode === 'plan'
      ? { sandbox_mode: 'read-only', approval_policy: 'never' }
      : permissionMode === 'acceptEdits'
        ? { sandbox_mode: 'workspace-write', approval_policy: 'never' }
        : {};
  const codexPathOverride = providerSessions.current('codex');
  return { ...(codexPathOverride ? { codexPathOverride } : {}), config: { sandbox_workspace_write: { network_access: true }, ...modeConfig, ...skills } };
}
