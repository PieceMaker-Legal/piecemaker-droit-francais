import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';

import express from 'express';

import { argumentsPm, createWorkflowsRouter, lancerPm, lireWorkflows } from './workflows.js';

async function dossierTemporaire(t: TestContext) {
  const dossier = await mkdtemp(path.join(os.tmpdir(), 'pm-workflows-'));
  t.after(() => rm(dossier, { recursive: true, force: true }));
  return dossier;
}

const SCRIPT = `const [mode, ...reste] = process.argv.slice(2);
const elements = [{ statut: 'vert', titre: 'Note 1', explication: 'ok' }];
if (mode === 'liste') console.log(JSON.stringify({ elements }));
else if (mode === 'texte') console.log('fait');
else if (mode === 'echo') console.log(reste.join(' '));
else if (mode === 'partiel') { console.log(JSON.stringify({ elements })); process.exit(2); }
else { console.error('commande inconnue'); process.exit(1); }`;

test('remplace document et ancre dans les arguments de la commande pm', () => {
  assert.deepEqual(argumentsPm('docx sources {document} --motif "ancre {ancre}"', { document: 'acte.docx', ancre: '[DEMANDEUR]' }),
    ['docx', 'sources', 'acte.docx', '--motif', 'ancre [DEMANDEUR]']);
});

test('ajoute les workflows personnels, qui remplacent un intégré de même id', async (t) => {
  const dossier = await dossierTemporaire(t);
  const fichier = path.join(dossier, 'workflows.json');
  await writeFile(fichier, JSON.stringify([{ id: 'perso', nom: 'Perso', prompt: 'Fais-le.' }, { id: 'verifier-sources', nom: 'Mes sources', prompt: 'Autre.' }, { id: 'incomplet' }]));
  assert.deepEqual((await lireWorkflows(fichier)).workflows.map((workflow) => workflow.nom), ['Perso', 'Mes sources']);
  assert.equal((await lireWorkflows(path.join(dossier, 'absent.json'))).erreur, undefined);
  await writeFile(fichier, '{ illisible');
  const illisible = await lireWorkflows(fichier);
  assert.deepEqual(illisible.workflows.map((workflow) => workflow.id), ['verifier-sources']);
  assert.match(illisible.erreur ?? '', /illisible/);
});

test('lit une liste JSON, même en cas d’échec, un texte ou une erreur', async (t) => {
  const dossier = await dossierTemporaire(t);
  const script = path.join(dossier, 'pm.mjs');
  await writeFile(script, SCRIPT);
  const elements = [{ statut: 'vert', titre: 'Note 1', explication: 'ok' }];
  assert.deepEqual(await lancerPm(script, ['liste'], dossier), { ok: true, elements });
  assert.deepEqual(await lancerPm(script, ['partiel'], dossier), { ok: true, elements });
  assert.deepEqual(await lancerPm(script, ['texte'], dossier), { ok: true, texte: 'fait' });
  assert.deepEqual(await lancerPm(script, ['autre'], dossier), { ok: false, erreur: 'commande inconnue' });
});

test('la route lance la commande du workflow sur le document du dossier', async (t) => {
  const dossier = await dossierTemporaire(t);
  const script = path.join(dossier, 'pm.mjs');
  const fichier = path.join(dossier, 'workflows.json');
  await writeFile(script, SCRIPT);
  await writeFile(fichier, JSON.stringify([
    { id: 'echo', nom: 'Écho', prompt: 'p', commande: 'echo {document} {ancre}', ancre: '[DEMANDEUR]' },
    { id: 'sans', nom: 'Sans commande', prompt: 'p' },
  ]));
  const app = express();
  app.use(createWorkflowsRouter({ getProjectPathById: (id) => (id === 'p1' ? dossier : null) }, fichier, script));
  const server = app.listen(0);
  t.after(() => server.close());
  await new Promise((resolve) => server.once('listening', resolve));
  const lancer = (body: object) => fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/workflows/lancer`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }).then(async (response) => ({ status: response.status, body: await response.json() }));

  assert.deepEqual(await lancer({ projectId: 'p1', id: 'echo', document: path.join(dossier, 'Actes', 'acte.docx') }),
    { status: 200, body: { ok: true, texte: `${path.join('Actes', 'acte.docx')} [DEMANDEUR] --dossier ${dossier}` } });
  assert.deepEqual(await lancer({ projectId: 'p1', id: 'sans', document: 'acte.docx' }), { status: 200, body: { ok: false, erreur: 'Ce workflow n’a pas de commande pm.' } });
  assert.equal((await lancer({ projectId: 'inconnu', id: 'echo', document: 'acte.docx' })).status, 400);
});
