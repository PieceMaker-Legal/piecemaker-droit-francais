const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

async function connect({ pm } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'features-server-'));
  fs.mkdirSync(path.join(root, '.piecemaker'));
  const calls = [];
  const fakePm = pm ?? (async (args) => { calls.push(args); return { code: 0, stdout: `Volet affiché : ${args[2]}`, stderr: '' }; });
  const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
  const { InMemoryTransport } = await import('@modelcontextprotocol/sdk/inMemory.js');
  const { createServer } = await import('./server.mjs');
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await createServer({ root, pm: fakePm }).connect(serverSide);
  const client = new Client({ name: 'test', version: '0' });
  await client.connect(clientSide);
  const call = async (name, args) => {
    const result = await client.callTool({ name, arguments: args });
    return { error: Boolean(result.isError), text: result.content[0].text };
  };
  return { root, calls, call, client };
}

test('the server exposes four tools', async () => {
  const { client } = await connect();
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map((tool) => tool.name).sort(), ['Feature', 'FeatureComments', 'FeatureData']);
  assert.doesNotMatch(JSON.stringify(tools), /"items":\[/);
});

test('Feature list gives the quickstart call for each feature', async () => {
  const { INTENTS } = await import('./contracts.mjs');
  const { call } = await connect();
  for (const { name, next } of JSON.parse((await call('Feature', { action: 'list' })).text)) {
    const [, args] = next.match(/^features\.Feature\.quickstart (.+)$/);
    assert.equal(INTENTS[JSON.parse(args).intent], name);
  }
});

test('Feature list omits tab and skills', async () => {
  const { call } = await connect();
  for (const feature of JSON.parse((await call('Feature', { action: 'list' })).text)) {
    assert.ok(!('tab' in feature) && !('skills' in feature));
  }
});

test('Feature list does not require specific file tools', async () => {
  const { call } = await connect();
  const features = JSON.parse((await call('Feature', { action: 'list' })).text);
  assert.match(features.find(({ name }) => name === 'index').description, /your file tools/);
  for (const { description } of features) assert.doesNotMatch(description, /\b(Write|Edit)\b/);
});

for (const [name, expected] of [
  ['case', /filing documents in the folder tree.*document index \(build_index, read_index\)/],
  ['index', /OKF \(Open Knowledge Format\).*For the document index, use the case feature\..*LOF \(Legal Ontologies Foundry\) pattern.*David R\. Koepsell, CC BY 4\.0\.$/],
  ['deadlines', /Suivi des dossiers board.*Each goal’s memory records decisions and next steps\.$/],
  ['catala', /facts of the case in each scenario.*A proof checks for conflicts between rules and missing cases/],
]) {
  test('Feature list explains ' + name, async () => {
    const { call } = await connect();
    const features = JSON.parse((await call('Feature', { action: 'list' })).text);
    assert.match(features.find((feature) => feature.name === name).description, expected);
  });
}

test('Feature list gives the exact call to read the Word instructions', async () => {
  const { call } = await connect();
  const features = JSON.parse((await call('Feature', { action: 'list' })).text);
  const { description } = features.find(({ name }) => name === 'projects');
  assert.ok(description.startsWith('Draft and edit Word documents for the case. First call features.Feature.read {"name":"projects","path":"docx-cli/SKILL.md"}'));
});

test('Feature list describes its empty input and the next call', async () => {
  const { featureToolContracts } = await import('./contracts.mjs');
  assert.match(featureToolContracts.Feature.actions.list.description, /Takes no parameters\. Call features\.Feature\.quickstart with an intent/);
});

test('Feature read with name only lists the case reference paths', async () => {
  const { call } = await connect();
  const guide = await call('Feature', { action: 'read', name: 'case' });
  assert.equal(guide.error, false);
  assert.ok(guide.text.includes('## Read first\n\n- features.Feature.read {"name":"case","path":"piecemaker/references/check.md"}\n- features.Feature.read {"name":"case","path":"piecemaker/references/dossier.md"}'));
});

for (const action of ['read', 'open']) test(`Feature ${action} lists the feature names for an unknown feature`, async () => {
  const { call } = await connect();
  const result = await call('Feature', { action, name: 'nope' });
  assert.equal(result.error, true);
  assert.match(result.text, /^Unknown feature "nope"\. Features: .*case\b/);
});

test('Feature list, read and open', async () => {
  const { call, calls, root } = await connect();
  const list = JSON.parse((await call('Feature', { action: 'list' })).text);
  assert.ok(list.some((feature) => feature.name === 'exhibits'));
  const read = await call('Feature', { action: 'read', name: 'exhibits' });
  assert.ok(read.text.includes('## Read first\n\n- features.Feature.read {"name":"exhibits","path":"piecemaker/references/bordereau.md"}'));
  assert.doesNotMatch(read.text, /## Skill/);
  const reference = await call('Feature', { action: 'read', name: 'exhibits', path: 'piecemaker/references/bordereau.md' });
  assert.equal(reference.error, false);
  assert.deepEqual(await call('Feature', { action: 'open', name: 'exhibits' }), { error: false, text: `Opened the exhibits tab (${list.find(feature => feature.name === 'exhibits').title}).` });
  assert.deepEqual(calls[0], ['tab', 'afficher', 'bordereau', '--dossier', root]);
  assert.deepEqual(await call('Feature', { action: 'open', name: 'projects' }), {
    error: true, text: 'Invalid arguments. file: required for projects. Get a path from features.Feature.read with name="projects".',
  });
  fs.writeFileSync(path.join(root, 'Contrat-exemple.docx'), '');
  assert.deepEqual(await call('Feature', { action: 'open', name: 'projects', file: 'Contrat-exemple.docx' }), { error: false, text: `Opened Contrat-exemple.docx in the projects tab (${list.find(feature => feature.name === 'projects').title}).` });
  assert.deepEqual(calls[1], ['tab', 'afficher', 'fichier', 'Contrat-exemple.docx', '--dossier', root]);
  assert.equal((await call('Feature', { action: 'read', name: 'nothing' })).error, true);
});

test('FeatureData update describes merge rules and limits', async () => {
  const { featureToolContracts } = await import('./contracts.mjs');
  assert.equal(featureToolContracts.FeatureData.actions.update.description, 'Merge fields into an existing document. Nested objects merge field by field. Arrays and other values replace the old value. To remove a field, set it to {"__delete__": true}. Use set to create a document or to replace it. Pass version from features.FeatureData.get or features.FeatureData.list as if_version. Limit the merged document to 256 KiB. Return path and version.');
});

test('FeatureData update identifies the source of the required version', async () => {
  const { featureToolContracts } = await import('./contracts.mjs');
  const version = featureToolContracts.FeatureData.actions.update.inputSchema.if_version;
  assert.equal(version.description, 'Version from features.FeatureData.get or features.FeatureData.list.');
  assert.equal(version.isOptional(), false);
});

test('FeatureData delete describes nested collections, version and result', async () => {
  const { featureToolContracts } = await import('./contracts.mjs');
  assert.equal(featureToolContracts.FeatureData.actions.delete.description, 'Delete one document permanently. Documents in nested collections under it stay; delete each one separately. Pass version from features.FeatureData.get or features.FeatureData.list as if_version. A new document with the same id starts again at version 1. Return path and deleted: true.');
});

test('FeatureData delete identifies the source of the required version', async () => {
  const { featureToolContracts } = await import('./contracts.mjs');
  const version = featureToolContracts.FeatureData.actions.delete.inputSchema.if_version;
  assert.equal(version.description, 'Version from features.FeatureData.get or features.FeatureData.list.');
  assert.equal(version.isOptional(), false);
});

const note = { feature: 'case', collection: 'notes', doc_id: 'alpha' };

test('FeatureData update rejects extra keys on a delete marker', async () => {
  const { call } = await connect();
  await call('FeatureData', { ...note, action: 'set', data: { a: 1 } });
  const result = await call('FeatureData', { ...note, action: 'update', if_version: 1, data: { a: { __delete__: true, b: 1 } } });
  assert.equal(result.text, 'Invalid arguments. data.a: {"__delete__": true} must be the only key. Remove the other keys, or remove "__delete__".');
});

test('FeatureData update rejects a root delete marker directly and in a batch', async () => {
  const { call } = await connect();
  const request = (args) => call('FeatureData', { ...note, action: 'set', ...args });
  await request({ data: { x: 1 } });
  const patch = { if_version: 1, data: { __delete__: true } };
  const message = 'Use features.FeatureData.delete to delete the document.';
  assert.ok((await request({ action: 'update', ...patch })).text.endsWith(message));
  const writes = [{ op: 'update', collection: 'notes', doc_id: 'alpha', ...patch }];
  const batch = await request({ action: 'batch', writes });
  assert.ok(batch.text.startsWith('Invalid arguments. writes[0].data: ') && batch.text.endsWith(message), batch.text);
});

test('FeatureData set rejects mixed delete markers directly and in a batch', async () => {
  const { call } = await connect();
  const data = { text: 'x', __delete__: true };
  const message = 'set rejects {"__delete__": true}. Use features.FeatureData.update to remove a field.';
  const direct = await call('FeatureData', { ...note, action: 'set', data });
  assert.equal(direct.text, `Invalid arguments. data: ${message}`);
  const writes = [{ op: 'set', collection: 'notes', doc_id: 'alpha', data: { a: data } }];
  const batch = await call('FeatureData', { action: 'batch', feature: 'case', writes });
  assert.equal(batch.text, `Invalid arguments. writes[0].data.a: ${message}`);
});

test('FeatureData update locates a delete marker in an array after a valid deletion', async () => {
  const { call } = await connect();
  await call('FeatureData', { ...note, action: 'set', data: { a: 1 } });
  const data = { a: { __delete__: true }, tags: [{ __delete__: true }] };
  const result = await call('FeatureData', { ...note, action: 'update', if_version: 1, data });
  assert.equal(result.text, 'Invalid arguments. data.tags.0: {"__delete__": true} is not allowed inside an array. To change an array, pass the full new array.');
});

test('FeatureData update rejects empty data without changing the version', async () => {
  const { call } = await connect();
  await call('FeatureData', { ...note, action: 'set', data: { a: 1 } });
  const result = await call('FeatureData', { ...note, action: 'update', if_version: 1, data: {} });
  assert.equal(result.text, 'Invalid arguments. data: must not be empty. Add at least one field.');
  assert.equal(JSON.parse((await call('FeatureData', { ...note, action: 'get' })).text).version, 1);
});

test('FeatureData str_replace describes literal matching and versioning', async () => {
  const { featureToolContracts } = await import('./contracts.mjs');
  assert.equal(featureToolContracts.FeatureData.actions.str_replace.description, 'Replace exact text in one top-level string field of an existing document. The match is case-sensitive and literal (no pattern). old_str must occur once, unless replace_all is true. No match is an error. Use update to change other fields or nested fields. Pass version from features.FeatureData.get or features.FeatureData.list as if_version. Return path and version only; call features.FeatureData.get to see the new text.');
});

test('FeatureData str_replace describes its parameters', async () => {
  const { featureToolContracts } = await import('./contracts.mjs');
  const { inputSchema } = featureToolContracts.FeatureData.actions.str_replace;
  assert.equal(inputSchema.field.description, 'Name of a top-level string field.');
  assert.equal(inputSchema.old_str.description, 'Exact text to find. It must occur once, unless replace_all is true.');
  assert.equal(inputSchema.new_str.description, 'Replacement text. Use "" to remove old_str.');
  assert.equal(inputSchema.replace_all.description, 'Replace every occurrence of old_str. Default false.');
  assert.equal(inputSchema.if_version.description, 'Version from features.FeatureData.get or features.FeatureData.list.');
});

const replacement = { ...note, action: 'str_replace', field: 'text', old_str: 'a', new_str: 'b', if_version: 1 };

test('FeatureData str_replace rejects unchanged text', async () => {
  const { call } = await connect();
  await call('FeatureData', { ...note, action: 'set', data: { text: 'a', count: 2 } });
  const same = await call('FeatureData', { ...replacement, new_str: 'a' });
  assert.deepEqual(same, { error: true, text: 'Invalid arguments. new_str: must differ from old_str.' });
  assert.equal(JSON.parse((await call('FeatureData', { ...note, action: 'get' })).text).version, 1);
});

test('FeatureData str_replace distinguishes missing and non-string fields', async () => {
  const { call } = await connect();
  await call('FeatureData', { ...note, action: 'set', data: { text: 'a', count: 2 } });
  const missing = await call('FeatureData', { ...replacement, field: 'x' });
  assert.deepEqual(missing, { error: true, text: 'Invalid arguments. field: "x" not found in the document. Read the document with features.FeatureData.get to see its fields.' });
  const type = await call('FeatureData', { ...replacement, field: 'count' });
  assert.deepEqual(type, { error: true, text: 'Invalid arguments. field: "count" is not a string. Use features.FeatureData.update to change it.' });
});

test('FeatureData str_replace accepts dotted names only for exact top-level fields', async () => {
  const { call } = await connect();
  await call('FeatureData', { ...note, action: 'set', data: { meta: { auteur: 'a' }, 'meta.titre': 'a' } });
  const nested = await call('FeatureData', { ...replacement, field: 'meta.auteur' });
  assert.deepEqual(nested, { error: true, text: 'Invalid arguments. field: "meta.auteur" is not a top-level field. str_replace changes only top-level string fields. Use features.FeatureData.update for nested fields.' });
  await call('FeatureData', { ...replacement, field: 'meta.titre' });
  const document = JSON.parse((await call('FeatureData', { ...note, action: 'get' })).text);
  assert.deepEqual(document.data, { meta: { auteur: 'a' }, 'meta.titre': 'b' });
});

test('FeatureData str_replace reports missing and repeated matches', async () => {
  const { call } = await connect();
  await call('FeatureData', { ...note, action: 'set', data: { text: 'aa' } });
  const absent = await call('FeatureData', { ...replacement, old_str: 'A' });
  assert.deepEqual(absent, { error: true, text: 'Invalid arguments. old_str: not found in "text". The match is case-sensitive. Read the document with features.FeatureData.get.' });
  const multiple = await call('FeatureData', replacement);
  assert.deepEqual(multiple, { error: true, text: 'Invalid arguments. old_str: found 2 times in "text". Add more text around it, or set replace_all to true.' });
});

test('FeatureData str_replace identifies oversized replacements', async () => {
  const { call } = await connect();
  await call('FeatureData', { ...note, action: 'set', data: { text: 'a', count: 2 } });
  const size = await call('FeatureData', { ...replacement, new_str: 'b'.repeat(256 * 1024) });
  assert.deepEqual(size, { error: true, text: 'Invalid arguments. new_str: the document would be larger than 256 KiB. Use a shorter new_str.' });
});

test('FeatureData update reports the size of the merged document', async () => {
  const { call } = await connect();
  await call('FeatureData', { ...note, action: 'set', data: { text: 'a'.repeat(256 * 1024 - 12) } });
  const result = await call('FeatureData', { ...note, action: 'update', if_version: 1, data: { a: 1 } });
  assert.equal(result.text, 'Invalid arguments. data: the merged document would be larger than 256 KiB. Split it into several documents.');
});

test('FeatureData set locates delete markers in objects and arrays', async () => {
  const { call } = await connect();
  const marker = { __delete__: true };
  for (const [data, field] of [[{ a: marker }, 'data.a'], [{ items: [[{}, { a: marker }]] }, 'data.items.0.1.a']]) {
    const result = await call('FeatureData', { action: 'set', feature: 'case', collection: 'notes', doc_id: 'alpha', data });
    assert.equal(result.text, `Invalid arguments. ${field}: set rejects {"__delete__": true}. Use features.FeatureData.update to remove a field.`);
  }
});

test('FeatureData set identifies invalid data and missing fields', async () => {
  const { call } = await connect();
  const target = { action: 'set', feature: 'case', collection: 'notes' };
  const missing = await call('FeatureData', { ...target, data: {} });
  assert.equal(missing.text, 'Invalid arguments. doc_id: required.');
  const large = await call('FeatureData', { ...target, doc_id: 'alpha', data: { text: 'a'.repeat(256 * 1024) } });
  assert.equal(large.text, 'Invalid arguments. data: larger than 256 KiB. Split it into several documents.');
});

test('FeatureData delete directs the agent to list missing document ids', async () => {
  const { call } = await connect();
  const result = await call('FeatureData', { ...note, action: 'delete', if_version: 1 });
  assert.deepEqual(result, { error: true, text: 'Document "alpha" not found in collection "notes". Nothing to delete. Call features.FeatureData.list to see the document ids.' });
});

test('FeatureData delete tells the agent to retry the delete after a conflict', async () => {
  const { call } = await connect();
  await call('FeatureData', { ...note, action: 'set', data: {} });
  const result = await call('FeatureData', { ...note, action: 'delete', if_version: 2 });
  assert.equal(result.text, 'Version conflict. Document "alpha" in collection "notes" is at version 1, not 2. Read it again with features.FeatureData.get and redo the delete.');
});

test('FeatureData reports a missing document when a write supplies if_version', async () => {
  const { call } = await connect();
  const target = { collection: 'notes/a/items', doc_id: 'beta', if_version: 1 };
  const missing = 'Document "beta" not found in collection "notes/a/items". ';
  for (const action of ['set', 'update', 'str_replace']) {
    const result = await call('FeatureData', { action, feature: 'case', ...target, data: {}, field: 'title', old_str: 'a', new_str: 'b' });
    const hint = action === 'set' ? 'Omit if_version to create it.' : 'To create it, use features.FeatureData.set without if_version.';
    assert.deepEqual(result, { error: true, text: missing + hint });
  }
  const batch = await call('FeatureData', { action: 'batch', feature: 'case', writes: [{ op: 'set', ...target, data: {} }] });
  assert.equal(batch.text, 'writes[0]: ' + missing + 'Omit if_version to create it.');
});

test('FeatureData distinguishes missing and stale if_version', async () => {
  const { call } = await connect();
  const target = { action: 'set', feature: 'case', collection: 'notes', doc_id: 'alpha', data: { a: 1 } };
  await call('FeatureData', target);
  const expected = 'Invalid arguments. if_version: required for an existing document. Document "alpha" in collection "notes" is at version 1. Read it with features.FeatureData.get, then pass its version as if_version.';
  for (const action of ['set', 'update', 'delete', 'str_replace']) {
    const result = await call('FeatureData', { ...target, action, field: 'title', old_str: 'a', new_str: 'b' });
    assert.deepEqual(result, { error: true, text: expected });
  }
  const batch = await call('FeatureData', { action: 'batch', feature: 'case', writes: [{ op: 'delete', collection: 'notes', doc_id: 'alpha' }] });
  assert.equal(batch.text, expected.replace('if_version:', 'writes[0].if_version:'));
  await call('FeatureData', { ...target, if_version: 1 });
  assert.equal((await call('FeatureData', { ...target, if_version: 1 })).text, 'Version conflict. Document "alpha" in collection "notes" is at version 2, not 1. Read it again with features.FeatureData.get and redo the write.');
});

test('FeatureData round trip and errors', async () => {
  const { call } = await connect();
  const target = { feature: 'deadlines', collection: 'notes', doc_id: 'n1' };
  const saved = JSON.parse((await call('FeatureData', { action: 'set', ...target, data: { a: 1 } })).text);
  assert.deepEqual(saved, JSON.parse((await call('FeatureData', { action: 'get', ...target })).text));
  assert.equal(saved.data.a, 1);
  assert.match((await call('FeatureData', { action: 'set', feature: 'deadlines', collection: 'notes', doc_id: 'n1', data: { a: 2 } })).text, /^Invalid arguments\. if_version: required/);
  assert.equal((await call('FeatureData', { action: 'update', feature: 'deadlines', collection: 'notes', doc_id: 'n1', data: { a: 2 }, if_version: 1 })).error, false);
  const missing = await call('FeatureData', { action: 'update', feature: 'deadlines', collection: 'notes', doc_id: 'absent', data: { a: 1 } });
  assert.equal(missing.text, 'Invalid arguments. doc_id: "notes/absent" does not exist. Use set to create it.');
  const denied = await call('FeatureData', { action: 'set', feature: 'case', collection: 'deadlines', doc_id: 'assignation', data: { a: 1 } });
  assert.match(denied.text, /^Read-only collection\. case\/deadlines: Use features\.deadlines\.write_board /);
  const query = JSON.parse((await call('FeatureData', { action: 'query', feature: 'deadlines', collection: 'notes', query: { where: [['a', 'eq', 2]] } })).text);
  assert.equal(query.documents.length, 1);
  const batch = await call('FeatureData', { action: 'batch', feature: 'deadlines', writes: [{ op: 'delete', collection: 'notes', doc_id: 'n1', if_version: 2 }] });
  assert.equal(batch.error, false);
});

test('FeatureComments read, reply and resolve', async () => {
  const { call, root } = await connect();
  const { openComments } = await import('./store.mjs');
  const thread = await openComments(root).open('deadlines', { tab: 'suivi_dossiers', file: '.piecemaker/assignation-suivi.json', start: 2, end: 4 }, 'Citer l’article');
  assert.equal(JSON.parse((await call('FeatureComments', { action: 'read', feature: 'deadlines' })).text).length, 1);
  assert.equal((await call('FeatureComments', { action: 'reply', feature: 'deadlines', thread_id: thread.id, text: 'Fait' })).error, false);
  await call('FeatureComments', { action: 'resolve', feature: 'deadlines', thread_id: thread.id });
  const [read] = JSON.parse((await call('FeatureComments', { action: 'read', feature: 'deadlines', thread_id: thread.id })).text);
  assert.equal(read.resolved, true);
  assert.equal(read.messages.length, 2);
});

test('Feature run and quickstart', async () => {
  const { call, calls, root } = await connect({ pm: undefined });
  assert.equal((await call('Feature', { action: 'run', name: 'deadlines', command: 'verify_deadlines', args: { deadlines: 'assignation-suivi.json' } })).error, false);
  assert.deepEqual(calls[0], ['suivi_dossiers', 'verifier', '--suivi', 'assignation-suivi.json', '--dossier', root]);
  assert.match((await call('Feature', { action: 'run', name: 'deadlines', command: 'stamp_exhibits' })).text, /^invalid_argument: unknown command/);
  const { INTENTS } = await import('./server.mjs');
  const { readFeature } = await import('./catalogue.mjs');
  for (const [intent, feature] of Object.entries(INTENTS)) {
    if (intent === 'other') continue;
    const quick = await call('Feature', { action: 'quickstart', intent });
    assert.equal(quick.error, false);
    const read = readFeature(feature);
    assert.match(quick.text, new RegExp(`# Feature ${feature} `));
    for (const skill of read.skills) assert.ok(quick.text.includes(`features.Feature.read ${JSON.stringify({ name: feature, path: skill.references[0] ?? `${skill.name}/SKILL.md` })}`));
    if (read.commands.length) assert.ok(quick.text.includes('## Tools\n'));
    for (const command of read.commands) {
      const parameters = command.parameters.length ? `(${command.parameters.join(', ')})` : '{}';
      assert.ok(quick.text.includes(`- features.${feature}.${command.name} ${parameters}`));
    }
    assert.doesNotMatch(quick.text, /Feature run|Feature read|FeatureData list|\[pm /);
    assert.match(quick.text, /## Case state \(features\.case\.check_case\)/);
    assert.ok(read.start.every((call, index) => quick.text.includes(`${index + 1}. ${call}`)));
  }
  assert.deepEqual(calls.at(-1), ['check', '--dossier', root]);
});

test('Tools marks only commands explicitly declared read-only', async () => {
  const { call } = await connect();
  const { catalogue } = require('../../piecemaker-plugin/herisson.json');
  for (const { nom, commandes = [] } of catalogue) {
    const result = await call('Feature', { action: 'read', name: nom });
    for (const command of commandes) {
      const tool = `- features.${nom}.${command.nom} `;
      const line = result.text.split('\n').find((entry) => entry.startsWith(tool));
      assert.ok(line, tool);
      assert.equal(line.includes(' (read-only):'), command.readOnly === true, tool);
      assert.ok(!line.includes(' (writes files)'), tool);
    }
  }
});

test('other lists each feature and its intent without checking the case', async () => {
  const { call, calls } = await connect();
  const lines = (await call('Feature', { action: 'quickstart', intent: 'other' })).text.split('\n');
  assert.equal(lines.pop(), 'Call quickstart with the matching intent.');
  const intents = { case: 'case', index: 'index', tabular_review: 'review', exhibits: 'stamp', deadlines: 'deadlines', catala: 'catala', projects: 'draft' };
  const features = JSON.parse((await call('Feature', { action: 'list' })).text);
  assert.deepEqual(lines, features.map(({ name, description }) => `${name} (intent: ${intents[name]}) — ${description}`));
  assert.deepEqual(calls, []);
});

test('quickstart marks the French tab title', async () => {
  const { call } = await connect();
  const review = await call('Feature', { action: 'quickstart', intent: 'review' });
  assert.equal(review.text.split('\n')[0], '# Feature tabular_review (tab: Analyse tabulaire)');
});

for (const [intent, expected] of [
  ['case', '1. features.case.check_case {}'],
  ['index', '1. features.index.verify_index {}\n2. features.index.read_ontology {} (read-only)'],
  ['stamp', '1. Get the lawyer\'s approval of the exhibit order. The tool writes stamped files.\n2. features.exhibits.stamp_exhibits {"exhibits":["<path>"]}'],
  ['catala', '1. features.catala.show_environment {} (read-only)\n2. features.catala.list_programs {} (read-only)'],
  ['deadlines', '1. features.deadlines.verify_deadlines {}\n2. features.deadlines.read_board {"path":"projects/cabinet/matters"} (read-only)'],
]) {
  test(`quickstart gives the first calls for ${intent} in order`, async () => {
    const { call } = await connect();
    const result = await call('Feature', { action: 'quickstart', intent });
    assert.equal(result.text.split('## First calls\n\n')[1], expected);
  });
}

test('quickstart names the tool for the remaining case state lines', async () => {
  const { call } = await connect({ pm: async () => ({ stdout: 'example\n'.repeat(41) }) });
  const result = await call('Feature', { action: 'quickstart', intent: 'case' });
  assert.ok(result.text.includes('1 more line(s). Call features.case.check_case {}'));
});

test('Feature read projects lists the case files, Word documents first', async () => {
  const { call, root } = await connect();
  fs.mkdirSync(path.join(root, 'Pièces'));
  fs.writeFileSync(path.join(root, 'Pièces', 'Contrat-exemple.pdf'), 'pdf');
  fs.writeFileSync(path.join(root, 'Contrat-exemple.docx'), 'docx');
  fs.writeFileSync(path.join(root, '.cache'), 'x');
  fs.writeFileSync(path.join(root, '.piecemaker', 'notes.md'), 'x');
  const quick = await call('Feature', { action: 'quickstart', intent: 'draft' });
  assert.doesNotMatch(quick.text, /Contrat-exemple/);
  assert.match(quick.text, /docx-cli\/SKILL.md/);
  const files = (await call('Feature', { action: 'read', name: 'projects' })).text.split('## File paths relative to the case folder')[1].split('\n').filter((line) => line.startsWith('- '));
  assert.deepEqual(files.map((line) => line.split(' (')[0]), ['- Contrat-exemple.docx', `- ${path.join('Pièces', 'Contrat-exemple.pdf')}`]);
  assert.match(files[0], /\(1 KiB, \d{4}-\d{2}-\d{2}\)$/);
});


test('Feature results and quickstart use registered tool names and parameters', async () => {
  const examples = [
    ['→ pm okf verify', '→ features.index.verify_index'],
    ['→ pm catala verifier --programme rupture', '→ features.catala.verify_program {"program":"rupture"}'],
    ['→ pm suivi_dossiers verifier --suivi exemple-suivi.json', '→ features.deadlines.verify_deadlines {"deadlines":"exemple-suivi.json"}'],
    ['Fix: pm dossier conversion.', 'Fix: features.case.convert_documents.'],
    ['pm dossier case-index lancer', 'features.case.build_index'],
    ['pm dossier index lire', 'features.case.read_index'],
    ['pm tabular_review lister', 'features.tabular_review.list_reviews'],
    ['pm okf ontologie proposer', 'features.index.propose_ontology'],
    ['pm catala exec', 'pm catala exec'],
    ['at 3 pm check the lease', 'at 3 pm check the lease'],
    ['Run pm check.', 'Run features.case.check_case.'],
    ['pm check-in', 'pm check-in'],
  ];
  const stdout = examples.map(([input]) => input).join('\n');
  const expected = examples.map(([, output]) => output).join('\n');
  const { call } = await connect({ pm: async () => ({ code: 1, stdout, stderr: 'pm okf verify' }) });
  const result = await call('Feature', { action: 'run', name: 'index', command: 'verify_index' });
  assert.equal(result.text, expected + '\nfeatures.index.verify_index');
  assert.equal(result.error, true);
  assert.ok((await call('Feature', { action: 'quickstart', intent: 'draft' })).text.includes(expected));
});

test('check_case describes its inputs and brain writes', async () => {
  const { readFeature } = await import('./catalogue.mjs');
  const check = readFeature('case').commands.find(({ name }) => name === 'check_case');
  assert.deepEqual(check.parameters, []);
  assert.match(check.role, /no parameters.*brain.*synthese\.mjs.*synthese.*le.*Timeline\.json/i);
});

test('Feature errors omit the CLI help', async () => {
  const { HELP } = await import('../../skills/Skill-PieceMaker/scripts/pm.mjs');
  const { call } = await connect({ pm: async () => ({ code: 2, stderr: `Invalid folder.\n${HELP}\n` }) });
  assert.deepEqual(await call('Feature', { action: 'run', name: 'case', command: 'file_document', args: { document: 'Note.pdf', folder: 'Other' } }), {
    error: true, text: 'Invalid folder.',
  });
});

test('Feature open explains how to retry with the public tab or file name', async () => {
  const { call, root } = await connect({ pm: async () => ({ code: 1, stderr: 'Ouverture non confirmée : dossier' }) });
  fs.writeFileSync(path.join(root, 'Note.txt'), '');
  const list = JSON.parse((await call('Feature', { action: 'list' })).text);
  const title = list.find(feature => feature.name === 'case').title;
  for (const file of [undefined, 'Note.txt']) {
    const label = file ? 'Note.txt in the case tab' : 'the case tab';
    assert.deepEqual(await call('Feature', { action: 'open', name: 'case', file }), {
      error: true, text: `PieceMaker did not confirm that it opened ${label} (${title}). The PieceMaker window may be closed or disconnected. Ask the lawyer to open PieceMaker. Then call again.`,
    });
  }
});

test('Feature open rejects invalid paths and folders before calling pm', async () => {
  const { call, calls, root } = await connect();
  fs.mkdirSync(path.join(root, 'Notes'));
  fs.writeFileSync(path.join(root, 'Note.txt'), '');
  const open = file => call('Feature', { action: 'open', name: 'case', file });
  for (const file of [path.join(root, 'Note.txt'), '..', '../Note.txt', 'Notes/../../Note.txt', 'Absent.txt']) {
    assert.deepEqual(await open(file), { error: true, text: `File not found in the case: ${file}. Give a file path relative to the case folder. Get a path from features.Feature.read with name="projects".` });
  }
  assert.deepEqual(await open('Notes'), { error: true, text: 'Notes is a folder. Feature.open cannot open a folder. Give a file path relative to the case folder. Get one from features.Feature.read with name="projects".' });
  assert.deepEqual(calls, []);
});
