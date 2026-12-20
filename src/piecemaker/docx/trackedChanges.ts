import type { EditorState } from 'prosemirror-state';
import type { TrackedChangeEntry } from '@eigenpal/docx-editor-core/utils/comments';
import { extractTrackedChanges } from '@eigenpal/docx-editor-core/prosemirror/utils/extractTrackedChanges';

export const BODY_PART = 'corps';

export type TrackedChangeCard = TrackedChangeEntry & { part: string };

type RevisionAttrs = { revisionId: number; author?: string | null; date?: string | null };
type ParagraphMark = { owner: TrackedChangeEntry['type']; entry: TrackedChangeEntry };

const INLINE_TYPES: TrackedChangeEntry['type'][] = ['insertion', 'deletion', 'replacement', 'paragraphMarkInsertion', 'paragraphMarkDeletion'];
const PARAGRAPH_MARKS = [
  { attr: 'pPrIns', type: 'paragraphMarkInsertion', owner: 'insertion' },
  { attr: 'pPrDel', type: 'paragraphMarkDeletion', owner: 'deletion' },
] as const;

function revisionEntry(attrs: RevisionAttrs, type: TrackedChangeEntry['type'], text: string, from: number, to: number): TrackedChangeEntry {
  return { type, text, author: attrs.author || '', date: attrs.date ?? undefined, revisionId: attrs.revisionId, from, to };
}

export function trackedChangeCards(state: EditorState, part: string): TrackedChangeCard[] {
  const { doc, schema } = state;
  const cards = new Map<number, TrackedChangeCard>();
  const paragraphMarks: ParagraphMark[] = [];
  const inline: TrackedChangeEntry[] = [];
  doc.descendants((node, from) => {
    const to = from + node.nodeSize;
    if (node.type.name === 'paragraph') {
      for (const { attr, type, owner } of PARAGRAPH_MARKS) {
        const attrs = node.attrs[attr] as RevisionAttrs | null;
        if (attrs) paragraphMarks.push({ owner, entry: revisionEntry(attrs, type, node.textContent, from, to) });
      }
      return undefined;
    }
    if (!node.isInline) return undefined;
    const text = node.isText ? node.text ?? '' : node.attrs.alt || node.type.name;
    for (const mark of node.marks) {
      if (mark.type === schema.marks.insertion) inline.push(revisionEntry(mark.attrs as RevisionAttrs, 'insertion', text, from, to));
      if (mark.type === schema.marks.deletion) inline.push(revisionEntry(mark.attrs as RevisionAttrs, 'deletion', text, from, to));
    }
    return undefined;
  });
  for (const entry of inline) {
    const card = cards.get(entry.revisionId);
    if (!card) {
      cards.set(entry.revisionId, { ...entry, part });
      continue;
    }
    card.text = `${card.text}${card.to === entry.from ? '' : ' '}${entry.text}`;
    card.from = Math.min(card.from, entry.from);
    card.to = Math.max(card.to, entry.to);
  }
  for (const { owner, entry } of paragraphMarks) {
    const host = [...cards.values()].find((card) => card.type === owner && card.from >= entry.from && card.from < entry.to);
    if (host) {
      if (host.revisionId !== entry.revisionId) host.coalescedRevisionIds = [...new Set([...(host.coalescedRevisionIds ?? []), entry.revisionId])];
    } else if (!cards.has(entry.revisionId)) {
      cards.set(entry.revisionId, { ...entry, part });
    }
  }
  const structural = extractTrackedChanges(state).entries
    .filter((entry) => !INLINE_TYPES.includes(entry.type))
    .map((entry) => ({ ...entry, part }));
  return [...cards.values(), ...structural].sort((a, b) => a.from - b.from);
}
