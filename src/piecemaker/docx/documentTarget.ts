import { clickToPositionDom } from '@eigenpal/docx-editor-core/layout-bridge/clickToPositionDom';
import type { RenderedDomContext } from '@eigenpal/docx-editor-core/plugin-api';
import type { EditorView } from 'prosemirror-view';

type IdentityTarget = { kind: 'identity'; text: string; offset: number; part: 'body' };
type NoteTarget = { kind: 'note'; part: 'body'; type: 'footnote' | 'endnote'; id: number };
export type DocumentTarget = IdentityTarget | NoteTarget;
type OriginalRunBoundary = { text: string; formatting?: { highlight?: unknown; shading?: unknown } };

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

function identityAt(view: EditorView, position: number): IdentityTarget | undefined {
  const doc = view.state.doc;
  let resolved = doc.resolve(Math.max(0, Math.min(position, doc.content.size)));
  if (!resolved.parent.isTextblock && position > 0) resolved = doc.resolve(position - 1);
  if (!resolved.parent.isTextblock) return undefined;
  const text = resolved.parent.textBetween(0, resolved.parent.content.size, '\n', '\uFFFC');
  const localPosition = Math.max(0, Math.min(text.length - 1, position - resolved.start()));
  const identityText = text.split('').map((character, index) => ['comment', 'hyperlink', 'insertion', 'deletion', 'footnoteRef', 'endnoteRef'].some((name) => markAt(view, resolved.start() + index, name)) ? ' ' : character).join('');
  const segments = [...identityText.matchAll(/[\p{L}\p{N}\p{M}]+(?:['’\-][\p{L}\p{N}\p{M}]+)*/gu)];
  const segment = segments
    .find((entry) => entry.index !== undefined && localPosition >= entry.index && localPosition < entry.index + entry[0].length)
    ?? segments.find((entry) => entry.index !== undefined && localPosition === entry.index + entry[0].length);
  const characterPosition = resolved.start() + localPosition;
  if (!segment || ['comment', 'hyperlink', 'insertion', 'deletion', 'footnoteRef', 'endnoteRef'].some((name) => markAt(view, characterPosition, name))) return undefined;
  const highlight = markAt(view, characterPosition, 'highlight');
  if (!highlight || highlight.attrs.color === 'none') return undefined;
  const boundaries = resolved.parent.attrs._originalRunBoundaries as OriginalRunBoundary[] | null;
  if (Array.isArray(boundaries)) {
    let start = 0;
    for (const boundary of boundaries) {
      const end = start + boundary.text.length;
      if (localPosition >= start && localPosition < end && boundary.formatting?.shading && !boundary.formatting.highlight) return undefined;
      start = end;
    }
  }
  return { kind: 'identity', text: segment[0], offset: Math.max(0, Math.min(localPosition - (segment.index ?? 0), segment[0].length - 1)), part: 'body' };
}

export function documentTargetFromEvent(event: MouseEvent | KeyboardEvent, view: EditorView, bodyView: EditorView, context: RenderedDomContext): DocumentTarget | undefined {
  if (view !== bodyView) return undefined;
  const keyboard = event instanceof KeyboardEvent;
  if (keyboard && event.key !== 'Enter' && event.key !== ' ') return undefined;
  if (!keyboard && event instanceof MouseEvent && event.button !== 0) return undefined;
  if (!keyboard && nativeTarget(event.target)) return undefined;
  if (!keyboard && !view.state.selection.empty) return undefined;
  const position = keyboard
    ? view.state.selection.from
    : event instanceof MouseEvent
      ? clickToPositionDom(context.pagesContainer, event.clientX, event.clientY, context.zoom)
      : null;
  if (position == null) return undefined;
  const note = noteAt(view, position);
  if (note) return note;
  if (keyboard || nativeTarget(event.target)) return undefined;
  return identityAt(view, position);
}
