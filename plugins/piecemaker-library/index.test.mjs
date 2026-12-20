import assert from 'node:assert/strict';
import test from 'node:test';
import { JSDOM } from 'jsdom';

import { mount, unmount } from './src/index.js';

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

function fixture(t, rpc) {
  const dom = new JSDOM('<main></main>');
  globalThis.window = dom.window;
  globalThis.document = dom.window.document;
  globalThis.CustomEvent = dom.window.CustomEvent;
  const storage = new Map();
  const localStorage = {
    getItem: (key) => (storage.has(key) ? storage.get(key) : null),
    setItem: (key, value) => { storage.set(key, String(value)); },
    removeItem: (key) => { storage.delete(key); },
  };
  const previousLocalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: localStorage });
  const previousFetch = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    const raw = String(url);
    const marker = '/api/piecemaker/library';
    const path = raw.slice(raw.indexOf(marker) + marker.length);
    const body = init.body ? JSON.parse(init.body) : undefined;
    try {
      const result = await rpc(init.method || 'GET', path, body);
      return { ok: true, status: 200, headers: { get: () => null }, json: async () => result };
    } catch (error) {
      return { ok: false, status: 500, headers: { get: () => null }, json: async () => ({ error: error.message }) };
    }
  };
  const container = document.querySelector('main');
  let contextListener;
  const api = {
    context: { project: { path: '/case-a', name: 'A' }, session: null, theme: 'light' },
    onContextChange: (listener) => { contextListener = listener; return () => { contextListener = null; }; },
  };
  t.after(() => {
    unmount(container);
    dom.window.close();
    globalThis.fetch = previousFetch;
    if (previousLocalStorage) Object.defineProperty(globalThis, 'localStorage', previousLocalStorage);
  });
  mount(container, api);
  return { container, change: (path) => contextListener({ ...api.context, project: { path, name: path } }) };
}

const toggleDescription = (container, name) => [...container.querySelectorAll('button.title')].find((button) => button.textContent === name).click();

test('metadata list stays private until a document is explicitly opened', async (t) => {
  const calls = [];
  const { container } = fixture(t, async (method, path) => {
    calls.push([method, path]);
    if (path.startsWith('/catalog?')) return { entries: [{ id: 'abc', name: 'Relire', description: 'Vérifier les dates.', kind: 'skill', enabled: false }] };
    return { name: 'Relire', content: '# Instructions', assets: {} };
  });
  await settle();
  assert.doesNotMatch(container.textContent, /Vérifier les dates/);
  toggleDescription(container, 'Relire');
  assert.match(container.textContent, /Vérifier les dates/);
  assert.doesNotMatch(container.textContent, /Skills détectées/);
  assert.doesNotMatch(container.textContent, /Aucune skill détectée/);
  assert.equal(container.querySelector('[role=switch]').checked, false);
  assert.equal(calls.length, 1);
  let opened;
  window.addEventListener('piecemaker:library-document', (event) => { opened = event.detail; });
  [...container.querySelectorAll('button')].find((button) => button.textContent === 'Modifier').click();
  await settle();
  assert.equal(opened.name, 'Relire');
  assert.equal(opened.content, '# Instructions');
  assert.equal(opened.container, container.querySelector('.pm-library').parentElement);
});

test('connectors, skills, plugins and agents have separate tabs', async (t) => {
  const writes = [];
  const { container } = fixture(t, async (method, path, body) => {
    if (path.startsWith('/catalog?')) return { entries: [
      { id: 'reg', name: 'registre-public', description: 'https://registre-public.com/api/mcp', kind: 'connector', enabled: false, collectionId: null },
      { id: 'plugin-mcp', name: 'MCP Légifrance', description: 'Sources juridiques', kind: 'connector', enabled: false, collectionId: 'legal@market' },
    ] };
    if (path.startsWith('/plugins?')) return { plugins: [{ id: 'legal@market', name: 'Plugin légal', description: 'Recherche', enabled: false, partial: false, componentCount: 1 }] };
    if (path.endsWith('/files')) return { files: [{ path: 'skills/recherche/SKILL.md', size: 120, editable: true }] };
    if (path.includes('/file?')) return { path: 'skills/recherche/SKILL.md', content: 'Instructions plugin' };
    if (method === 'PUT' && path.endsWith('/file')) { writes.push({ path, body }); return { ok: true }; }
    if (path.startsWith('/plugin/marketplace?')) return { registered: true, plugins: [] };
    return { ok: true };
  });
  await settle();
  const libraryTabs = container.querySelector('[role=tablist][aria-label="Bibliothèque"]');
  assert.deepEqual([...libraryTabs.querySelectorAll('[role=tab]')].map((button) => button.textContent), ['Connecteurs', 'Skills', 'Plugins', 'Agents', 'Analyses tabulaires']);
  [...libraryTabs.querySelectorAll('[role=tab]')].find((button) => button.textContent === 'Connecteurs').click();
  await settle();
  assert.match(container.textContent, /registre-public/);
  assert.doesNotMatch(container.textContent, /MCP Légifrance/);
  [...libraryTabs.querySelectorAll('[role=tab]')].find((button) => button.textContent === 'Plugins').click();
  await settle();
  assert.match(container.textContent, /Plugin légal/);
  [...container.querySelectorAll('button')].find((button) => button.textContent === 'Voir l’arborescence').click();
  await settle();
  [...container.querySelectorAll('button')].find((button) => button.textContent.includes('SKILL.md')).click();
  await settle();
  let opened;
  window.addEventListener('piecemaker:library-document', (event) => { opened = event.detail; }, { once: true });
  [...container.querySelectorAll('button')].find((button) => button.textContent.includes('SKILL.md')).click();
  await settle();
  assert.equal(opened.editorPath, 'skills/recherche/SKILL.md');
  await opened.save('Instructions adaptées');
  assert.deepEqual(writes, [{ path: '/plugins/legal%40market/file', body: { path: 'skills/recherche/SKILL.md', content: 'Instructions adaptées', previousContent: 'Instructions plugin' } }]);
  [...libraryTabs.querySelectorAll('[role=tab]')].find((button) => button.textContent === 'Connecteurs').click();
  await settle();
  assert.match(container.textContent, /registre-public/);
  assert.doesNotMatch(container.textContent, /MCP Légifrance/);
});

test('a connector toggle activates the catalog entry for the current dossier', async (t) => {
  const writes = [];
  const { container } = fixture(t, async (method, path, body) => {
    if (method === 'PUT') { writes.push({ path, body }); return { ok: true }; }
    if (path.startsWith('/catalog?')) return { entries: [{ id: 'reg', name: 'registre-public', description: '', kind: 'connector', enabled: false, collectionId: null }] };
    return { entries: [] };
  });
  await settle();
  const libraryTabs = container.querySelector('[role=tablist][aria-label="Bibliothèque"]');
  [...libraryTabs.querySelectorAll('[role=tab]')].find((button) => button.textContent === 'Connecteurs').click();
  await settle();
  container.querySelector('[role=switch]').click();
  await settle();
  assert.deepEqual(writes, [{ path: '/catalog/reg/activation', body: { workspacePath: '/case-a', enabled: true } }]);
});

test('a toggle sends the current dossier and no global activation', async (t) => {
  const writes = [];
  let enabled = false;
  const { container } = fixture(t, async (method, path, body) => {
    if (method === 'PUT') { writes.push({ path, body }); enabled = body.enabled; return { ok: true }; }
    return { entries: [{ id: 'abc', name: 'Relire', description: '', kind: 'skill', enabled, origin: 'bibliothèque' }] };
  });
  await settle();
  assert.equal(container.querySelector('[role=switch]').title, 'Désactivé dans ce dossier');
  assert.doesNotMatch(container.textContent, /Dans ce dossier/);
  container.querySelector('[role=switch]').click();
  await settle();
  assert.deepEqual(writes, [{ path: '/catalog/abc/activation', body: { workspacePath: '/case-a', enabled: true } }]);
  assert.equal(container.querySelector('[role=switch]').title, 'Activé dans ce dossier');
});

test('skills show their origin, a personal Claude override and the items a refresh could not import', async (t) => {
  const { container } = fixture(t, async (method, path) => {
    if (path === '/plugins/sync') return { ok: true, plugins: [], scan: { errors: [{ source: '/home/u/.claude/skills/casse/SKILL.md', message: 'Ce fichier ne peut pas être modifié.' }] } };
    return { entries: [{ id: 'abc', name: 'Relire', description: '', kind: 'skill', enabled: true, origin: 'personnel', shadowedBy: '/home/u/.claude/skills/relire/SKILL.md' }] };
  });
  await settle();
  assert.match(container.textContent, /Personnel/);
  assert.match(container.textContent, /Claude utilisera la version personnelle \(\/home\/u\/\.claude\/skills\/relire\/SKILL\.md\)/);
  [...container.querySelectorAll('button')].find((button) => button.textContent === 'Actualiser').click();
  await settle();
  assert.match(container.textContent, /1 élément\(s\) non importé\(s\)/);
  assert.match(container.textContent, /casse\/SKILL\.md — Ce fichier ne peut pas être modifié\./);
});

test('each section switches between personal items and its filtered marketplace', async (t) => {
  const calls = [];
  const { container } = fixture(t, async (method, path) => {
    calls.push([method, path]);
    if (path.startsWith('/catalog?')) return { entries: [] };
    if (path.includes('scope=mike&kind=connector')) return { registered: true, plugins: [{ id: 'exemple@mike-workflows', name: 'Connecteur exemple', description: 'Droit français' }] };
    if (path.startsWith('/plugin/marketplace?')) return { registered: true, plugins: [] };
    return { plugins: [] };
  });
  await settle();
  let views = container.querySelector('[role=tablist][aria-label="Vue des skills"]');
  assert.deepEqual([...views.querySelectorAll('[role=tab]')].map((button) => button.textContent), ['Mes skills', 'Découvrir']);
  views.querySelector('[role=tab]:last-child').click();
  await settle();
  assert.equal(calls.some(([, path]) => path.includes('kind=skill')), true);
  const libraryTabs = container.querySelector('[role=tablist][aria-label="Bibliothèque"]');
  [...libraryTabs.querySelectorAll('[role=tab]')].find((button) => button.textContent === 'Connecteurs').click();
  await settle();
  views = container.querySelector('[role=tablist][aria-label="Vue des connecteurs"]');
  assert.deepEqual([...views.querySelectorAll('[role=tab]')].map((button) => button.textContent), ['Mes connecteurs', 'Découvrir']);
  views.querySelector('[role=tab]:last-child').click();
  await settle();
  assert.match(container.textContent, /Connecteur exemple/);
  assert.equal(calls.some(([, path]) => path.includes('scope=mike&kind=connector')), true);
});

test('Découvrir lists Mike and accepts a pasted marketplace link', async (t) => {
  const calls = [];
  const { container } = fixture(t, async (method, path, body) => {
    calls.push([method, path, body]);
    if (path.startsWith('/catalog?')) return { entries: [] };
    if (path.startsWith('/plugin/marketplace/register')) return { ok: true, name: 'acme-plugins' };
    if (path.startsWith('/plugin/marketplace?')) {
      return { registered: true, plugins: [], marketplaces: path.includes('scope=acme-plugins') ? [{ name: 'acme-plugins', repo: 'acme/plugins', source: null, official: false }] : [] };
    }
    return { plugins: [] };
  });
  await settle();
  const views = container.querySelector('[role=tablist][aria-label="Vue des skills"]');
  views.querySelector('[role=tab]:last-child').click();
  await settle();
  const scopeLabels = [...container.querySelectorAll('[role=tablist]')[1] ? [] : [], ...container.querySelectorAll('button')].map((button) => button.textContent);
  assert.equal(scopeLabels.includes('Mike'), true);
  const paste = container.querySelector('input[aria-label="Lien de marketplace"]');
  assert.ok(paste);
  paste.value = 'acme/plugins';
  paste.dispatchEvent(new window.Event('input', { bubbles: true }));
  [...container.querySelectorAll('button')].find((button) => button.textContent === 'Ajouter le catalogue').click();
  await settle();
  await settle();
  assert.ok(calls.some((entry) => entry[0] === 'POST' && entry[1] === '/plugin/marketplace/register' && entry[2]?.source === 'acme/plugins'));
  assert.equal([...container.querySelectorAll('button')].some((button) => button.textContent === 'acme-plugins'), true);
});

test('Découvrir registers an unregistered catalogue once, without a second click', async (t) => {
  const calls = [];
  const registeredScopes = new Set();
  const { container } = fixture(t, async (method, path, body) => {
    calls.push([method, path, body]);
    if (path.startsWith('/catalog?')) return { entries: [] };
    if (path.startsWith('/plugin/marketplace/register')) {
      if (body?.scope === 'legal') throw new Error('spawnSync claude ENOENT');
      registeredScopes.add(body?.scope);
      return { ok: true, name: body?.scope };
    }
    if (path.startsWith('/plugin/marketplace?')) {
      const scope = new URLSearchParams(path.split('?')[1]).get('scope');
      return { registered: registeredScopes.has(scope), plugins: [], marketplaces: [] };
    }
    return { plugins: [] };
  });
  await settle();
  container.querySelector('[role=tablist][aria-label="Vue des skills"] [role=tab]:last-child').click();
  await settle();
  await settle();
  const registrations = () => calls.filter(([method, path]) => method === 'POST' && path === '/plugin/marketplace/register').map(([, , body]) => body.scope);
  assert.deepEqual(registrations(), ['mike']);
  assert.equal([...container.querySelectorAll('button')].some((button) => button.textContent === 'Rafraîchir le catalogue'), true);
  [...container.querySelectorAll('button')].find((button) => button.textContent === 'Legal').click();
  await settle();
  await settle();
  assert.match(container.textContent, /spawnSync claude ENOENT/);
  [...container.querySelectorAll('button')].find((button) => button.textContent === 'Mike').click();
  await settle();
  [...container.querySelectorAll('button')].find((button) => button.textContent === 'Legal').click();
  await settle();
  await settle();
  assert.deepEqual(registrations(), ['mike', 'legal']);
});

test('Analyses tabulaires lists library templates and adds Mike tabular reviews', async (t) => {
  const calls = [];
  let templates = [];
  const { container } = fixture(t, async (method, path, body) => {
    calls.push([method, path, body]);
    if (path.startsWith('/catalog?')) return { entries: [] };
    if (path === '/tabular') return { templates };
    if (path.startsWith('/plugin/marketplace?')) return { registered: true, plugins: [{ id: 'bail-exemple@mike-workflows', name: 'Revue de bail exemple', description: 'Bail', installed: false }] };
    if (path === '/plugin/marketplace/acquire') { templates = [{ id: 'mike-bail-exemple', name: 'Revue de bail exemple', description: 'Bail', columns: [{}, {}] }]; return { ok: true }; }
    return { ok: true };
  });
  await settle();
  [...container.querySelectorAll('[role=tab]')].find((button) => button.textContent === 'Analyses tabulaires').click();
  await settle();
  assert.match(container.textContent, /Aucune analyse tabulaire/);
  [...container.querySelectorAll('[role=tab]')].find((button) => button.textContent === 'Découvrir').click();
  await settle();
  assert.ok(calls.some((entry) => entry[1] === '/plugin/marketplace?scope=mike&kind=tabular'));
  assert.equal(container.querySelector('input[aria-label="Lien de marketplace"]'), null);
  [...container.querySelectorAll('button')].find((button) => button.textContent === 'Ajouter').click();
  await settle();
  assert.deepEqual(calls.find((entry) => entry[1] === '/plugin/marketplace/acquire')[2], { id: 'bail-exemple@mike-workflows', scope: 'mike', kind: 'tabular' });
  [...container.querySelectorAll('[role=tab]')].find((button) => button.textContent === 'Mes analyses tabulaires').click();
  await settle();
  assert.match(container.textContent, /Revue de bail exemple/);
  assert.match(container.textContent, /2 question\(s\)/);
});

test('Découvrir opens at once with a spinner while the marketplace loads', async (t) => {
  let release;
  const { container } = fixture(t, async (method, path) => {
    if (path.startsWith('/catalog?')) return { entries: [{ id: 'abc', name: 'Relire', description: '', kind: 'skill', enabled: false }] };
    if (path.startsWith('/plugin/marketplace?')) await new Promise((resolve) => { release = resolve; });
    return { registered: true, plugins: [], marketplaces: [] };
  });
  await settle();
  container.querySelector('[role=tablist][aria-label="Vue des skills"] [role=tab]:last-child').click();
  assert.equal(container.querySelector('[role=tablist][aria-label="Vue des skills"] [role=tab]:last-child').getAttribute('aria-selected'), 'true');
  assert.ok(container.querySelector('.spinner'));
  assert.match(container.textContent, /Chargement…/);
  assert.doesNotMatch(container.textContent, /Relire/);
  release();
  await settle();
  assert.equal(container.querySelector('.spinner'), null);
  assert.match(container.textContent, /Aucun skills dans ce catalogue/);
});

test('a skill action menu permanently deletes it from the library', async (t) => {
  const calls = [];
  let deleted = false;
  const id = 'a'.repeat(64);
  const { container } = fixture(t, async (method, path) => {
    calls.push([method, path]);
    if (method === 'DELETE' && path === `/catalog/${id}`) { deleted = true; return { ok: true }; }
    if (path.startsWith('/catalog?')) return { entries: deleted ? [] : [{ id, name: 'Relire', description: '', kind: 'skill', enabled: false }] };
    return { ok: true };
  });
  await settle();
  assert.equal([...container.querySelectorAll('button')].some((item) => item.textContent === 'Supprimer'), false);
  container.querySelector('[aria-label="Actions pour Relire"]').click();
  assert.equal([...container.querySelectorAll('button')].some((item) => item.textContent === 'Supprimer'), true);
  [...container.querySelectorAll('button')].find((item) => item.textContent === 'Supprimer').click();
  await settle();
  await settle();
  assert.equal(calls.some(([method, path]) => method === 'DELETE' && path === `/catalog/${id}`), true);
  assert.doesNotMatch(container.textContent, /Relire/);
});

test('a stale dossier response cannot replace the current dossier', async (t) => {
  let resolveFirst;
  const { container, change } = fixture(t, (method, path) => {
    if (path.includes('case-a')) return new Promise((resolve) => { resolveFirst = resolve; });
    return Promise.resolve({ entries: [{ id: 'new', name: 'Dossier B', description: '', kind: 'skill', enabled: false }] });
  });
  change('/case-b');
  await settle();
  resolveFirst({ entries: [{ id: 'old', name: 'Dossier A', description: '', kind: 'skill', enabled: true }] });
  await settle();
  assert.match(container.textContent, /Dossier B/);
  assert.doesNotMatch(container.textContent, /Dossier A/);
});

test('creating a skill from the toolbar button posts to /catalog and refreshes the list', async (t) => {
  const calls = [];
  let created = false;
  const { container } = fixture(t, async (method, path, body) => {
    calls.push([method, path, body]);
    if (path.startsWith('/plugins?')) return { plugins: [] };
    if (method === 'POST' && path === '/catalog') {
      created = true;
      return { id: 'a'.repeat(64), kind: 'skill', name: body.name, description: body.description };
    }
    if (path.startsWith('/catalog?')) return { entries: created ? [{ id: 'a'.repeat(64), name: 'Nouveau', description: 'Desc', kind: 'skill', enabled: false }] : [] };
    return { entries: [] };
  });
  await settle();
  assert.equal(container.querySelector('[aria-label="Nom"]'), null);
  [...container.querySelectorAll('button')].find((button) => button.textContent === 'Nouveau skill').click();
  await settle();
  assert.match(container.textContent, /Nouveau skill/);
  container.querySelector('[aria-label="Nom"]').value = 'Nouveau';
  container.querySelector('[aria-label="Nom"]').dispatchEvent(new window.Event('input'));
  container.querySelector('[aria-label="Description"]').value = 'Desc';
  container.querySelector('[aria-label="Description"]').dispatchEvent(new window.Event('input'));
  [...container.querySelectorAll('button')].find((button) => button.textContent === 'Créer').click();
  await settle();
  await settle();
  assert.equal(calls.some(([method, path, body]) => method === 'POST' && path === '/catalog' && body.kind === 'skill' && body.name === 'Nouveau' && body.description === 'Desc'), true);
  toggleDescription(container, 'Nouveau');
  assert.match(container.textContent, /Desc/);
});

test('the create dialog requires a name and can be cancelled', async (t) => {
  const calls = [];
  const { container } = fixture(t, async (method, path) => {
    calls.push([method, path]);
    if (path.startsWith('/plugins?')) return { plugins: [] };
    return { entries: [] };
  });
  await settle();
  [...container.querySelectorAll('button')].find((button) => button.textContent === 'Nouveau skill').click();
  await settle();
  [...container.querySelectorAll('button')].find((button) => button.textContent === 'Créer').click();
  await settle();
  assert.match(container.textContent, /Nom requis/);
  assert.equal(calls.some(([method, path]) => method === 'POST' && path === '/catalog'), false);
  [...container.querySelectorAll('button')].find((button) => button.textContent === 'Annuler').click();
  await settle();
  assert.equal(container.querySelector('[aria-label="Nom"]'), null);
});

test('a native plugin offers a dossier switch and a global switch, and global entries are flagged', async (t) => {
  const calls = [];
  let global = false;
  const { container } = fixture(t, async (method, path, body) => {
    calls.push([method, path, body]);
    if (path.startsWith('/catalog?')) return { entries: [{ id: 'abc', name: 'Relire', description: '', kind: 'skill', enabled: false, globalProviders: ['Claude', 'Codex'] }] };
    if (path.startsWith('/plugins?')) return { plugins: [{ id: 'lsp@market', name: 'LSP', description: '', enabled: global, partial: false, componentCount: 0, native: true, global }] };
    if (path.endsWith('/global')) { global = body.enabled; return { ok: true, global }; }
    return { ok: true };
  });
  await settle();
  assert.match(container.textContent, /Actif partout · Claude, Codex/);
  [...container.querySelectorAll('[role=tab]')].find((node) => node.textContent === 'Plugins').click();
  await settle();
  const switches = () => [...container.querySelectorAll('input[role=switch]')];
  assert.deepEqual(switches().map((node) => [node.getAttribute('aria-label'), node.checked, node.disabled]), [['Dans ce dossier', false, false], ['Partout', false, false]]);
  switches()[1].onchange();
  await settle();
  await settle();
  assert.deepEqual(calls.find(([method, path]) => method === 'PUT' && path === '/plugins/lsp%40market/global')[2], { enabled: true });
  assert.deepEqual(switches().map((node) => node.checked), [true, true]);
});
