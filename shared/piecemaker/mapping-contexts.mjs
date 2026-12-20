export function mappingContexts(text, codes) {
  const words = [...text.matchAll(/\S+/gu)];
  const positions = new Map();
  const pattern = new RegExp([...codes.keys()].sort((a, b) => b.length - a.length).join('|') + '(?![0-9])', 'gu');
  for (const [i, word] of words.entries()) {
    for (const code of new Set(word[0].match(pattern))) {
      if (!positions.has(code)) positions.set(code, []);
      positions.get(code).push(i);
    }
  }
  function excerpts(targets, radius) {
    const spans = [];
    for (const i of targets.flatMap(code => positions.get(code)).sort((a, b) => a - b)) {
      const first = Math.max(0, i - radius);
      const last = Math.min(words.length - 1, i + radius);
      if (!spans.length || first > spans.at(-1).last + 1) spans.push({ first, last });
      else spans.at(-1).last = last;
    }
    return spans.map(({ first, last }) => text.slice(words[first].index, words[last].index + words[last][0].length));
  }
  return { positions, excerpts };
}
