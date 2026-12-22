import { expect, it } from 'vitest';

import { describeOperations, findOperation } from '../index.js';

const result = describeOperations('dossier', { operations: ['features.case.build_index'] });

it('lists the supported index providers', () => {
  expect(result.ok && result.operations[0]).toMatchObject({
    inputSchema: { properties: { ai: { enum: ['claude', 'codex', 'mistral'], description: expect.stringMatching(/omit ai.*keeps the AI of the index.*change to codex requires ai_model/) }, ai_model: { description: expect.stringContaining('applies to the current provider') } } },
  });
});

it('rejects empty and blank model names', () => {
  const contract = findOperation('features.case.build_index')?.contract as { inputSchema: { args: { parse(input: unknown): unknown } } };
  const { args } = contract.inputSchema;
  expect(() => args.parse({ ai_model: '' })).toThrow();
  expect(() => args.parse({ ai_model: '   ' })).toThrow();
  expect(args.parse({ ai_model: ' example ' })).toEqual({ ai_model: 'example' });
});

it('explains consent, token use and progress', () => {
  expect(result.ok && result.operations[0]).toMatchObject({
    description: expect.stringMatching(/Build the case index.*new documents.*rows without answers.*lawyer's approval.*each document.*AI.*tokens.*background.*read_index/),
  });
});
