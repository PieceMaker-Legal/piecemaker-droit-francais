import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { DocxEditor, type DocxEditorRef } from '@eigenpal/docx-editor-react';
import { createDocx, createDocumentWithText } from '@eigenpal/docx-editor-core';
import type { Footnote, Insertion, Paragraph, Run, Table } from '@eigenpal/docx-editor-core/types/content';
import type { RenderedDomContext } from '@eigenpal/docx-editor-core/plugin-api';
import { TextSelection } from 'prosemirror-state';
import '@eigenpal/docx-editor-react/styles.css';

import { documentTargetFromEvent } from '@/piecemaker/docx/documentTarget';

declare global {
  interface Window {
    runEigenpalTargetCheck: () => Promise<Record<string, unknown>>;
  }
}

const line = (text: string, formatting?: Run['formatting']): Run => ({ type: 'run', content: [{ type: 'text', text }], ...(formatting ? { formatting } : {}) });
const paragraph = (content: Paragraph['content']): Paragraph => ({ type: 'paragraph', content });

function fixture() {
  const document = createDocumentWithText('texte fictif');
  const identity = paragraph([
    line('ZETA', { highlight: 'yellow' }),
    line('BIO', { highlight: 'yellow', bold: true }),
    { type: 'run', content: [{ type: 'footnoteRef', id: 7 }] },
  ]);
  const shaded = paragraph([line('ombrage fictif', { shading: { fill: { rgb: 'FFFF00' } } })]);
  const revision: Insertion = { type: 'insertion', info: { id: 9, author: 'AUTEUR_FICTIF_01' }, content: [line('révision fictive')] };
  const table: Table = {
    type: 'table', rows: [{ type: 'tableRow', cells: [{ type: 'tableCell', formatting: { shading: { fill: { rgb: 'E8F0FE' } } }, content: [paragraph([line('cellule fictive '), line('ZETA', { highlight: 'yellow' }), line('BIO', { highlight: 'yellow' }), { type: 'run', content: [{ type: 'footnoteRef', id: 7 }] }])] }] }],
  };
  const note: Footnote = { type: 'footnote', id: 7, content: [paragraph([line('note native fictive')])] };
  document.package.document.content = [identity, shaded, paragraph([revision]), paragraph([{ type: 'run', content: [{ type: 'break', breakType: 'page' }] }]), table];
  document.package.footnotes = [note];
  return createDocx(document);
}

export function BrowserHost() {
  const editor = useRef<DocxEditorRef>(null);
  const context = useRef<RenderedDomContext>();
  const mutations = useRef(0);
  const [buffer, setBuffer] = useState<ArrayBuffer>();
  const [ready, setReady] = useState(false);
  const [result, setResult] = useState('Chargement du DOCX fictif…');

  useEffect(() => { void fixture().then(setBuffer); }, []);

  useEffect(() => {
    if (!ready || !buffer) return;
    window.runEigenpalTargetCheck = async () => {
      const handle = editor.current;
      const view = handle?.getEditorRef()?.getView();
      if (!handle || !view || !context.current) throw new Error('Éditeur Eigenpal non prêt.');
      const pageCount = handle.getTotalPages();
      const sourceBytes = new Uint8Array(buffer.slice(0));
      const findClick = (text: string, offset: number, zoom: number) => {
        const domContext = context.current;
        if (!domContext) throw new Error('Contexte DOM Eigenpal absent.');
        const walker = document.createTreeWalker(domContext.pagesContainer, NodeFilter.SHOW_TEXT);
        let textNode: Text | null = null;
        while (walker.nextNode()) {
          if (walker.currentNode.textContent?.includes(text)) {
            textNode = walker.currentNode as Text;
            break;
          }
        }
        if (!textNode) throw new Error(`Texte de test introuvable : ${text}`);
        const range = document.createRange();
        const index = textNode.textContent?.indexOf(text) ?? -1;
        range.setStart(textNode, index + offset);
        range.setEnd(textNode, index + offset + 1);
        const rect = range.getBoundingClientRect();
        const event = new MouseEvent('click', { button: 0, clientX: rect.left + rect.width / 2, clientY: rect.top + rect.height / 2 });
        Object.defineProperty(event, 'target', { value: document.elementFromPoint(event.clientX, event.clientY) });
        return documentTargetFromEvent(event, view, view, { ...domContext, zoom }, ['ZETABIO']);
      };
      handle.setZoom(1);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const firstZoom = findClick('BIO', 1, 1);
      const shadedText = findClick('ombrage fictif', 2, 1);
      let notePosition: number | undefined;
      view.state.doc.descendants((node, position) => {
        if (node.isText && node.marks.some((mark) => mark.type.name === 'footnoteRef')) notePosition = position;
      });
      if (notePosition === undefined) throw new Error('Repère de note native absent du modèle courant.');
      const noteResolved = view.state.doc.resolve(notePosition);
      const noteInTable = Array.from({ length: noteResolved.depth + 1 }, (_, depth) => noteResolved.node(depth).type.name).includes('tableCell');
      view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, notePosition)));
      const currentContext = context.current;
      if (!currentContext) throw new Error('Contexte DOM Eigenpal absent.');
      const note = documentTargetFromEvent(new KeyboardEvent('keydown', { key: 'Enter' }), view, view, currentContext);
      const textPosition = (() => {
        let position: number | undefined;
        view.state.doc.descendants((node, offset) => {
          if (node.isText && node.text === 'ombrage fictif') position = offset + node.nodeSize;
        });
        return position;
      })();
      if (textPosition === undefined) throw new Error('Texte témoin introuvable.');
      view.dispatch(view.state.tr.insertText('!', textPosition));
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      handle.setZoom(1.5);
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const before = JSON.stringify(view.state.doc.toJSON());
      const beforeMutations = mutations.current;
      const secondZoom = findClick('BIO', 1, 1.5);
      const after = JSON.stringify(view.state.doc.toJSON());
      const currentBytes = new Uint8Array(buffer);
      const bytesEqual = sourceBytes.length === buffer.byteLength
        && sourceBytes.every((byte, index) => byte === currentBytes[index]);
      const output = {
        pageCount,
        hasTableCell: view.dom.textContent?.includes('cellule fictive') ?? false,
        firstZoom,
        secondZoom,
        shadedInactive: shadedText === undefined,
        noteInTable,
        note,
        sourceBytesEqual: bytesEqual,
        documentModelEqual: before === after,
        mutationsDuringRead: mutations.current - beforeMutations,
      };
      setResult(JSON.stringify(output));
      return output;
    };
  }, [ready, buffer]);

  return <main style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
    <output id="result" aria-live="polite">{result}</output>
    {buffer && <div style={{ minHeight: 0, flex: 1 }}><DocxEditor
      ref={editor}
      documentBuffer={buffer}
      showToolbar={false}
      onChange={() => { mutations.current += 1; }}
      onRenderedDomContextReady={(value) => { context.current = value; setReady(true); }}
    /></div>}
  </main>;
}

createRoot(document.getElementById('root')!).render(<BrowserHost />);
