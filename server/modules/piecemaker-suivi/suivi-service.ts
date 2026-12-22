import { createHash } from 'node:crypto';
import { readdir, readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type Database from 'better-sqlite3';
import express from 'express';
import { parse } from 'yaml';

import type { SuiviDossier, SuiviSnapshot } from '../../../shared/piecemaker-suivi.js';

import { isLegalDate } from './legal-period.js';
import type { SourceConnectors, SourceInfo } from './sources.js';
import { describeRappels, localToday } from './suivi-rappels.js';
import { brainSuiviCode, brainSuiviFiles, roadmapOf } from './case-store.js';
import { describeDeadlineFile, describeSuivi, SUIVI_LEGACY_FILE, SUIVI_NAME, suiviPath, verifySuivi } from './suivi.js';
import type { SuiviMark } from './suivi.js';

const empty = (): SuiviSnapshot => ({ revision: 0, updatedAt: null, code: '', hash: null, evenements: [], echeances: [], issues: [] });
const hashOf = (code: string) => createHash('sha256').update(code).digest('hex');
const MISSING = 'Aucun suivi : écris goals/<goal>/Timeline.json (matter, evenements et echeances) dans le brain, ou .piecemaker/<nom>-suivi.json sans brain, puis relance verifier.';
const SUIVI_FILES = /^((?:.+-)?suivi\.json)(\.supprime)?$/;
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS pm_suivi (
    project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
    fichier TEXT NOT NULL,
    revision INTEGER NOT NULL, code TEXT NOT NULL, snapshot_json TEXT NOT NULL CHECK(json_valid(snapshot_json)),
    PRIMARY KEY(project_id, fichier)
  );
  CREATE TABLE IF NOT EXISTS pm_suivi_faits (
    project_id TEXT NOT NULL REFERENCES projects(project_id) ON DELETE CASCADE,
    fichier TEXT NOT NULL,
    echeance TEXT NOT NULL, date TEXT NOT NULL, piece TEXT, at TEXT NOT NULL,
    PRIMARY KEY(project_id, fichier, echeance)
  );
`;
const migrate = (db: Database.Database) => {
  const columns = db.prepare('PRAGMA table_info(pm_suivi)').all() as Array<{ name: string }>;
  if (!columns.length || columns.some((column) => column.name === 'fichier')) return;
  db.transaction(() => {
    db.exec(`
      ALTER TABLE pm_suivi RENAME TO pm_suivi_ancien;
      ALTER TABLE pm_suivi_faits RENAME TO pm_suivi_faits_ancien;
      ${SCHEMA}
      INSERT INTO pm_suivi SELECT project_id, '${SUIVI_NAME}', revision, code, snapshot_json FROM pm_suivi_ancien;
      INSERT INTO pm_suivi_faits SELECT project_id, '${SUIVI_NAME}', echeance, date, piece, at FROM pm_suivi_faits_ancien;
      DROP TABLE pm_suivi_ancien;
      DROP TABLE pm_suivi_faits_ancien;
    `);
  })();
};

export function createSuiviService(getDatabase: () => Database.Database, connectors: SourceConnectors) {
  let initialized = false;
  const database = () => {
    const db = getDatabase();
    if (!initialized) {
      migrate(db);
      db.exec(SCHEMA);
      initialized = true;
    }
    return db;
  };
  const projects = () => database().prepare('SELECT project_id, project_path, custom_project_name FROM projects WHERE isArchived IS NULL OR isArchived = 0').all() as Array<{ project_id: string; project_path: string; custom_project_name: string | null }>;
  const projectId = (cwd: string, english = false) => {
    if (!cwd) throw new TypeError(english ? 'Specify the case folder.' : 'Dossier requis.');
    const resolved = path.resolve(cwd);
    const project = projects().filter((entry) => resolved === path.resolve(entry.project_path) || resolved.startsWith(`${path.resolve(entry.project_path)}${path.sep}`)).sort((a, b) => b.project_path.length - a.project_path.length)[0];
    if (!project) throw new TypeError(english ? 'Register the case folder first.' : 'Dossier non enregistré.');
    return { id: project.project_id, root: project.project_path };
  };
  const marks = (id: string, fichier: string) => new Map((database().prepare('SELECT echeance, date, piece, at FROM pm_suivi_faits WHERE project_id=? AND fichier=?').all(id, fichier) as Array<SuiviMark & { echeance: string }>).map(({ echeance, ...mark }) => [echeance, mark]));
  const stored = (id: string, fichier: string): SuiviSnapshot => {
    const row = database().prepare('SELECT snapshot_json FROM pm_suivi WHERE project_id=? AND fichier=?').get(id, fichier) as { snapshot_json: string } | undefined;
    return row ? { ...empty(), ...JSON.parse(row.snapshot_json) as SuiviSnapshot } : empty();
  };
  const readOrNull = (file: string) => readFile(file, 'utf8').catch((error: NodeJS.ErrnoException) => { if (error.code === 'ENOENT') return null; throw error; });
  const files = async (root: string, withDeleted = false, roadmap = roadmapOf(root)) => {
    const fromBrain = brainSuiviFiles(root, withDeleted, roadmap);
    if (fromBrain) return fromBrain.sort((a, b) => Number(b === SUIVI_NAME) - Number(a === SUIVI_NAME) || a.localeCompare(b));
    const entries = await readdir(path.join(root, '.piecemaker')).catch(() => [] as string[]);
    const found = entries.flatMap((entry) => { const match = SUIVI_FILES.exec(entry); return match && (withDeleted || !match[2]) ? [match[1]] : []; });
    if (entries.includes(path.basename(SUIVI_LEGACY_FILE))) found.push(SUIVI_NAME);
    return [...new Set(found)].sort((a, b) => Number(b === SUIVI_NAME) - Number(a === SUIVI_NAME) || a.localeCompare(b));
  };
  const fileOf = async (root: string, fichier: string, readOnly = false) => {
    const fromBrain = brainSuiviCode(root, fichier, roadmapOf(root, readOnly));
    if (fromBrain !== undefined) return fromBrain;
    const code = await readOrNull(path.join(root, suiviPath(fichier)));
    if (code !== null) return code;
    if (fichier !== SUIVI_NAME) return null;
    const principal = suiviPath(SUIVI_NAME);
    const legacy = await readOrNull(path.join(root, SUIVI_LEGACY_FILE));
    if (legacy === null) return null;
    let parsed;
    try { parsed = parse(legacy, { version: '1.2', uniqueKeys: true }) as Record<string, unknown> | null; } catch (error) { throw new TypeError(readOnly ? 'Cannot read .piecemaker/suivi.yaml. Fix the YAML syntax.' : `${SUIVI_LEGACY_FILE} illisible, migration impossible : ${error instanceof Error ? error.message : 'erreur de lecture'}`); }
    const migrated = `${JSON.stringify({ matter: {}, evenements: parsed?.evenements ?? {}, echeances: parsed?.echeances ?? {} }, null, 2)}\n`;
    if (readOnly) return migrated;
    await writeFile(path.join(root, `${principal}.tmp`), migrated);
    await rename(path.join(root, `${principal}.tmp`), path.join(root, principal));
    await rename(path.join(root, SUIVI_LEGACY_FILE), path.join(root, `${SUIVI_LEGACY_FILE}.migre`));
    return migrated;
  };

  const sources = new Map<string, Promise<SourceInfo | null | undefined>>();
  const cached: SourceConnectors = { ...connectors, source: (cwd, id) => { const key = `${cwd}\0${id}`; if (!sources.has(key)) sources.set(key, connectors.source(cwd, id)); return sources.get(key)!; } };

  const verify = async (cwd: string, fresh = true, fichier = SUIVI_NAME, readOnly = false): Promise<SuiviSnapshot> => {
    const { id, root } = projectId(cwd);
    if (fresh) for (const key of sources.keys()) if (key.startsWith(`${root}\0`)) sources.delete(key);
    const code = await fileOf(root, fichier, readOnly);
    if (code === null) throw new TypeError(readOnly ? `Cannot find ${fichier}. Run verify_deadlines again.` : MISSING);
    const result = await verifySuivi({ code, cwd: root, connectors: cached, marks: marks(id, fichier), premise: connectors.premise ? (title) => connectors.premise!(root, title) : undefined, referenced: Boolean(roadmapOf(root, readOnly)) });
    const previous = stored(id, fichier);
    const snapshot: SuiviSnapshot = { revision: previous.revision + 1, updatedAt: new Date().toISOString(), code, hash: hashOf(code), ...result };
    database().prepare('INSERT INTO pm_suivi VALUES(?,?,?,?,?) ON CONFLICT(project_id, fichier) DO UPDATE SET revision=excluded.revision, code=excluded.code, snapshot_json=excluded.snapshot_json').run(id, fichier, snapshot.revision, code, JSON.stringify(snapshot));
    return snapshot;
  };

  const read = async (cwd: string, fichier = SUIVI_NAME): Promise<SuiviSnapshot> => {
    const { id, root } = projectId(cwd);
    const code = await fileOf(root, fichier);
    if (code === null) return { ...empty(), absent: true };
    const snapshot = stored(id, fichier);
    return snapshot.hash === hashOf(code) ? snapshot : verify(root, false, fichier);
  };

  const all = async (): Promise<SuiviDossier[]> => {
    const sessions = database().prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='sessions'").get() ? database().prepare('SELECT session_id FROM sessions WHERE project_path=? AND (isArchived IS NULL OR isArchived = 0) ORDER BY updated_at DESC LIMIT 1') : null;
    const found: SuiviDossier[] = [];
    for (const project of projects()) {
      const session = (sessions?.get(project.project_path) as { session_id: string } | undefined)?.session_id ?? null;
      const nom = project.custom_project_name || path.basename(project.project_path);
      for (const fichier of await files(project.project_path)) {
        const snapshot = await read(project.project_path, fichier).catch((error: unknown) => ({ ...empty(), issues: [{ id: 'lecture', kind: 'erreur' as const, path: '', line: null, text: error instanceof Error ? error.message : 'Suivi illisible.' }] }));
        found.push({ projectPath: project.project_path, fichier, nom: fichier === SUIVI_NAME ? nom : `${nom} — ${fichier.slice(0, -`-${SUIVI_NAME}`.length)}`, session, snapshot });
      }
    }
    return found;
  };

  const mark = async (cwd: string, echeance: string, input: { date?: unknown; piece?: unknown; annuler?: unknown }, fichier = SUIVI_NAME) => {
    const { id, root } = projectId(cwd);
    if (input.annuler === true) database().prepare('DELETE FROM pm_suivi_faits WHERE project_id=? AND fichier=? AND echeance=?').run(id, fichier, echeance);
    else {
      const date = input.date ?? new Date().toISOString().slice(0, 10);
      if (!isLegalDate(date)) throw new TypeError('date AAAA-MM-JJ attendue.');
      if (input.piece !== undefined && input.piece !== null && typeof input.piece !== 'string') throw new TypeError('piece : chemin de la pièce.');
      if (!(await read(root, fichier)).echeances.some((deadline) => deadline.nom === echeance)) throw new TypeError('Échéance introuvable.');
      database().prepare('INSERT OR REPLACE INTO pm_suivi_faits VALUES(?,?,?,?,?,?)').run(id, fichier, echeance, date, (input.piece as string | undefined) || null, new Date().toISOString());
    }
    return verify(root, false, fichier);
  };

  const target = async (root: string, requested: unknown) => {
    if (requested !== undefined) { suiviPath(requested); return requested as string; }
    const found = await files(root);
    if (found.length > 1) throw new TypeError(`Plusieurs suivis dans ce dossier : ${found.join(', ')}. Indique lequel (suivi).`);
    return found[0] ?? SUIVI_NAME;
  };

  database();
  return {
    projects,
    files,
    read,
    verify,
    all,
    mark,
    async rappels(jours = 7) {
      return describeRappels(await all(), localToday(), jours);
    },
    async command(cwd: string, input: { commande?: unknown; suivi?: unknown; language?: unknown }): Promise<string> {
      if (input.language === 'en' && (input.commande === undefined || input.commande === 'verifier')) {
        const { root } = projectId(cwd, true);
        if (input.suivi !== undefined) suiviPath(input.suivi, 'en');
        const roadmap = roadmapOf(root, true);
        let names;
        try { names = await files(root, false, roadmap); } catch (error) {
          if (!roadmap || !(error instanceof SyntaxError || error instanceof TypeError)) throw error;
          throw new TypeError('Check that Roadmap.json and each goals/<goal>/Timeline.json contain a valid JSON object. Then run verify_deadlines again.');
        }
        if (!names.length) {
          const instruction = roadmap
            ? 'Use check_case to find the brain case folder. Write goals/<goal>/Timeline.json in that folder.'
            : 'Write .piecemaker/<goal>-suivi.json in the case folder.';
          throw new TypeError(`No deadline file found. ${instruction} Then call verify_deadlines without deadlines.`);
        }
        if (typeof input.suivi === 'string') {
          if (!names.includes(input.suivi)) throw new TypeError(`Unknown deadline file. Set deadlines to one of these names: ${names.join(', ')}.`);
          names = [input.suivi];
        }
        const lines = [];
        let issues = false;
        for (const name of names) {
          const snapshot = await verify(root, true, name, true);
          lines.push(describeDeadlineFile(name, snapshot));
          issues ||= snapshot.issues.length > 0;
        }
        lines.push(issues ? 'Fix the listed issues. Then run verify_deadlines again.' : 'All checks passed. Call read_board.');
        return lines.join('\n');
      }
      if (input.commande !== undefined && input.commande !== 'verifier') throw new TypeError('Commande : verifier.');
      const fichier = await target(projectId(cwd).root, input.suivi);
      const snapshot = await verify(cwd, true, fichier);
      return `Suivi du dossier (${suiviPath(fichier)})\n${describeSuivi(snapshot)}`;
    },
  };
}

export function createSuiviRouter(service: ReturnType<typeof createSuiviService>) {
  const router = express.Router();
  const handle = (run: (body: Record<string, unknown>) => unknown, needsProject = true) => async (request: express.Request, response: express.Response) => {
    try {
      const body = { ...request.query, ...(request.body ?? {}) } as Record<string, unknown>;
      if (needsProject && typeof body.projectPath !== 'string') throw new TypeError('projectPath requis.');
      response.json(await run(body));
    } catch (error) { response.status(400).json({ error: error instanceof Error ? error.message : 'Suivi indisponible.' }); }
  };
  router.get('/tous', handle(() => service.all(), false));
  router.get('/', handle((body) => service.read(body.projectPath as string, body.suivi as string | undefined)));
  router.post('/verify', express.json(), handle((body) => service.verify(body.projectPath as string, true, body.suivi as string | undefined)));
  return router;
}

export function createSuiviLocalRouter(service: ReturnType<typeof createSuiviService>, isLoopback: (request: express.Request) => boolean, board: { command(input: Record<string, unknown>): Promise<string> }) {
  const router = express.Router();
  router.get('/suivi/rappels', (request, response) => {
    if (!isLoopback(request)) { response.status(403).json({ erreur: 'Réservé aux appels locaux.' }); return; }
    const jours = Number(request.query.jours ?? 7);
    if (!Number.isInteger(jours) || jours < 0 || jours > 90) { response.status(400).json({ erreur: 'jours : entier de 0 à 90.' }); return; }
    service.rappels(jours).then((texte) => response.type('text/plain').send(texte), (error: unknown) => response.status(500).json({ erreur: error instanceof Error ? error.message : 'Rappels indisponibles.' }));
  });
  router.post('/suivi', express.json(), (request, response) => {
    if (!isLoopback(request)) { response.status(403).json({ erreur: 'Réservé aux appels locaux.' }); return; }
    const { cwd, ...input } = request.body ?? {};
    if (typeof cwd !== 'string' || !cwd) { response.status(400).json({ erreur: 'cwd requis.' }); return; }
    (input.commande === 'lire' || input.commande === 'ecrire' ? board.command(input) : service.command(cwd, input)).then((resultat) => response.json({ resultat }), (error: unknown) => response.status(400).json({ erreur: error instanceof Error ? error.message : 'Commande impossible.' }));
  });
  return router;
}
