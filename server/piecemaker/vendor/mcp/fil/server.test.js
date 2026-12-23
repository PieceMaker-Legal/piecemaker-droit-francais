const assert = require('node:assert/strict');
const path = require('node:path');
const test = require('node:test');

test('le serveur stdio du fil expose trois outils et exige une clé de session', async t => {
  const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
  const { StdioClientTransport } = await import('@modelcontextprotocol/sdk/client/stdio.js');
  const client = new Client({ name: 'test', version: '0' });
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [path.join(__dirname, 'server.mjs')],
  }));
  t.after(() => client.close());
  const { tools } = await client.listTools();
  for (const name of ['ask_decision', 'message_orchestrator', 'reply']) assert.ok(tools.some(tool => tool.name === name), name);
  for (const tool of tools) {
    assert.ok(tool.description?.trim(), tool.name);
    assert.ok(tool.inputSchema.required.includes('session_key'), tool.name);
    assert.match(tool.inputSchema.properties.session_key.description, /wake/, tool.name);
  }
  const message = tools.find(tool => tool.name === 'message_orchestrator');
  assert.match(message.description, /ask for a new thread or pass on information that another thread needs/i);
  assert.match(message.description, /Use reply for the answer to the current turn and for attachments/);
  assert.match(message.description, /This call does not end the turn\. It returns only your own thread_id, not an answer or a new thread\./);
  assert.equal(message.inputSchema.properties.text.description, 'Write the message for the coordinator.');
  const decision = tools.find(tool => tool.name === 'ask_decision');
  assert.match(decision.inputSchema.properties.recommended.description, /first index is 0/);
  assert.match(decision.description, /Ask each question once.*returns only decision_id.*later message/);
  const fields = decision.inputSchema.properties;
  assert.equal(fields.question.description, 'Write the question for the lawyer.');
  assert.equal(fields.options.items.properties.label.description, 'Give each option a different label.');
  assert.match(fields.options.items.properties.consequence.description, /what happens/);
  const refused = await client.callTool({ name: 'reply', arguments: { text: 'Exemple' } });
  assert.equal(refused.isError, true);
  assert.match(refused.content[0].text, /session_key/);
});

test('le serveur stdio du fil expose les dix outils du fil', async t => {
  const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
  const { StdioClientTransport } = await import('@modelcontextprotocol/sdk/client/stdio.js');
  const client = new Client({ name: 'test', version: '0' });
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: [path.join(__dirname, 'server.mjs')],
  }));
  t.after(() => client.close());
  const { tools } = await client.listTools();
  assert.deepEqual(tools.map(tool => tool.name).sort(), [
    'ask_decision', 'message_orchestrator', 'no_reply_needed', 'read_memory', 'rename_thread', 'reply',
    'set_thread_reminder', 'set_thread_resolved', 'update_progress_checklist', 'write_memory',
  ]);
  const resolution = tools.find(tool => tool.name === 'set_thread_resolved');
  assert.match(resolution.description, /Mark your own thread as finished or open it again.*only when the work has ended and you owe nothing more/);
  assert.match(resolution.description, /Keep the thread open while the lawyer must still review an output.*does not end the turn/);
  assert.match(resolution.description, /at the end of the turn.*done for true and review_ready for false.*Outside a turn.*immediately.*A new message opens the thread again/);
  assert.equal(resolution.inputSchema.properties.resolved.description, 'Use true to finish the thread or false to open it again.');
  const rename = tools.find(tool => tool.name === 'rename_thread');
  assert.equal(rename.description, 'Change the title of your own thread. The lawyer sees the title in the list of threads.');
  assert.equal(rename.inputSchema.properties.title.description, 'Name the work in one short line. Use at most 80 characters.');
  assert.equal(rename.inputSchema.properties.title.maxLength, 80);
  const memory = tools.find(tool => tool.name === 'read_memory');
  assert.match(memory.description, /Revision 0 means that the subject does not exist yet.*To write this subject, give this revision to write_memory/);
  assert.match(memory.inputSchema.properties.subject.description, /subjects.names.*general memory.*lowercase letters.*digits.*hyphens.*64 characters/);
  const write = tools.find(tool => tool.name === 'write_memory');
  assert.match(write.description, /Replace the full text of one subject.*Read the subject first.*old text is lost.*Keep the text that is still valid.*Other subjects do not change/);
  assert.match(write.inputSchema.properties.subject.description, /lowercase letters without accents, digits and hyphens.*64 characters.*Omit subject for the general memory/);
  assert.match(write.inputSchema.properties.text.description, /full new text.*60000 characters.*empty string clears the text/);
  assert.match(write.inputSchema.properties.revision.description, /revision that read_memory returned for this subject.*revision 0 to create/);
  const checklist = tools.find(tool => tool.name === 'update_progress_checklist');
  assert.match(checklist.description, /replaces the full checklist.*Include all your steps each time.*lawyer sees.*sends no message/);
  assert.match(checklist.inputSchema.properties.text.description, /header line.*one step per line.*✓ \(done\).*✱ \(in progress\).*○ \(to do\).*4000 characters/);
  assert.equal(checklist.inputSchema.properties.start_new, undefined);
  const reminder = tools.find(tool => tool.name === 'set_thread_reminder');
  assert.match(reminder.description, /replaces the previous reminder.*coordinator receives only the thread title.*The reminder does not start your thread\. The coordinator can then send you a message\. Before you end this turn, tell the coordinator what to check\. Use message_orchestrator or reply\./);
  assert.match(reminder.inputSchema.properties.days.description, /whole number.*1 to 30.*0 to cancel/);
  assert.equal(reminder.inputSchema.properties.thread_id, undefined);
  assert.equal(reminder.inputSchema.properties.days.minimum, 0);
  assert.equal(reminder.inputSchema.properties.days.maximum, 30);
  assert.equal(reminder.inputSchema.properties.days.type, 'integer');
  const silent = tools.find(tool => tool.name === 'no_reply_needed');
  assert.match(silent.description, /owe no reply for this turn.*coordinator does not receive your last answer.*does not end the turn.*After this call, end your turn\. Do no more work and write no more text\. The coordinator still receives any message you send with the reply tool\./);
  assert.match(silent.inputSchema.properties.reason.description, /Optional.*nothing_to_add: Nothing to add.*not_for_me: The message is for another agent.*asked_to_be_quiet: The user or the coordinator asked for silence/);
  const refused = await client.callTool({ name: 'no_reply_needed', arguments: { session_key: 'cle-fictive', reason: 'autre' } });
  assert.equal(refused.isError, true);
});
