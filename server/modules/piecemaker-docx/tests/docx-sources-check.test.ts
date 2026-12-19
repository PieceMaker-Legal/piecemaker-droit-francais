import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import JSZip from 'jszip';

import { checkDocxSources, readDocxNoteCitationOverview, writeDocxNoteCitations } from '@/modules/piecemaker-docx/index.js';

const ns = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const reference = (id: number) => `<w:r><w:footnoteReference w:id="${id}"/></w:r>`;
const footnote = (id: number) => `<w:footnote w:id="${id}"><w:p><w:r><w:t>note ${id}</w:t></w:r></w:p></w:footnote>`;

test('classe chaque citation en vert, jaune ou rouge avec le texte qui précède l’appel', async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'pm-sources-check-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const zip = new JSZip();
  zip.file('word/document.xml', `<w:document xmlns:w="${ns}"><w:body>
    <w:p><w:r><w:t>Introduction. Jean Dupont a signé le contrat.</w:t></w:r>${reference(2)}</w:p>
    <w:p><w:r><w:t>Le prix est fixé.</w:t></w:r>${reference(3)}<w:r><w:t> Il est dû.</w:t></w:r>${reference(4)}</w:p>
  </w:body></w:document>`);
  zip.file('word/footnotes.xml', `<w:footnotes xmlns:w="${ns}">${footnote(2)}${footnote(3)}${footnote(4)}</w:footnotes>`);
  await writeFile(path.join(root, 'acte.docx'), await zip.generateAsync({ type: 'nodebuffer' }));
  const texte = 'Début. Passage fictif. Fin.';
  await writeFile(path.join(root, 'piece.txt'), texte);
  const source = (id: string, ambiguous = false) => ({
    id, kind: 'text', reference: 'piece.txt', documentPath: 'piece.txt', fingerprint: createHash('sha256').update(texte).digest('hex'),
    provenance: 'vérification fictive', completeness: 'complete', ...(ambiguous ? { ambiguous } : {}), quotes: [{ quote: 'Passage fictif', start: 7, end: 21 }],
  });
  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 2, [source('s1')]);
  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 3, [source('s2', true)]);

  const elements = await checkDocxSources(root, 'acte.docx');

  assert.deepEqual(elements.map(({ titre, statut, cible }) => ({ titre, statut, cible })), [
    { titre: 'piece.txt', statut: 'vert', cible: 'Introduction. Jean Dupont a signé le contrat.' },
    { titre: 'piece.txt', statut: 'jaune', cible: 'Le prix est fixé.' },
    { titre: 'note 4', statut: 'rouge', cible: 'Le prix est fixé. Il est dû.' },
  ]);
  assert.match(elements[0].explication, /extrait retrouvé mot pour mot/);
  assert.equal(elements[2].explication, 'Source non liée.');
});

test('garde la fin du paragraphe, coupée sur un mot, quand le texte avant l’appel est long', async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'pm-sources-check-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const long = `${'Mot '.repeat(60)}Conformément à l’art. 3, M. Dupont paie.`;
  const zip = new JSZip();
  zip.file('word/document.xml', `<w:document xmlns:w="${ns}"><w:body><w:p><w:r><w:t>${long}</w:t></w:r>${reference(2)}</w:p></w:body></w:document>`);
  zip.file('word/footnotes.xml', `<w:footnotes xmlns:w="${ns}">${footnote(2)}</w:footnotes>`);
  await writeFile(path.join(root, 'acte.docx'), await zip.generateAsync({ type: 'nodebuffer' }));

  const [element] = await checkDocxSources(root, 'acte.docx');

  assert.ok(element.cible && element.cible.length <= 160 && element.cible.startsWith('Mot '));
  assert.ok(element.cible.endsWith('Conformément à l’art. 3, M. Dupont paie.'));
});

test('expose une vue ordonnée avec statuts workflow et extraits consultables', async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'pm-sources-overview-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const zip = new JSZip();
  const body = '<w:body><w:p><w:r><w:t>Phrase fictive un.</w:t></w:r>' + reference(2) + '</w:p><w:p><w:r><w:t>Phrase fictive deux.</w:t></w:r>' + reference(3) + '</w:p></w:body>';
  zip.file('word/document.xml', `<w:document xmlns:w="${ns}">${body}</w:document>`);
  zip.file('word/footnotes.xml', `<w:footnotes xmlns:w="${ns}">${footnote(2)}${footnote(3)}</w:footnotes>`);
  await writeFile(path.join(root, 'acte.docx'), await zip.generateAsync({ type: 'nodebuffer' }));
  const text = 'Début. Passage fictif. Fin.';
  const fingerprint = createHash('sha256').update(text).digest('hex');
  await writeFile(path.join(root, 'piece.txt'), text);
  const evidence = (id: string) => ({
    id, kind: 'text', reference: 'piece.txt', documentPath: 'piece.txt', fingerprint,
    provenance: 'vérification fictive', completeness: 'complete', quotes: [{ quote: 'Passage fictif', start: 7, end: 21 }],
  });
  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 2, [evidence('source-2')]);
  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 3, [evidence('source-3')]);

  zip.file('word/document.xml', `<w:document xmlns:w="${ns}">${body.replace('Phrase fictive deux.', '« Passage modifié »')}</w:document>`);
  await writeFile(path.join(root, 'acte.docx'), await zip.generateAsync({ type: 'nodebuffer' }));
  const overview = await readDocxNoteCitationOverview(root, 'acte.docx');

  assert.deepEqual(overview.citations.map(({ number, id, status, excerpt, title, quote }) => ({ number, id, status, excerpt, title, quote })), [
    { number: 1, id: 2, status: 'vert', excerpt: 'Phrase fictive un.', title: 'piece.txt', quote: 'Passage fictif' },
    { number: 2, id: 3, status: 'rouge', excerpt: '« Passage modifié »', title: 'piece.txt', quote: 'Passage modifié' },
  ]);
});

test('ouvre le document et le registre une seule fois pendant une vérification', async (t) => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'pm-sources-check-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const zip = new JSZip();
  zip.file('word/document.xml', `<w:document xmlns:w="${ns}"><w:body>
    <w:p><w:r><w:t>Premier passage. Jean Dupont a signé.</w:t></w:r>${reference(2)}</w:p>
    <w:p><w:r><w:t>Deuxième passage fictif.</w:t></w:r>${reference(3)}</w:p>
    <w:p><w:r><w:t>Troisième passage.</w:t></w:r>${reference(4)}</w:p>
  </w:body></w:document>`);
  zip.file('word/footnotes.xml', `<w:footnotes xmlns:w="${ns}">${footnote(2)}${footnote(3)}${footnote(4)}</w:footnotes>`);
  await writeFile(path.join(root, 'acte.docx'), await zip.generateAsync({ type: 'nodebuffer' }));
  const piece = 'Début. Passage fictif. Fin.';
  const autre = 'Autre texte fictif.';
  await writeFile(path.join(root, 'piece.txt'), piece);
  await writeFile(path.join(root, 'autre.txt'), autre);
  const source = (id: string, file: string, contenu: string, quote: string, start: number) => ({
    id, kind: 'text', reference: file, documentPath: file, fingerprint: createHash('sha256').update(contenu).digest('hex'),
    provenance: 'vérification fictive', completeness: 'complete', quotes: [{ quote, start, end: start + quote.length }],
  });
  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 2, [source('s1', 'piece.txt', piece, 'Passage fictif', 7)]);
  await writeDocxNoteCitations(root, 'acte.docx', 'footnote', 3, [
    source('s2', 'piece.txt', piece, 'Passage fictif', 7),
    source('s3', 'autre.txt', autre, 'texte fictif', 6),
  ]);
  await writeFile(path.join(root, 'autre.txt'), 'Autre texte modifié.');
  const loads = t.mock.method(JSZip, 'loadAsync');

  const elements = await checkDocxSources(root, 'acte.docx');

  assert.equal(loads.mock.callCount(), 1);
  assert.deepEqual(elements, [
    { titre: 'piece.txt', statut: 'vert', explication: '« Passage fictif » — extrait retrouvé mot pour mot', cible: 'Premier passage. Jean Dupont a signé.' },
    { titre: 'piece.txt', statut: 'vert', explication: '« Passage fictif » — extrait retrouvé mot pour mot', cible: 'Deuxième passage fictif.' },
    { titre: 'autre.txt', statut: 'rouge', explication: '« texte fictif » — source modifiée ou extrait introuvable', cible: 'Deuxième passage fictif.' },
    { titre: 'note 4', statut: 'rouge', explication: 'Source non liée.', cible: 'Troisième passage.' },
  ]);
});
