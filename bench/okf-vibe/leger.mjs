import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const [etape, REPO, base, VIBE] = process.argv.slice(2);
const R = fs.realpathSync(base), sorties = path.join(R, 'leger');
const maison = path.join(R, 'maison');
fs.mkdirSync(path.join(maison, '.vibe'), { recursive: true });
fs.mkdirSync(sorties, { recursive: true });
const connexion = path.join(os.homedir(), '.vibe', '.env');
if (fs.existsSync(connexion) && !fs.existsSync(path.join(maison, '.vibe', '.env'))) fs.symlinkSync(connexion, path.join(maison, '.vibe', '.env'));
const AVEC = path.join(R, 'avec'), SANS = path.join(R, 'sans'), M = 'mistral-5-flash';
const libre = () => { const s = fs.statfsSync(R); return s.bavail * s.bsize / 1e9; };
const QUESTIONS = [
  ['prix', 'Quel est le prix mensuel hors taxes dû pour juin 2026 ? Donne le montant, la pièce qui le fixe et explique pourquoi les autres montants sont écartés.'],
  ['version', 'Quelle version du contrat de maintenance fait foi, à quelle date a-t-elle été signée, et quel est le statut de l’autre version ?'],
  ['confidentialite', 'L’accord de confidentialité est-il signé ? Donne la preuve.'],
  ['preavis', 'Quel est le préavis de résiliation applicable, et la résiliation notifiée par le Client le respecte-t-elle ?'],
  ['modifications', 'Quels actes modifient ou prétendent modifier le contrat de maintenance ? Pour chacun : date, article visé, signé ou non.'],
  ['penalite', 'Quel est le taux exact de la pénalité de retard et quel article la prévoit ?'],
  ['contradiction', 'Quelles pièces se contredisent sur le montant dû pour juin 2026 ? Donne la position de chacune.'],
  ['incident', 'Un ascenseur est-il resté bloqué en 2026 ? Donne la date, l’ascenseur, la durée et la pièce.'],
];

function vibe(nom, dossier, prompt, limite) {
  const sortie = path.join(sorties, nom);
  if (fs.existsSync(path.join(sortie, 'mesure.json'))) return Promise.resolve();
  if (libre() < 1) { console.log(`ARRET : ${libre().toFixed(2)} Go libres`); process.exit(3); }
  fs.mkdirSync(sortie, { recursive: true });
  const env = { ...process.env, VIBE_CLI: 'python', VIBE_HOME: path.join(maison, '.vibe'), PIECEMAKER_HOME: path.join(R, 'pm'), PIECEMAKER_DOSSIER: dossier, VIBE_ACTIVE_MODEL: M, VIBE_ENABLE_CONNECTORS: 'false',
    VIBE_MODELS: JSON.stringify({ [M]: { name: M, provider: 'mistral', alias: M, display_name: M, temperature: 1, thinking: 'high' } }) };
  const args = ['--trust', '--workdir', dossier, '--auto-approve', '--output-dir', sortie, '--time-limit', String(limite), '--output', 'streaming'];
  for (const outil of ['bash', 'web_search', 'web_fetch', 'connector_*']) args.push('--disabled-tools', outil);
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
const verifier = () => {
  const r = spawnSync(path.join(REPO, 'node_modules/.bin/tsx'), ['--tsconfig', 'server/tsconfig.json', 'bench/okf-vibe/verifier.ts', AVEC], { cwd: REPO, encoding: 'utf8', env: { ...process.env, HOME: maison, PIECEMAKER_HOME: path.join(R, 'pm'), DATABASE_PATH: path.join(R, 'pm', 'v.db') } });
  return r.status === 0 ? r.stdout : `ECHEC ${r.status}\n${r.stdout}\n${r.stderr}`;
};

if (etape === 'essai') await vibe('essai', SANS, 'Réponds seulement : prêt', 60);
if (etape === 'index') {
  await vibe('index', AVEC, 'Construis l’index OKF de ce dossier avec le skill okf : une fiche par pièce, pour toutes les pièces.', 1500);
  const rapport = verifier();
  fs.writeFileSync(path.join(sorties, 'verification-1.txt'), rapport);
  console.log(rapport);
  if (/^[1-9]\d* erreur/.test(rapport)) {
    await vibe('correction', AVEC, `Corrige les fiches de .piecemaker/okf/faits/ avec le skill okf. La vérification signale :\n${rapport.slice(0, 12000)}`, 600);
    const second = verifier();
    fs.writeFileSync(path.join(sorties, 'verification-2.txt'), second);
    console.log(second);
  }
}
if (etape === 'questions') for (const [cle, q] of QUESTIONS) {
  await vibe(`sans-${cle}`, SANS, q, 240);
  await vibe(`avec-${cle}`, AVEC, q, 240);
  await vibe(`consigne-${cle}`, AVEC, `Commence par l’index OKF du dossier (skill okf). ${q}`, 240);
}
