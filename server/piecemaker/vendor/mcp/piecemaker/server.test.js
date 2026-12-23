const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { InMemoryTransport } = require('@modelcontextprotocol/sdk/inMemory.js');

// Aucun test ne doit joindre l’application ouverte sur le poste.
process.env.CLOUDCLI_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-mcp-home-'));
process.env.PIECEMAKER_APP_PORT = '9';
test.after(() => fs.rmSync(process.env.CLOUDCLI_HOME, { recursive: true, force: true }));

async function connect(options) {
  const { createServer } = await import('./server.mjs');
  const server = createServer(options);
  const client = new Client({ name: 'test', version: '1.0.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return { client, close: () => Promise.all([client.close(), server.close()]) };
}

function publishOpenPanels(file, project, entry) {
  setTimeout(() => {
    fs.writeFileSync(file, JSON.stringify({ [project]: entry }));
  }, 20);
}

test('les outils exposés sont afficher, conversion, sql, tabular_review et tabular_review_index, sans renommage', async () => {
  const { client, close } = await connect({ sqlFn: async () => '' });
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((tool) => tool.name).sort(), ['afficher', 'conversion', 'sql', 'suivi', 'tabular_review', 'tabular_review_index']);
  const sql = tools.find((tool) => tool.name === 'sql');
  assert.deepEqual(Object.keys(sql.inputSchema.properties), ['requete']);
  assert.deepEqual(sql.annotations, {
    title: 'SQL sur la base PieceMaker',
    readOnlyHint: false,
    destructiveHint: true,
    idempotentHint: false,
    openWorldHint: false,
  });
  assert.ok(sql.description.startsWith('SQL libre (SQLite) sur la base PieceMaker ; noms réels masqués.\n'));
  assert.ok(sql.description.includes('\nDates automatiques. Renommer une pièce = UPDATE de son label (AAAA-MM-JJ_titre).\n'));
  assert.ok(sql.description.endsWith('échéances marquées faites par l\'avocat.'));
  assert.equal(sql.description.split('\n').length, 8);
  await close();
});

test('sql transmet la requête avec le répertoire courant et rend le résultat en texte', async () => {
  const calls = [];
  const { client, close } = await connect({
    sqlFn: async (input) => {
      calls.push(input);
      return 'label\nPERSONNE_1';
    },
  });
  const result = await client.callTool({ name: 'sql', arguments: { requete: 'SELECT label FROM piecemaker_nodes' } });
  assert.deepEqual(calls, [{ requete: 'SELECT label FROM piecemaker_nodes', cwd: process.cwd() }]);
  assert.equal(result.isError, undefined);
  assert.deepEqual(result.content, [{ type: 'text', text: 'label\nPERSONNE_1' }]);
  await close();
});

test('sql rend l’erreur du serveur comme erreur MCP', async () => {
  const { client, close } = await connect({
    sqlFn: async () => {
      throw new Error('pas de dossier courant');
    },
  });
  const result = await client.callTool({ name: 'sql', arguments: { requete: 'SELECT dossier()' } });
  assert.equal(result.isError, true);
  assert.deepEqual(result.content, [{ type: 'text', text: 'pas de dossier courant' }]);
  await close();
});

test('tabular_review_index déduit le fichier et s’affiche dans l’onglet Dossier', async () => {
  const calls = [];
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-mcp-index-'));
  const tabularFn = async (input) => {
    calls.push(input);
    return input.action === 'index' ? { fichier: 'index.json' } : { ok: true };
  };
  const { client, close } = await connect({ sqlFn: async () => '', tabularFn, openPanelsPath: path.join(dossier, 'volets.json'), openPanelsTimeoutMs: 1 });
  const result = await client.callTool({ name: 'tabular_review_index', arguments: { action: 'lire', dossier } });
  assert.equal(result.isError, undefined);
  assert.deepEqual(calls.map((call) => [call.action, call.fichier]), [['index', undefined], ['lire', 'index.json']]);
  calls.length = 0;
  const relaunched = await client.callTool({ name: 'tabular_review_index', arguments: { action: 'lancer', dossier } });
  assert.equal(relaunched.isError, undefined);
  assert.deepEqual(calls.map((call) => [call.action, call.fichier]), [['index', undefined], ['relancer', 'index.json']]);
  const refused = await client.callTool({ name: 'tabular_review_index', arguments: { action: 'preparer', dossier } });
  assert.equal(refused.isError, true);
  assert.match(refused.content[0].text, /déjà lancé/);
  await close();
});

test('tabular_review refuse le fichier de l’index', async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-mcp-index-'));
  const tabularFn = async () => ({ analyses: [{ fichier: 'index.json', index: true }] });
  const { client, close } = await connect({ sqlFn: async () => '', tabularFn });
  const refused = await client.callTool({ name: 'tabular_review', arguments: { action: 'relancer', dossier, fichier: 'Tabular Review/index.json' } });
  assert.equal(refused.isError, true);
  assert.match(refused.content[0].text, /onglet Dossier/);
  await close();
});

test('tabular_review_index liste les pièces du dossier courant par date', async () => {
  const calls = [];
  const { client, close } = await connect({ sqlFn: async (input) => { calls.push(input); return 'id\tdate'; } });
  const result = await client.callTool({ name: 'tabular_review_index', arguments: { action: 'lister' } });
  assert.equal(result.isError, undefined);
  assert.equal(calls[0].cwd, process.cwd());
  assert.match(calls[0].requete, /^SELECT id, doc_date AS date, label AS libelle/);
  assert.match(calls[0].requete, /project_id = dossier\(\) AND kind = 'document' ORDER BY doc_date IS NULL, doc_date, label$/);
  await close();
});

test('tabular_review_index modifie la date et le libellé en échappant les valeurs', async () => {
  const calls = [];
  const { client, close } = await connect({ sqlFn: async (input) => { calls.push(input); return '1 ligne(s) modifiée(s)'; } });
  await client.callTool({ name: 'tabular_review_index', arguments: { action: 'modifier', dossier: "Société Exemple", piece: "doc:l'acte", date: '2024-03-01', libelle: "2024-03-01_Lettre d'Exemple" } });
  assert.equal(calls[0].requete, "UPDATE piecemaker_nodes SET doc_date = '2024-03-01', label = '2024-03-01_Lettre d''Exemple' WHERE project_id = dossier('Société Exemple') AND kind = 'document' AND id = 'doc:l''acte'");
  await client.callTool({ name: 'tabular_review_index', arguments: { action: 'modifier', piece: 'doc:1', date: '' } });
  assert.equal(calls[1].requete, "UPDATE piecemaker_nodes SET doc_date = NULL WHERE project_id = dossier() AND kind = 'document' AND id = 'doc:1'");
  await close();
});

test('tabular_review_index refuse une modification incomplète ou une date mal formée sans appeler SQL', async () => {
  const calls = [];
  const { client, close } = await connect({ sqlFn: async (input) => { calls.push(input); return ''; } });
  for (const args of [{ action: 'modifier', date: '2024-03-01' }, { action: 'modifier', piece: 'doc:1' }, { action: 'modifier', piece: 'doc:1', date: '01/03/2024' }]) {
    const result = await client.callTool({ name: 'tabular_review_index', arguments: args });
    assert.equal(result.isError, true);
  }
  assert.equal(calls.length, 0);
  await close();
});

test('tabular_review ouvre localement et confie le reste au serveur PieceMaker', async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-tr-'));
  const openPanelsPath = path.join(dossier, 'volets-ouverts.json');
  fs.mkdirSync(path.join(dossier, 'Tabular Review'));
  const reviewPath = path.join(dossier, 'Tabular Review', 'analyse-exemple.json');
  fs.writeFileSync(reviewPath, '{}');
  const calls = [];
  const tabularFn = async (input) => {
    calls.push(input);
    if (input.action === 'lancer') throw new Error('À compléter avant de lancer : documents.');
    return input.action === 'documents' ? ['Pièces/bail.md', 'Pièces/avenant.md'] : { projet: 'p-1' };
  };
  const { client, close } = await connect({ sqlFn: async () => '', tabularFn, openPanelsPath, openPanelsTimeoutMs: 80 });
  const notOpened = await client.callTool({ name: 'tabular_review', arguments: { action: 'ouvrir', dossier, fichier: 'Tabular Review/analyse-exemple.json' } });
  assert.equal(notOpened.isError, true);
  publishOpenPanels(openPanelsPath, dossier, {
    panels: ['plugin:piecemaker-tabular-review'],
    document: null,
    focus: { 'plugin:piecemaker-tabular-review': { file: reviewPath } },
    last: { kind: 'panel', tab: 'plugin:piecemaker-tabular-review' },
  });
  const opened = await client.callTool({ name: 'tabular_review', arguments: { action: 'ouvrir', dossier, fichier: 'Tabular Review/analyse-exemple.json' } });
  assert.equal(opened.isError, undefined);
  fs.rmSync(openPanelsPath);
  publishOpenPanels(openPanelsPath, dossier, {
    panels: ['plugin:piecemaker-tabular-review'],
    document: null,
    focus: { 'plugin:piecemaker-tabular-review': { file: null } },
    last: { kind: 'panel', tab: 'plugin:piecemaker-tabular-review' },
  });
  const openedProject = await client.callTool({ name: 'tabular_review', arguments: { action: 'ouvrir', dossier, projet: 'p-1' } });
  assert.equal(openedProject.isError, undefined);
  const missing = await client.callTool({ name: 'tabular_review', arguments: { action: 'ouvrir', dossier, fichier: 'absente.json' } });
  assert.equal(missing.isError, true);
  const prepared = await client.callTool({ name: 'tabular_review', arguments: { action: 'preparer', dossier, mode: 'recherche', nom: 'Faute grave', recherche: { query: 'faute', sources: ['cassation'] } } });
  assert.equal(prepared.content[0].text, '{"projet":"p-1"}');
  const sent = calls.filter((call) => call.action !== 'lister');
  assert.deepEqual(sent[0], { action: 'preparer', project: dossier, mode: 'recherche', nom: 'Faute grave', recherche: { query: 'faute', sources: ['cassation'] } });
  const documents = await client.callTool({ name: 'tabular_review', arguments: { action: 'documents', dossier } });
  assert.equal(documents.content[0].text, 'Pièces/bail.md\nPièces/avenant.md');
  const launched = await client.callTool({ name: 'tabular_review', arguments: { action: 'lancer', dossier, projet: 'p-1' } });
  assert.equal(launched.isError, true);
  assert.equal(calls.filter((call) => call.action !== 'lister').length, 3);
  await close();
  fs.rmSync(dossier, { recursive: true, force: true });
});

test('afficher vérifie le fichier et, sans cible, liste les volets ouverts', async () => {
  const temporaryDirectory = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-open-'));
  const openPanelsPath = path.join(temporaryDirectory, 'volets-ouverts.json');
  const { client, close } = await connect({ sqlFn: async () => '', openPanelsPath, openPanelsTimeoutMs: 80 });
  publishOpenPanels(openPanelsPath, process.cwd(), {
    panels: ['files'],
    document: __filename,
    focus: {},
    last: { kind: 'document', path: __filename },
  });
  const shown = await client.callTool({ name: 'afficher', arguments: { fichier: __filename } });
  assert.equal(shown.isError, undefined);
  const missing = await client.callTool({ name: 'afficher', arguments: { fichier: 'absent.docx' } });
  assert.equal(missing.isError, true);
  publishOpenPanels(openPanelsPath, process.cwd(), {
    panels: ['plugin:piecemaker-dossier'],
    document: null,
    focus: { 'plugin:piecemaker-dossier': { view: 'chronology' } },
    last: { kind: 'panel', tab: 'plugin:piecemaker-dossier' },
  });
  const panel = await client.callTool({ name: 'afficher', arguments: { volet: 'index' } });
  assert.deepEqual(panel.content, [{ type: 'text', text: 'Volet affiché : index' }]);
  const nothing = await client.callTool({ name: 'afficher', arguments: {} });
  assert.equal(nothing.isError, undefined);
  assert.equal(nothing.structuredContent.code, 'listed');
  await close();
  fs.rmSync(temporaryDirectory, { recursive: true, force: true });
});

test('volets_ouverts décrit les volets du dossier de la session', async () => {
  const { describeOpenPanels } = await import('./volets-ouverts.mjs');
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-volets-'));
  const file = path.join(directory, 'volets-ouverts.json');
  assert.equal(describeOpenPanels('/dossiers/Dupont', file), 'No panel is open beside the chat.');
  fs.writeFileSync(file, JSON.stringify({
    '/dossiers/Dupont': {
      panels: ['plugin:piecemaker-dossier', 'plugin:piecemaker-tabular-review'],
      document: null,
      focus: { 'plugin:piecemaker-dossier': { view: 'chronology' }, 'plugin:piecemaker-tabular-review': { file: '/dossiers/Dupont/Tabular Review/baux.json' } },
      last: { kind: 'panel', tab: 'plugin:piecemaker-tabular-review' },
    },
  }));
  assert.equal(describeOpenPanels('/dossiers/Dupont/Actes', file), [
    'Open panels in opening order: Dossier (index) ; Analyse tabulaire (file: Tabular Review/baux.json).',
    'Displayed document: none.',
    'Last item opened (the lawyer is viewing it): Analyse tabulaire (file: Tabular Review/baux.json).',
  ].join('\n'));
  fs.writeFileSync(file, JSON.stringify({
    '/dossiers/Dupont': {
      panels: ['plugin:piecemaker-dossier', 'plugin:piecemaker-tabular-review'],
      focus: { 'plugin:piecemaker-dossier': { view: 'general' }, 'plugin:piecemaker-tabular-review': { view: 'index-analysis' } },
      document: '/dossiers/Dupont/Actes/lettre.docx',
      last: { kind: 'document', path: '/dossiers/Dupont/Actes/lettre.docx' },
    },
  }));
  assert.equal(describeOpenPanels('/dossiers/Dupont', file), [
    'Open panels in opening order: Dossier (general view) ; Analyse tabulaire (tabular review of the index).',
    'Displayed document: Actes/lettre.docx.',
    'Last item opened (the lawyer is viewing it): document Actes/lettre.docx.',
  ].join('\n'));
  assert.equal(describeOpenPanels('/dossiers/Martin', file), 'No panel is open beside the chat.');
  fs.rmSync(directory, { recursive: true, force: true });
});
