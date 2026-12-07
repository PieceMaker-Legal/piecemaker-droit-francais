import { execFile } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

import express from 'express';

import { remplirWorkflow, type Workflow, type WorkflowResultat } from '../../shared/piecemaker/workflows.js';

type Projects = { getProjectPathById(id: string): string | null };

const INTEGRES: Workflow[] = [{
  id: 'verifier-sources',
  nom: 'Vérifier les sources',
  commande: 'docx sources {document}',
  prompt: 'Vérifie les sources des notes du document {document}. La commande `pm docx sources {document}` les classe en vert (extrait retrouvé mot pour mot), jaune (doute) et rouge (à vérifier). Si elle échoue, corrige le problème d’exécution puis relance-la. Pour chaque note jaune ou rouge, explique en une phrase pourquoi, retrouve l’extrait mot pour mot dans une pièce du dossier et relie-le avec `pm docx note`. Relance enfin `pm docx sources {document}` et résume le résultat.',
}];

function valide(entree: Partial<Workflow>): entree is Workflow {
  return typeof entree?.id === 'string' && typeof entree.nom === 'string' && typeof entree.prompt === 'string'
    && (entree.ancre === undefined || typeof entree.ancre === 'string')
    && (entree.commande === undefined || typeof entree.commande === 'string');
}

export async function lireWorkflows(fichier: string): Promise<{ workflows: Workflow[]; erreur?: string }> {
  let contenu: string;
  try { contenu = await readFile(fichier, 'utf8'); } catch { return { workflows: INTEGRES }; }
  try {
    const lus: unknown = JSON.parse(contenu);
    if (!Array.isArray(lus)) throw new Error();
    const personnels = lus.filter(valide);
    return { workflows: [...INTEGRES.filter((integre) => !personnels.some((entree) => entree.id === integre.id)), ...personnels] };
  } catch {
    return { workflows: INTEGRES, erreur: `${fichier} est illisible : seuls les workflows intégrés sont proposés.` };
  }
}

export function argumentsPm(commande: string, valeurs: { document: string; ancre?: string }) {
  return [...commande.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((morceau) => remplirWorkflow(morceau[1] ?? morceau[2] ?? morceau[3], valeurs));
}

export function lancerPm(script: string, args: string[], dossier: string): Promise<WorkflowResultat> {
  return new Promise((resolve) => {
    execFile(process.execPath, [script, ...args, '--dossier', dossier], {
      cwd: dossier, env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' }, timeout: 600_000, maxBuffer: 16 * 1024 * 1024,
    }, (error, stdout, stderr) => {
      const elements = (() => { try { return JSON.parse(stdout)?.elements; } catch { return undefined; } })();
      if (Array.isArray(elements)) return resolve({ ok: true, elements });
      resolve(error ? { ok: false, erreur: (stderr || error.message).trim() } : { ok: true, texte: stdout.trim() });
    });
  });
}

export function createWorkflowsRouter(projects: Projects, fichier: string, pmScript: string) {
  const router = express.Router();
  router.get('/workflows', (_request, response) => {
    void lireWorkflows(fichier).then((lecture) => response.json(lecture));
  });
  router.post('/workflows/lancer', express.json(), (request, response) => {
    void Promise.resolve().then(async () => {
      const dossier = projects.getProjectPathById(String(request.body?.projectId ?? ''));
      const workflow = (await lireWorkflows(fichier)).workflows.find((entree) => entree.id === request.body?.id);
      const document = typeof request.body?.document === 'string' ? request.body.document : '';
      if (!dossier || !workflow || !document) return response.status(400).json({ ok: false, erreur: 'Dossier, workflow ou document introuvable.' });
      if (!workflow.commande) return response.json({ ok: false, erreur: 'Ce workflow n’a pas de commande pm.' });
      const valeurs = { document: path.relative(dossier, path.resolve(dossier, document)), ancre: workflow.ancre ?? '' };
      return response.json(await lancerPm(pmScript, argumentsPm(workflow.commande, valeurs), dossier));
    });
  });
  return router;
}
