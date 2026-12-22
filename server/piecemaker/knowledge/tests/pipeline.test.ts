import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import Database from 'better-sqlite3';

import { KnowledgeStore } from '../../../../plugins/piecemaker-dossier/src/knowledge.js';
import { persistScanResult } from '../../../../plugins/piecemaker-dossier/src/scan-result.js';
import { createKnowledgePipeline, defaultScanFiles, pythonExecutable } from '../pipeline.js';

test('sans venv ni configuration, le repli Python est python sous Windows et python3 ailleurs (WIN-005)', () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'python-home-'));
  const previousHome = process.env.PIECEMAKER_HOME;
  const previousPython = process.env.PYTHON_PATH;
  const platform = Object.getOwnPropertyDescriptor(process, 'platform');
  process.env.PIECEMAKER_HOME = home;
  delete process.env.PYTHON_PATH;
  try {
    Object.defineProperty(process, 'platform', { value: 'win32' });
    assert.equal(pythonExecutable(undefined), 'python');
    Object.defineProperty(process, 'platform', { value: 'linux' });
    assert.equal(pythonExecutable(undefined), 'python3');
  } finally {
    Object.defineProperty(process, 'platform', platform!);
    if (previousHome === undefined) delete process.env.PIECEMAKER_HOME;
    else process.env.PIECEMAKER_HOME = previousHome;
    if (previousPython === undefined) delete process.env.PYTHON_PATH;
    else process.env.PYTHON_PATH = previousPython;
    fs.rmSync(home, { recursive: true, force: true });
  }
});

function writeFile(root: string, relative: string, contents = 'x') {
  const target = path.join(root, relative);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, contents);
}

function configuredPythonPipeline(t: test.TestContext, shared: boolean, missing = false) {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'piecemaker-configured-python-')));
  const previous = { PIECEMAKER_HOME: process.env.PIECEMAKER_HOME, PYTHON_PATH: process.env.PYTHON_PATH };
  process.env.PIECEMAKER_HOME = path.join(root, 'components');
  process.env.PYTHON_PATH = missing ? process.execPath : path.join(root, 'external-python-unavailable');
  writeFile(process.env.PIECEMAKER_HOME, 'config.json', JSON.stringify({
    pythonPath: missing ? path.join(root, 'missing-managed-python') : process.execPath,
    ...(shared ? { pythonRuntime: { kind: 'shared' } } : {}),
  }));
  writeFile(root, 'piece.pdf');
  const output = path.join(root, 'interpreter.json');
  const applicationRoot = path.join(root, 'application');
  writeFile(applicationRoot, 'server/piecemaker/vendor/websocket-server/scripts/convert_and_scan_pipeline.py',
    `require('node:fs').writeFileSync(${JSON.stringify(output)}, JSON.stringify({ executable: process.execPath }));`);
  const database = new Database(':memory:');
  database.exec('CREATE TABLE projects (project_id TEXT PRIMARY KEY, project_path TEXT NOT NULL UNIQUE)');
  database.prepare('INSERT INTO projects (project_id, project_path) VALUES (?, ?)').run('project-1', root);
  const store = new KnowledgeStore(database);
  t.after(() => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    database.close();
    fs.rmSync(root, { recursive: true, force: true });
  });
  return {
    pipeline: createKnowledgePipeline({ applicationRoot, projects: { getProjectById: () => ({ project_id: 'project-1', project_path: root }) }, store }),
    output,
  };
}

test('configured Python is used for scans with a shared desktop runtime', async (t) => {
  const { pipeline, output } = configuredPythonPipeline(t, true);
  await pipeline.scan('project-1', ['piece.pdf']);
  assert.equal(JSON.parse(fs.readFileSync(output, 'utf8')).executable, process.execPath);
});

test('missing shared Python never falls back to an external interpreter', async (t) => {
  const { pipeline, output } = configuredPythonPipeline(t, true, true);
  await assert.rejects(pipeline.scan('project-1', ['piece.pdf']), /Environnement Python commun introuvable/);
  assert.equal(fs.existsSync(output), false);
});

test('configured Python remains usable for an existing non-shared installation', async (t) => {
  const { pipeline, output } = configuredPythonPipeline(t, false);
  delete process.env.PYTHON_PATH;
  await pipeline.scan('project-1', ['piece.pdf']);
  assert.equal(JSON.parse(fs.readFileSync(output, 'utf8')).executable, process.execPath);
});

test('scan counts new and ready files and lists only requested Markdown paths', async (t) => {
  const { pipeline, output } = configuredPythonPipeline(t, true);
  const root = path.dirname(output);
  const files = Array.from({ length: 21 }, (_, index) => `piece-${index}.pdf`);
  for (const file of files) writeFile(root, file);
  writeFile(root, 'application/server/piecemaker/vendor/websocket-server/scripts/convert_and_scan_pipeline.py',
    `const files = process.argv.slice(2, process.argv.indexOf('-o'));
    for (const source of files) {
      const file = require('node:path').basename(source);
      console.log('CONVERSION_READY:' + JSON.stringify({ file, markdown: file.replace('.pdf', '.md'), reused: process.argv.includes('--skip-existing') }));
    }`);
  const selected = await pipeline.scan('project-1', files);
  assert.equal(selected.documents, 21);
  assert.equal(selected.converted, 21);
  assert.equal(selected.alreadyReady, 0);
  assert.equal(selected.markdownFolder, 'Fichiers convertis PieceMaker');
  assert.equal(selected.markdownFiles?.length, 20);
  assert.deepEqual(selected.markdownFiles?.[0], { file: files[0], markdown: 'Fichiers convertis PieceMaker/piece-0.md' });
  const all = await pipeline.scan('project-1');
  assert.equal(all.converted, 0);
  assert.equal(all.alreadyReady, all.documents);
  assert.equal(all.markdownFiles, undefined);
});

test('scan delegates every file format to the converter and still rejects unsafe paths', async () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'piecemaker-knowledge-formats-')));
  const database = new Database(':memory:');
  database.exec('CREATE TABLE projects (project_id TEXT PRIMARY KEY, project_path TEXT NOT NULL UNIQUE)');
  database.prepare('INSERT INTO projects (project_id, project_path) VALUES (?, ?)').run('project-1', root);
  const store = new KnowledgeStore(database);
  try {
    const relativeFiles = ['piece.pdf', 'tableau.xlsx', 'presentation.pptx', 'image.gif', 'photo.jpg', 'image.png', 'table.csv', 'page.html', 'message.eml', 'piece.format-inconnu'];
    for (const file of relativeFiles) writeFile(root, file);
    const applicationRoot = path.join(root, '.converter');
    const argumentsFile = path.join(applicationRoot, 'arguments.json');
    writeFile(applicationRoot, 'server/piecemaker/vendor/websocket-server/scripts/convert_and_scan_pipeline.py',
      `require('node:fs').writeFileSync(${JSON.stringify(argumentsFile)}, JSON.stringify(process.argv.slice(2)));`);
    const pipeline = createKnowledgePipeline({
      applicationRoot,
      projects: { getProjectById: () => ({ project_id: 'project-1', project_path: root }) },
      store,
      pythonPath: process.execPath,
    });
    for (const requested of [undefined, relativeFiles]) {
      const result = await pipeline.scan('project-1', requested);
      const args = JSON.parse(fs.readFileSync(argumentsFile, 'utf8')) as string[];
      assert.deepEqual(args.slice(0, args.indexOf('-o')).sort(), relativeFiles.map(file => path.join(root, file)).sort());
      assert.equal(result.documents, relativeFiles.length);
      assert.equal(args.includes('--skip-existing'), requested === undefined);
    }
    await assert.rejects(pipeline.scan('project-1', [root]), /Not a file/);
    await assert.rejects(pipeline.scan('project-1', [path.dirname(root)]), /File outside project/);
  } finally {
    database.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('a copied case marked scanned but without any entity in the database is scanned again', async () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'piecemaker-knowledge-copy-')));
  const database = new Database(':memory:');
  database.exec('CREATE TABLE projects (project_id TEXT PRIMARY KEY, project_path TEXT NOT NULL UNIQUE)');
  database.prepare('INSERT INTO projects (project_id, project_path) VALUES (?, ?)').run('project-copie', root);
  const store = new KnowledgeStore(database);
  try {
    writeFile(root, 'contrat.pdf');
    const hash = crypto.createHash('sha256').update('contrat.pdf').digest('hex');
    const fingerprint = { size: 1, mtimeMs: Math.trunc(fs.statSync(path.join(root, 'contrat.pdf')).mtimeMs) };
    writeFile(root, '.piecemaker/anonymization-state.json', JSON.stringify({ version: 1, files: { [hash]: { converted: fingerprint, scanned: fingerprint } } }));
    const applicationRoot = path.join(root, '.converter');
    const argumentsFile = path.join(applicationRoot, 'arguments.json');
    writeFile(applicationRoot, 'server/piecemaker/vendor/websocket-server/scripts/convert_and_scan_pipeline.py',
      `require('node:fs').writeFileSync(${JSON.stringify(argumentsFile)}, JSON.stringify(process.argv.slice(2)));`);
    const projects = { getProjectById: (id: string) => (id === 'project-copie' ? { project_id: id, project_path: root } : null) };
    const pipeline = createKnowledgePipeline({ applicationRoot, projects, store, pythonPath: process.execPath });
    const scanArguments = async () => {
      await pipeline.scan('project-copie');
      return JSON.parse(fs.readFileSync(argumentsFile, 'utf8')) as string[];
    };

    assert.equal((await scanArguments()).includes('--rescan'), true);

    store.update({
      projectId: 'project-copie',
      operations: [
        { op: 'upsertNode', node: { id: 'entity:PERSONNE_PHYSIQUE_01', kind: 'person', label: 'Jean Dupont', aliases: [], data: { code: 'PERSONNE_PHYSIQUE_01', category: 'personnes' } } },
        { op: 'upsertMapping', mapping: { nodeId: 'entity:PERSONNE_PHYSIQUE_01', real: 'Jean Dupont', masked: 'PERSONNE_PHYSIQUE_01' } },
      ],
    });
    const args = await scanArguments();
    assert.equal(args.includes('--skip-existing'), true);
    assert.equal(args.includes('--rescan'), false);
  } finally {
    database.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('a document the converter could not convert is returned as failed and the scan still completes', async () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'piecemaker-knowledge-failed-')));
  const database = new Database(':memory:');
  database.exec('CREATE TABLE projects (project_id TEXT PRIMARY KEY, project_path TEXT NOT NULL UNIQUE)');
  database.prepare('INSERT INTO projects (project_id, project_path) VALUES (?, ?)').run('project-1', root);
  const store = new KnowledgeStore(database);
  try {
    writeFile(root, 'piece.pdf');
    const applicationRoot = path.join(root, '.converter');
    writeFile(applicationRoot, 'server/piecemaker/vendor/websocket-server/scripts/convert_and_scan_pipeline.py',
      `console.log('CONVERSION_FAILED:' + JSON.stringify({ file: 'piece.pdf', reason: 'Conversion arrêtée : fictif' }));`);
    const pipeline = createKnowledgePipeline({
      applicationRoot,
      projects: { getProjectById: () => ({ project_id: 'project-1', project_path: root }) },
      store,
      pythonPath: process.execPath,
    });
    const result = await pipeline.scan('project-1', ['piece.pdf']);
    assert.equal(result.converted + result.alreadyReady, 0);
    assert.deepEqual(result.failedDocuments, [{ file: 'piece.pdf', reason: 'Conversion arrêtée : fictif' }]);
    assert.equal(result.documents, 1);
  } finally {
    database.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('a failed conversion is kept on the case with its reason, then cleared by a later successful conversion', async () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'piecemaker-knowledge-persist-failure-')));
  const database = new Database(':memory:');
  database.exec('CREATE TABLE projects (project_id TEXT PRIMARY KEY, project_path TEXT NOT NULL UNIQUE)');
  database.prepare('INSERT INTO projects (project_id, project_path) VALUES (?, ?)').run('project-1', root);
  const store = new KnowledgeStore(database);
  try {
    writeFile(root, 'piece.pdf');
    const applicationRoot = path.join(root, '.converter');
    const repaired = path.join(applicationRoot, 'repaired.marker');
    writeFile(applicationRoot, 'server/piecemaker/vendor/websocket-server/scripts/convert_and_scan_pipeline.py',
      `const fs = require('node:fs');
if (!fs.existsSync(${JSON.stringify(repaired)})) console.log('CONVERSION_FAILED:' + JSON.stringify({ file: 'piece.pdf', reason: 'Conversion arrêtée : fictif' }));`);
    const projects = { getProjectById: (id: string) => (id === 'project-1' ? { project_id: id, project_path: root } : null) };
    const pipeline = createKnowledgePipeline({ applicationRoot, projects, store, pythonPath: process.execPath });

    await pipeline.scan('project-1', ['piece.pdf']);
    const failedPieces = await pipeline.pieces('project-1');
    assert.deepEqual(failedPieces.map((piece) => [piece.path, piece.status, piece.markdown, piece.conversionFailure?.reason]), [
      ['piece.pdf', 'conversion-failed', null, 'Conversion arrêtée : fictif'],
    ]);
    const stored = JSON.parse(fs.readFileSync(path.join(root, '.piecemaker', 'conversion-failures.json'), 'utf8')) as { files: Record<string, { reason: string }> };
    assert.deepEqual(Object.keys(stored.files), ['piece.pdf']);
    assert.equal(stored.files['piece.pdf'].reason, 'Conversion arrêtée : fictif');

    writeFile(root, path.join('Fichiers convertis PieceMaker', 'piece.md'), '# Pièce fictive');
    writeFile(applicationRoot, 'repaired.marker');
    await pipeline.scan('project-1', ['piece.pdf']);
    assert.deepEqual((await pipeline.pieces('project-1')).map((piece) => [piece.path, piece.status, piece.conversionFailure]), [
      ['piece.pdf', 'awaiting-scan', null],
    ]);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(root, '.piecemaker', 'conversion-failures.json'), 'utf8')), { version: 1, files: {} });
  } finally {
    database.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('renaming a piece whose conversion failed keeps its failure on the new name', async () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'piecemaker-knowledge-rename-failure-')));
  const termsFile = path.join(root, 'institutional-terms.json');
  fs.writeFileSync(termsFile, JSON.stringify({ version: 1, terms: [] }));
  const previousTerms = process.env.PIECEMAKER_INSTITUTIONAL_TERMS;
  process.env.PIECEMAKER_INSTITUTIONAL_TERMS = termsFile;
  const database = new Database(':memory:');
  database.exec('CREATE TABLE projects (project_id TEXT PRIMARY KEY, project_path TEXT NOT NULL UNIQUE)');
  database.prepare('INSERT INTO projects (project_id, project_path) VALUES (?, ?)').run('project-1', root);
  const store = new KnowledgeStore(database);
  try {
    writeFile(root, path.join('Pièces', 'scan.pdf'));
    const applicationRoot = path.join(root, '.converter');
    writeFile(applicationRoot, 'server/piecemaker/vendor/websocket-server/scripts/convert_and_scan_pipeline.py',
      `console.log('CONVERSION_FAILED:' + JSON.stringify({ file: 'Pièces/scan.pdf', reason: 'MinerU failed' }));`);
    const projects = { getProjectById: (id: string) => (id === 'project-1' ? { project_id: id, project_path: root } : null) };
    const pipeline = createKnowledgePipeline({ applicationRoot, projects, store, pythonPath: process.execPath });
    await pipeline.scan('project-1', [path.join('Pièces', 'scan.pdf')]);

    const renamed = await pipeline.rename('project-1', 'Pièces/scan.pdf', '2024-01-09_Scan fictif');

    assert.deepEqual((await pipeline.pieces('project-1')).map((piece) => [piece.path, piece.status, piece.conversionFailure?.reason]), [
      [renamed.current, 'conversion-failed', 'MinerU failed'],
    ]);
  } finally {
    database.close();
    if (previousTerms === undefined) delete process.env.PIECEMAKER_INSTITUTIONAL_TERMS;
    else process.env.PIECEMAKER_INSTITUTIONAL_TERMS = previousTerms;
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('defaultScanFiles lists nested originals and ignores generated markdown', async () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'piecemaker-knowledge-scan-')));
  try {
    writeFile(root, 'contrat.pdf');
    writeFile(root, path.join('01_CORRESPONDANCE', '01_Client', 'lettre.docx'));
    writeFile(root, path.join('02_DATA_ROOM', 'kbis.pdf'));
    writeFile(root, 'brouillon.md');
    writeFile(root, path.join('Fichiers convertis PieceMaker', 'contrat.md'));
    const files = await defaultScanFiles(root);
    const relative = files.map((file) => path.relative(root, file).split(path.sep).join('/')).sort();
    assert.deepEqual(relative, [
      '01_CORRESPONDANCE/01_Client/lettre.docx',
      '02_DATA_ROOM/kbis.pdf',
      'contrat.pdf',
    ]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('rename moves the piece, its markdown and its document node with its links', async () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'piecemaker-knowledge-rename-')));
  const termsFile = path.join(root, 'institutional-terms.json');
  fs.writeFileSync(termsFile, JSON.stringify({ version: 1, terms: ['Tribunal judiciaire'] }));
  const previousTerms = process.env.PIECEMAKER_INSTITUTIONAL_TERMS;
  process.env.PIECEMAKER_INSTITUTIONAL_TERMS = termsFile;
  const database = new Database(':memory:');
  database.exec('CREATE TABLE projects (project_id TEXT PRIMARY KEY, project_path TEXT NOT NULL UNIQUE)');
  database.prepare('INSERT INTO projects (project_id, project_path) VALUES (?, ?)').run('project-1', root);
  const store = new KnowledgeStore(database);
  try {
    writeFile(root, path.join('Pièces', 'jugement.pdf'));
    writeFile(root, path.join('Fichiers convertis PieceMaker', 'jugement.md'), '# Jugement');
    const hash = (relative: string) => crypto.createHash('sha256').update(relative).digest('hex');
    const before = `document:${hash('Pièces/jugement.pdf')}`;
    store.update({
      projectId: 'project-1',
      operations: [
        { op: 'upsertNode', node: { id: before, kind: 'document', label: 'jugement.pdf', aliases: [], data: { path: path.join(root, 'Pièces', 'jugement.pdf'), nature: 'jugement' }, date: '2024-01-09' } },
        { op: 'upsertNode', node: { id: 'entity:SOCIETE_01', kind: 'company', label: 'SOCIETE_01', aliases: [], data: {} } },
        { op: 'link', link: { fromNodeId: before, toNodeId: 'entity:SOCIETE_01', relation: 'mentions', data: {} } },
        { op: 'cite', citation: { fromNodeId: before, toNodeId: 'entity:SOCIETE_01', relation: 'mentions', texte: 'Société Exemple SAS est condamnée.', pieceId: before } },
      ],
    });
    const projects = { getProjectById: (id: string) => (id === 'project-1' ? { project_id: id, project_path: root } : null) };
    const pipeline = createKnowledgePipeline({ applicationRoot: root, projects, store });

    const renamed = await pipeline.rename('project-1', 'Pièces/jugement.pdf', '2024-01-09_Jugement du Tribunal judiciaire de Paris');

    assert.equal(renamed.current, 'Pièces/2024-01-09_Jugement du Tribunal judiciaire de Paris.pdf');
    assert.equal(renamed.markdown, 'Fichiers convertis PieceMaker/2024-01-09_Jugement du Tribunal judiciaire de Paris.md');
    const graph = store.snapshot('project-1');
    const after = `document:${hash('Pièces/2024-01-09_Jugement du Tribunal judiciaire de Paris.pdf')}`;
    assert.equal(graph.nodes.some((node) => node.id === before), false);
    const document = graph.nodes.find((node) => node.id === after);
    assert.equal(document?.label, '2024-01-09_Jugement du Tribunal judiciaire de Paris.pdf');
    assert.equal(document?.data.path, path.join(root, 'Pièces', '2024-01-09_Jugement du Tribunal judiciaire de Paris.pdf'));
    assert.equal(document?.data.nature, 'jugement');
    assert.equal(document?.date, '2024-01-09');
    assert.deepEqual(graph.citations.map((citation) => [citation.fromNodeId, citation.toNodeId, citation.pieceId]), [[after, 'entity:SOCIETE_01', after]]);
    assert.deepEqual(graph.links.map((link) => [link.fromNodeId, link.toNodeId, link.relation]), [[after, 'entity:SOCIETE_01', 'mentions']]);

    const moved = await pipeline.rename('project-1', renamed.current, '', 'Procédure');
    assert.equal(moved.current, 'Procédure/2024-01-09_Jugement du Tribunal judiciaire de Paris.pdf');
    const movedNode = store.snapshot('project-1').nodes.find((entry) => entry.id === `document:${hash(moved.current)}`);
    assert.equal(movedNode?.data.path, path.join(root, 'Procédure', '2024-01-09_Jugement du Tribunal judiciaire de Paris.pdf'));
    assert.deepEqual(await pipeline.pieces('project-1'), [
      { path: moved.current, status: 'awaiting-scan', protected: true, markdown: 'Fichiers convertis PieceMaker/2024-01-09_Jugement du Tribunal judiciaire de Paris.md', conversionFailure: null },
    ]);
  } finally {
    database.close();
    if (previousTerms === undefined) delete process.env.PIECEMAKER_INSTITUTIONAL_TERMS;
    else process.env.PIECEMAKER_INSTITUTIONAL_TERMS = previousTerms;
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('a scan after a rename leaves no ghost node, keeps the citations and adds nothing twice', async () => {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'piecemaker-knowledge-rescan-')));
  const termsFile = path.join(root, 'institutional-terms.json');
  fs.writeFileSync(termsFile, JSON.stringify({ version: 1, terms: [] }));
  const previousTerms = process.env.PIECEMAKER_INSTITUTIONAL_TERMS;
  process.env.PIECEMAKER_INSTITUTIONAL_TERMS = termsFile;
  const database = new Database(':memory:');
  database.exec('CREATE TABLE projects (project_id TEXT PRIMARY KEY, project_path TEXT NOT NULL UNIQUE)');
  database.prepare('INSERT INTO projects (project_id, project_path) VALUES (?, ?)').run('project-1', root);
  const store = new KnowledgeStore(database);
  try {
    writeFile(root, path.join('Pièces', 'contrat.pdf'));
    writeFile(root, path.join('Fichiers convertis PieceMaker', 'contrat.md'), 'Jean Dupont signe le contrat avec Société Exemple SAS.');
    const hash = (relative: string) => crypto.createHash('sha256').update(relative).digest('hex');
    const scanOf = (relative: string) => ({
      projectId: 'project-1',
      mapping: { mapping: { 'Jean Dupont': 'PERSONNE_PHYSIQUE_01' } },
      documents: [{ id: hash(relative), name: path.basename(relative), path: path.join(root, relative), metadata: {}, entityCodes: ['PERSONNE_PHYSIQUE_01'] }],
    });
    const reader = () => 'Jean Dupont signe le contrat avec Société Exemple SAS.';
    persistScanResult(scanOf('Pièces/contrat.pdf'), store, reader);
    const projects = { getProjectById: (id: string) => (id === 'project-1' ? { project_id: id, project_path: root } : null) };
    const pipeline = createKnowledgePipeline({ applicationRoot: root, projects, store });

    const renamed = await pipeline.rename('project-1', 'Pièces/contrat.pdf', '2024-01-09_Contrat de vente');
    persistScanResult(scanOf(renamed.current), store, reader);

    const graph = store.snapshot('project-1');
    const after = `document:${hash(renamed.current)}`;
    assert.deepEqual(graph.nodes.filter((node) => node.kind === 'document').map((node) => node.id), [after]);
    assert.deepEqual(graph.links.map((link) => [link.fromNodeId, link.toNodeId]), [[after, 'entity:PERSONNE_PHYSIQUE_01']]);
    assert.deepEqual(graph.citations.map((citation) => [citation.pieceId, citation.texte]), [[after, 'Jean Dupont signe le contrat avec Société Exemple SAS.']]);
  } finally {
    database.close();
    if (previousTerms === undefined) delete process.env.PIECEMAKER_INSTITUTIONAL_TERMS;
    else process.env.PIECEMAKER_INSTITUTIONAL_TERMS = previousTerms;
    fs.rmSync(root, { recursive: true, force: true });
  }
});
