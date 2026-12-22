import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { createDispatchSession, describeOperations } from '../index.js';

const id = 'features.Feature.read';

it('explains how to get the guide and select a reference in both descriptions', () => {
  const result = describeOperations('dossier', { operations: [id] });
  const guide = expect.stringMatching(/with name only.*feature guide.*reference paths.*Read first.*Set path to one of these paths/);
  expect(result.ok && result.operations[0]).toMatchObject({
    description: guide, inputSchema: { properties: { path: { description: guide } } },
  });
});

it.each(['nope.md', 'piecemaker/references/%2e%2e/x'])('lists the case references for %s', async reference => {
  const root = await mkdtemp(path.join(tmpdir(), 'pm-read-'));
  const session = createDispatchSession({ profile: 'dossier', caseRoot: root });
  try {
    expect(await session.call('read', id, { name: 'case', path: reference })).toMatchObject({
      result: { isError: true, content: [{
        text: `Unknown reference "${reference}" for feature case. Valid paths: piecemaker/references/check.md, piecemaker/references/dossier.md. Call features.Feature.read with name only to see the guide.`,
      }] },
    });
  } finally {
    await session.close();
    await rm(root, { recursive: true, force: true });
  }
});

it.each([
  [{}, 'name: required string'],
  [{ name: '' }, 'name: must not be empty'],
  [{ name: 'case', path: '' }, 'path: must not be empty'],
] as const)('rejects invalid read arguments %j', async (args, message) => {
  const session = createDispatchSession({ profile: 'dossier', caseRoot: process.cwd() });
  try {
    expect(await session.call('read', id, args)).toMatchObject({
      refused: true, message: `Invalid arguments. ${message}.`,
    });
  } finally {
    await session.close();
  }
});
