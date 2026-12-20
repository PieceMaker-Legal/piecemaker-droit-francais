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
