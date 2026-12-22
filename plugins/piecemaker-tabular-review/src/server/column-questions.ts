import { z } from 'zod';

import { COLUMN_FORMATS } from '../shared.js';

const formats = COLUMN_FORMATS.map(({ value }) => value);
const question = z.strictObject({
  nom: z.string().trim().min(1).max(120).optional().describe('Column name. The default is the first 60 characters of consigne.'),
  consigne: z.string().trim().min(1).max(4000).optional().describe('Question to answer for each document. Required for a new column.'),
  format: z.enum(formats, { error: 'Use ' + formats.join(', ') }).optional().describe('Answer format. The default for a new column is text.'),
  etiquettes: z.array(z.string().trim().min(1).max(200)).min(1).max(30).optional().describe('Allowed labels. Use only with tags. Required for new tags columns.'),
  colonne: z.number().int().nonnegative().optional().describe('Column number from read_index. To edit, include at least one field.'),
  supprimer: z.literal(true, { error: 'Use true to remove a column' }).optional().describe('To remove a column, send only colonne and supprimer.'),
}).superRefine((entry, ctx) => {
  const fail = (field: string, message: string) => ctx.addIssue({ code: 'custom', path: [field], message });
  if (entry.supprimer) {
    if (entry.colonne === undefined || Object.keys(entry).length !== 2) fail('supprimer', 'Use only colonne and supprimer set to true');
  } else if (entry.colonne === undefined && !entry.consigne) {
    fail('consigne', 'Enter a question for the new column');
  } else if (entry.colonne !== undefined && Object.keys(entry).length === 1) {
    fail('colonne', 'Include nom, consigne, format or etiquettes to edit a column');
  } else if (entry.etiquettes && entry.format !== 'tags' && (entry.format || entry.colonne === undefined)) {
    fail('etiquettes', 'Use labels only with format tags');
  } else if (entry.colonne === undefined && entry.format === 'tags' && !entry.etiquettes) {
    fail('etiquettes', 'Enter 1 to 30 labels for format tags');
  }
});

const arrayError = 'Use an array of 1 to 40 objects';
export const columnQuestions = z.array(question, { error: arrayError })
  .min(1, arrayError).max(40, arrayError).describe('Add, edit or remove 1 to 40 columns.');

export const reviewQuestionKeys = Object.keys(question.shape).join(', ');
export const reviewQuestions = z.array(question.safeExtend({
  colonne: question.shape.colonne.describe('Column number from read_review. To edit, include at least one field.'),
}), { error: arrayError }).min(1, 'Add at least one question').max(40, arrayError).describe('Add, edit or remove 1 to 40 columns.');
