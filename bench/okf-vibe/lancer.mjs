import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const KIT = path.dirname(fileURLToPath(import.meta.url));
const [etape, REPO, base, VIBE] = process.argv.slice(2);
fs.mkdirSync(base, { recursive: true });
const R = fs.realpathSync(base);
const PORT = process.env.BANC_PORT || '3987';
const maison = path.join(R, 'home'), pm = path.join(R, 'pm'), sorties = path.join(R, 'sorties');
const AVEC = path.join(R, 'avec'), SANS = path.join(R, 'sans');
const MODELE = 'mistral-5-flash';
const commun = { ...process.env, PIECEMAKER_HOME: pm, PIECEMAKER_APP_PORT: PORT };
const dort = (ms) => new Promise((k) => setTimeout(k, ms));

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

async function serveur() {
  const env = { ...process.env, HOME: maison, PIECEMAKER_HOME: pm, DATABASE_PATH: path.join(pm, 'auth.db'), SERVER_PORT: PORT, PIECEMAKER_APP_PORT: PORT, HOST: '127.0.0.1' };
  const log = fs.openSync(path.join(R, 'serveur.log'), 'a');
  const enfant = spawn(path.join(REPO, 'node_modules/.bin/tsx'), ['--tsconfig', 'server/tsconfig.json', 'server/index.ts'], { cwd: REPO, env, stdio: ['ignore', log, log], detached: true });
  for (let i = 0; i < 60; i++) { try { await fetch(`http://127.0.0.1:${PORT}/`, { redirect: 'manual' }); await dort(4000); return enfant; } catch { await dort(1000); } }
  throw new Error('serveur non démarré, voir serveur.log');
}
const arreter = (enfant) => { try { process.kill(-enfant.pid, 'SIGTERM'); } catch {} };

function vibe(nom, dossier, prompt, limite) {
  const sortie = path.join(sorties, nom);
  fs.mkdirSync(sortie, { recursive: true });
  const env = { ...commun, VIBE_HOME: path.join(maison, '.vibe'), PIECEMAKER_DOSSIER: dossier, VIBE_ACTIVE_MODEL: MODELE, VIBE_ENABLE_CONNECTORS: 'false',
    VIBE_MODELS: JSON.stringify({ [MODELE]: { name: MODELE, provider: 'mistral', alias: MODELE, display_name: MODELE } }) };
  const args = ['--trust', '--workdir', dossier, '--auto-approve', '--disabled-tools', 'bash', '--disabled-tools', 'web_search', '--disabled-tools', 'web_fetch', '--disabled-tools', 'connector_*',
    '--output-dir', sortie, '--time-limit', String(limite), '--output', 'streaming', '-p', prompt];
  const debut = Date.now();
  return new Promise((k) => {
    const c = spawn(VIBE, args, { cwd: dossier, env, stdio: ['ignore', fs.openSync(path.join(sortie, 'flux.jsonl'), 'w'), fs.openSync(path.join(sortie, 'erreurs.txt'), 'w')] });
    c.on('error', (e) => k({ nom, erreur: e.message }));
    c.on('close', (code) => {
      let e = {};
      try { e = JSON.parse(fs.readFileSync(path.join(sortie, 'export.json'), 'utf8')); } catch {}
      const ligne = { nom, code, secondes: Math.round((Date.now() - debut) / 1000), issue: e.outcome, usage: e.usage, cout: e.cost_usd };
      fs.writeFileSync(path.join(sortie, 'mesure.json'), JSON.stringify(ligne));
      console.log(JSON.stringify(ligne));
      k(ligne);
    });
  });
}

async function verifier(dossier) {
  const env = { ...commun, HOME: maison, PIECEMAKER_DOSSIER: dossier };
  return execFileSync('node', [path.join(REPO, 'server/piecemaker/vendor/skills/Skill-PieceMaker/scripts/pm.mjs'), 'okf', 'verify'], { cwd: dossier, env }).toString();
}

if (etape === 'preparer') {
  fs.mkdirSync(path.join(maison, '.vibe'), { recursive: true });
  fs.mkdirSync(pm, { recursive: true });
  fs.mkdirSync(sorties, { recursive: true });
  fs.writeFileSync(path.join(pm, 'config.json'), '{"anonymizer":{"enabled":false}}');
  const cle = path.join(os.homedir(), '.vibe', '.env');
  if (fs.existsSync(cle) && !fs.existsSync(path.join(maison, '.vibe', '.env'))) fs.symlinkSync(cle, path.join(maison, '.vibe', '.env'));
  for (const nom of ['avec', 'sans']) execFileSync('node', [path.join(KIT, 'preparer.mjs'), R, PORT, '-', nom]);
  let s = await serveur();
  for (const d of [AVEC, SANS]) execFileSync('node', [path.join(KIT, 'projet.cjs'), REPO, path.join(pm, 'auth.db'), d]);
  arreter(s); await dort(3000);
  s = await serveur(); await dort(5000);
  fs.mkdirSync(path.join(AVEC, '.piecemaker', 'okf'), { recursive: true });
  fs.writeFileSync(path.join(AVEC, '.piecemaker', 'okf', 'index.md'), '---\nokf_version: "0.3"\n---\n# Dossier\n');
  execFileSync('node', [path.join(KIT, 'preparer.mjs'), R, PORT, '--index', 'avec'], { stdio: 'inherit' });
  arreter(s);
  console.log(fs.readdirSync(AVEC, { withFileTypes: true }).map((e) => e.name).join(' '), '|', fs.existsSync(path.join(maison, '.vibe', 'hooks.toml')) ? 'hooks ok' : 'HOOKS ABSENTS');
}
if (etape === 'essai') await vibe('essai', SANS, 'Réponds seulement : prêt', 60);
if (etape === 'index') {
  const s = await serveur();
  await vibe('index', AVEC, 'Construis l’index OKF de ce dossier avec le skill okf : une fiche par pièce, pour toutes les pièces.', 1500);
  const rapport = await verifier(AVEC);
  fs.writeFileSync(path.join(sorties, 'verification.txt'), rapport);
  console.log(rapport);
  arreter(s);
}
if (etape === 'questions') {
  const s = await serveur();
  const taches = [];
  for (const tour of [1, 2]) for (const [cle, q] of QUESTIONS) {
    taches.push([`sans-${cle}-${tour}`, SANS, q]);
    taches.push([`avec-${cle}-${tour}`, AVEC, q]);
    taches.push([`consigne-${cle}-${tour}`, AVEC, `Commence par l’index OKF du dossier (skill okf). ${q}`]);
  }
  const file = [...taches];
  await Promise.all(Array.from({ length: Number(process.env.BANC_PARALLELE || 2) }, async () => { for (let t; (t = file.shift());) await vibe(...t, 240); }));
  arreter(s);
}
if (etape === 'bilan') {
  const lignes = fs.readdirSync(sorties).filter((n) => fs.existsSync(path.join(sorties, n, 'mesure.json'))).map((n) => {
    const m = JSON.parse(fs.readFileSync(path.join(sorties, n, 'mesure.json'), 'utf8'));
    const flux = fs.readFileSync(path.join(sorties, n, 'flux.jsonl'), 'utf8').split('\n').filter(Boolean).flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
    const outils = flux.flatMap((e) => (e.tool_calls ?? []).map((c) => `${c.function?.name} ${String(c.function?.arguments ?? '').slice(0, 160)}`));
    const reponse = flux.filter((e) => e.role === 'assistant' && e.content).map((e) => typeof e.content === 'string' ? e.content : JSON.stringify(e.content)).at(-1) ?? '';
    return { ...m, outils, reponse };
  });
  fs.writeFileSync(path.join(R, 'bilan.json'), JSON.stringify(lignes, null, 1));
  console.log(lignes.length, 'sessions');
}
