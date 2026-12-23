const assert = require('node:assert/strict');
const test = require('node:test');

async function connect(t) {
  const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
  const { InMemoryTransport } = await import('@modelcontextprotocol/sdk/inMemory.js');
  const { createServer } = await import('./server.mjs');
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await createServer().connect(serverSide);
  const client = new Client({ name: 'test', version: '0' });
  await client.connect(clientSide);
  t.after(() => client.close());
  return client;
}

test('expose les outils du projet et exige la clé de session sur chacun', async t => {
  const client = await connect(t);
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(tool => tool.name).sort(), [
    'ask_decision', 'close_decision', 'create_routine', 'delete_routine', 'edit_message',
    'get_project_settings', 'list_deliverables', 'list_devices', 'list_project_artifacts',
    'list_providers', 'list_routines', 'list_thread_connectors', 'list_threads', 'lookup',
    'message_thread', 'no_reply_needed', 'post_message', 'post_thread_card', 'post_widget',
    'propose_project_setup', 'react', 'read_memory', 'read_messages_by_id', 'read_pending', 'read_project_chat', 'read_thread', 'rename_thread', 'send_later',
    'set_thread_reminder', 'set_thread_resolved', 'start_thread', 'suggest_connectors', 'switch_model',
    'unreact', 'update_deliverable', 'update_memory', 'update_project_settings', 'update_widget',
  ]);
  for (const tool of tools) {
    assert.ok(tool.description?.trim(), tool.name);
    assert.ok(tool.inputSchema.required.includes('session_key'), tool.name);
    assert.match(tool.inputSchema.properties.session_key.description, /wake/, tool.name);
  }
  const decision = tools.find(tool => tool.name === 'ask_decision');
  assert.match(decision.inputSchema.properties.recommended.description, /first index is 0/);
});

test('borne les pages : 8 identifiants au plus, 100 éléments au plus, 25 artifacts par défaut', async t => {
  const client = await connect(t);
  const { tools } = await client.listTools();
  const schema = name => tools.find(tool => tool.name === name).inputSchema.properties;
  assert.equal(schema('read_messages_by_id').message_ids.maxItems, 8);
  assert.equal(schema('read_messages_by_id').message_ids.minItems, 1);
  assert.equal(schema('list_threads').limit.maximum, 100);
  assert.equal(schema('read_thread').limit.maximum, 100);
  assert.match(schema('list_project_artifacts').limit.description, /25/);
  assert.deepEqual(schema('read_pending').kind.enum, ['decisions', 'authorizations', 'updates', 'schedules', 'verifications']);
});

test('transmet les paramètres au serveur local et restitue son résultat et ses erreurs', async t => {
  const client = await connect(t);
  const port = '32001';
  const previous = process.env.PIECEMAKER_APP_PORT;
  process.env.PIECEMAKER_APP_PORT = port;
  t.after(() => {
    if (previous === undefined) delete process.env.PIECEMAKER_APP_PORT;
    else process.env.PIECEMAKER_APP_PORT = previous;
  });
  const args = { text: 'Exemple', attached_outputs: [{ kind: 'file', ref: 'exemple.txt' }] };
  const { MockAgent, getGlobalDispatcher, setGlobalDispatcher } = require('undici');
  const previousDispatcher = getGlobalDispatcher();
  const agent = new MockAgent();
  agent.disableNetConnect();
  setGlobalDispatcher(agent);
  t.after(async () => {
    setGlobalDispatcher(previousDispatcher);
    await agent.close();
  });
  const local = agent.get(`http://127.0.0.1:${port}`);
  const request = {
    path: '/api/piecemaker/local/orchestrateur/call',
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: body => {
      assert.deepEqual(JSON.parse(body), {
        root: process.cwd(), session_key: 'cle-exemple', tool: 'post_message', args,
      });
      return true;
    },
  };
  local.intercept(request).reply(200, { message_id: 'msg_exemple' });
  const call = () => client.callTool({ name: 'post_message', arguments: { session_key: 'cle-exemple', ...args } });
  const posted = await call();
  assert.ok(!posted.isError, posted.content[0].text);
  assert.deepEqual(JSON.parse(posted.content[0].text), { message_id: 'msg_exemple' });
  local.intercept(request).reply(403, { error: 'Clé expirée.' });
  const refused = await call();
  assert.equal(refused.isError, true);
  assert.equal(refused.content[0].text, 'Clé expirée.');
});

test('L06-résolution : la description de set_thread_resolved précise l’effet d’un fil terminé', async t => {
  const client = await connect(t);
  const { tools } = await client.listTools();
  const resolved = tools.find(tool => tool.name === 'set_thread_resolved');
  assert.match(resolved.description, /« terminé »/);
  assert.match(resolved.description, /« à relire »/);
});

test('L05-version : la version d’un livrable atteint le serveur local par update_deliverable et par une pièce jointe', async t => {
  const client = await connect(t);
  const { tools } = await client.listTools();
  const properties = name => tools.find(tool => tool.name === name).inputSchema.properties;
  assert.match(properties('update_deliverable').version.description, /à relire/);
  assert.ok(properties('post_message').attached_outputs.items.properties.version);
  const port = '32002';
  const previous = process.env.PIECEMAKER_APP_PORT;
  process.env.PIECEMAKER_APP_PORT = port;
  t.after(() => {
    if (previous === undefined) delete process.env.PIECEMAKER_APP_PORT;
    else process.env.PIECEMAKER_APP_PORT = previous;
  });
  const { MockAgent, getGlobalDispatcher, setGlobalDispatcher } = require('undici');
  const previousDispatcher = getGlobalDispatcher();
  const agent = new MockAgent();
  agent.disableNetConnect();
  setGlobalDispatcher(agent);
  t.after(async () => {
    setGlobalDispatcher(previousDispatcher);
    await agent.close();
  });
  const local = agent.get(`http://127.0.0.1:${port}`);
  const forwarded = (tool, args) => ({
    path: '/api/piecemaker/local/orchestrateur/call',
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: body => {
      assert.deepEqual(JSON.parse(body), { root: process.cwd(), session_key: 'cle-exemple', tool, args });
      return true;
    },
  });
  const deliverable = { ref: 'exemple.md', version: 'v2' };
  local.intercept(forwarded('update_deliverable', deliverable)).reply(200, { id: 'liv_exemple' });
  const updated = await client.callTool({ name: 'update_deliverable', arguments: { session_key: 'cle-exemple', ...deliverable } });
  assert.ok(!updated.isError, updated.content[0].text);
  const attached = { kind: 'file', ref: 'exemple.md', version: 'v2' };
  local.intercept(forwarded('post_message', { text: 'Exemple', attached_outputs: [attached] })).reply(200, { message_id: 'msg_exemple' });
  const posted = await client.callTool({ name: 'post_message', arguments: { session_key: 'cle-exemple', text: 'Exemple', attached_outputs: [attached] } });
  assert.ok(!posted.isError, posted.content[0].text);
});
