import { z } from 'zod';

const text = z.string().min(1);

export const replyFields = {
  text,
  attached_outputs: z.array(z.object({
    kind: z.enum(['file', 'artifact', 'link']), ref: text.describe('Chemin du fichier, référence de l’artifact ou URL du lien.'), title: text.optional(),
    version: text.optional().describe('Version ou empreinte du contenu. Une valeur différente de la version enregistrée renvoie le livrable à relire.'),
  })).optional().describe('Fichiers, artifacts ou liens joints au message.'),
};

export const decisionFields = {
  question: text,
  options: z.array(z.object({ label: text, consequence: text })).min(2).max(4).describe('Deux à quatre choix présentés à l’avocat avec leurs conséquences.'),
  recommended: z.number().int().min(0).max(3).describe('Index de l’option recommandée, à partir de zéro.'),
  reason: text.optional().describe('Motif de la recommandation.'),
};
