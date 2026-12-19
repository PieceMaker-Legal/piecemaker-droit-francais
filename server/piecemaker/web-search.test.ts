import assert from 'node:assert/strict';
import test from 'node:test';

import { resultsFromDuckDuckGoHtml, searchWeb } from './web-search.js';

const PAGE = `
<div class="result results_links result--ad"><h2 class="result__title">
  <a rel="nofollow" class="result__a" href="https://duckduckgo.com/y.js?ad_domain=exemple.com&amp;u3=x">Annonce</a></h2></div>
<div class="result results_links"><h2 class="result__title">
  <a rel="nofollow" class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fwww.exemple.fr%2Fcode%3Fa%3D1&amp;rut=abc">Article <b>1240</b> &amp; suivants</a></h2>
  <a class="result__snippet" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fwww.exemple.fr%2Fcode">Tout fait quelconque de l&#x27;homme…</a></div>
<div class="result results_links"><h2 class="result__title">
  <a rel="nofollow" class="result__a" href="https://jurisprudence.exemple.org/arret/42">Arrêt du 1er janvier</a></h2></div>
`;

test('web search keeps organic results with their real address and snippet', () => {
  assert.deepEqual(resultsFromDuckDuckGoHtml(PAGE), [
    { title: 'Article 1240 & suivants', url: 'https://www.exemple.fr/code?a=1', snippet: 'Tout fait quelconque de l\'homme…' },
    { title: 'Arrêt du 1er janvier', url: 'https://jurisprudence.exemple.org/arret/42', snippet: '' },
  ]);
});

test('web search returns nothing for a page without results', () => {
  assert.deepEqual(resultsFromDuckDuckGoHtml('<html><body>Aucun résultat</body></html>'), []);
});

test('web search sends the query and reports an unavailable engine', async () => {
  let called = '';
  const ok = (async (url: string) => { called = url; return new Response(PAGE); }) as typeof fetch;
  assert.equal((await searchWeb('responsabilité civile', ok)).length, 2);
  assert.match(called, /q=responsabilit%C3%A9\+civile/);
  const down = (async () => new Response('', { status: 503 })) as typeof fetch;
  await assert.rejects(searchWeb('x', down), /indisponible/);
});
