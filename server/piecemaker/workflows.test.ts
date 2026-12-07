import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { argumentsPm, lancerPm, lireWorkflows } from './workflows.js';

test('remplace document et ancre dans les arguments de la commande pm', () => {
  assert.deepEqual(argumentsPm('docx sources {document} --motif "ancre {ancre}"', { document: 'acte.docx', ancre: '[DEMANDEUR]' }),
    ['docx', 'sources', 'acte.docx', '--motif', 'ancre [DEMANDEUR]']);
});

test('ajoute les workflows de l’utilisateur aux workflows intégrés et ignore les entrées invalides', async (t) => {
  const dossier = await mkdtemp(path.join(os.tmpdir(), 'pm-workflows-'));
  t.after(() => rm(dossier, { recursive: true, force: true }));
  const fichier = path.join(dossier, 'workflows.json');
  await writeFile(fichier, JSON.stringify([{ id: 'perso', nom: 'Perso', prompt: 'Fais-le.' }, { id: 'incomplet' }]));
  assert.deepEqual((await lireWorkflows(fichier)).map((workflow) => workflow.id), ['verifier-sources', 'perso']);
  assert.deepEqual((await lireWorkflows(path.join(dossier, 'absent.json'))).map((workflow) => workflow.id), ['verifier-sources']);
});

test('lit une liste JSON, un texte ou une erreur de la commande', async (t) => {
  const dossier = await mkdtemp(path.join(os.tmpdir(), 'pm-workflows-'));
  t.after(() => rm(dossier, { recursive: true, force: true }));
  const script = path.join(dossier, 'pm.mjs');
  await writeFile(script, `const [mode] = process.argv.slice(2);
if (mode === 'liste') console.log(JSON.stringify({ elements: [{ statut: 'vert', titre: 'Note 1', explication: 'ok' }] }));
else if (mode === 'texte') console.log('fait');
else { console.error('commande inconnue'); process.exit(1); }`);
  assert.deepEqual(await lancerPm(script, ['liste'], dossier), { ok: true, elements: [{ statut: 'vert', titre: 'Note 1', explication: 'ok' }] });
  assert.deepEqual(await lancerPm(script, ['texte'], dossier), { ok: true, texte: 'fait' });
  assert.deepEqual(await lancerPm(script, ['autre'], dossier), { ok: false, erreur: 'commande inconnue' });
});
