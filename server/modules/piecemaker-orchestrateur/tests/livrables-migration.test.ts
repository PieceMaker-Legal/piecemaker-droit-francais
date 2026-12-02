import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { migrerLivrables } from '../livrables-migration.js';

const row = (id: string, threadId: string | null, ref: string, state: string, title: string, updatedAt: string, extra = {}) =>
  ({ id, kind: 'document', ref, title, state, threadId, updatedAt, ...extra });

function copieFictive(ctx: { after: (fn: () => void) => void }) {
  const dossier = mkdtempSync(path.join(os.tmpdir(), 'pm-l05-'));
  ctx.after(() => rmSync(dossier, { recursive: true, force: true }));
  const file = path.join(dossier, 'etat.json');
  writeFileSync(file, JSON.stringify({
    version: 1, revision: 7, settings: { folders: [] },
    threads: [{ id: 'fil-1', title: 'Fil fictif 1' }, { id: 'fil-2', title: 'Fil fictif 2' }],
    messages: [], decisions: [], schedules: [], lookups: [],
    deliverables: [
      row('liv-1', 'fil-1', 'note-Jean Dupont.docx', 'valide', 'Note Jean Dupont', '2026-01-01T10:00:00.000Z'),
      row('liv-2', 'fil-1', 'note-Jean Dupont.docx', 'valide', 'Note Jean Dupont', '2026-01-02T10:00:00.000Z'),
      row('liv-3', 'fil-1', 'piecemaker://artifact/fictif', 'a_relire', 'Artefact fictif', '2026-01-02T11:00:00.000Z', { kind: 'artifact' }),
      row('liv-4', 'fil-2', 'note-Jean Dupont.docx', 'brouillon', 'Note Jean Dupont', '2026-01-03T10:00:00.000Z'),
      row('liv-5', 'fil-1', 'contrat-Société Exemple SAS.docx', 'valide', 'Contrat Société Exemple SAS v1', '2026-01-04T10:00:00.000Z'),
      row('liv-6', 'fil-1', 'contrat-Société Exemple SAS.docx', 'a_relire', 'Contrat Société Exemple SAS v1', '2026-01-05T10:00:00.000Z'),
      row('liv-7', 'fil-9', 'annexe-fictive.docx', 'a_relire', 'Annexe fictive', '2026-01-06T10:00:00.000Z'),
      row('liv-8', 'fil-2', '', 'brouillon', 'Sans référence', '2026-01-07T10:00:00.000Z'),
      row('liv-9', null, 'modele-fictif.docx', 'a_relire', 'Modèle fictif', '2026-01-08T10:00:00.000Z'),
      row('liv-10', 'fil-2', 'liste-fictive.docx', 'a_relire', 'Liste fictive A', '2026-01-09T10:00:00.000Z'),
      row('liv-11', 'fil-2', 'liste-fictive.docx', 'a_relire', 'Liste fictive B', '2026-01-10T10:00:00.000Z'),
    ],
    metrics: { turns: [], recycles: [], inFlight: {} },
    orchestrator: { chatSessionId: null, running: false, pending: [], heldUpdates: [] },
  }, null, 2));
  return { dossier, file };
}

test('L05-migration : l’inventaire à blanc ne modifie pas le fichier et détecte les conflits', ctx => {
  const { dossier, file } = copieFictive(ctx);
  const avant = readFileSync(file, 'utf8');
  const rapport = migrerLivrables(file, { appliquer: false });
  assert.equal(readFileSync(file, 'utf8'), avant);
  assert.equal(readdirSync(dossier).length, 1);
  assert.equal(rapport.appliqué, false);
  assert.deepEqual([rapport.avant, rapport.apres], [11, 10]);
  assert.deepEqual(rapport.fusions, [{ cle: JSON.stringify(['fil-1', 'document', 'note-Jean Dupont.docx']), garde: 'liv-1', retires: ['liv-2'] }]);
  assert.deepEqual(rapport.conflits.map(conflit => [conflit.ids, conflit.raisons]), [
    [['liv-5', 'liv-6'], ['états différents']],
    [['liv-10', 'liv-11'], ['titres différents']],
  ]);
  assert.deepEqual(rapport.preserves, [{ id: 'liv-7', raison: 'fil absent' }, { id: 'liv-8', raison: 'référence vide' }]);
});

test('L05-migration : l’application sauvegarde, fusionne sans perte de validation et garde les fils intacts', ctx => {
  const { dossier, file } = copieFictive(ctx);
  const avant = JSON.parse(readFileSync(file, 'utf8'));
  const rapport = migrerLivrables(file, { appliquer: true });
  assert.equal(rapport.appliqué, true);
  const sauvegarde = rapport.sauvegarde!;
  assert.deepEqual(JSON.parse(readFileSync(sauvegarde, 'utf8')), avant);
  assert.equal(readdirSync(dossier).some(name => name.endsWith('.tmp')), false);
  const apres = JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(apres.revision, 8);
  assert.deepEqual(apres.threads, avant.threads);
  assert.equal(apres.deliverables.length, 10);
  assert.deepEqual(apres.deliverables.find((d: { id: string }) => d.id === 'liv-1'), row('liv-1', 'fil-1', 'note-Jean Dupont.docx', 'valide', 'Note Jean Dupont', '2026-01-02T10:00:00.000Z'));
  assert.equal(apres.deliverables.some((d: { id: string }) => d.id === 'liv-2'), false);
  assert.equal(apres.deliverables.some((d: { id: string }) => d.id === 'liv-4'), true);
  assert.equal(apres.deliverables.filter((d: { id: string }) => ['liv-5', 'liv-6', 'liv-10', 'liv-11'].includes(d.id)).length, 4);
});

test('L05-migration : un second passage ne change ni le fichier ni la sauvegarde', ctx => {
  const { dossier, file } = copieFictive(ctx);
  migrerLivrables(file, { appliquer: true });
  const premier = readFileSync(file, 'utf8');
  const fichiers = readdirSync(dossier).sort();
  const second = migrerLivrables(file, { appliquer: true });
  assert.equal(second.appliqué, false);
  assert.equal(second.fusions.length, 0);
  assert.equal(second.conflits.length, 2);
  assert.equal(readFileSync(file, 'utf8'), premier);
  assert.deepEqual(readdirSync(dossier).sort(), fichiers);
});
