export async function listTemplates(tabularFn, project, modele) {
  const templates = await tabularFn({ action: 'modeles', project });
  if (!modele) {
    if (!templates.length) return 'No templates found.\nUse create_template to add a template.';
    const lines = templates.map(({ id, nom, description, questions }) =>
      `ID: ${id} | Name: ${nom} | Purpose: ${description ?? ''} | Questions: ${questions}`);
    return [...lines, 'Use a template ID with prepare_review.'].join('\n');
  }
  if (!templates.some(({ id }) => id === modele)) {
    throw new Error(`Template not found: ${modele}. Call list_templates without template to list the IDs.`);
  }
  const result = await tabularFn({ action: 'modeles', project, modele });
  const lines = result.questions.map(({ nom, consigne, format }) =>
    `Name: ${nom} | Instruction: ${consigne} | Format: ${format}`);
  return [...lines, `Use template ID ${result.id} with prepare_review.`].join('\n');
}

export async function createTemplate(tabularFn, project, flags) {
  const nom = typeof flags.nom === 'string' && flags.nom.trim();
  if (!nom) throw new Error('name is required.');
  if (nom.length > 120) throw new Error('Use up to 120 characters for name.');
  if (typeof flags.questions !== 'string') throw new Error('questions is required.');
  let questions;
  try {
    questions = JSON.parse(flags.questions);
  } catch {
    throw new Error('Use valid JSON for questions.');
  }
  if (!Array.isArray(questions)) throw new Error('questions must be an array.');
  if (!questions.length) throw new Error('questions: add at least one question.');
  if (questions.length > 40) throw new Error('questions: use at most 40 questions.');
  const formats = ['text', 'list', 'date', 'amount', 'yes_no', 'tags'];
  for (const [i, question] of questions.entries()) {
    if (!question || typeof question !== 'object' || Array.isArray(question)) throw new Error(`questions[${i}] must be an object.`);
    const key = Object.keys(question).find(key => !['nom', 'consigne', 'format'].includes(key));
    if (key !== undefined) throw new Error(`questions[${i}]: Unknown key: ${key}.`);
    for (const field of ['nom', 'consigne']) {
      if (typeof question[field] !== 'string' || !question[field].trim()) throw new Error(`questions[${i}].${field} is required.`);
    }
    if (question.format !== undefined && !formats.includes(question.format)) {
      throw new Error(`questions[${i}]: Unknown format: ${question.format}. Use ${formats.join(', ')}.`);
    }
  }
  const modele = typeof flags.modele === 'string' ? flags.modele.trim() : undefined;
  const templates = await tabularFn({ action: 'modeles', project });
  if (flags.modele !== undefined) {
    if (!modele || !templates.some(({ id }) => id === modele)) throw new Error(`Template not found: ${modele ?? ''}. Call list_templates without template to list the IDs.`);
  } else {
    const duplicate = templates.find(entry => entry.nom.toLowerCase() === nom.toLowerCase());
    if (duplicate) throw new Error(`Template name already exists. Set template to ${duplicate.id} to replace it.`);
  }
  const description = typeof flags.description === 'string' ? flags.description : undefined;
  const { id } = await tabularFn({ action: 'create_template', project, nom, description, questions, modele });
  return `Template saved. ID: ${id} | Questions: ${questions.length}. Use template ID ${id} with prepare_review.`;
}
