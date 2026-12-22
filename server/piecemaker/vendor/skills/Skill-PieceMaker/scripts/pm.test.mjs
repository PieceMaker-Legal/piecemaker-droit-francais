import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { after } from 'node:test';
import { fileURLToPath } from 'node:url';

import { publicConversionResult } from '../../../installer/lib/conversion-client.mjs';
import * as volets from '../../../mcp/piecemaker/volets.mjs';
import { CASSATION_MATIERES, COLUMN_FORMATS, PREMIERE_INSTANCE_TYPES, RESEARCH_SOURCES } from '../../../mcp/piecemaker/volets.mjs';
import { etatDossier, findVendor, parseArgv, run, sessionDossier } from './pm.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TEST_HOME = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-home-'));
fs.writeFileSync(path.join(TEST_HOME, 'brain.json'), JSON.stringify({ path: path.join(TEST_HOME, 'brain') }));
process.env.PIECEMAKER_HOME = TEST_HOME;
after(() => fs.rmSync(TEST_HOME, { recursive: true, force: true }));

test('parseArgv sépare drapeaux, booléens et positionnels', () => {
  assert.deepEqual(parseArgv(['dossier', 'sql', 'SELECT 1', '--dossier', '/tmp']), {
    flags: { dossier: '/tmp' },
    positional: ['dossier', 'sql', 'SELECT 1'],
  });
  assert.deepEqual(parseArgv(['dossier', 'conversion', '--force', 'contrat.pdf']), {
    flags: { force: true },
    positional: ['dossier', 'conversion', 'contrat.pdf'],
  });
  assert.equal(parseArgv(['tabular_review', 'preparer', '--nom', '']).flags.nom, '');
  assert.equal(parseArgv(['--help']).flags.help, true);
});

test('findVendor résout le vendor voisin et PIECEMAKER_VENDOR', () => {
  const vendor = findVendor({ here: HERE, cwd: os.tmpdir(), env: {} });
  assert.equal(vendor, path.resolve(HERE, '..', '..', '..'));
  const isolated = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-skill-vendor-'));
  fs.mkdirSync(path.join(isolated, 'installer', 'lib'), { recursive: true });
  fs.writeFileSync(path.join(isolated, 'installer', 'lib', 'conversion-client.mjs'), '');
  assert.equal(findVendor({ here: os.tmpdir(), cwd: os.tmpdir(), env: { PIECEMAKER_VENDOR: isolated } }), isolated);
  fs.rmSync(isolated, { recursive: true, force: true });
});

test('les anciens noms renvoient Outil inconnu', async () => {
  for (const tool of ['conversion', 'sql', 'afficher', 'tabular_review_index', 'suivi']) {
    await assert.rejects(() => run([tool], { deps: {} }), (error) => error.exitCode === 2 && /Outil inconnu/.test(error.message));
  }
});

test('dossier sql passe par sqlFn et suit l’index après une écriture', async () => {
  const calls = [];
  const deps = {
    sqlFn: async (input) => {
      calls.push(input);
      return 'ok';
    },
    waitPanel: async () => true,
  };
  assert.equal(await run(['dossier', 'sql', 'SELECT label FROM piecemaker_nodes'], { deps }), 'ok');
  assert.deepEqual(calls[0], { requete: 'SELECT label FROM piecemaker_nodes', cwd: process.cwd() });
  const written = await run(['dossier', 'sql', "UPDATE piecemaker_nodes SET doc_date='2024-03-01' WHERE id='p:1'"], { deps });
  assert.match(written, /^ok\nDéjà visible : Dossier \(index\)\.\n?$/);
  await assert.rejects(() => run(['dossier', 'sql'], { deps }), /requête SQL/);
});

test('dossier sql n’attend ni n’avertit quand aucune interface n’est ouverte sur le dossier', async () => {
  const update = "UPDATE piecemaker_nodes SET doc_date='2024-03-01' WHERE id='p:1'";
  const deps = (listening) => ({
    sqlFn: async () => 'ok',
    waitPanel: async () => false,
    panelCompleted: async () => false,
    openPanel: async () => ({ id: '1', listening }),
    openPanelsTimeoutMs: 300,
  });
  const started = Date.now();
  assert.equal(await run(['dossier', 'sql', update], { deps: deps(false) }), 'ok');
  assert.ok(Date.now() - started < 250);
  assert.match(await run(['dossier', 'sql', update], { deps: deps(true) }), /Le volet n’a pas suivi/);
});

test('tab liste, ouvre et ferme chaque cible', async () => {
  const opened = [];
  const deps = {
    exists: (file) => file === path.resolve(process.cwd(), 'Actes/lettre.docx'),
    describePanels: () => 'Aucun volet ouvert à côté du chat.',
    waitPanel: async (target) => opened.some((body) => body.tab === target.tab && body.view === target.view && body.document === target.document),
    openPanel: async (body) => {
      opened.push(body);
      return { id: '1' };
    },
  };
  assert.equal(await run(['tab', 'lister'], { deps }), 'Aucun volet ouvert à côté du chat.');
  assert.equal(await run(['tab', 'afficher', 'fichier', 'Actes/lettre.docx'], { deps }), 'Affiché dans le volet de lecture : Actes/lettre.docx');
  assert.equal(opened[0].tab, 'files');
  await assert.rejects(() => run(['tab', 'afficher', 'fichier', 'absent.docx'], { deps }), /introuvable/);
  assert.equal(await run(['tab', 'afficher', 'index'], { deps }), 'Volet affiché : index');
  assert.equal(opened[1].view, 'chronology');
  const tabs = { bordereau: 'plugin:piecemaker-tampon', suivi_dossiers: 'plugin:piecemaker-echeances', catala: 'plugin:piecemaker-catala' };
  for (const [cible, tab] of Object.entries(tabs)) {
    assert.equal(await run(['tab', 'afficher', cible], { deps }), `Volet affiché : ${cible}`);
    assert.equal(opened.at(-1).tab, tab);
  }
  await run(['tab', 'afficher', 'tabular_review', 'Tabular Review/analyse.json'], { deps });
  assert.equal(opened.at(-1).review, 'analyse.json');
  await assert.rejects(() => run(['tab', 'afficher', 'tampon'], { deps }), /Cible inconnue/);
  await assert.rejects(() => run(['tab', 'ouvrir'], { deps }), (error) => error.exitCode === 2);
});

test('tab fermer ferme le volet sans le rouvrir', async () => {
  const closed = [];
  const open = new Set(['plugin:piecemaker-dossier']);
  const deps = {
    waitPanel: async () => false,
    waitClosed: async (target) => !open.has(target.tab),
    closePanel: async (body) => {
      closed.push(body);
      open.delete(body.tab);
      return { id: 'c1' };
    },
    openPanel: async () => {
      throw new Error('ne doit pas ouvrir');
    },
  };
  assert.equal(await run(['tab', 'fermer', 'index'], { deps }), 'Fermé : index');
  assert.equal(closed[0].tab, 'plugin:piecemaker-dossier');
  assert.equal(await run(['tab', 'fermer', 'index'], { deps }), 'Déjà fermé : index');
});

test('bordereau tamponne dans l’ordre, liste les échecs et recharge le volet ouvert', async () => {
  const calls = [];
  const opened = [];
  const deps = {
    stampFn: async (body) => {
      calls.push(body);
      return {
        message: 'Stamped exhibits: 1 in Pièces tamponnées/',
        results: [
          { pieceNumber: 1, filename: 'contrat.pdf', outputFileName: 'Pièce n°1.pdf', success: true },
          { pieceNumber: 2, filename: 'absent.pdf', success: false, error: 'Check the file format.' },
        ],
      };
    },
    waitPanel: async () => true,
    openPanel: async (body) => {
      opened.push(body);
      return { id: '1' };
    },
  };
  const output = await run(['bordereau', 'contrat.pdf', 'absent.pdf'], { deps });
  assert.deepEqual(calls[0], { folder: process.cwd(), pieces: ['contrat.pdf', 'absent.pdf'], language: 'en' });
  assert.equal(output, [
    'Stamped exhibits: 1 in Pièces tamponnées/',
    'Exhibit 1: contrat.pdf -> Pièces tamponnées/Pièce n°1.pdf',
    'Exhibit 2: absent.pdf -> Failed. Check the file format.',
    'Correct the failed files. Call stamp_exhibits again with the full list in the same order.',
    'The Bordereau pane is already visible.',
  ].join('\n'));
  assert.deepEqual(opened, [{ project: process.cwd(), tab: 'plugin:piecemaker-tampon' }]);
  await assert.rejects(() => run(['bordereau'], { deps }), /Set exhibits to case file paths in exhibit order/);
});

test('tabular_review transmet les actions et refuse les actions retirées', async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-skill-tr-'));
  const calls = [];
  const opened = [];
  const deps = {
    refuseIndex: volets.refuseIndex,
    waitPanel: async () => opened.length > 0,
    openPanel: async () => {
      opened.push(true);
      return { id: '1' };
    },
    tabularFn: async (input) => {
      calls.push(input);
      return { projet: 'p-1', nom: input.nom, mode: input.mode, ia: 'claude', modele_ia: 'haiku', questions: ['Date'],
        documents: input.documents, recherche: input.recherche, a_completer: input.recherche ? ['search.matieres'] : [] };
    },
  };
  const prepared = await run([
    'tabular_review', 'preparer', '--dossier', dossier, '--mode', 'recherche', '--nom', 'Faute grave',
    '--recherche', '{"query":"faute","sources":["cassation"],"dispositifOnly":false,"sieges":[]}',
  ], { deps });
  assert.match(prepared, /Draft: p-1\nName: Faute grave\nMode: research\nTemplate: none\nAI: claude \| Model: haiku\nQuestion 1: Date\nSearch: query: faute \| sources: cassation \| dispositifOnly: false\nMissing: search.matieres\nCall prepare_review/);
  assert.equal(calls.find((call) => call.action === 'preparer').language, 'en');
  const paths = Array.from({ length: 21 }, (_, i) => `Example, ${i}.md`);
  const ready = await run(['tabular_review', 'preparer', '--dossier', dossier, '--nom', 'Example', '--documents', JSON.stringify(paths)], { deps });
  assert.match(ready, /Documents: 21\nExample, 0.md/);
  assert.match(ready, /Example, 19.md\nAsk the lawyer to approve, then call run_review with draft p-1\./);
  assert.match(prepared, /visible : Analyse tabulaire/i);
  assert.deepEqual(calls.find((call) => call.action === 'preparer').recherche, { query: 'faute', sources: ['cassation'], dispositifOnly: false, sieges: [] });
  for (const action of ['ouvrir', 'documents', 'enregistrer_modele', 'classement']) {
    await assert.rejects(() => run(['tabular_review', action, '--dossier', dossier], { deps }), /action connue/);
  }
  fs.rmSync(dossier, { recursive: true, force: true });
});

test('dossier case-index garde le Case index dans l’onglet Dossier, crée ou relance', async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-skill-index-'));
  const calls = [];
  const opened = [];
  let found = { projet: 'p-index' };
  const deps = {
    tabularIndex: volets.tabularIndex,
    refuseIndex: volets.refuseIndex,
    waitPanel: async () => opened.length > 0,
    openPanel: async (body) => {
      opened.push(body);
      return { id: '1' };
    },
    tabularFn: async (input) => {
      calls.push(input);
      if (input.action === 'index') return found;
      if (input.action === 'lister') return { analyses: [{ fichier: 'index.json', index: true }] };
      if (input.action === 'arborescence' && !input.dossiers) return { dossiers: [{ nom: 'Pièces', explication: '' }] };
      return { ok: true };
    },
  };
  await assert.rejects(() => run(['dossier', 'case-index', 'lire', '--dossier', dossier], { deps }), /No index exists\. Get the lawyer's approval before you call build_index\./);
  await run(['dossier', 'index', 'lancer', '--ia', 'mistral', '--dossier', dossier], { deps });
  assert.deepEqual(calls.filter((call) => call.action !== 'index').map((call) => [call.action, call.projet, call.ia]), [['preparer', 'p-index', 'mistral'], ['lancer', 'p-index', 'mistral']]);
  found = { fichier: 'index.json', absentes: 2 };
  await run(['dossier', 'index', 'lancer', '--dossier', dossier], { deps });
  assert.deepEqual([calls.at(-1).action, calls.at(-1).fichier], ['relancer', 'index.json']);
  const read = await run(['dossier', 'case-index', 'lire', '--dossier', dossier], { deps });
  assert.equal(calls.at(-1).fichier, 'index.json');
  assert.equal(opened[0].tab, 'plugin:piecemaker-dossier');
  assert.equal(opened[0].view, 'index-analysis');
  assert.match(read, /visible : Dossier \(analyse tabulaire du Case index\)\./i);
  for (const action of ['preparer', 'relancer', 'ouvrir', 'classement', 'lister', 'modifier']) {
    await assert.rejects(() => run(['dossier', 'index', action, '--dossier', dossier], { deps }), (error) => error.exitCode === 2);
  }
  await assert.rejects(() => run(['tabular_review', 'relancer', '--fichier', 'Tabular Review/index.json', '--dossier', dossier], { deps }), /Use read_index/);
  await run(['dossier', 'arborescence', '--dossiers', '[{"nom":"Contrats","explication":"Baux"}]', '--dossier', dossier], { deps });
  assert.deepEqual(calls.at(-1), { action: 'arborescence', project: dossier, dossiers: [{ nom: 'Contrats', explication: 'Baux' }] });
  await run(['dossier', 'arborescence', '--dossiers', '[{"nom":"Contrats"}]', '--motif', 'Regrouper les baux', '--dossier', dossier], { deps });
  assert.deepEqual(calls.at(-1), { action: 'arborescence', project: dossier, dossiers: [{ nom: 'Contrats' }], motif: 'Regrouper les baux' });
  await run(['dossier', 'arborescence', '--dossier', dossier], { deps });
  assert.deepEqual(calls.at(-1), { action: 'arborescence', project: dossier });
  const moves = [];
  deps.moveFn = async (input) => { moves.push(input); return { previous: 'Note.docx', current: 'Pièces/Note.docx' }; };
  assert.match(await run(['dossier', 'classer', 'Note.docx', 'Pièces', '--dossier', dossier], { deps }), /^Filed: Pièces\/Note\.docx$/);
  assert.deepEqual(moves, [{ folder: dossier, path: 'Note.docx', directory: 'Pièces', language: 'en' }]);
  await assert.rejects(() => run(['dossier', 'classer', 'Note.docx', 'Brouillons', '--dossier', dossier], { deps }), (error) => error.exitCode === 2 && /Pièces/.test(error.message));
  assert.equal(moves.length, 1);
  fs.rmSync(dossier, { recursive: true, force: true });
});

test('check numérote préparation, index, raisonnements reliés par leur nom et recherches', async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-check-'));
  const write = (relative, content) => { fs.mkdirSync(path.dirname(path.join(dossier, relative)), { recursive: true }); fs.writeFileSync(path.join(dossier, relative), content); };
  write('.piecemaker/catala/rupture/clerk.toml', '');
  write('.piecemaker/catala/rupture/rupture.catala_fr', '');
  write('.piecemaker/catala/bail/clerk.toml', '');
  write('.piecemaker/catala/bail/resultats/verification.json', '{"passed":true}');
  const later = new Date(Date.now() + 60000);
  fs.utimesSync(path.join(dossier, '.piecemaker/catala/bail/resultats/verification.json'), later, later);
  write('.piecemaker/rupture-suivi.json', '{}');
  write('.piecemaker/suivi.json', '{}');
  write('Projets/conclusions.docx', '');
  write('.piecemaker/etapes.json', JSON.stringify({ raisonnements: {
    ancien: { etape: 'raisonnement', remplacePar: 'rupture' },
    rupture: { etape: 'redaction', precedent: 'ancien', documents: [
      { type: 'Conclusions', nom: 'Conclusions en défense', chemin: 'Projets/conclusions.docx' },
      { type: 'Lettre', nom: 'Lettre fictive', chemin: 'Projets/lettre.docx', valide: true },
      { type: 'Assignation', nom: 'Assignation fictive', chemin: 'Projets/assignation.docx' },
    ] },
  } }));
  const calls = [];
  const deps = {
    caseState: () => ({ anonymized: true, lifted: false }),
    mappingValidated: () => true,
    tabularFn: async ({ action }) => (action === 'lister'
      ? { analyses: [], projets: [{ projet: 'p1', nom: 'Rupture fictive', mode: 'recherche', erreur: 'Recherche trop large.' }, { projet: 'p2', nom: 'Index', index: true }] }
      : { absentes: 3 }),
    piecesFn: async () => ({ pieces: [{ path: 'Pièces/bail.pdf', status: 'ready', protected: true }] }),
    conversionJob: async () => ({ job: null }),
    okfFn: async (input) => { calls.push(input); return {
      erreurs: [{ fiche: 'positions/creance.md', erreur: 'missing required field: type' }],
      lints: [{ fiche: 'roles/client.md', erreur: 'orphan concept' }, { fiche: 'documents/bail.md', erreur: 'broken link: x.md' }],
      resume: '5 file(s), 1 error(s), 2 lint(s)',
    }; },
    suiviFn: async ({ suivi }) => (suivi === 'suivi.json' ? '0 erreur(s), 0 manque(s).'
      : `Suivi du dossier (.piecemaker/${suivi})\nÉchéances :\n  02/01/2026 — Conclusions (conclusions) — DÉPASSÉE\n  01/06/2027 — Audience (audience) — à venir\n\n1 erreur(s), 0 manque(s).`),
  };
  const text = await run(['check', '--dossier', dossier], { deps });
  assert.deepEqual(calls, [{ action: 'verify', folder: dossier }]);
  assert.equal(text, [
    'Dossier : 6 point(s) à traiter.',
    '1° Conversion : valide',
    '2° Anonymisation : valide',
    '3° Mapping : valide',
    '4° Index : 1 erreur(s), 2 lint(s) → pm okf verify',
    '5° Raisonnement',
    '  5.A bail',
    '    5.A.1 Programme Catala (.piecemaker/catala/bail/) : valide',
    '  5.B rupture (rédaction)',
    '    5.B.1 Programme Catala (.piecemaker/catala/rupture/) : jamais vérifié → pm catala verifier --programme rupture',
    '    5.B.2 Conclusions en défense : en cours de rédaction',
    '    5.B.3 Lettre fictive : validé',
    '    5.B.4 Assignation fictive : à rédiger',
    '    5.B.5 Suivi : 1 erreur(s), 0 manque(s), 1 échéance(s) dépassée(s), du jour ou sans date → pm suivi_dossiers verifier --suivi rupture-suivi.json',
    '6° Recherche « Rupture fictive » : bloquée → pm tabular_review lister',
    '7° Suivi suivi.json : valide',
  ].join('\n'));
  assert.doesNotMatch(text, /ancien|yaml/i);
  await assert.rejects(() => run(['dossier', 'verifier', '--dossier', dossier], { deps }), /dossier attend/);
  await assert.rejects(() => run(['okf', 'verify-graph', '--dossier', dossier], { deps }), /okf attend/);
  fs.rmSync(dossier, { recursive: true, force: true });
});

test('tabular_review verifier refuse un fichier vide', async () => {
  await assert.rejects(run(['tabular_review', 'verifier', '--fichier', ''], { deps: {} }), /Set file to a review file from list_reviews\./);
});

test('tabular_review verifier signale seulement les recherches bloquées', async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-revue-'));
  const projets = [{ projet: 'p1', nom: 'Rupture fictive', mode: 'recherche', a_completer: ['questions'] }, { projet: 'p2', nom: 'Autre', mode: 'recherche' }, { projet: 'p3', nom: 'Index', index: true }];
  const verify = (liste) => run(['tabular_review', 'verifier', '--dossier', dossier], { deps: { tabularFn: async () => ({ analyses: [], projets: liste }) } });
  assert.equal(await verify(projets), 'Recherche « Rupture fictive » : bloquée → pm tabular_review lister');
  assert.equal(await verify(projets.slice(1)), '');
  fs.rmSync(dossier, { recursive: true, force: true });
});

test('check sur un dossier à jour ne signale rien', async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-check-'));
  const deps = {
    caseState: () => ({ anonymized: true, lifted: false }),
    mappingValidated: () => true,
    tabularFn: async ({ action }) => (action === 'lister' ? { analyses: [], projets: [] } : {}),
    piecesFn: async () => ({ pieces: [] }),
    conversionJob: async () => ({ job: null }),
    okfFn: async () => ({ erreurs: [], lints: [], resume: '3 file(s), 0 error(s), 0 lint(s)' }),
    suiviFn: async () => { throw new Error('inattendu'); },
  };
  assert.equal(await run(['check', '--dossier', dossier], { deps }), [
    'Dossier : valide.',
    '1° Conversion : valide',
    '2° Anonymisation : valide',
    '3° Mapping : valide',
    '4° Index : valide',
    '5° Raisonnement : aucun',
  ].join('\n'));
  const pending = { ...deps, mappingValidated: () => false, piecesFn: async () => ({ pieces: [{ path: 'Pièces/lettre.pdf', status: 'conversion-failed', protected: true }] }) };
  assert.equal((await run(['check', '--dossier', dossier], { deps: pending })).split('\n').slice(0, 4).join('\n'), [
    'Dossier : 2 point(s) à traiter.',
    '1° Conversion : 1 pièce(s) non convertie(s) : pm dossier conversion',
    '2° Anonymisation : valide',
    '3° Mapping : à valider par l’avocat (onglet Dossier, Mapping)',
  ].join('\n'));
  const copie = { ...deps, entityCount: async () => 0 };
  assert.equal((await run(['check', '--dossier', dossier], { deps: copie })).split('\n').slice(0, 3).join('\n'), [
    'Dossier : 1 point(s) à traiter.',
    '1° Conversion : valide',
    '2° Anonymisation : à refaire, aucune entité ni mapping en base pour ce dossier : pm dossier conversion',
  ].join('\n'));
  const scan = { ...deps, caseState: () => ({ anonymized: false, lifted: false }), conversionJob: async () => ({ job: { state: 'running', phase: 'scan', percent: 27.25, processed: 8, total: 216 } }) };
  assert.equal((await run(['check', '--dossier', dossier], { deps: scan })).split('\n').slice(1, 3).join('\n'), [
    '1° Conversion : Conversion en cours : phase scan, 8/216 (avancement global 27 %). Ne bouclez pas sur pm dossier conversion : traitez d’abord Catala et suivi, qui ne lisent pas les pièces.',
    '2° Anonymisation : en cours, voir 1°',
  ].join('\n'));
  fs.rmSync(dossier, { recursive: true, force: true });
});

test('etatDossier est prêt quand mapping validé, index à jour et pièces converties', async () => {
  const deps = {
    caseState: () => ({ anonymized: true, lifted: false }),
    mappingValidated: () => true,
    tabularFn: async ({ action }) => (action === 'lister' ? { analyses: [{ fichier: 'index.json', index: true }] } : { fichier: 'index.json', absentes: 0 }),
    piecesFn: async () => ({ pieces: [{ path: 'Pièces/bail.pdf', status: 'ready' }] }),
    conversionJob: async () => ({ job: null }),
  };
  assert.equal((await etatDossier('/dossiers/Dupont', { deps })).pret, true);
  const etat = await etatDossier('/dossiers/Dupont', { deps: { ...deps, mappingValidated: () => false } });
  assert.equal(etat.pret, false);
  assert.deepEqual(etat.lignes.filter((ligne) => !ligne.ok).map((ligne) => ligne.nom), ['mapping']);
});

test('dossier conversion lance le CLI, ou renvoie l’avancée d’un travail en cours', async () => {
  const calls = [];
  let job = null;
  const deps = {
    conversionJob: async () => ({ job }),
    execFn: async (args, cwd) => {
      calls.push({ args, cwd });
      return { code: 0, stdout: '{"result":{"documents":1}}', stderr: '' };
    },
  };
  const text = await run(['dossier', 'conversion', '--force', 'contrat.pdf', '--dossier', '/tmp/affaire'], { deps });
  assert.equal(text, '{"result":{"documents":1}}');
  assert.deepEqual(calls[0], { args: ['conversion', '--json', '--case', '/tmp/affaire', 'contrat.pdf', '--force'], cwd: '/tmp/affaire' });
  assert.equal(calls.length, 1);
});

const conversionCommand = ['dossier', 'conversion', '--dossier', '/tmp/affaire'];
const activeJob = { id: 'job-1', state: 'running', phase: 'scan', processed: 8, total: 216 };

function mockConversionClock(t) {
  let now = 0;
  t.mock.method(Date, 'now', () => now);
  t.mock.method(globalThis, 'setTimeout', (callback, delay, ...args) => {
    queueMicrotask(() => {
      now += delay;
      callback(...args);
    });
  });
}

test('conversion reads the completed job by id', async (t) => {
  mockConversionClock(t);
  const done = { ...activeJob, state: 'done', result: { documents: 216, nodes: 320 } };
  let reads = 0;
  const deps = {
    conversionJob: async ({ id }) => ({ job: reads++ === 0 ? activeJob : id === activeJob.id ? done : null }),
  };
  assert.deepEqual(JSON.parse(await run(conversionCommand, { deps })), done);
});

test('conversion reports an ignored selection and the next command', async (t) => {
  mockConversionClock(t);
  const deps = { conversionJob: async () => ({ job: activeJob }) };
  const text = await run([...conversionCommand, 'exemple.pdf'], { deps });
  assert.match(text, /ignored your selection/);
  assert.match(text, /continues in background.*scan, 8\/216.*pm dossier conversion/);
});

test('conversion exposes counts and Markdown paths without node counts', () => {
  const markdownFolder = 'Fichiers convertis PieceMaker';
  const markdownFiles = [{ file: 'exemple.pdf', markdown: `${markdownFolder}/exemple.md` }];
  const summary = { documents: 1, converted: 1, alreadyReady: 0, markdownFolder, markdownFiles, failedDocuments: [] };
  assert.deepEqual(publicConversionResult({ result: { ...summary, nodes: 42 } }).result, summary);
});

test('conversion lists failed documents without internal diagnostics', () => {
  const failedDocuments = [
    { file: 'exemple.pdf', reason: 'OCR failed: "/private/test folder/ocr.py"' },
    { file: 'scan.pdf' },
  ];
  const output = publicConversionResult({ result: { documents: 0, failedDocuments } });
  assert.deepEqual(output.result.failedDocuments, [{ file: 'exemple.pdf', reason: 'OCR failed' }, { file: 'scan.pdf' }]);
});

test('a missing document stops the entire conversion request', async () => {
  const deps = {
    conversionJob: async () => ({ job: null }),
    execFn: async () => ({ code: 1, stdout: '  ✗ Aucune pièce ne correspond à « absent.pdf » dans ce dossier.' }),
  };
  await assert.rejects(run([...conversionCommand, 'exemple.pdf', 'absent.pdf'], { deps }), {
    message: 'No document matches "absent.pdf" in this case. Nothing was converted. Check the file name.',
  });
});

test('conversion retains actionable CLI errors from either stream', async () => {
  for (const [result, expected] of [
    [{ stderr: 'Le serveur applicatif doit être démarré par la commande « piecemaker » avant la conversion.' }, /Start PieceMaker/],
    [{ stdout: "  ✗ Le serveur applicatif n'a pas démarré.\nLog /private/example.log" }, /Start PieceMaker/],
    [{ stdout: 'Lancez la commande depuis un dossier juridique enregistré ou passez --case <chemin>.' }, /not a registered case/],
  ]) {
    const deps = { conversionJob: async () => ({ job: null }), execFn: async () => ({ code: 1, ...result }) };
    await assert.rejects(run(conversionCommand, { deps }), expected);
  }
});

test('conversion retains the final cause of a pipeline failure and the next action', async (t) => {
  const error = 'convert_and_scan_pipeline.py a échoué (code 1) : File "/private/test.py", line 5 · raise RuntimeError( · RuntimeError: Scanner GLiNER indisponible après deux tentatives';
  const expected = 'The GLiNER name detector is not available after two attempts. Run pm check before you retry.';
  const deps = { conversionJob: async () => ({ job: null }), execFn: async () => ({ code: 1, stdout: error }) };
  await assert.rejects(run(conversionCommand, { deps }), { message: expected });
  mockConversionClock(t);
  const running = {
    conversionJob: async ({ id }) => ({ job: id ? { state: 'error', error: error.replaceAll(' · ', '\n') } : activeJob }),
  };
  assert.equal(await run(conversionCommand, { deps: running }), expected);
});

test('conversion retries a failed read and distinguishes unavailable status from a missing job', async (t) => {
  mockConversionClock(t);
  let reads = 0;
  const done = { ...activeJob, state: 'done' };
  const deps = {
    conversionJob: async ({ id }) => {
      if (!id) return { job: activeJob };
      if (++reads === 1) throw new Error('Busy');
      return { job: done };
    },
  };
  assert.deepEqual(JSON.parse(await run(conversionCommand, { deps })), done);
  deps.conversionJob = async ({ id }) => {
    if (id) throw new Error('Busy');
    return { job: activeJob };
  };
  assert.match(await run(conversionCommand, { deps }), /status is not available.*job can continue/);
  deps.conversionJob = async ({ id }) => ({ job: id ? null : activeJob });
  assert.match(await run(conversionCommand, { deps }), /job does not exist/);
});

test('pm sous Codex n’affiche pas l’avertissement NO_COLOR et FORCE_COLOR', () => {
  const hook = `data:text/javascript,${encodeURIComponent("process.once('beforeExit', () => console.error({ couleur: 1 }))")}`;
  const result = spawnSync(process.execPath, ['--import', hook, fileURLToPath(new URL('./pm.mjs', import.meta.url)), '--help'], { env: { ...process.env, NO_COLOR: '1', FORCE_COLOR: '1' }, encoding: 'utf8' });
  assert.doesNotMatch(result.stderr, /NO_COLOR/);
});

test('dossier conversion rend la main après le délai d’attente', async (t) => {
  mockConversionClock(t);
  let aborted = false;
  let job = null;
  const deps = {
    conversionJob: async () => ({ job }),
    execFn: (args, cwd, signal) => new Promise((resolve) => {
      job = { state: 'running', phase: 'anonymize', percent: 70, processed: 7, total: 10 };
      signal.addEventListener('abort', () => { aborted = true; resolve({ code: 1, stdout: '', stderr: '' }); });
    }),
  };
  const text = await run(['dossier', 'conversion', '--dossier', '/tmp/affaire'], { deps });
  assert.equal(aborted, true);
  assert.match(text, /continues in background.*anonymize, 7\/10.*pm dossier conversion/);
});

test('SKILL.md documente toute la surface d’interface', () => {
  const references = path.join(HERE, '..', 'references');
  const skill = [path.join(HERE, '..', 'SKILL.md'), ...fs.readdirSync(references).map((name) => path.join(references, name))]
    .map((file) => fs.readFileSync(file, 'utf8')).join('\n');
  const required = [
    'pm tab', 'pm dossier', 'pm tabular_review', 'pm bordereau', 'pm suivi_dossiers', 'pm okf', '--motif',
    'lister', 'afficher', 'fermer', 'verifier', 'sql', 'conversion', 'arborescence', 'index', 'lire', 'ecrire',
    'dossier', 'tabular_review', 'bordereau', 'suivi_dossiers', 'fichier',
    '--force', '--dossier', '--dossiers', '--suivi', '--json',
    'Visible',
    'modeles', 'create_template', 'preparer', 'lancer', 'colonnes', 'relancer',
    '--fichier', '--projet', '--mode', '--nom', '--modele', '--description', '--questions',
    '--documents', '--recherche', '--ia', '--modele-ia',
    'analyse', 'recherche', 'claude', 'codex', 'mistral',
    'publicationBulletin', 'publicationConseilEtat', 'publicationCaa',
    'typesPremiereInstance', 'dateDebut', 'dateFin', 'dispositifOnly',
    'TOUS', 'PUBLIE', 'INEDIT', 'NON_PUBLIE',
    ...COLUMN_FORMATS, ...RESEARCH_SOURCES, ...CASSATION_MATIERES, ...PREMIERE_INSTANCE_TYPES,
  ];
  for (const token of required) {
    assert.equal(skill.includes(token), true, `SKILL.md omet ${token}`);
  }
});

test('sessionDossier suit la session plutôt que le répertoire courant', async () => {
  const lookup = async (id) => ({ 'claude-1': '/dossiers/Dupont', 'thread-1': '/dossiers/Exemple' })[id] ?? null;
  assert.equal(await sessionDossier('/ailleurs', { env: { PIECEMAKER_DOSSIER: '/dossiers/Vibe' }, lookup }), '/dossiers/Vibe');
  assert.equal(await sessionDossier('/ailleurs', { env: { CLAUDE_CODE_SESSION_ID: 'claude-1' }, lookup }), '/dossiers/Dupont');
  assert.equal(await sessionDossier('/ailleurs', { env: { CODEX_THREAD_ID: 'thread-1' }, lookup }), '/dossiers/Exemple');
  assert.equal(await sessionDossier('/ailleurs', { env: { CLAUDE_CODE_SESSION_ID: 'inconnue' }, lookup }), '/ailleurs');
  assert.equal(await sessionDossier('/ailleurs', { env: { CLAUDE_CODE_SESSION_ID: 'claude-1' }, lookup: async () => { throw new Error('hors ligne'); } }), '/ailleurs');
});


test('okf ontologie liste les six patterns LOF et okf verify rend les lignes du validateur', async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-lof-'));
  const okfFn = async ({ action }) => (action === 'verify'
    ? { erreurs: [{ fiche: 'positions/a.md', erreur: 'missing required field: type' }], lints: [{ fiche: 'roles/b.md', erreur: 'orphan concept' }], resume: '3 file(s), 1 error(s), 1 lint(s)' }
    : { patterns: [{ id: 'odp-003', title: 'LOF-ODP-003: Correlative Deontic Positions', description: 'Claim, duty, power.' }], types: ['Pièces'] });
  const listing = await run(['okf', 'ontologie'], { cwd: dossier, deps: { okfFn } });
  assert.match(listing, /Legal Ontologies Foundry patterns \(David R\. Koepsell, CC BY 4\.0/);
  assert.equal(listing.split('\n')[1], '- LOF-ODP-003: Correlative Deontic Positions — Claim, duty, power.');
  assert.equal(await run(['okf', 'verify'], { cwd: dossier, deps: { okfFn } }), 'ERROR  positions/a.md: missing required field: type\nLINT   roles/b.md: orphan concept\n3 file(s), 1 error(s), 1 lint(s)');
  await assert.rejects(() => run(['okf', 'link', 'a', 'b', 'c'], { cwd: dossier, deps: { okfFn } }), /okf attend verify, ontologie/);
  fs.rmSync(dossier, { recursive: true, force: true });
});

test('memoire verifier refuse le frontmatter et exige un acte du même nom', async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-memoire-'));
  const write = (relative, content) => { fs.mkdirSync(path.dirname(path.join(dossier, relative)), { recursive: true }); fs.writeFileSync(path.join(dossier, relative), content); };
  const verify = (...args) => run(['memoire', 'verifier', ...args, '--dossier', dossier], { deps: {} });
  write('.piecemaker/memoires/appel.md', '# Appel Jean Dupont\n\nL’avocat veut contester la date de signification.\n');
  write('.piecemaker/appel-suivi.json', '{}');
  write('.piecemaker/memoires/bail.md', '---\nechéances: []\n---\n# Bail Société Exemple SAS\n');
  write('.piecemaker/etapes.json', JSON.stringify({ raisonnements: { bail: { etape: 'redaction' } } }));
  const { brainRoot, caseName } = await import('../../../piecemaker-plugin/scripts/lib/brain-case.mjs');
  const before = fs.readdirSync(dossier, { recursive: true });
  assert.equal(await verify('--memoire', 'appel'), '.piecemaker/memoires/appel.md: OK');
  await assert.rejects(verify('--memoire', 'bail'), /bail.md:1: Remove the frontmatter.*bail-suivi.json/);
  assert.equal(caseName(brainRoot(), dossier, false), null);
  assert.deepEqual(fs.readdirSync(dossier, { recursive: true }), before);
  write('.piecemaker/memoires/divers.md', 'Notes.\n');
  await assert.rejects(verify(), /bail.md:1: Remove the frontmatter.*\n.*divers.md: No matching act. Rename the memory/);
  await assert.rejects(verify('--memoire'), /Set memory to one goal name/);
  fs.rmSync(dossier, { recursive: true, force: true });
});

test('memoire verifier reports each brain memory and rejects invalid goals', async (t) => {
  const dossier = fs.mkdtempSync(path.join(TEST_HOME, 'case-'));
  const { caseDirectory } = await import('../../../piecemaker-plugin/scripts/lib/brain-case.mjs');
  const { goals } = caseDirectory(dossier, { create: true });
  const verify = (...args) => run(['memoire', 'verifier', ...args], { cwd: dossier, deps: {} });
  assert.match(await verify('--help'), /memoire verifier .*\n +Check one goal memory/);
  assert.equal(await verify(), `No project memories. Create ${goals}/<goal>/Memory.md.`);
  fs.mkdirSync(path.join(goals, 'principal'), { recursive: true });
  await assert.rejects(verify('--memoire', 'principal'), { message: `Memory not found: ${goals}/principal/Memory.md. Create this file.` });
  for (const name of ['appeal', 'lease']) {
    fs.mkdirSync(path.join(goals, name), { recursive: true });
    fs.writeFileSync(path.join(goals, name, 'Memory.md'), 'Note\n'.repeat(200));
  }
  assert.equal(await verify(), `${goals}/appeal/Memory.md: OK\n${goals}/lease/Memory.md: OK`);
  for (const name of ['', ' ', '../x', 'a/b', 'a\\b', '..', 'a..b', 'appeal.md']) {
    await t.test(`rejects ${JSON.stringify(name)} and lists goals`, async () => {
      await assert.rejects(verify('--memoire', name), { message: 'Set memory to one goal name, without a path, slash or file extension. Goals: appeal, lease.' });
    });
  }
  for (const name of ['principal', 'nope']) {
    await assert.rejects(verify('--memoire', name), { message: `Memory not found: ${goals}/${name}/Memory.md. Create this file, or use one of these goals: appeal, lease.` });
  }
  fs.writeFileSync(path.join(goals, 'appeal', 'Memory.md'), '---\n' + 'Note\n'.repeat(200));
  await assert.rejects(verify(), /Remove the frontmatter.*Timeline.json.*\n.*201 lines. Limit: 200. Move old entries to Archive.md/);
});

test('pm catala section transmet fichier, source, extrait et titre au wrapper Catala', async () => {
  const seen = [];
  const deps = { catalaFn: async (input) => { seen.push(input); return 'Section ajoutée'; }, catalaUpdated: async () => { throw new Error('volet'); } };
  assert.equal(await run(['catala', 'section', '--fichier', 'prime.catala_fr', '--source', 'LEGIARTI000000000001', '--extrait', 'Texte fictif', '--titre', 'Article 1', '--dossier', '/tmp/dossier'], { deps }), 'Section ajoutée');
  assert.deepEqual(seen[0].flags, { fichier: 'prime.catala_fr', source: 'LEGIARTI000000000001', extrait: 'Texte fictif', titre: 'Article 1', dossier: '/tmp/dossier' });
  assert.match((await run(['--help'], { deps })) ?? '', /catala section --fichier F --source ID --extrait/);
});

test('docx note relie une note affichée à un extrait de pièce', async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-docx-note-'));
  const calls = [];
  const deps = { docxNoteFn: async (input) => { calls.push(input); return { contextMiss: true, source: { reference: input.piece, documentPath: input.piece, ambiguous: true, quotes: [{}, {}] }, sources: [{}] }; } };
  const text = await run(['docx', 'note', 'Actes/acte.docx', '2', '--piece', 'Pièces/contrat.pdf', '--extrait', 'Jean Dupont livre', '--dossier', dossier], { deps });
  assert.deepEqual(calls, [{ language: 'en', folder: dossier, document: path.join('Actes', 'acte.docx'), note: 2, type: 'footnote', piece: path.join('Pièces', 'contrat.pdf'), extrait: 'Jean Dupont livre' }]);
  await run(['docx', 'note', 'acte.docx', '1', '--juridique', 'LEGIARTI000000000001', '--extrait', 'Extrait fictif', '--dossier', dossier], { deps });
  assert.equal(calls[1].juridique, 'LEGIARTI000000000001');
  assert.ok(!('piece' in calls[1]));
  assert.ok(text.includes('context matched no place. Use a passage that contains the quote, copied word for word.'));
  assert.match(text, /Link saved but ambiguous.*2 places/);
  assert.ok(text.includes('Call again with context: a longer passage that contains the quote.'));
  fs.rmSync(dossier, { recursive: true, force: true });
});

test('note errors use MCP names without CLI help', async () => {
  const args = ['docx', 'note', 'acte.docx', '1', '--dossier', os.tmpdir(), '--piece', 'p.pdf'];
  await assert.rejects(run(args), { message: 'Specify quote.' });
  await assert.rejects(run([...args, '--extrait', 'x', '--type', 'other']), { message: 'Set type to footnote or endnote.' });
});

test('note distinguishes conflicting and missing sources', async () => {
  const args = ['docx', 'note', 'acte.docx', '1', '--dossier', os.tmpdir(), '--extrait', 'x'];
  await assert.rejects(run(args), { message: 'Specify piece or legal_id.' });
  await assert.rejects(run([...args, '--piece', 'p.txt', '--juridique', 'id']), { message: 'Do not use piece and legal_id together.' });
});

test('note reports the applicable date boundary without claiming verification', async () => {
  const deps = { docxNoteFn: async input => ({
    source: { reference: input.juridique, kind: 'article', requestedDate: input.date, validFrom: '2021-01-01', validTo: '2024-01-01' }, sources: [{}],
  }) };
  for (const [date, limit] of [['2020-01-01', 'Start date: 2021-01-01'], ['2024-01-01', 'End date: 2024-01-01']]) {
    const text = await run(['docx', 'note', 'acte.docx', '1', '--juridique', 'LEGIARTI000000000001', '--extrait', 'x', '--date', date, '--dossier', os.tmpdir()], { deps });
    assert.ok(text.includes(`Link saved. The article was not in force on ${date}. ${limit}`));
    assert.doesNotMatch(text, /verified/);
  }
});

test('note identifies a repeated endnote link and counts all sources', async () => {
  const deps = { docxNoteFn: async () => ({ source: { reference: 'p.txt' }, sources: [{}, {}], unchanged: true }) };
  const text = await run(['docx', 'note', 'acte.docx', '3', '--type', 'endnote', '--piece', 'p.txt', '--extrait', 'x', '--dossier', os.tmpdir()], { deps });
  assert.equal(text, 'endnote 3 — p.txt. Source verified. Nothing changed. 2 sources linked to this note.');
});

function batchNotes(results) {
  const links = results.map(() => ({ note: 1, piece: 'p.txt', quote: 'text' }));
  const deps = { docxNoteFn: async input => {
    assert.equal(input.language, 'en');
    return results;
  } };
  return run(['docx', 'notes', 'acte.docx', '--liaisons', JSON.stringify(links), '--dossier', os.tmpdir()], { deps });
}

test('notes uses the displayed number for each entry on the same note', async () => {
  const result = { note: { type: 'footnote', id: 12 }, source: { reference: 'p.txt' }, sources: [{}] };
  const line = 'footnote 1 — p.txt. Source verified. 1 source linked to this note.';
  assert.equal(await batchNotes([result, result]), `links[0]: ${line}\nlinks[1]: ${line}`);
});

test('notes reports the start date for an article not yet in force', async () => {
  const source = { reference: 'Article', kind: 'article', requestedDate: '2010-01-01', validFrom: '2016-10-01' };
  const text = await batchNotes([{ source, sources: [source] }]);
  assert.ok(text.includes('Link saved. The article was not in force on 2010-01-01. Start date: 2016-10-01.'));
});

test('notes identifies the ambiguous entry and asks for context', async () => {
  const source = { reference: 'p.txt', documentPath: 'p.txt', ambiguous: true, quotes: [{}, {}] };
  const text = await batchNotes([{ source, sources: [source] }]);
  assert.ok(text.startsWith('links[0]: footnote 1 — p.txt. Link saved but ambiguous. The quote matches 2 places. Call again with context: a longer passage that contains the quote.'));
});

test('note and notes report a replacement', async () => {
  const result = { source: { reference: 'p.txt' }, sources: [{}], replaced: true };
  const single = await run(['docx', 'note', 'acte.docx', '1', '--piece', 'p.txt', '--extrait', 'text', '--dossier', os.tmpdir()], { deps: { docxNoteFn: async () => result } });
  for (const text of [single, await batchNotes([result])]) assert.ok(text.includes('Replaced the earlier link to this source.'));
});

test('notes reports only the unchanged entry', async () => {
  const result = { source: { reference: 'p.txt' }, sources: [{}] };
  const lines = (await batchNotes([result, { ...result, unchanged: true }])).split('\n');
  assert.deepEqual(lines.map(line => line.includes('Nothing changed.')), [false, true]);
});

test('workflows liste, écrit, teste et retire par le serveur', async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-workflows-'));
  const calls = [];
  const deps = { workflowsFn: async (input) => {
    calls.push(input);
    if (input.action === 'lister') return { workflows: [{ id: 'verifier-sources', nom: 'Vérifier les sources', commande: 'docx sources {document}' }, { id: 'parties', nom: 'Parties', ancre: '[DEMANDEUR]' }] };
    if (input.action === 'ecrire') return { workflow: input.workflow };
    if (input.action === 'tester') return { ok: true, texte: 'fait' };
    return { retire: input.id };
  } };
  assert.equal(await run(['workflows', 'lister', '--dossier', dossier], { deps }),
    'verifier-sources : Vérifier les sources — pm docx sources {document}\nparties : Parties — prompt seul — ancre [DEMANDEUR]');
  assert.match(await run(['workflows', 'ecrire', '--json', '{"id":"parties","nom":"Parties","prompt":"p"}', '--dossier', dossier], { deps }), /Workflow parties enregistré/);
  assert.deepEqual(JSON.parse(await run(['workflows', 'tester', 'parties', 'Actes/acte.docx', '--dossier', dossier], { deps })), { ok: true, texte: 'fait' });
  assert.deepEqual(calls.at(-1), { action: 'tester', id: 'parties', folder: dossier, document: path.join('Actes', 'acte.docx') });
  assert.match(await run(['workflows', 'retirer', 'parties', '--dossier', dossier], { deps }), /Workflow parties retiré/);
  await assert.rejects(() => run(['workflows', 'ecrire', '--json', '{', '--dossier', dossier], { deps }), /JSON illisible/);
  await assert.rejects(() => run(['workflows', 'tester', 'parties', '--dossier', dossier], { deps }), /workflows tester attend/);
  fs.rmSync(dossier, { recursive: true, force: true });
});

test('docx sources renvoie en JSON la vérification de chaque note', async () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-docx-sources-'));
  const calls = [];
  const elements = [{ type: 'footnote', number: 1, status: 'error', source: '', explanation: 'No source linked. Use link_note_source.', note_text: 'Note 1' }];
  const deps = { docxSourcesFn: async (input) => { calls.push(input); return elements; } };
  const text = await run(['docx', 'sources', 'Actes/acte.docx', '--dossier', dossier], { deps });
  assert.deepEqual(calls, [{ folder: dossier, document: path.join('Actes', 'acte.docx'), language: 'en' }]);
  assert.deepEqual(JSON.parse(text), { elements });
  await assert.rejects(() => run(['docx', 'sources', '--dossier', dossier], { deps }), /Specify document/);
  fs.rmSync(dossier, { recursive: true, force: true });
});

test('dossier verifier-mapping demande la revue du seul dossier visé', async () => {
  const calls = [];
  const deps = { reviewMapping: async folder => { calls.push(folder); return 'Revue en cours.'; } };
  const dossier = path.resolve('dossier-exemple');
  assert.equal(await run(['dossier', 'verifier-mapping', '--dossier', dossier], { deps }), 'Revue en cours.');
  assert.deepEqual(calls, [dossier]);
});

test('filing in the same folder reports no change', async () => {
  const document = 'Plan/Notes/Note.pdf';
  const deps = {
    tabularIndex: async () => ({ dossiers: [{ nom: 'Plan' }] }),
    moveFn: async () => ({ previous: document, current: document }),
  };
  assert.equal(await run(['dossier', 'classer', document, 'Plan/Notes'], { deps }), `The document is already in this folder. Nothing changed. ${document}`);
  await assert.rejects(run(['dossier', 'classer', document, 'plan/Notes'], { deps }), /Folder not in the filing plan.*Plan\.\nUsage: pm/);
});

test('okf verify requests English and groups compact errors by message and lints by kind', async () => {
  const okfFn = async ({ language }) => {
    assert.equal(language, 'en');
    return {
      resume: '5 file(s), 5 error(s), 3 lint(s)',
      erreurs: ['A.pdf', 'B.pdf', 'C.pdf', 'D.pdf', 'E.pdf'].map(fiche => ({ fiche, erreur: fiche === 'E.pdf' ? 'Invalid path' : 'Missing file' })),
      lints: ['Broken link to B', 'Orphan concept', 'Broken link to C'].map(erreur => ({ fiche: 'A.pdf', erreur })),
    };
  };
  assert.equal(await run(['okf', 'verify', '--compact'], { deps: { okfFn } }),
    '5 file(s), 5 error(s), 3 lint(s)\nERROR  4 Missing file (A.pdf, B.pdf, C.pdf)\nERROR  1 Invalid path (E.pdf)\nLINT   2 Broken link\nLINT   1 Orphan concept');
  const full = await run(['okf', 'verify'], { deps: { okfFn } });
  assert.equal(full.match(/^ERROR/gm).length, 5);
  assert.match(full, /ERROR  D.pdf: Missing file/);
});

test('okf ontologie requests English and preserves folder type names', async () => {
  const okfFn = async ({ language }) => {
    assert.equal(language, 'en');
    return { erreur: 'Cannot read the ontology.', proposition: { date: '2026-01-01' }, types: ['Pièces'] };
  };
  const output = await run(['okf', 'ontologie'], { deps: { okfFn } });
  assert.match(output, /^Warning: Cannot read the ontology\.\nProposal pending lawyer review \(2026-01-01\)\./);
  assert.match(output, /Main folder types: Pièces\./);
});

test('okf ontologie ends with three commands for MCP to map', async () => {
  const output = await run(['okf', 'ontologie'], { deps: { okfFn: async () => ({}) } });
  assert.match(output.split('\n').at(-1), /^Next: .*pm dossier arborescence.*pm okf ontologie proposer.*pm okf verify\.$/);
});

test('okf proposes the read tree in English with a separate reason', async () => {
  const ontologie = { arborescence: [{ nom: 'Pièces', explication: 'Exemple' }, { nom: 'Baux' }] };
  const okfFn = async input => {
    assert.equal(input.language, 'en');
    assert.equal(input.reason, 'Add leases');
    assert.deepEqual(input.ontologie, ontologie);
    return ontologie;
  };
  const output = await run(['okf', 'ontologie', 'proposer', '--json', JSON.stringify(ontologie), '--motif', 'Add leases'], { deps: { okfFn } });
  assert.match(output, /^Proposal saved.*lawyer/);
});

test('okf reports that the current tree clears a pending proposal', async () => {
  const output = await run(['okf', 'ontologie', 'proposer', '--json', '{"arborescence":[{"nom":"Exemple"}]}'], { deps: { okfFn: async () => ({}) } });
  assert.match(output, /unchanged.*clears any pending proposal/);
});

test('okf accepts the internal folder format from the edit hook', async () => {
  const okfFn = async ({ ontologie }) => {
    assert.deepEqual(ontologie.arborescence, [{ nom: 'Baux', explication: 'Exemple' }]);
    return ontologie;
  };
  await run(['okf', 'ontologie', 'proposer', '--json', '{"arborescence":[{"name":"Baux","explanation":"Exemple"}]}'], { deps: { okfFn } });
});

function listTemplates(tabularFn, ...args) {
  return run(['tabular_review', 'modeles', '--dossier', TEST_HOME, ...args], { deps: { refuseIndex: volets.refuseIndex, tabularFn } });
}

test('modeles preserves template names and purposes with English labels and one next step', async () => {
  const output = await listTemplates(async () => [
    { id: 'm1', nom: 'Analyse de contrat', description: 'Clauses essentielles d’un contrat commercial.', questions: 9 },
    { id: 'm2', nom: 'Essai', description: 'Vérifier  les dates.', questions: 1 },
  ]);
  assert.equal(output, 'ID: m1 | Name: Analyse de contrat | Purpose: Clauses essentielles d’un contrat commercial. | Questions: 9\nID: m2 | Name: Essai | Purpose: Vérifier  les dates. | Questions: 1\nUse a template ID with prepare_review.');
});

test('modeles with an ID returns question text and the selected ID', async () => {
  const output = await listTemplates(async ({ modele }) => {
    if (!modele) return [{ id: 'm1' }];
    assert.equal(modele, 'm1');
    return { id: modele, questions: [{ nom: 'Objet', consigne: 'Résume l’objet du contrat en une phrase.', format: 'text' }] };
  }, '--modele', 'm1');
  assert.equal(output, 'Name: Objet | Instruction: Résume l’objet du contrat en une phrase. | Format: text\nUse template ID m1 with prepare_review.');
});

test('modeles directs the agent to create a template when the list is empty', async () => {
  assert.equal(await listTemplates(async () => []), 'No templates found.\nUse create_template to add a template.');
});

test('modeles gives one fix for an unknown ID', async () => {
  await assert.rejects(listTemplates(async ({ modele }) => {
    assert.equal(modele, undefined);
    return [{ id: 'm1', nom: 'missing' }];
  }, '--modele', 'missing'), { message: 'Template not found: missing. Call list_templates without template to list the IDs.' });
});

const templateQuestion = { nom: 'Date', consigne: 'Quelle date ?', format: 'date' };

function createTemplate(tabularFn, ...args) {
  return run(['tabular_review', 'create_template', '--dossier', TEST_HOME, ...args], { deps: { refuseIndex: volets.refuseIndex, tabularFn } });
}

test('create_template returns the saved ID, count and next step', async () => {
  const output = await createTemplate(async input => {
    if (input.action === 'modeles') return [];
    assert.equal(input.action, 'create_template');
    assert.deepEqual(input.questions, [templateQuestion]);
    return { id: 'm1', questions: input.questions };
  }, '--nom', 'Exemple', '--questions', JSON.stringify([templateQuestion]));
  assert.equal(output, 'Template saved. ID: m1 | Questions: 1. Use template ID m1 with prepare_review.');
});

test('create_template identifies invalid questions before saving', async () => {
  for (const [question, error] of [
    [{ ...templateQuestion, format: 'money' }, /Unknown format: money\. Use text, list, date, amount, yes_no, tags/],
    [{ ...templateQuestion, titre: 'Date' }, /Unknown key: titre/],
    [{ consigne: 'Quelle date ?' }, /nom is required/],
    [{ nom: 'Date' }, /consigne is required/],
  ]) {
    await assert.rejects(createTemplate(assert.fail, '--nom', 'Exemple', '--questions', JSON.stringify([question])), error);
  }
});

test('create_template names missing fields in English', async () => {
  await assert.rejects(createTemplate(assert.fail), /name is required/);
  await assert.rejects(createTemplate(assert.fail, '--nom', 'Exemple', '--questions', '[]'), /questions: add at least one question/);
});

test('create_template requires the existing ID to replace a duplicate name', async () => {
  const args = ['--nom', 'Exemple', '--questions', JSON.stringify([templateQuestion])];
  const save = async input => {
    if (input.action === 'modeles') return [{ id: 'm1', nom: 'Exemple' }];
    assert.equal(input.modele, 'm1');
    return { id: 'm1', questions: input.questions };
  };
  await assert.rejects(createTemplate(save, ...args), /Set template to m1 to replace it/);
  await assert.rejects(createTemplate(save, ...args, '--modele', 'missing'), /Template not found: missing/);
  assert.match(await createTemplate(save, ...args, '--modele', 'm1'), /Template saved. ID: m1/);
});

function listReviews(analyses, projets = [], openPanel = async () => ({ listening: false })) {
  return run(['tabular_review', 'lister', '--dossier', TEST_HOME], {
    deps: { refuseIndex: volets.refuseIndex, tabularFn: async () => ({ analyses, projets }), openPanel },
  });
}

test('list_reviews labels progress and the case index and preserves file and name', async () => {
  assert.equal(await listReviews([
    { fichier: 'exemple.json', nom: 'Pièces fictives', categorie: 'documents', statut: 'running', lignes: '0/12', date: '2026-01-01', index: true },
    { fichier: 'tri.json', nom: 'Tri', categorie: 'tri-pieces', statut: 'done', lignes: '2/2', date: '2026-01-02' },
  ]), [
    'File: exemple.json | Name: Pièces fictives | Kind: document analysis | Status: running | Rows done/total: 0/12 | Date: 2026-01-01 | Case index | Use read_index.',
    'File: tri.json | Name: Tri | Kind: document sorting | Status: done | Rows done/total: 2/2 | Date: 2026-01-02 | Use read_review with file.',
  ].join('\n'));
});

test('list_reviews shows projects only when present and explains an empty list', async () => {
  const empty = 'No reviews found.\nUse prepare_review to prepare a review.';
  assert.equal(await listReviews([]), empty);
  assert.equal(await listReviews([], [{ projet: 'p1', nom: 'Essai', mode: 'recherche' }]),
    'Project: p1 | Name: Essai | Kind: legal research | Status: draft\n' + empty);
});

test('list_reviews opens the review panel and appends its notice', async () => {
  const opened = [];
  const text = await listReviews([], [], async ({ project, tab }) => {
    opened.push({ project, tab });
    return { id: '1' };
  });
  assert.deepEqual(opened, [{ project: TEST_HOME, tab: 'plugin:piecemaker-tabular-review' }]);
  assert.equal(text, 'No reviews found.\nUse prepare_review to prepare a review.\nVisible : Analyse tabulaire.');
});

function readReview(args, tabularFn) {
  return run(['tabular_review', 'lire', '--dossier', TEST_HOME, ...args], {
    deps: { refuseIndex: volets.refuseIndex, tabularFn, openPanel: () => assert.fail('Unexpected panel') },
  });
}

test('read_review explains missing and unknown files', async () => {
  await assert.rejects(() => readReview([]), /file is required. Use the File value from list_reviews./);
  for (const file of ['missing.json', '../x.json']) {
    await assert.rejects(() => readReview(['--fichier', file], async ({ action }) => {
      if (action === 'lister') return { analyses: [] };
      throw new Error('Analyse tabulaire introuvable.');
    }), { message: `Review not found: ${file}. Call list_reviews to get the file names.` });
  }
});

test('read_review directs the case index to read_index', async () => {
  await assert.rejects(() => readReview(['--fichier', 'index.json'], async () => ({
    analyses: [{ fichier: 'index.json', index: true }],
  })), { message: 'This file is the case index. Use read_index.' });
});

test('read_review rejects offsets past the last row, including empty reviews', async () => {
  for (const [count, offset, last] of [[60, 1000, 59], [60, 60, 59], [0, 1, 0]]) {
    await assert.rejects(() => readReview(['--fichier', 'test.json', '--offset', String(offset)], async ({ action }) =>
      action === 'lister' ? {} : { lignes: Array(count).fill({ statut: 'done' }), colonnes: [] }),
    { message: `offset is past the last row. Use an offset from 0 to ${last}.` });
  }
});

test('read_review gives the next step for the review status', async () => {
  for (const statut of ['running', 'interrupted', 'cancelled', 'partial', 'done']) {
    const text = await readReview(['--fichier', 'test.json'], async ({ action }) => action === 'lister' ? {} : {
      fichier: 'test.json', nom: 'Essai', categorie: 'documents', statut, colonnes: [], lignes: [],
    });
    const step = statut === 'running' ? 'Call read_review again later.' : statut === 'done' ? 'No further step is needed.' : 'Call rerun_review with file.';
    assert.equal(text.split('\n').at(-1), step);
  }
});

test('run_review reports the file, rows, AI and next step in English', async () => {
  const deps = {
    refuseIndex: volets.refuseIndex,
    tabularFn: async (input) => {
      if (input.action === 'lister') return { projets: [] };
      assert.equal(input.projet, 'd1');
      assert.equal(input.language, 'en');
      return { fichier: 'Example.json', lignes: 2, ia: 'claude' };
    },
  };
  const args = ['tabular_review', 'lancer', '--dossier', TEST_HOME];
  await assert.rejects(run(args, { deps }), /draft ID from prepare_review/);
  assert.equal(await run([...args, '--projet', 'd1'], { deps }),
    'File: Example.json\nRows: 2\nAI: claude\nCall read_review with file Example.json to follow progress.\nVisible : Analyse tabulaire.');
});

test('rerun_review reports progress, completion and active runs', async () => {
  const result = { fichier: 'Example.json', ajoutes: 2, relancees: 1, statut: 'running' };
  const deps = { refuseIndex: volets.refuseIndex, tabularFn: async input => {
    if (input.action === 'lister') return {};
    assert.equal(input.language, 'en');
    return result;
  } };
  const args = ['tabular_review', 'relancer', '--dossier', TEST_HOME];
  await assert.rejects(run(args, { deps }), /Set file to a review file from list_reviews\./);
  args.push('--fichier', result.fichier);
  assert.equal(await run(args, { deps }), 'File: Example.json\nAdded rows: 2\nResumed rows: 1\nStatus: running\nCall read_review with file Example.json to follow progress.\nVisible : Analyse tabulaire (Example.json).');
  Object.assign(result, { ignorees: 3, relancees: 0 });
  assert.match(await run(args, { deps }), /Resumed rows: 0\nSkipped rows: 3 \(source documents missing from the case\)\nStatus: running/);
  result.ajoutes = 0;
  assert.equal(await run(args, { deps }), 'Nothing to rerun. Skipped rows: 3 (source documents missing from the case). Ask the lawyer to restore the documents, then call rerun_review again.\nVisible : Analyse tabulaire (Example.json).');
  Object.assign(result, { ignorees: 0, running: true });
  assert.match(await run(args, { deps }), /already running\.\nCall read_review/);
  Object.assign(result, { running: false, statut: 'done' });
  assert.match(await run(args, { deps }), /Nothing to rerun: every row is complete\./);
});

test('verify_deadlines requests English for one file or all files', async () => {
  const deps = { suiviFn: async (body) => body };
  const expected = { commande: 'verifier', cwd: process.cwd(), language: 'en' };
  const args = ['suivi_dossiers', 'verifier'];
  assert.deepEqual(await run(args, { deps }), expected);
  assert.deepEqual(await run([...args, '--suivi', 'appel-suivi.json'], { deps }), { ...expected, suivi: 'appel-suivi.json' });
});

test('read_board requests English and explains the board path', async () => {
  const deps = { suiviFn: async (body) => body };
  const args = ['suivi_dossiers', 'lire'];
  const chemin = 'projects/cabinet/matters';
  assert.deepEqual(await run([...args, chemin], { deps }), { commande: 'lire', chemin, cwd: process.cwd(), language: 'en' });
  assert.match(await run([...args, '--help'], { deps }), /suivi_dossiers lire PATH\s+Read .*projects\/cabinet\/matters/);
  await assert.rejects(run(args, { deps }), /^Error: Set path to a board path/);
});

test('write_board requests English and explains missing or invalid data', async () => {
  const deps = { suiviFn: async (body) => body };
  const chemin = 'projects/cabinet/notes';
  const args = ['suivi_dossiers', 'ecrire', chemin];
  assert.deepEqual(await run([...args, '--json', '{}'], { deps }), { commande: 'ecrire', chemin, donnees: {}, cwd: process.cwd(), language: 'en' });
  for (const flags of [[], ['--json', 'x'], ['--json', '"x"']]) {
    await assert.rejects(run([...args, ...flags], { deps }), { message: 'Set data to a JSON object with the document fields.' });
  }
});
