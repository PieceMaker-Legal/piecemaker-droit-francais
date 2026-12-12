import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';

import express from 'express';

import { argumentsPm, createWorkflowsLocalRouter, createWorkflowsRouter, ecrireWorkflow, lancerPm, lireWorkflows, retirerWorkflow } from './workflows.js';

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

test('la route répond 500 avec l’erreur quand une lecture échoue pendant le lancement', async (t) => {
  const dossier = await dossierTemporaire(t);
  const app = express();
  app.use(createWorkflowsRouter({ getProjectPathById: () => { throw new Error('base indisponible'); } }, path.join(dossier, 'workflows.json'), 'pm.mjs'));
  const server = app.listen(0);
  t.after(() => server.close());
  await new Promise((resolve) => server.once('listening', resolve));
  const response = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/workflows/lancer`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ projectId: 'p1', id: 'echo', document: 'acte.docx' }),
  });
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { ok: false, erreur: 'base indisponible' });
});

test('écrit, remplace et retire un workflow personnel sans toucher aux autres', async (t) => {
  const dossier = await dossierTemporaire(t);
  const fichier = path.join(dossier, 'sous', 'workflows.json');
  await ecrireWorkflow(fichier, { id: 'parties', nom: 'Intégrer les parties', prompt: 'Remplis {ancre}.', ancre: '[DEMANDEUR]' });
  await ecrireWorkflow(fichier, { id: 'autre', nom: 'Autre', prompt: 'p', commande: '' });
  await ecrireWorkflow(fichier, { id: 'parties', nom: 'Parties', prompt: 'Remplis {ancre}.' });
  assert.deepEqual(JSON.parse(await readFile(fichier, 'utf8')), [{ id: 'autre', nom: 'Autre', prompt: 'p' }, { id: 'parties', nom: 'Parties', prompt: 'Remplis {ancre}.' }]);
  await retirerWorkflow(fichier, 'autre');
  assert.deepEqual((await lireWorkflows(fichier)).workflows.map((workflow) => workflow.id), ['verifier-sources', 'parties']);
  await assert.rejects(() => ecrireWorkflow(fichier, { id: 'Avec Espace', nom: 'x', prompt: 'p' }), /minuscules/);
  await assert.rejects(() => retirerWorkflow(fichier, 'verifier-sources'), /Aucun workflow personnel/);
  await writeFile(fichier, '{ illisible');
  await assert.rejects(() => ecrireWorkflow(fichier, { id: 'x', nom: 'x', prompt: 'p' }));
  assert.equal(await readFile(fichier, 'utf8'), '{ illisible');
});

test('la route locale réservée au poste écrit, liste et teste un workflow', async (t) => {
  const dossier = await dossierTemporaire(t);
  const script = path.join(dossier, 'pm.mjs');
  const fichier = path.join(dossier, 'workflows.json');
  await writeFile(script, SCRIPT);
  let local = true;
  const app = express();
  app.use(createWorkflowsLocalRouter({ getProjectPath: (chemin) => (chemin === dossier ? { project_path: dossier } : null) }, () => local, fichier, script));
  const server = app.listen(0);
  t.after(() => server.close());
  await new Promise((resolve) => server.once('listening', resolve));
  const appeler = (body: object) => fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/workflows`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  }).then(async (response) => ({ status: response.status, body: await response.json() as { resultat: { workflows: Array<{ id: string }> } } }));

  await appeler({ action: 'ecrire', workflow: { id: 'echo', nom: 'Écho', prompt: 'p', commande: 'echo {document}' } });
  assert.deepEqual((await appeler({ action: 'lister' })).body.resultat.workflows.map((workflow) => workflow.id), ['verifier-sources', 'echo']);
  assert.deepEqual((await appeler({ action: 'tester', id: 'echo', folder: dossier, document: 'acte.docx' })).body.resultat, { ok: true, texte: `acte.docx --dossier ${dossier}` });
  assert.equal((await appeler({ action: 'inconnue' })).status, 400);
  local = false;
  assert.equal((await appeler({ action: 'lister' })).status, 403);
});
