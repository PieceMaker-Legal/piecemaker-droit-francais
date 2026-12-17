import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const ID = /^[A-Za-z0-9_-]{1,80}$/;
const today = () => new Date().toLocaleDateString('sv-SE');
const file = (env, homeDir, id, folder = 'articles') => path.join(env.PIECEMAKER_HOME || path.join(homeDir || os.homedir(), '.piecemaker'), folder, `${id}.json`);
const closed = (response) => typeof response?.article?.dateFin === 'number' && response.article.dateFin < Date.now();

function readEntry(env, homeDir, id, folder) {
  if (!ID.test(id)) return null;
  try {
    const target = file(env, homeDir, id, folder);
    const info = fs.lstatSync(target);
    if (!info.isFile() || info.size > 8 * 1024 * 1024) return null;
    const entry = JSON.parse(fs.readFileSync(target, 'utf8'));
    return entry?.id && entry.id !== id ? null : entry;
  } catch {
    return null;
  }
}

export function cachedArticle(env, homeDir, id) {
  const entry = readEntry(env, homeDir, id, 'articles');
  const response = entry?.reponse;
  return response && typeof response === 'object' && (closed(response) || String(entry.at ?? '').startsWith(today())) ? response : null;
}

export function cachedDecision(env, homeDir, id) {
  const entry = readEntry(env, homeDir, id, 'decisions');
  return typeof entry?.texte === 'string' && entry.texte.trim() ? entry : null;
}

export function keepArticle(env, homeDir, id, response) {
  if (response?.article) keepLegifranceText(env, homeDir, id, response, 'catleg');
}

export function keepLegifranceText(env, homeDir, id, response, source, fallback = '') {
  const article = response?.article;
  const record = article ?? response?.text;
  const text = typeof record?.texte === 'string' && record.texte.trim() ? record.texte : fallback;
  if (!ID.test(id) || !record || !text.trim()) return;
  const target = file(env, homeDir, id, article ? 'articles' : 'decisions');
  const temporary = `${target}.${crypto.randomUUID()}.tmp`;
  try {
    fs.mkdirSync(path.dirname(target), { recursive: true, mode: 0o700 });
    fs.writeFileSync(temporary, JSON.stringify({
      kind: article ? 'legifrance-article' : 'legifrance-decision',
      id, titre: String((article ? record.num : record.titre) ?? ''), texte: text, caracteres: text.length,
      source, at: article ? today() : new Date().toISOString(), reponse: response,
    }), { mode: 0o600 });
    fs.renameSync(temporary, target);
  } catch {
    fs.rmSync(temporary, { force: true });
  }
}
