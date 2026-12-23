import fs from 'node:fs';
import path from 'node:path';

import { stringify } from 'yaml';

import { DOCUMENT, bundleRoot, linksOf, pieceOf, readBundle, text } from './bundle.js';
import type { Concept } from './bundle.js';

export const FAITS = 'Faits';
export const DOSSIER = 'Dossier';
export const LINKS = ['version de', 'modifie', 'remplace', 'renvoie à', 'contredit'];
const KINDS = ['statut', 'partie', 'clause', 'événement', ...LINKS];
const STATUSES = ['signé', 'projet'];
const DOSSIER_FILE = 'dossier.md';
const MAX_FACT = 160;
const MAX_QUOTE = 240;
const MAX_PIECES = 200;
const MAX_EVENTS = 100;
const LINE = /^- ([^|]+?) \| (.+?) \| « (.+) »$/;
const EVENT = /^(\d{4}-\d{2}-\d{2}) (.+)$/;

export type Fact = { kind: string; text: string; quote: string; target: string; date: string };
export type SourceReader = {
  source(projectPath: string, resource: string): Promise<{ text: string } | null | undefined>;
  match(source: string, quote: string): string | null;
};

const plain = (value: string): string => value.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');

export function parseFacts(concept: Concept): { facts: Fact[]; invalid: string[] } {
  const facts: Fact[] = [];
  const invalid: string[] = [];
  for (const line of concept.body.split(/\r?\n/).map((entry) => entry.trim()).filter((entry) => entry && !entry.startsWith('#'))) {
    const match = LINE.exec(line);
    const [kind, value, quote] = match ? match.slice(1).map((part) => part.trim().normalize('NFC')) : [];
    const event = kind === 'événement' ? EVENT.exec(value) : null;
    const target = value ? linksOf(concept.id, value)[0] ?? '' : '';
    if (!match || !KINDS.includes(kind) || (kind === 'événement' && !event) || (kind === 'statut' && !STATUSES.includes(value)) || (LINKS.includes(kind) && !target)) {
      invalid.push(line);
      continue;
    }
    facts.push({ kind, text: event ? event[2] : value, quote, target, date: event?.[1] ?? '' });
  }
  return { facts, invalid };
}

export const isFacts = (concept: Concept): boolean => !concept.error && text(concept.frontmatter.type) === FAITS;

export async function checkFacts(projectPath: string, reader: SourceReader, english: boolean): Promise<Array<{ fiche: string; erreur: string }>> {
  const findings: Array<{ fiche: string; erreur: string }> = [];
  for (const concept of readBundle(projectPath).filter(isFacts)) {
    const add = (french: string, translated: string) => findings.push({ fiche: concept.id.slice(1), erreur: english ? translated : french });
    const { facts, invalid } = parseFacts(concept);
    for (const line of invalid) add(`ligne illisible : ${line}`, `Rewrite this line as "- kind | fact | « quote »" (okf skill): ${line}`);
    const source = facts.length ? await reader.source(projectPath, pieceOf(concept.frontmatter.resource)).catch(() => null) : null;
    if (facts.length && !source) add('pièce non convertie : extraits non contrôlés', 'The piece has no converted text, so its quotes are unchecked. Convert the piece.');
    for (const fact of facts) {
      if (plain(fact.text).length > MAX_FACT) add(`fait trop long (${MAX_FACT} caractères au plus) : ${plain(fact.text)}`, `Shorten this fact to ${MAX_FACT} characters: ${plain(fact.text)}`);
      if (fact.quote.length > MAX_QUOTE) add(`extrait trop long (${MAX_QUOTE} caractères au plus) : « ${fact.quote} »`, `Quote only the words that prove the fact (${MAX_QUOTE} characters at most): « ${fact.quote} »`);
      if (/\.{3}|…/.test(fact.quote)) add(`extrait coupé : « ${fact.quote} »`, `Quote one continuous passage, without an ellipsis: « ${fact.quote} »`);
      else if (source && !reader.match(source.text, fact.quote)) add(`extrait introuvable dans la pièce : « ${fact.quote} »`, `Quote not found in the piece. Copy the exact words, or delete the fact: « ${fact.quote} »`);
    }
  }
  return findings;
}

export function eventDate(projectPath: string, title: string) {
  for (const concept of readBundle(projectPath).filter(isFacts)) {
    const event = parseFacts(concept).facts.find((fact) => fact.kind === 'événement' && fact.text === title);
    const piece = pieceOf(concept.frontmatter.resource);
    if (event && piece) return { date: event.date, intitule: title, preuve: [{ piece, citation: event.quote }] };
  }
  return null;
}

type Piece = { id: string; title: string; date: string; facts: Fact[]; file: string };

function pieces(projectPath: string): Piece[] {
  const concepts = readBundle(projectPath).filter((concept) => !concept.error);
  const facts = new Map(concepts.filter(isFacts).map((concept) => [pieceOf(concept.frontmatter.resource), concept]));
  const documents = concepts.filter((concept) => text(concept.frontmatter.type) === DOCUMENT);
  const documented = new Set(documents.map((document) => pieceOf(document.frontmatter.resource)));
  const orphans = [...facts].filter(([resource]) => !documented.has(resource)).map(([, concept]) => concept);
  return [...documents, ...orphans].map((document) => {
    const concept = facts.get(pieceOf(document.frontmatter.resource));
    return { id: document.id, title: text(document.frontmatter.title), date: text(document.frontmatter.date), facts: concept ? parseFacts(concept).facts : [], file: concept?.id ?? '' };
  }).sort((left, right) => (left.date || '9999').localeCompare(right.date || '9999') || left.id.localeCompare(right.id));
}

export function versionFamilies(entries: Array<{ id: string; facts: Fact[] }>): Array<{ pieces: string[]; controlling: string }> {
  const known = new Map(entries.map((entry) => [entry.id, entry]));
  const parent = new Map(entries.map((entry) => [entry.id, entry.id]));
  const rootOf = (id: string): string => parent.get(id) === id ? id : rootOf(parent.get(id)!);
  const linked = (kind: string) => entries.flatMap((entry) => entry.facts.filter((fact) => fact.kind === kind && known.has(fact.target)).map((fact) => [entry.id, fact.target]));
  for (const [from, to] of linked('version de')) parent.set(rootOf(from), rootOf(to));
  const signed = (id: string): boolean => known.get(id)!.facts.some((fact) => fact.kind === 'statut' && fact.text === 'signé');
  const replaced = new Set(linked('remplace').filter(([from]) => signed(from)).map(([, to]) => to));
  const families = new Map<string, string[]>();
  for (const { id } of entries) families.set(rootOf(id), [...(families.get(rootOf(id)) ?? []), id]);
  return [...families.values()].filter((family) => family.length > 1).map((family) => {
    const candidates = family.filter((id) => signed(id) && !replaced.has(id));
    return { pieces: family, controlling: candidates.length === 1 ? candidates[0] : '' };
  });
}

export function renderDossier(entries: Piece[]): string {
  const read = entries.filter((entry) => entry.file);
  const reference = new Map(read.map((entry, index) => [entry.id, `F${index + 1}`]));
  const nameOf = (id: string): string => reference.get(id) ?? entries.find((entry) => entry.id === id)?.title ?? id;
  const section = (title: string, lines: string[]): string[] => lines.length ? [`## ${title}\n\n${lines.join('\n')}`] : [];
  const capped = (lines: string[], limit: number): string[] => lines.length > limit ? [...lines.slice(0, limit), `- ${lines.length - limit} de plus : voir les fiches`] : lines;
  const status = (entry: Piece): string => entry.facts.find((fact) => fact.kind === 'statut')?.text ?? '';
  const reservation = (entry: Piece): string => ({ signé: '', projet: ' (projet)' })[status(entry)] ?? ' (signature non relevée)';
  const linkLines = (kind: string, suffix = (_entry: Piece): string => ''): string[] => read.flatMap((entry) => entry.facts.filter((fact) => fact.kind === kind).map((fact) => {
    const detail = fact.text.replace(/\[[^\]]*\]\([^)]*\)/, '').trim();
    return `- ${nameOf(entry.id)} → ${nameOf(fact.target)}${detail ? ` ${detail}` : ''}${suffix(entry)}`;
  }));
  const events = read.flatMap((entry) => entry.facts.filter((fact) => fact.kind === 'événement').map((fact) => `- ${fact.date} ${plain(fact.text)} (${nameOf(entry.id)})`)).sort();
  const description = `${entries.length} pièce(s), ${read.length} avec fiche.`;
  return [
    `---\n${stringify({ type: DOSSIER, title: 'Vue du dossier', description, generated: { by: 'faits' } }).trim()}\n---`,
    ...section('Fiches', capped(read.map((entry) => `- ${reference.get(entry.id)} [${entry.title.replace(/[[\]]/g, '')}](${encodeURI(entry.file.slice(1))})${[entry.date, status(entry)].filter(Boolean).map((value) => ` ${value}`).join('')}`), MAX_PIECES)),
    ...section('Versions', versionFamilies(entries).map((family) => family.controlling
      ? `- ${nameOf(family.controlling)} fait foi, pas ${family.pieces.filter((id) => id !== family.controlling).map(nameOf).join(', ')}`
      : `- Version qui fait foi indéterminée : ${family.pieces.map(nameOf).join(', ')}`)),
    ...section('Modifications', linkLines('modifie', reservation)),
    ...section('Remplacements', linkLines('remplace', reservation)),
    ...section('Contradictions', linkLines('contredit')),
    ...section('Chronologie', capped(events, MAX_EVENTS)),
    ...section('Pièces sans fiche', capped(entries.filter((entry) => !entry.file).map((entry) => `- ${entry.title}`), MAX_EVENTS)),
  ].join('\n\n') + '\n';
}

export function writeDossier(projectPath: string): void {
  const root = bundleRoot(projectPath);
  const index = path.join(root, 'index.md');
  if (!fs.existsSync(index)) return;
  const entries = pieces(projectPath);
  const file = path.join(root, DOSSIER_FILE);
  if (!entries.some((entry) => entry.file)) return fs.rmSync(file, { force: true });
  const content = renderDossier(entries);
  if (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== content) fs.writeFileSync(file, content);
  const current = fs.readFileSync(index, 'utf8');
  if (!/\]\(\.?\/?dossier\.md[)#\s]/.test(current)) fs.writeFileSync(index, `${current.trimEnd()}\n\n- [Vue du dossier](${DOSSIER_FILE})\n`);
}
