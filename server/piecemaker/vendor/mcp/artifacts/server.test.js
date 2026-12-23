const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const PAGE = '<!doctype html><html><head><title>Chronologie du litige</title></head><body><h1>v1</h1></body></html>';

async function connect({ home, pmResult, root = fs.mkdtempSync(path.join(os.tmpdir(), 'artifacts-server-')) } = {}) {
  fs.mkdirSync(path.join(root, '.piecemaker'), { recursive: true });
  const calls = [];
  const pm = async (args) => { calls.push(args); return pmResult ?? { code: 0, stdout: `Volet affiché : ${args[2]}`, stderr: '' }; };
  const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
  const { InMemoryTransport } = await import('@modelcontextprotocol/sdk/inMemory.js');
  const { createServer } = await import('./server.mjs');
  const { openTemplates } = await import('./templates.mjs');
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const templates = openTemplates({ home: home ?? fs.mkdtempSync(path.join(os.tmpdir(), 'artifacts-home-')), env: {} });
  await createServer({ root, pm, templates }).connect(serverSide);
  const client = new Client({ name: 'test', version: '0' });
  await client.connect(clientSide);
  const call = async (name, args) => {
    const result = await client.callTool({ name, arguments: args });
    return { error: Boolean(result.isError), text: result.content[0].text };
  };
  const write = (relative, content) => { fs.mkdirSync(path.dirname(path.join(root, relative)), { recursive: true }); fs.writeFileSync(path.join(root, relative), content); };
  return { root, calls, call, client, write };
}

const urlIn = (text) => /piecemaker:\/\/artifact\/[a-z0-9-]+/.exec(text)[0];

test('the project view keeps one editable HTML history per project across MCP sessions', async () => {
  const first = await connect();
  const second = await connect();
  const url = 'piecemaker://artifact/vue-personnalisee';
  first.write('page.html', PAGE);
  first.write('widget.js', 'window.widget = true;');
  const saved = await first.call('Artifact', {
    action: 'save_view', file_path: 'page.html', files: { 'widget.js': 'widget.js' }, capabilities: { db: {} },
  });
  assert.equal(saved.error, false, saved.text);
  assert.equal(urlIn(saved.text), url);
  assert.match((await second.call('Artifact', { action: 'read', url })).text, /not_found/);
  assert.deepEqual(JSON.parse((await first.call('Artifact', { action: 'list' })).text), []);
  assert.equal((await first.call('Artifact', { action: 'open', url })).text, `Shown in the "Agent" panel ("Vue personnalisée"): ${url}.`);
  assert.deepEqual(first.calls, []);

  const metadata = path.join(first.root, '.piecemaker', 'artifacts', 'items', url.split('/').at(-1), 'artifact.json');
  const legacyView = JSON.parse(fs.readFileSync(metadata, 'utf8'));
  delete legacyView.tag;
  fs.writeFileSync(metadata, JSON.stringify(legacyView));

  const reopened = await connect({ root: first.root });
  assert.deepEqual(JSON.parse((await reopened.call('Artifact', { action: 'list' })).text), []);
  assert.match((await reopened.call('Artifact', { action: 'read', url })).text, /<h1>v1<\/h1>/);
  const edited = await reopened.call('Artifact', {
    action: 'save_view', file_path: 'page.html', edits: [{ old_str: '<h1>v1</h1>', new_str: '<h1>v2</h1>' }],
  });
  assert.equal(edited.error, false, edited.text);
  assert.equal(urlIn(edited.text), url);
  assert.equal(JSON.parse(fs.readFileSync(metadata, 'utf8')).tag, 'agent-custom-view');
  assert.match((await first.call('Artifact', { action: 'read', url })).text, /<h1>v2<\/h1>/);
  assert.match((await first.call('Artifact', { action: 'read', url, path: 'widget.js' })).text, /window.widget = true/);
  assert.match((await first.call('Artifact', { action: 'read', url, ver: 1 })).text, /<h1>v1<\/h1>/);
});

test('the server exposes the four artifact tools', async () => {
  const { client } = await connect();
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((tool) => tool.name).sort(), ['Artifact', 'ArtifactComments', 'ArtifactData', 'ArtifactTemplates']);
});

test('read gives a case-relative path for a text file too large to display', async () => {
  const { root, call, write } = await connect();
  const content = 'x'.repeat(65537);
  write('page.html', PAGE);
  write('large.js', content);
  const published = await call('Artifact', { file_path: 'page.html', files: { 'large.js': 'large.js' } });
  const read = await call('Artifact', { action: 'read', url: urlIn(published.text), path: 'large.js' });
  const match = /\(65537 bytes: too large to display\. Read the file at (.+)\.\)$/.exec(read.text);
  assert.ok(match);
  assert.equal(path.isAbsolute(match[1]), false);
  assert.equal(fs.readFileSync(path.join(root, match[1]), 'utf8'), content);
});

test('publish creates an artifact titled by its <title>, then adds versions', async () => {
  const { call, write } = await connect();
  write('Artifacts/chrono.html', PAGE);
  write('Artifacts/data.json', '{"events": []}');
  const first = await call('Artifact', { file_path: 'Artifacts/chrono.html', description: 'Les dates du litige.', icon: 'timeline', files: { 'data.json': 'Artifacts/data.json' } });
  assert.equal(first.error, false, first.text);
  const url = urlIn(first.text);
  assert.match(url, /^piecemaker:\/\/artifact\/chronologie-du-litige-[0-9a-f]{6}$/);
  assert.match(first.text, /version 1 of 1/);
  assert.doesNotMatch(first.text, /access: writer/);
  assert.match(first.text, /published: index\.html, data\.json/);

  const second = await call('Artifact', { url, file_path: 'Artifacts/chrono.html', edits: [{ old_str: '<h1>v1</h1>', new_str: '<h1>v2</h1>' }], label: 'Deuxième jet' });
  assert.equal(second.error, false, second.text);
  assert.match(second.text, /version 2 of 2/);
  assert.match(second.text, /data\.json/, 'files left out are kept');

  const read = await call('Artifact', { action: 'read', url });
  assert.match(read.text, /file: index\.html \(version 2, label "Deuxième jet", text\/html/);
  assert.match(read.text, /<h1>v2<\/h1>/);
  assert.doesNotMatch(read.text, /saved at:|\.piecemaker|access: writer/);
  const old = await call('Artifact', { action: 'read', url, ver: 1 });
  assert.match(old.text, /version 1 of 2 \(live version: 2\).*\nfile: index\.html \(version 1,/);
  const missing = await call('Artifact', { action: 'read', url, ver: 1, path: 'missing.js' });
  assert.match(missing.text, /version 1\. Files: index\.html, data\.json\.$/);
  assert.match(old.text, /<h1>v1<\/h1>/);
  const data = await call('Artifact', { action: 'read', url, path: 'data.json' });
  assert.match(data.text, /"events"/);

  const versions = JSON.parse((await call('Artifact', { action: 'list', scope: 'versions', url })).text);
  assert.deepEqual(versions.map((entry) => [entry.version, entry.label]), [[2, 'Deuxième jet'], [1, null]]);
  const listed = JSON.parse((await call('Artifact', { action: 'list' })).text);
  assert.equal(listed[0].url, url);
  assert.equal(listed[0].description, 'Les dates du litige.');
});

test('read reports the only version when a later version does not exist', async () => {
  const { call, write } = await connect();
  write('page.html', PAGE);
  const url = urlIn((await call('Artifact', { file_path: 'page.html' })).text);
  const missing = await call('Artifact', { action: 'read', url, ver: 2 });
  assert.equal(missing.text, `not_found: ${url} has no version 2. Only version 1 exists.`);
});

test('read shows the time and files of the requested version', async () => {
  const { root, call, write } = await connect();
  write('page.html', PAGE);
  write('data.json', '{}');
  const url = urlIn((await call('Artifact', { file_path: 'page.html', files: { 'data.json': 'data.json' } })).text);
  const metadataPath = path.join(root, '.piecemaker', 'artifacts', 'items', url.split('/').pop(), 'artifact.json');
  const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
  metadata.versions[0].published_at = '2025-01-01T00:00:00.000Z';
  fs.writeFileSync(metadataPath, JSON.stringify(metadata));
  await call('Artifact', { url, files: { 'data.json': null } });
  const old = await call('Artifact', { action: 'read', url, ver: 1 });
  assert.match(old.text, /updated 2025-01-01T00:00:00\.000Z/);
  assert.match(old.text, /^files: index\.html, data\.json$/m);
  const live = await call('Artifact', { action: 'read', url });
  assert.match(live.text, /version 2 of 2/);
  assert.doesNotMatch(live.text, /^files:/m);
  const missing = await call('Artifact', { action: 'read', url, ver: 99 });
  assert.equal(missing.text, `not_found: ${url} has no version 99. Versions: 1 to 2.`);
});

test('save_view keeps one versioned project view outside artifact galleries', async () => {
  const { call, write, calls, root } = await connect();
  const viewUrl = 'piecemaker://artifact/vue-personnalisee';
  write('view.html', PAGE);
  const empty = await call('Artifact', { action: 'read', url: viewUrl });
  assert.equal(empty.error, true);
  assert.equal(empty.text, 'not_found: the custom view is empty. Call artifacts.Artifact.save_view to create it.');
  const first = await call('Artifact', { action: 'save_view', file_path: 'view.html' });
  assert.equal(first.error, false, first.text);
  assert.match(first.text, /Preview: Agent › Vue personnalisée/);
  assert.match(first.text, new RegExp(viewUrl));
  assert.deepEqual(JSON.parse((await call('Artifact', { action: 'list' })).text), []);
  assert.deepEqual(JSON.parse((await call('Artifact', { action: 'list', scope: 'pinned' })).text), []);
  assert.equal((await call('Artifact', { action: 'open', url: viewUrl })).text, `Shown in the "Agent" panel ("Vue personnalisée"): ${viewUrl}.`);
  assert.equal(calls.length, 0);
  const metadataPath = path.join(root, '.piecemaker', 'artifacts', 'items', 'vue-personnalisee', 'artifact.json');
  const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
  delete metadata.tag;
  fs.writeFileSync(metadataPath, JSON.stringify(metadata));
  assert.deepEqual(JSON.parse((await call('Artifact', { action: 'list' })).text), []);
  assert.equal((await call('Artifact', { url: viewUrl, file_path: 'view.html' })).error, true);
  assert.equal((await call('Artifact', { action: 'save_view', file_path: 'view.docx' })).error, true);

  const { createServer } = await import('./server.mjs');
  const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
  const { InMemoryTransport } = await import('@modelcontextprotocol/sdk/inMemory.js');
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await createServer({ root }).connect(serverSide);
  const other = new Client({ name: 'other', version: '0' });
  await other.connect(clientSide);
  const conflict = await other.callTool({ name: 'Artifact', arguments: { action: 'save_view', file_path: 'view.html' } });
  assert.match(conflict.content[0].text, /then call save_view again\.$/);
  const read = await other.callTool({ name: 'Artifact', arguments: { action: 'read', url: viewUrl } });
  assert.match(read.content[0].text, /<h1>v1<\/h1>/);
  const second = await other.callTool({ name: 'Artifact', arguments: { action: 'save_view', file_path: 'view.html', edits: [{ old_str: '<h1>v1</h1>', new_str: '<h1>v2</h1>' }] } });
  assert.notEqual(second.isError, true);
  assert.match(second.content[0].text, /version 2 of 2/);
  assert.match((await call('Artifact', { action: 'read', url: viewUrl, ver: 1 })).text, /<h1>v1<\/h1>/);
  assert.match((await call('Artifact', { action: 'read', url: viewUrl })).text, /<h1>v2<\/h1>/);
  assert.equal(JSON.parse(fs.readFileSync(metadataPath, 'utf8')).tag, 'agent-custom-view');
});

test('edits are all or nothing and saved to disk only when published', async () => {
  const { call, write, root } = await connect();
  write('page.html', PAGE);
  const failed = await call('Artifact', { file_path: 'page.html', edits: [{ old_str: '<h1>v1</h1>', new_str: 'x' }, { old_str: 'absent', new_str: 'y' }] });
  assert.equal(failed.error, true);
  assert.equal(failed.text, 'Invalid arguments. Edit 2: old_str is absent from the file. Nothing was changed or published. Read file_path and copy old_str exactly.');
  assert.equal(fs.readFileSync(path.join(root, 'page.html'), 'utf8'), PAGE);
  const ok = await call('Artifact', { file_path: 'page.html', edits: [{ old_str: '<h1>v1</h1>', new_str: '<h1>ok</h1>' }] });
  assert.equal(ok.error, false, ok.text);
  assert.match(fs.readFileSync(path.join(root, 'page.html'), 'utf8'), /<h1>ok<\/h1>/);
});

test('save_view identifies missing edit text', async () => {
  const { call, write } = await connect();
  write('view.html', PAGE);
  const result = await call('Artifact', { action: 'save_view', file_path: 'view.html', edits: [{ old_str: 'absent', new_str: 'example' }] });
  assert.match(result.text, /Read file_path and copy old_str exactly\.$/);
});

test('publish and save_view explain how to make a repeated edit unique', async () => {
  const { call, write } = await connect();
  write('page.html', '<p>Example</p><b>Example</b>');
  const input = { file_path: 'page.html', edits: [{ old_str: 'Example', new_str: 'Sample' }] };
  const message = 'Invalid arguments. Edit 1: old_str occurs 2 times; it must occur exactly once. Nothing was changed or published.';
  assert.equal((await call('Artifact', input)).text, message + ' Add more context to old_str so it is unique.');
  assert.equal((await call('Artifact', { ...input, action: 'save_view' })).text, message + ' Add more context to old_str so it is unique.');
});

test('publish and save_view explain where to find a missing file', async () => {
  const { call } = await connect();
  const file_path = 'missing.html';
  const message = 'not_found: "missing.html" does not exist or is not a file.';
  assert.equal((await call('Artifact', { file_path })).text, message + ' file_path is relative to the case folder.');
  assert.equal((await call('Artifact', { action: 'save_view', file_path })).text, message + ' file_path is relative to the case folder.');
});

test('publish accepts icon only on the first publish', async () => {
  const { call, write } = await connect();
  write('page.html', PAGE);
  const url = urlIn((await call('Artifact', { file_path: 'page.html', icon: 'chart' })).text);
  for (const icon of ['calendar', '']) {
    assert.deepEqual(await call('Artifact', { url, icon }), {
      error: true, text: 'Invalid arguments. icon: set only on the first publish. Remove it.',
    });
  }
  assert.match((await call('Artifact', { url })).text, /version 2 of 2/);
});

test('read, publish and delete suggest listing missing artifacts', async () => {
  const { call } = await connect();
  const url = 'piecemaker://artifact/example';
  assert.deepEqual(await call('Artifact', { url }), {
    error: true, text: `not_found: No artifact found at ${url}. Call artifacts.Artifact.list to see the artifact links.`,
  });
  assert.deepEqual(await call('Artifact', { action: 'read', url }), await call('Artifact', { url }));
  assert.deepEqual(await call('Artifact', { action: 'delete', url }), await call('Artifact', { url }));
});

test('publish and template read give the same list operation for a missing template', async () => {
  const { call } = await connect();
  const type_url = 'piecemaker://template/example-missing';
  const expected = { error: true, text: `not_found: no template ${type_url}. Call artifacts.ArtifactTemplates.list to see the templates.` };
  assert.deepEqual(await call('Artifact', { type_url }), expected);
  assert.deepEqual(await call('ArtifactTemplates', { action: 'read', type_url }), expected);
});

test('template read requires a link and distinguishes an empty path from an omitted path', async () => {
  const { call } = await connect();
  const read = (args) => call('ArtifactTemplates', { action: 'read', ...args });
  assert.deepEqual(await read({}), { error: true, text: 'Invalid arguments. type_url: required string.' });
  assert.deepEqual(await read({ type_url: '' }), { error: true, text: 'Invalid arguments. type_url: must not be empty.' });
  const type_url = 'piecemaker://template/chronologie';
  assert.deepEqual(await read({ type_url, path: '' }), { error: true, text: 'Invalid arguments. path: must not be empty.' });
  for (const file of [undefined, 'references/format.md']) {
    assert.deepEqual(await read({ type_url, path: file }), {
      error: false, text: fs.readFileSync(path.join(__dirname, 'templates/chronologie', file ?? 'index.html'), 'utf8'),
    });
  }
});

test('template read points to the file list for missing files and folders', async () => {
  const { call } = await connect();
  const type_url = 'piecemaker://template/chronologie';
  for (const path of ['missing.md', 'references']) {
    assert.deepEqual(await call('ArtifactTemplates', { action: 'read', type_url, path }), {
      error: true, text: `not_found: ${type_url} has no file "${path}". Call artifacts.ArtifactTemplates.list to see the files of this template.`,
    });
  }
});

test('template read points to the file list for paths outside the template', async () => {
  const { call } = await connect();
  assert.deepEqual(await call('ArtifactTemplates', { action: 'read', type_url: 'piecemaker://template/page', path: '../other.html' }), {
    error: true, text: 'Invalid arguments. "../other.html" is outside the template. Call artifacts.ArtifactTemplates.list to see the files of this template.',
  });
});

test('tracker instructions explain how to get the artifact URL before using it', async () => {
  const { call } = await connect();
  const type_url = 'piecemaker://template/tracker';
  const { text } = await call('ArtifactTemplates', { action: 'read', type_url, path: 'README.md' });
  const [instructions, example] = text.split('"url": "<artifact>"');
  assert.ok(example);
  assert.ok(instructions.includes('If the artifact does not exist, call `artifacts.Artifact.publish` with `{"type_url": "' + type_url + '"}`'));
  assert.match(instructions, /URL .*<artifact>/);
});

test('page instructions identify the viewport tag and the width of main', async () => {
  const { call } = await connect();
  const { text } = await call('ArtifactTemplates', { action: 'read', type_url: 'piecemaker://template/page', path: 'README.md' });
  assert.ok(text.includes('<meta name="viewport" content="width=device-width, initial-scale=1">'));
  assert.ok(text.includes('`max-width: 760px` on `main`'));
});

test('bundled template instructions use full operation names and JSON arguments', async () => {
  const { call } = await connect();
  const templates = JSON.parse((await call('ArtifactTemplates', { action: 'list' })).text);
  for (const { type_url, read_first, references } of templates) {
    for (const path of [...read_first, ...references]) {
      const result = await call('ArtifactTemplates', { action: 'read', type_url, path });
      assert.equal(result.error, false);
      assert.doesNotMatch(result.text, /\bArtifact(?:Templates|Data)? (?:read|run|publish|set|update)\b/);
      for (const [, args] of result.text.matchAll(/`artifacts\.\w+\.\w+` with `([^`]+)`/g)) JSON.parse(args);
    }
  }
});

test('Word publish names each rejected parameter', async () => {
  const { call } = await connect();
  const result = await call('Artifact', {
    file_path: 'example.docx', label: '', url: 'example', edits: [{ old_str: 'a', new_str: 'b' }],
    files: {}, type_url: 'example', capabilities: {}, force: false,
  });
  assert.deepEqual(result, { error: true, text: 'Invalid arguments. A .docx file_path takes only title, description, icon and pin. Remove: label, url, edits, files, type_url, capabilities, force.' });
});

test('Word publish reuses the linked document across sessions', async () => {
  const { call, write, root } = await connect();
  write('example.docx', 'Example');
  const first = await call('Artifact', { file_path: 'example.docx' });
  const other = await connect({ root });
  const repeat = await other.call('Artifact', { file_path: './example.docx' });
  assert.equal(repeat.text, first.text + '\nThis .docx file is already published. A Word artifact shows the file as it is: edit the file to change it.');
  assert.equal(JSON.parse((await call('Artifact', { action: 'list' })).text).length, 1);
});

test('publish names both supported file formats', async () => {
  const { call, write } = await connect();
  write('example.txt', 'Example');
  assert.deepEqual(await call('Artifact', { file_path: 'example.txt' }), {
    error: true, text: 'Invalid arguments. file_path: must be an .html page or a .docx document.',
  });
});

test('a publish to an artifact this session has not read is refused once, then accepted', async () => {
  const { call, write, root } = await connect();
  write('page.html', PAGE);
  const url = urlIn((await call('Artifact', { file_path: 'page.html' })).text);
  const { createServer } = await import('./server.mjs');
  const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
  const { InMemoryTransport } = await import('@modelcontextprotocol/sdk/inMemory.js');
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await createServer({ root }).connect(serverSide);
  const other = new Client({ name: 'other', version: '0' });
  await other.connect(clientSide);
  const refused = await other.callTool({ name: 'Artifact', arguments: { url, file_path: 'page.html' } });
  assert.equal(refused.isError, true);
  assert.equal(refused.content[0].text, `conflict: ${url} was not read or published in this session. Call artifacts.Artifact.read with this url to load version 1, then publish again.`);
  const accepted = await other.callTool({ name: 'Artifact', arguments: { url, file_path: 'page.html' } });
  assert.equal(accepted.isError, false, accepted.content[0].text);
  const stale = await call('Artifact', { url, file_path: 'page.html' });
  assert.equal(stale.error, true);
  assert.match(stale.text, /^conflict: .*changed since you read it.*$/);
});

test('files outside the case folder and reserved paths are refused', async () => {
  const { call, write } = await connect();
  write('page.html', PAGE);
  const file_path = path.resolve(os.tmpdir(), '..', 'example.html');
  const message = `permission_denied: "${file_path}" is outside the case folder.`;
  assert.equal((await call('Artifact', { file_path })).text, message + ' Give a path inside the case folder.');
  assert.equal((await call('Artifact', { action: 'save_view', file_path })).text, message + ' Give a path inside the case folder.');
  assert.match((await call('Artifact', { file_path: 'page.html', files: { '../x.js': 'page.html' } })).text, /not a valid published path/);
  assert.match((await call('Artifact', { file_path: 'page.html', files: { 'preflight.js': 'page.html' } })).text, /reserved/);
});

test('quickstart gives the full tool names when no template matches', async () => {
  const { call } = await connect();
  const quick = await call('Artifact', { action: 'quickstart', intent: 'design' });
  assert.equal(quick.text, `# Quickstart: design
Follow the skill creation-artifacts. It gives the page rules (title, colors, light and dark themes, phone width, no outside data) and the design steps.

## No template for this intent

Write one .html page in the case folder. Then call artifacts.Artifact.publish with {"file_path": "<path of the page>"}.

To see all the templates, call artifacts.ArtifactTemplates.list.`);
});

test('quickstart quotes template data and ends with the list call', async () => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'artifacts-home-'));
  const folder = path.join(home, 'artifacts-templates', 'exemple');
  fs.mkdirSync(folder, { recursive: true });
  const title = 'Plan "A"';
  const description = 'Étape 1\nÉtape "2"';
  fs.writeFileSync(path.join(folder, 'template.json'), JSON.stringify({ title, description, intent: 'design' }));
  fs.writeFileSync(path.join(folder, 'index.html'), PAGE);
  const { call } = await connect({ home });
  const quick = await call('Artifact', { action: 'quickstart', intent: 'design' });
  assert.equal(quick.text.split('\n').slice(3).join('\n'), `## Start from a template

- piecemaker://template/exemple (template title: ${JSON.stringify(title)}; description: ${JSON.stringify(description)}). Call artifacts.Artifact.publish with {"type_url": "piecemaker://template/exemple"}.

To see all the templates, call artifacts.ArtifactTemplates.list.`);
});

test('quickstart publishes a bundled template with type_url alone', async () => {
  const { call } = await connect();
  const quick = await call('Artifact', { action: 'quickstart', intent: 'other' });
  const hint = quick.text.split('\n').find((line) => line.startsWith('- piecemaker://template/tracker '));
  assert.ok(hint.endsWith('Call artifacts.Artifact.publish with {"type_url": "piecemaker://template/tracker"}.'));
  const created = await call('Artifact', { type_url: 'piecemaker://template/tracker' });
  assert.equal(created.error, false, created.text);
  assert.match(created.text, /Read first: README\.md/);
  const url = urlIn(created.text);
  assert.ok(created.text.includes(`\nTo fill it:
1. Call artifacts.Artifact.read with {"url": "${url}"} to get the page.
2. Write your version as an .html file in the case folder.
3. Call artifacts.Artifact.publish with {"url": "${url}", "file_path": "<path of your file>"}.
Follow the skill creation-artifacts.

## Read first: README.md`));
  const [summary] = JSON.parse((await call('Artifact', { action: 'list', type: 'piecemaker://template/tracker' })).text);
  assert.equal(summary.url, url);
  assert.deepEqual(summary.capabilities, { db: {} });
});

test('a session can publish an HTML file to the URL it just created from a template', async () => {
  const { call, write } = await connect();
  const created = await call('Artifact', { action: 'publish', type_url: 'piecemaker://template/page' });
  assert.equal(created.error, false, created.text);
  const url = urlIn(created.text);
  write('example.html', PAGE);
  const updated = await call('Artifact', { action: 'publish', url, file_path: 'example.html' });
  assert.equal(updated.error, false, updated.text);
  assert.equal(urlIn(updated.text), url);
  assert.match(updated.text, /version 2 of 2/);
});

test('a session can replace chronologie data without reading or changing the page', async () => {
  const { openArtifacts, idOf } = await import('./artifacts.mjs');
  const { call, write, root } = await connect();
  const created = await call('Artifact', { type_url: 'piecemaker://template/chronologie' });
  assert.equal(created.error, false, created.text);
  const url = urlIn(created.text);
  const data = 'window.CHRONOLOGIE = [];';
  write('example.js', data);
  const updated = await call('Artifact', { url, files: { 'data.js': 'example.js' } });
  assert.equal(updated.error, false, updated.text);
  const { versionFolder } = openArtifacts(root);
  const file = (version, name) => fs.readFileSync(path.join(versionFolder(idOf(url), version), name), 'utf8');
  assert.equal(file(2, 'index.html'), file(1, 'index.html'));
  assert.notEqual(file(1, 'data.js'), data);
  assert.equal(file(2, 'data.js'), data);
});

async function artifactData() {
  const { call, write, root } = await connect();
  write('page.html', PAGE);
  const url = urlIn((await call('Artifact', { file_path: 'page.html' })).text);
  const request = (args) => call('ArtifactData', { action: 'set', url, collection: 'items', doc_id: 'a', ...args });
  return { request, write, root };
}

test('ArtifactData.update merges fields from data or a file and returns path and version', async () => {
  const { request, write } = await artifactData();
  const update = { action: 'update', if_version: 1, data: { meta: { x: 2, old: { __delete__: true } }, tags: ['c'] } };
  assert.match((await request(update)).text, /not found.*artifacts.ArtifactData.set/);
  await request({ data: { meta: { x: 1, keep: true, old: 1 }, tags: ['a', 'b'] } });
  assert.deepEqual(JSON.parse((await request(update)).text), { path: 'items/a', version: 2 });
  write('patch.json', '{"done":true}');
  assert.deepEqual(JSON.parse((await request({ action: 'update', if_version: 2, file_path: 'patch.json' })).text), { path: 'items/a', version: 3 });
  assert.deepEqual(JSON.parse((await request({ action: 'get' })).text).data, { meta: { x: 2, keep: true }, tags: ['c'], done: true });
});

test('ArtifactData.set returns the entire replacement and removes omitted fields', async () => {
  const { request } = await artifactData();
  await request({ data: { a: 1, b: 2 } });
  const result = JSON.parse((await request({ data: { a: 3 }, if_version: 1 })).text);
  assert.deepEqual(result, JSON.parse((await request({ action: 'get' })).text));
  assert.deepEqual(result.data, { a: 3 });
  assert.equal(result.version, 2);
  assert.ok(result.updatedAt);
});

test('ArtifactData.set requires exactly one source and reports file errors without paths', async () => {
  const { request, write, root } = await artifactData();
  assert.equal((await request({})).text, 'Invalid arguments. data: required. Pass data or file_path.');
  assert.equal((await request({ data: {}, file_path: 'fields.json' })).text, 'Invalid arguments. file_path: pass data or file_path, not both.');
  const file_path = path.join(root, 'fields.json');
  for (const [content, message] of [['{', 'invalid JSON.'], ['[]', 'expected a JSON object.'], ['null', 'expected a JSON object.']]) {
    if (content) write('fields.json', content);
    assert.deepEqual(await request({ file_path }), { error: true, text: `Invalid arguments. file_path: ${message}` });
  }
  write('fields.json', '{"a":1}');
  assert.deepEqual(JSON.parse((await request({ file_path })).text).data, { a: 1 });
});

test('ArtifactData.set explains source file errors without disclosing absolute paths', async () => {
  const { request, root, write } = await artifactData();
  write('files/data.json', '{}');
  fs.symlinkSync('data.json', path.join(root, 'files/link.json'));
  for (const file_path of ['../../x.json', path.resolve(root, '../../x.json')]) {
    assert.equal((await request({ file_path })).text, 'Invalid arguments. file_path: the path is outside the case folder. Give a path inside the case folder.');
  }
  for (const file_path of [root, path.join(root, 'missing.json')]) {
    assert.equal((await request({ file_path })).text, 'Invalid arguments. file_path: the path does not exist or is not a file. Give a file path relative to the case folder.');
  }
  assert.equal((await request({ file_path: 'files/link.json' })).text, 'Invalid arguments. file_path: the file is a symbolic link. Give the path to the file.');
});

test('ArtifactData update rejects a root delete marker directly and in a batch', async () => {
  const { request } = await artifactData();
  await request({ data: { x: 1 } });
  const patch = { if_version: 1, data: { __delete__: true } };
  const message = 'Use artifacts.ArtifactData.delete to delete the document.';
  assert.ok((await request({ action: 'update', ...patch })).text.endsWith(message));
  const writes = [{ op: 'update', collection: 'items', doc_id: 'a', ...patch }];
  const batch = await request({ action: 'batch', writes });
  assert.ok(batch.text.startsWith('Invalid arguments. writes[0].data: ') && batch.text.endsWith(message), batch.text);
});

test('ArtifactData set rejects mixed delete markers directly and in a batch', async () => {
  const { request } = await artifactData();
  const data = { text: 'x', __delete__: true };
  const message = 'set rejects {"__delete__": true}. Use artifacts.ArtifactData.update to remove a field.';
  assert.equal((await request({ data })).text, `Invalid arguments. data: ${message}`);
  const writes = [{ op: 'set', collection: 'items', doc_id: 'a', data: { a: data } }];
  const batch = await request({ action: 'batch', writes });
  assert.equal(batch.text, `Invalid arguments. writes[0].data.a: ${message}`);
});

test('ArtifactData writes report versions and name the artifact tools', async () => {
  const { request } = await artifactData();
  const data = { a: 1 };
  assert.equal((await request({ data, if_version: 1 })).text, 'Document "a" not found in collection "items". Omit if_version to create it.');
  assert.equal((await request({ data: { a: { __delete__: true } } })).text, 'Invalid arguments. data.a: set rejects {"__delete__": true}. Use artifacts.ArtifactData.update to remove a field.');
  await request({ data });
  assert.match((await request({ data })).text, /^Invalid arguments. if_version: required.*artifacts.ArtifactData.get/);
  await request({ data, if_version: 1 });
  assert.match((await request({ data, if_version: 1 })).text, /^Version conflict.*version 2, not 1.*artifacts.ArtifactData.get/);
  assert.match((await request({ action: 'delete', doc_id: 'b', if_version: 1 })).text, /Call artifacts.ArtifactData.list/);
  assert.match((await request({ action: 'str_replace', field: 'a', old_str: 'x', new_str: 'y', if_version: 2 })).text, /Use artifacts.ArtifactData.update/);
  const writes = [{ op: 'set', collection: 'items', doc_id: 'a', data, if_version: 1 }];
  assert.match((await request({ action: 'batch', writes })).text, /^Version conflict.*writes\[0\].*artifacts.ArtifactData.get.*whole batch/);
});

test('ArtifactData.set suggests listing artifacts for an unknown link', async () => {
  const { request } = await artifactData();
  assert.match((await request({ url: 'piecemaker://artifact/absent-000000', data: {} })).text, /Call artifacts.Artifact.list to see the artifact links./);
});

test('ArtifactData keeps a versioned database per artifact', async () => {
  const { call, write } = await connect();
  write('page.html', PAGE);
  const url = urlIn((await call('Artifact', { file_path: 'page.html' })).text);
  const set = JSON.parse((await call('ArtifactData', { action: 'set', url, collection: 'items', doc_id: 'kbis', data: { text: 'Kbis', done: false } })).text);
  assert.equal(set.version, 1);
  assert.match((await call('ArtifactData', { action: 'update', url, collection: 'items', doc_id: 'kbis', data: { done: true } })).text, /if_version: required.*artifacts.ArtifactData.get/);
  assert.equal(JSON.parse((await call('ArtifactData', { action: 'update', url, collection: 'items', doc_id: 'kbis', data: { done: true }, if_version: 1 })).text).version, 2);
  const query = JSON.parse((await call('ArtifactData', { action: 'query', url, collection: 'items', query: { where: [['done', '==', true]] } })).text);
  assert.equal(query.documents[0].data.text, 'Kbis');
  assert.match((await call('ArtifactData', { action: 'get', url: 'piecemaker://artifact/absent-000000', collection: 'items', doc_id: 'kbis' })).text, /No artifact found at/);
});

test('ArtifactComments.annotate points to the artifact list for an unknown artifact', async () => {
  const { call } = await connect();
  assert.deepEqual(await call('ArtifactComments', { action: 'annotate', url: 'piecemaker://artifact/missing' }), {
    error: true, text: 'not_found: No artifact found at piecemaker://artifact/missing. Call artifacts.Artifact.list to see the artifact links.',
  });
});

for (const source of ['example.docx', 'example.pdf', 'custom view']) {
  test(`ArtifactComments.annotate rejects ${source} before display`, async () => {
    const { call, write, calls } = await connect();
    let url;
    if (source === 'custom view') {
      write('page.html', PAGE);
      url = urlIn((await call('Artifact', { action: 'save_view', file_path: 'page.html' })).text);
    } else {
      write(source, 'Example');
      write('.piecemaker/artifacts/items/example/artifact.json', JSON.stringify({ id: 'example', document: source }));
      url = 'piecemaker://artifact/example';
    }
    assert.deepEqual(await call('ArtifactComments', { action: 'annotate', url }), {
      error: true, text: 'This artifact has no comments pane. Call artifacts.Artifact.open to show it.',
    });
    assert.deepEqual(calls, []);
  });
}

test('ArtifactComments opens the requested version and reads and answers saved review threads', async () => {
  const { call, write, calls, root } = await connect();
  write('page.html', PAGE);
  const url = urlIn((await call('Artifact', { file_path: 'page.html' })).text);
  const id = url.split('/').pop();
  write('page.html', PAGE.replace('v1', 'v2'));
  await call('Artifact', { url, file_path: 'page.html' });

  const annotate = await call('ArtifactComments', { action: 'annotate', url, ver: 1 });
  assert.deepEqual(annotate, {
    error: false, text: `Comments pane opened for ${url} (version 1). After the lawyer comments, call artifacts.ArtifactComments.read to read the feedback.`,
  });
  assert.deepEqual(calls[0].slice(0, 4), ['tab', 'afficher', 'artifacts', `${id}@v1`]);
  assert.equal((await call('ArtifactComments', { action: 'annotate', url, ver: 99 })).error, true);
  assert.equal(calls.length, 1);
  assert.deepEqual(JSON.parse((await call('ArtifactComments', { action: 'read', url })).text), []);

  const { openArtifactReviews } = await import('./reviews.mjs');
  const native = openArtifactReviews(root);
  const passage = { quote: 'v1', start: 0, before: '', after: '' };
  const annotation = await native.comment(id, { text: 'Préciser la date.', anchor: { version: 1, passage } });
  await native.decide(id, { version: 1, decision: 'changes_requested', text: 'Vérifier la chronologie.' });
  await native.decide(id, { version: 2, decision: 'approved' });

  const threads = JSON.parse((await call('ArtifactComments', { action: 'read', url })).text);
  assert.deepEqual(threads.map(({ anchor }) => anchor.version), [1, 1, 2]);
  assert.deepEqual(threads[0].anchor.passage, passage);
  assert.equal(threads[1].anchor.decision, 'changes_requested');
  assert.equal(threads[1].messages[0].text, 'Vérifier la chronologie.');
  assert.equal(threads[2].anchor.decision, 'approved');
  const selected = await call('ArtifactComments', { action: 'read', url, thread_id: threads[1].id });
  assert.deepEqual(JSON.parse(selected.text), [threads[1]]);
  await call('ArtifactComments', { action: 'reply', url, thread_id: annotation.id, text: 'Ajoutée.' });
  await call('ArtifactComments', { action: 'resolve', url, thread_id: annotation.id });
  const [resolved] = JSON.parse((await call('ArtifactComments', { action: 'read', url, thread_id: annotation.id })).text);
  assert.equal(resolved.resolved, true);
  assert.equal(resolved.messages[1].text, 'Ajoutée.');
});

test('ArtifactComments.reply names text for white space and oversized UTF-8 input', async () => {
  const { call, write } = await connect();
  write('page.html', PAGE);
  const url = urlIn((await call('Artifact', { file_path: 'page.html' })).text);
  const reply = (text) => call('ArtifactComments', { action: 'reply', url, thread_id: 'missing', text });
  assert.deepEqual(await reply(' \t\n'), {
    error: true, text: 'Invalid arguments. text: must contain a character that is not a space, tab or line break.',
  });
  assert.deepEqual(await reply('é'.repeat(2048) + 'x'), {
    error: true, text: 'Invalid arguments. text: must be at most 4096 bytes.',
  });
});

for (const args of [{ action: 'read', thread_id: 'missing' }, { action: 'reply', thread_id: 'missing', text: 'Done.' }, { action: 'resolve', thread_id: 'missing' }]) {
  test(`ArtifactComments.${args.action} distinguishes a missing thread from an empty review`, async () => {
    const { call, write, root } = await connect();
    write('page.html', PAGE);
    const url = urlIn((await call('Artifact', { file_path: 'page.html' })).text);
    const request = () => call('ArtifactComments', { ...args, url });
    assert.deepEqual(await request(), {
      error: true,
      text: `Comment thread "missing" not found in ${url}. This artifact has no comment threads.`,
    });
    const { openArtifactReviews } = await import('./reviews.mjs');
    await openArtifactReviews(root).comment(url.split('/').pop(), { text: 'Check the date.', anchor: { version: 1 } });
    assert.deepEqual(await request(), {
      error: true,
      text: `Comment thread "missing" not found in ${url}. Call artifacts.ArtifactComments.read with only url to see the thread ids.`,
    });
  });

  test(`ArtifactComments.${args.action} points to the artifact list for an unknown artifact`, async () => {
    const { call } = await connect();
    const result = await call('ArtifactComments', { ...args, url: 'piecemaker://artifact/missing' });
    assert.equal(result.error, true);
    assert.ok(result.text.endsWith(' Call artifacts.Artifact.list to see the artifact links.'), result.text);
  });
}

test('ArtifactComments recovers older completed reviews once, using files within the case', async () => {
  const { call, write } = await connect();
  write('page.html', PAGE);
  const url = urlIn((await call('Artifact', { file_path: 'page.html' })).text);
  const folder = `.piecemaker/artifacts/reviews/${url.split('/').pop()}`;
  write(`${folder}/previous.review.json`, JSON.stringify({ version: 1, result_file: '/old-location/result.json' }));
  write(`${folder}/previous.result.json`, JSON.stringify({ decision: 'annotated', feedback: 'Revoir la date.' }));
  write(`${folder}/dismissed.review.json`, JSON.stringify({ version: 1 }));
  write(`${folder}/dismissed.result.json`, JSON.stringify({ decision: 'dismissed' }));
  const first = JSON.parse((await call('ArtifactComments', { action: 'read', url })).text);
  assert.equal(first.length, 1);
  assert.equal(first[0].anchor.decision, 'changes_requested');
  assert.equal(first[0].messages[0].text, 'Revoir la date.');
  assert.deepEqual(JSON.parse((await call('ArtifactComments', { action: 'read', url })).text), first);
});

test('delete rejects file names, empty paths and unknown asset ids without removing the artifact', async () => {
  const { call, write } = await connect();
  write('page.html', PAGE);
  const url = urlIn((await call('Artifact', { file_path: 'page.html' })).text);
  assert.deepEqual(await call('Artifact', { action: 'delete', url, path: '' }), {
    error: true, text: 'Invalid arguments. path: must not be empty.',
  });
  assert.deepEqual(await call('Artifact', { action: 'delete', url, path: 'data.json' }), {
    error: true, text: 'Invalid arguments. path: must be an asset id (32 hex characters) from artifacts.Artifact.list scope assets. To remove a published file, call artifacts.Artifact.read with this url. In the same session, call artifacts.Artifact.publish with files {"<path>": null}.',
  });
  const id = 'a'.repeat(32);
  assert.deepEqual(await call('Artifact', { action: 'delete', url, path: id }), {
    error: true, text: `not_found: No asset ${id}. Call artifacts.Artifact.list with scope assets to see the asset ids.`,
  });
});

test('delete by asset id keeps the source file and the artifact', async () => {
  const { call, write, root } = await connect();
  write('page.html', PAGE);
  write('data.json', '{}');
  const url = urlIn((await call('Artifact', { file_path: 'page.html' })).text);
  const [{ id }] = JSON.parse((await call('Artifact', { action: 'publish', url, asset: true, file_path: 'data.json' })).text);
  assert.deepEqual(JSON.parse((await call('Artifact', { action: 'delete', url, path: id })).text), {
    url, deleted_asset: id, note: 'The source file in the case folder is kept.',
  });
  assert.equal(fs.readFileSync(path.join(root, 'data.json'), 'utf8'), '{}');
  assert.deepEqual(JSON.parse((await call('Artifact', { action: 'list', url, scope: 'assets' })).text), []);
});

test('pin explains both accepted url formats for a malformed link', async () => {
  const { call } = await connect();
  assert.deepEqual(await call('Artifact', { action: 'pin', url: 'piecemaker://artifact/example/other' }), {
    error: true, text: 'Invalid arguments. url: must be an artifact link (piecemaker://artifact/<id>) or an artifact id. Call artifacts.Artifact.list to see the artifact links.',
  });
});

for (const action of ['open', 'pin']) {
  test(`${action} gives the next step for a missing view or artifact`, async () => {
    const { call } = await connect();
    const request = (url) => call('Artifact', { action, url });
    assert.deepEqual(await request('piecemaker://artifact/vue-personnalisee'), {
      error: true, text: 'not_found: The custom view does not exist yet. If the lawyer asks for one, create it with artifacts.Artifact.save_view.',
    });
    assert.deepEqual(await request('piecemaker://artifact/example'), {
      error: true, text: 'not_found: No artifact found at piecemaker://artifact/example. Call artifacts.Artifact.list to see the artifact links.',
    });
  });
}

test('unpin suggests list only for a missing regular artifact', async () => {
  const { call } = await connect();
  const request = (url) => call('Artifact', { action: 'unpin', url });
  assert.deepEqual(await request('piecemaker://artifact/example'), {
    error: true, text: 'not_found: No artifact found at piecemaker://artifact/example. Call artifacts.Artifact.list to see the artifact links.',
  });
  assert.deepEqual(await request('piecemaker://artifact/vue-personnalisee'), {
    error: true, text: 'not_found: The custom view does not exist yet.',
  });
});

test('open reports an unconfirmed display without CLI output', async () => {
  const { call, write } = await connect({ pmResult: { code: 1, stderr: 'Affichage non confirmé.' } });
  write('page.html', PAGE);
  const url = urlIn((await call('Artifact', { file_path: 'page.html' })).text);
  const expected = {
    error: true, text: `not_confirmed: The PieceMaker app did not confirm the display of ${url}. No app window is open on this case. Ask the lawyer to open the case in the app. Then call again.`,
  };
  assert.deepEqual(await call('Artifact', { action: 'open', url }), expected);
  assert.deepEqual(await call('ArtifactComments', { action: 'annotate', url }), expected);
});

test('open shows the Artifacts tab on the artifact, pin and delete', async () => {
  const { call, write, calls, root } = await connect();
  write('page.html', PAGE);
  const url = urlIn((await call('Artifact', { file_path: 'page.html' })).text);
  const id = url.split('/').pop();
  assert.deepEqual(await call('Artifact', { action: 'open', url }), { error: false, text: `Shown in the Artifacts tab: ${url}.` });
  assert.deepEqual(calls[0].slice(0, 4), ['tab', 'afficher', 'artifacts', id]);
  assert.equal(JSON.parse((await call('Artifact', { action: 'pin', url })).text).pinned, true);
  assert.equal(JSON.parse((await call('Artifact', { action: 'list', scope: 'pinned' })).text).length, 1);
  assert.deepEqual(JSON.parse((await call('Artifact', { action: 'delete', url })).text), {
    url, deleted: true, note: 'The source file in the case folder is kept.',
  });
  assert.equal(fs.readFileSync(path.join(root, 'page.html'), 'utf8'), PAGE);
  assert.deepEqual(JSON.parse((await call('Artifact', { action: 'list' })).text), []);
});

test('ArtifactTemplates list ignores case and accents and requires every word', async () => {
  const { call } = await connect();
  const list = async (query) => JSON.parse((await call('ArtifactTemplates', { action: 'list', query })).text);
  assert.deepEqual((await list('presentation DIAPORÁMA')).map((item) => item.title), ['Présentation']);
  assert.deepEqual(await list('presentation xyzmissing'), []);
});

test('ArtifactTemplates status keeps the first space in an unstaged change', async () => {
  const { call } = await connect();
  const status = async () => JSON.parse((await call('ArtifactTemplates', { action: 'status' })).text);
  const { clone, commits_to_push } = await status();
  assert.deepEqual(commits_to_push, []);
  execFileSync('git', ['init', '-q', '-b', 'main', clone]);
  const file = path.join(clone, 'README.md');
  fs.writeFileSync(file, 'Page');
  execFileSync('git', ['add', 'README.md'], { cwd: clone });
  execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.org', 'commit', '-qm', 'Initial'], { cwd: clone });
  fs.writeFileSync(file, 'Updated page');
  const result = await status();
  assert.deepEqual(result.local_changes, [' M README.md']);
  assert.equal(result.commits_to_push, null);
});

async function syncFixture(t) {
  const { openTemplates } = await import('./templates.mjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'templates-sync-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const home = path.join(root, 'home');
  const git = (cwd, ...args) => execFileSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.org', ...args], { cwd, encoding: 'utf8' }).trim();
  const repository = path.join(root, 'source');
  git(root, 'init', '-q', '-b', 'main', repository);
  git(repository, 'commit', '-qm', 'Initial', '--allow-empty');
  git(repository, 'branch', 'other');
  const templates = openTemplates({ home, env: {} });
  await templates.sync({ repository, branch: undefined });
  return { home, repository, git, templates, clone: templates.clone };
}

test('ArtifactTemplates sync updates a rewritten origin without replacing the copy', async (t) => {
  const { repository, git, templates, clone } = await syncFixture(t);
  git(clone, 'config', '--local', `url.file://${repository}.insteadOf`, repository);
  assert.notEqual(git(clone, 'remote', 'get-url', 'origin'), repository);
  fs.writeFileSync(path.join(clone, 'draft'), 'Draft');
  git(repository, 'commit', '-qm', 'Update', '--allow-empty');
  const result = await templates.sync({});
  assert.match(result.head, /Update$/);
  assert.deepEqual(result.local_changes, ['?? draft']);
});

test('ArtifactTemplates sync replaces origin for both pull and push', async (t) => {
  const { home, repository, git, templates, clone } = await syncFixture(t);
  const target = path.join(home, 'target');
  git(home, 'clone', '-q', repository, target);
  git(target, 'commit', '-qm', 'Target', '--allow-empty');
  const result = await templates.sync({ repository: target });
  assert.match(result.head, /Target$/);
  assert.equal(git(clone, 'remote', 'get-url', 'origin'), target);
  assert.equal(git(clone, 'remote', 'get-url', '--push', 'origin'), target);
  assert.equal((await templates.sync({})).repository, target);
});

test('ArtifactTemplates sync changes only the branch and keeps it', async (t) => {
  const { git, templates, clone } = await syncFixture(t);
  await templates.sync({ repository: undefined, branch: 'other' });
  assert.equal(git(clone, 'branch', '--show-current'), 'other');
  assert.equal((await templates.sync({})).branch, 'other');
});

test('ArtifactTemplates sync keeps the copy and settings after a failed clone', async (t) => {
  const { home, repository, git, templates } = await syncFixture(t);
  const before = await templates.status();
  const files = fs.readdirSync(home);
  await assert.rejects(templates.sync({ repository: path.join(home, 'missing') }), /Cannot clone/);
  await assert.rejects(templates.sync({ branch: 'missing' }), (error) => {
    assert.ok(error.message.startsWith(`Cannot clone branch "missing" of ${repository}.`));
    assert.doesNotMatch(error.message, /Cloning into|artifacts-templates-/);
    return true;
  });
  assert.deepEqual(fs.readdirSync(home), files);
  assert.deepEqual(await templates.status(), before);
  git(repository, 'commit', '-qm', 'Update', '--allow-empty');
  assert.match((await templates.sync({})).head, /Update$/);
});

for (const [key, variable] of [['repository', 'PIECEMAKER_ARTIFACT_TEMPLATES_REPO'], ['branch', 'PIECEMAKER_ARTIFACT_TEMPLATES_BRANCH']]) {
  test(`ArtifactTemplates sync validates ${key} before Git`, async () => {
    const { openTemplates } = await import('./templates.mjs');
    const templates = openTemplates({ env: { [variable]: 'fixed' }, git: () => assert.fail('Unexpected Git call') });
    await assert.rejects(templates.sync({ [key]: '--no-such-option' }), /must not start/);
    await assert.rejects(templates.sync({ [key]: '' }), /must not be empty/);
    await assert.rejects(templates.sync({ [key]: 'different' }), { message: `The environment variable ${variable} sets ${key}. Omit the ${key} parameter.` });
  });
}

test('ArtifactTemplates sync keeps uncommitted changes', async (t) => {
  const { templates, clone } = await syncFixture(t);
  const file = path.join(clone, 'draft');
  fs.writeFileSync(file, 'Draft');
  await assert.rejects(templates.sync({ branch: 'other' }), /would replace the local copy.*current repository and branch stay in use.*lawyer must decide.*local changes/);
  assert.equal(fs.readFileSync(file, 'utf8'), 'Draft');
});

test('ArtifactTemplates sync checks commits against the current branch', async (t) => {
  const { templates, clone, git } = await syncFixture(t);
  git(clone, 'commit', '-qm', 'Draft', '--allow-empty');
  git(clone, 'update-ref', 'refs/remotes/origin/other', 'HEAD');
  await assert.rejects(templates.sync({ branch: 'other' }), /would replace the local copy.*current repository and branch stay in use.*lawyer must decide.*commits to push.*artifacts\.ArtifactTemplates\.push.*only when the lawyer asks/);
  git(clone, 'update-ref', '-d', 'refs/remotes/origin/main');
  await assert.rejects(templates.sync({ branch: 'other' }), /would replace the local copy.*current repository and branch stay in use.*cannot check for commits to push.*lawyer must decide/);
  assert.match((await templates.status()).head, /Draft$/);
});

test('ArtifactTemplates sync reports divergence without Git advice', async (t) => {
  const { templates, clone, git, repository } = await syncFixture(t);
  git(clone, 'commit', '-qm', 'Local', '--allow-empty');
  git(repository, 'commit', '-qm', 'Remote', '--allow-empty');
  await assert.rejects(templates.sync({}), (error) => {
    assert.match(error.message, /commits that the remote does not have. No files changed. The lawyer must decide/);
    assert.match(error.message, /fast-forward/i);
    assert.doesNotMatch(error.message, /hint:|git merge|git rebase/i);
    return true;
  });
  assert.match((await templates.status()).head, /Local$/);
});

test('ArtifactTemplates syncs the repository, which wins over the bundled templates, and saves an artifact', async () => {
  const remote = fs.mkdtempSync(path.join(os.tmpdir(), 'artifacts-remote-'));
  const git = (args, cwd) => execFileSync('git', args, { cwd, stdio: 'pipe', env: { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@t', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@t' } });
  git(['init', '-q', '-b', 'main'], remote);
  fs.mkdirSync(path.join(remote, 'page'));
  fs.writeFileSync(path.join(remote, 'page', 'template.json'), JSON.stringify({ title: 'Page du cabinet', intent: 'other' }));
  fs.writeFileSync(path.join(remote, 'page', 'index.html'), PAGE);
  git(['add', '.'], remote);
  git(['commit', '-q', '-m', 'init'], remote);
  git(['config', 'receive.denyCurrentBranch', 'ignore'], remote);
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'artifacts-home-'));
  process.env.GIT_AUTHOR_NAME = process.env.GIT_COMMITTER_NAME = 't';
  process.env.GIT_AUTHOR_EMAIL = process.env.GIT_COMMITTER_EMAIL = 't@t';
  const { call, write } = await connect({ home });
  const synced = JSON.parse((await call('ArtifactTemplates', { action: 'sync', repository: remote })).text);
  assert.equal(synced.cloned, true);
  assert.deepEqual(synced.commits_to_push, []);
  const page = JSON.parse((await call('ArtifactTemplates', { action: 'list', query: 'cabinet' })).text);
  assert.deepEqual(page.map((template) => [template.name, template.source]), [['page', 'repository']]);
  write('page.html', PAGE);
  const url = urlIn((await call('Artifact', { file_path: 'page.html' })).text);
  const saved = JSON.parse((await call('ArtifactTemplates', { action: 'save', url, name: 'chronologie', intent: 'other', readme: '# Chronologie\n' })).text);
  assert.equal(saved.type_url, 'piecemaker://template/chronologie');
  assert.equal(saved.committed, true);
  const status = JSON.parse((await call('ArtifactTemplates', { action: 'status' })).text);
  assert.deepEqual(status.local_changes, []);
  assert.match(status.head, /^[a-f0-9]+ \d{4}-\d{2}-\d{2} template chronologie$/);
  assert.deepEqual(status.commits_to_push, [status.head]);
});

async function pushFixture(t) {
  const { home, git, repository: source, clone, templates } = await syncFixture(t);
  const repository = path.join(home, 'remote.git');
  git(home, 'clone', '-q', '--bare', source, repository);
  await templates.sync({ repository });
  return { home, git, repository, clone, templates, source };
}

test('push rejects parameters before it checks for a local copy', async (t) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'templates-push-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const { call } = await connect({ root, home: root });
  for (const key of ['branch', 'name']) {
    assert.deepEqual(await call('ArtifactTemplates', { action: 'push', [key]: 'demo' }), {
      error: true, text: `Invalid arguments. Unknown parameter: ${key}. This tool takes no parameters. Call it with {}.`,
    });
  }
  assert.deepEqual(await call('ArtifactTemplates', { action: 'push' }), {
    error: true, text: 'failed_precondition: There is no local copy. Call artifacts.ArtifactTemplates.sync first.',
  });
});

test('push reports no commits when the branch is up to date', async (t) => {
  const { templates, repository } = await pushFixture(t);
  const result = await templates.push();
  assert.deepEqual(result, { pushed: false, repository, branch: 'main', commits: [], local_changes: [], output: result.output });
});

test('push lists only the commits sent and reports the changes left behind', async (t) => {
  const { templates, clone, git, repository } = await pushFixture(t);
  git(clone, 'commit', '-qm', 'First', '--allow-empty');
  git(clone, 'commit', '-qm', 'Second', '--allow-empty');
  fs.writeFileSync(path.join(clone, 'draft'), 'Draft');
  const before = await templates.status();
  const result = await templates.push();
  assert.equal(result.pushed, true);
  assert.deepEqual(result.commits, before.commits_to_push);
  assert.deepEqual(result.local_changes, ['?? draft']);
  assert.equal(git(repository, 'rev-parse', 'main'), git(clone, 'rev-parse', 'HEAD'));
  assert.deepEqual((await templates.push()).local_changes, ['?? draft']);
});

test('push creates a missing remote branch', async (t) => {
  const { home, clone, git, repository } = await pushFixture(t);
  const { openTemplates } = await import('./templates.mjs');
  const templates = openTemplates({ home, env: { PIECEMAKER_ARTIFACT_TEMPLATES_BRANCH: 'demo' } });
  const result = await templates.push();
  assert.equal(result.pushed, true);
  assert.deepEqual(result.commits, [(await templates.status()).head]);
  assert.equal(git(repository, 'rev-parse', 'demo'), git(clone, 'rev-parse', 'HEAD'));
});

test('push refuses a different origin before sending commits', async (t) => {
  const { templates, clone, git, repository } = await pushFixture(t);
  git(clone, 'remote', 'set-url', 'origin', repository + '-missing');
  await assert.rejects(templates.push(), { code: 'failed_precondition', message: /Call artifacts\.ArtifactTemplates\.sync first/ });
});

test('push leaves divergent commits for the lawyer to review', async (t) => {
  const { templates, clone, git, repository, source } = await pushFixture(t);
  git(clone, 'commit', '-qm', 'Local', '--allow-empty');
  git(source, 'commit', '-qm', 'Remote', '--allow-empty');
  git(source, 'push', '-q', repository, 'main');
  await assert.rejects(templates.push(), {
    message: 'The remote has commits that the local copy does not have. Nothing was sent. The lawyer must decide what to do.',
  });
  assert.equal(git(repository, 'rev-parse', 'main'), git(source, 'rev-parse', 'HEAD'));
});

test('push reports the Git cause without hints', async (t) => {
  const { templates, clone, git, repository } = await pushFixture(t);
  fs.writeFileSync(path.join(clone, '.git', 'hooks', 'pre-push'), '#!/bin/sh\necho "hint: retry" >&2\necho "Test refusal" >&2\nexit 1\n', { mode: 0o755 });
  git(clone, 'commit', '-qm', 'Local', '--allow-empty');
  await assert.rejects(templates.push(), { code: 'unavailable', message: `Cannot send to ${repository}. Nothing was sent.\nTest refusal` });
});

test('save validates its own parameters and names the sync operation', async () => {
  const { call, write } = await connect();
  const save = (args) => call('ArtifactTemplates', { action: 'save', ...args });
  assert.equal((await save({})).text, 'Invalid arguments. url: required string.');
  assert.equal((await save({ url: 'example' })).text, 'Invalid arguments. name: required string.');
  write('demo.html', PAGE);
  const url = urlIn((await call('Artifact', { file_path: 'demo.html' })).text);
  for (const key of ['url', 'title', 'description', 'readme']) {
    assert.equal((await save({ url, name: 'demo', [key]: '' })).text, `Invalid arguments. ${key}: must not be empty.`);
  }
  assert.match((await save({ url, name: 'demo', script: 'build' })).text, /Unknown parameter: script/);
  assert.equal((await save({ url, name: '1demo' })).text, 'Invalid arguments. name: Use 2 to 64 characters. Start with a lowercase letter. Then use lowercase letters, digits or "-".');
  assert.match((await save({ url, name: 'demo' })).text, /Call artifacts\.ArtifactTemplates\.sync first\./);
});

test('save refuses a document before it creates a folder', async (t) => {
  const { home, clone } = await syncFixture(t);
  const { call, write } = await connect({ home, root: path.join(home, 'case') });
  write('example.docx', 'Example');
  const url = urlIn((await call('Artifact', { file_path: 'example.docx' })).text);
  assert.deepEqual(await call('ArtifactTemplates', { action: 'save', url, name: 'demo' }), {
    error: true, text: '"example.docx" is a document. Only a page can become a template. Call artifacts.Artifact.list to find an HTML page.',
  });
  assert.equal(fs.existsSync(path.join(clone, 'demo')), false);
});

async function saveFixture(t) {
  const { home, git, clone } = await syncFixture(t);
  git(clone, 'config', 'user.name', 'Test');
  git(clone, 'config', 'user.email', 'test@example.org');
  const { call, write } = await connect({ home, root: path.join(home, 'case') });
  write('demo.html', PAGE);
  const url = urlIn((await call('Artifact', { file_path: 'demo.html', description: 'Example' })).text);
  const save = (args = {}) => call('ArtifactTemplates', { action: 'save', url, name: 'demo', ...args });
  return { clone, git, save };
}

test('save keeps omitted fields and other files when it updates a repository template', async (t) => {
  const { clone, save } = await saveFixture(t);
  const first = JSON.parse((await save()).text);
  assert.equal(first.replaced, null);
  assert.equal(first.title, 'Chronologie du litige');
  assert.equal(first.description, 'Example');
  assert.equal(first.intent, 'other');
  const folder = path.join(clone, 'demo');
  const manifest = path.join(folder, 'template.json');
  const data = {
    title: 'Title', description: 'Details', intent: 'design', icon: 'book', capabilities: { db: {} },
    read_first: ['notes.md'], data_files: ['data.json'], references: ['notes.md'], scripts: [{ name: 'build', file: 'build.py' }],
  };
  fs.writeFileSync(manifest, JSON.stringify(data));
  fs.writeFileSync(path.join(folder, 'notes.md'), 'Notes');
  const result = JSON.parse((await save()).text);
  assert.equal(result.replaced, 'repository');
  assert.deepEqual(JSON.parse(fs.readFileSync(manifest, 'utf8')), { ...data, entry: 'index.html' });
  assert.equal(fs.readFileSync(path.join(folder, 'notes.md'), 'utf8'), 'Notes');
});

test('save leaves unrelated changes staged', async (t) => {
  const { clone, git, save } = await saveFixture(t);
  fs.mkdirSync(path.join(clone, 'other'));
  fs.writeFileSync(path.join(clone, 'other', 'index.html'), PAGE);
  git(clone, 'add', 'other');
  assert.equal(JSON.parse((await save()).text).committed, true);
  assert.equal(git(clone, 'diff', '--cached', '--name-only'), 'other/index.html');
});

test('save reports when it hides a bundled template', async (t) => {
  const { save } = await saveFixture(t);
  assert.equal(JSON.parse((await save({ name: 'document' })).text).replaced, 'bundled');
});

for (const state of ['staged', 'untracked', 'modified']) {
  test(`save skips an unchanged template with a ${state} file elsewhere`, async (t) => {
    const { clone, git, save } = await saveFixture(t);
    await save();
    const file = path.join(clone, 'other', 'index.html');
    fs.mkdirSync(path.dirname(file));
    fs.writeFileSync(file, PAGE);
    if (state !== 'untracked') git(clone, 'add', 'other');
    if (state === 'modified') {
      git(clone, 'commit', '-qm', 'Other');
      fs.appendFileSync(file, 'Update');
    }
    const before = git(clone, 'status', '--porcelain');
    const result = await save();
    assert.equal(result.error, false, result.text);
    assert.equal(JSON.parse(result.text).committed, false);
    assert.equal(git(clone, 'status', '--porcelain'), before);
  });
}

test('save reports the Git add error for an ignored template', async (t) => {
  const { clone, save } = await saveFixture(t);
  fs.writeFileSync(path.join(clone, '.gitignore'), 'demo/\n');
  const result = await save();
  assert.equal(result.error, true);
  assert.match(result.text, /saved in the local copy but are not committed\. Git: [\s\S]*demo[\s\S]*Call artifacts\.ArtifactTemplates\.save again to retry\./);
});

test('save refuses invalid template JSON before writing any file', async (t) => {
  const { clone, save } = await saveFixture(t);
  const folder = path.join(clone, 'demo');
  fs.mkdirSync(folder);
  fs.writeFileSync(path.join(folder, 'template.json'), '{');
  const result = await save();
  assert.equal(result.error, true);
  assert.match(result.text, /"demo\/template\.json" contains invalid JSON/);
  assert.deepEqual(fs.readdirSync(folder), ['template.json']);
  assert.equal(fs.readFileSync(path.join(folder, 'template.json'), 'utf8'), '{');
});

test('save explains a refused commit and commits the same files on retry', async (t) => {
  const { clone, git, save } = await saveFixture(t);
  const hooks = path.join(clone, '.git', 'hooks');
  git(clone, 'config', 'core.hooksPath', hooks);
  const hook = path.join(hooks, 'pre-commit');
  fs.writeFileSync(hook, '#!/bin/sh\necho "Test refusal" >&2\nexit 1\n', { mode: 0o755 });
  const failed = await save();
  assert.equal(failed.error, true);
  assert.match(failed.text, /saved in the local copy but are not committed\. Git: Test refusal\nCall artifacts\.ArtifactTemplates\.save again to retry/);
  assert.equal(fs.readFileSync(path.join(clone, 'demo', 'index.html'), 'utf8'), PAGE);
  fs.unlinkSync(hook);
  assert.equal(JSON.parse((await save()).text).committed, true);
  assert.equal(git(clone, 'show', 'HEAD:demo/index.html'), PAGE);
});

test('run identifies missing or empty parameters', async () => {
  const { call } = await connect();
  for (const [args, message] of [
    [{}, 'script: required string.'],
    [{ script: '' }, 'script: must not be empty.'],
    [{ script: 'build', type_url: '' }, 'type_url: must not be empty.'],
    [{ script: 'build', url: '' }, 'url: must not be empty.'],
    [{ script: 'build' }, 'Give type_url or url.'],
  ]) {
    assert.deepEqual(await call('ArtifactTemplates', { action: 'run', ...args }), { error: true, text: `Invalid arguments. ${message}` });
  }
});

test('run requests type_url for an artifact without a template', async () => {
  const { call, write } = await connect();
  write('page.html', PAGE);
  const url = urlIn((await call('Artifact', { file_path: 'page.html' })).text);
  assert.deepEqual(await call('ArtifactTemplates', { action: 'run', script: 'build', url }), {
    error: true, text: 'This artifact has no template. Give type_url.',
  });
});

test('run identifies templates without scripts', async () => {
  const { call } = await connect();
  const type_url = 'piecemaker://template/page';
  assert.deepEqual(await call('ArtifactTemplates', { action: 'run', script: 'build', type_url }), {
    error: true, text: `not_found: ${type_url} has no scripts. Call artifacts.ArtifactTemplates.list to see the scripts of each template.`,
  });
});

const buildTimeline = (call, file) => call('ArtifactTemplates', {
  action: 'run', type_url: 'piecemaker://template/chronologie', script: 'build', args: [file],
});

for (const [input, message] of [
  [undefined, 'Cannot read test.json'],
  ['x', 'invalid JSON'],
  ['{}', 'expected a JSON array of objects'],
  ['[null]', 'Event 1: expected an object. Got null.'],
]) {
  test(`timeline reports ${message} without a traceback`, async () => {
    const { call, write } = await connect();
    if (input) write('test.json', input);
    const result = await buildTimeline(call, 'test.json');
    assert.equal(result.error, true);
    assert.ok(result.text.includes(message), result.text);
    if (input === undefined) assert.ok(result.text.includes('Give a path relative to the case folder.'));
    assert.doesNotMatch(result.text, /Traceback/);
  });
}

test('timeline without url gives one call to create the artifact with its data', async () => {
  const { call, write } = await connect();
  write('test.json', '[{"date":"2024","titre":"Example event"}]');
  const result = await buildTimeline(call, 'test.json');
  assert.equal(result.error, false, result.text);
  const params = JSON.parse(/Call artifacts\.Artifact\.publish with (\{.*\})\.$/.exec(result.text)[1]);
  assert.deepEqual(params, { type_url: 'piecemaker://template/chronologie', files: { 'data.js': 'Artifacts/chronologie/data.js' } });
  const readme = await call('ArtifactTemplates', { action: 'read', type_url: params.type_url, path: 'README.md' });
  assert.match(readme.text, /type_url` to create a timeline or `url` to update it/);
  const created = await call('Artifact', params);
  assert.equal(created.error, false, created.text);
  const data = await call('Artifact', { action: 'read', url: urlIn(created.text), path: 'data.js' });
  assert.match(data.text, /Example event/);
});

test('publish skips only the fill steps and read first pages when all data files are supplied', async () => {
  const { call, write } = await connect();
  write('events.js', 'window.CHRONOLOGIE = [];');
  const type_url = 'piecemaker://template/chronologie';
  const result = await call('Artifact', { type_url, files: { 'data.js': 'events.js' } });
  assert.equal(result.error, false, result.text);
  assert.doesNotMatch(result.text, /To fill it|Read first|# chronologie template/);
  assert.ok(result.text.includes(`created from ${type_url}`));
  assert.ok(result.text.includes('Follow the skill creation-artifacts.'));
  assert.match(result.text, /## References/);
  assert.match(result.text, /## Scripts/);
});

test('timeline distinguishes wrong date formats from impossible dates', async () => {
  const { call, write } = await connect();
  write('test.json', JSON.stringify(['2024-2', '2024-02-30', '2024-13', '0000'].map(date => ({ date, titre: 'Test' }))));
  const result = await buildTimeline(call, 'test.json');
  assert.equal(result.error, true);
  assert.ok(result.text.includes("Event 1: invalid date '2024-2'. Use YYYY, YYYY-MM or YYYY-MM-DD."));
  assert.ok(result.text.includes("Event 2: date '2024-02-30' does not exist."));
  assert.ok(result.text.includes("Event 3: date '2024-13' does not exist."));
  assert.ok(result.text.includes("Event 4: date '0000' does not exist."));
});

for (const [input, message] of [
  ['', 'test.csv: empty CSV file. Add a header with date and titre.'],
  ['jour;libelle\n2024;Test\n2025;Test\n', 'test.csv: missing columns: date, titre. Columns found: jour, libelle.'],
  ['date,label\n2024,Test\n', 'test.csv: missing columns: titre. Columns found: date, label.'],
  ['date,titre\n,Test\n2024,\n', 'Event 1: date is missing.\nEvent 2: titre is missing.'],
  [Buffer.from([0xff]), 'test.csv: not UTF-8. Save the file in UTF-8.'],
]) {
  test(`timeline reports ${message}`, async () => {
    const { call, write } = await connect();
    write('test.csv', input);
    const result = await buildTimeline(call, 'test.csv');
    assert.equal(result.error, true);
    assert.equal(result.text.split('stderr:\n').at(-1), message);
  });
}

test('timeline reports each missing field separately', async () => {
  const { call, write } = await connect();
  write('test.json', '[{"date":null,"titre":null}]');
  const result = await buildTimeline(call, 'test.json');
  assert.match(result.text, /Event 1: date is missing\.\nEvent 1: titre is missing\./);
});

test('timeline rejects an unknown type and lists valid types', async () => {
  const { call, write } = await connect();
  write('test.json', '[{"date":"2024","titre":"Test","type":"audience"}]');
  const result = await buildTimeline(call, 'test.json');
  assert.equal(result.error, true);
  assert.match(result.text, /Event 1: invalid type 'audience'. Use fait, procedure or echeance/);
});

test('timeline accepts partial dates and treats null fields as absent', async () => {
  const { call, write, root } = await connect();
  const rows = ['2024', '2024-02', '2024-02-29'].map((date, index) => ({
    date, titre: 'Test', type: [null, '', undefined][index], piece: null, detail: null,
  }));
  write('test.json', JSON.stringify(rows));
  const result = await buildTimeline(call, 'test.json');
  assert.equal(result.error, false, result.text);
  const data = fs.readFileSync(path.join(root, 'Artifacts', 'chronologie', 'data.js'), 'utf8');
  assert.deepEqual(JSON.parse(data.slice('window.CHRONOLOGIE = '.length, -2)), rows.map(row => ({ ...row, type: 'fait' })));
});

test('timeline uses the CSV header even when data contains semicolons', async () => {
  const { call, write } = await connect();
  write('test.csv', 'date,titre\n2024,"Test; A; B, C"\n');
  const result = await buildTimeline(call, 'test.csv');
  assert.equal(result.error, false, result.text);
});

test('a template script runs in the PieceMaker Python environment and is never copied into the artifact', async () => {
  const { call, write, root } = await connect();
  const created = await call('Artifact', { type_url: 'piecemaker://template/chronologie', title: 'Chronologie' });
  assert.equal(created.error, false, created.text);
  assert.ok(created.text.includes('- Call artifacts.ArtifactTemplates.read with {"type_url": "piecemaker://template/chronologie", "path": "references/format.md"}.'));
  assert.ok(created.text.includes('→ Call artifacts.ArtifactTemplates.run with {"type_url": "piecemaker://template/chronologie", "script": "build", "args": ["<événements.json|csv>"]}.'));
  const url = urlIn(created.text);
  assert.ok(created.text.includes(`created from piecemaker://template/chronologie

To fill it, replace only the data files (data.js). The page does not change.
1. Follow "Read first" below to make the data files.
2. Call artifacts.Artifact.publish with {"url": "${url}", "files": {"data.js": "<path of your file>"}}.
Follow the skill creation-artifacts.

## Read first: README.md`));
  const files = JSON.parse((await call('Artifact', { action: 'list', scope: 'files', url })).text).map((file) => file.path);
  assert.deepEqual(files, ['index.html', 'data.js']);

  write('evenements.csv', 'date;titre;piece\n2026-02-01;Assignation;Pièce 4\n2026-01-10;Contrat signé;Pièce 1\n');
  const run = await call('ArtifactTemplates', { action: 'run', url, script: 'build', args: ['evenements.csv'] });
  assert.equal(run.error, false, run.text);
  assert.match(run.text, /exit code 0/);
  assert.ok(run.text.includes('Events: 2.'));
  assert.ok(run.text.endsWith(`Call artifacts.Artifact.publish with {"url": "${url}", "files": {"data.js": "Artifacts/chronologie/data.js"}}.`), run.text);
  const data = fs.readFileSync(path.join(root, 'Artifacts', 'chronologie', 'data.js'), 'utf8');
  assert.ok(data.indexOf('Contrat signé') < data.indexOf('Assignation'), 'sorted by date');
  const published = await call('Artifact', { url, files: { 'data.js': 'Artifacts/chronologie/data.js' } });
  assert.equal(published.error, false, published.text);
  assert.match(published.text, /version 2 of 2/);

  write('mauvais.json', JSON.stringify([{ date: 'hier', titre: 'x' }]));
  const failed = await call('ArtifactTemplates', { action: 'run', url, script: 'build', args: ['mauvais.json'] });
  assert.equal(failed.error, true);
  assert.match(failed.text, /Event 1: invalid date 'hier'/);
  assert.match((await call('ArtifactTemplates', { action: 'run', url, script: 'absent' })).text, /declares build/);
});

test('the Python interpreter is resolved like the conversion pipeline', async () => {
  const { piecemakerPython } = await import('./python.mjs');
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-python-'));
  assert.equal(piecemakerPython({ home, env: {}, platform: 'linux' }), 'python3');
  assert.equal(piecemakerPython({ home, env: { PYTHON_PATH: '/opt/py' }, platform: 'linux' }), '/opt/py');
  fs.mkdirSync(path.join(home, 'venv', 'bin'), { recursive: true });
  fs.writeFileSync(path.join(home, 'venv', 'bin', 'python'), '');
  assert.equal(piecemakerPython({ home, env: {}, platform: 'linux' }), path.join(home, 'venv', 'bin', 'python'));
  const shared = path.join(home, 'shared-python');
  fs.writeFileSync(shared, '');
  fs.writeFileSync(path.join(home, 'config.json'), JSON.stringify({ pythonPath: shared, pythonRuntime: { kind: 'shared' } }));
  assert.equal(piecemakerPython({ home, env: { PYTHON_PATH: '/opt/py' }, platform: 'linux' }), shared);
  fs.rmSync(shared);
  assert.throws(() => piecemakerPython({ home, env: {}, platform: 'linux' }), /shared PieceMaker Python environment is missing/);
});

test('a Word artifact refers to the editable project document and deletes only the artifact', async () => {
  const { call, write, root } = await connect();
  const document = 'Artifacts/rapport-fictif.docx';
  write(document, Buffer.from('PK\x03\x04version initiale'));
  const result = await call('Artifact', { file_path: document, title: 'Rapport fictif' });
  assert.equal(result.error, false, result.text);
  const url = urlIn(result.text);
  const [artifact] = JSON.parse((await call('Artifact', { action: 'list' })).text);
  assert.equal(artifact.format, 'docx');
  const source = path.join(root, document);
  const updated = Buffer.from('PK\x03\x04version enregistrée');
  fs.writeFileSync(source, updated);
  const read = await call('Artifact', { action: 'read', url });
  assert.match(read.text, /shows the \.docx file in the case folder as it is.*To read or change its text, use the docx-cli skill on the file named above\./);
  assert.doesNotMatch(read.text, /file_path:/);
  assert.match(read.text, /file: Artifacts[\\/]rapport-fictif\.docx/);
  assert.deepEqual(await call('Artifact', { action: 'read', url, path: document }), read);
  assert.deepEqual(await call('Artifact', { action: 'read', url, path: 'index.html' }), {
    error: true, text: `not_found: this Word artifact has one file: ${document}. Read it without path, or with path=${document}. Use the docx-cli skill to read its text.`,
  });
  assert.match(read.text, new RegExp(`, ${updated.length} bytes`));
  assert.equal((await call('Artifact', { action: 'delete', url })).error, false);
  assert.deepEqual(fs.readFileSync(source), updated);

  const external = fs.mkdtempSync(path.join(os.tmpdir(), 'artifact-external-'));
  try {
    fs.writeFileSync(path.join(external, 'externe.docx'), updated);
    fs.symlinkSync(external, path.join(root, 'lien'), 'junction');
    const refused = await call('Artifact', { file_path: 'lien/externe.docx' });
    assert.equal(refused.error, true);
    assert.match(refused.text, /permission_denied/);
  } finally {
    fs.rmSync(external, { recursive: true, force: true });
  }
});
