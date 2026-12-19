#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import readline from 'node:readline';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { runCapture, runStreaming, waitUntil } from '../cli/lib/exec.mjs';
import { npmPath, resolveNodeRuntime, runtimeEnv } from '../cli/lib/node-runtime.mjs';
import { findListeningPids, isPortFree } from '../cli/lib/ports.mjs';
import { ensureDependencies, rebuildNativeModules } from '../cli/lib/repos.mjs';
import { banner, c, detail, fail, ok, step, warn } from '../cli/lib/ui.mjs';
import { REFS_FORMAT, assembleBranches, parseWorktrees } from './branches.mjs';

const SERVER_PORT = 3003;
const CLIENT_PORT = 5173;
const APP_URL = `http://localhost:${CLIENT_PORT}`;

const HELP = `${c.bold('lanceur')} — lance le serveur de dev PieceMaker sur la branche choisie.

  node scripts/piecemaker/lanceur/lanceur.mjs                 menu des branches
  node scripts/piecemaker/lanceur/lanceur.mjs <branche>       lance cette branche
  node scripts/piecemaker/lanceur/lanceur.mjs --liste --json  branches et ports occupés, en JSON

  --arreter          arrête sans demander le serveur qui occupe ${SERVER_PORT}/${CLIENT_PORT}
  --avance-rapide    met à jour sans demander un dossier en retard sur origin
  --sans-fetch       ne met pas à jour les branches distantes
  --toutes           liste toutes les branches (40 plus récentes sinon)
  --sans-navigateur  n'ouvre pas ${APP_URL}
`;

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const wanted = args.find((arg) => !arg.startsWith('-'));

function git(directory, gitArgs) {
  const result = runCapture('git', ['-C', directory, ...gitArgs]);
  if (result.code !== 0) throw new Error(`git ${gitArgs.join(' ')} : ${result.stderr.trim() || result.error?.message}`);
  return result.stdout.trim();
}

const here = path.dirname(fileURLToPath(import.meta.url));
const MAIN = path.dirname(git(here, ['rev-parse', '--path-format=absolute', '--git-common-dir']));
const LAUNCHER_DIR = path.join(path.dirname(MAIN), 'piecemaker-lanceur');

function listBranches() {
  if (!flag('--sans-fetch')) {
    const fetched = runCapture('git', ['-C', MAIN, 'fetch', '--prune', '--quiet', 'origin'], { timeout: 30_000 });
    if (fetched.code !== 0) console.error('Branches distantes non mises à jour (réseau ?)');
  }
  const refs = git(MAIN, ['for-each-ref', '--sort=-committerdate', `--format=${REFS_FORMAT}`, 'refs/heads', 'refs/remotes/origin']);
  const worktrees = parseWorktrees(git(MAIN, ['worktree', 'list', '--porcelain']));
  return assembleBranches(refs, worktrees, { limit: flag('--toutes') || wanted ? 0 : 40 })
    .map((branch) => ({ ...branch, dossier: branch.dossier && fs.existsSync(branch.dossier) ? branch.dossier : null }));
}

function occupants() {
  return [SERVER_PORT, CLIENT_PORT].flatMap((port) => findListeningPids(port).map((pid) => ({
    port,
    pid,
    commande: runCapture('ps', ['-o', 'command=', '-p', String(pid)]).stdout.trim(),
    dossier: runCapture('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fn']).stdout.split('\n').find((line) => line.startsWith('n'))?.slice(1) ?? null,
  })));
}

function ask(question) {
  if (!process.stdin.isTTY) return Promise.resolve('');
  const prompt = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => prompt.question(question, (answer) => {
    prompt.close();
    resolve(answer.trim());
  }));
}

const confirm = async (question) => /^(o|oui|y|yes)$/i.test(await ask(`${question} [o/N] `));

async function chooseBranch(branches) {
  if (wanted) {
    const found = branches.find((branch) => branch.nom === wanted);
    if (!found) throw new Error(`branche inconnue : ${wanted}`);
    return found;
  }
  if (!process.stdin.isTTY) throw new Error('indiquez la branche en argument');
  const width = Math.max(...branches.map((branch) => branch.nom.length));
  branches.forEach((branch, index) => {
    const date = new Date(branch.date * 1000).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
    const where = branch.dossier ? c.dim(` [${branch.dossier}]`) : branch.local ? '' : c.dim(' [distante]');
    console.log(`  ${String(index + 1).padStart(2)}  ${branch.nom.padEnd(width)}  ${date}${where}`);
  });
  const answer = Number.parseInt(await ask('\nNuméro de la branche : '), 10);
  if (!branches[answer - 1]) throw new Error('choix invalide');
  return branches[answer - 1];
}

async function prepareDirectory(branch) {
  const local = `refs/heads/${branch.nom}`;
  const remote = `refs/remotes/origin/${branch.nom}`;
  const [behind, ahead] = branch.local && branch.distante
    ? git(MAIN, ['rev-list', '--left-right', '--count', `${remote}...${local}`]).split(/\s+/).map(Number)
    : [0, 0];
  if (behind && ahead) warn(`Branche locale et origin divergent (${ahead} commit(s) locaux, ${behind} distants) : la version locale est lancée`);
  if (branch.dossier) {
    ok(`Branche déjà ouverte dans ${branch.dossier}`);
    if (behind && !ahead) {
      warn(`${behind} commit(s) de retard sur origin`);
      const clean = !git(branch.dossier, ['status', '--porcelain']);
      if (clean && (flag('--avance-rapide') || await confirm('Mettre ce dossier à jour (avance rapide) ?'))) {
        git(branch.dossier, ['merge', '--ff-only', remote]);
        ok('Dossier mis à jour');
      }
    }
    return branch.dossier;
  }
  const ref = !branch.local || (behind && !ahead) ? remote : local;
  if (!fs.existsSync(LAUNCHER_DIR)) {
    git(MAIN, ['worktree', 'add', '--detach', LAUNCHER_DIR, ref]);
    ok(`Dossier du lanceur créé : ${LAUNCHER_DIR}`);
    return LAUNCHER_DIR;
  }
  const dirty = git(LAUNCHER_DIR, ['status', '--porcelain']);
  if (dirty) {
    warn(`Le dossier du lanceur contient des modifications :\n${dirty}`);
    if (!(await confirm('Les abandonner pour passer sur la branche ?'))) throw new Error('modifications conservées, rien lancé');
  }
  git(LAUNCHER_DIR, ['checkout', '--detach', '--force', ref]);
  ok(`${LAUNCHER_DIR} sur ${branch.nom} (${git(LAUNCHER_DIR, ['rev-parse', '--short', 'HEAD'])})`);
  return LAUNCHER_DIR;
}

function ensureDevEnv(directory) {
  const hasDevHome = (file) => fs.existsSync(file) && /^\s*CLOUDCLI_HOME=\S+/m.test(fs.readFileSync(file, 'utf8'));
  const target = path.join(directory, '.env');
  if (!fs.existsSync(target) && hasDevHome(path.join(MAIN, '.env'))) {
    fs.copyFileSync(path.join(MAIN, '.env'), target);
    ok('.env de dev copié');
  }
  if (!hasDevHome(target)) throw new Error(`${target} sans CLOUDCLI_HOME : le dev écraserait les données de l'app de bureau`);
}

const reachable = (url) => new Promise((resolve) => {
  const request = http.get(url, { timeout: 1500 }, (response) => {
    response.resume();
    resolve(true);
  });
  request.on('timeout', () => request.destroy());
  request.on('error', () => resolve(false));
});

async function stop(running) {
  step('Arrêt du serveur en cours');
  for (const pid of new Set(running.map((entry) => entry.pid))) {
    try { process.kill(pid, 'SIGTERM'); } catch { }
  }
  const freed = await waitUntil(async () => await isPortFree(SERVER_PORT) && await isPortFree(CLIENT_PORT), { timeoutMs: 20_000 });
  if (!freed) throw new Error(`ports ${SERVER_PORT}/${CLIENT_PORT} toujours occupés après SIGTERM, rien forcé`);
  ok('Ports libérés');
}

function describe(running) {
  for (const entry of running) detail(`port ${entry.port} — pid ${entry.pid} — ${entry.dossier ?? '?'} — ${entry.commande}`);
}

async function main() {
  if (flag('--help') || flag('-h')) {
    process.stdout.write(HELP);
    return 0;
  }
  if (flag('--liste')) {
    const data = { depot: MAIN, dossierLanceur: LAUNCHER_DIR, branches: listBranches(), occupants: occupants() };
    if (flag('--json')) process.stdout.write(`${JSON.stringify(data)}\n`);
    else for (const branch of data.branches) console.log(`${branch.nom}${branch.dossier ? `  [${branch.dossier}]` : ''}`);
    return 0;
  }

  banner('PieceMaker — lanceur de branche');
  const branch = await chooseBranch(listBranches());
  const runtime = resolveNodeRuntime();
  detail(`Node ${runtime.version}`);

  const running = occupants();
  if (running.length) {
    warn('Un serveur occupe déjà les ports de dev :');
    describe(running);
    if (!flag('--arreter') && !(await confirm('L’arrêter pour lancer la branche choisie ?'))) {
      fail('Rien arrêté, rien lancé');
      return 3;
    }
  }

  step(`Branche ${branch.nom}`);
  const directory = await prepareDirectory(branch);
  ensureDevEnv(directory);

  const key = `lanceur-${crypto.createHash('sha1').update(directory).digest('hex').slice(0, 10)}`;
  const report = { step, ok, warn, detail };
  const repo = { key, label: branch.nom, directory };
  await ensureDependencies(repo, runtime, report);
  rebuildNativeModules(repo, runtime, report, ['better-sqlite3', 'node-pty']);
  ok('Dépendances à jour');

  step('Plugins');
  const toolchain = path.join(directory, 'plugins', 'toolchain', 'cli.mjs');
  if (fs.existsSync(toolchain)) await runStreaming(runtime.nodePath, [toolchain], { cwd: directory, env: runtimeEnv(runtime) });
  else warn('Cette branche n’a pas de chaîne de plugins : plugins non réinstallés');

  const stillRunning = occupants();
  if (stillRunning.length) {
    if (!running.length) {
      describe(stillRunning);
      throw new Error('un serveur a démarré entre-temps, relancez le lanceur');
    }
    await stop(stillRunning);
  }

  step(`Démarrage de ${branch.nom} — ${directory}`);
  const child = spawn(npmPath(runtime), ['run', 'dev'], {
    cwd: directory,
    stdio: 'inherit',
    detached: true,
    env: runtimeEnv(runtime, { SERVER_PORT: String(SERVER_PORT), PORT: String(SERVER_PORT), VITE_PORT: String(CLIENT_PORT), BROWSER: 'none' }),
  });
  for (const signal of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(signal, () => {
      try { process.kill(-child.pid, 'SIGTERM'); } catch { }
    });
  }
  const exited = new Promise((resolve) => child.on('exit', (code) => resolve(code ?? 1)));
  const up = await Promise.race([waitUntil(() => reachable(`${APP_URL}/`), { timeoutMs: 180_000 }), exited.then(() => false)]);
  if (up) {
    ok(`${branch.nom} active — ${c.bold(APP_URL)}`);
    if (!flag('--sans-navigateur') && process.platform === 'darwin') runCapture('open', [APP_URL]);
  }
  return exited;
}

main()
  .then((code) => { process.exitCode = code; })
  .catch((error) => {
    fail(error.message);
    process.exitCode = 1;
  });
