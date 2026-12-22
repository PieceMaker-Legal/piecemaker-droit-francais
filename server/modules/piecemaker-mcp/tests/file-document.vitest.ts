import { expect, it } from 'vitest';

import { describeOperations } from '../index.js';

it('describes the move and the two filing parameters', () => {
  const result = describeOperations('dossier', { operations: ['features.case.file_document'] });
  expect(result.ok && result.operations[0]).toMatchObject({
    description: expect.stringMatching(/on disk.*file name.*Markdown.*database.*type.*never replaces/),
    inputSchema: { properties: {
      document: { description: expect.stringMatching(/relative to the case folder.*extension/) },
      folder: { description: expect.stringMatching(/exact spelling.*read_folder_tree.*creates the subfolder/) },
    } },
  });
});
