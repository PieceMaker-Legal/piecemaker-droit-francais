import { expect, it } from 'vitest';
import { createDispatchSession, describeOperations } from '../index.js';

const id = 'features.Feature.open';

it('describes the window, use, effect and result on one line', () => {
  const result = describeOperations('dossier', { operations: [id] });
  expect(result.ok && result.operations[0]).toMatchObject({
    description: expect.stringMatching(/^Show the lawyer a tab or a file. To open a file, give a file path relative to the case folder. Each feature has one tab in the PieceMaker window except "projects".*after work the lawyer must see.*changes no case data.*Returns the name.*$/),
    inputSchema: { properties: {
      name: { description: 'Feature name from features.Feature.list.', minLength: 1 },
      file: { description: 'A file path relative to the case folder, not a folder. Get a path from features.Feature.read with name="projects".', minLength: 1 },
    } },
  });
});

it.each([
  [{ name: '' }, 'name'],
  [{ name: 'case', file: '' }, 'file'],
] as const)('rejects empty arguments before opening a tab: %j', async (args, field) => {
  const session = createDispatchSession({ profile: 'dossier', caseRoot: process.cwd() });
  try {
    expect(await session.call('act', id, args)).toMatchObject({
      refused: true, message: `Invalid arguments. ${field}: must not be empty.`,
    });
  } finally {
    await session.close();
  }
});
