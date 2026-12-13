import type { Comment } from '@eigenpal/docx-editor-core/types/content';
import type { DocxCommentChoice, DocxCommentChoiceCommand } from '@piecemaker/docx-review';
import type { Node as ProseNode } from 'prosemirror-model';
import type { EditorState } from 'prosemirror-state';

export function getCommentText(content: Comment['content']) {
  return content.map(paragraph => paragraph.content.flatMap(run => run.type === 'run'
    ? run.content.map(part => part.type === 'text' ? part.text : part.type === 'break' ? '\n' : '')
    : []).join('')).join('\n');
}

function proposedText(text: string) {
  const block = /(?:^|\n)\s*(?:\*\*)?Propositions?\s*[:：]?(?:\*\*)?\s*\n([\s\S]+)$/iu.exec(text);
  if (!block) return;
  const lines = block[1].trim().split(/\n+/).map(line => /^\s*(?:[-*•]|\d+[.)])\s+(.+)$/.exec(line)?.[1].trim());
  if (lines.length > 100 || !lines.every((line): line is string => !!line && line.length <= 10000)) return;
  return { intro: text.slice(0, block.index).trim(), lines };
}

export function commentDisplayText(text: string) {
  return proposedText(text)?.intro || text;
}

function anchors(doc: ProseNode) {
  const ranges = new Map<number, { from: number; to: number; text: string; safe: boolean }>();
  doc.descendants((node, pos) => {
    if (!node.isInline) return;
    for (const mark of node.marks) {
      if (mark.type.name !== 'comment') continue;
      const id = mark.attrs.commentId;
      const previous = ranges.get(id);
      const safe = node.isText && !node.marks.some(other => ['footnoteRef', 'endnoteRef', 'insertion', 'deletion'].includes(other.type.name));
      ranges.set(id, {
        from: previous?.from ?? pos,
        to: pos + node.nodeSize,
        text: (previous?.text ?? '') + (node.text ?? ''),
        safe: safe && (!previous || (previous.safe && previous.to === pos && doc.nodeAt(previous.from)?.sameMarkup(node) === true)),
      });
    }
  });
  return ranges;
}

export function commentChoices(comments: Comment[], saved: Record<number, DocxCommentChoice>, doc?: ProseNode) {
  const choices = { ...saved };
  let ranges: ReturnType<typeof anchors> | undefined;
  for (const comment of comments) {
    const proposed = proposedText(getCommentText(comment.content));
    if (!proposed || !doc) continue;
    const commentId = comment.parentId ?? comment.id;
    ranges ??= anchors(doc);
    const original = choices[commentId]?.original ?? ranges.get(commentId)?.text;
    if (!original) continue;
    const choice = choices[commentId] ?? { commentId, original, options: [], selected: null, history: [] };
    const options = [...choice.options];
    for (const text of proposed.lines) {
      if (text !== original && !options.some(option => option.text === text)) options.push({ id: String(options.length), text });
    }
    if (options.length) choices[commentId] = { ...choice, options };
  }
  return choices;
}

export function chooseCommentText(state: EditorState, choice: DocxCommentChoice, optionId: string | null, saved?: DocxCommentChoice) {
  const { commentId, original, selected, options } = choice;
  const range = anchors(state.doc).get(commentId);
  const textFor = (id: string | null) => id === null ? original : options.find(option => option.id === id)?.text;
  const text = textFor(optionId);
  if (!range?.safe || !text) throw new Error('Sélectionnez un passage continu de même mise en forme, sans note ni révision en cours.');
  if (range.text !== textFor(selected)) throw new Error('Le passage a été modifié. Vérifiez le texte avant de choisir une autre proposition.');
  const commands: DocxCommentChoiceCommand[] = [];
  const added = options.slice(saved?.options.length ?? 0);
  if (added.length) commands.push({ type: 'add-options', commentId, original, options: added });
  commands.push({ type: 'select', commentId, optionId });
  const marks = state.doc.nodeAt(range.from)?.marks;
  const transaction = state.tr.replaceWith(range.from, range.to, state.schema.text(text, marks)).setMeta('addToHistory', false);
  return { commands, transaction };
}
