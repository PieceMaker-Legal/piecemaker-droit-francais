import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import Database from 'better-sqlite3';

import { partyHistoryOperations } from '../../../../plugins/piecemaker-dossier/src/party-history.js';
import { KnowledgeStore } from '../../../../plugins/piecemaker-dossier/src/knowledge.js';
import { createKnowledgePipeline } from '../pipeline.js';
import { createSqlTool } from '../sql-tool.js';

const PROJECT_ONE = 'a1b2c3d4-aaaa-4000-8000-000000000001';
const PROJECT_TWO = '3f2a9c11-bbbb-4000-8000-000000000002';
const PROJECT_THREE = '7b01de22-cccc-4000-8000-000000000003';
const PERSON = 'entity:PERSONNE_PHYSIQUE_01';
const COMPANY = 'entity:PERSONNE_MORALE_01';
const PIECE = 'document:piece-1';
const PASSWORD_HASH = 'hash-secret-123456';
const API_KEY = 'sk-api-secret-987654';

type Renamer = (projectId: string, piecePath: string, name: string) => Promise<{ previous: string; current: string }>;
type Fixture = {
  directory: string;
  roots: Record<string, string>;
  appDb: InstanceType<typeof Database>;
  store: KnowledgeStore;
  tool: ReturnType<typeof createSqlTool>;
  calls: Array<[string, string, string]>;
  setRenamer(renamer: Renamer): void;
  setNow(value: Date): void;
  run(requete: string, cwd?: string | null): Promise<string>;
  rows(sql: string, ...parameters: unknown[]): Array<Record<string, unknown>>;
  exclusions(): { values: string[]; liens: Array<Record<string, string>> };
  cleanup(): void;
};

function fixture(): Fixture {
  const directory = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'piecemaker-sql-tool-')));
  const termsFile = path.join(directory, 'institutional-terms.json');
  process.env.PIECEMAKER_INSTITUTIONAL_TERMS = termsFile;
  const roots = { one: path.join(directory, 'dupont-martin'), two: path.join(directory, 'exemple'), three: path.join(directory, 'dupont-bis') };
  for (const root of Object.values(roots)) fs.mkdirSync(path.join(root, 'sous', 'dossier'), { recursive: true });
  const databasePath = path.join(directory, 'auth.db');
  const appDb = new Database(databasePath);
  appDb.exec(`CREATE TABLE projects (project_id TEXT PRIMARY KEY NOT NULL, project_path TEXT NOT NULL UNIQUE, custom_project_name TEXT DEFAULT NULL);
    CREATE TABLE users (id INTEGER PRIMARY KEY, username TEXT, password_hash TEXT);
    CREATE TABLE api_keys (id INTEGER PRIMARY KEY, key_name TEXT, api_key TEXT);
    CREATE TABLE app_config (key TEXT PRIMARY KEY, value TEXT NOT NULL)`);
  appDb.prepare('INSERT INTO users(username, password_hash) VALUES (?, ?)').run('avocat', PASSWORD_HASH);
  appDb.prepare('INSERT INTO api_keys(key_name, api_key) VALUES (?, ?)').run('cle', API_KEY);
  appDb.prepare('INSERT INTO app_config(key, value) VALUES (?, ?)').run('jwt_secret', 'jwt-secret-abcdef123456');
  const insertProject = appDb.prepare('INSERT INTO projects(project_id, project_path, custom_project_name) VALUES (?, ?, ?)');
  insertProject.run(PROJECT_ONE, roots.one, 'Dupont c. Martin');
  insertProject.run(PROJECT_TWO, roots.two, 'Société Exemple');
  insertProject.run(PROJECT_THREE, roots.three, null);
  const store = new KnowledgeStore(appDb);
  store.update({ projectId: PROJECT_ONE, operations: [
    { op: 'upsertNode', node: { id: PERSON, kind: 'person', label: 'Jean Dupont', aliases: ['Dupont'], data: { code: 'PERSONNE_PHYSIQUE_01' } } },
    { op: 'upsertMapping', mapping: { nodeId: PERSON, real: 'Jean Dupont', masked: 'PERSONNE_PHYSIQUE_01' } },
    { op: 'upsertMapping', mapping: { nodeId: PERSON, real: 'Dupont', masked: 'PERSONNE_PHYSIQUE_01' } },
    { op: 'upsertNode', node: { id: 'entity:PERSONNE_PHYSIQUE_02', kind: 'person', label: "Jean D'Arc", data: { code: 'PERSONNE_PHYSIQUE_02' } } },
    { op: 'upsertMapping', mapping: { nodeId: 'entity:PERSONNE_PHYSIQUE_02', real: "Jean D'Arc", masked: 'PERSONNE_PHYSIQUE_02' } },
    { op: 'upsertNode', node: { id: COMPANY, kind: 'company', label: 'Société Exemple SAS', aliases: ['Société Exemple'], data: { code: 'PERSONNE_MORALE_01' } } },
    { op: 'upsertMapping', mapping: { nodeId: COMPANY, real: 'Société Exemple SAS', masked: 'PERSONNE_MORALE_01' } },
    { op: 'upsertMapping', mapping: { nodeId: COMPANY, real: 'Société Exemple', masked: 'PERSONNE_MORALE_01' } },
    { op: 'upsertNode', node: { id: PIECE, kind: 'document', label: '2024-01-09_Facture.pdf', data: { path: path.join(roots.one, '2024-01-09_Facture.pdf') }, date: '2024-01-09' } },
    { op: 'upsertNode', node: { id: 'document:piece-2', kind: 'document', label: '2024-02-01_Courrier.pdf', data: {} } },
    { op: 'upsertNode', node: { id: 'document:fuite', kind: 'document', label: `copie ${API_KEY} ici`, data: {} } },
    { op: 'link', link: { fromNodeId: PIECE, toNodeId: PERSON, relation: 'mentions' } },
    { op: 'link', link: { fromNodeId: PIECE, toNodeId: COMPANY, relation: 'mentions' } },
    { op: 'cite', citation: { fromNodeId: PIECE, toNodeId: PERSON, relation: 'mentions', texte: 'Facture adressée à Jean Dupont.', pieceId: PIECE } },
  ] });

  const calls: Array<[string, string, string]> = [];
  let renamer: Renamer = async () => { throw new Error('renommage non prévu'); };
  let current = new Date('2026-10-05T10:00:00Z');
  const tool = createSqlTool({
    databasePath,
    dataRoot: directory,
    now: () => current,
    rename: async (projectId, piecePath, name) => { calls.push([projectId, piecePath, name]); return renamer(projectId, piecePath, name); },
  });
  const rows = (sql: string, ...parameters: unknown[]) => appDb.prepare(sql).all(...parameters) as Array<Record<string, unknown>>;
  return {
    directory,
    roots,
    appDb,
    store,
    tool,
    calls,
    setRenamer: (value) => { renamer = value; },
    setNow: (value) => { current = value; },
    run: (requete, cwd) => tool.execute({ requete, cwd: cwd === undefined ? roots.one : cwd ?? undefined }),
    rows,
    exclusions: () => {
      const row = rows("SELECT data_json FROM piecemaker_nodes WHERE project_id=? AND id='system:gliner-exclusions'", PROJECT_ONE)[0];
      const data = row ? JSON.parse(String(row.data_json)) as { values?: string[]; liens?: Array<Record<string, string>> } : {};
      return { values: data.values ?? [], liens: data.liens ?? [] };
    },
    cleanup: () => {
      delete process.env.PIECEMAKER_INSTITUTIONAL_TERMS;
      try { tool.close(); } catch {}
      appDb.close();
      fs.rmSync(directory, { recursive: true, force: true });
    },
  };
}

async function withFixture(body: (context: Fixture) => Promise<void>): Promise<void> {
  const context = fixture();
  try {
    await body(context);
  } finally {
    context.cleanup();
  }
}

test('refuse toute requête qui nomme une table de secrets, quelle que soit la forme', () => withFixture(async ({ run }) => {
  const refused = [
    'SELECT * FROM users',
    "SELECT * FROM 'users'",
    'SELECT * FROM [users]',
    'SELECT * FROM main.users',
    'SELECT * FROM/**/users/**/',
    "SELECT * FROM pragma_table_info('users')",
    "SELECT * /* ' */ FROM users",
    "SELECT * -- '\n FROM users",
    "SELECT '/Users/jean/Dossier/piece.pdf' FROM users",
    "SELECT '/Users/jean' /* ' */ FROM users",
    "SELECT '/Users/jean' -- '\n FROM users",
    "SELECT '/Users/jean' FROM 'users'",
    'SELECT * FROM "users"',
    "SELECT '/Users/jean/users'",
    'SELECT "/Users/jean"',
    'SELECT [/Users/jean]',
    'SELECT `/Users/jean`',
    "SELECT 1 /* '/Users/jean' */",
    "SELECT '/Users/jean",
    "SELECT '/Users/jean' /*",
    "SELECT '/Users/jean' FROM",
    ...['api_keys', 'user_credentials', 'vapid_keys', 'piecemaker_telegram_bots', 'app_config'].map(table => `SELECT '/Users/jean/${table}/piece.pdf'`),
    'select * from MAIN.users',
    'SELECT * FROM "USERS"',
    'SELECT * FROM [api_keys]',
    'SELECT * FROM `user_credentials`',
    'WITH copie AS (SELECT * FROM users) SELECT * FROM copie',
    'CREATE VIEW vue AS SELECT * FROM vapid_keys',
    "ATTACH DATABASE 'autre.db' AS users",
    'SELECT token FROM piecemaker_telegram_bots',
    'SELECT value FROM app_config',
    'SELECT 1; SELECT password_hash FROM users',
    'SELECT * FROM x.[us"ers]',
  ];
  for (const requete of refused) await assert.rejects(run(requete), /secret tables/, requete);
  for (const requete of ['SELECT 1 AS piecemaker_users_x', 'SELECT 1 AS users_x', 'SELECT 1 AS xusers', 'SELECT 1 AS "api_keys_copie"']) {
    assert.equal(await run(requete), `${requete.split(' AS ')[1].replace(/"/g, '')}\n1`, requete);
  }
}));

test('autorise uniquement le segment /Users/ dans une chaîne SQL', () => withFixture(async ({ run }) => {
  const sql = `SELECT /* ' */ '/Users/Jean/O''Neil/users/piece.pdf' AS "path'"`;
  assert.equal(await run(sql), "path'\n/Users/Jean/O'Neil/users/piece.pdf");
}));

test('remplace par [secret] toute valeur secrète recopiée dans un résultat ou une erreur', () => withFixture(async ({ run }) => {
  assert.equal(await run("SELECT label FROM piecemaker_nodes WHERE id='document:fuite'"), 'label\ncopie [secret] ici');
  await assert.rejects(run(`SELECT no_such_column_${API_KEY.replace(/-/g, '_')} FROM piecemaker_nodes`), (error: Error) => !error.message.includes(API_KEY));
  await assert.rejects(run(`SELECT * FROM nom_${PASSWORD_HASH.replace(/-/g, '_')}`), (error: Error) => !error.message.includes(PASSWORD_HASH));
  assert.equal(await run(`SELECT '${PASSWORD_HASH}' AS cle`), 'cle\n[secret]');
}));

test('les voies de contournement du moteur restent fermées', () => withFixture(async ({ run }) => {
  await assert.rejects(run("SELECT load_extension('inexistant')"));
  await assert.rejects(run('SELECT * FROM sqlite_dbpage'));
  await assert.rejects(run("UPDATE sqlite_master SET name='x' WHERE type='table'"));
}));

test('masque les noms réels du résultat et démasque les codes de la requête', () => withFixture(async ({ run }) => {
  assert.equal(await run(`SELECT label FROM piecemaker_nodes WHERE id='${PERSON}'`), 'label\nPERSONNE_PHYSIQUE_01');
  assert.equal(await run("SELECT id FROM piecemaker_nodes WHERE label='PERSONNE_PHYSIQUE_01'"), `id\n${PERSON}`);
  assert.equal(await run("SELECT id FROM piecemaker_nodes WHERE label='personne_physique_01'"), `id\n${PERSON}`);
  assert.equal(await run("SELECT id FROM piecemaker_nodes WHERE label LIKE '%PERSONNE_MORALE_01%'"), `id\n${COMPANY}`);
  assert.equal(await run("SELECT label FROM piecemaker_nodes WHERE id='entity:PERSONNE_PHYSIQUE_02'"), 'label\nPERSONNE_PHYSIQUE_02');
  assert.equal(await run("SELECT id FROM piecemaker_nodes WHERE label='PERSONNE_PHYSIQUE_02'"), 'id\nentity:PERSONNE_PHYSIQUE_02');
  assert.equal(await run(`SELECT to_node_id FROM piecemaker_links WHERE to_node_id='${PERSON}'`), `to_node_id\n${PERSON}`);
  assert.equal(await run("SELECT node_id FROM piecemaker_mappings WHERE masked_value='PERSONNE_PHYSIQUE_01' AND real_value='Jean Dupont'"), `node_id\n${PERSON}`);
  assert.equal(await run("SELECT json_extract(data_json,'$.code') AS code FROM piecemaker_nodes WHERE json_extract(data_json,'$.code')='PERSONNE_PHYSIQUE_01'"), 'code\nPERSONNE_PHYSIQUE_01');
  assert.equal(await run('SELECT real_value FROM piecemaker_mappings WHERE node_id=\'entity:PERSONNE_PHYSIQUE_01\' ORDER BY real_value'), 'real_value\nPERSONNE_PHYSIQUE_01\nPERSONNE_PHYSIQUE_01');
}));

test('une requête déjà démasquée par le proxy retrouve les mêmes lignes que sa forme codée', () => withFixture(async ({ run }) => {
  assert.equal(await run("SELECT label FROM piecemaker_nodes WHERE id='entity:Jean Dupont'"), 'label\nPERSONNE_PHYSIQUE_01');
  assert.equal(await run("SELECT id FROM piecemaker_nodes WHERE id LIKE 'entity:%Jean D''Arc'"), 'id\nentity:PERSONNE_PHYSIQUE_02');
  assert.equal(await run("SELECT to_node_id FROM piecemaker_links WHERE to_node_id IN ('entity:Jean Dupont','entity:Société Exemple SAS') ORDER BY to_node_id"), `to_node_id\n${COMPANY}\n${PERSON}`);
  assert.equal(await run("SELECT node_id FROM piecemaker_mappings WHERE masked_value='Jean Dupont' AND real_value='Jean Dupont'"), `node_id\n${PERSON}`);
  assert.equal(await run("SELECT node_id FROM piecemaker_mappings WHERE masked_value = 'Jean D''Arc'"), 'node_id\nentity:PERSONNE_PHYSIQUE_02');
  assert.equal(await run("SELECT id FROM piecemaker_nodes WHERE json_extract(data_json,'$.code')='Jean Dupont'"), `id\n${PERSON}`);
}));

test('une entité homonyme garde dans son libellé le code de son propre identifiant', () => withFixture(async ({ run, store }) => {
  const twin = 'entity:PERSONNE_MORALE_02';
  store.update({ projectId: PROJECT_TWO, operations: [
    { op: 'upsertNode', node: { id: twin, kind: 'company', label: 'Société Exemple SAS', aliases: [], data: { code: 'PERSONNE_MORALE_02' } } },
    { op: 'upsertMapping', mapping: { nodeId: twin, real: 'Société Exemple SAS', masked: 'PERSONNE_MORALE_02' } },
  ] });
  assert.equal(
    await run("SELECT id, label FROM piecemaker_nodes WHERE kind='company' ORDER BY id"),
    `id\tlabel\n${COMPANY}\tPERSONNE_MORALE_01\n${twin}\tPERSONNE_MORALE_02`,
  );
}));

test("un nom partagé n'est pas attribué à l'autre personne par le prénom qu'il contient", () => withFixture(async ({ run, store }) => {
  const [first, second] = ['entity:PERSONNE_PHYSIQUE_05', 'entity:PERSONNE_PHYSIQUE_06'];
  store.update({ projectId: PROJECT_TWO, operations: [
    { op: 'upsertNode', node: { id: first, kind: 'person', label: 'Paul Lefèvre', aliases: [], data: { code: 'PERSONNE_PHYSIQUE_05' } } },
    { op: 'upsertMapping', mapping: { nodeId: first, real: 'Paul Lefèvre', masked: 'PERSONNE_PHYSIQUE_05' } },
    { op: 'upsertMapping', mapping: { nodeId: first, real: 'Paul', masked: 'PERSONNE_PHYSIQUE_05' } },
  ] });
  store.update({ projectId: PROJECT_THREE, operations: [
    { op: 'upsertNode', node: { id: second, kind: 'person', label: 'Paul Lefèvre', aliases: [], data: { code: 'PERSONNE_PHYSIQUE_06' } } },
    { op: 'upsertMapping', mapping: { nodeId: second, real: 'Paul Lefèvre', masked: 'PERSONNE_PHYSIQUE_06' } },
  ] });
  assert.equal(await run(`SELECT id, label FROM piecemaker_nodes WHERE id='${second}'`), `id\tlabel\n${second}\tPERSONNE_PHYSIQUE_06`);
}));

test('met en forme la lecture : en-tête, tabulations, NULL écrit ∅, JSON intact', () => withFixture(async ({ run }) => {
  assert.equal(
    await run("SELECT id, doc_date, json_extract(data_json,'$.path') IS NULL AS sans_chemin, data_json FROM piecemaker_nodes WHERE id IN ('document:piece-2') ORDER BY id"),
    'id\tdoc_date\tsans_chemin\tdata_json\ndocument:piece-2\t∅\t1\t{}',
  );
  assert.equal(await run("SELECT id FROM piecemaker_nodes WHERE id='absent'"), 'id');
}));

test('indique comment fournir un identifiant puis retrouver le code attribué', () => withFixture(async ({ run }) => {
  await assert.rejects(run("INSERT INTO piecemaker_nodes(project_id,kind,label) VALUES(dossier(),'person','Luc Exemple')"),
    /piecemaker_nodes.id\nSupply a unique id.*manual:1.*New ID.*entity:CODE/);
  const result = await run("INSERT INTO piecemaker_nodes(project_id,id,kind,label) VALUES(dossier(),'manual:1','person','Luc Exemple')");
  assert.match(result, /New ID: manual:1 → entity:/);
}));

test('refuse les lots de lectures et conserve les lots avec écriture', () => withFixture(async ({ run }) => {
  for (const sql of ['SELECT 1; SELECT 2', "SELECT '; UPDATE'; -- test\n SELECT 2;", "WITH t AS (SELECT 1) SELECT replace('a','a','b') FROM t; SELECT 2"]) {
    await assert.rejects(run(sql), { message: 'Send one SELECT per call.' });
  }
  assert.equal(await run("SELECT ';' AS value"), 'value\n;');
  assert.equal(await run("SELECT 1; WITH t AS (SELECT 1) UPDATE piecemaker_nodes SET data_json='{}' WHERE id='document:piece-2'"), '1 row changed');
}));

test('une écriture sans ligne correspondante indique zéro modification', () => withFixture(async ({ run }) => {
  assert.equal(await run("UPDATE piecemaker_nodes SET label='Exemple' WHERE id='absent'"), '0 rows changed');
}));

test('une écriture renvoie le nombre de lignes modifiées', () => withFixture(async ({ run, rows }) => {
  assert.equal(await run("UPDATE piecemaker_nodes SET data_json='{\"nature\":\"courrier\"}' WHERE id='document:piece-2'"), '1 row changed');
  assert.equal(
    await run("INSERT INTO piecemaker_nodes(project_id,id,kind,label) VALUES(dossier(),'document:a','document','a'); INSERT INTO piecemaker_nodes(project_id,id,kind,label) VALUES(dossier(),'document:b','document','b')"),
    '2 rows changed',
  );
  assert.equal(rows("SELECT COUNT(*) AS n FROM piecemaker_nodes WHERE id IN ('document:a','document:b')")[0].n, 2);
}));

test('une instruction qui échoue annule toute la requête', () => withFixture(async ({ run, rows }) => {
  await assert.rejects(run("INSERT INTO piecemaker_nodes(project_id,id,kind,label) VALUES(dossier(),'document:z','document','z'); INSERT INTO piecemaker_nodes(project_id,id,kind,label) VALUES(dossier(),'document:z','document','doublon')"));
  assert.equal(rows("SELECT COUNT(*) AS n FROM piecemaker_nodes WHERE id='document:z'")[0].n, 0);
}));

test('les dates, search_text et updated_at sont automatiques', () => withFixture(async ({ run, rows, appDb }) => {
  await run("INSERT INTO piecemaker_nodes(project_id,id,kind,label,aliases_json) VALUES(dossier(),'autre:nouveau','other','Éloïse Martin','[\"Ça Va\"]')");
  const inserted = rows("SELECT created_at, updated_at, search_text FROM piecemaker_nodes WHERE id='autre:nouveau'")[0];
  assert.match(String(inserted.created_at), /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
  assert.match(String(inserted.updated_at), /^\d{4}-\d{2}-\d{2}T/);
  assert.equal(inserted.search_text, 'eloise martin\u0000ca va');

  const stale = '2000-01-01T00:00:00.000Z';
  appDb.prepare("UPDATE piecemaker_nodes SET updated_at=? WHERE id='autre:nouveau'").run(stale);
  appDb.prepare('UPDATE piecemaker_links SET updated_at=? WHERE to_node_id=?').run(stale, PERSON);
  await run("UPDATE piecemaker_nodes SET label='Ève Durand' WHERE id='autre:nouveau'");
  const updated = rows("SELECT updated_at, search_text FROM piecemaker_nodes WHERE id='autre:nouveau'")[0];
  assert.notEqual(updated.updated_at, stale);
  assert.equal(updated.search_text, 'eve durand\u0000ca va');
  await run(`UPDATE piecemaker_links SET data_json='{"x":1}' WHERE to_node_id='${PERSON}'`);
  assert.notEqual(rows('SELECT updated_at FROM piecemaker_links WHERE to_node_id=?', PERSON)[0].updated_at, stale);
}));

test('masque le nouveau libellé et conserve les anciens masques', () => withFixture(async ({ run }) => {
  const result = await run(`UPDATE piecemaker_nodes SET label='Zetabio Holding' WHERE id='${COMPANY}' RETURNING label`);
  assert.equal(result, 'label\nPERSONNE_MORALE_01\n1 row changed');
  assert.equal(await run(`SELECT label, 'Société Exemple SAS' AS previous FROM piecemaker_nodes WHERE id='${COMPANY}'`),
    'label\tprevious\nPERSONNE_MORALE_01\tPERSONNE_MORALE_01');
}));

test('masque un alias ajouté sans modifier le libellé', () => withFixture(async ({ run }) => {
  await run(`UPDATE piecemaker_nodes SET aliases_json=json_array('Lilabio') WHERE id='${COMPANY}'`);
  assert.equal(await run(`SELECT aliases_json FROM piecemaker_nodes WHERE id='${COMPANY}'`), 'aliases_json\n["PERSONNE_MORALE_01"]');
}));

test('masque le libellé et les alias modifiés dans un lot avec le nouveau code SQL', () => withFixture(async ({ run }) => {
  await run(`UPDATE piecemaker_nodes SET label='Zetabio Holding' WHERE id='${COMPANY}';
    UPDATE piecemaker_nodes SET aliases_json=json_array('Lilabio') WHERE id='${COMPANY}';
    UPDATE piecemaker_mappings SET masked_value='PERSONNE_MORALE_09' WHERE node_id='${COMPANY}';
    UPDATE piecemaker_nodes SET data_json=json_set(data_json,'$.code','PERSONNE_MORALE_09') WHERE id='${COMPANY}'`);
  assert.equal(await run(`SELECT label, aliases_json, json_extract(data_json,'$.code') AS code FROM piecemaker_nodes WHERE id='${COMPANY}'`),
    'label\taliases_json\tcode\nPERSONNE_MORALE_09\t["PERSONNE_MORALE_09"]\tPERSONNE_MORALE_09');
}));

test('masque une apostrophe dans le nouveau nom', () => withFixture(async ({ run }) => {
  await run(`UPDATE piecemaker_nodes SET label='Luc D''Exemple' WHERE id='${PERSON}'`);
  assert.equal(await run(`SELECT label FROM piecemaker_nodes WHERE id='${PERSON}'`), 'label\nPERSONNE_PHYSIQUE_01');
}));

test('masque le libellé après un changement d’identifiant dans le même lot', () => withFixture(async ({ run, store }) => {
  store.update({ projectId: PROJECT_ONE, operations: [
    { op: 'upsertNode', node: { id: 'a', kind: 'company', label: 'Zetabio', aliases: [], data: {} } },
  ] });
  await run("UPDATE piecemaker_nodes SET label='Zetabio Holding' WHERE id='a'; UPDATE piecemaker_nodes SET id='b' WHERE id='a'");
  assert.equal(await run("SELECT label FROM piecemaker_nodes WHERE kind='company' AND id<>'entity:PERSONNE_MORALE_01'"), 'label\nPERSONNE_MORALE_02');
}));

test('masque le libellé quand une pièce devient une société', () => withFixture(async ({ run, store }) => {
  store.update({ projectId: PROJECT_ONE, operations: [
    { op: 'upsertNode', node: { id: 'document:example', kind: 'document', label: 'Zetabio Holding', aliases: [], data: {} } },
  ] });
  await run("UPDATE piecemaker_nodes SET kind='company' WHERE id='document:example'");
  assert.equal(await run("SELECT label FROM piecemaker_nodes WHERE kind='company' AND id<>'entity:PERSONNE_MORALE_01'"), 'label\nPERSONNE_MORALE_02');
}));

test('attribue un code à une entité modifiée sans masque', () => withFixture(async ({ run, store }) => {
  store.update({ projectId: PROJECT_ONE, operations: [
    { op: 'upsertNode', node: { id: 'manual:company', kind: 'company', label: 'Zetabio Holding', aliases: [], data: {} } },
  ] });
  assert.match(await run("UPDATE piecemaker_nodes SET aliases_json=json_array('Lilabio') WHERE id='manual:company'"), /New ID: manual:company → entity:PERSONNE_MORALE_02/);
  assert.equal(await run("SELECT label, aliases_json FROM piecemaker_nodes WHERE id='entity:PERSONNE_MORALE_02'"),
    'label\taliases_json\nPERSONNE_MORALE_02\t["PERSONNE_MORALE_02"]');
}));

test('conserve les deux associations pour une forme partagée dans le dossier', () => withFixture(async ({ run, rows }) => {
  await run(`UPDATE piecemaker_nodes SET aliases_json=json_array('Jean Dupont') WHERE id='${COMPANY}'`);
  assert.equal(rows("SELECT node_id FROM piecemaker_mappings WHERE real_value='Jean Dupont'").length, 2);
  assert.equal(await run(`SELECT id, aliases_json FROM piecemaker_nodes WHERE id='${COMPANY}'`),
    `id\taliases_json\n${COMPANY}\t["PERSONNE_MORALE_01"]`);
}));

test('une annulation ne laisse aucun nouveau masque', () => withFixture(async ({ run, rows }) => {
  await assert.rejects(run(`UPDATE piecemaker_nodes SET label='Zetabio Holding' WHERE id='${COMPANY}';
    UPDATE piecemaker_nodes SET aliases_json='invalid' WHERE id='${COMPANY}'`));
  assert.equal(rows("SELECT * FROM piecemaker_mappings WHERE real_value='Zetabio Holding'").length, 0);
  assert.equal(await run(`SELECT label FROM piecemaker_nodes WHERE id='${COMPANY}'`), 'label\nPERSONNE_MORALE_01');
}));

test('une écriture sans changement de nom ne recrée pas un masque absent', () => withFixture(async ({ run, rows }) => {
  await run(`DELETE FROM piecemaker_mappings WHERE node_id='${PERSON}' AND real_value='Dupont'`);
  await run(`UPDATE piecemaker_nodes SET label=label, aliases_json=aliases_json, data_json='{}' WHERE id='${PERSON}'`);
  assert.equal(rows('SELECT * FROM piecemaker_mappings WHERE node_id=?', PERSON).length, 1);
  assert.equal(await run(`SELECT label FROM piecemaker_nodes WHERE id='${PERSON}'`), 'label\nPERSONNE_PHYSIQUE_01');
}));

test('une nouvelle personne reçoit un code, un masque et l\'identifiant entity:CODE', () => withFixture(async ({ run, rows, store }) => {
  const result = await run("INSERT INTO piecemaker_nodes(project_id,id,kind,label) VALUES(dossier(),'manuel:1','person','Marie Curie')");
  assert.match(result, /^1 row changed\nNew ID: manuel:1 → entity:PERSONNE_PHYSIQUE_03$/);
  assert.equal(rows("SELECT COUNT(*) AS n FROM piecemaker_nodes WHERE id='manuel:1'")[0].n, 0);
  assert.deepEqual(rows("SELECT node_id, real_value, masked_value FROM piecemaker_mappings WHERE real_value='Marie Curie'"), [{ node_id: 'entity:PERSONNE_PHYSIQUE_03', real_value: 'Marie Curie', masked_value: 'PERSONNE_PHYSIQUE_03' }]);
  assert.equal(JSON.parse(String(rows("SELECT data_json FROM piecemaker_nodes WHERE id='entity:PERSONNE_PHYSIQUE_03'")[0].data_json)).code, 'PERSONNE_PHYSIQUE_03');
  assert.equal(await run("SELECT label FROM piecemaker_nodes WHERE id='entity:PERSONNE_PHYSIQUE_03'"), 'label\nPERSONNE_PHYSIQUE_03');
  assert.equal(await run("SELECT id FROM piecemaker_nodes WHERE label='Marie Curie'"), 'id\nentity:PERSONNE_PHYSIQUE_03');
  assert.ok(store.snapshot(PROJECT_ONE).nodes.some((node) => node.id === 'entity:PERSONNE_PHYSIQUE_03'));

  const company = await run("INSERT INTO piecemaker_nodes(project_id,id,kind,label,aliases_json) VALUES(dossier(),'manuel:2','company','Atelier Lilas SARL','[\"Atelier Lilas\"]')");
  assert.match(company, /New ID: manuel:2 → entity:PERSONNE_MORALE_02$/);
  assert.equal(rows("SELECT COUNT(*) AS n FROM piecemaker_mappings WHERE node_id='entity:PERSONNE_MORALE_02'")[0].n, 2);
}));

test('le résultat d\'une insertion renvoie déjà le nom masqué', () => withFixture(async ({ run }) => {
  const result = await run("INSERT INTO piecemaker_nodes(project_id,id,kind,label) VALUES(dossier(),'manuel:1','person','Marie Curie') RETURNING id, label");
  assert.equal(result, 'id\tlabel\nmanuel:1\tPERSONNE_PHYSIQUE_03\n1 row changed\nNew ID: manuel:1 → entity:PERSONNE_PHYSIQUE_03');
}));

test('une adresse insérée reçoit un masque sans changer son identifiant', () => withFixture(async ({ run, rows }) => {
  const result = await run("INSERT INTO piecemaker_nodes(project_id,id,kind,label) VALUES(dossier(),'manuel:adresse','address','12 rue des Lilas, Paris')");
  assert.equal(result, '1 row changed');
  assert.equal(rows("SELECT COUNT(*) AS n FROM piecemaker_mappings WHERE node_id='manuel:adresse'")[0].n, 1);
  assert.equal(await run("SELECT label FROM piecemaker_nodes WHERE id='manuel:adresse'"), 'label\nADRESSE_01');
}));

test('supprimer une entité l\'exclut du dossier', () => withFixture(async ({ run, rows, exclusions }) => {
  assert.equal(await run(`DELETE FROM piecemaker_nodes WHERE id='${PERSON}'`), '1 row changed');
  assert.deepEqual([...exclusions().values].sort(), ['Dupont', 'Jean Dupont']);
  assert.equal(exclusions().liens.length, 0);
  assert.equal(rows("SELECT COUNT(*) AS n FROM piecemaker_mappings WHERE node_id=?", PERSON)[0].n, 0);
}));

test('supprimer une mention l\'exclut pour ce dossier', () => withFixture(async ({ run, exclusions }) => {
  await run(`DELETE FROM piecemaker_links WHERE from_node_id='${PIECE}' AND to_node_id='${PERSON}' AND relation='mentions'`);
  assert.deepEqual(exclusions().liens, [{ piece: PIECE, entite: PERSON, relation: 'mentions' }]);
  assert.deepEqual(exclusions().values, []);
}));

test('une suppression en cascade n\'enregistre pas d\'exclusion de mention', () => withFixture(async ({ run, exclusions }) => {
  await run(`DELETE FROM piecemaker_nodes WHERE id='${PIECE}'`);
  assert.deepEqual(exclusions(), { values: [], liens: [] });
  await run(`DELETE FROM piecemaker_nodes WHERE id='${COMPANY}'`);
  assert.deepEqual(exclusions().liens, []);
  assert.deepEqual([...exclusions().values].sort(), ['Société Exemple', 'Société Exemple SAS']);
}));

test('dossier() sans argument désigne le dossier de la session, sous-dossiers compris', () => withFixture(async ({ run, roots }) => {
  assert.equal(await run('SELECT dossier() AS id', roots.one), `id\n${PROJECT_ONE}`);
  assert.equal(await run('SELECT dossier() AS id', path.join(roots.two, 'sous', 'dossier')), `id\n${PROJECT_TWO}`);
  await assert.rejects(run('SELECT dossier()', os.tmpdir()), { message: 'No current case.' });
  await assert.rejects(run('SELECT dossier()', path.join(roots.one, '..')), { message: 'No current case.' });
  await assert.rejects(run('SELECT dossier()', null), { message: 'No current case.' });
}));

test('dossier() retient le plus long préfixe quand un dossier en contient un autre', () => withFixture(async ({ run, appDb, roots }) => {
  const nested = path.join(roots.one, 'sous');
  appDb.prepare('INSERT INTO projects(project_id, project_path, custom_project_name) VALUES (?, ?, ?)').run('c0ffee00-dddd-4000-8000-000000000004', nested, 'Imbriqué');
  assert.equal(await run('SELECT dossier() AS id', path.join(nested, 'dossier')), 'id\nc0ffee00-dddd-4000-8000-000000000004');
  assert.equal(await run('SELECT dossier() AS id', path.join(roots.one, 'autre')), `id\n${PROJECT_ONE}`);
}));

test('dossier(x) accepte un préfixe d\'identifiant, un nom, un code masqué', () => withFixture(async ({ run }) => {
  assert.equal(await run("SELECT dossier('3f2a9c') AS id"), `id\n${PROJECT_TWO}`);
  assert.equal(await run("SELECT dossier('3F2A9C11-bb') AS id"), `id\n${PROJECT_TWO}`);
  assert.equal(await run("SELECT dossier('Exemple') AS id"), `id\n${PROJECT_TWO}`);
  assert.equal(await run("SELECT dossier('societe EXEMPLE') AS id"), `id\n${PROJECT_TWO}`);
  assert.equal(await run("SELECT dossier('bis') AS id"), `id\n${PROJECT_THREE}`);
  assert.equal(await run("SELECT dossier('PERSONNE_MORALE_01') AS id"), `id\n${PROJECT_TWO}`);
  assert.equal(await run("SELECT dossier('Société Exemple SAS') AS id"), `id\n${PROJECT_TWO}`);
  assert.equal(await run("SELECT COUNT(*) AS n FROM piecemaker_nodes WHERE project_id=dossier('3f2a9c')"), 'n\n0');
  assert.equal(await run("SELECT COUNT(*) AS n FROM piecemaker_nodes WHERE project_id=dossier()"), 'n\n6');
}));

test('dossier() signale un nom ambigu sur une ligne, masqué, cinq candidats au plus', () => withFixture(async ({ run, appDb, directory }) => {
  await assert.rejects(run("SELECT dossier('Dupont')"), (error: Error) => {
    assert.match(error.message, /^Multiple cases match: [0-9a-f]{6} .+ ; [0-9a-f]{6} .+$/);
    assert.ok(!error.message.includes('\n'));
    assert.ok(!error.message.includes('Dupont'));
    assert.match(error.message, /PERSONNE_PHYSIQUE_01/);
    return true;
  });
  for (let index = 0; index < 7; index += 1) {
    appDb.prepare('INSERT INTO projects(project_id, project_path, custom_project_name) VALUES (?, ?, ?)').run(`d${index}00000-eeee-4000-8000-00000000000${index}`, path.join(directory, `lot-${index}`), `Lot Test ${index}`);
  }
  await assert.rejects(run("SELECT dossier('Lot Test')"), (error: Error) => {
    assert.equal(error.message.split(' ; ').length, 5);
    assert.ok(!error.message.includes('\n'));
    return true;
  });
  await assert.rejects(run("SELECT dossier('d9999')"), { message: 'No matching case.' });
}));

test('dossier() ne trouve rien pour un nom inconnu', () => withFixture(async ({ run }) => {
  await assert.rejects(run("SELECT dossier('Inconnu')"), { message: 'No matching case.' });
  await assert.rejects(run("SELECT dossier('')"), { message: 'No matching case.' });
}));

test('renommer une pièce par UPDATE du libellé renomme le fichier et renvoie le nouvel identifiant', () => withFixture(async ({ run, rows, store, calls, setRenamer, roots }) => {
  setRenamer(async (projectId, piecePath, name) => {
    const previous = path.relative(roots.one, piecePath);
    const current = `${name}${path.extname(previous)}`;
    const node = store.snapshot(projectId).nodes.find((candidate) => candidate.id === PIECE);
    store.update({ projectId, operations: [
      { op: 'renameNode', rename: { fromNodeId: PIECE, toNodeId: 'document:piece-renommee' } },
      { op: 'upsertNode', node: { id: 'document:piece-renommee', kind: 'document', label: current, aliases: node?.aliases ?? [], data: { ...(node?.data ?? {}), path: path.join(roots.one, current) } } },
    ] });
    return { previous, current };
  });
  const result = await run("UPDATE piecemaker_nodes SET label='2024-02-10_Facture client.pdf' WHERE id='document:piece-1'");
  assert.equal(result, '1 row changed\nNew ID: document:piece-1 → document:piece-renommee');
  assert.deepEqual(calls, [[PROJECT_ONE, path.join(roots.one, '2024-01-09_Facture.pdf'), '2024-02-10_Facture client']]);
  assert.equal(rows("SELECT COUNT(*) AS n FROM piecemaker_nodes WHERE id='document:piece-1'")[0].n, 0);
  assert.equal(rows("SELECT label FROM piecemaker_nodes WHERE id='document:piece-renommee'")[0].label, '2024-02-10_Facture client.pdf');
  assert.equal(rows("SELECT COUNT(*) AS n FROM piecemaker_links WHERE from_node_id='document:piece-renommee'")[0].n, 2);
}));

test('deux renommages après correction du chemin conservent le fichier et ses liens', () => withFixture(async ({ run, roots, store, setRenamer }) => {
  const root = roots.one;
  const filePath = path.join(root, 'Users/jean/Dossier/Exemple.pdf');
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, 'Exemple');
  const projects = { getProjectById: () => ({ project_id: PROJECT_ONE, project_path: root }) };
  const pipeline = createKnowledgePipeline({ applicationRoot: root, projects, store });
  setRenamer(pipeline.rename);
  let id = PIECE;
  const rename = (label: string) => run(`UPDATE piecemaker_nodes SET label='${label}' WHERE id='${id}'`);
  await assert.rejects(rename('2024-01-09_Exemple.pdf'), /File not found at the recorded path: .*Set data_json = json_set\(data_json, '\$\.path', '<new path>'\)\./);
  await run(`UPDATE piecemaker_nodes SET data_json=json_set(data_json,'$.path','${filePath}') WHERE id='${id}'`);
  for (const label of ['2024-01-09_Exemple.pdf', '2024-01-10_Copie.pdf']) {
    const nextPath = path.join(path.dirname(filePath), label);
    const nextId = `document:${crypto.createHash('sha256').update(path.relative(root, nextPath)).digest('hex')}`;
    assert.ok((await rename(label)).includes(`New ID: ${id} → ${nextId}`));
    const graph = store.snapshot(PROJECT_ONE);
    assert.ok(!graph.nodes.some(node => node.id === id));
    const node = graph.nodes.find(node => node.id === nextId);
    assert.equal(node?.label, label);
    assert.equal(node?.data.path, nextPath);
    assert.ok(fs.existsSync(nextPath));
    assert.deepEqual(graph.links.filter(link => link.fromNodeId === nextId).map(link => link.toNodeId).sort(), [COMPANY, PERSON].sort());
    id = nextId;
  }
}));

test('deux chemins équivalents bloquent le renommage avant le déplacement', () => withFixture(async ({ roots, store }) => {
  const root = roots.one;
  const file = 'Résumé.pdf';
  fs.writeFileSync(path.join(root, file), 'Exemple');
  const projects = { getProjectById: () => ({ project_id: PROJECT_ONE, project_path: root }) };
  const pipeline = createKnowledgePipeline({ applicationRoot: root, projects, store });
  store.update({ projectId: PROJECT_ONE, operations: [
    { op: 'upsertNode', node: { id: 'document:a', kind: 'document', label: file, aliases: [], data: { path: path.join(root, file) } } },
    { op: 'upsertNode', node: { id: 'document:b', kind: 'document', label: file, aliases: [], data: { path: file.normalize('NFD') } } },
  ] });
  await assert.rejects(pipeline.rename(PROJECT_ONE, file, '2024-01-09_Exemple'), /Plusieurs pièces/);
  assert.ok(fs.existsSync(path.join(root, file)));
  assert.ok(!fs.existsSync(path.join(root, '2024-01-09_Exemple.pdf')));
}));

test('un nouveau libellé de pièce ne crée pas de masque', () => withFixture(async ({ run, rows, setRenamer }) => {
  setRenamer(async () => ({ previous: '2024-01-09_Facture.pdf', current: '2024-01-09_Jean Dupont.pdf' }));
  await run(`UPDATE piecemaker_nodes SET label='2024-01-09_Jean Dupont.pdf' WHERE id='${PIECE}'`);
  assert.equal(rows('SELECT * FROM piecemaker_mappings WHERE node_id=?', PIECE).length, 0);
  assert.doesNotMatch(await run(`SELECT label FROM piecemaker_nodes WHERE id='${PIECE}'`), /Jean Dupont/);
}));

test('un renommage sans effet ne renvoie aucun décompte', () => withFixture(async ({ run, setRenamer }) => {
  setRenamer(async () => ({ previous: '2024-01-09_Facture.pdf', current: '2024-01-09_Facture.pdf' }));
  assert.equal(await run(`UPDATE piecemaker_nodes SET label='2024-01-09_Facture' WHERE id='${PIECE}'`), '');
  assert.equal(await run(`SELECT label FROM piecemaker_nodes WHERE id='${PIECE}'`), 'label\n2024-01-09_Facture.pdf');
}));

test('une pièce ne reçoit pas de masque et un libellé restauré ne compte pas dans un lot', () => withFixture(async ({ run, rows, setRenamer }) => {
  setRenamer(async () => { throw new Error('Missing file.'); });
  await assert.rejects(run(`UPDATE piecemaker_nodes SET label='2024-01-09_Jean Dupont.pdf' WHERE id='${PIECE}';
    UPDATE piecemaker_nodes SET label='Zetabio Holding' WHERE id='${COMPANY}'`), /^Error: 1 row changed\nRename failed/);
  assert.equal(rows('SELECT * FROM piecemaker_mappings WHERE node_id=?', PIECE).length, 0);
  assert.equal(await run(`SELECT label FROM piecemaker_nodes WHERE id='${COMPANY}'`), 'label\nPERSONNE_MORALE_01');
}));

test('un renommage refusé restaure le libellé et renvoie l\'erreur', () => withFixture(async ({ run, rows, calls, setRenamer }) => {
  setRenamer(async () => { throw new TypeError('Le nom doit commencer par une date AAAA-MM-JJ, suivie de « _ » et du titre de la pièce.'); });
  await assert.rejects(run("UPDATE piecemaker_nodes SET label='sans date' WHERE id='document:piece-1'"), (error: Error) => {
    assert.match(error.message, /Rename failed. Restored label \(2024-01-09_Facture\.pdf\)\. Use a label in the form YYYY-MM-DD_Title\./);
    assert.doesNotMatch(error.message, /rows? changed/);
    return true;
  });
  assert.equal(calls.length, 1);
  assert.equal(rows("SELECT label FROM piecemaker_nodes WHERE id='document:piece-1'")[0].label, '2024-01-09_Facture.pdf');
  for (const [source, expected] of [
    ['Le nom ne peut contenir aucun des caractères / \\ : * ? " < > |.', 'Do not use'],
    ['Le nom dépasse 150 caractères.', 'Use at most 150 characters'],
    ['Une autre pièce du dossier porte déjà ce nom : Exemple', 'Another document in this case has this name: Exemple'],
    ['Un fichier existe déjà à cet emplacement : Exemple.pdf', 'A file already exists at this path: Exemple.pdf'],
  ]) {
    setRenamer(async () => { throw new TypeError(source); });
    await assert.rejects(run("UPDATE piecemaker_nodes SET label='2024-03-01_Autre' WHERE id='document:piece-1'"),
      (error: Error) => error.message.includes(expected) && !error.message.includes(source));
  }
  setRenamer(async () => { throw new Error('Une conversion est en cours sur ce dossier.'); });
  await assert.rejects(run("UPDATE piecemaker_nodes SET label='2024-03-01_Autre' WHERE id='document:piece-1'"), /Une conversion est en cours/);
  assert.equal(rows("SELECT label FROM piecemaker_nodes WHERE id='document:piece-1'")[0].label, '2024-01-09_Facture.pdf');
}));

test('changer le libellé d\'une entité ou d\'une pièce sans chemin ne lance aucun renommage', () => withFixture(async ({ run, calls }) => {
  await run(`UPDATE piecemaker_nodes SET label='Jean Durand' WHERE id='${PERSON}'`);
  assert.equal(calls.length, 0);
  await assert.rejects(run("UPDATE piecemaker_nodes SET label='2024-03-01_Autre' WHERE id='document:piece-2'"), /The document has no stored path./);
}));

test('la sauvegarde hebdomadaire n\'est faite qu\'à la première écriture de la semaine et garde les quatre dernières', () => withFixture(async ({ run, directory, setNow }) => {
  const backups = () => fs.readdirSync(path.join(directory, 'backups')).filter((name) => name.endsWith('.db')).sort();
  await run("SELECT 1");
  assert.equal(fs.existsSync(path.join(directory, 'backups')), false);
  await run("UPDATE piecemaker_nodes SET data_json='{}' WHERE id='document:piece-2'");
  assert.deepEqual(backups(), ['auth-2026-S41.db']);
  const first = fs.statSync(path.join(directory, 'backups', 'auth-2026-S41.db')).mtimeMs;
  await new Promise((resolve) => setTimeout(resolve, 20));
  await run("INSERT INTO piecemaker_nodes(project_id,id,kind,label) VALUES(dossier(),'document:ajout','document','ajout')");
  assert.deepEqual(backups(), ['auth-2026-S41.db']);
  assert.equal(fs.statSync(path.join(directory, 'backups', 'auth-2026-S41.db')).mtimeMs, first);
  const copy = new Database(path.join(directory, 'backups', 'auth-2026-S41.db'), { readonly: true });
  assert.equal((copy.prepare("SELECT COUNT(*) AS n FROM piecemaker_nodes WHERE id='document:ajout'").get() as { n: number }).n, 0);
  assert.equal((copy.prepare('SELECT COUNT(*) AS n FROM piecemaker_nodes').get() as { n: number }).n, 6);
  copy.close();
  for (const week of ['2026-10-12', '2026-10-19', '2026-10-26', '2026-11-02', '2026-11-09']) {
    setNow(new Date(`${week}T10:00:00Z`));
    await run("UPDATE piecemaker_nodes SET data_json='{}' WHERE id='document:piece-2'");
  }
  assert.deepEqual(backups(), ['auth-2026-S43.db', 'auth-2026-S44.db', 'auth-2026-S45.db', 'auth-2026-S46.db']);
}));

test('aucun trigger ni table temporaire n\'est écrit dans la base', () => withFixture(async ({ run, appDb, tool, directory }) => {
  await run("INSERT INTO piecemaker_nodes(project_id,id,kind,label) VALUES(dossier(),'manuel:1','person','Marie Curie')");
  const before = appDb.prepare("SELECT name FROM sqlite_master WHERE name LIKE 'pm_%' OR name IN ('renommages','nouvelles_entites','entites_supprimees','mentions_supprimees')").all();
  assert.deepEqual(before, []);
  tool.close();
  const reopened = new Database(path.join(directory, 'auth.db'), { readonly: true });
  assert.deepEqual(reopened.prepare("SELECT name FROM sqlite_master WHERE type='trigger' OR name IN ('renommages','nouvelles_entites','entites_supprimees','mentions_supprimees')").all(), []);
  reopened.close();
}));

test('les instructions de transaction explicites sont refusées', () => withFixture(async ({ run, rows }) => {
  for (const requete of ['BEGIN', 'begin immediate', 'COMMIT', 'ROLLBACK', 'SAVEPOINT a', 'END', "DELETE FROM piecemaker_nodes WHERE id='x'; COMMIT", '/* note */ BEGIN TRANSACTION; SELECT 1; COMMIT']) {
    await assert.rejects(run(requete), /Do not use BEGIN, COMMIT, ROLLBACK or SAVEPOINT/, requete);
  }
  assert.equal(await run("SELECT CASE WHEN 1=1 THEN 'oui' END AS reponse"), 'reponse\noui');
  assert.equal(rows('SELECT COUNT(*) AS n FROM piecemaker_nodes')[0].n, 6);
}));

test('indique les tables disponibles si la table est inconnue', () => withFixture(async ({ run }) => {
  await assert.rejects(run('SELECT * FROM missing_table'), {
    message: 'no such table: missing_table\nUse piecemaker_nodes, piecemaker_links, piecemaker_citations, piecemaker_mappings or historique_judiciaire.',
  });
}));

test('refuse une requête vide et relaie les erreurs SQL sans noms réels', () => withFixture(async ({ run }) => {
  await assert.rejects(run('   '), { message: 'query is required.' });
  await assert.rejects(run("SELECT * FROM piecemaker_nodes WHERE label = 'PERSONNE_PHYSIQUE_01' AND colonne_inconnue = 1"), (error: Error) => /colonne_inconnue/.test(error.message) && error.message.includes("SELECT name FROM pragma_table_info('piecemaker_nodes')") && !error.message.includes('Jean Dupont'));
}));

test('toute écriture de l\'agent sur une entité ou un lien porte l\'auteur agent', () => withFixture(async ({ run, rows }) => {
  await run(`UPDATE piecemaker_nodes SET data_json=json_set(data_json,'$.auteur','human') WHERE id='${COMPANY}'`);
  await run(`INSERT INTO piecemaker_links(project_id,from_node_id,to_node_id,relation) VALUES(dossier(),'${PERSON}','${COMPANY}','dirigeant de')`);
  await run(`UPDATE piecemaker_nodes SET data_json='{"nature":"courrier"}' WHERE id='document:piece-2'`);
  assert.equal(rows(`SELECT json_extract(data_json,'$.auteur') AS a FROM piecemaker_nodes WHERE id='${COMPANY}'`)[0].a, 'agent');
  assert.equal(rows(`SELECT json_extract(data_json,'$.auteur') AS a FROM piecemaker_links WHERE relation='dirigeant de'`)[0].a, 'agent');
  assert.equal(rows(`SELECT json_extract(data_json,'$.auteur') AS a FROM piecemaker_nodes WHERE id='document:piece-2'`)[0].a, null);
}));

test('un changement de code garde l\'ancien code dans codes_retires', () => withFixture(async ({ rows, store }) => {
  store.update({ projectId: PROJECT_ONE, operations: [{ op: 'renameNode', rename: { fromNodeId: PERSON, toNodeId: 'entity:PERSONNE_PHYSIQUE_09' } }] });
  assert.deepEqual(JSON.parse(String(rows("SELECT json_extract(data_json,'$.codes_retires') AS c FROM piecemaker_nodes WHERE id='entity:PERSONNE_PHYSIQUE_09'")[0].c)), ['PERSONNE_PHYSIQUE_01']);
}));

test('relit les sources judiciaires hors ligne sans doublons et masque les données envoyées au modèle', () => withFixture(async ({ store, rows, run, appDb }) => {
  const title = 'Jugement de conversion en liquidation judiciaire';
  const notice = {
    id: 'A202600012345', datePublication: '2026-03-15', typeAvis: 'Avis', familleAvis: 'Procédures collectives',
    commercant: 'Société Exemple SAS', ville: 'Paris', tribunal: 'Tribunal de commerce', acte: '', capital: '750 EUR',
    jugement: JSON.stringify({ nature: title, date: '2026-03-11', complementJugement: 'Mandataire Exemple à Paris' }),
    url: 'https://www.bodacc.fr/annonce/A202600012345',
  };
  const history = {
    siren: '123456789', total: 1, reportPath: '', bodaccDisponible: true, consulteLe: '2026-04-04T00:00:00Z', avertissements: [], alertes: [],
    annonces: [notice], decisions: [{ id: 'JURITEXT123456', titre: 'Cour d’appel, n° 12/45678', date: '2025-01-03',
      lien: 'https://www.legifrance.gouv.fr/juri/id/JURITEXT123456', numeros: ['12/45678'], juridiction: 'Cour d’appel', source: 'legifrance' }],
  };
  appDb.exec("CREATE TABLE IF NOT EXISTS piecemaker_institutional_terms(term TEXT PRIMARY KEY); INSERT OR IGNORE INTO piecemaker_institutional_terms VALUES ('Paris')");
  for (const result of [history, history, { ...history, annonces: [], decisions: [], bodaccDisponible: false }]) {
    const graph = store.snapshot(PROJECT_ONE);
    store.update({ projectId: PROJECT_ONE, operations: partyHistoryOperations(graph, graph.nodes.find((node) => node.id === COMPANY)!, result) });
  }
  const graph = store.snapshot(PROJECT_ONE);
  assert.equal(graph.nodes.find((entry) => entry.data.historyType === 'jugement')?.date, '2026-03-11');
  assert.equal(graph.nodes.find((entry) => entry.id === COMPANY)?.data.capital, '750 EUR');
  assert.equal(rows('SELECT * FROM historique_judiciaire WHERE project_id=?', PROJECT_ONE).length, 3);
  assert.equal(graph.citations.filter((citation) => citation.relation === 'publié dans').length, 1);
  const output = await run('SELECT * FROM historique_judiciaire WHERE project_id=dossier()');
  assert.match(output, /procedure_collective/);
  assert.match(output, /decision_a_verifier/);
  assert.doesNotMatch(output, /A202600012345|JURITEXT123456|12\/45678|Société Exemple|https:/);
  const details = await run("SELECT data_json FROM piecemaker_nodes WHERE project_id=dossier() AND id LIKE 'history:%'");
  assert.doesNotMatch(details, /Mandataire Exemple|750 EUR|A202600012345|JURITEXT123456/);
  assert.match(details, /DONNEE_FICHE_/);
}));

test('retient le capital daté le plus récent, avec priorité au RNE à date égale', () => withFixture(async ({ store }) => {
  const update = (publication: string, attestation: string) => {
    const graph = store.snapshot(PROJECT_ONE);
    const company = graph.nodes.find((node) => node.id === COMPANY)!;
    store.update({ projectId: PROJECT_ONE, operations: partyHistoryOperations(graph, company, {
      siren: '123456789', total: 1, reportPath: '', bodaccDisponible: true, consulteLe: '2026-04-04T00:00:00Z', avertissements: [], alertes: [], decisions: [],
      capitalRne: attestation ? { date: attestation, capital: '850 EUR', url: 'https://data.inpi.fr/exemple' } : null,
      annonces: [{ id: 'B' + publication, datePublication: publication, typeAvis: 'Modification', familleAvis: 'Modifications',
        commercant: 'Société Exemple SAS', ville: '', tribunal: '', acte: '', jugement: '', capital: '700 EUR', url: 'https://www.bodacc.fr/exemple' }],
    }) });
    return store.snapshot(PROJECT_ONE).nodes.find((node) => node.id === COMPANY)!.data;
  };
  assert.equal(update('2025-01-03', '2025-01-03').capital, '850 EUR');
  assert.equal(update('2025-02-01', '2025-01-03').capital, '700 EUR');
  assert.equal(update('2025-02-01', '2026-01-01').capital, '850 EUR');
  assert.equal(update('2025-02-01', '').capitalDate, '2026-01-01');
}));
