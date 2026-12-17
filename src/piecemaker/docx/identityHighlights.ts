import { termPattern } from '@/piecemaker/docx/documentTarget';

const HIGHLIGHT_NAME = 'piecemaker-docx-identity';
const EXCLUDED = 'a, [data-revision-id], [data-comment-id], .docx-insertion, .docx-deletion, .layout-revision-ins, .layout-revision-del';

function paragraphRanges(paragraph: Element, patterns: RegExp[]) {
  const nodes: { node: Text; start: number }[] = [];
  let text = '';
  const walker = document.createTreeWalker(paragraph, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
    nodes.push({ node, start: text.length });
    text += node.parentElement?.closest(EXCLUDED) ? ' '.repeat(node.data.length) : node.data;
  }
  const at = (offset: number): [Text, number] => {
    let entry = nodes[0];
    for (const item of nodes) if (item.start <= offset) entry = item;
    return [entry.node, offset - entry.start];
  };
  return patterns.flatMap((pattern) => [...text.matchAll(pattern)].map((match) => {
    const range = document.createRange();
    range.setStart(...at(match.index));
    const [endNode, endOffset] = at(match.index + match[0].length - 1);
    range.setEnd(endNode, endOffset + 1);
    return range;
  }));
}

export function highlightIdentities(root: HTMLElement, terms: readonly string[]) {
  if (!terms.length || typeof CSS === 'undefined' || !CSS.highlights || typeof Highlight !== 'function') return () => undefined;
  const registry = CSS.highlights;
  const patterns = terms.map(termPattern);
  let frame = 0;
  let own: Range[] = [];
  const apply = () => {
    frame = 0;
    const highlight = registry.get(HIGHLIGHT_NAME) ?? new Highlight();
    own.forEach((range) => highlight.delete(range));
    own = [...root.querySelectorAll('.layout-paragraph')].flatMap((paragraph) => paragraphRanges(paragraph, patterns));
    own.forEach((range) => highlight.add(range));
    registry.set(HIGHLIGHT_NAME, highlight);
  };
  const observer = new MutationObserver((changes) => {
    if (frame) return;
    const changed = changes.some(({ target, addedNodes, removedNodes }) =>
      (target instanceof Element ? target : target.parentElement)?.closest('.layout-paragraph')
      || [...addedNodes, ...removedNodes].some((node) => node instanceof Element && (node.matches('.layout-paragraph') || node.querySelector('.layout-paragraph'))));
    if (changed) frame = requestAnimationFrame(apply);
  });
  observer.observe(root, { childList: true, subtree: true, characterData: true });
  apply();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    const highlight = registry.get(HIGHLIGHT_NAME);
    own.forEach((range) => highlight?.delete(range));
    own = [];
    if (highlight?.size === 0) registry.delete(HIGHLIGHT_NAME);
  };
}
