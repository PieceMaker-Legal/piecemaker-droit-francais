import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [etape, REPO, brut, VIBE] = process.argv.slice(2);
fs.mkdirSync(brut, { recursive: true });
const R = fs.realpathSync(brut), M = 'mistral-5-flash', maison = path.join(R, 'maison');
const creation = path.join(R, 'creation'), cas = path.join(R, 'cas'), base = path.join(R, 'cas.db'), sorties = path.join(R, 'journaux');
for (const dossier of [path.join(maison, '.vibe'), creation, sorties]) fs.mkdirSync(dossier, { recursive: true });
const connexion = path.join(os.homedir(), '.vibe', '.env');
if (fs.existsSync(connexion) && !fs.existsSync(path.join(maison, '.vibe', '.env'))) fs.symlinkSync(connexion, path.join(maison, '.vibe', '.env'));
const tsx = path.join(REPO, 'node_modules/.bin/tsx');
const propre = { ...process.env, HOME: maison, PIECEMAKER_HOME: path.join(R, 'pm') };
const libre = () => { const s = fs.statfsSync(R); return s.bavail * s.bsize / 1e9; };
const outil = (...args) => {
  const r = spawnSync(tsx, ['--tsconfig', 'server/tsconfig.json', 'bench/okf-vibe/complexe.ts', ...args], { cwd: REPO, env: propre, encoding: 'utf8' });
  return r.status === 0 ? r.stdout : `ECHEC ${r.status}\n${r.stdout}\n${r.stderr}`;
};

function vibe(nom, dossier, prompt, limite, avecSql) {
  const sortie = path.join(sorties, nom);
  if (fs.existsSync(path.join(sortie, 'mesure.json'))) return Promise.resolve(console.log(nom, 'déjà fait'));
  if (libre() < 1) { console.log(`ARRET : ${libre().toFixed(2)} Go libres`); process.exit(3); }
  fs.mkdirSync(sortie, { recursive: true });
  const serveurs = avecSql ? [{ name: 'piecemaker', transport: 'stdio', command: 'sh', args: ['-c', `cd "${REPO}" && exec "${tsx}" --tsconfig server/tsconfig.json bench/okf-vibe/complexe.ts outils "${cas}" "${base}"`], env: { HOME: maison, PIECEMAKER_HOME: path.join(R, 'pm') }, startup_timeout_sec: 60 }] : [];
  const env = { ...process.env, VIBE_CLI: 'python', VIBE_HOME: path.join(maison, '.vibe'), PIECEMAKER_HOME: path.join(R, 'pm'), VIBE_ACTIVE_MODEL: M, VIBE_ENABLE_CONNECTORS: 'false', VIBE_MCP_SERVERS: JSON.stringify(serveurs),
    VIBE_MODELS: JSON.stringify({ [M]: { name: M, provider: 'mistral', alias: M, display_name: M, temperature: 1, thinking: 'high' } }) };
  const args = ['--trust', '--workdir', dossier, '--auto-approve', '--output-dir', sortie, '--time-limit', String(limite), '--output', 'streaming'];
  for (const refuse of ['bash', 'web_search', 'web_fetch', 'connector_*']) args.push('--disabled-tools', refuse);
  const debut = Date.now();
  return new Promise((k) => {
    const c = spawn(VIBE, [...args, '-p', prompt], { cwd: dossier, env, stdio: ['ignore', fs.openSync(path.join(sortie, 'flux.jsonl'), 'w'), fs.openSync(path.join(sortie, 'erreurs.txt'), 'w')] });
    const garde = setInterval(() => { if (libre() < 1) c.kill('SIGTERM'); }, 2000);
    c.on('close', (code) => {
      clearInterval(garde);
      let e = {};
      try { e = JSON.parse(fs.readFileSync(path.join(sortie, 'export.json'), 'utf8')); } catch {}
      const ligne = { nom, code, secondes: Math.round((Date.now() - debut) / 1000), issue: e.outcome, usage: e.usage, cout: e.cost_usd, go: Number(libre().toFixed(1)) };
      if (code === 0) fs.writeFileSync(path.join(sortie, 'mesure.json'), JSON.stringify(ligne));
      console.log(JSON.stringify(ligne));
      k(ligne);
    });
  });
}

if (etape === 'creer') await vibe('creation', creation, fs.readFileSync(path.join(REPO, 'bench/okf-vibe/creation.md'), 'utf8'), 1800, false);
if (etape === 'preparer') console.log(outil('preparer', cas, base, creation));
if (etape === 'okf') {
  await vibe('okf', cas, 'Construis l’OKF complet de ce dossier avec le skill okf : une fiche par pièce, pour toutes les pièces. Enregistre aussi, avec l’outil sql, chaque personne et chaque société, et les liens entre elles, chacun avec sa citation.', 1800, true);
  const rapport = outil('verifier', cas, base);
  fs.writeFileSync(path.join(sorties, 'verification-1.txt'), rapport);
  console.log(rapport);
  if (/^[1-9]\d* erreur/.test(rapport)) await vibe('correction', cas, `Corrige l’OKF du dossier avec le skill okf. La vérification signale :\n${rapport.slice(0, 12000)}`, 900, true);
  const final = outil('verifier', cas, base, creation);
  fs.writeFileSync(path.join(sorties, 'verification-finale.txt'), final);
  console.log(final);
}
