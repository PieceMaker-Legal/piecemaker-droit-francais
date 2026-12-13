import { createHash } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, realpathSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import Database from 'better-sqlite3';
import dictionary from '../../../server/piecemaker/anonymizer/dictionary.cjs';
import sqlite from '../../../server/piecemaker/anonymizer/sqlite-dictionary.cjs';
import substitution from '../../../server/piecemaker/vendor/piecemaker-plugin/scripts/lib/substitution.cjs';

export const digest = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

export class ReviewError extends Error {}

export function fail(error) {
  console.error(error instanceof ReviewError ? error.message : 'Vérification interrompue. Vérifiez la base, les fichiers et le service choisi.');
  process.exitCode = 1;
}

function readMapping(databasePath, projectId, dossier) {
  const db = new Database(databasePath, { readonly: true, fileMustExist: true });
  const loader = sqlite.createSqliteDictionaryLoader({ databasePath });
  try {
    const version = db.pragma('data_version', { simple: true });
    const project = db.prepare('SELECT project_path FROM projects WHERE project_id=?').get(projectId);
    if (!project || realpathSync(project.project_path) !== dossier) throw new ReviewError('Le dossier ne correspond pas au projet de cette base.');
    const rows = db.prepare('SELECT node_id, real_value, masked_value FROM piecemaker_mappings WHERE project_id=? ORDER BY masked_value, real_value').all(projectId);
    const dict = loader.getForOutbound();
    if (!rows.length || dict.empty || version !== db.pragma('data_version', { simple: true })) {
      throw new ReviewError('Mapping absent ou modifié pendant la lecture.');
    }
    const codes = new Map();
    const variants = new Map();
    const nodes = new Map();
    const exact = new Set();
    const alerts = new Map();
    for (const { node_id: id, real_value: value, masked_value: code } of rows) {
      if (!/^[A-Z][A-Z_0-9]*_\d+$/.test(code) || !value.trim() || !substitution.buildEntityRegex(value)
          || dict.codeProjects.get(code) !== projectId || !Object.hasOwn(dict.mapping, value)) {
        throw new ReviewError('Mapping invalide ou incomplet. Vérifiez les codes et leurs variantes.');
      }
      if (codes.has(code) && codes.get(code) !== id) alerts.set(code, 'code partagé entre plusieurs entités');
      if (nodes.has(id) && nodes.get(id) !== code) {
        for (const target of [nodes.get(id), code]) alerts.set(target, 'plusieurs codes pour une même entité');
      }
      nodes.set(id, code);
      codes.set(code, id);
      const key = value.normalize('NFKC').trim().replace(/\s+/gu, ' ').toLowerCase();
      const previous = variants.get(key);
      if (previous && previous !== code) {
        for (const target of [previous, code]) alerts.set(target, 'variante partagée entre plusieurs codes');
      }
      if (exact.has(value) && !alerts.has(code)) alerts.set(code, 'variante en double');
      exact.add(value);
      variants.set(key, code);
    }
    return { dict, codes, alerts };
  } finally {
    loader.close();
    db.close();
  }
}

function mask(text, dict, projectId) {
  const context = dictionary.resolveContext(dict, { projectId, text });
  const masked = dictionary.anonymize(text, dict, context)
    .replace(/(?:https?:\/\/|www\.)[^\s)>]+|\S*@\S*|(?<![\d_])\+?(?:\d[\s().-]*){9,}\d|\b[A-Z]{2}\d{2}(?:[ -]?[A-Z0-9]){11,30}\b/giu, ' [MASQUÉ] ');
  const withoutCodes = masked.replace(/[A-Z][A-Z0-9_]*_\d+/gu, code => dict.codeProjects.has(code) ? ' ' : code);
  if (dictionary.anonymize(withoutCodes, dict, context) !== withoutCodes || withoutCodes.includes('@')) {
    throw new ReviewError('Une valeur connue subsiste après masquage.');
  }
  return masked;
}

export function prepare(projectId, folder, markdown) {
  if (!projectId || !folder || !markdown) throw new ReviewError('Arguments requis : <project_id> <dossier> <markdown>');
  const dossier = realpathSync(folder);
  const source = realpathSync(resolve(dossier, markdown));
  const inside = relative(dossier, source);
  if (isAbsolute(inside) || inside.split(sep)[0] === '..' || !source.endsWith('.md')) {
    throw new ReviewError('Le document Markdown doit se trouver dans le dossier.');
  }
  const databasePath = realpathSync(process.env.DATABASE_PATH || join(process.env.CLOUDCLI_HOME || join(homedir(), '.piecemaker-droit-francais'), 'auth.db'));
  const { dict, codes, alerts } = readMapping(databasePath, projectId, dossier);
  const text = mask(readFileSync(source, 'utf8').normalize('NFKC'), dict, projectId);
  const words = [...text.matchAll(/\S+/gu)];
  const positions = new Map();
  const pattern = new RegExp([...codes.keys()].sort((a, b) => b.length - a.length).join('|') + '(?![0-9])', 'gu');
  for (const [i, word] of words.entries()) {
    for (const code of new Set(word[0].match(pattern))) {
      if (!positions.has(code)) positions.set(code, []);
      positions.get(code).push(i);
    }
  }
  if (!positions.size && !alerts.size) throw new ReviewError('Aucun pseudonyme du projet dans le document.');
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
  return { dossier, databasePath, projectId, codes, positions, alerts, excerpts };
}

function generate() {
  const { dossier, positions, codes, alerts, excerpts } = prepare(...process.argv.slice(2));
  if (!positions.size) throw new ReviewError('Aucun contexte disponible.');
  const files = [...positions.keys()].map(code => [code, '# Pseudonyme ' + code + '\n\n' + excerpts([code], 24).join('\n\n---\n\n') + '\n']);
  const destination = join(dossier, 'Anonymisation 2.0 - ' + digest(files).slice(0, 16));
  if (!existsSync(destination)) {
    const temporary = mkdtempSync(join(dossier, '.anonymisation-2.0-'));
    try {
      for (const [code, content] of files) writeFileSync(join(temporary, code + '.md'), content, { mode: 0o600, flag: 'wx' });
      renameSync(temporary, destination);
    } finally {
      rmSync(temporary, { recursive: true, force: true });
    }
  } else if (realpathSync(destination) !== destination || files.some(([code, content]) => readFileSync(join(destination, code + '.md'), 'utf8') !== content)) {
    throw new ReviewError('Les extraits existants ont été modifiés. Aucun écrasement.');
  }
  console.log(JSON.stringify({ fichiers: files.length, codesDuMapping: codes.size, alertes: Object.fromEntries(alerts), version: digest(files).slice(0, 16) }));
}

if (import.meta.main) {
  try { generate(); } catch (error) { fail(error); }
}
