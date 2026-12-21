import { createHash } from 'node:crypto';
import { readFile, rename, writeFile } from 'node:fs/promises';
import path from 'node:path';

import type Database from 'better-sqlite3';
import express from 'express';

import type { SuiviDeadline, SuiviEvent, SuiviSnapshot } from '../../../shared/piecemaker-suivi.js';

import { brainSuiviWrite, roadmapOf } from './case-store.js';
import { SUIVI_NAME, suiviDateId, suiviPath } from './suivi.js';
import type { createSuiviService } from './suivi-service.js';

type Json = Record<string, unknown>;
type Suivi = ReturnType<typeof createSuiviService>;

const WRITE_PATH_ERROR = 'Set path to a board path, for example projects/cabinet/notes or projects/cabinet/matters/<id>. Do not use a file path.';
const BOARD = 'cabinet';
const BOARD_NAME = 'Dossiers';
const MATTERS = `projects/${BOARD}/matters/`;
const DELETED_SUFFIX = '.supprime';
const PARTY_ROLES: Record<string, string> = { client: 'client', adversaire: 'adverse', tiers: 'related' };
const KEPT_DATE_FIELDS = ['confirmed', 'phase', 'page', 'docId'];

const isObject = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value);
const sha = (value: string) => createHash('sha256').update(value).digest('hex');
const merge = (into: Json, patch: Json) => {
  for (const [key, value] of Object.entries(patch)) {
    if (isObject(value) && value.__delete__ === true) delete into[key];
    else if (isObject(value) && isObject(into[key])) merge(into[key] as Json, value);
    else into[key] = value;
  }
  return into;
};
const parseRaw = (code: string): Json | null => { try { const value: unknown = JSON.parse(code); return isObject(value) ? value : null; } catch { return null; } };
const isDeadline = (entry: SuiviEvent | SuiviDeadline): entry is SuiviDeadline => 'fait' in entry;
const isMatterDoc = (docPath: string) => docPath.startsWith(MATTERS) && !docPath.slice(MATTERS.length).includes('/');

export const dossierMatterId = (projectPath: string, fichier = SUIVI_NAME) => `dossier-${sha(fichier === SUIVI_NAME ? path.resolve(projectPath) : `${path.resolve(projectPath)}\0${fichier}`).slice(0, 16)}`;

const deadlineSource = (deadline: SuiviDeadline) => {
  const state = deadline.erreurs ? `${deadline.erreurs} erreur(s)` : deadline.manques ? `${deadline.manques} point(s) à compléter` : 'vérifiée';
  const basis = [...deadline.selon, ...deadline.decompte].map((entry) => entry.titre ?? entry.source);
  return [state, deadline.suppose ? 'date supposée' : '', deadline.calcul.at(-1) ?? '', ...new Set(basis)].filter(Boolean).join(' · ').slice(0, 300);
};

export function projectMatter(id: string, nom: string, snapshot: SuiviSnapshot): Json {
  const matter = isObject(parseRaw(snapshot.code)?.matter) ? parseRaw(snapshot.code)!.matter as Json : {};
  const stored = new Map((Array.isArray(matter.keyDates) ? matter.keyDates as Json[] : []).filter(isObject).map((entry) => [entry.id, entry]));
  const events = snapshot.evenements.map((event) => ({ ...stored.get(suiviDateId(event.nom)), id: suiviDateId(event.nom), label: event.intitule, date: event.date, kind: 'other', source: event.suppose ? 'date supposée' : event.preuve[0]?.titre ?? event.preuve[0]?.piece ?? '', done: true, ...(event.preuve[0] ? { quote: event.preuve[0].citation } : {}) }));
  const deadlines = snapshot.echeances.filter((deadline) => deadline.date).map((deadline) => ({ ...stored.get(suiviDateId(deadline.nom)), id: suiviDateId(deadline.nom), label: deadline.intitule, date: deadline.date, kind: deadline.kind, source: deadlineSource(deadline), done: deadline.fait !== null, ...(deadline.preuve[0] ? { quote: deadline.preuve[0].citation } : {}) }));
  const verified = new Set([...snapshot.evenements, ...snapshot.echeances].map((entry) => suiviDateId(entry.nom)));
  const manual = [...stored.values()].filter((entry) => !verified.has(entry.id as string));
  return { ...matter, _id: id, name: matter.name || nom, status: matter.status || 'open', keyDates: [...events, ...deadlines, ...manual] };
}

export function reconcileDates(raw: Json, snapshot: SuiviSnapshot, incoming: Json[], base: unknown[] | undefined, today: string) {
  const known = new Map<string, SuiviEvent | SuiviDeadline>([...snapshot.evenements, ...snapshot.echeances].map((entry) => [suiviDateId(entry.nom), entry]));
  const itemOf = (entry: SuiviEvent | SuiviDeadline) => (raw[isDeadline(entry) ? 'echeances' : 'evenements'] as Json)[entry.nom] as Json;
  const marks: Array<{ echeance: string; date?: string; annuler?: boolean }> = [];
  const seen = new Set<string>();
  const kept: Json[] = [];
  for (const date of incoming) {
    const entry = known.get(date.id as string);
    if (!entry) { kept.push(date); continue; }
    seen.add(date.id as string);
    const item = itemOf(entry);
    if (date.label && date.label !== entry.intitule) item.intitule = date.label;
    if (date.date && date.date !== entry.date) item.date = date.date;
    if (isDeadline(entry)) {
      if (date.kind && date.kind !== entry.kind) item.kind = date.kind;
      if (date.done === true && !entry.fait) marks.push({ echeance: entry.nom, date: today });
      if (date.done !== true && entry.fait?.par === 'avocat') marks.push({ echeance: entry.nom, annuler: true });
      if (date.done !== true && entry.fait?.par === 'fichier') delete item.fait;
    }
    const extras = Object.fromEntries(KEPT_DATE_FIELDS.filter((field) => date[field] !== undefined).map((field) => [field, date[field]]));
    if (Object.keys(extras).length) kept.push({ id: date.id, ...extras });
  }
  for (const id of base ?? []) {
    const entry = known.get(id as string);
    if (!entry || seen.has(id as string)) continue;
    delete (raw[isDeadline(entry) ? 'echeances' : 'evenements'] as Json)[entry.nom];
    if (isDeadline(entry)) marks.push({ echeance: entry.nom, annuler: true });
  }
  return { kept, marks };
}

export function createBoardService(getDatabase: () => Database.Database, suivi: Suivi) {
  const database = getDatabase();
  database.exec('CREATE TABLE IF NOT EXISTS pm_board_docs (path TEXT PRIMARY KEY NOT NULL, data_json TEXT NOT NULL CHECK(json_valid(data_json)))');
  const seed = database.prepare('INSERT OR IGNORE INTO pm_board_docs VALUES(?,?)');
  seed.run(`projects/${BOARD}`, JSON.stringify({ _id: BOARD, name: BOARD_NAME, createdBy: null, createdAt: Date.now(), updatedAt: Date.now(), people: [] }));
  database.prepare("UPDATE pm_board_docs SET data_json=json_set(data_json, '$.name', ?) WHERE path=?").run(BOARD_NAME, `projects/${BOARD}`);
  seed.run('c4lSample/state', JSON.stringify({ dismissed: true }));

  const central = () => Object.fromEntries((database.prepare('SELECT path, data_json FROM pm_board_docs').all() as Array<{ path: string; data_json: string }>).map((row) => [row.path, JSON.parse(row.data_json) as Json]));
  const save = database.prepare('INSERT INTO pm_board_docs VALUES(?,?) ON CONFLICT(path) DO UPDATE SET data_json=excluded.data_json');
  const targetOf = async (docPath: string, english = false) => {
    if (!isMatterDoc(docPath)) return null;
    for (const { project_path: root } of suivi.projects()) {
      const files = await suivi.files(root, true).catch((error: unknown) => {
        if (english && (error instanceof SyntaxError || error instanceof TypeError)) throw new TypeError('Check that Roadmap.json and each Timeline.json contain a valid JSON object. Then try again.');
        throw error;
      });
      for (const fichier of [SUIVI_NAME, ...files]) if (`${MATTERS}${dossierMatterId(root, fichier)}` === docPath) return { root, fichier };
    }
    return null;
  };

  const partiesOf = (root: string): Json => {
    if (!roadmapOf(root)) return {};
    try {
      const project = database.prepare('SELECT project_id FROM projects WHERE project_path=?').get(root) as { project_id: string } | undefined;
      if (!project) return {};
      const rows = database.prepare("SELECT kind, label, json_extract(data_json, '$.partySide') AS side FROM piecemaker_nodes WHERE project_id=? AND kind IN ('person','company') AND json_extract(data_json, '$.partySide') IS NOT NULL ORDER BY label").all(project.project_id) as Array<{ kind: string; label: string; side: string }>;
      const parties = rows.map((row) => ({ name: row.label, role: PARTY_ROLES[row.side] ?? 'related', entityType: row.kind === 'person' ? 'person' : 'organisation' }));
      const client = parties.find((party) => party.role === 'client')?.name;
      return { parties, ...(client ? { client } : {}) };
    } catch {
      return {};
    }
  };

  const build = async () => {
    const docs: Record<string, Json> = Object.fromEntries(Object.entries(central()).filter(([docPath]) => !isMatterDoc(docPath)));
    for (const dossier of await suivi.all()) { const id = dossierMatterId(dossier.projectPath, dossier.fichier); docs[`${MATTERS}${id}`] = { ...projectMatter(id, dossier.nom, dossier.snapshot), ...partiesOf(dossier.projectPath) }; }
    return { rev: sha(JSON.stringify(docs)), docs };
  };
  let building: ReturnType<typeof build> | null = null;
  const current = () => { building ??= build().finally(() => { building = null; }); return building; };

  const writeFileAtomic = async (file: string, raw: Json) => {
    await writeFile(`${file}.tmp`, `${JSON.stringify(raw, null, 2)}\n`);
    await rename(`${file}.tmp`, file);
  };
  const writeMatter = async ({ root, fichier }: { root: string; fichier: string }, op: string, data: Json | undefined, base: unknown[] | undefined, english: boolean) => {
    if (roadmapOf(root)) {
      const snapshot = op === 'delete' ? null : await suivi.read(root, fichier).catch(() => null);
      if (english && op === 'update' && snapshot?.absent) throw new TypeError('Restore Timeline.json for this matter. Then call verify_deadlines.');
      const marks: Array<{ echeance: string } & Json> = [];
      brainSuiviWrite(root, fichier, op === 'delete' ? 'delete' : op === 'set' ? 'set' : 'update', (current) => {
        const raw: Json = current ?? {};
        raw.evenements = isObject(raw.evenements) ? raw.evenements : {};
        raw.echeances = isObject(raw.echeances) ? raw.echeances : {};
        const { _id: _ignored, client: _client, parties: _parties, ...fields } = data ?? {};
        const matter: Json = op === 'set' ? fields : merge(isObject(raw.matter) ? raw.matter : {}, fields);
        if (Array.isArray(fields.keyDates) && snapshot) {
          const result = reconcileDates(raw, snapshot, (fields.keyDates as unknown[]).filter(isObject), base, new Date().toISOString().slice(0, 10));
          matter.keyDates = result.kept;
          marks.push(...result.marks);
        }
        return { matter, evenements: raw.evenements, echeances: raw.echeances };
      });
      for (const { echeance, ...mark } of marks) await suivi.mark(root, echeance, mark, fichier).catch(() => undefined);
      return 'Timeline.json';
    }
    const file = path.join(root, suiviPath(fichier));
    if (op === 'delete') { await rename(file, `${file}${DELETED_SUFFIX}`); return; }
    if (op === 'set') await rename(`${file}${DELETED_SUFFIX}`, file).catch((error: NodeJS.ErrnoException) => { if (error.code !== 'ENOENT') throw error; });
    const code = await readFile(file, 'utf8').catch((error: NodeJS.ErrnoException) => { if (error.code === 'ENOENT' && op === 'set') return '{}'; if (error.code === 'ENOENT') throw new TypeError(english ? `Restore ${fichier} before you update this matter.` : `Aucun ${suiviPath(fichier)} pour ce dossier.`); throw error; });
    const raw = parseRaw(code);
    if (!raw) throw new TypeError(english ? `Fix the JSON object in ${fichier} before you update this matter.` : `${suiviPath(fichier)} illisible : corrige le fichier avant de modifier ce dossier.`);
    raw.evenements ??= {};
    raw.echeances ??= {};
    const snapshot = await suivi.read(root, fichier).catch(() => null);
    const { _id: _ignored, ...fields } = data ?? {};
    const matter: Json = op === 'set' ? fields : merge(isObject(raw.matter) ? raw.matter : {}, fields);
    const marks = [];
    if (Array.isArray(fields.keyDates) && snapshot) {
      const result = reconcileDates(raw, snapshot, (fields.keyDates as unknown[]).filter(isObject), base, new Date().toISOString().slice(0, 10));
      matter.keyDates = result.kept;
      marks.push(...result.marks);
    }
    raw.matter = matter;
    const ordered = { matter: raw.matter, evenements: raw.evenements, echeances: raw.echeances };
    await writeFileAtomic(file, ordered);
    for (const { echeance, ...mark } of marks) await suivi.mark(root, echeance, mark, fichier).catch(() => undefined);
    return fichier;
  };

  let queue: Promise<unknown> = Promise.resolve();
  const enqueue = <T>(task: () => Promise<T>) => { const run = queue.then(task, task); queue = run.catch(() => undefined); return run; };

  const write = (op: unknown, docPath: unknown, data: unknown, base?: unknown, english = false) => enqueue(async () => {
    if (typeof docPath !== 'string' || !/^[A-Za-z0-9][^\0]*$/.test(docPath) || docPath.includes('..')) throw new TypeError('Chemin invalide.');
    if (!['set', 'update', 'delete'].includes(op as string)) throw new TypeError('Opération : set, update ou delete.');
    if (op !== 'delete' && !isObject(data)) throw new TypeError('Données : objet attendu.');
    const matter = await targetOf(docPath, english);
    if (matter) return writeMatter(matter, op as string, data as Json | undefined, Array.isArray(base) ? base : undefined, english);
    if (isMatterDoc(docPath) && op !== 'delete') throw new TypeError(english ? 'Use an existing matter ID. Call read_board with projects/cabinet/matters to get the IDs.' : "Un dossier vient de son fichier de suivi : il ne s'ajoute pas au tableau.");
    if (op === 'delete') { database.prepare('DELETE FROM pm_board_docs WHERE path=?').run(docPath); return; }
    const existing = central()[docPath];
    if (op === 'update' && !existing) throw new TypeError(english ? 'Document not found. Check the path with read_board and try again.' : `Document absent : ${docPath}`);
    save.run(docPath, JSON.stringify(op === 'set' ? data : merge(existing, data as Json)));
  });

  const read = async (docPath: string) => {
    if (docPath.startsWith('/') || docPath.includes('..') || docPath.includes('\\')) {
      throw new TypeError('Set path to a board path, for example projects/cabinet/matters. Do not use a file path.');
    }
    const { docs } = await current();
    if (Object.hasOwn(docs, docPath)) return docs[docPath];
    const depth = docPath.split('/').length + 1;
    const children = Object.entries(docs).filter(([key]) => key.startsWith(`${docPath}/`) && key.split('/').length === depth);
    if (!children.length) {
      const ids = Object.keys(docs).filter(isMatterDoc).map((key) => key.slice(MATTERS.length));
      throw new TypeError(`No document or direct child found. Use projects/cabinet, projects/cabinet/matters or projects/cabinet/matters/<id>. ${ids.length ? `Matter IDs: ${ids.join(', ')}.` : 'No matters exist.'}`);
    }
    return Object.fromEntries(children.map(([key, value]) => [key.slice(key.lastIndexOf('/') + 1), value]));
  };

  return {
    current,
    write,
    read,
    async command(input: Json) {
      const english = input.language === 'en';
      if (english && input.commande === 'ecrire' && (typeof input.chemin !== 'string' || !/^[A-Za-z0-9][^\0\\]*$/.test(input.chemin) || input.chemin.includes('..'))) throw new TypeError(WRITE_PATH_ERROR);
      if (typeof input.chemin !== 'string' || !input.chemin) throw new TypeError(input.commande === 'lire' && input.language === 'en' ? 'Set path to a board path, for example projects/cabinet/matters.' : 'chemin requis (ex. projects/cabinet/requests/<id>).');
      if (input.commande === 'lire') return JSON.stringify(await read(input.chemin), null, 2);
      const data = parseRaw(typeof input.donnees === 'string' ? input.donnees : JSON.stringify(input.donnees ?? null));
      if (!data) throw new TypeError(english ? 'Set data to a JSON object with the document fields.' : 'donnees : objet JSON attendu.');
      const exists = await targetOf(input.chemin, english) !== null || central()[input.chemin] !== undefined;
      const file = await write(exists ? 'update' : 'set', input.chemin, data, undefined, english);
      if (english) return `Written: ${input.chemin}.` + (file ? ` Updated the matter in its deadline file ${file}.` : '');
      return `Écrit : ${input.chemin}`;
    },
  };
}

export function createBoardRouter(board: ReturnType<typeof createBoardService>) {
  const router = express.Router();
  const fail = (response: express.Response, error: unknown) => response.status(400).json({ error: error instanceof Error ? error.message : 'Board indisponible.' });
  router.get('/', (request, response) => {
    board.current().then(({ rev, docs }) => { response.json(request.query.rev === rev ? { rev } : { rev, docs }); }, (error: unknown) => fail(response, error));
  });
  router.post('/', express.json({ limit: '20mb' }), (request, response) => {
    const { op, path: docPath, data, base } = (request.body ?? {}) as Json;
    board.write(op, docPath, data, base).then(() => { response.json({ ok: true }); }, (error: unknown) => fail(response, error));
  });
  return router;
}
