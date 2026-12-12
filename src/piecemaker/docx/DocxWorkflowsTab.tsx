import { useEffect, useState } from 'react';

import { authenticatedFetch } from '@/shared/api';

import { remplirWorkflow, type Workflow, type WorkflowElement, type WorkflowResultat } from '../../../shared/piecemaker/workflows';

const PASTILLES = { vert: 'bg-emerald-500', jaune: 'bg-amber-400', rouge: 'bg-red-500' };

type Props = { projectId: string; path: string; onCible: (texte: string) => boolean; onDemanderIa: (prompt: string) => void };

export function DocxWorkflowsTab({ projectId, path, onCible, onDemanderIa }: Props) {
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const [actif, setActif] = useState<Workflow | null>(null);
  const [resultat, setResultat] = useState<WorkflowResultat | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [avis, setAvis] = useState('');

  useEffect(() => {
    void authenticatedFetch('/api/piecemaker/workflows')
      .then((response) => response.json())
      .then((body: { workflows?: Workflow[]; erreur?: string }) => { setWorkflows(body.workflows ?? []); setAvis(body.erreur ?? ''); })
      .catch(() => setWorkflows([]));
  }, []);

  const demanderIa = (workflow: Workflow, complement = '') => {
    onDemanderIa([remplirWorkflow(workflow.prompt, { document: path, ancre: workflow.ancre }), complement].filter(Boolean).join('\n\n'));
  };

  const lancer = async (workflow: Workflow) => {
    setActif(workflow);
    setResultat(null);
    setAvis('');
    if (!workflow.commande) {
      demanderIa(workflow);
      return;
    }
    setEnCours(true);
    const reponse: WorkflowResultat = await authenticatedFetch('/api/piecemaker/workflows/lancer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ projectId, id: workflow.id, document: path }),
    }).then(async (response) => {
      const corps: { erreur?: unknown; error?: unknown } | null = await response.json().catch(() => null);
      if (response.ok && corps) return corps as WorkflowResultat;
      const erreur = typeof corps?.erreur === 'string' ? corps.erreur : typeof corps?.error === 'string' ? corps.error : `HTTP ${response.status}`;
      return { ok: false, erreur } as WorkflowResultat;
    }).catch(() => ({ ok: false, erreur: 'Serveur injoignable.' }));
    setEnCours(false);
    setResultat(reponse);
    if (!reponse.ok) demanderIa(workflow, `La commande \`pm ${remplirWorkflow(workflow.commande, { document: path, ancre: workflow.ancre })}\` a échoué :\n${reponse.erreur}`);
  };

  const aRevoir = resultat?.ok && 'elements' in resultat ? resultat.elements.filter((element) => element.statut !== 'vert') : [];
  const resume = (elements: WorkflowElement[]) => elements.map((element) => `- ${element.titre} (${element.statut}) : ${element.explication}`).join('\n');

  return (
    <div className="flex flex-col gap-3 p-3 text-sm">
      <div className="flex flex-wrap gap-1.5">
        {workflows.map((workflow) => (
          <button key={workflow.id} type="button" disabled={enCours} onClick={() => { void lancer(workflow); }}
            className={`rounded-md border border-border px-2.5 py-1 text-xs hover:bg-muted disabled:opacity-60 ${actif?.id === workflow.id ? 'bg-muted font-medium' : ''}`}>
            {workflow.nom}
          </button>
        ))}
        <button type="button" disabled={enCours} onClick={() => onDemanderIa(`Charge le skill workflows et crée avec moi un nouveau workflow pour l’onglet Workflows, en partant du document ${path}. Demande-moi d’abord ce qu’il doit faire.`)}
          className="rounded-md border border-dashed border-border px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted disabled:opacity-60">
          Créer un workflow avec l’IA
        </button>
      </div>
      {enCours && <p role="status" className="text-muted-foreground">Exécution…</p>}
      {resultat && !resultat.ok && <p role="alert" className="text-destructive">{resultat.erreur}</p>}
      {resultat?.ok && 'texte' in resultat && <pre className="whitespace-pre-wrap text-xs">{resultat.texte}</pre>}
      {resultat?.ok && 'elements' in resultat && (
        <ul className="flex flex-col gap-1">
          {!resultat.elements.length && <li className="text-muted-foreground">Rien à vérifier.</li>}
          {resultat.elements.map((element, index) => (
            <li key={index}>
              <button type="button" disabled={!element.cible} onClick={() => setAvis(element.cible && !onCible(element.cible) ? 'Passage introuvable dans le document : relancez le workflow.' : '')}
                className="flex w-full items-start gap-2 rounded-md px-2 py-1.5 text-left hover:bg-muted disabled:cursor-default">
                <span aria-label={element.statut} className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${PASTILLES[element.statut]}`} />
                <span className="min-w-0">
                  <span className="font-medium">{element.titre}</span>
                  <span className="block text-xs text-muted-foreground">{element.explication}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {actif && aRevoir.length > 0 && (
        <button type="button" onClick={() => demanderIa(actif, `Résultat de la commande :\n${resume(aRevoir)}`)}
          className="self-start rounded-md bg-primary px-3 py-1.5 text-xs text-primary-foreground">
          Faire expliquer et corriger par l’IA
        </button>
      )}
      {avis && <p role="status" className="text-xs text-muted-foreground">{avis}</p>}
    </div>
  );
}
