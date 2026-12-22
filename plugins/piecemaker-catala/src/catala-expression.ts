import type { Step } from './graph.js';

export type Expression =
  | { kind: 'leaf'; text: string; refs: Step[]; ref?: Step }
  | { kind: 'all' | 'any'; members: Expression[] }
  | { kind: 'not'; member: Expression }
  | { kind: 'if'; condition: Expression; then: Expression; otherwise: Expression }
  | { kind: 'match'; subject: Expression; cases: Array<{ name: string; value: Expression }> };
export type Truth = 'ok' | 'ko' | 'warn' | '';

const STOP = new Set(['et', 'ou', 'alors', 'sinon', 'sous', '--', ')', ':']);
const TOKENS = /\d+(?:,\d+)?%?|\|[^|]*\||--|[(),:]|[^\s(),:]+/g;

export function parseExpression(text: string, find: (name: string) => Step | undefined): Expression | null {
  const tokens = text.match(TOKENS) ?? [];
  let at = 0;
  const expect = (token: string) => { if (tokens[at++] !== token) throw new Error(token); };
  const group = (kind: 'all' | 'any', members: Expression[]): Expression => members.length === 1 ? members[0] : { kind, members: members.flatMap((member) => member.kind === kind ? member.members : [member]) };
  const closing = (from: number) => {
    let depth = 0;
    for (let index = from; index < tokens.length; index++) {
      if (tokens[index] === '(') depth++;
      if (tokens[index] === ')' && --depth === 0) return index;
    }
    throw new Error('parenthèse');
  };
  const leaf = (listed: boolean): Expression => {
    const words: string[] = [];
    while (at < tokens.length && !STOP.has(tokens[at]) && !(listed && tokens[at] === ',')) {
      if (tokens[at] !== '(') { words.push(tokens[at++]); continue; }
      const end = closing(at);
      words.push(...tokens.slice(at, end + 1));
      at = end + 1;
    }
    if (!words.length) throw new Error('terme');
    const ref = words.length === 1 ? find(words[0]) : undefined;
    const refs = [...new Set(words.map(find).filter((step): step is Step => Boolean(step)))];
    return { kind: 'leaf', text: words.join(' ').replace(/\( /g, '(').replace(/ ([),])/g, '$1'), refs, ref };
  };
  const unary = (listed = false): Expression => {
    if (tokens[at] === 'non') { at++; return { kind: 'not', member: unary(listed) }; }
    if (tokens[at] === 'cumul' && tokens[at + 1] === 'de') {
      at += 2;
      const members = [unary(true)];
      while (tokens[at] === ',') { at++; members.push(unary(true)); }
      return group('all', members);
    }
    if (tokens[at] === 'qualifier' && tokens[at + 1] === 'de') { at += 2; return unary(listed); }
    if (tokens[at] === '(') {
      const next = tokens[closing(at) + 1];
      if (next === undefined || STOP.has(next) || next === ',') { at++; const inner = expression(); expect(')'); return inner; }
    }
    return leaf(listed);
  };
  const joined = (kind: 'all' | 'any', word: string, next: () => Expression) => () => {
    const members = [next()];
    while (tokens[at] === word) { at++; members.push(next()); }
    return group(kind, members);
  };
  const any = joined('any', 'ou', joined('all', 'et', () => unary()));
  const expression = (): Expression => {
    if (tokens[at] === 'si') {
      at++;
      const condition = expression();
      expect('alors');
      const then = expression();
      expect('sinon');
      return { kind: 'if', condition, then, otherwise: expression() };
    }
    if (tokens[at] === 'selon') {
      at++;
      const subject = any();
      expect('sous');
      expect('forme');
      const cases: Array<{ name: string; value: Expression }> = [];
      while (tokens[at] === '--') {
        const start = ++at;
        while (at < tokens.length && tokens[at] !== ':') at++;
        const name = tokens.slice(start, at).join(' ');
        expect(':');
        cases.push({ name, value: expression() });
      }
      return { kind: 'match', subject, cases };
    }
    return any();
  };
  try {
    const root = expression();
    return at === tokens.length ? root : null;
  } catch { return null; }
}

export function definitionOf(step: Step, find: (name: string) => Step | undefined): Expression | null {
  const principles = step.origins.filter((origin) => origin.role === 'definition' && !origin.overrides);
  const chosen = principles.filter((origin) => origin.selected);
  const parsed = (chosen.length ? chosen : principles).map((origin) => {
    const body = origin.body.split('\n').filter((line) => !/^\s*#/.test(line)).join(' ');
    const written = body.match(/(?:^|\s)égal à\s+([\s\S]+)$/)?.[1] ?? body.match(/sous condition\s+([\s\S]+?)\s+conséquence\s+rempli\s*$/)?.[1];
    return written ? parseExpression(written, find) : null;
  }).filter((entry): entry is Expression => Boolean(entry));
  return parsed.length > 1 ? { kind: 'any', members: parsed } : parsed[0] ?? null;
}

export const referencesOf = (expression: Expression): Step[] => [...new Set(expression.kind === 'leaf' ? expression.refs
  : expression.kind === 'not' ? referencesOf(expression.member)
  : expression.kind === 'if' ? [expression.condition, expression.then, expression.otherwise].flatMap(referencesOf)
  : expression.kind === 'match' ? [expression.subject, ...expression.cases.map((entry) => entry.value)].flatMap(referencesOf)
  : expression.members.flatMap(referencesOf))];
