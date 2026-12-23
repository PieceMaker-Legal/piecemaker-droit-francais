import { existsSync, lstatSync, mkdirSync, readFileSync, renameSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export const GENERAL = 'general';
export const MEMORY_LIMITS = { characters: 60_000, subjects: 200, listed: 50 };
const SUBJECT = /^[a-z0-9][a-z0-9-]{0,63}$/;

export type MemoryText = { subject: string; text: string; revision: number; updatedAt: string | null };
type Entry = { revision: number; updatedAt: string | null };
type Index = { subjects: Record<string, Entry> };

function refuse(code: number, message: string): never {
  throw Object.assign(new Error(message), { code });
}

function isLink(target: string) {
  try {
    return lstatSync(target).isSymbolicLink();
  } catch {
    return false;
  }
}

export function subjectName(value: unknown): string {
  if (value === undefined || value === null) return GENERAL;
  if (typeof value !== 'string' || !SUBJECT.test(value)) {
    const name = typeof value === 'string' ? ` "${value.slice(0, 64)}"` : '';
    refuse(400, `Invalid subject${name}. Use lowercase letters without accents, digits and hyphens, at most 64 characters. Start with a letter or a digit.`);
  }
  return value;
}

export function openMemory(folder: string) {
  const legacy = path.join(folder, '.piecemaker', 'orchestrateur');
  const dir = path.join(legacy, 'memoire');
  const file = (name: string) => path.join(dir, name);
  const old = (name: string) => path.join(legacy, name);
  function guard(...targets: string[]) {
    for (const target of [path.join(folder, '.piecemaker'), legacy, dir, ...targets]) {
      if (isLink(target)) refuse(403, 'A symbolic link blocks access to memory. You cannot fix this. Tell the coordinator.');
    }
  }
  function readText(target: string): string | null {
    guard(target);
    return existsSync(target) ? readFileSync(target, 'utf8') : null;
  }
  function writeText(target: string, data: string) {
    guard(target, target + '.tmp');
    mkdirSync(dir, { recursive: true });
    writeFileSync(target + '.tmp', data, { mode: 0o600 });
    renameSync(target + '.tmp', target);
  }
  const readIndex = (): Index => JSON.parse(readText(file('index.json')) ?? '{"subjects":{}}');
  const writeIndex = (index: Index) => writeText(file('index.json'), JSON.stringify(index, null, 2));
  function migrate() {
    if (existsSync(file('index.json'))) return;
    const pending = readText(old('memoire.pending'));
    const meta = JSON.parse(pending ?? readText(old('memoire.json')) ?? '{"revision":0,"updatedAt":null}');
    const text = pending ? meta.text : readText(old('memoire.md'));
    if (text === null) return;
    writeText(file(GENERAL + '.md'), text);
    writeIndex({ subjects: { [GENERAL]: { revision: meta.revision, updatedAt: meta.updatedAt } } });
  }
  function commit(next: MemoryText) {
    writeText(file(next.subject + '.md'), next.text);
    const index = readIndex();
    index.subjects[next.subject] = { revision: next.revision, updatedAt: next.updatedAt };
    writeIndex(index);
    unlinkSync(file('pending.json'));
  }
  function replayPending() {
    const pending = readText(file('pending.json'));
    if (pending !== null) commit(JSON.parse(pending));
  }
  migrate();
  replayPending();
  return {
    read(subject?: unknown): MemoryText {
      const name = subjectName(subject);
      const entry = readIndex().subjects[name];
      return { subject: name, text: readText(file(name + '.md')) ?? '', revision: entry?.revision ?? 0, updatedAt: entry?.updatedAt ?? null };
    },
    subjects() {
      const names = Object.keys(readIndex().subjects).filter(name => name !== GENERAL).sort();
      return { total: names.length, names: names.slice(0, MEMORY_LIMITS.listed) };
    },
    write(subject: unknown, text: string, revision: number, updatedAt: string): MemoryText {
      const name = subjectName(subject);
      if (text.length > MEMORY_LIMITS.characters) refuse(400, `The text has ${text.length} characters. The limit is ${MEMORY_LIMITS.characters} characters. Shorten it or use another subject.`);
      const index = readIndex();
      const current = index.subjects[name]?.revision ?? 0;
      if (current !== revision) {
        const action = current === 0
          ? 'The subject does not exist. Use revision 0 to create it.'
          : 'Read the subject again with read_memory. Merge the changes. Write with the new revision.';
        refuse(400, `Subject "${name}": current revision ${current}, received revision ${revision}. ${action}`);
      }
      if (!index.subjects[name] && Object.keys(index.subjects).length >= MEMORY_LIMITS.subjects) refuse(400, `The limit is ${MEMORY_LIMITS.subjects} subjects. Use an existing subject.`);
      const next = { subject: name, text, revision: revision + 1, updatedAt };
      guard(file(name + '.md'));
      writeText(file('pending.json'), JSON.stringify(next));
      commit(next);
      return next;
    },
  };
}
