import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import JSZip from 'jszip';

import { createDocxNoteCitationsLocalRouter, checkDocxSources, readDocxNoteCitationOverview, writeDocxNoteCitations } from '@/modules/piecemaker-docx/index.js';

import { checkAgentSources } from '../docx-sources-check.service.js';
import { resolveLegalNoteSource } from '../legal-note-source.js';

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

async function agentDocument(t: test.TestContext) {
  const root = await mkdtemp(path.join(os.tmpdir(), 'pm-check-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const zip = new JSZip();
  zip.file('word/document.xml', `<w:document xmlns:w="${ns}"><w:body><w:p><w:r><w:t>Body</w:t></w:r>${reference(7)}<w:r><w:endnoteReference w:id="9"/></w:r></w:p></w:body></w:document>`);
  zip.file('word/footnotes.xml', `<w:footnotes xmlns:w="${ns}">${footnote(7)}</w:footnotes>`);
  zip.file('word/endnotes.xml', `<w:endnotes xmlns:w="${ns}">${footnote(9).replaceAll('footnote', 'endnote')}</w:endnotes>`);
  await writeFile(path.join(root, 'test.docx'), await zip.generateAsync({ type: 'nodebuffer' }));
  return root;
}

test('numbers footnotes and endnotes separately in full output', async (t) => {
  const root = await agentDocument(t);
  const result = await checkAgentSources(root, 'test.docx', false);
  assert.deepEqual(result.elements, ['footnote', 'endnote'].map((type, i) => ({
    type, number: 1, source: '', status: 'error', note_text: i ? 'note 9' : 'note 7',
    explanation: 'No source linked. Use link_note_source.',
  })));
});

test('gives the date boundary and the number of matches with next actions', async (t) => {
  const root = await agentDocument(t);
  const source = (text: string, requestedDate?: string) => resolveLegalNoteSource({
    kind: 'article', id: 'LEGIARTI000000000001', title: 'Example', text, quotes: [{ quote: 'Example' }],
    completeness: 'complete', validFrom: '2020-01-01', validTo: '2024-01-01', requestedDate,
  }).source;
  await writeDocxNoteCitations(root, 'test.docx', 'endnote', 9, [source('Example Example')]);
  for (const [date, limit] of [['2010-01-01', 'Start date: 2020-01-01'], ['2024-01-01', 'End date: 2024-01-01']]) {
    await writeDocxNoteCitations(root, 'test.docx', 'footnote', 7, [source('Example', date)]);
    const { summary } = await checkAgentSources(root, 'test.docx', true);
    assert.deepEqual(summary?.counts, { verified: 0, warning: 1, error: 1 });
    assert.equal(summary?.issues[0].explanation, `The text was not in force on ${date}. ${limit}. Check the date or the source.`);
    assert.equal(summary?.issues[1].explanation, 'The quote matches 2 places. Link again with context.');
  }
});

test('distinguishes document errors without exposing absolute paths', async (t) => {
  const root = await agentDocument(t);
  await writeFile(path.join(root, 'Example.xlsx'), '');
  const router = createDocxNoteCitationsLocalRouter({ getProjectPath: () => ({ project_path: root }) }, () => true);
  for (const [document, error] of [
    ['Example.xlsx', 'document must be a DOCX file.'],
    ['missing.docx', 'document was not found in the case folder: missing.docx'],
    ['../outside.docx', 'document must be in the case folder.'],
  ]) {
    const body = { document, language: 'en', folder: root };
    const result = await new Promise((resolve, reject) => {
      router({ method: 'POST', url: '/docx-sources', headers: {}, body } as never,
        { status() { return this; }, json: resolve } as never, reject);
    });
    assert.deepEqual(result, { error });
  }
});

test('keeps and counts both verified sources of one footnote', async (t) => {
  const root = await agentDocument(t);
  const sources = ['First decision', 'Second decision'].map((title, index) => resolveLegalNoteSource({
    kind: 'case', id: `JURITEXT00000000000${index + 1}`, title, text: title, quotes: [{ quote: title }], completeness: 'complete',
  }).source);
  await writeDocxNoteCitations(root, 'test.docx', 'footnote', 7, sources);
  const { elements } = await checkAgentSources(root, 'test.docx', false);
  assert.ok(elements);
  assert.deepEqual(elements.map(({ type, number, source, status }) => [type, number, source, status]), [
    ['footnote', 1, 'First decision', 'verified'],
    ['footnote', 1, 'Second decision', 'verified'],
    ['endnote', 1, '', 'error'],
  ]);
  const { summary } = await checkAgentSources(root, 'test.docx', true);
  assert.deepEqual(summary, { counts: { verified: 2, warning: 0, error: 1 }, issues: [elements[2]] });
});
