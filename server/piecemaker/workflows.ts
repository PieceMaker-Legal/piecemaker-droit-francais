import { execFile } from 'node:child_process';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

import express from 'express';

import { remplirWorkflow, type Workflow, type WorkflowResultat } from '../../shared/piecemaker/workflows.js';

type Projects = { getProjectPathById(id: string): string | null };
type LocalProjects = { getProjectPath(projectPath: string): { project_path: string } | null };

const INTEGRES: Workflow[] = [{
  id: 'verifier-sources',
  nom: 'Vérifier les sources',
  commande: 'docx sources {document}',
  prompt: 'Vérifie les sources des notes du document {document}. La commande `pm docx sources {document}` les classe en vert (extrait retrouvé mot pour mot), jaune (doute) et rouge (à vérifier). Si elle échoue, corrige le problème d’exécution puis relance-la. Pour chaque note jaune ou rouge, explique en une phrase pourquoi, retrouve l’extrait mot pour mot dans une pièce du dossier et relie-le avec `pm docx note`. Relance enfin `pm docx sources {document}` et résume le résultat.',
}];

function valide(entree: Partial<Workflow>): entree is Workflow {
  return typeof entree?.id === 'string' && /^[a-z0-9-]+$/.test(entree.id) && typeof entree.nom === 'string' && typeof entree.prompt === 'string'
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

async function personnels(fichier: string): Promise<Workflow[]> {
  let contenu: string;
  try { contenu = await readFile(fichier, 'utf8'); } catch { return []; }
  const lus: unknown = JSON.parse(contenu);
  if (!Array.isArray(lus)) throw new Error(`${fichier} n’est pas une liste.`);
  return lus;
}

async function enregistrer(fichier: string, workflows: Workflow[]) {
  await mkdir(path.dirname(fichier), { recursive: true });
  const temporaire = `${fichier}.${process.pid}.tmp`;
  await writeFile(temporaire, `${JSON.stringify(workflows, null, 2)}\n`);
  await rename(temporaire, fichier);
}

export async function ecrireWorkflow(fichier: string, entree: Partial<Workflow>) {
  if (!valide(entree)) throw new Error('Attendu : id (minuscules, chiffres, tirets), nom, prompt, et éventuellement ancre et commande.');
  const { id, nom, prompt, ancre, commande } = entree;
  const workflow = { id, nom, prompt, ...(ancre ? { ancre } : {}), ...(commande ? { commande } : {}) };
  await enregistrer(fichier, [...(await personnels(fichier)).filter((autre) => autre.id !== id), workflow]);
  return workflow;
}

export async function retirerWorkflow(fichier: string, id: string) {
  const liste = await personnels(fichier);
  if (!liste.some((workflow) => workflow.id === id)) throw new Error(`Aucun workflow personnel ${id}.`);
  await enregistrer(fichier, liste.filter((workflow) => workflow.id !== id));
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
    }).catch((error: unknown) => {
      response.status(500).json({ ok: false, erreur: error instanceof Error ? error.message : 'Workflow indisponible.' });
    });
  });
  return router;
}

export function createWorkflowsLocalRouter(projects: LocalProjects, isLoopback: (request: express.Request) => boolean, fichier: string, pmScript: string) {
  const router = express.Router();
  router.post('/workflows', express.json({ limit: '1mb' }), (request, response) => {
    if (!isLoopback(request)) {
      response.status(403).json({ error: 'Workflows réservés aux appels locaux.' });
      return;
    }
    const { action, workflow, id, folder, document } = request.body ?? {};
    void Promise.resolve().then(async () => {
      if (action === 'lister') return lireWorkflows(fichier);
      if (action === 'ecrire') return { workflow: await ecrireWorkflow(fichier, workflow ?? {}) };
      if (action === 'retirer') return { retire: await retirerWorkflow(fichier, String(id)).then(() => id) };
      if (action !== 'tester') throw new Error('Action attendue : lister, ecrire, retirer ou tester.');
      const dossier = projects.getProjectPath(String(folder ?? '').trim())?.project_path;
      const choisi = (await lireWorkflows(fichier)).workflows.find((entree) => entree.id === id);
      if (!dossier || !choisi || typeof document !== 'string') throw new Error('Dossier, workflow ou document introuvable.');
      if (!choisi.commande) return { ok: false, erreur: 'Ce workflow n’a pas de commande pm : seul le prompt s’applique.' };
      return lancerPm(pmScript, argumentsPm(choisi.commande, { document: path.relative(dossier, path.resolve(dossier, document)), ancre: choisi.ancre }), dossier);
    }).then((resultat) => response.json({ resultat })).catch((error: unknown) => {
      response.status(400).json({ error: error instanceof Error ? error.message : 'Workflows indisponibles.' });
    });
  });
  return router;
}
