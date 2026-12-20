export type WorkflowStatut = 'vert' | 'jaune' | 'rouge';

export type WorkflowElement = {
  statut: WorkflowStatut;
  titre: string;
  explication: string;
  cible?: string;
};

export type Workflow = {
  id: string;
  nom: string;
  ancre?: string;
  prompt: string;
  commande?: string;
};

export type WorkflowResultat =
  | { ok: true; elements: WorkflowElement[] }
  | { ok: true; texte: string }
  | { ok: false; erreur: string };

export function remplirWorkflow(texte: string, valeurs: { document: string; ancre?: string }) {
  return texte.replace(/\{(document|ancre)\}/g, (_, cle: 'document' | 'ancre') => valeurs[cle] ?? '');
}
