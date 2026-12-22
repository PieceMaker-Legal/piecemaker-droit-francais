import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { catalaHomes, compilerErrors, findCatalaPack, listPrograms, pisteCredentials, runCatala, selectProgram, sharedPython, toolCommand, typecheckErrors } from './catala.mjs';
import { catalaDocumentation, clauseHeading } from './catala-documentation.mjs';
import { run } from './pm.mjs';

const MODULE = '> Module Prime\n\n```catala-metadata\ndéclaration champ d\'application Prime:\n  résultat montant contenu argent\n```\n';
const TASK = { tache: 'Calcul de la prime de Jean Dupont', type: 'litigation', date_vigueur: '2024-01-15', raisonnements: [{ champ: 'Prime', objectif: 'Calculer la prime' }] };
const TESTS = '> Usage de Prime\n\n```catala\n#[test]\ndéclaration champ d\'application JeanDupont:\n  résultat calcul champ d\'application Prime.Prime\n\nchamp d\'application JeanDupont:\n  assertion calcul.montant = 0 €\n```\n';

function scratch() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-catala-'));
  const home = path.join(root, 'home');
  const dossier = path.join(root, 'dossier');
  const pack = { id: 'p', bin: Object.fromEntries(['catala', 'clerk', 'catala-lsp', 'catala-format', 'catala-dap'].map((name) => [name, path.join(root, 'bin', name)])), path: [path.join(root, 'bin')], env: { OPAMSWITCH: 'catala' }, runtimePython: path.join(root, 'runtime'), proof: true };
  fs.mkdirSync(path.join(root, 'bin'), { recursive: true });
  for (const binary of Object.values(pack.bin)) fs.writeFileSync(binary, '');
  fs.mkdirSync(path.join(home, 'catala'), { recursive: true });
  fs.writeFileSync(path.join(home, 'catala', 'pack.json'), JSON.stringify(pack));
  return { root, home, dossier, pack, cleanup: () => fs.rmSync(root, { recursive: true, force: true }) };
}

function program(dossier, name, files = { 'prime.catala_fr': MODULE, 'test_prime.catala_fr': TESTS }) {
  const directory = path.join(dossier, '.piecemaker', 'catala', name);
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, 'clerk.toml'), `[project]\nname = "${name}"\n`);
  fs.writeFileSync(path.join(directory, 'tache.json'), JSON.stringify(TASK));
  for (const [file, content] of Object.entries(files)) fs.writeFileSync(path.join(directory, file), content);
  return directory;
}

function fakeRun({ testsPass = true, proofOutput = 'No errors found during the proof mode run.\n', scopes = [{ scope_name: 'JeanDupont', success: testsPass, errors: [], time: 0.1 }] } = {}) {
  const calls = [];
  const runner = async (command, args, options) => {
    calls.push({ command: path.basename(command), args, cwd: options.cwd, env: options.env });
    const tool = path.basename(command);
    if (tool === 'catala-format') return { code: 0, stdout: fs.readFileSync(path.join(options.cwd, args.at(-1)), 'utf8'), stderr: '' };
    if (tool === 'clerk' && args[0] === 'runtest') fs.writeFileSync(path.join(options.cwd, args.find((arg) => arg.startsWith('--report=')).slice(9)), 'report');
    if (tool === 'clerk' && args[0] === 'report') {
      return { code: testsPass ? 0 : 1, stdout: JSON.stringify({ 'test-results': [{ file: path.join(options.cwd, 'test_prime.catala_fr'), tests: { scopes, 'inline-tests': [] } }], coverage: {} }), stderr: '' };
    }
    if (tool === 'catala' && args[0] === 'dependency-graph') return { code: 0, stdout: JSON.stringify({ inter_scopes: { nodes: { 1: 'Prime', 2: 'AutrePrime' } } }), stderr: '' };
    if (args.includes('lf')) return { code: 0, stdout: JSON.stringify({ article: { id: 'LEGIARTI000000000001', dateDebut: '2020-01-01', dateFin: '2999-01-01' } }), stderr: '' };
    if (args.includes('check-expiry')) return { code: 0, stdout: 'PIECEMAKER_ARTICLES=[{"id":"LEGIARTI000000000001","archive":false}]', stderr: '' };
    if (tool === 'catala' && args[0] === 'explain') return { code: 0, stdout: 'digraph G { x001 [label=<Prime>] }', stderr: '' };
    if (tool === 'catala' && args[0] === 'proof') return { code: 0, stdout: proofOutput, stderr: '' };
    return { code: 0, stdout: '', stderr: '' };
  };
  return { calls, runner };
}

test('the pack and the shared Python are found under the components roots', () => {
  const { home, root, cleanup } = scratch();
  try {
    assert.deepEqual(catalaHomes({ PIECEMAKER_HOME: home }, '/home/jean'), [home, path.join('/home/jean', '.piecemaker')]);
    assert.equal(findCatalaPack({ env: { PIECEMAKER_HOME: path.join(root, 'autre'), PIECEMAKER_COMPONENTS_HOME: home }, homeDir: root }).home, home);
    assert.equal(findCatalaPack({ env: {}, homeDir: root }).pack, null);
    const python = path.join(root, 'python3');
    fs.writeFileSync(python, '');
    fs.writeFileSync(path.join(home, 'config.json'), JSON.stringify({ pythonPath: python }));
    assert.equal(sharedPython({ env: { PIECEMAKER_HOME: home }, homeDir: root }), python);
  } finally {
    cleanup();
  }
});

test('verifier stores every test scenario and keeps failed assertions distinct from trace results', async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    const directory = program(dossier, 'prime');
    const scopes = [
      { scope_name: 'AvecDemande', success: true, errors: [] },
      { scope_name: 'SansDemande', success: true, errors: [] },
      { scope_name: 'AssertionFausse', success: false, errors: [{ message: 'Assertion fausse.' }] },
    ];
    const { runner } = fakeRun({ scopes });
    const run = async (command, args, options) => {
      if (args[0] === 'explain') {
        const scope = args[args.indexOf('-s') + 1];
        return { code: scope === 'AssertionFausse' ? 1 : 0, stdout: scope === 'AssertionFausse' ? '' : `digraph G { x001 [label=<${scope}>] }`, stderr: scope === 'AssertionFausse' ? 'Assertion fausse.' : '' };
      }
      return runner(command, args, options);
    };
    await runCatala({ commande: 'verifier', cwd: dossier, flags: { au: '2026-01-02' }, deps: { env: { PIECEMAKER_HOME: home }, homeDir: home, run, python: null, credentials: null } });
    const saved = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'scenarios.json'), 'utf8'));
    assert.deepEqual(saved.scenarios.map((scenario) => [scenario.scope, scenario.test_reussi, scenario.passed]), [['AvecDemande', true, true], ['SansDemande', true, true], ['AssertionFausse', false, false]]);
    assert.match(saved.scenarios[1].graphe, /SansDemande/);
    assert.equal(saved.scenarios[2].graphe, '');
    assert.match(saved.scenarios[2].message, /Assertion fausse/);
    assert.equal(JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'tests.json'), 'utf8')).sources_sha256, saved.sources_sha256);
  } finally { cleanup(); }
});

test('expliquer retains native provenance and succeeds through JSON when explain cannot render the program', async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    const directory = program(dossier, 'prime');
    const position = { file: 'prime.catala_fr', start: { line: 4, character: 1 }, end: { line: 4, character: 10 }, law_headings: ['Texte fictif'] };
    const { runner } = fakeRun();
    const run = async (command, args, options) => {
      if (args[0] === 'explain') return { code: 1, stdout: '', stderr: 'Explication indisponible.' };
      if (args[0] === 'interpret') {
        fs.writeFileSync(args.find((arg) => arg.startsWith('--trace=')).slice(8), JSON.stringify([{ element: { kind: 'scope_call', name: 'Prime', decl_pos: position }, pos: position, value: {}, trace: [{ element: { kind: 'scope_var', name: 'montant', decl_pos: position, output: true }, pos: position, value: 10, trace: [{ element: { kind: 'exception', var: { name: 'montant', pos: position } } }, { element: { kind: 'local_tup', names: [{ name: 'somme', decl_pos: position }] } }] }] }]));
        return { code: 0, stdout: '', stderr: '' };
      }
      if (args[0] === 'dependency-graph') return { code: 0, stdout: JSON.stringify({ intra_scopes: { Prime: { nodes: { 1: 'montant' }, edges: [] } } }), stderr: '' };
      if (args[0] === 'exceptions') return { code: 0, stdout: JSON.stringify({ scope: 'Prime', variable: 'montant', trees: [] }), stderr: '' };
      return runner(command, args, options);
    };
    await runCatala({ commande: 'expliquer', cwd: dossier, flags: { fichier: 'test_prime.catala_fr', scope: 'JeanDupont' }, deps: { env: { PIECEMAKER_HOME: home }, homeDir: home, run } });
    const report = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'explication.json'), 'utf8'));
    assert.equal(report.passed, true);
    const variable = report.provenance.trace[0].trace[0];
    assert.equal(variable.value, 10);
    assert.equal(variable.trace[0].element.var.pos.file, path.join(directory, 'prime.catala_fr'));
    assert.equal(variable.trace[1].element.names[0].decl_pos.file, path.join(directory, 'prime.catala_fr'));
    assert.equal(report.provenance.definitions[0].variable, 'montant');
    assert.equal(report.provenance.dependencies[0].intra_scopes.Prime.nodes[1], 'montant');
    assert.match(report.provenance.issues[0], /DOT indisponible/);
    assert.equal(fs.readFileSync(path.join(directory, 'resultats', 'explication.dot'), 'utf8'), '');
  } finally { cleanup(); }
});

test('verifier names the scenario, the line and the fix when explain crashes on an unset condition', async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    program(dossier, 'prime');
    const crash = '┌─[ERROR]─\n│\n│  Oh no, you found a bug in the compiler!\n│  Please report to https://github.com/CatalaLang/catala/issues.\n│\n│  Operator && applied to the wrong arguments\n│\n│ Operator (value &&):\n├─➤ prime.catala_fr:9.20-22:\n│ 9 │     si eligible et anciennete_acquise alors bonus sinon 0 €\n│ Argument n°2, value ø\n├─➤ prime.catala_fr:5.12-30:\n│ 5 │   contexte anciennete_acquise condition\n└─\n';
    const { runner } = fakeRun();
    const run = async (command, args, options) => (args[0] === 'explain' ? { code: 123, stdout: '', stderr: crash } : runner(command, args, options));
    const text = await runCatala({ commande: 'verifier', cwd: dossier, flags: { au: '2026-01-02' }, deps: { env: { PIECEMAKER_HOME: home }, homeDir: home, run, python: null, credentials: null } });
    assert.match(text, /explication : échec[^\n]*\n  test_prime\.catala_fr › JeanDupont \(prime\.catala_fr:9\) : Operator && applied to the wrong arguments — [^\n]*règle calcul\.anciennete_acquise non rempli/);
    assert.doesNotMatch(text, /Aucun scénario réussi/);
  } finally { cleanup(); }
});

test('verifier reports a missing explain graph, runs exceptions in parallel and typechecks only the program files', async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    const directory = program(dossier, 'prime');
    const position = () => ({ file: 'prime.catala_fr', start: { line: 4, character: 1 }, end: { line: 4, character: 10 }, law_headings: ['Texte fictif'] });
    const variables = Array.from({ length: 9 }, (_, index) => `montant_${index}`);
    const { runner } = fakeRun();
    let running = 0, highest = 0, typecheck;
    const run = async (command, args, options) => {
      if (args[0] === 'typecheck') typecheck = args;
      if (args[0] === 'explain') return { code: 123, stdout: '', stderr: '┌─[ERROR]─\n│\n│  Invalid exception justification ∅\n│\n├─➤ prime.catala_fr:4.1-10:\n└─\n' };
      if (args[0] === 'interpret') {
        fs.writeFileSync(args.find((arg) => arg.startsWith('--trace=')).slice(8), JSON.stringify([{ element: { kind: 'scope_call', name: 'Prime', decl_pos: position() }, pos: position(), value: {}, trace: variables.map((name) => ({ element: { kind: 'scope_var', name, decl_pos: position(), output: true }, pos: position(), value: 10 })) }]));
        return { code: 0, stdout: '', stderr: '' };
      }
      if (args[0] === 'exceptions') {
        highest = Math.max(highest, ++running);
        const variable = args.at(-1);
        await new Promise((resolve) => setTimeout(resolve, variable === 'montant_0' ? 20 : 2));
        running -= 1;
        return { code: 0, stdout: JSON.stringify({ scope: 'Prime', variable, trees: [] }), stderr: '' };
      }
      return runner(command, args, options);
    };
    const input = { cwd: dossier, deps: { env: { PIECEMAKER_HOME: home }, homeDir: home, run, python: null, credentials: null } };
    const text = await runCatala({ ...input, commande: 'verifier', flags: { au: '2026-01-02' } });
    assert.match(text, /explication : ok\n  test_prime\.catala_fr › JeanDupont \(prime\.catala_fr:4\) : Invalid exception justification ∅ — graphe catala explain indisponible/);
    assert.doesNotMatch(text, /non rempli/);
    assert.deepEqual(typecheck.filter((arg) => arg.endsWith('.catala_fr')), ['prime.catala_fr', 'test_prime.catala_fr']);
    assert.equal(highest, 4);
    const saved = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'scenarios.json'), 'utf8'));
    assert.deepEqual(saved.scenarios[0].provenance.definitions.map((entry) => entry.variable), variables);
    assert.match(fs.readFileSync(path.join(directory, 'resultats', 'explication.log'), 'utf8'), /Invalid exception justification/);
    assert.match(await runCatala({ ...input, language: 'en', commande: 'verifier', flags: { au: '2026-01-02' } }), /Invalid exception justification ∅ — catala explain drew no graph\./);
    const explained = await runCatala({ ...input, commande: 'expliquer', flags: { fichier: 'test_prime.catala_fr', scope: 'JeanDupont' } });
    assert.match(explained, /trace d'exécution calculée[\s\S]*explication\.json/);
    assert.doesNotMatch(explained, /explication\.dot/);
  } finally { cleanup(); }
});

test('verifier computes dependencies and exceptions once for all scenarios', async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    const directory = program(dossier, 'prime');
    const position = { file: 'prime.catala_fr', start: { line: 4, character: 1 }, end: { line: 4, character: 10 }, law_headings: ['Texte fictif'] };
    const scopes = [{ scope_name: 'AvecDemande', success: true, errors: [] }, { scope_name: 'SansDemande', success: true, errors: [] }];
    const { runner } = fakeRun({ scopes });
    const counts = new Map();
    const run = async (command, args, options) => {
      if (args[0] === 'interpret') {
        fs.writeFileSync(args.find((arg) => arg.startsWith('--trace=')).slice(8), JSON.stringify([{ element: { kind: 'scope_call', name: 'Prime', decl_pos: { ...position } }, pos: { ...position }, value: {}, trace: [{ element: { kind: 'scope_var', name: 'montant', decl_pos: { ...position }, output: true }, pos: { ...position }, value: 10 }] }]));
        return { code: 0, stdout: '', stderr: '' };
      }
      if (args[0] === 'dependency-graph' && args.includes('prime.catala_fr') && !args.includes('--whole-program')) {
        const key = JSON.stringify(args);
        counts.set(key, (counts.get(key) ?? 0) + 1);
        return { code: 0, stdout: JSON.stringify({ intra_scopes: { Prime: { nodes: { 1: 'montant' }, edges: [] } } }), stderr: '' };
      }
      if (args[0] === 'exceptions') {
        const key = JSON.stringify(args);
        counts.set(key, (counts.get(key) ?? 0) + 1);
        return { code: 0, stdout: JSON.stringify({ scope: 'Prime', variable: 'montant', trees: [] }), stderr: '' };
      }
      return runner(command, args, options);
    };
    await runCatala({ commande: 'verifier', cwd: dossier, flags: { au: '2026-01-02' }, deps: { env: { PIECEMAKER_HOME: home }, homeDir: home, run, python: null, credentials: null } });
    const exceptionCalls = [...counts].filter(([key]) => key.includes('"exceptions"'));
    const dependencyCalls = [...counts].filter(([key]) => key.includes('"dependency-graph"'));
    assert.equal(exceptionCalls.length, 1);
    assert.equal(exceptionCalls[0][1], 1);
    assert.ok(dependencyCalls.every(([, count]) => count <= 2));
    const saved = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'scenarios.json'), 'utf8'));
    assert.equal(saved.scenarios.length, 2);
    for (const scenario of saved.scenarios) {
      assert.equal(scenario.provenance.definitions[0].variable, 'montant');
      assert.equal(scenario.provenance.dependencies[0].intra_scopes.Prime.nodes[1], 'montant');
    }
  } finally { cleanup(); }
});

test('PISTE credentials are mapped to the catleg variables', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-catala-piste-'));
  try {
    assert.equal(pisteCredentials(root), null);
    fs.mkdirSync(path.join(root, '.config', 'mcp-legifrance'), { recursive: true });
    fs.writeFileSync(path.join(root, '.config', 'mcp-legifrance', '.env'), 'LEGIFRANCE_CLIENT_ID="id-fictif"\nLEGIFRANCE_CLIENT_SECRET=secret-fictif\n');
    assert.deepEqual(pisteCredentials(root), { CATLEG_LF_CLIENT_ID: 'id-fictif', CATLEG_LF_CLIENT_SECRET: 'secret-fictif' });
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('programs live in .piecemaker/catala and a name is required when there are several', () => {
  const { dossier, cleanup } = scratch();
  try {
    assert.equal(listPrograms(dossier).length, 0);
    program(dossier, 'prime-anciennete');
    assert.equal(selectProgram(dossier).name, 'prime-anciennete');
    program(dossier, 'prime-variante');
    assert.deepEqual(listPrograms(dossier), ['prime-anciennete', 'prime-variante']);
    assert.throws(() => selectProgram(dossier), /--programme/);
    assert.throws(() => selectProgram(dossier, 'Prime'), /mal écrit/);
    assert.throws(() => selectProgram(dossier, 'absent'), /introuvable/);
  } finally {
    cleanup();
  }
});

test('verifier runs every check inside the pack environment and writes the results', async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    const directory = program(dossier, 'prime-anciennete');
    const { calls, runner } = fakeRun({ proofOutput: 'This verification condition was generated\nNo errors found during the proof mode run.\n' });
    const text = await runCatala({ commande: 'verifier', cwd: dossier, flags: { au: '2026-01-02' }, deps: { env: { PIECEMAKER_HOME: home, PATH: '/usr/bin' }, homeDir: home, run: runner, python: '/usr/bin/python3', credentials: { CATLEG_LF_CLIENT_ID: 'id', CATLEG_LF_CLIENT_SECRET: 's' }, citations: async () => ({ passed: true, status: 'passed', results: [] }), now: () => '2026-01-02T00:00:00Z' } });
    assert.match(text, /vérifié/);
    const report = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'verification.json'), 'utf8'));
    assert.equal(report.passed, true);
    assert.match(report.sources_sha256, /^[0-9a-f]{64}$/);
    const explanation = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'explication.json'), 'utf8'));
    assert.equal(explanation.passed, true);
    assert.equal(explanation.sources_sha256, report.sources_sha256);
    assert.equal(explanation.scope, 'JeanDupont');
    assert.deepEqual(report.checks.map((entry) => entry.name), ['documentation', 'typecheck', 'format', 'tests', 'tests-python', 'preuve', 'catleg', 'citations', 'explication']);
    const proof = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'preuve.json')));
    assert.deepEqual(proof.scopes.map((entry) => entry.scope), ['Prime', 'AutrePrime']);
    assert.equal(proof.obligations, 2);
    assert.ok(fs.existsSync(path.join(directory, 'resultats', 'tests.json')));
    const clerkTest = calls.find((call) => call.command === 'clerk' && call.args[0] === 'runtest');
    assert.deepEqual(clerkTest.args, ['runtest', '--whole-program', '-I', '.', '--code-coverage', '--report=resultats/tests-0.report', 'test_prime.catala_fr']);
    assert.equal(clerkTest.cwd, directory);
    assert.equal(clerkTest.env.OPAMSWITCH, 'catala');
    assert.ok(clerkTest.env.PATH.endsWith('/usr/bin'));
  } finally {
    cleanup();
  }
});

test('a failing test fails the verification, verifier rewrites unformatted files and reports a formatter failure', async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    const directory = program(dossier, 'prime-anciennete');
    const { runner } = fakeRun({ testsPass: false });
    const deps = { env: { PIECEMAKER_HOME: home }, homeDir: home, python: null, credentials: null };
    const text = await runCatala({ commande: 'verifier', cwd: dossier, flags: { au: '2026-01-02' }, deps: { ...deps, run: runner } });
    assert.match(text, /tests : échec/);
    assert.equal(JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'verification.json'), 'utf8')).passed, false);
    const broken = async (command, args, options) => (path.basename(command) === 'catala-format' ? { code: 1, stdout: '', stderr: 'Failed idempotence check' } : runner(command, args, options));
    assert.match(await runCatala({ commande: 'verifier', cwd: dossier, flags: { au: '2026-01-02' }, deps: { ...deps, run: broken } }), /format : échec \(prime.catala_fr, test_prime.catala_fr\)/);
    assert.equal(fs.readFileSync(path.join(directory, 'prime.catala_fr'), 'utf8'), MODULE);
    const rewriting = async (command, args, options) => {
      if (path.basename(command) !== 'catala-format') return runner(command, args, options);
      assert.equal(args[0], '--in-place');
      fs.writeFileSync(path.join(options.cwd, args.at(-1)), `${fs.readFileSync(path.join(options.cwd, args.at(-1)), 'utf8')}\n`);
      return { code: 0, stdout: '', stderr: '' };
    };
    assert.match(await runCatala({ commande: 'verifier', cwd: dossier, flags: { au: '2026-01-02' }, deps: { ...deps, run: rewriting } }), /format : ok — reformatés : prime.catala_fr, test_prime.catala_fr/);
    assert.equal(fs.readFileSync(path.join(directory, 'prime.catala_fr'), 'utf8'), `${MODULE}\n`);
    assert.doesNotMatch(fs.readFileSync(path.join(directory, 'resultats', 'verification.json'), 'utf8'), /Code modifié/);
  } finally {
    cleanup();
  }
});

test('a proof with an overlap warning fails and a pack without proof refuses it', async () => {
  const { home, dossier, pack, cleanup } = scratch();
  try {
    const directory = program(dossier, 'prime-anciennete');
    const { calls, runner } = fakeRun({ proofOutput: '[WARNING] At least two exceptions overlap for this variable\n' });
    const deps = { env: { PIECEMAKER_HOME: home }, homeDir: home, run: runner, python: null, credentials: null };
    await runCatala({ commande: 'preuve', cwd: dossier, flags: { scope: 'Prime' }, deps });
    const report = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'preuve.json'), 'utf8'));
    assert.equal(report.passed, false);
    assert.equal(report.conflits, 1);
    assert.equal(report.fichier, 'prime.catala_fr');
    assert.deepEqual(calls.filter((call) => call.command === 'clerk'), []);
    const emptyProof = fakeRun();
    await runCatala({ commande: 'preuve', cwd: dossier, flags: { scope: 'Prime' }, deps: { ...deps, run: emptyProof.runner } });
    assert.equal(JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'preuve.json'), 'utf8')).passed, false);
    const checkedProof = fakeRun({ proofOutput: 'This verification condition was generated\nNo errors found during the proof mode run.\n' });
    await runCatala({ commande: 'preuve', cwd: dossier, flags: { scope: 'Prime' }, deps: { ...deps, run: checkedProof.runner } });
    const checked = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'preuve.json'), 'utf8'));
    assert.equal(checked.passed, true);
    assert.equal(checked.obligations, 1);
    const untranslated = fakeRun({ proofOutput: 'This verification condition was generated\n┌─[WARNING]─\n│  [Prime.montant] The translation to Z3 failed:\n│  [Z3 encoding] ErrorOnEmpty unsupported\n└─\n' });
    assert.match(await runCatala({ commande: 'preuve', cwd: dossier, flags: { scope: 'Prime' }, deps: { ...deps, run: untranslated.runner } }), /1 variable\(s\) non couverte\(s\) par Z3 : Prime\.montant \(ErrorOnEmpty unsupported\)\. Les autres obligations sont prouvées\./);
    const uncovered = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'preuve.json'), 'utf8'));
    assert.equal(uncovered.passed, true);
    assert.equal(uncovered.non_couvertes, 1);
    assert.match(await runCatala({ commande: 'verifier', cwd: dossier, flags: {}, deps: { ...deps, run: untranslated.runner } }), /- preuve : ok — 1 variable\(s\) non couverte\(s\) par Z3 : Prime\.montant/);
    const overlap = fakeRun({ proofOutput: 'This verification condition was generated\n┌─[WARNING]─\n│\n│  [Prime.montant] At least two exceptions overlap for this variable:\n─➤ prime.catala_fr:8.12-21:\n  │\n8 │   résultat montant contenu entier\nPrime\nThe solver generated the following counterexample to explain the faulty behavior:\n--> age : 60\n\n│\n└─\n┌─[WARNING]─\n│\n│  [Prime.taux] This variable might return an empty error:\n─➤ prime.catala_fr:7.12-16:\n--> age : 0\n│\n└─\n' });
    assert.match(await runCatala({ commande: 'preuve', cwd: dossier, flags: { scope: 'Prime' }, deps: { ...deps, run: overlap.runner } }), /échec — \[Prime\.montant\] At least two exceptions overlap for this variable \(prime\.catala_fr, ligne 8\) — contre-exemple : age = 60 ; \[Prime\.taux\] This variable might return an empty error \(prime\.catala_fr, ligne 7\) — contre-exemple : age = 0\./);
    const counted = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'preuve.json'), 'utf8'));
    assert.deepEqual([counted.conflits, counted.vides], [1, 1]);
    assert.match(await runCatala({ commande: 'verifier', cwd: dossier, flags: {}, deps: { ...deps, run: overlap.runner } }), /- preuve : échec — prime\.catala_fr › Prime : \[Prime\.montant\] At least two exceptions overlap for this variable \(prime\.catala_fr, ligne 8\) — contre-exemple : age = 60/);
    assert.match(await runCatala({ commande: 'verifier', cwd: dossier, flags: {}, deps: { ...deps, run: emptyProof.runner } }), /- preuve : échec — prime\.catala_fr › Prime : aucune obligation produite/);
    await assert.rejects(() => runCatala({ commande: 'preuve', cwd: dossier, flags: {}, deps }), /--scope/);
    await assert.rejects(() => runCatala({ commande: 'preuve', cwd: dossier, flags: { scope: 'Prime', whole_program: true }, deps }), /masquer des conflits/);
    fs.writeFileSync(path.join(home, 'catala', 'pack.json'), JSON.stringify({ ...pack, proof: false }));
    await assert.rejects(() => runCatala({ commande: 'preuve', cwd: dossier, flags: { scope: 'Prime' }, deps }), /pas disponible/);
  } finally {
    cleanup();
  }
});

function catlegScenario(files, task) {
  const context = scratch();
  const directory = program(context.dossier, 'prime-anciennete', files);
  if (task) fs.writeFileSync(path.join(directory, 'tache.json'), JSON.stringify(task));
  else fs.rmSync(path.join(directory, 'tache.json'));
  const runner = async (command, args) => args.includes('lf')
    ? { code: 0, stdout: JSON.stringify({ article: { id: 'LEGIARTI000000000001', dateDebut: '2020-01-01', dateFin: '2999-01-01' } }), stderr: '' }
    : { code: 0, stdout: 'PIECEMAKER_ARTICLES=[]\n', stderr: '' };
  const deps = { env: { PIECEMAKER_HOME: context.home }, homeDir: context.home, run: runner, python: '/py/python3', credentials: { CATLEG_LF_CLIENT_ID: 'id', CATLEG_LF_CLIENT_SECRET: 's' }, now: () => '2026-03-04T10:00:00Z' };
  const report = () => JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'catleg.json'), 'utf8'));
  return { ...context, directory, deps, report };
}

test('catleg checks only identifiers cited in an article title, not in a doc attribute', async () => {
  const { dossier, deps, report, directory, cleanup } = catlegScenario({ 'prime.catala_fr': '## Article fictif | LEGIARTI000000000001\n' });
  try {
    const text = await runCatala({ commande: 'catleg', cwd: dossier, flags: { au: '2026-03-04' }, deps });
    assert.match(text, /1 article\(s\) contrôlé/);
    assert.equal(report().passed, true);
    assert.deepEqual(report().fichiers[0].articles, ['LEGIARTI000000000001']);
    assert.doesNotMatch(JSON.stringify(report()), /non reconnus/);
    await runCatala({ commande: 'catleg', cwd: dossier, flags: { au: '2019-12-31' }, deps });
    assert.equal(report().passed, false);
    fs.writeFileSync(path.join(directory, 'prime.catala_fr'), '#[doc.source = "LEGIARTI000000000001"]\n');
    assert.match(await runCatala({ commande: 'catleg', cwd: dossier, flags: { au: '2026-03-04' }, deps }), /sans article cité/);
    assert.deepEqual(report().fichiers[0].articles, []);
  } finally { cleanup(); }
});

test('catleg passes a contract that cites no statute and still checks a cited article', async () => {
  const task = { tache: 'Contrat fictif', type: 'transactional', date_vigueur: '2026-03-04', raisonnements: [{ champ: 'Prime', objectif: 'Fixer la prime', rang: 'Article 1' }] };
  const { dossier, deps, report, directory, cleanup } = catlegScenario({ 'prime.catala_fr': '## Article 1 — Prime\n\n« La prime est de 100 €. »\n' }, task);
  try {
    assert.match(await runCatala({ commande: 'catleg', cwd: dossier, flags: {}, deps }), /clauses du contrat/);
    assert.equal(report().passed, true);
    fs.writeFileSync(path.join(directory, 'tache.json'), JSON.stringify({ ...task, type: 'litigation' }));
    await runCatala({ commande: 'catleg', cwd: dossier, flags: {}, deps });
    assert.equal(report().passed, false, 'a litigation program must cite an article');
    fs.writeFileSync(path.join(directory, 'tache.json'), JSON.stringify(task));
    fs.writeFileSync(path.join(directory, 'prime.catala_fr'), '## Article fictif | LEGIARTI000000000001\n');
    await runCatala({ commande: 'catleg', cwd: dossier, flags: { au: '2019-12-31' }, deps });
    assert.equal(report().passed, false, 'a statute cited by a contract is still checked');
  } finally { cleanup(); }
});

test('catleg reads a closed article version from the local cache and downloads a missing one once', async () => {
  const { dossier, deps, home, cleanup } = catlegScenario({ 'prime.catala_fr': '## Article fictif | LEGIARTI000000000001\n\n## Article fictif | LEGIARTI000000000002\n' });
  try {
    const reply = (id) => ({ article: { id, num: 'fictif', texte: 'Texte fictif.', dateDebut: Date.UTC(2020, 0, 1), dateFin: Date.UTC(2025, 0, 1) } });
    const articles = path.join(home, 'articles');
    fs.mkdirSync(articles, { recursive: true });
    fs.writeFileSync(path.join(articles, 'LEGIARTI000000000001.json'), JSON.stringify({ at: '2020-01-01', reponse: reply('LEGIARTI000000000001') }));
    const asked = [];
    const run = async (command, args) => {
      if (!args.includes('lf')) return { code: 0, stdout: 'PIECEMAKER_ARTICLES=[]\n', stderr: '' };
      asked.push(args.at(-1));
      return { code: 0, stdout: JSON.stringify(reply(args.at(-1))), stderr: '' };
    };
    await runCatala({ commande: 'catleg', cwd: dossier, flags: { au: '2024-06-01' }, deps: { ...deps, run } });
    await runCatala({ commande: 'catleg', cwd: dossier, flags: { au: '2024-06-01' }, deps: { ...deps, run } });
    assert.deepEqual(asked, ['LEGIARTI000000000002']);
    assert.deepEqual(JSON.parse(fs.readFileSync(path.join(articles, 'LEGIARTI000000000002.json'), 'utf8')).reponse, reply('LEGIARTI000000000002'));
  } finally { cleanup(); }
});

test('catleg names the missing module when the shared Python lacks catleg', async () => {
  const { dossier, deps, cleanup } = catlegScenario({ 'prime.catala_fr': '## Article fictif | LEGIARTI000000000001\n' });
  try {
    const run = async () => ({ code: 1, stdout: '', stderr: "ModuleNotFoundError: No module named 'catleg'\n" });
    await assert.rejects(() => runCatala({ commande: 'catleg', cwd: dossier, flags: { au: '2026-03-04' }, deps: { ...deps, run } }), /catleg absent du Python partagé/);
  } finally { cleanup(); }
});

test('catleg takes the reference date from --au, then tache.json, and accepts today', async () => {
  const task = { tache: 'Acte', type: 'litigation', raisonnements: [], date_vigueur: '2024-01-15' };
  const files = { 'prime.catala_fr': '## Article fictif | LEGIARTI000000000001\n' };
  const withTask = catlegScenario(files, task);
  const today = catlegScenario(files, { ...task, date_vigueur: 'today' });
  try {
    assert.match(await runCatala({ commande: 'catleg', cwd: withTask.dossier, flags: { au: '2023-05-06' }, deps: withTask.deps }), /date donnée par --au/);
    assert.deepEqual([withTask.report().dates_reference, withTask.report().origine_date], [['2023-05-06'], '--au']);
    assert.match(await runCatala({ commande: 'catleg', cwd: withTask.dossier, deps: withTask.deps }), /date de tache\.json/);
    assert.deepEqual([withTask.report().dates_reference, withTask.report().origine_date], [['2024-01-15'], 'tache.json']);
    assert.match(await runCatala({ commande: 'catleg', cwd: withTask.dossier, flags: { au: 'today' }, deps: withTask.deps }), /date donnée par --au \(today\)/);
    assert.deepEqual([withTask.report().dates_reference, withTask.report().origine_date], [['2026-03-04'], '--au']);
    assert.match(await runCatala({ commande: 'catleg', cwd: today.dossier, deps: today.deps }), /date de tache\.json \(today\)/);
    assert.deepEqual([today.report().dates_reference, today.report().origine_date], [['2026-03-04'], 'tache.json']);
  } finally { withTask.cleanup(); today.cleanup(); }
});

test('a missing reference date stops catleg and verifier before any check', async () => {
  const { dossier, deps, directory, cleanup } = catlegScenario({ 'prime.catala_fr': MODULE });
  const calls = [];
  const counted = { ...deps, run: async (...input) => { calls.push(input); return deps.run(...input); } };
  try {
    await assert.rejects(() => runCatala({ commande: 'catleg', cwd: dossier, deps: counted }), /Date de vigueur absente/);
    await assert.rejects(() => runCatala({ commande: 'verifier', cwd: dossier, deps: counted }), /Date de vigueur absente/);
    await assert.rejects(() => runCatala({ commande: 'verifier', cwd: dossier, flags: { au: true }, deps: counted }), /Date de vigueur absente/);
    assert.equal(calls.length, 0);
    assert.equal(fs.existsSync(path.join(directory, 'resultats', 'verification.json')), false);
  } finally { cleanup(); }
});

test('an invalid date_vigueur in tache.json is reported', async () => {
  const { dossier, deps, cleanup } = catlegScenario({ 'prime.catala_fr': MODULE }, { tache: 'Acte', type: 'litigation', raisonnements: [{ champ: 'Prime', objectif: 'Calculer' }], date_vigueur: '2024-02-30' });
  try {
    await assert.rejects(() => runCatala({ commande: 'catleg', cwd: dossier, deps }), /date_vigueur attend today ou une date valide/);
    await assert.rejects(() => runCatala({ commande: 'verifier', cwd: dossier, deps }), /date_vigueur attend today ou une date valide/);
  } finally { cleanup(); }
});

test('verifier and catleg give the same catleg verdict', async () => {
  const { dossier, deps, report, directory, cleanup } = catlegScenario({ 'prime.catala_fr': '## Article fictif | LEGIARTI000000000001\n' }, { tache: 'Acte', type: 'autre', raisonnements: [], date_vigueur: '2019-12-31' });
  try {
    await runCatala({ commande: 'catleg', cwd: dossier, deps });
    const alone = report();
    await runCatala({ commande: 'verifier', cwd: dossier, deps });
    const inside = report();
    const entry = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'verification.json'), 'utf8')).checks.find((check) => check.name === 'catleg');
    assert.deepEqual([inside.passed, inside.dates_reference, inside.origine_date, inside.fichiers], [alone.passed, alone.dates_reference, alone.origine_date, alone.fichiers]);
    assert.equal(entry.passed, alone.passed);
    assert.equal(alone.passed, false);
  } finally { cleanup(); }
});

test('catleg counts native parser results, rejects empty checks and uses the user PISTE credentials', async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    const directory = program(dossier, 'prime-anciennete', { 'prime.catala_fr': '## Article fictif | LEGIARTI000000000001\n' });
    const calls = [];
    let stdout = 'PIECEMAKER_ARTICLES=[{"id":"LEGIARTI000000000001","archive":false}]\n';
    const runner = async (command, args, options) => {
      calls.push({ command, args, env: options.env });
      if (args.includes('lf')) return { code: 0, stdout: JSON.stringify({ article: { id: 'LEGIARTI000000000001', dateDebut: '2020-01-01', dateFin: '2999-01-01' } }), stderr: '' };
      return { code: 0, stdout, stderr: '' };
    };
    const deps = { env: { PIECEMAKER_HOME: home }, homeDir: home, run: runner, python: '/py/python3', credentials: { CATLEG_LF_CLIENT_ID: 'id', CATLEG_LF_CLIENT_SECRET: 's' }, now: () => '2026-03-04T10:00:00Z' };
    const report = () => JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'catleg.json'), 'utf8'));
    assert.match(await runCatala({ commande: 'catleg', cwd: dossier, flags: { fichier: 'prime.catala_fr', au: '2026-03-04' }, deps }), /1 article\(s\) contrôlé/);
    assert.equal(calls[0].command, '/py/python3');
    assert.deepEqual(calls[0].args.slice(-2), ['check-expiry', 'prime.catala_fr']);
    assert.equal(calls[0].env.CATLEG_LF_CLIENT_ID, 'id');
    assert.equal(process.env.CATLEG_LF_CLIENT_ID, undefined);
    assert.equal(report().passed, true);
    await runCatala({ commande: 'catleg', cwd: dossier, flags: { au: '2019-12-31' }, deps });
    assert.equal(report().passed, false);
    assert.equal(report().fichiers[0].versions[0].valide, false);
    await runCatala({ commande: 'catleg', cwd: dossier, flags: { au: '2020-01-01' }, deps });
    assert.equal(report().fichiers[0].versions[0].valide, true);
    assert.match(await runCatala({ commande: 'catleg', cwd: dossier, flags: { au: '2021-06-01' }, deps }), /donnée par --au/);
    assert.deepEqual(report().dates_reference, ['2021-06-01']);
    stdout = 'PIECEMAKER_ARTICLES=[{"id":"LEGIARTI000000000001","archive":true}]\n';
    await runCatala({ commande: 'catleg', cwd: dossier, flags: { au: '2021-06-01' }, deps: { ...deps, run: async (command, args, options) => args.includes('lf') ? runner(command, args, options) : args.includes('diff') ? { code: 0, stdout: '', stderr: '' } : { code: 1, stdout, stderr: 'expired' } } });
    assert.equal(report().passed, true);
    assert.deepEqual(report().fichiers[0].articles, ['LEGIARTI000000000001']);
    fs.writeFileSync(path.join(directory, 'prime.catala_fr'), '## Article fictif\n');
    for (const output of ['', 'PIECEMAKER_ARTICLES=[]\n']) {
      stdout = output;
      await runCatala({ commande: 'catleg', cwd: dossier, flags: { au: '2026-03-04' }, deps });
      assert.equal(report().passed, false);
    }
    await assert.rejects(() => runCatala({ commande: 'catleg', cwd: dossier, flags: { au: '2026-02-30' }, deps }), /date valide/);
    await assert.rejects(() => runCatala({ commande: 'catleg', cwd: dossier, flags: { fichier: '../secret', au: '2026-03-04' }, deps }), /absent du programme/);
    await assert.rejects(() => runCatala({ commande: 'catleg', cwd: dossier, flags: { au: '2026-03-04' }, deps: { ...deps, credentials: null } }), /PISTE/);
  } finally { cleanup(); }
});

test('Windows tools run through cmd and a missing pack reports the install status', async () => {
  const pack = { bin: { clerk: 'C:\\Catala\\bin\\clerk.cmd' } };
  assert.deepEqual(toolCommand(pack, 'clerk', ['test'], 'win32', { ComSpec: 'C:\\Windows\\System32\\cmd.exe' }), { command: 'C:\\Windows\\System32\\cmd.exe', args: ['/d', '/s', '/c', 'C:\\Catala\\bin\\clerk.cmd', 'test'] });
  assert.deepEqual(toolCommand({ bin: { catala: 'C:\\Catala & outils\\catala.exe' } }, 'catala', ['explain', 'Jean & Dupont.catala_fr'], 'win32'), { command: 'C:\\Catala & outils\\catala.exe', args: ['explain', 'Jean & Dupont.catala_fr'] });
  await assert.rejects(() => runCatala({ commande: 'exec', args: ['catala', '--help'], cwd: os.tmpdir(), deps: { findPack: () => ({ pack: null, status: { state: 'installation', step: 'switch' } }) } }), /étape switch/);
});

test('pm catala routes to the Catala wrapper and rejects unknown commands', async () => {
  const seen = [];
  const notifications = [];
  const deps = { catalaFn: async (input) => { seen.push(input); return 'ok'; }, catalaUpdated: async (input) => { notifications.push(input); } };
  assert.equal(await run(['catala', 'verifier', '--programme', 'prime', '--dossier', '/tmp/dossier'], { deps }), 'ok');
  assert.equal(seen[0].programme, 'prime');
  assert.equal(seen[0].cwd, path.resolve('/tmp/dossier'));
  assert.deepEqual(notifications, [{ cwd: path.resolve('/tmp/dossier') }]);
  await run(['catala', 'exec', 'clerk', '--', '--help'], { deps, cwd: '/tmp' });
  assert.deepEqual(seen[1].args, ['clerk', '--help']);
  assert.equal(notifications.length, 1);
  await assert.rejects(() => run(['catala', 'expliquer'], { cwd: '/tmp', deps: { ...deps, catalaFn: async () => { throw new Error('Explication échouée'); } } }), /Explication échouée/);
  assert.equal(notifications.length, 2);
  await assert.rejects(() => run(['catala', 'compiler'], { deps }), (error) => error.exitCode === 2);
  const failing = { catalaFn: async () => { throw new TypeError('Plusieurs programmes'); } };
  await assert.rejects(() => run(['catala', 'verifier'], { deps: failing }), (error) => error.exitCode === 2 && /Plusieurs/.test(error.message));
});

test('expliquer saves the graph and rejects an execution failure without retaining an old graph', async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    const directory = program(dossier, 'prime-anciennete');
    let fail = false;
    const run = async (_command, args) => args[0] === 'explain' ? { code: fail ? 123 : 0, stdout: fail ? '' : 'digraph G { x001 -> x002; }\n', stderr: fail ? 'Invalid input' : '' } : { code: 0, stdout: '', stderr: '' };
    const input = { commande: 'expliquer', cwd: dossier, programme: 'prime-anciennete', flags: { fichier: 'test_prime.catala_fr', scope: 'JeanDupont' }, deps: { env: { PIECEMAKER_HOME: home }, homeDir: home, run, python: null, credentials: null } };
    assert.match(await runCatala(input), /graphe des formules/);
    assert.match(fs.readFileSync(path.join(directory, 'resultats', 'explication.dot'), 'utf8'), /digraph/);
    const report = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'explication.json'), 'utf8'));
    assert.equal(report.scope, 'JeanDupont');
    assert.equal(report.passed, true);
    fail = true;
    await assert.rejects(() => runCatala(input), /Invalid input/);
    assert.equal(fs.readFileSync(path.join(directory, 'resultats', 'explication.dot'), 'utf8'), '');
    assert.equal(JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'explication.json'), 'utf8')).passed, false);
    await assert.rejects(() => runCatala({ ...input, flags: { ...input.flags, scope: undefined } }), /--scope/);
    await assert.rejects(() => runCatala({ ...input, flags: { ...input.flags, fichier: '../autre.catala_fr' } }), /--fichier/);
  } finally {
    cleanup();
  }
});

test('expliquer refuses to label an old execution as current when sources change during execution', async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    const directory = program(dossier, 'prime-anciennete');
    const run = async () => {
      fs.appendFileSync(path.join(directory, 'test_prime.catala_fr'), '\nTexte fictif ajouté.\n');
      return { code: 0, stdout: 'digraph G { x001 [label=<Prime>] }', stderr: '' };
    };
    await assert.rejects(() => runCatala({ commande: 'expliquer', cwd: dossier, flags: { fichier: 'test_prime.catala_fr', scope: 'JeanDupont' }, deps: { env: { PIECEMAKER_HOME: home }, homeDir: home, run, python: null, credentials: null } }), /Explication échouée/);
    assert.equal(fs.readFileSync(path.join(directory, 'resultats', 'explication.dot'), 'utf8'), '');
  } finally { cleanup(); }
});

test('independent checks finish despite compilation failure and stale reports are removed', { timeout: 5000 }, async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    const directory = program(dossier, 'prime');
    fs.mkdirSync(path.join(directory, 'resultats'));
    for (const file of ['preuve.json', 'tests.json', 'explication.json']) fs.writeFileSync(path.join(directory, 'resultats', file), '{"passed":true}');
    let release;
    const networkStarted = new Promise((resolve) => { release = resolve; });
    const { runner, calls } = fakeRun();
    const run = async (command, args, options) => {
      if (args[0] === 'typecheck') { await networkStarted; return { code: 1, stdout: '', stderr: 'Erreur de type' }; }
      return runner(command, args, options);
    };
    await runCatala({ commande: 'verifier', cwd: dossier, flags: { au: '2026-01-02' }, deps: { env: { PIECEMAKER_HOME: home }, homeDir: home, run, python: null, credentials: null, citations: async () => { release(); return { passed: false, status: 'failed', message: 'Citation introuvable', results: [] }; } } });
    const report = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'verification.json')));
    assert.deepEqual(report.checks.map((entry) => [entry.name, entry.status]), [['documentation', 'passed'], ['typecheck', 'failed'], ['format', 'blocked'], ['tests', 'blocked'], ['tests-python', 'blocked'], ['preuve', 'blocked'], ['catleg', 'missing'], ['citations', 'failed'], ['explication', 'blocked']]);
    assert.equal(report.passed, false);
    assert.ok(!calls.some((call) => ['proof', 'explain', 'runtest'].includes(call.args[0])));
    for (const file of ['preuve.json', 'tests.json', 'explication.json']) assert.equal(fs.existsSync(path.join(directory, 'resultats', file)), false);
    const unavailable = await runCatala({ commande: 'verifier', cwd: dossier, flags: { au: '2026-01-02' }, deps: { findPack: () => ({ pack: null }), python: null, credentials: null, citations: async () => ({ passed: true, status: 'passed', results: [] }) } });
    assert.match(unavailable, /typecheck : non effectué/);
    assert.match(unavailable, /citations : ok/);
  } finally { cleanup(); }
});

test('a failed Python scenario does not prevent the remaining scenarios from running', async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    const directory = program(dossier, 'prime', { 'prime.catala_fr': MODULE, 'test_prime.catala_fr': TESTS, 'test_variante.catala_fr': TESTS });
    const executed = [];
    const { runner } = fakeRun();
    const run = async (command, args, options) => {
      if (args.at(-1) === '--test') { executed.push(args[2]); return { code: executed.length === 1 ? 1 : 0, stdout: '', stderr: '' }; }
      return runner(command, args, options);
    };
    await runCatala({ commande: 'verifier', cwd: dossier, flags: { au: '2026-01-02' }, deps: { env: { PIECEMAKER_HOME: home }, homeDir: home, run, python: '/python', credentials: null } });
    const report = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'verification.json')));
    assert.equal(executed.length, 2);
    assert.equal(report.checks.find((entry) => entry.name === 'tests-python').status, 'failed');
    assert.match(fs.readFileSync(path.join(directory, 'resultats', 'tests-python.log'), 'utf8'), /test_variante.catala_fr: code 0/);
  } finally { cleanup(); }
});

test('compilation errors are shown once per line, numbering removed, and capped', () => {
  const output = 'x.catala_fr:3.5-3.8: [ERROR] 1/2: Syntax error\nx.catala_fr:3.5-3.8: [ERROR] 1/2: Syntax error\nnoise\nx.catala_fr:9.1-9.2: [WARNING] Unused\n';
  assert.deepEqual(compilerErrors(output), ['x.catala_fr:3.5-3.8: [ERROR] Syntax error', 'x.catala_fr:9.1-9.2: [WARNING] Unused']);
  assert.deepEqual(compilerErrors(output, 1), ['x.catala_fr:3.5-3.8: [ERROR] Syntax error', '… 1 autre(s) ligne(s) dans le journal.']);
});

test('verifier prints the compiler error lines under the failed typecheck', async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    program(dossier, 'prime');
    const { runner, calls } = fakeRun();
    const run = async (command, args, options) => (args[0] === 'typecheck' ? { code: 1, stdout: 'prime.catala_fr:4.3-4.6: [ERROR] Syntax error\nMaybe you wanted to write: "égal à"?\n', stderr: '' } : runner(command, args, options));
    const text = await runCatala({ commande: 'verifier', cwd: dossier, flags: { au: '2026-01-02' }, deps: { env: { PIECEMAKER_HOME: home }, homeDir: home, run, python: null, credentials: null, citations: async () => ({ passed: true, status: 'passed', results: [] }) } });
    assert.match(text, /typecheck : échec[^\n]*\n  prime\.catala_fr:4\.3-4\.6: \[ERROR\] Syntax error/);
    assert.match(text, /format : bloqué/);
  } finally { cleanup(); }
});

test('verifier gives the file rename when the module name does not match the file name', async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    program(dossier, 'prime-annuelle', { 'prime-annuelle.catala_fr': MODULE.replace('Prime', 'PrimeAnnuelle'), 'test_prime.catala_fr': TESTS });
    const { runner } = fakeRun();
    const error = 'prime-annuelle.catala_fr:1.10-23: [ERROR] Module declared as PrimeAnnuelle, which does not match the file name "prime-annuelle.catala_fr". Rename the module to Prime-annuelle or the file to "PrimeAnnuelle.catala_fr".\n';
    const run = async (command, args, options) => (args[0] === 'typecheck' ? { code: 1, stdout: error, stderr: '' } : runner(command, args, options));
    const text = await runCatala({ commande: 'verifier', cwd: dossier, flags: { au: '2026-01-02' }, deps: { env: { PIECEMAKER_HOME: home }, homeDir: home, run, python: null, credentials: null, citations: async () => ({ passed: true, status: 'passed', results: [] }) } });
    assert.match(text, /Module declared as PrimeAnnuelle[^\n]*\n  — Renommez le fichier « prime-annuelle\.catala_fr » en « PrimeAnnuelle\.catala_fr » [^\n]*Le dossier du programme garde son nom\./);
  } finally { cleanup(); }
});

test('exceptions, executer and squelette call Catala with the expected arguments', async () => {
  const { home, dossier, pack, root, cleanup } = scratch();
  try {
    const stdlib = path.join(root, 'stdlib');
    fs.mkdirSync(stdlib);
    fs.writeFileSync(path.join(stdlib, 'Date_fr.catala_fr'), '');
    pack.env.CATALA_STDLIB = stdlib;
    fs.writeFileSync(path.join(home, 'catala', 'pack.json'), JSON.stringify(pack));
    const directory = program(dossier, 'prime');
    const calls = [];
    const run = async (command, args, options) => {
      calls.push({ args, cwd: options.cwd, input: options.input, libcatala: fs.existsSync(path.join(options.cwd, '_build', 'libcatala', 'Date_fr.catala_fr')), tests: fs.existsSync(path.join(options.cwd, 'test_prime.catala_fr')) });
      if (args[1] === 'write') return { code: 0, stdout: '#[testcase.test_code]\n> éditeur de tests métier\n\n```catala\nchamp d\'application Essai:  \n```\n', stderr: '' };
      return { code: 0, stdout: args[0] === 'testcase' ? '{"tests":[]}' : 'montant = 10 €', stderr: '' };
    };
    const deps = { env: { PIECEMAKER_HOME: home }, homeDir: home, run };
    await assert.rejects(() => runCatala({ commande: 'exceptions', cwd: dossier, flags: { scope: 'Prime' }, deps }), /--variable/);
    await assert.rejects(() => runCatala({ commande: 'executer', cwd: dossier, flags: {}, deps }), /--scope/);
    await assert.rejects(() => runCatala({ commande: 'executer', cwd: dossier, flags: { scope: 'JeanDupont', fichier: 'absent.catala_fr' }, deps }), /--fichier parmi/);
    assert.match(await runCatala({ commande: 'exceptions', cwd: dossier, flags: { scope: 'Prime', variable: 'montant' }, deps }), /Prime\.montant/);
    assert.deepEqual(calls.at(-1).args, ['exceptions', '--color=never', '-I', '.', 'prime.catala_fr', '-s', 'Prime', '-v', 'montant']);
    assert.match(await runCatala({ commande: 'executer', cwd: dossier, flags: { scope: 'JeanDupont', fichier: 'test_prime.catala_fr' }, deps }), /montant = 10 €/);
    assert.deepEqual(calls.at(-1).args, ['interpret', '--color=never', '--message-format=gnu', `--stdlib=${stdlib}`, '--whole-program', '--trace', '-I', '.', 'test_prime.catala_fr', '-s', 'JeanDupont']);
    assert.ok(fs.existsSync(path.join(directory, 'resultats', 'execution.log')));
    const skeleton = await runCatala({ commande: 'squelette', cwd: dossier, flags: { scope: 'Prime' }, deps });
    const [generate, write] = calls.slice(-2);
    assert.equal(generate.args.slice(0, 2).join(' '), 'testcase generate');
    assert.ok(generate.libcatala && !generate.tests);
    assert.equal(write.input, '{"tests":[]}');
    assert.doesNotMatch(skeleton, /testcase\.|éditeur/);
    assert.match(skeleton, /champ d'application Essai:\n```/);
    assert.equal(fs.existsSync(generate.cwd), false);
  } finally { cleanup(); }
});

const FACTS = [
  '> Module Prime',
  '',
  '```catala-metadata',
  "déclaration champ d'application Prime:",
  '  ## Montant demandé',
  '  entrée demande contenu argent',
  '  résultat montant contenu argent',
  '```',
  '',
  '## Article 1 | LEGIARTI000000000001',
  '',
  '« Passage exact. »',
  '',
  '```catala',
  "champ d'application Prime:",
  '  définition montant égal à demande',
  '```',
  '',
].join('\n');
const FACT_TESTS = "> Usage de Prime\n\n```catala\n#[test]\ndéclaration champ d'application JeanDupont:\n  résultat calcul champ d'application Prime.Prime\n\nchamp d'application JeanDupont:\n  ## [Demande de Jean Dupont](../../../pieces/demande.md) « La prime demandée est nulle. »\n  définition calcul.demande égal à 0 €\n  assertion calcul.montant = 0 €\n```\n";

test('verifier requires a title, a legal anchor and a complete task', async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    const directory = program(dossier, 'prime', { 'test_prime.catala_fr': FACT_TESTS });
    const { runner } = fakeRun();
    const documentation = async () => {
      const output = await runCatala({ commande: 'verifier', cwd: dossier, flags: { au: '2026-01-02' }, deps: { env: { PIECEMAKER_HOME: home }, homeDir: home, run: runner, python: null, credentials: null } });
      return { output, errors: JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'verification.json'), 'utf8')).checks.find((entry) => entry.name === 'documentation').errors };
    };
    const cases = [
      [FACTS, null],
      [FACTS.replace('  ## Montant demandé\n', ''), 'prime.catala_fr:5: titre manquant pour cette entrée. Écrivez ## texte court au-dessus.'],
      [FACTS.replace('## Montant demandé', '## Montant ?'), 'prime.catala_fr:5: titre « Montant ? » : écrivez 2 à 7 mots, sans identifiant de variable ni « ? ».'],
      [FACTS.replace('## Montant demandé', '## montant_demande de Jean'), 'prime.catala_fr:5: titre « montant_demande de Jean » : écrivez 2 à 7 mots, sans identifiant de variable ni « ? ».'],
      [FACTS.replace('  ## Montant demandé\n', '  ## Montant demandé\n  #[doc="source: Pièce 1"]\n'), 'prime.catala_fr:6: #[doc] contient « source: » : le titre va dans ## texte court, la source juridique dans le titre de section.'],
      [FACTS.replace('## Article 1 | LEGIARTI000000000001', '## Article 1'), "prime.catala_fr:16: règle sans source juridique : placez-la sous un titre ## Article N | LEGIARTI… (JORFARTI) ou ## Décision | JURITEXT… (CETATEXT, CONSTEXT), suivi de l'extrait exact entre « »."],
      [FACTS.replace('« Passage exact. »\n\n', ''), ["prime.catala_fr:10: LEGIARTI000000000001 cité sans section propre : écrivez ## Article N | LEGIARTI000000000001 suivi de l'extrait entre « ».", "prime.catala_fr:14: règle sans source juridique : placez-la sous un titre ## Article N | LEGIARTI… (JORFARTI) ou ## Décision | JURITEXT… (CETATEXT, CONSTEXT), suivi de l'extrait exact entre « »."]],
      [FACTS.replace('## Article 1 | LEGIARTI000000000001', '## Décision fictive | JURITEXT000000000001'), null],
      [FACTS.replace('## Article 1 | LEGIARTI000000000001', '## Article 1 | LEGIARTI000000000001\n\n« Passage exact. »\n\n### Montant'), "prime.catala_fr:20: règle sans source juridique : placez-la sous un titre ## Article N | LEGIARTI… (JORFARTI) ou ## Décision | JURITEXT… (CETATEXT, CONSTEXT), suivi de l'extrait exact entre « »."],
    ];
    for (const [content, message] of cases) {
      fs.writeFileSync(path.join(directory, 'prime.catala_fr'), content);
      const { output, errors } = await documentation();
      const expected = message ? [message].flat() : [];
      assert.deepEqual(errors, expected);
      for (const item of expected) assert.ok(output.includes(item));
    }
    fs.writeFileSync(path.join(directory, 'prime.catala_fr'), FACTS);
    const verify = async (task) => {
      if (task) fs.writeFileSync(path.join(directory, 'tache.json'), JSON.stringify(task));
      else fs.rmSync(path.join(directory, 'tache.json'));
      return (await documentation()).errors.filter((error) => error.startsWith('tache.json:1: '));
    };
    assert.deepEqual(await verify({ tache: 'Conclusions en défense Dupont / Société Exemple', type: 'litigation', date_vigueur: 'today', raisonnements: [{ champ: 'Prime', objectif: 'Obtenir la prime', rang: 'principal' }] }), []);
    assert.deepEqual(await verify({ tache: 'Contrat de Société Exemple SAS', type: 'transactional', date_vigueur: '2024-01-15', raisonnements: [{ champ: 'Prime', objectif: 'Fixer la prime' }] }), []);
    const faults = await verify({ type: 'contentieux', raisonnements: [{ champ: 'Absent' }] });
    assert.equal(faults.length, 5);
    assert.match(faults.join('\n'), /sans nom[\s\S]*type de tâche inconnu : écrivez litigation, transactional\.[\s\S]*date_vigueur absente : écrivez today ou AAAA-MM-JJ\.[\s\S]*« Absent » : aucun champ[\s\S]*sans objectif/);
    assert.deepEqual(await verify(null), ['tache.json:1: tâche absente : créez tache.json avec tache, type, date_vigueur et raisonnements.']);
  } finally { cleanup(); }
});

test('verifier fails a test without assertion, a typecheck warning, and a misspelled block', async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    const module = MODULE + '\n## Article 1 | LEGIARTI000000000001\n\n« Passage exact. »\n\n```catala\nchamp d\'application Prime:\n  #[doc="Fixe le montant."]\n  définition montant égal à 10 €\n```\n';
    const directory = program(dossier, 'prime', { 'prime.catala_fr': module, 'test_prime.catala_fr': TESTS + '\n```catala\n#[test]\ndéclaration champ d\'application SansAssertion:\n  résultat calcul champ d\'application Prime.Prime\n```\n' });
    const { runner } = fakeRun();
    const run = async (command, args, options) => {
      if (args[0] === 'typecheck') return { code: 0, stdout: 'prime.catala_fr:4.10-16: [WARNING] Unused variable: statut does not contribute to computing any of scope Prime outputs.\n', stderr: '' };
      return runner(command, args, options);
    };
    const deps = { env: { PIECEMAKER_HOME: home }, homeDir: home, run, python: null, credentials: null };
    const text = await runCatala({ commande: 'verifier', cwd: dossier, flags: { au: '2026-01-02' }, deps });
    assert.match(text, /typecheck : échec\n  prime.catala_fr:4.10-16: \[WARNING\] Unused variable: statut/);
    const checks = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'verification.json'), 'utf8')).checks;
    const by = (name) => checks.find((entry) => entry.name === name);
    assert.equal(by('typecheck').passed, false);
    const passing = async (command, args, options) => args[0] === 'typecheck' ? { code: 0, stdout: '', stderr: '' } : run(command, args, options);
    await runCatala({ commande: 'verifier', cwd: dossier, flags: { au: '2026-01-02' }, deps: { ...deps, run: passing } });
    const after = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'verification.json'), 'utf8')).checks;
    const tests = after.find((entry) => entry.name === 'tests');
    assert.equal(tests.passed, false);
    assert.deepEqual(tests.errors, ['test_prime.catala_fr:13 › SansAssertion : test sans assertion, il réussit toujours. Ajoutez une assertion sur le résultat attendu.']);
    for (const opening of ['``` catala', '```Catala', '```catala-fr']) {
      fs.writeFileSync(path.join(directory, 'prime.catala_fr'), module.replace('\n```catala\n', `\n${opening}\n`));
      await runCatala({ commande: 'verifier', cwd: dossier, flags: { au: '2026-01-02' }, deps: { ...deps, run: passing } });
      const documentation = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'verification.json'), 'utf8')).checks.find((entry) => entry.name === 'documentation');
      assert.deepEqual(documentation.errors, ['prime.catala_fr:12: bloc ignoré par Catala : ouvrez-le exactement par ```catala ou ```catala-metadata, sans espace ni majuscule.'], opening);
    }
  } finally { cleanup(); }
});

test('a fact fixed in the dossier scenario cites one or several pieces; a hypothesis scenario stays free', () => {
  const scenario = (name, body) => `#[test]\ndéclaration champ d'application ${name}:\n  résultat cas champ d'application Prime.Prime\nchamp d'application ${name}:\n${body}`;
  const content = ['```catala', scenario('Dossier', [
    '  ## [Contrat](../../../pieces/contrat.md) « Le prix est de 1 000 €. »',
    '  ## [Facture](../../../pieces/facture.md) « Montant : 1 000 €. »',
    '  définition cas.prix égal à 1 000 €',
    '  règle cas.paiement_reçu rempli',
    '  règle cas.mise_en_demeure non rempli',
    '  définition cas.lecture égal à Inconnu',
    '  assertion cas.dû = 1 000 €',
  ].join('\n')), scenario('Hypothèse', '  règle cas.paiement_reçu rempli\n  assertion cas.dû = 0 €'), '```', ''].join('\n');
  const { entries, errors } = catalaDocumentation(content, { test: true });
  assert.deepEqual(errors.map((error) => [error.line, error.message.split(' :')[0]]), [[9, 'fait sans pièce']]);
  assert.deepEqual(entries.find((entry) => entry.startLine === 6), { startLine: 6, endLine: 8, doc: '[Contrat](../../../pieces/contrat.md)\n« Le prix est de 1 000 €. »\n[Facture](../../../pieces/facture.md)\n« Montant : 1 000 €. »', hasDoc: true, title: '' });
  assert.deepEqual(catalaDocumentation(content, { test: true, contract: true }).errors, []);
});

test('a piece citation is refused outside the catala block or without a fact just below', () => {
  const piece = '## [Contrat](../../../pieces/contrat.md) « Le prix est de 1 000 €. »';
  const scenario = (...body) => ['```catala', '#[test]', "déclaration champ d'application Dossier:", "  résultat cas champ d'application Prime.Prime", "champ d'application Dossier:", ...body, '```'];
  const located = (lines, options = {}) => catalaDocumentation(lines.join('\n'), { test: true, ...options }).errors.map((error) => [error.line, error.message.split(' :')[0].split(',')[0]]);
  const fact = '  définition cas.prix égal à 1 000 €';
  assert.deepEqual(located(scenario(`  ${piece}`, fact)), []);
  assert.deepEqual(located(scenario(`  ${piece}`, '  ## Prix convenu', fact)), []);
  for (const line of [piece, piece.slice(3), `- ${piece.slice(3)}`]) assert.deepEqual(located(['# Scénarios', '', line, '', ...scenario(fact)]), [[3, 'pièce hors du bloc catala']]);
  assert.match(catalaDocumentation(piece, { test: true }).errors[0].message, /juste au-dessus du fait qu’elle établit, sous la forme ## \[Contrat\]\(\.\.\/\.\.\/\.\.\/pieces\/contrat\.md\) « Le prix est de 1 000 €\. »$/);
  assert.deepEqual(located(scenario(fact, `  ${piece}`, '  assertion cas.dû = 1 000 €')), [[7, 'pièce sans fait juste dessous']]);
  assert.deepEqual(located(scenario(fact, `  ${piece}`)), [[7, 'pièce sans fait juste dessous']]);
  assert.deepEqual(located(['[Article 2](https://exemple.fr/article) « Texte fictif. »', ...scenario(fact)]), []);
  assert.deepEqual(located([piece, ...scenario(fact, `  ${piece}`)], { contract: true }), []);
});

test('a three-valued fact cites its piece once settled and stays free while unknown', () => {
  const messages = (value) => catalaDocumentation(["```catala", '#[test]', "déclaration champ d'application Dossier:", "champ d'application Dossier:", '  ## [Contrat](../../../pieces/contrat.md) « Le prix est de 1 000 €. »', '  définition cas.prix égal à 1 000 €', `  définition cas.panne égal à ${value}`, '```'].join('\n'), { test: true }).errors.map((error) => error.message);
  assert.deepEqual(messages('Notification.Appréciation.Inconnu'), []);
  for (const value of ['Notification.Appréciation.Confirmé', 'Réfuté']) assert.match(messages(value).join('\n'), /^fait sans pièce[^\n]*égal à Inconnu/);
});

test('the indemnity fixture passes documentation and each rule rejects its fault', async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    const fixture = path.join(import.meta.dirname, '../../../../../../docs/tests/raisonnement-indemnite-instruction-maj/.piecemaker/catala/indemnite-depart');
    const source = fs.readFileSync(path.join(fixture, 'indemnite.catala_fr'), 'utf8');
    const task = JSON.parse(fs.readFileSync(path.join(fixture, 'tache.json'), 'utf8'));
    const directory = program(dossier, 'indemnite-depart', { 'indemnite.catala_fr': source });
    const { runner } = fakeRun();
    const errors = async (content, tache = task) => {
      fs.writeFileSync(path.join(directory, 'indemnite.catala_fr'), content);
      fs.writeFileSync(path.join(directory, 'tache.json'), JSON.stringify(tache));
      await runCatala({ commande: 'verifier', cwd: dossier, flags: {}, deps: { env: { PIECEMAKER_HOME: home }, homeDir: home, run: runner, python: null, credentials: null } });
      return JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'verification.json'), 'utf8')).checks.find((entry) => entry.name === 'documentation').errors.join('\n');
    };
    assert.equal(await errors(source), '');
    assert.match(await errors(source.replace('## Article 2224 | LEGIARTI000019017112', '## Article 2224')), /règle sans source juridique/);
    assert.match(await errors(source.replace('## Société cotée', '## société_cotée')), /titre « société_cotée » : écrivez 2 à 7 mots/);
    assert.match(await errors(source, { ...task, type: 'contentieux' }), /type de tâche inconnu : écrivez litigation, transactional\./);
  } finally { cleanup(); }
});

const RULE = "```catala\nchamp d'application Prime:\n  définition montant égal à 1 €\n```\n";
const ANCHORED = (id = 'LEGIARTI000000000001') => `## Article 1 | ${id}\n\n« Passage exact. »\n\n`;
const documentationErrors = (content) => catalaDocumentation(content).errors.map((error) => error.message);

test('documentation rejects a rule under an unanchored subtitle of an anchored parent', () => {
  assert.deepEqual(documentationErrors(`${ANCHORED()}${RULE}`), []);
  assert.match(documentationErrors(`${ANCHORED()}### Détail\n\n${RULE}`).join('\n'), /règle sans source juridique/);
  assert.deepEqual(documentationErrors(`${ANCHORED()}### Détail | LEGIARTI000000000002\n\n« Autre passage. »\n\n${RULE}`), []);
});

test('documentation rejects a rule in a catala-metadata block without anchor', () => {
  const metadata = "```catala-metadata\ndéclaration champ d'application Prime:\n  définition montant égal à 1 €\n```\n";
  assert.match(documentationErrors(`## Définitions\n\n${metadata}`).join('\n'), /règle sans source juridique/);
  assert.deepEqual(documentationErrors(`${ANCHORED()}${metadata}`), []);
});

test('documentation rejects a whole-text identifier in a title', () => {
  for (const id of ['LEGITEXT000000000001', 'JORFTEXT000000000001']) {
    assert.match(documentationErrors(`## Code fictif | ${id}\n\n« Passage exact. »\n`).join('\n'), /pas le texte entier/);
  }
});

test('documentation rejects a malformed identifier', () => {
  assert.deepEqual(documentationErrors(ANCHORED()), []);
  for (const id of ['LEGIARTI 000000000001', 'LEGIARTI00000000001', 'LEGIARTI']) {
    assert.match(documentationErrors(`## Article 1 | ${id}\n\n« Passage exact. »\n`).join('\n'), /mal formé/);
  }
});

test('documentation rejects an inclusion outside the program and keeps a local one', () => {
  assert.match(documentationErrors('> Inclusion: ../x.catala_fr\n').join('\n'), /hors du dossier du programme/);
  assert.match(documentationErrors('> Inclusion: /etc/x.catala_fr\n').join('\n'), /hors du dossier du programme/);
  assert.match(documentationErrors('> Inclusion: ../../x.catala_fr\n').join('\n'), /hors du dossier du programme/);
  assert.deepEqual(documentationErrors('> Inclusion: x.catala_fr\n'), []);
  assert.deepEqual(documentationErrors('> Inclusion: sous/x.catala_fr\n'), []);
});

test('documentation explains how to cite a document only for invalid titles that look like paths', () => {
  const errors = (title, language) => catalaDocumentation(['```catala', `## ${title}`, '```'].join('\n'), { language }).errors;
  for (const title of ['okf:/_premises/prime.md', 'pieces/prime', 'prime.md']) {
    assert.deepEqual(errors(title, 'en'), [{ line: 2, message: `Heading "${title}" is read as a title. To cite a document, write ## [Document](path) « exact quote ». For a title, use 2 to 7 words.` }]);
    assert.deepEqual(errors(title), [{ line: 2, message: `La ligne « ${title} » est interprétée comme un titre. Pour citer une pièce, écrivez ## [Document](chemin) « extrait exact ». Pour un titre, utilisez 2 à 7 mots.` }]);
  }
  assert.match(errors('[Document](pieces/prime.md) « Prime fictive »', 'en')[0].message, /^No fact directly below this document/);
  assert.deepEqual(errors('Montant brut/net', 'en'), []);
  assert.match(errors('Prime', 'en')[0].message, /^Invalid title "Prime"/);
});

test('documentation requires the article number and text in a label', () => {
  const labelled = (label) => `${ANCHORED()}\`\`\`catala\nchamp d'application Prime:\n  étiquette ${label}\n  définition montant égal à 1 €\n\`\`\`\n`;
  assert.match(documentationErrors(labelled('article_2')).join('\n'), /étiquette « article_2 »/);
  assert.deepEqual(documentationErrors(labelled('article_2_code_civil')), []);
  assert.deepEqual(documentationErrors(labelled('conditions_principales')), []);
});

test('documentation rejects an identifier cited without its own anchored title', () => {
  assert.match(documentationErrors(`${ANCHORED()}Voir aussi LEGIARTI000000000002.\n`).join('\n'), /LEGIARTI000000000002 cité sans section propre/);
  assert.deepEqual(documentationErrors(`${ANCHORED()}Voir aussi LEGIARTI000000000001.\n`), []);
  assert.deepEqual(documentationErrors(`${ANCHORED()}## Article 2 | LEGIARTI000000000002\n\n« Autre passage. »\n\nVoir LEGIARTI000000000002.\n`), []);
});

test('documentation accepts JORFARTI as an anchor', () => {
  assert.deepEqual(documentationErrors(`${ANCHORED('JORFARTI000000000001')}${RULE}`), []);
});

function catlegWith({ file, article, diff }) {
  const scenario = catlegScenario({ 'prime.catala_fr': file }, { tache: 'Acte', type: 'autre', raisonnements: [], date_vigueur: '2026-03-04' });
  scenario.deps.run = async (command, args) => {
    if (args.includes('lf')) return { code: 0, stdout: JSON.stringify({ article: { id: 'LEGIARTI000000000001', dateDebut: '2020-01-01', dateFin: '2999-01-01', ...article } }), stderr: '' };
    if (args.includes('diff')) return { code: 0, stdout: diff ?? 'Found 0 articles\n', stderr: '' };
    return { code: 0, stdout: 'PIECEMAKER_ARTICLES=[{"id":"LEGIARTI000000000001","archive":false}]\n', stderr: '' };
  };
  return scenario;
}

test('catleg fails when the title number differs from the official number', async () => {
  const wrong = catlegWith({ file: '## Article 2 | LEGIARTI000000000001\n', article: { num: '1' } });
  const right = catlegWith({ file: '## Article 1 | LEGIARTI000000000001\n', article: { num: '1' } });
  try {
    await runCatala({ commande: 'catleg', cwd: wrong.dossier, flags: { au: '2026-03-04' }, deps: wrong.deps });
    assert.equal(wrong.report().passed, false);
    assert.match(wrong.report().fichiers[0].messages.join('\n'), /titre « Article 2 » ne correspond pas à l'article 1/);
    await runCatala({ commande: 'catleg', cwd: right.dossier, flags: { au: '2026-03-04' }, deps: right.deps });
    assert.equal(right.report().passed, true);
  } finally { wrong.cleanup(); right.cleanup(); }
});

test('catleg accepts an archived section whose bounds equal the official period', async () => {
  const article = { num: '1', dateDebut: '2020-01-01', dateFin: '2021-01-01' };
  const bounded = catlegWith({ file: '## Article 1 [archive] | LEGIARTI000000000001\n\n« Version |2020-01-01| à |2021-01-01| du texte. »\n', article });
  const unbounded = catlegWith({ file: '## Article 1 [archive] | LEGIARTI000000000001\n\n« Version sans bornes. »\n', article });
  const different = catlegWith({ file: '## Article 1 [archive] | LEGIARTI000000000001\n\n« Version |2020-01-01| à |2020-06-01| du texte. »\n', article });
  try {
    for (const scenario of [bounded, unbounded, different]) await runCatala({ commande: 'catleg', cwd: scenario.dossier, flags: { au: '2022-01-01' }, deps: scenario.deps });
    assert.equal(bounded.report().passed, true);
    assert.equal(bounded.report().fichiers[0].versions[0].valide, true);
    assert.equal(unbounded.report().passed, false);
    assert.equal(different.report().passed, false);
  } finally { bounded.cleanup(); unbounded.cleanup(); different.cleanup(); }
});

test('catleg fails on a whole-text difference even when diff exits with code 0', async () => {
  const diff = 'LEGIARTI000000000001\nprime.catala_fr:2\n- texte officiel\n+ texte recopié\nFound 1 articles\n';
  const different = catlegWith({ file: '## Article 1 | LEGIARTI000000000001\n\n« Texte recopié. »\n', article: { num: '1' }, diff });
  try {
    await runCatala({ commande: 'catleg', cwd: different.dossier, flags: { au: '2026-03-04' }, deps: different.deps });
    assert.equal(different.report().passed, false);
    assert.match(different.report().fichiers[0].messages.join('\n'), /prime\.catala_fr:3: LEGIARTI000000000001 : le texte recopié diffère du texte officiel/);
    assert.equal(different.report().fichiers[0].versions[0].valide, true);
  } finally { different.cleanup(); }
});

test('catleg ignores a whole-text difference limited to spaces and reports a word difference plainly', async () => {
  const colored = (written, official) => `LEGIARTI000000000001\nprime.catala_fr:2\n\u001b[36m@@ -1 +1 @@\u001b[m\nVoir l'article \u001b[31m${written}\u001b[m\u001b[32m${official}\u001b[m\nFound 1 articles\n`;
  const spaces = catlegWith({ file: '## Article 1 | LEGIARTI000000000001\n\n« Texte. »\n', article: { num: '1' }, diff: colored('L. 22-10-9.', 'L. 22-10-9 .') });
  const words = catlegWith({ file: '## Article 1 | LEGIARTI000000000001\n\n« Texte. »\n', article: { num: '1' }, diff: colored('payé', 'versé') });
  try {
    for (const scenario of [spaces, words]) await runCatala({ commande: 'catleg', cwd: scenario.dossier, flags: { au: '2026-03-04' }, deps: scenario.deps });
    assert.equal(spaces.report().passed, true);
    assert.equal(words.report().passed, false);
    assert.match(words.report().fichiers[0].messages.join('\n'), /écrit « payé », officiel « versé »/);
  } finally { spaces.cleanup(); words.cleanup(); }
});

test('verifier rewrites a corrected citation once in the program file', async () => {
  const { home, dossier, cleanup } = scratch();
  try {
    const directory = program(dossier, 'prime');
    const file = path.join(directory, 'prime.catala_fr');
    fs.writeFileSync(file, FACTS.replace('« Passage exact. »', '« Passage exact. » puis « Passage exact. »'));
    const { runner } = fakeRun();
    const outside = path.join(dossier, 'autre.catala_fr');
    fs.writeFileSync(outside, '« Passage exact. »');
    const citations = async () => ({ passed: true, status: 'passed', message: 'ok', results: [
      { origin: file, correction: { avant: 'Passage exact. »', apres: 'Passage exact. Complété. »' } },
      { origin: outside, correction: { avant: 'Passage exact.', apres: 'Modifié.' } },
    ] });
    await runCatala({ commande: 'verifier', cwd: dossier, flags: { au: '2026-01-02' }, deps: { env: { PIECEMAKER_HOME: home }, homeDir: home, run: runner, python: null, credentials: null, citations } });
    assert.equal(fs.readFileSync(file, 'utf8').match(/Complété/g).length, 1);
    assert.equal(fs.readFileSync(file, 'utf8').match(/Passage exact\./g).length, 2);
    assert.equal(fs.readFileSync(outside, 'utf8'), '« Passage exact. »');
  } finally { cleanup(); }
});

test('section appends a verified source section that keeps the documentation valid', async () => {
  const { dossier, home, cleanup } = scratch();
  try {
    const directory = program(dossier, 'prime', { 'prime.catala_fr': MODULE });
    fs.mkdirSync(path.join(home, 'articles'), { recursive: true });
    fs.mkdirSync(path.join(home, 'decisions'), { recursive: true });
    const long = 'Le débiteur fictif doit payer la prime convenue dans un délai raisonnable fixé par le contrat conclu entre Jean Dupont et la Société Exemple SAS.';
    fs.writeFileSync(path.join(home, 'articles', 'LEGIARTI000000000001.json'), JSON.stringify({ at: '2020-01-01', reponse: { article: { id: 'LEGIARTI000000000001', num: '1', texte: long, texteHtml: `<p>${long}</p><p></p><p>Second alin&#233;a&nbsp;fictif.</p>`, nota: 'Note fictive.', dateDebut: Date.UTC(2020, 0, 1), dateFin: Date.UTC(2021, 0, 1) } } }));
    fs.writeFileSync(path.join(home, 'decisions', 'JURITEXT000000000001.json'), JSON.stringify({ titre: 'Cour de cassation, 1er janvier 2024, n° 00-00.000', texte: 'Attendu que la prime est due &amp; exigible.' }));
    const deps = { env: { PIECEMAKER_HOME: home }, homeDir: home, python: null, credentials: null };
    const section = (flags) => runCatala({ commande: 'section', cwd: dossier, flags: { fichier: 'prime.catala_fr', ...flags }, deps });
    const file = path.join(directory, 'prime.catala_fr');
    const lines = MODULE.split('\n').length + 1;
    assert.equal(await section({ source: 'LEGIARTI000000000001', extrait: 'doit  payer la prime convenue' }), `Section ajoutée : .piecemaker/catala/prime/prime.catala_fr:${lines} (Article 1 | LEGIARTI000000000001). Écrivez ensuite son bloc \`\`\`catala sous le texte.`);
    assert.match(await section({ source: 'JURITEXT000000000001', extrait: 'la prime est due & exigible', titre: 'Cass. fictive' }), /prime\.catala_fr:\d+ \(Cass\. fictive \| JURITEXT000000000001\)/);
    const content = fs.readFileSync(file, 'utf8');
    assert.ok(content.includes('## Article 1 | LEGIARTI000000000001\n\n« doit payer la prime convenue »\n\nLe débiteur fictif doit payer la prime convenue dans un délai raisonnable fixé\npar le contrat conclu entre Jean Dupont et la Société Exemple SAS.\n\nSecond alinéa fictif.\n\nNOTA :\n\nNote fictive.\n\n## Cass. fictive | JURITEXT000000000001\n'));
    assert.ok(content.split('\n').every((line) => line.length <= 80));
    assert.deepEqual(catalaDocumentation(content).errors, []);
    await assert.rejects(() => section({ source: 'LEGIARTI000000000001', extrait: 'la prime est inventée' }), /Extrait absent du texte de LEGIARTI000000000001/);
    await assert.rejects(() => section({ source: 'LEGIARTI000000000002', extrait: 'prime' }), /absent du cache local : lisez l'article avec consulter_article/);
    await assert.rejects(() => section({ source: 'JURITEXT000000000002', extrait: 'prime' }), /lisez la décision avec consulter_decision/);
    await assert.rejects(() => section({ source: 'ARTICLE1', extrait: 'prime' }), TypeError);
    await assert.rejects(() => section({ source: 'LEGIARTI000000000001', extrait: 'prime', fichier: '../autre.catala_fr' }), /dans \.piecemaker\/catala\/prime\//);
    await assert.rejects(() => section({ source: 'LEGIARTI000000000001', extrait: 'prime', fichier: 'resultats/a.catala_fr' }), TypeError);
    await assert.rejects(() => section({ source: 'LEGIARTI000000000001', extrait: 'prime', titre: 'A | B' }), /sans « \| »/);
    assert.equal(fs.readFileSync(file, 'utf8'), content);
    await section({ source: 'LEGIARTI000000000001', extrait: 'prime', fichier: 'nouveau.catala_fr' });
    assert.match(fs.readFileSync(path.join(directory, 'nouveau.catala_fr'), 'utf8'), /^## Article 1 \| LEGIARTI000000000001\n\n« prime »\n/);
  } finally { cleanup(); }
});

test('typecheckErrors compiles a copy with the written content and keeps only real compiler errors', async () => {
  const { dossier, home, cleanup } = scratch();
  try {
    const directory = program(dossier, 'prime');
    fs.mkdirSync(path.join(directory, 'resultats'));
    const file = path.join(directory, 'prime.catala_fr');
    const seen = [];
    const run = async (command, args, options) => {
      seen.push({ tool: path.basename(command), args, copied: fs.readdirSync(options.cwd).sort(), content: fs.readFileSync(path.join(options.cwd, 'prime.catala_fr'), 'utf8'), timeout: options.timeout });
      if (seen.at(-1).content === 'crash') return { code: 2, stdout: '', stderr: 'Fatal error' };
      return { code: 123, stdout: '', stderr: 'prime.catala_fr:3.5-9: [ERROR] 1/2: Unknown identifier "x"\ntest_prime.catala_fr:1.1-15: [ERROR] Required module not found: Absent\n' };
    };
    const options = { env: { PIECEMAKER_COMPONENTS_HOME: home }, homeDir: home, run, timeout: 5 };
    assert.deepEqual(await typecheckErrors(directory, file, 'nouveau', { env: {}, homeDir: dossier, run }), []);
    assert.deepEqual(seen, []);
    assert.deepEqual(await typecheckErrors(directory, file, 'nouveau', options), [{ file: 'prime.catala_fr', line: 3, message: 'Unknown identifier "x"' }]);
    assert.deepEqual(seen[0], { tool: 'clerk', args: ['typecheck', '--color=never', '--catala-opts=--check-invariants', '--catala-opts=--message-format=gnu', 'prime.catala_fr', 'test_prime.catala_fr'], copied: ['clerk.toml', 'prime.catala_fr', 'tache.json', 'test_prime.catala_fr'], content: 'nouveau', timeout: 5 });
    assert.deepEqual(await typecheckErrors(directory, file, 'crash', options), []);
    assert.equal(fs.readFileSync(file, 'utf8'), MODULE);
  } finally { cleanup(); }
});

test('a contract anchors its rules to clauses and needs no premise for its hypotheses', () => {
  assert.equal(clauseHeading('Article 5 — Pénalités de retard', '« Tout retard ouvre droit à une pénalité. »', true), true);
  assert.equal(clauseHeading('Article 5 — Pénalités de retard', '« Tout retard ouvre droit à une pénalité. »', false), false);
  assert.equal(clauseHeading('Clause 5 du contrat', '« Tout retard ouvre droit à une pénalité. »', false), true);
  assert.equal(clauseHeading('Article 1224 | LEGIARTI000032041482', '« La résolution résulte… »', true), false);
  assert.equal(clauseHeading('Article 5 — Pénalités de retard', 'Texte sans guillemets.', true), false);
  const example = path.resolve(import.meta.dirname, '../../../../../../docs/tests/contrat-maintenance/.piecemaker/catala/penalites-maintenance');
  const module = fs.readFileSync(path.join(example, 'maintenance.catala_fr'), 'utf8');
  assert.deepEqual(catalaDocumentation(module, { contract: true }).errors, []);
  assert.match(catalaDocumentation(module).errors[0].message, /règle sans source juridique/);
  const scenarios = fs.readFileSync(path.join(example, 'test_maintenance.catala_fr'), 'utf8');
  assert.deepEqual(catalaDocumentation(scenarios, { test: true, contract: true }).errors, []);
  const unanchored = module.replace(/^## Article 5 — .*$/m, '## Pénalités');
  assert.match(catalaDocumentation(unanchored, { contract: true }).errors.map((error) => error.message).join('\n'), /règle sans clause ni texte/);
});

test('list_programs gives the agent UTC results and keeps the panel in French', async (t) => {
  const { dossier, cleanup } = scratch();
  t.after(cleanup);
  const deps = { credentials: null, findPack: () => ({}), python: null };
  const list = () => run(['catala', 'lister'], { cwd: dossier, deps: { catalaFn: (input) => runCatala({ ...input, deps }) } });
  assert.equal(await list(), 'No Catala programs found — create .piecemaker/catala/<program>/clerk.toml.');
  const finished_utc = '2026-03-04T08:09:37.000Z';
  for (const [name, passed] of [['bonus', true], ['prime', false]]) {
    const results = path.join(program(dossier, name), 'resultats');
    fs.mkdirSync(results);
    fs.writeFileSync(path.join(results, 'verification.json'), JSON.stringify({ passed, finished_utc }));
  }
  program(dossier, 'total');
  assert.equal(await list(), [
    'bonus: passed, checked 2026-03-04 08:09 UTC',
    'prime: failed, checked 2026-03-04 08:09 UTC',
    'total: never checked',
    'To check a program, run verify_program with program set to its name.',
  ].join('\n'));
  assert.equal(await runCatala({ commande: 'lister', cwd: dossier, deps }),
    `bonus : vérifié le ${finished_utc}\nprime : à corriger le ${finished_utc}\ntotal : jamais vérifié`);
});

function verifyFixture(t) {
  const { home, dossier, cleanup } = scratch();
  t.after(cleanup);
  const directory = program(dossier, 'prime');
  const { runner } = fakeRun({ proofOutput: 'This verification condition was generated\nNo errors found during the proof mode run.\n' });
  const deps = { homeDir: home, env: { PIECEMAKER_HOME: home }, run: runner, python: '/python', credentials: {}, citations: async () => ({ passed: true, status: 'passed', results: [] }) };
  const verify = (...args) => run(['catala', 'verifier', ...args], { cwd: dossier, deps: { catalaFn: (input) => runCatala({ ...input, deps }) } });
  return { dossier, directory, deps, verify };
}

test('verify_program rejects empty, blank and invalid names before verification', async (t) => {
  const { verify, directory } = verifyFixture(t);
  for (const name of ['', '  ', '../x']) await assert.rejects(verify('--programme', name), /Set program/);
  assert.equal(fs.existsSync(path.join(directory, 'resultats')), false);
});

test('verify_program lists available names for unknown or ambiguous programs', async (t) => {
  const { verify, dossier } = verifyFixture(t);
  program(dossier, 'bonus');
  for (const name of ['nope', '../x']) {
    await assert.rejects(verify('--programme', name), { message: `Unknown program "${name}". Set program to one of these names: bonus, prime.` });
  }
  await assert.rejects(verify(), /Several programs.*bonus, prime/);
});

test('verify_program names the date parameter and accepted formats', async (t) => {
  const { verify } = verifyFixture(t);
  for (const date of ['not-a-date', '2025-02-29']) await assert.rejects(verify('--au', date), { message: `Invalid date "${date}". Set date to today or a valid date in YYYY-MM-DD format.` });
});

test('verify_program uses English for pm and preserves French for the panel and workflow verdicts', async (t) => {
  const { verify, dossier, deps } = verifyFixture(t);
  const registry = JSON.parse(fs.readFileSync(new URL('../../../piecemaker-plugin/herisson.json', import.meta.url), 'utf8'));
  const failure = new RegExp(registry.features.find((entry) => entry.nom === 'catala').erreur);
  const passed = await verify('--au', 'today');
  assert.match(passed, /^Program prime: passed\./);
  assert.doesNotMatch(passed, failure);
  deps.findPack = () => ({ pack: null });
  const failed = await verify();
  assert.match(failed, failure);
  assert.match(failed, /type check: missing.*install the Catala pack/);
  assert.match(failed, /proof: blocked.*Fix the type check/);
  assert.match(failed, /explanation: blocked/);
  const panel = await runCatala({ commande: 'verifier', cwd: dossier, deps });
  assert.match(panel, /Programme prime : à corriger\./);
  assert.match(panel, /preuve : bloqué — Compilation non validée/);
});

test('verify_program gives the location, ID and reason for each failed citation and one fix', async (t) => {
  const { verify, directory, deps } = verifyFixture(t);
  const origin = path.join(directory, 'prime.catala_fr');
  fs.appendFileSync(origin, '## Article 1 | LEGIARTI000000000001\n« Exemple »\n## Article 2 | LEGIARTI000000000002\n');
  deps.citations = async () => ({ passed: false, status: 'failed', results: [
    { origin, verified: false, id: 'LEGIARTI000000000001', message: 'Citation non retrouvée dans la source.' },
    { origin, verified: false, target: 'https://example.invalid/LEGIARTI000000000002', message: 'Texte officiel indisponible.' },
    { origin, verified: true, id: 'LEGIARTI000000000003' },
  ] });
  const text = await verify();
  assert.match(text, /1\/3 citations verified/);
  assert.match(text, /prime\.catala_fr:7 — LEGIARTI000000000001: The source does not contain the quote/);
  assert.match(text, /prime\.catala_fr:9 — LEGIARTI000000000002: The official text is unavailable/);
  assert.doesNotMatch(text, /LEGIARTI000000000003/);
  assert.equal(text.match(/Check each source ID/g)?.length, 1);
});

test('verify_program explains how to configure PISTE and leaves the saved panel message in French', async (t) => {
  const { verify, deps, directory } = verifyFixture(t);
  deps.credentials = null;
  assert.match(await verify(), /catleg: missing.*PISTE credentials are missing. Configure Légifrance in PieceMaker settings/);
  const report = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'verification.json'), 'utf8'));
  assert.equal(report.checks.find((entry) => entry.name === 'catleg').message, 'Identifiants PISTE absents.');
});

test('verify_program explains both ways to supply a missing date', async (t) => {
  const { directory, verify } = verifyFixture(t);
  fs.writeFileSync(path.join(directory, 'tache.json'), JSON.stringify({ ...TASK, date_vigueur: undefined }));
  await assert.rejects(verify(), { message: 'Add date_vigueur to tache.json or set date to today or YYYY-MM-DD.' });
  assert.match(await verify('--au', 'today'), /tache.json:1: Add date_vigueur to tache.json/);
});

test('verify_program preserves each documentation error and fix in the requested language', async (t) => {
  const { directory, verify } = verifyFixture(t);
  fs.writeFileSync(path.join(directory, 'prime.catala_fr'), [
    '## Article 1 | LEGIARTI000000000001',
    '```catala',
    "champ d'application Prime:",
    '  ## Montant demandé ?',
    '  étiquette article_2',
    '  définition montant égal à 1 €',
    '```',
  ].join('\n'));
  fs.writeFileSync(path.join(directory, 'tache.json'), JSON.stringify({ ...TASK, raisonnements: [{ champ: 'PrimeAnnuelle' }] }));
  const text = await verify();
  assert.match(text, /prime\.catala_fr:1: "LEGIARTI000000000001" has no source section. Add ## Article N/);
  assert.match(text, /prime\.catala_fr:4: Invalid title "Montant demandé \?". Use 2 to 7 words/);
  assert.match(text, /prime\.catala_fr:5: Label "article_2" lacks the source name. Add it/);
  assert.match(text, /prime\.catala_fr:6: This rule has no legal source. Add/);
  assert.match(text, /tache\.json:1: Unknown scope "PrimeAnnuelle". Set champ/);
  assert.match(text, /tache\.json:1: Scope "PrimeAnnuelle" has no objective. Set objectif/);
  const report = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'verification.json'), 'utf8'));
  const errors = report.checks.find((entry) => entry.name === 'documentation').errors.join('\n');
  assert.match(errors, /prime\.catala_fr:4: titre « Montant demandé \? »/);
  assert.match(errors, /tache\.json:1: raisonnement « PrimeAnnuelle » sans objectif/);
});

test('verify_program gives one fix for repeated Légifrance errors and keeps the original panel messages', async (t) => {
  const { verify, directory, deps } = verifyFixture(t);
  const origin = path.join(directory, 'prime.catala_fr');
  const ids = ['LEGIARTI000000000001', 'LEGIARTI000000000002'];
  fs.appendFileSync(origin, ids.map((id, i) => `## Article ${i + 1} | ${id}\n« Exemple »\n`).join(''));
  for (const [cause, reason, fix] of [
    ['Identifiants Légifrance manquants', 'Légifrance credentials are missing.', 'Configure Légifrance in PieceMaker settings.'],
    ['Erreur lors de la requête API', 'Légifrance returned an error.', 'See resultats/citations.json.'],
  ]) {
    const results = ids.map((id) => ({ origin, target: `https://example.invalid/${id}`, verified: false, message: `Erreur de l’outil pour ${id} : ${cause}.` }));
    deps.citations = async () => ({ passed: false, status: 'failed', results });
    const text = await verify();
    for (const id of ids) assert.ok(text.includes(`${id}: ${reason}`));
    assert.equal(text.split(fix).length, 2);
    assert.ok(text.includes(`${reason}\n  ${fix}`));
    assert.doesNotMatch(text, /Check each source ID|Cannot verify this source|Erreur de l’outil/);
    const report = JSON.parse(fs.readFileSync(path.join(directory, 'resultats', 'citations.json'), 'utf8'));
    assert.deepEqual(report.results, results);
  }
});

test('show_environment summarizes readiness for agents and preserves the default JSON', async (t) => {
  const { dossier, pack, cleanup } = scratch();
  t.after(cleanup);
  pack.version = '1.3.0';
  const status = { state: 'pret', id: pack.id };
  const deps = { credentials: null, python: '/example/python', findPack: () => ({ pack, status }) };
  const show = () => run(['catala', 'env'], { cwd: dossier, deps: { catalaFn: (input) => runCatala({ ...input, deps }) } });
  program(dossier, 'prime');
  assert.equal(await show(), [
    'Catala 1.3.0: ready.',
    'Tools: catala, clerk, catala-format, proof (Z3): installed.',
    'Python: installed.',
    'Légifrance: not configured. Article checks and citations can fail. Configure Légifrance in PieceMaker settings.',
    'Programs: prime.',
  ].join('\n'));
  assert.deepEqual(JSON.parse(await runCatala({ commande: 'env', cwd: dossier, deps })),
    { pack, status, python: deps.python, piste: false, programmes: ['prime'] });
  delete pack.bin.clerk;
  pack.proof = false;
  assert.match(await show(), /not ready\.\nMissing: clerk, proof \(Z3\)\. Start/);
});

test('show_environment gives the next step for missing components and installer states', async (t) => {
  const { dossier, cleanup } = scratch();
  t.after(cleanup);
  const show = (state) => runCatala({ commande: 'env', language: 'en', cwd: dossier,
    deps: { credentials: {}, python: null, findPack: () => ({ status: { state, error: '/example/private' } }) } });
  assert.equal(await show(), [
    'Catala: missing. Start the PieceMaker desktop app to install the Catala pack.',
    'Python: missing. Run the PieceMaker desktop installer to install shared Python.',
    'Légifrance: configured.',
    'Programs: none.',
  ].join('\n'));
  assert.match(await show('installation'), /Wait for the installation to finish/);
  assert.match(await show('echec'), /Restart the PieceMaker desktop app/);
  assert.match(await show('indisponible'), /Use a PieceMaker desktop release/);
});

function formatFixture(t) {
  const { dossier, deps } = verifyFixture(t);
  const format = (...args) => run(['catala', 'formater', ...args], { cwd: dossier, deps: { catalaFn: (input) => runCatala({ ...input, deps }) } });
  return { dossier, deps, format };
}

test('format_program rejects blank names and lists valid names for unknown or ambiguous programs', async (t) => {
  const { dossier, format } = formatFixture(t);
  for (const name of ['', '  ']) await assert.rejects(format('--programme', name), /Set program to a valid name or omit it/);
  program(dossier, 'bonus');
  await assert.rejects(format('--programme', 'nope'), { message: 'Unknown program "nope". Set program to one of these names: bonus, prime.' });
  await assert.rejects(format(), /Several programs.*bonus, prime/);
});

test('format_program names changed files and reports a second pass without changes', async (t) => {
  const { dossier, deps, format } = formatFixture(t);
  deps.run = async (command, args, options) => {
    assert.equal(path.basename(command), 'catala-format');
    assert.equal(args[0], '--in-place');
    fs.writeFileSync(path.join(options.cwd, args.at(-1)), MODULE);
    return { code: 0, stdout: '', stderr: '' };
  };
  assert.equal(await format(), 'prime: 1 file formatted: test_prime.catala_fr.');
  assert.equal(await format('--programme', 'prime'), 'prime: no change, files already formatted.');
  assert.equal(await runCatala({ commande: 'formater', cwd: dossier, deps }), 'Déjà formatés.');
});

test('format_program reports only failed files in the error log', async (t) => {
  const { deps, format } = formatFixture(t);
  deps.run = async (_, args) => args.at(-1) === 'prime.catala_fr'
    ? { code: 1, stdout: '', stderr: 'Syntax error.' }
    : { code: 0, stdout: '', stderr: '' };
  await assert.rejects(format(), { message: 'prime: catala-format failed on prime.catala_fr.\nprime.catala_fr:\nSyntax error.' });
});

function proofFixture(t, proofOutput) {
  const { directory, dossier, deps } = verifyFixture(t);
  if (proofOutput) deps.run = fakeRun({ proofOutput }).runner;
  const prove = (...args) => run(['catala', 'preuve', ...args], { cwd: dossier, deps: { catalaFn: (input) => runCatala({ ...input, deps }) } });
  return { directory, prove };
}

test('prove lists the scopes when scope is missing or blank', async (t) => {
  const { prove } = proofFixture(t);
  for (const args of [[], ['--scope', ''], ['--scope', '  ']]) {
    await assert.rejects(prove(...args), { message: 'Set scope to one of these names: Prime, AutrePrime.' });
  }
});

test('prove rejects an unknown scope before it runs Z3', async (t) => {
  const { directory, prove } = proofFixture(t);
  await assert.rejects(prove('--scope', 'Absent'), { message: 'Unknown scope "Absent". Set scope to one of these names: Prime, AutrePrime.' });
  assert.equal(fs.existsSync(path.join(directory, 'resultats', 'preuve.log')), false);
});

test('prove rejects blank programs and lists programs for an unknown name', async (t) => {
  const { prove } = proofFixture(t);
  for (const name of ['', '  ']) await assert.rejects(prove('--programme', name), /Set program to a valid name or omit it/);
  await assert.rejects(prove('--programme', 'absent'), { message: 'Unknown program "absent". Set program to one of these names: prime.' });
});

test('prove, explain and show_exceptions identify unknown files and list valid paths', async (t) => {
  for (const command of [proofFixture(t).prove, explainFixture(t).explain, exceptionsFixture(t).show]) {
    const paths = 'Set file to one of these paths: prime.catala_fr, test_prime.catala_fr.';
    await assert.rejects(command('--scope', 'Prime', '--fichier', 'absent.catala_fr'), { message: `Unknown file "absent.catala_fr". ${paths}` });
    await assert.rejects(command('--scope', 'Prime', '--fichier', ' '), { message: paths });
  }
});

test('prove reports success without a log path or solver output', async (t) => {
  const { prove } = proofFixture(t);
  assert.equal(await prove('--scope', 'Prime'), [
    'Program: prime. File: prime.catala_fr. Scope: Prime. Result: proved.',
    'Proof obligations: 1. Conflicts: 0. Missing cases: 0.',
    'Uncovered variables: 0.',
    'Run verify_program to check the full program.',
  ].join('\n'));
});

test('prove keeps debug output in the log and summarizes failed obligations', async (t) => {
  const output = [
    '[DEBUG] Example source',
    'This verification condition was generated',
    '[WARNING] [Prime.base] At least two exceptions overlap for this variable',
    '[WARNING] [Prime.taux] This variable might return an empty error',
    '[WARNING] [Prime.total] The translation to Z3 failed: unsupported',
  ].join('\n');
  const { directory, prove } = proofFixture(t, output);
  const result = await prove('--scope', 'Prime', '--fichier', 'prime.catala_fr');
  assert.match(result, /not proved\.\nProof obligations: 1\. Conflicts: 1 \(Prime.base\)\. Missing cases: 1 \(Prime.taux\)/);
  assert.match(result, /Uncovered variables: 1 \(Prime.total\).*\nCheck \.piecemaker\/catala\/prime\/resultats\/preuve.log/);
  assert.doesNotMatch(result, /DEBUG|Example source|unsupported/);
  assert.equal(fs.readFileSync(path.join(directory, 'resultats', 'preuve.log'), 'utf8'), output);
});

function explainFixture(t) {
  const { directory, dossier, deps } = verifyFixture(t);
  const explain = (...args) => run(['catala', 'expliquer', ...args], { cwd: dossier, deps: { catalaFn: (input) => runCatala({ ...input, deps }) } });
  return { directory, deps, explain };
}

test('explain lists scope names for missing, blank and unknown scopes', async (t) => {
  const { directory, explain } = explainFixture(t);
  fs.appendFileSync(path.join(directory, 'prime.catala_fr'), "```catala-metadata\ndéclaration champ d'application AutrePrime:\n  entrée base contenu argent\n```\n");
  for (const args of [[], ['--scope', ' ']]) {
    await assert.rejects(explain(...args), { message: 'Set scope to one of these names: Prime.' });
  }
  await assert.rejects(explain('--scope', 'Absent'), { message: 'Unknown scope "Absent". Set scope to one of these names: Prime.' });
});

test('explain lists only files with scopes without inputs and directs callers to a test file', async (t) => {
  const { directory, deps, explain } = explainFixture(t);
  const source = "```catala-metadata\ndeclaration scope Prime:\n  input base content integer\n```\n";
  fs.writeFileSync(path.join(directory, 'base.catala_en'), source);
  fs.writeFileSync(path.join(directory, 'other.catala_en'), source);
  deps.run = async (_, args) => {
    const name = args.at(-1) === 'test_prime.catala_fr' ? 'JeanDupont' : 'Prime';
    return { code: 0, stdout: JSON.stringify({ inter_scopes: { nodes: { 1: name } } }), stderr: '' };
  };
  const args = ['--fichier', 'base.catala_en'];
  await assert.rejects(explain(...args), { message: 'No scopes without inputs in base.catala_en. Set file to one of these paths: prime.catala_fr, test_prime.catala_fr.' });
  await assert.rejects(explain(...args, '--scope', 'Prime'), { message: 'Prime needs inputs. Explain needs a scope without inputs. Call explain with file test_prime.catala_fr and omit scope to list them.' });
  await assert.rejects(explain('--fichier', 'test_prime.catala_fr'), { message: 'Set scope to one of these names: JeanDupont.' });
});

test('explain lists all eligible scopes on one line', async (t) => {
  const { directory, deps, explain } = explainFixture(t);
  for (const count of [20, 40]) {
    const names = Array.from({ length: count }, (_, index) => `Example${index + 1}`);
    const declarations = names.map((name) => `declaration scope ${name}:\n  output amount content integer`);
    fs.writeFileSync(path.join(directory, 'examples.catala_en'), ['```catala-metadata', ...declarations, '```'].join('\n'));
    deps.run = async () => ({ code: 0, stdout: JSON.stringify({ inter_scopes: { nodes: names } }), stderr: '' });
    await assert.rejects(explain('--fichier', 'examples.catala_en'), { message: `Set scope to one of these names: ${names.join(', ')}.` });
  }
});

test('explain selects the only non-test file and lists files when the choice is ambiguous', async (t) => {
  const { directory, explain } = explainFixture(t);
  assert.match(await explain('--scope', 'Prime'), /File: prime.catala_fr.*\nFormulas: 1. Conditions: 0./);
  fs.writeFileSync(path.join(directory, 'bonus.catala_fr'), MODULE);
  await assert.rejects(explain('--scope', 'Prime'), { message: 'Set file to one of these paths: bonus.catala_fr, prime.catala_fr, test_prime.catala_fr.' });
});

test('explain rejects blank and unknown program names without internal paths', async (t) => {
  const { explain } = explainFixture(t);
  await assert.rejects(explain('--programme', ' '), { message: 'Set program to a valid name or omit it.' });
  await assert.rejects(explain('--programme', 'absent'), { message: 'Unknown program "absent". Set program to one of these names: prime.' });
});

test('explain directs the agent to a test scope when inputs are required', async (t) => {
  const { deps, explain } = explainFixture(t);
  const runner = deps.run;
  deps.run = async (command, args, options) => args[0] === 'explain'
    ? { code: 1, stdout: '', stderr: 'This scope requires inputs.\nPrivate diagnostic.' }
    : runner(command, args, options);
  await assert.rejects(explain('--scope', 'Prime'), { message: 'Prime needs inputs. Explain needs a scope without inputs. Call explain with file test_prime.catala_fr and omit scope to list them.' });
});

test('explain summarizes computed values and links the available graph without source text', async (t) => {
  const { deps, explain } = explainFixture(t);
  const runner = deps.run;
  let dot = true;
  deps.run = async (command, args, options) => {
    if (args[0] === 'interpret') {
      const trace = [
        { element: { kind: 'scope_var', input: 'only_input', name: 'base' }, value: 5 },
        { element: { kind: 'scope_var', name: 'eligible' }, value: true },
        { element: { kind: 'scope_var', name: 'amount', output: true }, value: 10 },
      ];
      fs.writeFileSync(args.find((arg) => arg.startsWith('--trace=')).slice(8), JSON.stringify([{ element: { kind: 'scope_call' }, trace }]));
    }
    if (!dot && args[0] === 'explain') return { code: 1, stdout: '', stderr: 'No DOT.' };
    return runner(command, args, options);
  };
  const result = () => explain('--scope', 'Prime', '--fichier', 'prime.catala_fr');
  assert.equal(await result(), [
    'Program: prime. File: prime.catala_fr. Scope: Prime.',
    'Formulas: 1. Conditions: 1.',
    'amount = 10',
    'Graph: .piecemaker/catala/prime/resultats/explication.dot',
    'Open the graph to see how each value is computed.',
  ].join('\n'));
  dot = false;
  assert.match(await result(), /Graph: .*explication\.json/);
});

test('explain marks only output values longer than 100 characters', async (t) => {
  const { deps, explain } = explainFixture(t);
  const runner = deps.run;
  deps.run = async (command, args, options) => {
    if (args[0] === 'interpret') {
      const trace = [
        { element: { kind: 'scope_var', name: 'exact', output: true }, value: 'A'.repeat(98) },
        { element: { kind: 'scope_var', name: 'long', output: true }, value: 'B'.repeat(99) },
      ];
      fs.writeFileSync(args.find((arg) => arg.startsWith('--trace=')).slice(8), JSON.stringify(trace));
    }
    return runner(command, args, options);
  };
  const lines = (await explain('--scope', 'Prime')).split('\n');
  assert.ok(lines.includes(`exact = "${'A'.repeat(98)}"`));
  assert.ok(lines.includes(`long = "${'B'.repeat(96)}...`));
});

function exceptionsFixture(t) {
  const { directory, dossier, deps } = verifyFixture(t);
  fs.appendFileSync(path.join(directory, 'prime.catala_fr'), [
    '```catala', "champ d'application Prime:", '  #[doc="Une règle fictive"]', '  définition montant égal à 2 €',
    '  exception définition montant égal à 1 €', '  règle accord rempli',
    "champ d'application AutrePrime:", '  définition autre égal à 0', '```',
  ].join('\n'));
  const show = (...args) => run(['catala', 'exceptions', ...args], { cwd: dossier, deps: { catalaFn: (input) => runCatala({ ...input, deps }) } });
  return { directory, deps, show };
}

test('show_exceptions lists scopes for missing, blank and unknown scopes', async (t) => {
  const { show } = exceptionsFixture(t);
  for (const args of [[], ['--scope', ' ']]) {
    await assert.rejects(show(...args), { message: 'Set scope to one of these names: Prime, AutrePrime.' });
  }
  await assert.rejects(show('--scope', 'Absent'), { message: 'Unknown scope "Absent". Set scope to one of these names: Prime, AutrePrime.' });
});

test('show_exceptions lists only distinct variables with rules in the selected scope', async (t) => {
  const { show, directory } = exceptionsFixture(t);
  for (const args of [[], ['--variable', ' ']]) {
    await assert.rejects(show('--scope', 'Prime', ...args), { message: 'Set variable to one of these names in Prime: montant, accord.' });
  }
  await assert.rejects(show('--scope', 'Prime', '--variable', 'autre'), {
    message: 'Unknown variable "autre" in Prime. Set variable to one of these names in Prime: montant, accord.',
  });
  const names = Array.from({ length: 22 }, (_, i) => `amount${i}`);
  const rules = names.map((name) => `  definition ${name} equals 0`);
  fs.writeFileSync(path.join(directory, 'demo.catala_en'), ['```catala', 'scope Prime:', ...rules, '```'].join('\n'));
  await assert.rejects(show('--scope', 'Prime', '--fichier', 'demo.catala_en'), { message: `Set variable to one of these names in Prime: ${names.join(', ')}.` });
});

test('show_exceptions gives a single recovery step for a failed or empty tree', async (t) => {
  const { deps, show } = exceptionsFixture(t);
  const runner = deps.run;
  for (const [code, cause] of [[1, 'Catala failed to compute the tree'], [0, 'Catala returned an empty tree']]) {
    deps.run = async (...args) => args[1][0] === 'exceptions' ? { code, stdout: '', stderr: 'Erreur\n' } : runner(...args);
    await assert.rejects(show('--scope', 'Prime', '--variable', 'montant'), { message: `${cause} for Prime.montant. Check resultats/exceptions.log and run verify_program.` });
  }
});

test('show_exceptions rejects blank and unknown programs without internal paths', async (t) => {
  const { show } = exceptionsFixture(t);
  await assert.rejects(show('--programme', ' '), { message: 'Set program to a valid name or omit it.' });
  await assert.rejects(show('--programme', 'absent'), { message: 'Unknown program "absent". Set program to one of these names: prime.' });
});

test('show_exceptions states when only the base rule applies', async (t) => {
  const { deps, show } = exceptionsFixture(t);
  const runner = deps.run;
  const stdout = '┌─[RESULT]─\n│ The exception tree structure is as follows:\n│ \n│ "base_case"\n└─\n';
  deps.run = async (...args) => args[1][0] === 'exceptions' ? { code: 0, stdout, stderr: '' } : runner(...args);
  assert.equal(await show('--scope', 'Prime', '--variable', 'accord'), [
    'Program: prime File: prime.catala_fr Scope: Prime Variable: accord',
    '"base_case"',
    'No exceptions: only the base rule applies.',
    'Run prove to check for conflicts between these rules.',
  ].join('\n'));
});

test('show_exceptions logs the dump and returns only the compact tree and next step', async (t) => {
  const { deps, directory, show } = exceptionsFixture(t);
  const runner = deps.run;
  const lines = ['"base_case"', ...Array.from({ length: 42 }, (_, i) => `└── "bonus${i}"`)];
  const stdout = ['┌─[RESULT]─', '│ Example source', '└─', '┌─[RESULT]─', '│ The exception tree structure is as follows:', '│ ', ...lines.map(line => '│ ' + line), '└─', ''].join('\n');
  deps.run = async (...args) => args[1][0] === 'exceptions' ? { code: 0, stdout, stderr: '' } : runner(...args);
  assert.equal(await show('--scope', 'Prime', '--variable', 'montant'), [
    'Program: prime File: prime.catala_fr Scope: Prime Variable: montant',
    ...lines.slice(0, 40), '... (3 more lines)', 'Run prove to check for conflicts between these rules.',
  ].join('\n'));
  assert.equal(fs.readFileSync(path.join(directory, 'resultats', 'exceptions.log'), 'utf8'), stdout);
});

function scenarioFixture(t) {
  const { directory, dossier, deps } = verifyFixture(t);
  const scenario = (...args) => run(['catala', 'executer', ...args], { cwd: dossier, deps: { catalaFn: (input) => runCatala({ ...input, deps }) } });
  return { directory, deps, scenario };
}

test('run_scenario lists only scopes without inputs for missing, blank and unknown names', async (t) => {
  const { directory, scenario } = scenarioFixture(t);
  fs.appendFileSync(path.join(directory, 'prime.catala_fr'), "```catala-metadata\ndéclaration champ d'application AutrePrime:\n  entrée base contenu argent\n```\n");
  for (const args of [[], ['--scope', ' ']]) {
    await assert.rejects(scenario(...args), { message: 'Set scope to one of these names: Prime.' });
  }
  await assert.rejects(scenario('--scope', 'Absent'), { message: 'Unknown scope "Absent". Set scope to one of these names: Prime.' });
});

test('run_scenario lists valid files and programs in English', async (t) => {
  const { scenario } = scenarioFixture(t);
  await assert.rejects(scenario('--fichier', 'absent.catala_fr'), { message: 'Unknown file "absent.catala_fr". Set file to one of these paths: prime.catala_fr, test_prime.catala_fr.' });
  await assert.rejects(scenario('--programme', 'absent'), { message: 'Unknown program "absent". Set program to one of these names: prime.' });
});

test('run_scenario directs scopes with inputs to a test file before and after compilation', async (t) => {
  const { directory, deps, scenario } = scenarioFixture(t);
  const runner = deps.run;
  deps.run = (command, args, options) => args[0] === 'interpret'
    ? { code: 1, stdout: '', stderr: 'Specify the --input flag.' }
    : runner(command, args, options);
  const error = { message: 'Prime needs inputs. Run needs a scope without inputs. Call run_scenario with file test_prime.catala_fr and omit scope to list them.' };
  await assert.rejects(scenario('--scope', 'Prime'), error);
  fs.writeFileSync(path.join(directory, 'prime.catala_fr'), "déclaration champ d'application Prime:\n  entrée base contenu entier\n");
  await assert.rejects(scenario('--scope', 'Prime'), error);
});

test('run_scenario shows values before 30 trace lines and saves the full log', async (t) => {
  const { directory, deps, scenario } = scenarioFixture(t);
  const runner = deps.run;
  const trace = Array.from({ length: 180 }, (_, i) => `line ${i}`);
  const stdout = [...trace, '[RESULT] Prime: exact = ' + 'A'.repeat(100), '[RESULT] Prime: long = ' + 'B'.repeat(101)].join('\n');
  deps.run = (command, args, options) => args[0] === 'interpret' ? { code: 0, stdout, stderr: '' } : runner(command, args, options);
  assert.deepEqual((await scenario('--scope', 'Prime')).split('\n'), [
    'Program: prime File: prime.catala_fr Scope: Prime',
    'exact = ' + 'A'.repeat(100), 'long = ' + 'B'.repeat(97) + '...',
    ...trace.slice(0, 30),
    '... (150 more lines in .piecemaker/catala/prime/resultats/execution.log)',
    'Call explain on this scope to see how each value is computed.',
  ]);
  assert.equal(fs.readFileSync(path.join(directory, 'resultats', 'execution.log'), 'utf8'), stdout);
});

test('run_scenario gives a cause and fix before at most ten diagnostic lines', async (t) => {
  const { deps, scenario } = scenarioFixture(t);
  const runner = deps.run;
  for (const [message, cause] of [
    ['Assertion failed', 'An assertion failed. Check the expected value.'],
    ['Division by zero', 'Division by zero. Check the divisor.'],
    ['No rule applies', 'No rule applies. Add a rule for this case.'],
    ['Conflict', 'Rules conflict. Make the conditions mutually exclusive.'],
    ['Unexpected error', 'Catala could not run the scenario. Run verify_program.'],
  ]) {
    const lines = Array.from({ length: 12 }, (_, i) => `${message} ${i}`);
    deps.run = (command, args, options) => args[0] === 'interpret' ? { code: 1, stdout: 'trace', stderr: lines.join('\n') } : runner(command, args, options);
    await assert.rejects(scenario('--scope', 'Prime'), { message: [cause, ...lines.slice(0, 10)].join('\n') });
  }
});

function skeletonFixture(t) {
  const { directory, dossier, deps } = verifyFixture(t);
  fs.appendFileSync(path.join(directory, 'prime.catala_fr'), "```catala-metadata\ndéclaration champ d'application AutrePrime:\n  entrée base contenu entier\n  entrée taux contenu entier\n```\n");
  const manifest = path.join(deps.homeDir, 'catala', 'pack.json');
  const pack = JSON.parse(fs.readFileSync(manifest, 'utf8'));
  pack.env.CATALA_STDLIB = deps.homeDir;
  fs.writeFileSync(manifest, JSON.stringify(pack));
  const skeleton = (...args) => run(['catala', 'squelette', ...args], { cwd: dossier, deps: { catalaFn: (input) => runCatala({ ...input, deps }) } });
  return { directory, deps, skeleton };
}

test('test_skeleton lists scopes with and without inputs before generation', async (t) => {
  const { deps, skeleton } = skeletonFixture(t);
  const runner = deps.run;
  deps.run = (command, args, options) => {
    assert.equal(args[0], 'dependency-graph');
    return runner(command, args, options);
  };
  const names = 'Set scope to one of these names: Prime, AutrePrime.';
  for (const args of [[], ['--scope', ' ']]) await assert.rejects(skeleton(...args), { message: names });
  await assert.rejects(skeleton('--scope', 'Absent'), { message: 'Unknown scope "Absent". ' + names });
});

test('test_skeleton lists valid programs in English', async (t) => {
  const { skeleton } = skeletonFixture(t);
  await assert.rejects(skeleton('--programme', 'absent'), { message: 'Unknown program "absent". Set program to one of these names: prime.' });
});

test('test_skeleton counts inputs and keeps logs outside the case', async (t) => {
  const { directory, deps, skeleton } = skeletonFixture(t);
  const runner = deps.run;
  const block = "```catala\nchamp d'application Essai:\n```";
  deps.run = (command, args, options) => {
    if (args[0] !== 'testcase') return runner(command, args, options);
    const zero = { value: { value: { value: ['Integer', 0] } } };
    const inputs = args.at(-1) === 'Prime' ? {} : { base: zero, taux: zero };
    const stdout = args[1] === 'generate' ? JSON.stringify([{ tested_scope: { inputs }, test_inputs: inputs }]) : block;
    return { code: 0, stdout, stderr: '' };
  };
  for (const [scope, count] of [['Prime', 'No inputs: the test only calls the scope.'], ['AutrePrime', 'Inputs: 2']]) {
    assert.equal(await skeleton('--scope', scope), [
      `Program: prime File: prime.catala_fr Scope: ${scope}`,
      count,
      block,
      scope === 'Prime'
        ? 'Put this block in the test file, rename the scope, add one assertion per output, then call run_scenario.'
        : 'Put this block in the test file, rename the scope, set each input, add one assertion per output, then call run_scenario.',
    ].join('\n'));
  }
  assert.equal(fs.existsSync(path.join(directory, 'resultats')), false);
});

test('test_skeleton excludes context inputs that keep their default value', async (t) => {
  const { deps, skeleton } = skeletonFixture(t);
  const runner = deps.run;
  const retained = { value: { value: { value: 'NotOverridden' } } };
  const inputs = { taux: retained, seuil: retained };
  deps.run = (command, args, options) => {
    if (args[0] !== 'testcase') return runner(command, args, options);
    const stdout = args[1] === 'generate'
      ? JSON.stringify([{ tested_scope: { inputs: { taux: {}, seuil: {} } }, test_inputs: inputs }])
      : "```catala\nchamp d'application Essai:\n```";
    return { code: 0, stdout, stderr: '' };
  };
  const lines = (await skeleton('--scope', 'AutrePrime')).split('\n');
  assert.equal(lines.at(-1), 'Put this block in the test file, rename the scope, add one assertion per output, then call run_scenario.');
  assert.deepEqual(lines.slice(1, 3), [
    '2 inputs with a default value are not in the block. Add a definition in the test scope to override one.',
    '```catala',
  ]);
});

function checkArticlesFixture(t) {
  const { dossier, deps, cleanup } = catlegScenario({ 'prime.catala_fr': MODULE, 'test.catala_fr': TESTS }, TASK);
  t.after(cleanup);
  deps.credentials = null;
  deps.run = async () => assert.fail('Unexpected Python call');
  const check = (...args) => run(['catala', 'catleg', ...args], { cwd: dossier, deps: { catalaFn: (input) => runCatala({ ...input, deps }) } });
  return { check, deps };
}

test('check_articles lists programs before validating the file', async (t) => {
  const { check } = checkArticlesFixture(t);
  await assert.rejects(check('--programme', 'absent', '--fichier', 'missing'), { message: 'Unknown program "absent". Set program to one of these names: prime-anciennete.' });
});

test('check_articles validates the file and date before Python and credentials', async (t) => {
  const { check, deps } = checkArticlesFixture(t);
  deps.python = null;
  await assert.rejects(check('--fichier', 'missing', '--au', 'hier'), { message: 'Unknown file "missing". Set file to one of these paths: prime.catala_fr, test.catala_fr.' });
  for (const date of ['hier', '2026-13-45']) {
    await assert.rejects(check('--au', date), { message: `Invalid date "${date}". Set date to today or a valid date in YYYY-MM-DD format.` });
  }
  await assert.rejects(check('--au'), { message: 'Set date to today or a valid date in YYYY-MM-DD format.' });
  await assert.rejects(check(), { message: 'Python is missing. Run the PieceMaker desktop installer to install shared Python.' });
});

test('check_articles gives path-free fixes for missing credentials and catleg', async (t) => {
  const { check, deps } = checkArticlesFixture(t);
  await assert.rejects(check(), { message: 'Légifrance credentials are missing. Ask the user to connect Légifrance in PieceMaker settings, then call check_articles again.' });
  deps.credentials = { CATLEG_LF_CLIENT_ID: 'example' };
  deps.run = async () => ({ code: 1, stdout: '', stderr: "No module named 'catleg'" });
  await assert.rejects(check(), { message: 'catleg is missing. Update the PieceMaker desktop app.' });
});

test('check_articles summarizes files and limits article problems to ten', async (t) => {
  const ids = Array.from({ length: 12 }, (_, i) => 'LEGIARTI' + String(i + 1).padStart(12, '0'));
  const { dossier, deps, cleanup, report } = catlegScenario({
    'prime.catala_fr': ids.map(id => '## Article 1 | ' + id).join('\n'),
    'test.catala_fr': '## Article 1 | ' + ids[0],
  }, TASK);
  t.after(cleanup);
  deps.run = async (_, args) => {
    const id = args.at(-1);
    const article = { id, num: id === ids[2] ? '2' : '1', dateDebut: id === ids[0] || id === ids[4] ? '2020-01-01' : '2025-01-01', dateFin: '2999-01-01' };
    const stdout = args.includes('lf') ? JSON.stringify(id === ids[3] ? {} : { article })
      : args.includes('diff') ? id.endsWith('prime.catala_fr') ? ids[4] + '\nprime.catala_fr:2\n- A\n+ B\nFound 1 articles\n' : ''
      : 'PIECEMAKER_ARTICLES=[]\n';
    return { code: 0, stdout, stderr: '' };
  };
  const check = flags => runCatala({ commande: 'catleg', language: 'en', cwd: dossier, deps, flags });
  const lines = (await check()).split('\n');
  assert.deepEqual(lines.slice(0, 3), ['Program: prime-anciennete Date: 2024-01-15 (tache.json)', 'prime.catala_fr: 11 of 12 articles need a fix', 'test.catala_fr: 1 article, all in force']);
  assert.equal(lines.filter(line => line.startsWith('LEGIARTI')).length, 10);
  assert.deepEqual(lines.slice(3, 7), [
    ids[1] + ': official period 2025-01-01 to no published end date, not in force',
    ids[2] + ': official period 2025-01-01 to no published end date, title mismatch',
    ids[3] + ': official period unknown, period not obtained',
    ids[4] + ': official period 2020-01-01 to no published end date, text differs',
  ]);
  assert.deepEqual(lines.slice(13), ['... (1 more in resultats/catleg.json)', 'Details: resultats/catleg.json', 'Fix the article titles or dates, then call check_articles again.', 'Legal applicability must be justified separately.']);
  assert.equal(report().fichiers[0].versions.length, 12);
  assert.match(await check({ fichier: 'test.catala_fr', au: 'today' }), /Date: 2026-03-04 \(date parameter\)\ntest.catala_fr: 1 article, all in force/);
  assert.equal(report().passed, true);
});

function sectionFixture(t) {
  const { dossier, home, cleanup } = scratch();
  t.after(cleanup);
  const directory = program(dossier, 'prime', {});
  const id = 'LEGIARTI000000000001';
  const file = 'rules.catala_fr';
  const texte = 'La prime fictive est due.';
  fs.mkdirSync(path.join(home, 'articles'), { recursive: true });
  fs.writeFileSync(path.join(home, 'articles', id + '.json'), JSON.stringify({ reponse: { article: { id, num: '1', texte } } }));
  const deps = { env: { PIECEMAKER_HOME: home }, homeDir: home, python: null, credentials: null };
  const add = ({ source = id, fichier = file, extrait = texte, extra = [] } = {}) => run(
    ['catala', 'section', '--fichier', fichier, '--source', source, '--extrait', extrait, ...extra],
    { cwd: dossier, deps: { catalaFn: input => runCatala({ ...input, deps }) } },
  );
  return { add, deps, dossier, directory, file, id, texte };
}

test('add_section validates the program and target before source lookup', async t => {
  const { add } = sectionFixture(t);
  await assert.rejects(add({ extra: ['--programme', 'absent'] }), { message: 'Unknown program "absent". Set program to one of these names: prime.' });
  for (const fichier of ['../x.catala_fr', 'notes.txt', 'resultats/x.catala_fr', 'rules.catala_en']) {
    await assert.rejects(add({ fichier }), { message: `Invalid file "${fichier}". Set file to a .catala_fr path inside the program folder, outside resultats/.` });
  }
});

test('add_section rejects invalid fields before a cache miss', async t => {
  const { add } = sectionFixture(t);
  const source = 'LEGIARTI000000000002';
  await assert.rejects(add({ source: 'bad' }), /Invalid source "bad".*12 digits/);
  await assert.rejects(add({ source, extrait: '« »' }), /Invalid excerpt "« »".*word for word/);
  await assert.rejects(add({ source, extra: ['--titre', 'A | B'] }), /Invalid title "A \| B".*without \|/);
});

test('add_section explains cache misses, missing articles and excerpt mismatches', async t => {
  const { add, deps, id } = sectionFixture(t);
  for (const source of ['LEGIARTI000000000002', 'JORFARTI000000000001']) {
    await assert.rejects(add({ source }), { message: `${source} is not in the local cache. Call legal.consulter_article with this ID, then call add_section again.` });
  }
  for (const source of ['JURITEXT000000000001', 'CETATEXT000000000001', 'CONSTEXT000000000001']) {
    await assert.rejects(add({ source }), { message: `${source} is not in the local cache. Call legal.consulter_decision with this ID, then call add_section again.` });
  }
  await assert.rejects(add({ extrait: 'Texte inventé.' }), { message: `The excerpt is not in the text of ${id}. Copy it word for word from the official text, or mark a cut with …` });
  Object.assign(deps, { python: 'python', credentials: {}, run: async () => ({ code: 1, stdout: '' }) });
  await assert.rejects(add({ source: 'LEGIARTI000000000002' }), { message: 'LEGIARTI000000000002 was not found on Légifrance. Check the ID.' });
});

test('add_section reports the relative line and excerpt alignment', async t => {
  const { add, id, file } = sectionFixture(t);
  assert.equal(await add(), `Section added: ${file}:1 (Article 1 | ${id}). Write its catala block under the text, then call verify_program.`);
  assert.equal(await add({ fichier: 'sub/test.catala_fr', extrait: 'La prime … est due.', extra: ['--titre', 'Prime'] }), `Section added: sub/test.catala_fr:1 (Prime | ${id}). The excerpt was aligned with the official text. Write its catala block under the text, then call verify_program.`);
});

test('section refuses duplicate headers in both languages without changing the file', async t => {
  const { add, deps, dossier, directory, file, id, texte } = sectionFixture(t);
  await add();
  const target = path.join(directory, file);
  const before = fs.readFileSync(target, 'utf8');
  await assert.rejects(add(), { message: `File ${file} already has a section for ${id}. Edit that section instead.` });
  await assert.rejects(runCatala({ commande: 'section', cwd: dossier, deps, flags: { fichier: file, source: id, extrait: texte } }), /contient déjà une section/);
  assert.equal(fs.readFileSync(target, 'utf8'), before);
});
