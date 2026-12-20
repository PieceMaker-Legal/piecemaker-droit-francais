import { once } from 'node:events';
import { mkdtemp, realpath, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

import express from 'express';
import JSZip from 'jszip';
import { expect, it, vi } from 'vitest';

import { createDocxNoteCitationsLocalRouter, createDocxNoteCitationsRouter } from '@/modules/piecemaker-docx/index.js';

import { createDispatchSession } from '../index.js';

it('relie deux notes par le MCP et retrouve les mêmes sources après renommage dans le volet Word', async () => {
  const root = await realpath(await mkdtemp(path.join(tmpdir(), 'pm-word-mcp-')));
  const app = express();
  app.use('/api/piecemaker/local', createDocxNoteCitationsLocalRouter({
    getProjectPath: (folder) => folder === root ? { project_path: root } : null,
  }, () => true, async () => ({ kind: 'texte', title: 'Article fictif', text: 'Première phrase. Seconde phrase.' })));
  app.use(createDocxNoteCitationsRouter({ getProjectPathById: () => root }));
  const server = app.listen(0, '127.0.0.1');
  const session = createDispatchSession({ profile: 'dossier', caseRoot: root });
  try {
    await once(server, 'listening');
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Serveur temporaire indisponible.');
    vi.stubEnv('CLOUDCLI_HOME', root);
    vi.stubEnv('PIECEMAKER_APP_PORT', String(address.port));
    const document = 'Projet fictif.docx';
    const zip = new JSZip();
    const ns = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    zip.file('word/document.xml', `<w:document xmlns:w="${ns}"><w:body><w:p><w:r><w:footnoteReference w:id="7"/><w:footnoteReference w:id="11"/></w:r></w:p></w:body></w:document>`);
    zip.file('word/footnotes.xml', `<w:footnotes xmlns:w="${ns}"><w:footnote w:id="7"><w:p><w:r><w:t>Pièce</w:t></w:r></w:p></w:footnote><w:footnote w:id="11"><w:p><w:r><w:t>Article</w:t></w:r></w:p></w:footnote></w:footnotes>`);
    await writeFile(path.join(root, document), await zip.generateAsync({ type: 'nodebuffer' }));
    await writeFile(path.join(root, 'Accord.txt'), 'Le délai est de 30 jours.');
    const args = { document, links: [
      { note: 1, piece: 'Accord.txt', quote: '30 jours' },
      { note: 2, legal_id: 'LEGIARTI000000000001', quotes: ['Première phrase', 'Seconde phrase'] },
    ] };
    expect(await session.call('read', 'features.case.link_note_sources', args)).toMatchObject({ refused: true, reason: 'read_only' });
    const linked = await session.call('act', 'features.case.link_note_sources', args);
    if (linked.refused) throw new Error(linked.message);
    expect(linked.result.isError, JSON.stringify(linked.result.content)).not.toBe(true);
    await rename(path.join(root, document), path.join(root, 'Copie-renommee.docx'));
    const checked = await session.call('read', 'features.case.check_docx_sources', { document: 'Copie-renommee.docx', compact: true });
    if (checked.refused) throw new Error(checked.message);
    const result = checked.result.content[0];
    if (result.type !== 'text') throw new Error('Résultat de vérification inattendu.');
    expect(JSON.parse(result.text)).toMatchObject({ counts: { verified: 3, warning: 0, error: 0 }, issues: [] });
    const url = `http://127.0.0.1:${address.port}/docx-note-citations?projectId=test&path=Copie-renommee.docx`;
    const detail = await (await fetch(url + '&type=footnote&id=11')).json();
    expect(detail).toMatchObject({ sources: [{ quotes: [{ quote: 'Première phrase' }, { quote: 'Seconde phrase' }] }] });
  } finally {
    vi.unstubAllEnvs();
    await session.close();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    await rm(root, { recursive: true, force: true });
  }
}, 20000);
