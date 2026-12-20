import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { cachedArticle } from '../vendor/skills/Skill-PieceMaker/scripts/article-cache.mjs';
import { loadLegifranceBlocks } from './legifrance-html.js';

test('la consultation Légifrance partage le cache des outils et les appels simultanés', async (t) => {
  const home = await mkdtemp(path.join(os.tmpdir(), 'pm-legifrance-'));
  const env = { ...process.env };
  t.after(async () => {
    process.env = env;
    await rm(home, { recursive: true, force: true });
  });
  process.env.PIECEMAKER_HOME = home;
  process.env.LEGIFRANCE_CLIENT_ID = 'test';
  process.env.LEGIFRANCE_CLIENT_SECRET = 'test';
  const article = 'LEGIARTI000000000001';
  const decision = 'JURITEXT000000000002';
  const file = (id: string) => path.join(home, id === article ? 'articles' : 'decisions', id + '.json');
  await mkdir(path.join(home, 'articles'));
  await mkdir(path.join(home, 'decisions'));
  let empty = false;
  const fetcher = t.mock.method(globalThis, 'fetch', async (url: string) => {
    if (url.includes('/oauth/')) return Response.json({ access_token: 'test' });
    if (empty) return Response.json({ text: { id: decision, texte: ' ' } });
    if (url.endsWith('/consult/juri')) return Response.json({ text: { id: decision, texteHtml: '<p>Décision fictive.</p>' } });
    return Response.json({ article: { id: article, texte: 'Version du jour.', texteHtml: '<p>Version</p><p>du jour.</p>' } });
  });
  const old = { id: article, at: '2000-01-01', reponse: { article: { texte: 'Version close.', dateFin: 1 } } };
  await writeFile(file(article), JSON.stringify(old));
  await writeFile(file(decision), JSON.stringify({ id: decision, at: '2000-01-01', texte: 'Décision locale.' }));
  assert.deepEqual(await loadLegifranceBlocks(article), ['Version close.']);
  assert.deepEqual(await loadLegifranceBlocks(decision), ['Décision locale.']);
  assert.equal(fetcher.mock.callCount(), 0);

  old.reponse.article.texte = 'Version sans expiration connue.';
  old.reponse.article.dateFin = Date.now() + 86400000;
  await writeFile(file(article), JSON.stringify(old));
  assert.deepEqual(cachedArticle(process.env, home, article), old.reponse);
  assert.deepEqual(await loadLegifranceBlocks(article), ['Version sans expiration connue.']);
  await writeFile(file(article), JSON.stringify({ id: article, texte: 'Version locale.' }));
  assert.deepEqual(await loadLegifranceBlocks(article), ['Version locale.']);
  assert.equal(fetcher.mock.callCount(), 0);

  await rm(file(article));
  const reads = await Promise.all([loadLegifranceBlocks(article), loadLegifranceBlocks(article)]);
  assert.deepEqual(reads, [['Version', 'du jour.'], ['Version', 'du jour.']]);
  assert.deepEqual(await loadLegifranceBlocks(article), reads[0]);
  assert.equal(fetcher.mock.callCount(), 2);
  assert.equal(JSON.parse(await readFile(file(article), 'utf8')).reponse.article.id, article);

  await rm(file(decision));
  empty = true;
  assert.equal(await loadLegifranceBlocks(decision), null);
  await assert.rejects(readFile(file(decision)), { code: 'ENOENT' });
  empty = false;
  await writeFile(file(decision), '{');
  assert.deepEqual(await loadLegifranceBlocks(decision), ['Décision fictive.']);
  assert.deepEqual(await loadLegifranceBlocks(decision), ['Décision fictive.']);
  assert.equal(fetcher.mock.callCount(), 4);
  assert.equal(JSON.parse(await readFile(file(decision), 'utf8')).reponse.text.id, decision);
});
