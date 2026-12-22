import assert from 'node:assert/strict';

import { afterEach, beforeEach, test } from 'vitest';

import { permissionModeFromSettings } from '@/modules/chat/hooks/providerPermissionSettings';
import { resetUserPreferences, writeUserPreference } from '@/shared/userSettings';

beforeEach(() => {
  resetUserPreferences();
  localStorage.clear();
});

afterEach(() => {
  resetUserPreferences();
  localStorage.clear();
});

test('Claude and Cursor map skipPermissions onto bypassPermissions', () => {
  writeUserPreference('claudePermissions', { skipPermissions: true });
  writeUserPreference('cursorPermissions', { skipPermissions: true });
  assert.equal(permissionModeFromSettings('claude'), 'bypassPermissions');
  assert.equal(permissionModeFromSettings('cursor'), 'bypassPermissions');
});

test('Codex and Mistral read the stored permissionMode', () => {
  writeUserPreference('codexPermissions', { permissionMode: 'bypassPermissions' });
  writeUserPreference('mistralPermissions', { permissionMode: 'acceptEdits' });
  assert.equal(permissionModeFromSettings('codex'), 'bypassPermissions');
  assert.equal(permissionModeFromSettings('mistral'), 'acceptEdits');
});

test('unset provider settings do not invent a mode', () => {
  assert.equal(permissionModeFromSettings('claude'), null);
  assert.equal(permissionModeFromSettings('codex'), null);
  assert.equal(permissionModeFromSettings('mistral'), null);
});
