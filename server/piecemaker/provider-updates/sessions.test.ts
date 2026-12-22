import assert from 'node:assert/strict';
import test from 'node:test';

import { providerEnvironment } from './sessions.js';

test('provider environment updates and deletes an existing process variable', () => {
  const key = 'PIECEMAKER_TEST_PROVIDER_PATH';
  process.env[key] = 'first';
  try {
    const environment = providerEnvironment(process.env);
    environment[key] = 'second';
    assert.equal(process.env[key], 'second');
    delete environment[key];
    assert.equal(process.env[key], undefined);
  } finally {
    delete process.env[key];
  }
});
