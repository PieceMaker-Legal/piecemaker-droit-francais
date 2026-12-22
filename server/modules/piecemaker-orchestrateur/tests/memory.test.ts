import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test, { type TestContext } from 'node:test';

import { openMemory } from '../memory.js';

const STAMP = '2026-01-05T12:00:00.000Z';

function dossier(t: TestContext) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'pm-memoire-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  return root;
}

function legacy(root: string) {
  const dir = path.join(root, '.piecemaker', 'orchestrateur');
  mkdirSync(dir, { recursive: true });
  return dir;
}

function memoireDir(root: string) {
  return path.join(root, '.piecemaker', 'orchestrateur', 'memoire');
}

test('L07-migration : un texte existant devient le sujet général, avec sa révision, et deux ouvertures donnent le même contenu', t => {
  const root = dossier(t);
  const dir = legacy(root);
  writeFileSync(path.join(dir, 'memoire.md'), 'Préférence fictive du client A');
  writeFileSync(path.join(dir, 'memoire.json'), JSON.stringify({ revision: 3, updatedAt: STAMP }));
  const first = openMemory(root).read();
  assert.deepEqual(first, { subject: 'general', text: 'Préférence fictive du client A', revision: 3, updatedAt: STAMP });
  assert.deepEqual(openMemory(root).read(), first);
  assert.equal(readFileSync(path.join(dir, 'memoire.md'), 'utf8'), 'Préférence fictive du client A');
});

test('L07-migration : une mémoire vide ouvre le sujet général à zéro, sans sujet', t => {
  const root = dossier(t);
  const memory = openMemory(root);
  assert.deepEqual(memory.read(), { subject: 'general', text: '', revision: 0, updatedAt: null });
  assert.deepEqual(memory.subjects(), { total: 0, names: [] });
});

test('L07-migration : un journal laissé avant migration se rejoue une seule fois', t => {
  const root = dossier(t);
  const dir = legacy(root);
  writeFileSync(path.join(dir, 'memoire.md'), 'Ancien texte');
  writeFileSync(path.join(dir, 'memoire.json'), JSON.stringify({ revision: 3, updatedAt: STAMP }));
  writeFileSync(path.join(dir, 'memoire.pending'), JSON.stringify({ text: 'Texte en attente', revision: 4, updatedAt: STAMP }));
  const once = openMemory(root).read();
  assert.deepEqual(once, { subject: 'general', text: 'Texte en attente', revision: 4, updatedAt: STAMP });
  assert.deepEqual(openMemory(root).read(), once);
});

test('L07-migration : un journal de sujet interrompu se rejoue à l’ouverture suivante', t => {
  const root = dossier(t);
  openMemory(root).write('fiscal', 'Régime fictif', 0, STAMP);
  writeFileSync(path.join(memoireDir(root), 'pending.json'), JSON.stringify({ subject: 'fiscal', text: 'Régime corrigé', revision: 2, updatedAt: STAMP }));
  assert.deepEqual(openMemory(root).read('fiscal'), { subject: 'fiscal', text: 'Régime corrigé', revision: 2, updatedAt: STAMP });
  assert.equal(existsSync(path.join(memoireDir(root), 'pending.json')), false);
  assert.deepEqual(openMemory(root).read('fiscal'), { subject: 'fiscal', text: 'Régime corrigé', revision: 2, updatedAt: STAMP });
});

test('L07-concurrence : deux écritures à la même révision donnent un conflit lisible, la première reste', t => {
  const root = dossier(t);
  const memory = openMemory(root);
  assert.equal(memory.write(undefined, 'Première version', 0, STAMP).revision, 1);
  assert.throws(() => memory.write(undefined, 'Seconde version', 0, STAMP), {
    code: 400, message: /Subject "general".*current revision 1.*received revision 0.*Read the subject again with read_memory.*Merge the changes.*Write with the new revision/,
  });
  assert.equal(memory.read().text, 'Première version');
});

test('Un sujet absent exige la révision zéro', t => {
  const memory = openMemory(dossier(t));
  assert.throws(() => memory.write('bail', 'Texte fictif', 2, STAMP), {
    code: 400, message: /Subject "bail".*current revision 0.*received revision 2.*does not exist.*Use revision 0 to create it/,
  });
});

test('Un texte trop long indique sa longueur et la limite', t => {
  const memory = openMemory(dossier(t));
  assert.throws(() => memory.write('bail', 'x'.repeat(60001), 0, STAMP), {
    code: 400, message: /60001 characters.*60000 characters.*Shorten it or use another subject/,
  });
});

test('Au plafond de sujets, le message propose un sujet existant', t => {
  const memory = openMemory(dossier(t));
  for (let i = 0; i < 200; i++) memory.write(`note-${i}`, '', 0, STAMP);
  assert.throws(() => memory.write('bail', 'Texte fictif', 0, STAMP), {
    code: 400, message: /200 subjects.*Use an existing subject/,
  });
});

test('L07-concurrence : une écriture générale périmée ne remplace pas les sujets nouveaux', t => {
  const root = dossier(t);
  const memory = openMemory(root);
  memory.write('fiscal', 'Régime fictif', 0, STAMP);
  memory.write('contrat', 'Contrat fictif', 0, STAMP);
  assert.throws(() => memory.write(undefined, 'Écrasement', 1, STAMP), { code: 400 });
  assert.throws(() => memory.write('fiscal', 'Écrasement', 0, STAMP), { code: 400 });
  memory.write(undefined, 'Général', 0, STAMP);
  assert.equal(memory.read('fiscal').text, 'Régime fictif');
  assert.equal(memory.read('contrat').text, 'Contrat fictif');
  assert.equal(memory.read().text, 'Général');
});

test('L07-isolation : un autre dossier ne lit pas le sujet d’un dossier', t => {
  const a = dossier(t);
  const b = dossier(t);
  openMemory(a).write('fiscal', 'Régime fictif de la société B', 0, STAMP);
  assert.deepEqual(openMemory(b).read('fiscal'), { subject: 'fiscal', text: '', revision: 0, updatedAt: null });
  assert.deepEqual(openMemory(b).subjects(), { total: 0, names: [] });
});

test('La lecture explique le format du sujet et limite le nom affiché', t => {
  const memory = openMemory(dossier(t));
  const format = 'Use lowercase letters without accents, digits and hyphens, at most 64 characters. Start with a letter or a digit.';
  assert.throws(() => memory.read('Bail Été'), { code: 400, message: `Invalid subject "Bail Été". ${format}` });
  assert.throws(() => memory.read('x'.repeat(65)), { code: 400, message: `Invalid subject "${'x'.repeat(64)}". ${format}` });
  assert.throws(() => memory.read(123), { code: 400, message: `Invalid subject. ${format}` });
});

test('L07-isolation : un nom de sujet hors format est refusé avant toute écriture', t => {
  const root = dossier(t);
  const memory = openMemory(root);
  for (const subject of ['../voisin', 'Fiscal', 'a/b', '.cache', 'x'.repeat(65)]) {
    assert.throws(() => memory.write(subject, 'Texte fictif', 0, STAMP), { code: 400 }, subject);
  }
  assert.equal(existsSync(path.join(memoireDir(root), 'pending.json')), false);
});

test('L07-isolation : un dossier de mémoire relié à l’extérieur est refusé', t => {
  const root = dossier(t);
  const outside = dossier(t);
  symlinkSync(outside, path.join(legacy(root), 'memoire'));
  assert.throws(() => openMemory(root), { code: 403 });
});

test('L07-isolation : un fichier de sujet relié à l’extérieur est refusé sans journal', t => {
  const root = dossier(t);
  const outside = dossier(t);
  const memory = openMemory(root);
  memory.write('fiscal', 'Régime fictif', 0, STAMP);
  const target = path.join(outside, 'note.md');
  writeFileSync(target, 'Hors dossier');
  rmSync(path.join(memoireDir(root), 'fiscal.md'));
  symlinkSync(target, path.join(memoireDir(root), 'fiscal.md'));
  assert.throws(() => memory.write('fiscal', 'Écrasement', 1, STAMP), { code: 403 });
  assert.throws(() => memory.read('fiscal'), {
    code: 403, message: 'A symbolic link blocks access to memory. You cannot fix this. Tell the coordinator.',
  });
  assert.equal(readFileSync(target, 'utf8'), 'Hors dossier');
  assert.equal(existsSync(path.join(memoireDir(root), 'pending.json')), false);
});
