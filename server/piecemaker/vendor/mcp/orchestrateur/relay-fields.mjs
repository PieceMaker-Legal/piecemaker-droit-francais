import { z } from 'zod';

const text = z.string().trim().min(1);

export const replyFields = {
  text: text.describe('Write the message.'),
  attached_outputs: z.array(z.strictObject({
    kind: z.enum(['file', 'artifact', 'link']), ref: text.describe('Give the file path relative to the case folder, the artifact reference or the link URL.'), title: text.optional().describe('Give the attachment a title.'),
    version: text.optional().describe('Give the version or content hash. If it differs from the recorded version, the lawyer must review the deliverable again.'),
  })).optional().describe('Attach files, artifacts or links.'),
};

export const decisionFields = {
  question: text.describe('Write the question for the lawyer.'),
  options: z.array(z.strictObject({
    label: text.describe('Give each option a different label.'),
    consequence: text.describe('Describe what happens if the lawyer selects this option.'),
  })).min(2).max(4).describe('Give the lawyer 2 to 4 options.'),
  recommended: z.number().int().min(0).max(3).describe('Give the index of the recommended option. The first index is 0.'),
  reason: text.optional().describe('Explain why you recommend this option.'),
};
