import { termPattern, type SourceEntry, type SourceRange } from '@/piecemaker/docx/documentTarget';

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

export function footnotePassages(root: HTMLElement, entry: SourceEntry) {
  if (entry.type !== 'footnote') return {};
  const note = [...root.querySelectorAll('.layout-footnote-content')].find((item) => Number(item.textContent?.match(/^\s*(\d+)/)?.[1]) === entry.number);
  if (!note) return {};
  const find = (value?: string) => value ? paragraphRanges(note, [termPattern(value)])[0] : undefined;
  return { quote: find(entry.quote), title: find(entry.title) };
}

export function renderedSourceRanges(root: HTMLElement, sources: SourceRange[]) {
  const ranges: Range[] = [];
  const spans = root.querySelectorAll<HTMLElement>('.layout-paragraph span[data-pm-start][data-pm-end]');
  for (const { entry, quote, title } of sources) {
    const note = footnotePassages(root, entry);
    if (note.title) ranges.push(note.title);
    if (note.quote) ranges.push(note.quote);
    for (const passage of [quote, title]) {
      if (!passage) continue;
      for (const span of spans) {
        const start = Number(span.dataset.pmStart);
        if (start >= passage.to || Number(span.dataset.pmEnd) <= passage.from || span.closest('.layout-footnote-area')) continue;
        const node = span.firstChild;
        if (!(node instanceof Text)) continue;
        const from = Math.max(0, passage.from - start);
        const to = Math.min(node.length, passage.to - start);
        if (from >= to) continue;
        const range = document.createRange();
        range.setStart(node, from);
        range.setEnd(node, to);
        ranges.push(range);
      }
    }
  }
  return ranges;
}

export function highlightIdentities(root: HTMLElement, terms: readonly string[]) {
  if (!terms.length) return () => undefined;
  const patterns = terms.map(termPattern);
  return highlightRanges(root, HIGHLIGHT_NAME, () => [...root.querySelectorAll('.layout-paragraph')].flatMap((paragraph) => paragraphRanges(paragraph, patterns)));
}

export function highlightRanges(root: HTMLElement, name: string, collect: () => Range[]) {
  if (typeof CSS === 'undefined' || !CSS.highlights || typeof Highlight !== 'function') return () => undefined;
  const registry = CSS.highlights;
  let frame = 0;
  let own: Range[] = [];
  const apply = () => {
    frame = 0;
    const highlight = registry.get(name) ?? new Highlight();
    own.forEach((range) => highlight.delete(range));
    own = collect();
    own.forEach((range) => highlight.add(range));
    registry.set(name, highlight);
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
    const highlight = registry.get(name);
    own.forEach((range) => highlight?.delete(range));
    own = [];
    if (highlight?.size === 0) registry.delete(name);
  };
}
