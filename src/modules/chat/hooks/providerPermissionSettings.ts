import { PROVIDER_PERMISSION_PREFERENCE_KEYS } from '@/shared/constants';
import type { LLMProvider, PermissionMode } from '@/shared/types';
import { readUserPreference } from '@/shared/userSettings';

type StoredPermissions = {
  skipPermissions?: unknown;
  permissionMode?: unknown;
};

/** Used by chat provider state to seed the composer from Réglages when a session has no override. */
export function permissionModeFromSettings(provider: LLMProvider): PermissionMode | null {
  const stored = readUserPreference<StoredPermissions>(PROVIDER_PERMISSION_PREFERENCE_KEYS[provider], {});
  if (provider === 'claude' || provider === 'cursor') {
    return stored.skipPermissions === true ? 'bypassPermissions' : null;
  }
  const mode = stored.permissionMode;
  if (mode === 'default' || mode === 'acceptEdits' || mode === 'bypassPermissions' || mode === 'plan') {
    return mode;
  }
  return null;
}
