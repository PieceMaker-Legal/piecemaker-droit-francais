import { clickToPositionDom } from '@eigenpal/docx-editor-core/layout-bridge/clickToPositionDom';
import type { RenderedDomContext } from '@eigenpal/docx-editor-core/plugin-api';
import type { Node as DocNode } from 'prosemirror-model';
import type { DocxNoteCitationOverview } from '@piecemaker/docx-note-citations';
import { citationRangeInDoc } from '@/piecemaker/citations/docxPassage';
import { locateQuote } from '@/piecemaker/citations/locateQuote';
import type { EditorView } from 'prosemirror-view';

type IdentityTarget = { kind: 'identity'; text: string; offset: number; part: 'body' };
type NoteTarget = { kind: 'note'; part: 'body'; type: 'footnote' | 'endnote'; id: number };
export type DocumentTarget = IdentityTarget | NoteTarget;

export type SourceEntry = DocxNoteCitationOverview['citations'][number];
type Passage = { from: number; to: number };
export type SourceRange = { entry: SourceEntry; quote?: Passage; title?: Passage; excerpt?: Passage; reference: Passage };

export function sourceRanges(doc: DocNode, entries: SourceEntry[]) {
  const ranges: SourceRange[] = [];
  let previous = 0;
  doc.descendants((node, position) => {
    if (!node.isText) return;
    const mark = node.marks.find((item) => item.type.name === 'footnoteRef');
    if (!mark) return;
    const start = Math.max(previous, doc.resolve(position).start());
    const text = doc.textBetween(start, position, '', '\uFFFC');
    previous = position + node.nodeSize;
    const find = (value?: string) => {
      if (!value) return;
      const offset = text.lastIndexOf(value);
      if (offset >= 0) return { from: start + offset, to: start + offset + value.length };
      const hit = locateQuote(text, value);
      if (hit) return { from: start + hit.start, to: start + hit.end };
    };
    for (const entry of entries) {
      if (entry.id !== Number(mark.attrs.id) || entry.type !== (mark.attrs.noteType ?? 'footnote')) continue;
      const quote = find(entry.quote) ?? (entry.quote ? citationRangeInDoc(doc, entry.quote, true) ?? undefined : undefined);
      ranges.push({ entry, quote, title: find(entry.title), excerpt: find(entry.excerpt), reference: { from: position, to: previous } });
    }
  });
  return ranges;
}

function nativeTarget(target: EventTarget | null) {
  return target instanceof Element && Boolean(target.closest('a, button, input, select, textarea, [data-revision-id], [data-comment-id], .docx-tracked-change-card, .docx-insertion, .docx-deletion'));
}

function markAt(view: EditorView, position: number, name: string) {
  const resolved = view.state.doc.resolve(Math.max(0, Math.min(position, view.state.doc.content.size)));
  return [...resolved.marks(), ...(resolved.nodeAfter?.marks ?? []), ...(resolved.nodeBefore?.marks ?? [])]
    .find((mark) => mark.type.name === name);
}

function noteAt(view: EditorView, position: number): NoteTarget | undefined {
  const mark = markAt(view, position, 'footnoteRef');
  const id = Number(mark?.attrs.id);
  if (!Number.isInteger(id) || id < 0) return undefined;
  return { kind: 'note', part: 'body', type: mark?.attrs.noteType === 'endnote' ? 'endnote' : 'footnote', id };
}

const IGNORED_MARKS = ['comment', 'hyperlink', 'insertion', 'deletion', 'footnoteRef', 'endnoteRef'];

export function termPattern(term: string) {
  const body = term.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
  return new RegExp(`(?<![\\p{L}\\p{N}\\p{M}])${body}(?![\\p{L}\\p{N}\\p{M}])`, 'giu');
}

function identityAt(view: EditorView, position: number, terms: readonly string[]): IdentityTarget | undefined {
  if (!terms.length) return undefined;
  const doc = view.state.doc;
  let resolved = doc.resolve(Math.max(0, Math.min(position, doc.content.size)));
  if (!resolved.parent.isTextblock && position > 0) resolved = doc.resolve(position - 1);
  if (!resolved.parent.isTextblock) return undefined;
  const text = resolved.parent.textBetween(0, resolved.parent.content.size, '\n', '\uFFFC');
  const localPosition = Math.max(0, Math.min(text.length - 1, position - resolved.start()));
  if (IGNORED_MARKS.some((name) => markAt(view, resolved.start() + localPosition, name))) return undefined;
  const identityText = text.split('').map((character, index) => IGNORED_MARKS.some((name) => markAt(view, resolved.start() + index, name)) ? ' ' : character).join('');
  let best: { index: number; text: string } | undefined;
  for (const term of terms) {
    for (const match of identityText.matchAll(termPattern(term))) {
      if (localPosition < match.index || localPosition > match.index + match[0].length) continue;
      if (!best || match[0].length > best.text.length) best = { index: match.index, text: match[0] };
    }
  }
  if (!best) return undefined;
  return { kind: 'identity', text: best.text.replace(/\s+/g, ' '), offset: Math.min(localPosition - best.index, best.text.length - 1), part: 'body' };
}

export function documentTargetFromEvent(event: MouseEvent | KeyboardEvent, view: EditorView, bodyView: EditorView, context: RenderedDomContext, identityTerms: readonly string[] = [], sources: SourceRange[] = []): DocumentTarget | undefined {
  if (view !== bodyView) return undefined;
  const keyboard = event instanceof KeyboardEvent;
  if (keyboard && event.key !== 'Enter' && event.key !== ' ') return undefined;
  if (!keyboard && event instanceof MouseEvent && event.button !== 0) return undefined;
  if (!keyboard && nativeTarget(event.target)) return undefined;
  if (!keyboard && !view.state.selection.empty) return undefined;
  const content = event.target instanceof Element && event.target.closest('.layout-footnote-content');
  if (content && !keyboard) {
    if (window.getSelection()?.isCollapsed === false) return;
    const number = Number(content.textContent?.match(/^\s*(\d+)/)?.[1]);
    const note = sources.find(({ entry }) => entry.type === 'footnote' && entry.number === number);
    if (note) return { kind: 'note', part: 'body', type: 'footnote', id: note.entry.id };
  }
  const position = keyboard
    ? view.state.selection.from
    : event instanceof MouseEvent
      ? clickToPositionDom(context.pagesContainer, event.clientX, event.clientY, context.zoom)
      : null;
  if (position == null) return undefined;
  const note = noteAt(view, position);
  if (note) return note;
  if (keyboard || nativeTarget(event.target)) return undefined;
  const source = sources.find(({ quote, title }) => [quote, title].some((range) => range && position >= range.from && position < range.to));
  if (source) return { kind: 'note', part: 'body', type: source.entry.type, id: source.entry.id };
  return identityAt(view, position, identityTerms);
}
