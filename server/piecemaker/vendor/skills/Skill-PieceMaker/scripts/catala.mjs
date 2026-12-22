import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

import { cachedArticle, cachedDecision, keepArticle } from './article-cache.mjs';
import { catalaDocumentation, testsWithoutAssertion } from './catala-documentation.mjs';

export const CATALA_COMMANDS = ['env', 'lister', 'verifier', 'formater', 'preuve', 'catleg', 'expliquer', 'exceptions', 'executer', 'squelette', 'section', 'exec'];
export const CATALA_TOOLS = ['catala', 'clerk', 'catala-lsp', 'catala-format', 'catala-dap'];
const NAME = /^[\p{Ll}\p{N}][\p{Ll}\p{N}-]*$/u;
const NAME_SHAPE = 'minuscules, chiffres et tirets (ex. prime-anciennete)';
const IGNORED = new Set(['_build', '_targets', 'resultats']);
const SOURCE = /\.catala_(?:fr|en|pl)$/;
const PYTHON_PACKAGE = 'pm_python';
const PROOF_OK ='No errors found during the proof mode run.';
const PROOF_OBLIGATION = 'This verification condition was generated';
const Z3_UNTRANSLATED = /^\[([^\]]+)\] The translation to Z3 failed:\s*(?:\[Z3 encoding\]\s*)?(.*)$/;
const TYPECHECK = ['typecheck', '--color=never', '--catala-opts=--check-invariants', '--catala-opts=--message-format=gnu'];
const PARALLEL_CALLS = 4;
const COMPILER_ERROR = /^(.+?):(\d+)\.[\d.-]+: \[ERROR\] (?:\d+\/\d+: )?(.+)$/;
const { verifyQuoteAgainstSource } = createRequire(import.meta.url)('../../../piecemaker-plugin/scripts/lib/verify-citations.cjs');

export function catalaHomes(env = process.env, homeDir = os.homedir()) {
  return [...new Set([env.PIECEMAKER_COMPONENTS_HOME, env.PIECEMAKER_HOME, path.join(homeDir, '.piecemaker')].filter(Boolean))];
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

export function findCatalaPack({ env = process.env, homeDir = os.homedir() } = {}) {
  const homes = catalaHomes(env, homeDir);
  for (const home of homes) {
    const pack = readJson(path.join(home, 'catala', 'pack.json'));
    if (pack?.bin?.catala && fs.existsSync(pack.bin.catala)) return { home, pack, status: readJson(path.join(home, 'catala', 'status.json')) };
  }
  const status = homes.map((home) => readJson(path.join(home, 'catala', 'status.json'))).find(Boolean);
  return { home: null, pack: null, status };
}

export function sharedPython({ env = process.env, homeDir = os.homedir() } = {}) {
  for (const home of catalaHomes(env, homeDir)) {
    const pythonPath = readJson(path.join(home, 'config.json'))?.pythonPath;
    if (pythonPath && fs.existsSync(pythonPath)) return pythonPath;
  }
  return null;
}

export function pisteCredentials(homeDir = os.homedir()) {
  const values = {};
  let text = '';
  try {
    text = fs.readFileSync(path.join(homeDir, '.config', 'mcp-legifrance', '.env'), 'utf8');
  } catch {
    return null;
  }
  for (const line of text.split('\n')) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=(.*)$/);
    if (match) values[match[1]] = match[2].trim().replace(/^["']|["']$/g, '');
  }
  if (!values.LEGIFRANCE_CLIENT_ID || !values.LEGIFRANCE_CLIENT_SECRET) return null;
  return { CATLEG_LF_CLIENT_ID: values.LEGIFRANCE_CLIENT_ID, CATLEG_LF_CLIENT_SECRET: values.LEGIFRANCE_CLIENT_SECRET };
}

function programsRoot(cwd) {
  return path.join(cwd, '.piecemaker', 'catala');
}

export function listPrograms(cwd) {
  let entries = [];
  try {
    entries = fs.readdirSync(programsRoot(cwd), { withFileTypes: true });
  } catch {
    return [];
  }
  return entries
    .filter((entry) => entry.isDirectory() && NAME.test(entry.name) && fs.existsSync(path.join(programsRoot(cwd), entry.name, 'clerk.toml')))
    .map((entry) => entry.name)
    .sort();
}

export function selectProgram(cwd, name, language) {
  if (language === 'en') {
    const names = listPrograms(cwd);
    if (!names.length) throw new TypeError('No Catala program found. Create .piecemaker/catala/<program>/clerk.toml.');
    if (name === undefined && names.length > 1) throw new TypeError(`Several programs found. Set program to one of these names: ${names.join(', ')}.`);
    if (name !== undefined && (!NAME.test(name) || !names.includes(name))) throw new TypeError(`Unknown program "${name}". Set program to one of these names: ${names.join(', ')}.`);
    const selected = name ?? names[0];
    return { name: selected, directory: path.join(programsRoot(cwd), selected) };
  }
  if (name !== undefined) {
    if (!NAME.test(name)) throw new TypeError(`Nom de programme ${name} mal écrit. Format : ${NAME_SHAPE}.`);
    const directory = path.join(programsRoot(cwd), name);
    if (!fs.existsSync(path.join(directory, 'clerk.toml'))) throw new TypeError(`Programme Catala introuvable : .piecemaker/catala/${name}/clerk.toml.`);
    return { name, directory };
  }
  const names = listPrograms(cwd);
  if (!names.length) throw new TypeError('Aucun programme Catala : créez .piecemaker/catala/<nom>/clerk.toml.');
  if (names.length > 1) throw new TypeError(`Plusieurs programmes Catala (${names.join(', ')}) : indiquez --programme <nom>.`);
  return { name: names[0], directory: path.join(programsRoot(cwd), names[0]) };
}

const TASK_TYPES = ['litigation', 'transactional'];

function isDay(value) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}

function vigueurOf(context, program, flags = {}) {
  const taskDate = readJson(path.join(program.directory, 'tache.json'))?.date_vigueur;
  const [value, origine, libelle] = flags.au !== undefined && flags.au !== true ? [flags.au, '--au', 'date donnée par --au'] : taskDate !== undefined ? [taskDate, 'tache.json', 'date de tache.json'] : [];
  if (context.language === 'en' && value === undefined && flags.au === undefined) throw new Error('Add date_vigueur to tache.json or set date to today or YYYY-MM-DD.');
  if (context.language === 'en' && (flags.au === true || (value !== 'today' && !isDay(value)))) {
    const prefix = flags.au === true || value === '' ? '' : `Invalid date ${JSON.stringify(value)}. `;
    throw new Error(`${prefix}Set date to today or a valid date in YYYY-MM-DD format.`);
  }
  if (value === undefined) throw new Error('Date de vigueur absente : inscrivez date_vigueur dans tache.json ou passez --au, avec today ou AAAA-MM-JJ.');
  if (value === 'today') return { date: context.now().slice(0, 10), origine, libelle: `${libelle} (today)` };
  if (!isDay(value)) throw new Error(`${origine === '--au' ? '--au' : 'date_vigueur'} attend today ou une date valide AAAA-MM-JJ.`);
  return { date: value, origine, libelle };
}

function taskErrors(directory, files, language) {
  const en = language === 'en';
  const file = path.join(directory, 'tache.json');
  if (!fs.existsSync(file)) return [en ? 'Create tache.json with tache, type, date_vigueur and raisonnements.' : 'tâche absente : créez tache.json avec tache, type, date_vigueur et raisonnements.'];
  let task;
  try { task = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return [en ? 'Invalid JSON in tache.json. Correct the JSON syntax.' : 'tâche illisible : JSON invalide.']; }
  const sources = files.map((name) => fs.readFileSync(path.join(directory, name), 'utf8')).join('\n');
  const declared = (scope) => new RegExp(`(?:déclaration champ d'application|declaration scope)\\s+${String(scope).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*:`).test(sources);
  const parts = Array.isArray(task?.raisonnements) ? task.raisonnements : [];
  return [
    typeof task?.tache === 'string' && task.tache.trim() ? '' : en ? 'The task has no name. Set tache to a nonempty string.' : 'tâche sans nom : renseignez « tache ».',
    TASK_TYPES.includes(task?.type) ? '' : en ? `Unknown task type "${task?.type ?? ''}". Set type to litigation or transactional.` : `type de tâche inconnu : écrivez ${TASK_TYPES.join(', ')}.`,
    task?.date_vigueur === undefined
      ? en ? 'Add date_vigueur to tache.json. Use today or YYYY-MM-DD.' : 'date_vigueur absente : écrivez today ou AAAA-MM-JJ.'
      : task.date_vigueur === 'today' || isDay(task.date_vigueur) ? ''
      : en ? 'Invalid date_vigueur. Use today or YYYY-MM-DD.' : 'date_vigueur invalide : écrivez today ou AAAA-MM-JJ.',
    parts.length ? '' : en ? 'The task has no reasoning steps. Add at least one entry to raisonnements.' : 'tâche sans raisonnement : renseignez « raisonnements ».',
    ...parts.flatMap((part) => [
      part?.champ && declared(part.champ) ? '' : en ? `Unknown scope "${part?.champ ?? ''}". Set champ to a declared scope name.` : `raisonnement « ${part?.champ ?? ''} » : aucun champ d’application de ce nom.`,
      typeof part?.objectif === 'string' && part.objectif.trim() ? '' : en ? `Scope "${part?.champ ?? ''}" has no objective. Set objectif to a nonempty string.` : `raisonnement « ${part?.champ ?? ''} » sans objectif.`,
    ]),
  ].filter(Boolean);
}

export function sourceFiles(directory, relative = '') {
  const files = [];
  for (const entry of fs.readdirSync(path.join(directory, relative), { withFileTypes: true })) {
    const child = path.join(relative, entry.name);
    if (entry.isDirectory() && !IGNORED.has(entry.name) && !entry.name.startsWith('.')) files.push(...sourceFiles(directory, child));
    else if (entry.isFile() && SOURCE.test(entry.name)) files.push(child);
  }
  return files.sort();
}

export function sourcesDigest(directory, files) {
  const hash = crypto.createHash('sha256');
  for (const file of files) hash.update(`${file.split(path.sep).join('/')}\0`).update(fs.readFileSync(path.join(directory, file))).update('\0');
  return hash.digest('hex');
}

function isTestFile(directory, file) {
  return /#\[test\]/.test(fs.readFileSync(path.join(directory, file), 'utf8'));
}

export function toolCommand(pack, name, args, platform = process.platform, env = process.env) {
  const binary = pack.bin[name];
  if (!binary) throw new TypeError(`Outil Catala inconnu : ${name}. Outils : ${CATALA_TOOLS.join(', ')}.`);
  if (platform === 'win32' && /\.(?:cmd|bat)$/i.test(binary)) return { command: env.ComSpec || 'cmd.exe', args: ['/d', '/s', '/c', binary, ...args] };
  return { command: binary, args };
}

export function packEnv(pack, env = process.env) {
  return { ...env, ...pack.env, PATH: [...(pack.path || []), env.PATH || ''].join(path.delimiter) };
}

export function runProcess(command, args, { cwd, env, inherit = false, input, timeout } = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, env, timeout, windowsHide: true, stdio: inherit ? 'inherit' : [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'] });
    if (input !== undefined) child.stdin.end(input);
    let stdout = '';
    let stderr = '';
    child.stdout?.setEncoding('utf8');
    child.stderr?.setEncoding('utf8');
    child.stdout?.on('data', (chunk) => { stdout += chunk; });
    child.stderr?.on('data', (chunk) => { stderr += chunk; });
    child.on('error', (error) => resolve({ code: 127, stdout, stderr: stderr || error.message }));
    child.on('close', (code) => resolve({ code: code ?? 1, stdout, stderr }));
  });
}

function requirePack(context) {
  if (context.pack) return context.pack;
  const status = context.status;
  const detail = status ? ` État : ${status.state}${status.step ? `, étape ${status.step}` : ''}${status.error ? `, ${status.error}` : ''}.` : '';
  throw new Error(`Pack Catala non installé : l'app de bureau PieceMaker l'installe au démarrage.${detail}`);
}

function writeResult(directory, file, content) {
  const target = path.join(directory, 'resultats', file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const temporary = `${target}.tmp-${process.pid}`;
  fs.writeFileSync(temporary, typeof content === 'string' ? content : `${JSON.stringify(content, null, 2)}\n`);
  fs.renameSync(temporary, target);
}

export function compilerErrors(output, limit = 8) {
  const lines = [...new Set(output.split('\n').map((line) => line.trim()).filter((line) => /\[(?:ERROR|WARNING)\]/.test(line)).map((line) => line.replace(/\[(ERROR|WARNING)\] \d+\/\d+: /, '[$1] ')))];
  return lines.length > limit ? [...lines.slice(0, limit), `… ${lines.length - limit} autre(s) ligne(s) dans le journal.`] : lines;
}

export async function typecheckErrors(directory, file, content, { env = process.env, homeDir = os.homedir(), run = runProcess, timeout = 10000 } = {}) {
  const { pack } = findCatalaPack({ env, homeDir });
  if (!pack?.bin?.clerk || !fs.existsSync(path.join(directory, 'clerk.toml'))) return [];
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-catala-typecheck-'));
  try {
    fs.cpSync(directory, work, { recursive: true, filter: (source) => !IGNORED.has(path.basename(source)) });
    const copy = path.join(work, path.relative(directory, file));
    fs.mkdirSync(path.dirname(copy), { recursive: true });
    fs.writeFileSync(copy, content);
    const { command, args } = toolCommand(pack, 'clerk', [...TYPECHECK, ...sourceFiles(work)], process.platform, env);
    const result = await run(command, args, { cwd: work, env: packEnv(pack, env), timeout });
    if (result.code === 0) return [];
    const lines = new Set(`${result.stdout}${result.stderr}`.split('\n').map((line) => line.trim()));
    return [...lines].map((line) => line.match(COMPILER_ERROR)).filter((match) => match && !/^Required module not found/.test(match[3])).map(([, name, line, message]) => ({ file: name, line: Number(line), message }));
  } catch {
    return [];
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

async function parallel(items, work) {
  const results = [];
  let next = 0;
  await Promise.all(Array.from({ length: PARALLEL_CALLS }, async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await work(items[index]);
    }
  }));
  return results;
}

async function check(context, directory, name, tool, args, judge = (result) => result.code === 0, input) {
  const { command, args: argv } = toolCommand(context.pack, tool, args, context.platform, context.env);
  const started = Date.now();
  const result = await context.run(command, argv, { cwd: directory, env: packEnv(context.pack, context.env), ...(input === undefined ? {} : { input }) });
  const seconds = Math.round((Date.now() - started) / 10) / 100;
  writeResult(directory, `${name}.log`, `${result.stdout}${result.stderr}`);
  return { entry: { name, command: [tool, ...args].join(' '), exit_code: result.code, seconds, passed: judge(result) }, result };
}

function testSummary(stdout) {
  try {
    const report = JSON.parse(stdout);
    const scopes = report['test-results'].flatMap((file) => file.tests.scopes.map((scope) => ({ file: path.basename(file.file), ...scope })));
    return { report, scopes };
  } catch {
    return { report: null, scopes: [] };
  }
}

async function pythonTests(context, program, tests) {
  const started = Date.now();
  const entry = (exit_code) => ({ name: 'tests-python', command: 'catala python --whole-program --autotest + python --test', exit_code, seconds: Math.round((Date.now() - started) / 10) / 100, passed: exit_code === 0 });
  const prepared = await check(context, program.directory, 'python-preparation', 'clerk', ['run', '--backend=python', '--prepare-only', ...tests]);
  if (!prepared.entry.passed) return entry(prepared.entry.exit_code);
  const target = path.join(program.directory, '_build', PYTHON_PACKAGE);
  fs.rmSync(target, { recursive: true, force: true });
  fs.mkdirSync(target, { recursive: true });
  for (const library of [path.join(program.directory, '_build', 'libcatala', 'python'), path.join(program.directory, '_build', 'python')]) {
    for (const file of fs.existsSync(library) ? fs.readdirSync(library) : []) if (file.endsWith('.py')) fs.copyFileSync(path.join(library, file), path.join(target, file));
  }
  const logs = [];
  let exitCode = 0;
  for (const test of tests) {
    const module = path.basename(test).replace(SOURCE, '').replace(/\W/g, '_');
    const compiled = await check(context, program.directory, 'python-compilation', 'catala', ['python', '--whole-program', '--autotest', test, '-I', '.', '-o', path.join('_build', PYTHON_PACKAGE, `${module}.py`)]);
    if (!compiled.entry.passed) {
      exitCode ||= compiled.entry.exit_code;
      logs.push(`${test}: compilation échouée\n${compiled.result.stdout}${compiled.result.stderr}`);
      continue;
    }
    const script = `import runpy, sys; sys.path[:0] = ['_build', ${JSON.stringify(path.join('_build', PYTHON_PACKAGE))}]; runpy.run_module('${PYTHON_PACKAGE}.${module}', run_name='__main__')`;
    const result = await context.run(context.python, ['-I', '-c', script, '--test'], { cwd: program.directory, env: context.env });
    logs.push(`${test}: code ${result.code}\n${result.stdout}${result.stderr}`);
    exitCode ||= result.code;
  }
  writeResult(program.directory, 'tests-python.log', logs.join('\n'));
  return entry(exitCode);
}

async function clerkTests(context, program, tests) {
  const started = Date.now();
  const digest = sourcesDigest(program.directory, sourceFiles(program.directory));
  const reports = [];
  let failed = false;
  for (const [index, file] of tests.entries()) {
    const report = path.join('resultats', `tests-${index}.report`);
    fs.rmSync(path.join(program.directory, report), { force: true });
    const outcome = await check(context, program.directory, `tests-${index}`, 'clerk', ['runtest', '--whole-program', '-I', '.', '--code-coverage', ...(context.pack.env?.CATALA_STDLIB ? [`--catala-opts=--stdlib=${context.pack.env.CATALA_STDLIB}`] : []), `--report=${report}`, file]);
    failed ||= !outcome.entry.passed;
    if (fs.existsSync(path.join(program.directory, report))) reports.push(report);
  }
  const { entry, result } = await check(context, program.directory, 'tests', 'clerk', ['report', '--json', '--code-coverage', ...reports]);
  const summary = testSummary(result.stdout);
  if (summary.report) writeResult(program.directory, 'tests.json', { ...summary.report, sources_sha256: digest });
  return { entry: { ...entry, command: 'clerk runtest --whole-program + clerk report --json', seconds: Math.round((Date.now() - started) / 10) / 100, passed: !failed && reports.length === tests.length && entry.passed && summary.scopes.length > 0 && summary.scopes.every((scope) => scope.success) }, scopes: summary.scopes };
}

async function correctedCitations(context, program) {
  const report = await context.citations({ cwd: program.root, programme: program.name });
  for (const result of report.results ?? []) {
    if (!result.correction || !path.resolve(result.origin).startsWith(path.resolve(program.directory) + path.sep)) continue;
    const content = fs.readFileSync(result.origin, 'utf8');
    if (content.includes(result.correction.avant)) fs.writeFileSync(result.origin, content.replace(result.correction.avant, () => result.correction.apres));
    result.quote = result.correction.apres;
  }
  return report;
}

function citationDetails(cited, contents, program) {
  const reasons = {
    'Lien de source absent.': 'The source link is missing.',
    'Source non prise en charge par le contrôle existant.': 'This source is not supported.',
    'Source absente du programme Catala.': 'The source is missing from the program.',
    'Citation absente du programme Catala.': 'The quote is missing from the program.',
    'Pièce ou texte converti indisponible dans le dossier.': 'The document or its converted text is unavailable.',
    'Texte officiel indisponible.': 'The official text is unavailable.',
    'Pièce hors du dossier.': 'The document is outside the case folder.',
    'Aucun extrait cité.': 'The quote is missing.',
    'Citation non retrouvée dans la source.': 'The source does not contain the quote.',
  };
  const results = cited.results ?? [];
  const failed = results.filter((result) => result.verified === false || ['failed', 'missing'].includes(result.status));
  const lines = [`${results.length - failed.length}/${results.length} citations verified.`];
  const fixes = new Set();
  for (const result of failed) {
    const file = path.isAbsolute(result.origin) ? path.relative(program.directory, result.origin) : result.origin;
    const rows = contents.find(({ name }) => name === file)?.content.split(/\r?\n/) ?? [];
    const id = result.id || result.target?.match(/(?:LEGIARTI|JORFARTI|JURITEXT|CETATEXT|CONSTEXT)\d+|[a-f0-9]{24}/i)?.[0] || result.target || result.label;
    const markers = [result.target, id, result.label, result.quote].filter(Boolean);
    const heading = rows.findIndex((row) => /^#{1,6}\s/.test(row) && row.includes(id));
    const line = result.line ?? (heading + 1 || markers.map((marker) => rows.findIndex((row) => row.includes(marker)) + 1).find(Boolean));
    let reason = reasons[result.message];
    if (/Identifiants Légifrance manquants/i.test(result.message)) {
      reason = 'Légifrance credentials are missing.';
      fixes.add('Configure Légifrance in PieceMaker settings.');
    } else if (!reason && (/^(?:LEGIARTI|JORFARTI|JURITEXT|CETATEXT|CONSTEXT)\d+$/.test(id) || /Légifrance|Legifrance|Erreur.*outil|tool error/i.test(result.message))) {
      reason = 'Légifrance returned an error.';
      fixes.add('See resultats/citations.json.');
    } else {
      reason ??= 'Cannot verify this source. See resultats/citations.json.';
      fixes.add('Check each source ID and copy the exact quote from the source.');
    }
    lines.push(`${file}:${line || '?'} — ${id}: ${reason}`);
  }
  for (const result of results) {
    if (result.recours?.length) lines.push(`${result.id}: See the appeal history in resultats/citations.json.`);
  }
  lines.push(...fixes);
  return lines.join('\n  ');
}

function verificationText(report, program, contents, cited, formatted, documentationMessages) {
  const names = { typecheck: 'type check', 'tests-python': 'Python tests', preuve: 'proof', explication: 'explanation' };
  const messages = {
    'Pack Catala absent.': 'Start the PieceMaker desktop app to install the Catala pack.',
    'Compilation non validée.': 'Fix the type check errors first.',
    'Aucun scénario #[test].': 'Add a #[test] scenario.',
    'Python partagé absent.': 'The shared Python installation is missing.',
    'Preuve indisponible dans ce pack.': 'This Catala pack does not support proofs.',
    'Aucun champ métier à prouver.': 'Add a scope to prove.',
    'Aucun scénario réussi identifiable pour expliquer son exécution.': 'No passing scenario is available for explanation.',
    'catala explain échoue sur un scénario dont le test réussit.': 'Catala could not explain a passing scenario.',
    'Identifiants PISTE absents.': 'PISTE credentials are missing. Configure Légifrance in PieceMaker settings.',
    'Contrôle de citations indisponible : serveur PieceMaker requis.': 'Start the PieceMaker server to check citations.',
    'Code modifié pendant la vérification : relancez verifier.': 'The sources changed. Run verify_program again.',
  };
  const lines = [`Program ${program.name}: ${report.passed ? 'passed' : 'failed'}.`];
  for (const entry of report.checks) {
    let message = messages[entry.message];
    if (entry.name === 'citations' && cited && !cited.error) {
      message = cited.results?.length ? citationDetails(cited, contents, program) : entry.passed ? 'No external citations.' : 'Add source links and exact quotes.';
    } else if (entry.name === 'format' && formatted && entry.status !== 'blocked') {
      message = formatted.rewritten.length ? `Reformatted: ${formatted.rewritten.join(', ')}.` : '';
    } else if (!message && ['tests', 'explication'].includes(entry.name) && entry.exit_code !== 1) {
      message = entry.message;
    } else if (!message && entry.name === 'preuve' && entry.message) {
      message = entry.message
        .replaceAll('aucune obligation produite', 'No proof obligations generated.')
        .replaceAll('Aucun champ à prouver.', 'No scope to prove.')
        .replaceAll('Inventaire des champs échoué.', 'Cannot list scopes.')
        .replaceAll('variable(s) non couverte(s) par Z3', 'variables outside Z3 coverage')
        .replaceAll('Les autres obligations sont prouvées.', 'All other obligations passed.')
        .replaceAll('ligne ', 'line ')
        .replaceAll('contre-exemple', 'counterexample')
        .replace(/catala proof a échoué \(code (\d+)\) : lisez/g, 'catala proof failed (code $1). See');
    }
    if (entry.name === 'catleg' && !entry.passed && !message && entry.exit_code === 0) message = 'Check the article IDs and validity dates in resultats/catleg.json.';
    if (!entry.passed && !message && !entry.errors?.length) message = `See resultats/${entry.name}.log.`;
    lines.push(`- ${names[entry.name] ?? entry.name}: ${entry.status}${message ? ` — ${message}` : ''}${entry.files?.length ? ` (${entry.files.join(', ')})` : ''}`);
    for (const error of (entry.name === 'documentation' ? documentationMessages : entry.errors) ?? []) {
      if (entry.name === 'documentation') lines.push(`  ${error}`);
      else if (entry.name === 'explication') lines.push(`  ${error.split(' — ')[0]} — Check the scenario inputs in resultats/explication.log.`);
      else lines.push('  ' + error.replace(/test sans assertion.*$/, 'Add an assertion for the expected result.').replace(/— Renommez le fichier « (.*?) » en « (.*?) ».*/, 'Rename $1 to $2.').replace('autre(s) ligne(s) dans le journal.', 'more lines in the log.'));
    }
    for (const warning of entry.name === 'explication' ? entry.warnings ?? [] : []) lines.push(`  ${warning.split(' — ')[0]} — catala explain drew no graph. The execution trace is used instead; do not change the program.`);
  }
  lines.push(`Reports: .piecemaker/catala/${program.name}/resultats/`);
  return lines.join('\n');
}

async function verifier(context, program, flags = {}) {
  const files = sourceFiles(program.directory);
  if (!files.length && context.language === 'en') throw new TypeError(`Add a .catala_fr file to program "${program.name}".`);
  if (!files.length) throw new TypeError(`Aucun fichier .catala_fr dans .piecemaker/catala/${program.name}/.`);
  vigueurOf(context, program, flags);
  const started = context.now();
  const formatted = context.pack ? await formatSources(context, program, files) : null;
  const cited = context.citations ? await correctedCitations(context, program).catch((error) => ({ error })) : null;
  const digest = sourcesDigest(program.directory, files);
  const previous = readJson(path.join(program.directory, 'resultats', 'explication.json'));
  for (const file of ['preuve.json', 'catleg.json', 'citations.json', 'tests.json', 'explication.json', 'explication.dot', 'scenarios.json']) fs.rmSync(path.join(program.directory, 'resultats', file), { force: true });
  const checks = [];
  const provenanceCache = new Map();
  const record = async (name, command, work) => {
    let entry;
    const begin = Date.now();
    fs.rmSync(path.join(program.directory, 'resultats', `${name}.log`), { force: true });
    try { entry = { name, command, exit_code: 0, seconds: 0, ...await work() }; }
    catch (error) {
      entry = { name, command, exit_code: 1, passed: false, message: error.message };
      writeResult(program.directory, `${name}.log`, error.message);
    }
    entry.status ??= entry.passed ? 'passed' : 'failed';
    entry.seconds = Math.round((Date.now() - begin) / 10) / 100;
    if (!fs.existsSync(path.join(program.directory, 'resultats', `${name}.log`))) writeResult(program.directory, `${name}.log`, entry.message || entry.status);
    checks.push(entry);
    return entry;
  };
  const contents = files.map((file) => ({ name: file, content: fs.readFileSync(path.join(program.directory, file), 'utf8') }));
  const contract = readJson(path.join(program.directory, 'tache.json'))?.type === 'transactional';
  const documentationErrors = (language) => {
    const errors = contents.flatMap(({ name, content }) => catalaDocumentation(content, { test: /^test_/.test(path.basename(name)), contract, language }).errors.map((error) => `${name}:${error.line}: ${error.message}`));
    errors.push(...taskErrors(program.directory, files, language).map((message) => `tache.json:1: ${message}`));
    return errors;
  };
  let documentationMessages;
  await record('documentation', 'Titres, sources juridiques des règles, ouverture des blocs', async () => {
    const errors = documentationErrors('fr');
    if (errors.length && context.language === 'en') documentationMessages = documentationErrors('en');
    return { passed: !errors.length, exit_code: errors.length ? 1 : 0, errors };
  });
  const missing = (message) => ({ exit_code: null, passed: false, status: 'missing', message });
  const blocked = (message) => ({ exit_code: null, passed: false, status: 'blocked', message });
  const execution = async () => {
    const typed = await record('typecheck', 'clerk typecheck', async () => {
      if (!context.pack) return missing('Pack Catala absent.');
      const { entry, result } = await check(context, program.directory, 'typecheck', 'clerk', [...TYPECHECK, ...files], (outcome) => outcome.code === 0 && !/\[WARNING\]/.test(`${outcome.stdout}${outcome.stderr}`));
      return entry.passed ? entry : { ...entry, errors: compilerErrors(`${result.stdout}${result.stderr}`).flatMap(moduleNameFix) };
    });
    await record('format', 'catala-format', async () => {
      if (!context.pack) return missing('Pack Catala absent.');
      if (!typed.passed) return blocked('Compilation non validée.');
      writeResult(program.directory, 'format.log', formatted.log);
      return { passed: !formatted.failed.length, exit_code: formatted.failed.length ? 1 : 0, files: formatted.failed, message: formatted.rewritten.length ? `reformatés : ${formatted.rewritten.join(', ')}` : '' };
    });
    const tests = files.filter((file) => isTestFile(program.directory, file));
    let scopes = [];
    await record('tests', 'clerk runtest + clerk report', async () => {
      if (!typed.passed) return blocked('Compilation non validée.');
      if (!tests.length) return missing('Aucun scénario #[test].');
      const tested = await clerkTests(context, program, tests);
      scopes = tested.scopes;
      const failed = scopes.filter((scope) => !scope.success);
      const errors = failed.flatMap((scope) => (scope.errors || []).map((error) => `${scope.file}:${error.location?.range?.start?.line ?? '?'} › ${scope.scope_name} : ${error.message}`));
      const empty = tests.flatMap((file) => testsWithoutAssertion(fs.readFileSync(path.join(program.directory, file), 'utf8')).map(({ scope, line }) => `${file}:${line} › ${scope} : test sans assertion, il réussit toujours. Ajoutez une assertion sur le résultat attendu.`));
      errors.push(...empty);
      return { ...tested.entry, passed: tested.entry.passed && !empty.length, message: failed.map((scope) => `${scope.file} › ${scope.scope_name}`).join(', '), ...(errors.length ? { errors: errors.slice(0, 8) } : {}) };
    });
    await record('tests-python', 'clerk run --backend=python + python --test', async () => {
      if (!typed.passed) return blocked('Compilation non validée.');
      if (!context.python || !tests.length) return missing(!context.python ? 'Python partagé absent.' : 'Aucun scénario #[test].');
      return pythonTests(context, program, tests);
    });
    await record('preuve', 'catala dependency-graph + catala proof', async () => {
      if (!typed.passed) return blocked('Compilation non validée.');
      if (!context.pack.proof) return missing('Preuve indisponible dans ce pack.');
      const reports = [], logs = [];
      for (const file of files.filter((file) => !isTestFile(program.directory, file))) {
        try {
          const listed = await check(context, program.directory, 'champs', 'catala', ['dependency-graph', '--color=never', '-I', '.', file]);
          if (!listed.entry.passed) throw new Error(listed.result.stderr || 'Inventaire des champs échoué.');
          const names = Object.values(JSON.parse(listed.result.stdout).inter_scopes.nodes);
          if (!names.length) throw new Error('Aucun champ à prouver.');
          for (const scope of names) {
            try {
              await preuve(context, program, { fichier: file, scope });
              reports.push(readJson(path.join(program.directory, 'resultats', 'preuve.json')));
              logs.push(fs.readFileSync(path.join(program.directory, 'resultats', 'preuve.log'), 'utf8'));
            } catch (error) { reports.push({ fichier: file, scope, passed: false, checks: [], obligations: 0, conflits: 0, error: error.message }); logs.push(`${file} › ${scope}: ${error.message}`); }
          }
        } catch (error) { reports.push({ fichier: file, scope: '', passed: false, checks: [], obligations: 0, conflits: 0, error: error.message }); logs.push(`${file}: ${error.message}`); }
      }
      const report = { started_utc: started, finished_utc: context.now(), programme: program.name, fichier: 'Fichiers métier', scope: `${reports.length} champ(s)`, passed: reports.length > 0 && reports.every((item) => item.passed), obligations: reports.reduce((n, item) => n + item.obligations, 0), conflits: reports.reduce((n, item) => n + item.conflits, 0), vides: reports.reduce((n, item) => n + (item.vides ?? 0), 0), non_couvertes: reports.reduce((n, item) => n + (item.non_couvertes ?? 0), 0), checks: reports.flatMap((item) => item.checks), scopes: reports, sources_sha256: digest };
      writeResult(program.directory, 'preuve.json', report);
      writeResult(program.directory, 'preuve.log', logs.join('\n'));
      const failures = reports.filter((item) => !item.passed).map((item) => `${item.fichier}${item.scope ? ` › ${item.scope}` : ''} : ${item.error ?? item.checks[0].message}`);
      return { passed: report.passed, message: failures.join(' · ') || reports.map((item) => item.checks[0].message).filter(Boolean).join(' '), ...(!reports.length ? missing('Aucun champ métier à prouver.') : {}) };
    });
    await record('explication', 'catala explain', async () => {
      if (!typed.passed) return blocked('Compilation non validée.');
      const scenarios = [], logs = [];
      for (const scope of scopes) {
        const matching = tests.filter((file) => path.basename(file) === scope.file);
        if (matching.length !== 1) continue;
        const trace = await explainScenario(context, program, matching[0], scope.scope_name, provenanceCache);
        scenarios.push({ ...trace.report, test_reussi: scope.success, graphe: trace.graphe, message: trace.message });
        logs.push(`${matching[0]} › ${scope.scope_name}\n${trace.message || 'Graphe calculé.'}`);
      }
      writeResult(program.directory, 'scenarios.json', { sources_sha256: digest, scenarios });
      writeResult(program.directory, 'explication.log', logs.join('\n'));
      const valid = scenarios.filter((scenario) => scenario.test_reussi && scenario.passed);
      const selected = valid.find((scenario) => scenario.scope === previous?.scope && scenario.fichier === previous?.fichier) ?? valid[0];
      const crashed = scenarios.filter((scenario) => scenario.test_reussi && !scenario.passed);
      if (!selected && crashed.length) return { passed: false, exit_code: 1, message: 'catala explain échoue sur un scénario dont le test réussit.', errors: crashed.map(explainFailure) };
      if (!selected) return blocked('Aucun scénario réussi identifiable pour expliquer son exécution.');
      const { graphe, message, test_reussi, ...report } = selected;
      writeResult(program.directory, 'explication.json', report);
      writeResult(program.directory, 'explication.dot', graphe);
      return { passed: scenarios.every((scenario) => scenario.passed), warnings: scenarios.filter((scenario) => scenario.passed && !scenario.graphe).map(missingGraph), message: scenarios.filter((scenario) => !scenario.passed).map((scenario) => `${scenario.fichier} › ${scenario.scope}`).join(', ') };
    });
  };
  await Promise.all([
    execution(),
    record('catleg', 'catleg check-expiry', async () => {
      if (!context.python || !context.credentials) return missing(!context.python ? 'Python partagé absent.' : 'Identifiants PISTE absents.');
      await catleg(context, program, { au: flags.au });
      const report = readJson(path.join(program.directory, 'resultats', 'catleg.json'));
      return { passed: report.passed, message: report.message ?? report.fichiers.filter((file) => !file.passed && !file.skipped).flatMap((file) => file.messages).join(' · ') };
    }),
    record('citations', 'Contrôle des citations PieceMaker', async () => {
      if (!context.citations) return missing('Contrôle de citations indisponible : serveur PieceMaker requis.');
      if (cited.error) throw cited.error;
      const report = contract && !cited.results?.length ? { ...cited, passed: true, status: 'passed', message: 'Aucun texte externe cité : les clauses figurent dans le programme.' } : cited;
      writeResult(program.directory, 'citations.json', { ...report, sources_sha256: digest, started_utc: started, finished_utc: context.now() });
      return { passed: report.passed, status: report.status, message: [report.message, ...(report.warnings ?? []), ...(report.results ?? []).flatMap((result) => result.mention ? [`${result.label || result.target} : ${result.mention}`] : [])].join(' · ') };
    }),
  ]);
  const changed = digest !== sourcesDigest(program.directory, sourceFiles(program.directory));
  if (changed) { checks.push({ name: 'sources', command: '', exit_code: 1, seconds: 0, passed: false, status: 'blocked', message: 'Code modifié pendant la vérification : relancez verifier.' }); writeResult(program.directory, 'explication.dot', ''); }
  const order = ['documentation', 'typecheck', 'format', 'tests', 'tests-python', 'preuve', 'catleg', 'citations', 'explication', 'sources'];
  checks.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name));
  const report = { started_utc: started, finished_utc: context.now(), programme: program.name, passed: checks.every((entry) => entry.passed), sources_sha256: digest, checks };
  writeResult(program.directory, 'verification.json', report);
  if (context.language === 'en') return verificationText(report, program, contents, cited, formatted, documentationMessages);
  const labels = { passed: 'ok', failed: 'échec', blocked: 'bloqué', missing: 'non effectué' };
  return [`Programme ${program.name} : ${report.passed ? 'vérifié' : 'à corriger'}.`, ...checks.map((entry) => `- ${entry.name} : ${labels[entry.status]}${entry.message ? ` — ${entry.message}` : ''}${entry.files?.length ? ` (${entry.files.join(', ')})` : ''}${entry.errors?.length ? `\n  ${entry.errors.join('\n  ')}` : ''}${entry.warnings?.length ? `\n  ${entry.warnings.join('\n  ')}` : ''}`), `Détail : .piecemaker/catala/${program.name}/resultats/`].join('\n');
}

async function formatSources(context, program, files, errorsOnly = false) {
  const failed = [], rewritten = [], logs = [];
  for (const file of files) {
    const before = fs.readFileSync(path.join(program.directory, file), 'utf8');
    const { result } = await check(context, program.directory, 'format', 'catala-format', ['--in-place', file]);
    if (result.code !== 0) failed.push(file);
    else if (fs.readFileSync(path.join(program.directory, file), 'utf8') !== before) rewritten.push(file);
    if (errorsOnly && result.code === 0) continue;
    logs.push(`${file}:\n${result.code !== 0 ? result.stdout + result.stderr : rewritten.includes(file) ? 'Reformaté.' : 'Conforme.'}`);
  }
  return { failed, rewritten, log: logs.join('\n') };
}

async function formater(context, program) {
  const { failed, rewritten, log } = await formatSources(context, program, sourceFiles(program.directory), context.language === 'en');
  if (context.language === 'en') {
    if (failed.length) throw new Error(`${program.name}: catala-format failed on ${failed.join(', ')}.\n${log}`);
    return rewritten.length
      ? `${program.name}: ${rewritten.length} file${rewritten.length === 1 ? '' : 's'} formatted: ${rewritten.join(', ')}.`
      : `${program.name}: no change, files already formatted.`;
  }
  if (failed.length) throw new Error(`catala-format a échoué sur ${failed.join(', ')} :\n${log}`);
  return rewritten.length ? `Formatés : ${rewritten.join(', ')}.` : 'Déjà formatés.';
}

function defaultProofFile(program) {
  const files = sourceFiles(program.directory).filter((file) => !isTestFile(program.directory, file));
  if (files.length !== 1) throw new TypeError(`Indiquez --fichier parmi : ${sourceFiles(program.directory).join(', ')}.`);
  return files[0];
}

function proofWarnings(output) {
  const blocks = [];
  let open = null;
  for (const line of output.split('\n')) {
    if (line.includes('[WARNING]')) blocks.push(open = [`│  ${line.replace(/^.*\[WARNING\][─\s]*/, '')}`]);
    else if (/^\s*└─/.test(line)) open = null;
    else if (open) open.push(line);
  }
  return blocks.map((block) => {
    const text = block.map((line) => line.match(/^\s*│ {2}(\S.*)$/)?.[1]).filter(Boolean).join(' ').replace(/:$/, '');
    const place = block.join('\n').match(/─➤ (\S+?):(\d+)\./);
    const example = block.map((line) => line.match(/^\s*--> (.*)$/)?.[1]).filter(Boolean).map((value) => value.replace(' : ', ' = '));
    return `${text}${place ? ` (${place[1]}, ligne ${place[2]})` : ''}${example.length ? ` — contre-exemple : ${example.join(', ')}` : ''}`;
  });
}

function explainCause({ fichier, scope, message }) {
  const place = message.match(/─➤ (\S+?):(\d+)\./);
  const error = message.split('\n').map((line) => line.match(/^\s*│ {2}(\S.*)$/)?.[1] ?? '').join('\n').split(/\n{2,}/).map((text) => text.trim().replace(/\n/g, ' ')).find((text) => text && !/bug in the compiler|Please report/.test(text)) ?? message.trim().split('\n')[0];
  return `${fichier} › ${scope}${place ? ` (${place[1]}:${place[2]})` : ''} : ${error}`;
}

function explainFailure(scenario) {
  const { message } = scenario;
  const condition = message.match(/value ø[\s\S]*?(?:contexte|entrée) (\S+) condition/)?.[1];
  const advice = /ø|∅/.test(message) ? `Le scénario laisse une entrée condition sans valeur : écrivez « règle calcul.${condition ?? '<condition>'} non rempli » pour chaque condition fausse.` : 'Lisez resultats/explication.log et réécrivez la règle désignée.';
  return `${explainCause(scenario)} — ${advice}`;
}

function missingGraph(scenario) {
  return `${explainCause(scenario)} — graphe catala explain indisponible ; le parcours utilise la trace d'exécution, le programme n'est pas à corriger.`;
}

function moduleNameFix(line) {
  const [, module, file] = line.match(/Module declared as (\S+), which does not match the file name "([^"]+)"/) ?? [];
  return module ? [line, `— Renommez le fichier « ${file} » en « ${module}.catala_fr » et gardez « > Module ${module} » : un nom de module n'a pas de tiret. Le dossier du programme garde son nom.`] : [line];
}

function uncoveredNote(variables) {
  return variables.length ? `${variables.length} variable(s) non couverte(s) par Z3 : ${variables.join(', ')}. Les autres obligations sont prouvées.` : '';
}

function scopeInputs(directory, file) {
  const source = fs.readFileSync(path.join(directory, file), 'utf8');
  const inputs = new Map();
  let scope;
  for (const line of source.split(/\r?\n/)) {
    const code = line.trim().replace(/^#\[test\]\s*/, '');
    if (/^(?:déclaration|declaration|champ d'application|scope)\s|^```/.test(code)) {
      scope = code.match(/^(?:déclaration champ d'application|declaration scope)\s+([\p{L}\p{N}_]+)\s*:/u)?.[1];
      if (scope) inputs.set(scope, false);
    }
    if (scope && /^(?:entrée|input)\s/.test(code)) inputs.set(scope, true);
  }
  return inputs;
}

function explanationFiles(directory, files) {
  return files.filter((file) => [...scopeInputs(directory, file).values()].includes(false));
}

function scopeInputMessage(directory, files, scope, run = false) {
  const choices = explanationFiles(directory, files);
  const file = choices.find((name) => isTestFile(directory, name)) ?? choices[0];
  const next = file ? `Call ${run ? 'run_scenario' : 'explain'} with file ${file} and omit scope to list them.` : 'Add a test scope without inputs.';
  return `${scope} needs inputs. ${run ? 'Run' : 'Explain'} needs a scope without inputs. ${next}`;
}

function requireAgentName(field, value, names, scope) {
  if (names.includes(value)) return;
  const location = scope ? ` in ${scope}` : '';
  const unknown = typeof value === 'string' && value.trim() ? `Unknown ${field} ${JSON.stringify(value)}${location}. ` : '';
  const choices = field === 'file' ? 'paths' : 'names';
  throw new TypeError(`${unknown}Set ${field} to one of these ${choices}${location}: ${names.join(', ')}.`);
}

async function agentScopeFile(context, program, flags, files = sourceFiles(program.directory)) {
  let file = flags.fichier;
  if (!files.length) throw new TypeError('Add a Catala source file to the program.');
  if (file === undefined) {
    const sources = files.filter((name) => !isTestFile(program.directory, name));
    if (sources.length === 1) file = sources[0];
  }
  requireAgentName('file', file, files);
  const { command, args } = toolCommand(context.pack, 'catala', ['dependency-graph', '--color=never', '-I', '.', file], context.platform, context.env);
  const graph = await context.run(command, args, { cwd: program.directory, env: packEnv(context.pack, context.env) });
  if (graph.code !== 0) throw new Error(`Cannot list scopes in ${file}. Run verify_program.`);
  const scopes = Object.values(JSON.parse(graph.stdout).inter_scopes.nodes);
  if (context.commande === 'expliquer' || context.commande === 'executer') {
    const inputs = scopeInputs(program.directory, file);
    if (inputs.get(flags.scope)) throw new TypeError(scopeInputMessage(program.directory, files, flags.scope, context.commande === 'executer'));
    const available = inputs.size ? scopes.filter((name) => inputs.get(name) === false) : scopes;
    if (!available.length) {
      const choices = explanationFiles(program.directory, files.filter((name) => name !== file));
      const next = choices.length ? `Set file to one of these paths: ${choices.join(', ')}.` : 'Add a test scope without inputs.';
      throw new TypeError(`No scopes without inputs in ${file}. ${next}`);
    }
    requireAgentName('scope', flags.scope, available);
    return file;
  }
  if (!scopes.length) throw new TypeError(`No scopes found in ${file}. Select a file with a scope declaration.`);
  requireAgentName('scope', flags.scope, scopes);
  return file;
}

async function preuve(context, program, flags) {
  const agent = context.language === 'en' && context.commande === 'preuve';
  if (!context.pack.proof) throw new Error(agent ? 'This Catala pack does not support proof with Z3.' : 'La preuve n’est pas disponible dans ce pack Catala.');
  if (flags.whole_program) throw new TypeError('Preuve --whole-program refusée : Catala 1.3 peut masquer des conflits dans ce mode.');
  if (!agent && (!flags.scope || flags.scope === true)) throw new TypeError('Indiquez --scope <ChampDApplication>.');
  const file = agent ? await agentScopeFile(context, program, flags) : flags.fichier && flags.fichier !== true ? flags.fichier : defaultProofFile(program);
  const started = context.now();
  const args = ['proof', '--debug', '--color=never', '-I', '.', file, '-s', String(flags.scope)];
  const { entry, result } = await check(context, program.directory, 'preuve', 'catala', args);
  const output = `${result.stdout}${result.stderr}`;
  const obligations = output.split(PROOF_OBLIGATION).length - 1;
  const warnings = proofWarnings(output);
  const uncovered = warnings.map((warning) => warning.match(Z3_UNTRANSLATED)).filter(Boolean).map(([, variable, reason]) => `${variable}${reason ? ` (${reason})` : ''}`);
  const failures = [...warnings.filter((warning) => !Z3_UNTRANSLATED.test(warning)), ...(obligations ? [] : ['aucune obligation produite'])];
  if (!failures.length && !(result.code === 0 && (uncovered.length || result.stdout.includes(PROOF_OK)))) failures.push(`catala proof a échoué (code ${result.code}) : lisez resultats/preuve.log`);
  entry.passed = !failures.length;
  entry.message = failures.join(' ; ') || uncoveredNote(uncovered);
  const report = { started_utc: started, finished_utc: context.now(), programme: program.name, fichier: file, scope: String(flags.scope), passed: entry.passed, obligations, conflits: (output.match(/At least two exceptions overlap/g) || []).length, vides: (output.match(/This variable might return an empty error/g) || []).length, non_couvertes: uncovered.length, checks: [entry] };
  writeResult(program.directory, 'preuve.json', report);
  if (agent) {
    const proved = entry.passed && !uncovered.length;
    const names = (variables) => variables.length ? ` (${variables.slice(0, 5).join(', ')})` : '';
    const affected = (pattern) => names([...output.matchAll(pattern)].map((match) => match[1]));
    const conflicts = affected(/\[([^\]\n]+)\] At least two exceptions overlap/g);
    const missing = affected(/\[([^\]\n]+)\] This variable might return an empty error/g);
    return [
      `Program: ${program.name}. File: ${file}. Scope: ${flags.scope}. Result: ${proved ? 'proved' : 'not proved'}.`,
      `Proof obligations: ${obligations}. Conflicts: ${report.conflits}${conflicts}. Missing cases: ${report.vides}${missing}.`,
      `Uncovered variables: ${uncovered.length}${names(uncovered.map((item) => item.split(' ')[0]))}.`,
      proved ? 'Run verify_program to check the full program.' : `Check .piecemaker/catala/${program.name}/resultats/preuve.log and run prove again.`,
    ].join('\n');
  }
  return `Preuve ${file} › ${flags.scope} : ${entry.passed ? `aucune erreur sur les obligations produites.${entry.message ? ` ${entry.message}` : ''}` : `échec — ${entry.message}.`}\n${output.trim()}\nDétail : .piecemaker/catala/${program.name}/resultats/preuve.json`;
}

function explanationSummary(report, graphe) {
  let formulas = 0;
  let conditions = 0;
  const outputs = [];
  function visit(events) {
    for (const { element, value, trace } of events) {
      if (element?.kind === 'scope_var' && element.input !== 'only_input') {
        if (typeof value === 'boolean') conditions++;
        else formulas++;
        if (element.output && value !== undefined && outputs.length < 5) {
          const text = JSON.stringify(value);
          outputs.push(`${element.name} = ${text.length > 100 ? text.slice(0, 97) + '...' : text}`);
        }
      }
      if (trace) visit(trace);
    }
  }
  visit(report.provenance.trace);
  if (!report.provenance.trace.length) {
    const inputs = new Set(graphe.match(/subgraph\s+cluster_inputs\s*\{([^}]*)\}/)?.[1].match(/\bx\d+\b/g));
    for (const [, id, attributes] of graphe.matchAll(/\b(x\d+)\s*\[\s*label\s*=([^\]]*)\]/g)) {
      if (inputs.has(id) || /shape\s*=\s*plaintext/.test(attributes)) continue;
      if (/style\s*=\s*"[^"]*dashed/.test(attributes)) conditions++;
      else formulas++;
    }
  }
  const base = `.piecemaker/catala/${report.programme}/resultats/explication`;
  return [
    `Program: ${report.programme}. File: ${report.fichier}. Scope: ${report.scope}.`,
    `Formulas: ${formulas}. Conditions: ${conditions}.`,
    ...outputs,
    `Graph: ${base}.${graphe ? 'dot' : 'json'}`,
    'Open the graph to see how each value is computed.',
  ].join('\n');
}

async function expliquer(context, program, flags) {
  const agent = context.language === 'en' && context.commande === 'expliquer';
  if (!agent && (!flags.scope || flags.scope === true)) throw new TypeError('Indiquez --scope <ChampSansEntrees>.');
  const files = sourceFiles(program.directory);
  const file = agent ? await agentScopeFile(context, program, flags, files) : flags.fichier && flags.fichier !== true ? String(flags.fichier) : files.length === 1 ? files[0] : null;
  if (!file || !files.includes(file)) throw new TypeError(`Indiquez --fichier parmi : ${files.join(', ')}.`);
  const { report, graphe, message } = await explainScenario(context, program, file, String(flags.scope));
  writeResult(program.directory, 'explication.dot', graphe);
  writeResult(program.directory, 'explication.json', report);
  if (agent) {
    if (report.passed) return explanationSummary(report, graphe);
    if (/\binputs?\b|entrées?/i.test(message)) throw new TypeError(scopeInputMessage(program.directory, files, flags.scope));
    const cause = report.sources_sha256 !== sourcesDigest(program.directory, sourceFiles(program.directory)) ? 'The sources changed during execution.'
      : /assertion/i.test(message) ? 'A scope assertion failed.'
      : /division by zero/i.test(message) ? 'The calculation divided by zero.'
      : report.checks[0].passed ? 'Catala returned no graph or trace.'
      : `Catala could not explain ${flags.scope} (exit code ${report.checks[0].exit_code}).`;
    throw new Error(`${cause} Check .piecemaker/catala/${program.name}/resultats/explication.log.`);
  }
  if (!report.passed) throw new Error(`Explication échouée :\n${message}\nDétail : .piecemaker/catala/${program.name}/resultats/explication.log`);
  if (!graphe) return `Explication ${file} › ${flags.scope} : trace d'exécution calculée.\n${missingGraph({ fichier: file, scope: flags.scope, message })}\nTrace : .piecemaker/catala/${program.name}/resultats/explication.json`;
  return `Explication ${file} › ${flags.scope} : graphe des formules et conditions appliquées.\nGraphe : .piecemaker/catala/${program.name}/resultats/explication.dot`;
}

async function explainScenario(context, program, file, scope, cache) {
  const started = context.now();
  const digest = sourcesDigest(program.directory, sourceFiles(program.directory));
  const [{ entry, result }, provenance] = await Promise.all([
    check(context, program.directory, 'explication', 'catala', ['explain', '--color=never', '--whole-program', '--conditions', '--dot', '-I', '.', file, '-s', scope, '-o', '-']),
    nativeProvenance(context, program, file, scope, cache),
  ]);
  const dotPassed = entry.passed && /^digraph\s/.test(result.stdout.trim());
  if (!dotPassed && provenance.trace.length) provenance.issues.push('Explication DOT indisponible : graphe issu de la trace JSON et des dépendances Catala.');
  const report = { started_utc: started, finished_utc: context.now(), programme: program.name, fichier: file, scope, passed: (dotPassed || provenance.trace.length > 0) && digest === sourcesDigest(program.directory, sourceFiles(program.directory)), sources_sha256: digest, checks: [entry], provenance };
  return { report, graphe: report.passed && dotPassed ? result.stdout : '', message: report.passed && dotPassed ? '' : `${result.stdout}${result.stderr}` || 'Trace indisponible ou sources modifiées pendant le calcul.' };
}

async function nativeProvenance(context, program, file, scope, cache) {
  const cachedCheck = async (name, args) => {
    if (!cache) return check(context, program.directory, name, 'catala', args);
    const key = JSON.stringify(args);
    if (!cache.has(key)) cache.set(key, check(context, program.directory, name, 'catala', args));
    const cached = await cache.get(key);
    writeResult(program.directory, `${name}.log`, `${cached.result.stdout}${cached.result.stderr}`);
    return cached;
  };
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-catala-trace-'));
  const traceFile = path.join(directory, 'trace.json');
  const data = { trace: [], definitions: [], dependencies: [], issues: [] };
  try {
    const execution = await check(context, program.directory, 'provenance', 'catala', ['interpret', '--color=never', '--whole-program', `--trace=${traceFile}`, '--trace-format=json', '-I', '.', file, '-s', scope]);
    const trace = readJson(traceFile);
    if (!execution.entry.passed || !Array.isArray(trace) || !trace.length) { data.issues.push('Trace JSON Catala indisponible pour ce scénario.'); return data; }
    data.trace = trace;
    const files = sourceFiles(program.directory);
    const declarations = new Map();
    const visit = (events) => {
      for (const event of events) {
        for (const position of [event.pos, event.element?.decl_pos, event.element?.cons_pos, event.element?.var?.pos, ...(event.element?.names ?? []).map((item) => item.decl_pos)]) if (position?.file) position.file = path.resolve(program.directory, position.file);
        if (event.element?.kind === 'scope_call') {
          const declaration = event.element.decl_pos;
          const name = files.find((name) => path.resolve(program.directory, name) === declaration?.file);
          if (name) for (const variable of event.trace ?? []) {
            if (variable.element?.kind !== 'scope_var' || variable.element.input === 'only_input') continue;
            const entry = { fichier: declaration.file, scope: event.element.name, variable: variable.element.name, file: name };
            declarations.set(JSON.stringify([entry.fichier, entry.scope, entry.variable]), entry);
          }
        }
        visit(event.trace ?? []);
      }
    };
    visit(trace);
    for (const name of new Set([...declarations.values()].map((entry) => entry.file))) {
      const listed = await cachedCheck('provenance-dependances', ['dependency-graph', '--color=never', '-I', '.', name]);
      try {
        if (!listed.entry.passed) throw new Error();
        const graph = JSON.parse(listed.result.stdout);
        if (!graph.intra_scopes) throw new Error();
        data.dependencies.push({ fichier: path.resolve(program.directory, name), intra_scopes: graph.intra_scopes });
      } catch { data.issues.push(`Dépendances Catala indisponibles pour ${name}.`); }
    }
    const declared = [...declarations.values()];
    const listed = await parallel(declared, (declaration) => cachedCheck('provenance-definitions', ['exceptions', '--color=never', '--output-format=json', '-I', '.', declaration.file, '-s', declaration.scope, '-v', declaration.variable]));
    for (const [index, declaration] of declared.entries()) {
      const result = listed[index];
      try {
        if (!result.entry.passed) throw new Error();
        const definitions = JSON.parse(result.result.stdout);
        if (!Array.isArray(definitions.trees)) throw new Error();
        data.definitions.push({ fichier: declaration.fichier, ...definitions });
      } catch { data.issues.push(`Définitions Catala indisponibles pour ${declaration.scope}.${declaration.variable}.`); }
    }
    return data;
  } finally { fs.rmSync(directory, { recursive: true, force: true }); }
}

function chosenFile(program, flags, fallback) {
  const files = sourceFiles(program.directory);
  const file = flags.fichier && flags.fichier !== true ? String(flags.fichier) : fallback();
  if (!files.includes(file)) throw new TypeError(`Indiquez --fichier parmi : ${files.join(', ')}.`);
  return file;
}

function requireScope(flags, hint = 'ChampDApplication') {
  if (!flags.scope || flags.scope === true) throw new TypeError(`Indiquez --scope <${hint}>.`);
  return String(flags.scope);
}

function ruleVariables(directory, file, scope) {
  const names = new Set();
  let selected = false;
  for (const line of fs.readFileSync(path.join(directory, file), 'utf8').split(/\r?\n/)) {
    const code = line.trim();
    if (/^(?:déclaration|declaration|champ d'application|scope)\s|^```/.test(code)) {
      selected = code.match(/^(?:champ d'application|scope)\s+([\p{L}\p{N}_]+)\s*:/u)?.[1] === scope;
    }
    if (!selected || code.startsWith('#')) continue;
    const rule = code.match(/(?:^|\s)(?:définition|definition|règle|rule)\s+([\p{L}\p{N}_.]+)(?:\s+(?:état|state)\s+([\p{L}\p{N}_]+))?/u);
    if (rule) names.add(rule[2] ? `${rule[1]}.${rule[2]}` : rule[1]);
  }
  return [...names];
}

async function exceptions(context, program, flags) {
  const agent = context.language === 'en' && context.commande === 'exceptions';
  const scope = agent ? flags.scope : requireScope(flags);
  if (!agent && (!flags.variable || flags.variable === true)) throw new TypeError('Indiquez --variable <nom>.');
  const file = agent ? await agentScopeFile(context, program, flags) : chosenFile(program, flags, () => defaultProofFile(program));
  if (agent) {
    const names = ruleVariables(program.directory, file, scope);
    if (!names.length) throw new TypeError(`No rules found in ${scope}. Select a scope with rules.`);
    requireAgentName('variable', flags.variable, names, scope);
  }
  const { entry, result } = await check(context, program.directory, 'exceptions', 'catala', ['exceptions', '--color=never', '-I', '.', file, '-s', scope, '-v', String(flags.variable)]);
  const output = `${result.stdout}${result.stderr}`;
  if (agent) {
    const tree = result.stdout.split('The exception tree structure is as follows:').pop();
    const lines = tree.split(/\r?\n/)
      .filter((line) => !line.startsWith('┌─[RESULT]') && line !== '└─')
      .map((line) => line.replace(/^│ ?/, '').trimEnd()).filter(Boolean);
    if (!entry.passed || !lines.length) {
      const cause = entry.passed ? 'Catala returned an empty tree' : 'Catala failed to compute the tree';
      throw new Error(`${cause} for ${scope}.${flags.variable}. Check resultats/exceptions.log and run verify_program.`);
    }
    const shown = lines.slice(0, 40);
    if (lines.length === 1) shown.push('No exceptions: only the base rule applies.');
    if (lines.length > 40) shown.push(`... (${lines.length - 40} more lines)`);
    return [`Program: ${program.name} File: ${file} Scope: ${scope} Variable: ${flags.variable}`, ...shown, 'Run prove to check for conflicts between these rules.'].join('\n');
  }
  if (!entry.passed) throw new Error(`Arbre des exceptions indisponible :\n${compilerErrors(output).join('\n')}`);
  return `Arbre des exceptions ${file} › ${scope}.${flags.variable} :\n${output.trim()}`;
}

async function executer(context, program, flags) {
  const agent = context.language === 'en' && context.commande === 'executer';
  const scope = agent ? flags.scope : requireScope(flags, 'ChampSansEntrees');
  const files = sourceFiles(program.directory);
  const file = agent ? await agentScopeFile(context, program, flags, files) : chosenFile(program, flags, () => (files.length === 1 ? files[0] : null));
  const stdlib = context.pack.env?.CATALA_STDLIB ? [`--stdlib=${context.pack.env.CATALA_STDLIB}`] : [];
  const { entry, result } = await check(context, program.directory, 'execution', 'catala', ['interpret', '--color=never', '--message-format=gnu', ...stdlib, '--whole-program', '--trace', '-I', '.', file, '-s', scope]);
  const output = `${result.stdout}${result.stderr}`.trim();
  const lines = output.split('\n');
  if (agent) {
    if (!entry.passed) {
      const diagnostic = result.stderr.trim() || output;
      if (/--input\b|(?:requires?|needs?) inputs?\b/i.test(diagnostic)) throw new TypeError(scopeInputMessage(program.directory, files, scope, true));
      const cause = /assertion/i.test(diagnostic) ? 'An assertion failed. Check the expected value.'
        : /division by zero|divide by zero/i.test(diagnostic) ? 'Division by zero. Check the divisor.'
        : /no (?:applicable )?rule|empty error|no definition/i.test(diagnostic) ? 'No rule applies. Add a rule for this case.'
        : /conflict|overlap|multiple rules/i.test(diagnostic) ? 'Rules conflict. Make the conditions mutually exclusive.'
        : 'Catala could not run the scenario. Run verify_program.';
      throw new Error([cause, ...diagnostic.split(/\r?\n/).slice(0, 10)].join('\n'));
    }
    const values = [];
    const trace = [];
    for (const line of lines) {
      const match = line.match(/^\[RESULT\]\s*(?:[^:]+:\s*)?([^=]+?)\s*=\s*(.*)$/);
      if (match) values.push(`${match[1]} = ${match[2].length > 100 ? match[2].slice(0, 97) + '...' : match[2]}`);
      else trace.push(line);
    }
    return [
      `Program: ${program.name} File: ${file} Scope: ${scope}`,
      ...values,
      ...trace.slice(0, 30),
      ...(trace.length > 30 ? [`... (${trace.length - 30} more lines in .piecemaker/catala/${program.name}/resultats/execution.log)`] : []),
      'Call explain on this scope to see how each value is computed.',
    ].join('\n');
  }
  const shown = lines.length > 200 ? [...lines.slice(0, 200), `… trace tronquée : ${lines.length - 200} ligne(s) de plus dans resultats/execution.log.`] : lines;
  if (!entry.passed) throw new Error(`Exécution échouée ${file} › ${scope} :\n${shown.join('\n')}`);
  return `Exécution ${file} › ${scope} (trace) :\n${shown.join('\n')}`;
}

async function squelette(context, program, flags) {
  const agent = context.language === 'en' && context.commande === 'squelette';
  const scope = agent ? flags.scope : requireScope(flags);
  const file = agent ? await agentScopeFile(context, program, flags) : chosenFile(program, flags, () => defaultProofFile(program));
  const stdlib = context.pack.env?.CATALA_STDLIB;
  if (!stdlib || !fs.existsSync(stdlib)) throw new Error(agent ? 'The Catala pack has no standard library.' : 'Bibliothèque standard Catala introuvable dans le pack.');
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-catala-squelette-'));
  try {
    for (const source of sourceFiles(program.directory).filter((name) => (agent && name === file) || !isTestFile(program.directory, name))) {
      fs.mkdirSync(path.dirname(path.join(work, source)), { recursive: true });
      fs.copyFileSync(path.join(program.directory, source), path.join(work, source));
    }
    fs.mkdirSync(path.join(work, '_build', 'libcatala'), { recursive: true });
    for (const name of fs.readdirSync(stdlib)) if (SOURCE.test(name)) fs.copyFileSync(path.join(stdlib, name), path.join(work, '_build', 'libcatala', name));
    const generated = await check(context, work, 'squelette', 'catala', ['testcase', 'generate', '--color=never', '--message-format=gnu', '--whole-program', '--default-values', '-I', '.', file, '-s', scope]);
    if (!generated.entry.passed) throw new Error(agent ? 'Catala could not generate the test skeleton. Run verify_program.' : `Squelette impossible :\n${compilerErrors(`${generated.result.stdout}${generated.result.stderr}`).join('\n')}`);
    const written = await check(context, work, 'squelette', 'catala', ['testcase', 'write', '--color=never', '-l', 'fr'], undefined, generated.result.stdout);
    if (!written.entry.passed) throw new Error(agent ? 'Catala could not write the test skeleton. Run verify_program.' : `Squelette impossible :\n${written.result.stdout}${written.result.stderr}`);
    const text = written.result.stdout.split('\n').filter((line) => !/^#\[testcase\./.test(line) && !/éditeur de tests métier/.test(line)).join('\n').replace(/^\n+/, '').replace(/[ \t]+$/gm, '');
    if (agent) {
      const inputs = Object.values(JSON.parse(generated.result.stdout)[0].test_inputs);
      const omitted = inputs.filter((input) => input.value.value.value === 'NotOverridden').length;
      return [
        `Program: ${program.name} File: ${file} Scope: ${scope}`,
        ...(!inputs.length ? ['No inputs: the test only calls the scope.'] : []),
        ...(inputs.length > omitted ? [`Inputs: ${inputs.length - omitted}`] : []),
        ...(omitted ? [`${omitted} inputs with a default value are not in the block. Add a definition in the test scope to override one.`] : []),
        text.trim(),
        inputs.length > omitted
          ? 'Put this block in the test file, rename the scope, set each input, add one assertion per output, then call run_scenario.'
          : 'Put this block in the test file, rename the scope, add one assertion per output, then call run_scenario.',
      ].join('\n');
    }
    return `Squelette de test pour ${file} › ${scope}, entrées à leur valeur par défaut. Copiez-le dans test_<module>.catala_fr, renommez le champ par scénario, fixez les entrées avec les faits du dossier et ajoutez une assertion par résultat :\n\n${text.trim()}\n`;
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

const LEGAL_HEADING = /^(#{1,6})\s+(.*?)\s*\|\s*((?:LEGIARTI|JORFARTI)\d{12})\b(.*)$/;

function articleSections(content) {
  const lines = content.split(/\r?\n/);
  const sections = [];
  let fence = '';
  lines.forEach((line, index) => {
    const marker = line.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (marker) fence = fence ? (marker[1][0] === fence[0] ? '' : fence) : marker[1];
    const heading = !fence && line.match(LEGAL_HEADING);
    if (!heading) return;
    const end = lines.findIndex((other, at) => at > index && /^(#{1,6})\s/.test(other) && other.match(/^#+/)[0].length <= heading[1].length);
    sections.push({ id: heading[3], line: index + 1, label: heading[2].replace(/\[archive\]/gi, '').trim(), archive: /\[archive\]/i.test(line), text: lines.slice(index + 1, end < 0 ? lines.length : end).join('\n') });
  });
  return sections;
}

const normalizedNumber = (value) => String(value).replace(/\[archive\]/gi, '').replace(/^\s*article\s*/i, '').replace(/[\s.]/g, '').toLowerCase();

async function wholeText(context, program, file, content, credentials, textIssues) {
  const lines = content.split(/\r?\n/);
  lines.forEach((line, index) => {
    if (!LEGAL_HEADING.test(line)) return;
    let start = index + 1;
    for (;;) {
      while (start < lines.length && !lines[start].trim()) start++;
      if (!lines[start]?.trim().startsWith('«')) return;
      for (; start < lines.length; start++) {
        const closed = lines[start].includes('»');
        lines[start] = '';
        if (closed) break;
      }
    }
  });
  const work = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-catleg-'));
  const copy = path.join(work, path.basename(file));
  try {
    fs.writeFileSync(copy, lines.join('\n'));
    const result = await context.run(context.python, ['-I', '-c', 'import sys; from catleg.catleg import main; sys.argv[0]="catleg"; main()', 'diff', copy], { cwd: program.directory, env: { ...context.env, ...credentials } });
    const raw = `${result.stdout}${result.stderr}`;
    const output = raw.replace(/\u001b\[[0-9;]*m/g, '');
    if (result.code !== 0) return [`texte intégral non comparé : ${/git/i.test(output) ? 'git introuvable sur ce poste' : output.trim().split('\n').at(-1) || 'catleg diff a échoué'}.`];
    const found = [...raw.matchAll(/^((?:LEGIARTI|JORFARTI)\d{12})\n[^\n]*:(\d+)\n([\s\S]*?)(?=^(?:LEGIARTI|JORFARTI)\d{12}\n|^Found \d+ articles|(?![\s\S]))/gm)];
    const missing = [...output.matchAll(/Could not retrieve article '([^']+)'/g)].map((match) => {
      textIssues.set(match[1], 'official text not obtained');
      return `${match[1]} : texte officiel indisponible pour la comparaison.`;
    });
    const fragments = (block, color) => [...block.matchAll(new RegExp(`\\u001b\\[${color}m([^\\u001b]*)`, 'g'))].map((match) => match[1].trim()).filter(Boolean);
    const differences = found.flatMap((match) => {
      const written = fragments(match[3], 31);
      const official = fragments(match[3], 32);
      if ((written.length || official.length) && written.join('').replace(/\s/g, '') === official.join('').replace(/\s/g, '')) return [];
      textIssues.set(match[1], 'text differs');
      const detail = written.length || official.length ? `écrit « ${written.join(' … ')} », officiel « ${official.join(' … ')} »` : match[3].replace(/\u001b\[[0-9;]*m/g, '').trim();
      return [`${file}:${Number(match[2]) + 1}: ${match[1]} : le texte recopié diffère du texte officiel (NOTA compris) : ${detail}`];
    });
    return [...differences, ...missing];
  } finally {
    fs.rmSync(work, { recursive: true, force: true });
  }
}

async function articleResponse(context, cwd, id) {
  const cached = cachedArticle(context.env, context.homeDir, id);
  if (cached) return { code: 0, stdout: JSON.stringify(cached) };
  const response = await context.run(context.python, ['-I', '-c', 'import sys; from catleg.catleg import main; sys.argv[0]="catleg"; main()', 'lf', 'article', id], { cwd, env: { ...context.env, ...context.credentials } });
  try { if (response.code === 0) keepArticle(context.env, context.homeDir, id, JSON.parse(response.stdout)); } catch {}
  return response;
}

async function catleg(context, program, flags) {
  const agent = context.language === 'en' && context.commande === 'catleg';
  const available = sourceFiles(program.directory);
  if (agent && flags.fichier !== undefined) requireAgentName('file', flags.fichier, available);
  const files = flags.fichier && flags.fichier !== true ? [String(flags.fichier)] : available;
  if (files.some((file) => !available.includes(file))) throw new Error('Fichier Catala absent du programme.');
  const { date, origine, libelle: origineLibelle } = vigueurOf(context, program, flags);
  const python = context.python;
  if (!python) throw new Error(agent ? 'Python is missing. Run the PieceMaker desktop installer to install shared Python.' : 'Python partagé de PieceMaker introuvable (config.json › pythonPath).');
  const credentials = context.credentials;
  if (!credentials) throw new Error(agent ? 'Légifrance credentials are missing. Ask the user to connect Légifrance in PieceMaker settings, then call check_articles again.' : 'Identifiants PISTE absents : configurez Légifrance dans PieceMaker (~/.config/mcp-legifrance/.env).');
  const summaries = [];
  const problems = [];
  let omitted = 0;
  const dates = [date];
  const started = context.now();
  const results = [];
  for (const file of files) {
    const inspect = 'import json,sys; from catleg.parse_catala_markdown import parse_catala_file; from pathlib import Path; f=Path(sys.argv[2]); articles=parse_catala_file(f.open(), file_path=f); print("PIECEMAKER_ARTICLES="+json.dumps([{"id":a.id.upper(),"archive":a.is_archive} for a in articles]),flush=True); from catleg.catleg import main; sys.argv[0]="catleg"; main() if articles else None';
    const result = await context.run(python, ['-I', '-c', inspect, 'check-expiry', file], { cwd: program.directory, env: { ...context.env, ...credentials } });
    const output = `${result.stdout}${result.stderr}`;
    if (/No module named '?catleg/.test(output)) throw new Error(agent ? 'catleg is missing. Update the PieceMaker desktop app.' : `catleg absent du Python partagé (${python}) : mettez à jour l'app PieceMaker.`);
    const marker = /^PIECEMAKER_ARTICLES=(.+)$/m.exec(output);
    let articles = [];
    try { articles = JSON.parse(marker?.[1] ?? '[]'); } catch {}
    const content = fs.readFileSync(path.join(program.directory, file), 'utf8');
    const sections = articleSections(content);
    const cited = [...new Set(sections.map((section) => section.id))];
    const checked = [...new Set([...articles.map((article) => article.id), ...cited])];
    const messages = output.split('\n').map((line) => line.trim()).filter((line) => line && !line.startsWith('PIECEMAKER_ARTICLES='));
    const issues = new Map();
    const differences = cited.length ? await wholeText(context, program, file, content, credentials, issues) : [];
    messages.push(...differences);
    if (!checked.length) messages.push('Aucun article contrôlé : aucun titre d’article reconnu.');
    const versions = [];
    for (const id of checked) {
      const response = await articleResponse(context, program.directory, id);
      try {
        const reply = JSON.parse(response.stdout);
        const article = reply.article;
        const official = (value) => typeof value === 'number' ? new Date(value).toISOString().slice(0, 10) : typeof value === 'string' && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : null;
        const debut = official(article?.dateDebut), fin = official(article?.dateFin);
        if (response.code !== 0 || article?.id !== id || !debut || !fin) throw new Error('Période officielle indisponible');
        const own = sections.filter((section) => section.id === id);
        const number = normalizedNumber(article?.num ?? '');
        if (!number) messages.push(`${id} : numéro officiel absent, vérifiez le titre à la main.`);
        for (const section of own) if (number && normalizedNumber(section.label) !== number) messages.push(`${id} : le titre « ${section.label} » ne correspond pas à l'article ${article.num}.`);
        const numbered = !number || own.every((section) => normalizedNumber(section.label) === number);
        for (const at of dates) {
          const bounded = fin < '2999-01-01' && own.some((section) => section.text.includes(`|${debut}|`) && section.text.includes(`|${fin}|`));
          const valide = numbered && ((debut <= at && at < fin) || bounded);
          if (!valide) issues.set(id, numbered ? 'not in force' : 'title mismatch');
          versions.push({ id, au: at, debut, fin: fin >= '2999-01-01' ? null : fin, valide });
          messages.push(`${id} : période officielle ${debut} → ${fin >= '2999-01-01' ? 'sans fin publiée' : fin} ; ${valide ? 'couvre' : 'ne couvre pas'} le ${at}. Applicabilité juridique à justifier séparément.`);
        }
      } catch {
        issues.set(id, 'period not obtained');
        for (const at of dates) versions.push({ id, au: at, valide: null });
        messages.push(`${id} : période officielle non obtenue pour le ${dates.join(', ')}.`);
      }
    }
    const skipped = Boolean(marker) && !cited.length && !articles.length;
    if (agent) {
      const count = checked.length;
      const total = `${count} ${count === 1 ? 'article' : 'articles'}`;
      const status = issues.size ? `${issues.size} of ${total} need a fix`
        : !marker || differences.length || /Could not retrieve article/.test(output) ? 'check incomplete'
        : skipped ? 'no articles cited' : `${total}, all in force`;
      summaries.push(`${file}: ${status}`);
      for (const { id, debut, fin } of versions) {
        if (!issues.has(id)) continue;
        if (problems.length >= 10) {
          omitted++;
          continue;
        }
        const period = debut ? `${debut} to ${fin ?? 'no published end date'}` : 'unknown';
        problems.push(`${id}: official period ${period}, ${issues.get(id)}`);
      }
    }
    results.push({ fichier: file, exit_code: result.code, passed: Boolean(marker) && checked.length > 0 && versions.every((version) => version.valide === true) && !differences.length && !/Could not retrieve article/.test(output), skipped, articles: checked, versions, messages });
  }
  // Un contrat peut ne citer aucun article de loi : ses clauses ne relèvent pas de Légifrance.
  const contract = readJson(path.join(program.directory, 'tache.json'))?.type === 'transactional';
  const statuteFree = contract && results.length > 0 && results.every((entry) => entry.skipped);
  const report = { started_utc: started, finished_utc: context.now(), programme: program.name, date_controle: started.slice(0, 10), dates_reference: dates, origine_date: origine, passed: (statuteFree || results.some((entry) => entry.articles.length)) && results.filter((entry) => !entry.skipped).every((entry) => entry.passed), ...(statuteFree ? { message: 'Contrat sans article de loi cité : les clauses ne relèvent pas de Légifrance.' } : {}), fichiers: results };
  writeResult(program.directory, 'catleg.json', report);
  if (agent) return [
    `Program: ${program.name} Date: ${date} (${origine === '--au' ? 'date parameter' : origine})`,
    ...summaries, ...problems,
    ...(omitted ? [`... (${omitted} more in resultats/catleg.json)`] : []),
    'Details: resultats/catleg.json',
    ...(!report.passed ? ['Fix the article titles or dates, then call check_articles again.'] : []),
    'Legal applicability must be justified separately.',
  ].join('\n');
  const lines = results.map((entry) => `- ${entry.fichier} : ${entry.skipped ? contract ? 'aucun article de loi cité (clauses du contrat), non contrôlé' : 'sans article cité, non contrôlé' : entry.passed ? `${entry.articles.length} article(s) contrôlé(s), en vigueur au ${dates.join(', ')}` : 'à revoir'}${entry.passed ? '' : `\n  ${entry.messages.join('\n  ')}`}`);
  return [`catleg (vigueur au ${dates.join(', ')}, ${origineLibelle}) :`, ...lines, `Détail : .piecemaker/catala/${program.name}/resultats/catleg.json`].join('\n');
}

const SECTION_SOURCE = /^(?:LEGIARTI|JORFARTI|JURITEXT|CETATEXT|CONSTEXT)\d{12}$/;
const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const plainText = (value) => value.replace(/<br\s*\/?>|<\/p>|<\/div>/gi, '\n').replace(/<[^>]*>/g, '').replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (entity, decimal, hex, name) => decimal ? String.fromCodePoint(Number(decimal)) : hex ? String.fromCodePoint(parseInt(hex, 16)) : ENTITIES[name.toLowerCase()] ?? entity);
const paragraphs = (html, text) => plainText(html || text || '').split('\n').map((line) => line.replace(/\s+/g, ' ').trim()).filter(Boolean);
const wrapped = (paragraph) => paragraph.split(' ').reduce((lines, word) => {
  if (lines.length && `${lines.at(-1)} ${word}`.length <= 80) lines[lines.length - 1] += ` ${word}`;
  else lines.push(word);
  return lines;
}, []).join('\n');

async function officialSource(context, cwd, id, agent) {
  const isArticle = /^(?:LEGIARTI|JORFARTI)/.test(id);
  const missing = `${id} is not in the local cache. Call ${isArticle ? 'legal.consulter_article' : 'legal.consulter_decision'} with this ID, then call add_section again.`;
  if (isArticle) {
    if (!cachedArticle(context.env, context.homeDir, id) && (!context.python || !context.credentials)) throw new Error(agent ? missing : `${id} absent du cache local : lisez l'article avec consulter_article (MCP legifrance), puis relancez.`);
    const response = await articleResponse(context, cwd, id);
    let article;
    try { article = JSON.parse(response.stdout).article; } catch {}
    if (response.code !== 0 || article?.id !== id || !article?.texte) throw new Error(agent ? `${id} was not found on Légifrance. Check the ID.` : `${id} introuvable sur Légifrance : vérifiez l'identifiant ou lisez l'article avec consulter_article (MCP legifrance).`);
    const nota = paragraphs(article.notaHtml, article.nota);
    return { titre: article.num ? `Article ${article.num}` : '', paragraphes: [...paragraphs(article.texteHtml, article.texte), ...(nota.length ? ['NOTA :', ...nota] : [])] };
  }
  const entry = cachedDecision(context.env, context.homeDir, id);
  if (!entry) throw new Error(agent ? missing : `${id} absent du cache local : lisez la décision avec consulter_decision (MCP legifrance), puis relancez.`);
  return { titre: entry.titre, paragraphes: paragraphs(entry.reponse?.text?.texteHtml, entry.texte) };
}

async function section(context, program, flags) {
  const agent = context.language === 'en' && context.commande === 'section';
  const input = typeof flags.fichier === 'string' ? flags.fichier : '';
  const target = path.resolve(program.directory, input);
  const relative = path.relative(program.directory, target);
  const parts = relative.split(path.sep);
  const validFile = agent ? !path.isAbsolute(input) && target.endsWith('.catala_fr') : SOURCE.test(target);
  if (!validFile || path.isAbsolute(relative) || parts.some((part) => part === '..' || IGNORED.has(part) || part.startsWith('.'))) {
    throw new TypeError(agent ? `Invalid file "${input}". Set file to a .catala_fr path inside the program folder, outside resultats/.` : `Indiquez --fichier <nom>.catala_fr, dans .piecemaker/catala/${program.name}/ (hors resultats/).`);
  }
  const id = typeof flags.source === 'string' ? flags.source.trim() : '';
  if (!SECTION_SOURCE.test(id)) throw new TypeError(agent ? `Invalid source "${id}". Set source to LEGIARTI, JORFARTI, JURITEXT, CETATEXT or CONSTEXT followed by 12 digits.` : 'Indiquez --source LEGIARTI…, JORFARTI…, JURITEXT…, CETATEXT… ou CONSTEXT… : le préfixe suivi de 12 chiffres.');
  const extrait = typeof flags.extrait === 'string' ? flags.extrait.replace(/\s+/g, ' ').replace(/^[\s«]+|[\s»]+$/g, '') : '';
  if (!extrait) throw new TypeError(agent ? `Invalid excerpt "${flags.extrait ?? ''}". Copy the applied passage word for word from the official text.` : 'Indiquez --extrait "passage appliqué, recopié mot pour mot".');
  const title = typeof flags.titre === 'string' ? flags.titre.replace(/\s+/g, ' ').trim() : '';
  const invalidTitle = () => new TypeError(agent ? `Invalid title "${title}". Set title to a section title without |.` : 'Indiquez --titre "…", sans « | » : "Article 1224" ou "Cass. civ. 3e, 1er janvier 2024, n° 00-00.000".');
  if (flags.titre !== undefined && (!title || title.includes('|'))) throw invalidTitle();
  const source = await officialSource(context, program.directory, id, agent);
  const titre = title || (source.titre || '').replace(/\s+/g, ' ').trim();
  if (!titre || titre.includes('|')) throw invalidTitle();
  const found = verifyQuoteAgainstSource(source.paragraphes.join('\n'), extrait);
  if (!found.verified) throw new Error(agent ? `The excerpt is not in the text of ${id}. Copy it word for word from the official text, or mark a cut with …` : `Extrait absent du texte de ${id} : recopiez-le mot pour mot depuis le texte officiel, ou marquez une coupure par « … ».`);
  const quote = (found.source_excerpt ?? extrait).replace(/\s+/g, ' ');
  const before = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : '';
  const file = parts.join('/');
  if (new RegExp(`^#+[ \\t]+.*\\|[ \\t]*${id}\\s*$`, 'm').test(before)) {
    throw new Error(agent ? `File ${file} already has a section for ${id}. Edit that section instead.` : `Le fichier ${file} contient déjà une section pour ${id}. Modifiez cette section.`);
  }
  const head = before.trim() ? `${before.replace(/\s*$/, '')}\n\n` : '';
  const line = head ? head.split('\n').length : 1;
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, `${head}## ${titre} | ${id}\n\n« ${quote} »\n\n${source.paragraphes.map(wrapped).join('\n\n')}\n`);
  if (agent) return `Section added: ${file}:${line} (${titre} | ${id}).${quote === extrait ? '' : ' The excerpt was aligned with the official text.'} Write its catala block under the text, then call verify_program.`;
  return `Section ajoutée : .piecemaker/catala/${program.name}/${file}:${line} (${titre} | ${id}).${quote === extrait ? '' : ' Extrait aligné sur le texte officiel.'} Écrivez ensuite son bloc \`\`\`catala sous le texte.`;
}

function environmentText({ pack, status, python, credentials }, programs) {
  const lines = [];
  if (status?.state === 'installation' || status?.state === 'en-cours') {
    lines.push('Catala: installation in progress. Wait for the installation to finish.');
  } else if (status?.state === 'indisponible') {
    lines.push('Catala: unavailable. Use a PieceMaker desktop release that includes Catala for your platform.');
  } else if (status?.state === 'echec') {
    lines.push('Catala: installation failed. Restart the PieceMaker desktop app to try again.');
  } else if (!pack) {
    lines.push('Catala: missing. Start the PieceMaker desktop app to install the Catala pack.');
  } else {
    const tools = ['catala', 'clerk', 'catala-format'];
    const missing = tools.filter((name) => !pack.bin?.[name] || !fs.existsSync(pack.bin[name]));
    if (!pack.proof) missing.push('proof (Z3)');
    const version = pack.version || pack.catala?.version;
    lines.push(`Catala${version ? ' ' + version : ''}: ${missing.length ? 'not ready' : 'ready'}.`);
    if (missing.length) {
      lines.push(`Missing: ${missing.join(', ')}. Start an updated PieceMaker desktop app to install a new Catala pack.`);
    } else {
      lines.push('Tools: catala, clerk, catala-format, proof (Z3): installed.');
    }
  }
  lines.push(python ? 'Python: installed.' : 'Python: missing. Run the PieceMaker desktop installer to install shared Python.');
  lines.push(credentials ? 'Légifrance: configured.' : 'Légifrance: not configured. Article checks and citations can fail. Configure Légifrance in PieceMaker settings.');
  lines.push(`Programs: ${programs.join(', ') || 'none'}.`);
  return lines.join('\n');
}

export async function runCatala({ commande, cwd, programme, language, flags = {}, args = [], deps = {} }) {
  const env = deps.env || process.env;
  const homeDir = deps.homeDir || os.homedir();
  let python = deps.python;
  let credentials = deps.credentials;
  const found = deps.findPack ? deps.findPack() : findCatalaPack({ env, homeDir });
  const context = {
    ...found,
    commande,
    language,
    env,
    homeDir,
    platform: deps.platform || process.platform,
    run: deps.run || runProcess,
    now: deps.now || (() => new Date().toISOString()),
    get python() { return python === undefined ? (python = sharedPython({ env, homeDir })) : python; },
    citations: deps.citations,
    get credentials() { return credentials === undefined ? (credentials = pisteCredentials(homeDir)) : credentials; },
  };
  if (commande === 'env') {
    if (language === 'en') return environmentText(context, listPrograms(cwd));
    return JSON.stringify({ pack: found.pack, status: found.status, python: context.python, piste: Boolean(context.credentials), programmes: listPrograms(cwd) }, null, 2);
  }
  if (commande === 'lister') {
    const names = listPrograms(cwd);
    if (!names.length) return language === 'en'
      ? 'No Catala programs found — create .piecemaker/catala/<program>/clerk.toml.'
      : 'Aucun programme Catala dans .piecemaker/catala/.';
    const lines = names.map((name) => {
      const report = readJson(path.join(programsRoot(cwd), name, 'resultats', 'verification.json'));
      if (language === 'en') {
        if (!report) return `${name}: never checked`;
        const checked = report.finished_utc.slice(0, 16).replace('T', ' ');
        return `${name}: ${report.passed ? 'passed' : 'failed'}, checked ${checked} UTC`;
      }
      return `${name} : ${report ? `${report.passed ? 'vérifié' : 'à corriger'} le ${report.finished_utc}` : 'jamais vérifié'}`;
    });
    if (language === 'en') lines.push('To check a program, run verify_program with program set to its name.');
    return lines.join('\n');
  }
  if (commande === 'verifier') { const program = selectProgram(cwd, programme, language); return verifier(context, { ...program, root: cwd }, flags); }
  if (commande === 'formater' || commande === 'preuve' || commande === 'expliquer' || (['exceptions', 'executer', 'squelette'].includes(commande) && language === 'en')) {
    const program = selectProgram(cwd, programme, language);
    if (!context.pack && language === 'en') throw new Error('Start the PieceMaker desktop app to install the Catala pack.');
    requirePack(context);
    if (commande === 'exceptions') return exceptions(context, program, flags);
    if (commande === 'squelette') return squelette(context, program, flags);
    if (commande === 'executer') return executer(context, program, flags);
    if (commande === 'expliquer') return expliquer(context, program, flags);
    return commande === 'preuve' ? preuve(context, program, flags) : formater(context, program);
  }
  if (commande === 'catleg' && language === 'en') return catleg(context, selectProgram(cwd, programme, language), flags);
  if (commande === 'section') return section(context, selectProgram(cwd, programme, language), flags);
  const pack = requirePack(context);
  if (commande === 'exec') {
    const [tool, ...rest] = args;
    if (!tool) throw new TypeError(`pm catala exec attend un outil : ${CATALA_TOOLS.join(', ')}.`);
    const { command, args: argv } = toolCommand(pack, tool, rest, context.platform, env);
    const result = await context.run(command, argv, { cwd, env: packEnv(pack, env), inherit: true });
    return { exitCode: result.code };
  }
  const program = selectProgram(cwd, programme);
  if (commande === 'catleg') return catleg(context, program, flags);
  if (commande === 'exceptions') return exceptions(context, program, flags);
  if (commande === 'executer') return executer(context, program, flags);
  if (commande === 'squelette') return squelette(context, program, flags);
  throw new TypeError(`pm catala attend ${CATALA_COMMANDS.join(', ')}.`);
}
