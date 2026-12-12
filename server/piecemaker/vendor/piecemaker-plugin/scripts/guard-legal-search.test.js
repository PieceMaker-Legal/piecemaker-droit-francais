const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { pathToFileURL } = require('node:url');

const load = () => import(pathToFileURL(path.join(__dirname, 'guard-legal-search.mjs')).href);
const sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'guard-legal-search-'));
test.after(() => fs.rmSync(sandbox, { recursive: true, force: true }));

function home(name, withAgent) {
  const root = path.join(sandbox, name);
  fs.mkdirSync(path.join(root, '.claude', 'agents'), { recursive: true });
  if (withAgent) fs.writeFileSync(path.join(root, '.claude', 'agents', 'research-maker.md'), '---\nname: research-maker\n---\n');
  return root;
}

const search = (extra = {}) => ({ tool_name: 'mcp__legifrance__Search_Jurisprudence', tool_input: { query: 'bail commercial' }, cwd: sandbox, ...extra });

test('denies a Légifrance search from the main agent when research-maker is installed', async () => {
  const { searchDecision } = await load();
  const decision = searchDecision(search(), { home: home('a', true) });
  assert.equal(decision.hookSpecificOutput.permissionDecision, 'deny');
  assert.match(decision.hookSpecificOutput.permissionDecisionReason, /research-maker/);
  assert.match(decision.hookSpecificOutput.permissionDecisionReason, /consulter_article ou consulter_decision/);
});

test('lets the research-maker sub-agent search', async () => {
  const { searchDecision } = await load();
  assert.equal(searchDecision(search({ agent_id: 'x1', agent_type: 'research-maker' }), { home: home('b', true) }), null);
});

test('denies a Légifrance search from any other sub-agent', async () => {
  const { searchDecision } = await load();
  const installed = home('e', true);
  for (const agent_type of ['explorer', 'general-purpose']) {
    assert.equal(searchDecision(search({ agent_id: 'x2', agent_type }), { home: installed }).hookSpecificOutput.permissionDecision, 'deny');
  }
  assert.equal(searchDecision(search({ agent_id: 'x3' }), { home: installed }).hookSpecificOutput.permissionDecision, 'deny');
});

test('lets a namespaced research-maker search', async () => {
  const { searchDecision } = await load();
  assert.equal(searchDecision(search({ agent_id: 'x4', agent_type: 'piecemaker:research-maker' }), { home: home('f', true) }), null);
});

test('lets reads and other tools through', async () => {
  const { searchDecision } = await load();
  const installed = home('c', true);
  assert.equal(searchDecision(search({ tool_name: 'mcp__legifrance__consulter_article' }), { home: installed }), null);
  assert.equal(searchDecision(search({ tool_name: 'Bash' }), { home: installed }), null);
});

test('lets the main agent search when research-maker is not installed', async () => {
  const { searchDecision } = await load();
  assert.equal(searchDecision(search(), { home: home('d', false) }), null);
});

test('denies a Légifrance search when only the Codex research-maker is installed', async () => {
  const { searchDecision } = await load();
  const root = path.join(sandbox, 'codex');
  fs.mkdirSync(path.join(root, '.codex', 'agents'), { recursive: true });
  fs.writeFileSync(path.join(root, '.codex', 'agents', 'research-maker.toml'), 'name = "research-maker"\n');
  assert.equal(searchDecision(search(), { home: root }).hookSpecificOutput.permissionDecision, 'deny');
  assert.equal(searchDecision(search({ agent_id: 'x5', agent_type: 'research-maker' }), { home: root }), null);
});

test('denies a unified native search of the piecebridge server', async () => {
  const { searchDecision } = await load();
  const installed = { home: home('unifie', true) };
  const unified = search({ tool_name: 'mcp__piecebridge__legal.Search_Jurisprudence' });
  assert.equal(searchDecision(unified, installed).hookSpecificOutput.permissionDecision, 'deny');
  assert.equal(searchDecision(unified, installed).hookSpecificOutput.permissionDecisionReason, searchDecision(search(), installed).hookSpecificOutput.permissionDecisionReason);
  assert.equal(searchDecision(search({ tool_name: 'mcp__piecebridge__legal.consulter_article' }), installed), null);
});

test('denies a compact pm_read or pm_act call that targets a Légifrance search', async () => {
  const { searchDecision } = await load();
  const installed = { home: home('compact', true) };
  const compact = (tool_name, operation) => searchDecision(search({ tool_name, tool_input: { operation, args: { query: 'bail commercial' } } }), installed);
  assert.equal(compact('mcp__piecebridge__pm_read', 'legal.Search_Jurisprudence').hookSpecificOutput.permissionDecision, 'deny');
  assert.equal(compact('mcp__piecebridge__pm_act', 'legal.Search_Code').hookSpecificOutput.permissionDecision, 'deny');
  assert.equal(compact('pm_act', 'legal.Search_Jurisprudence').hookSpecificOutput.permissionDecision, 'deny');
  assert.equal(compact('mcp__piecebridge__pm_read', 'legal.consulter_decision'), null);
  assert.equal(compact('mcp__piecebridge__pm_act', 'features.tabular_review.prepare_review'), null);
  assert.equal(compact('mcp__piecebridge__pm_search', 'legal.Search_Jurisprudence'), null);
});

test('lets the runtime research-maker context through, never a model-supplied agent field', async () => {
  const { searchDecision } = await load();
  const installed = { home: home('agent-runtime', true) };
  const compact = (extra = {}) => searchDecision(search({ tool_name: 'mcp__piecebridge__pm_read', tool_input: { operation: 'legal.Search_Jurisprudence', agent_type: 'research-maker', subagent: 'research-maker', args: {} }, ...extra }), installed);
  assert.equal(compact().hookSpecificOutput.permissionDecision, 'deny');
  assert.equal(compact({ agent_id: 'x6', agent_type: 'research-maker' }), null);
});

test('uses the runtime-resolved canonical operation and ignores the raw name for compact calls', async () => {
  const { searchDecision } = await load();
  const installed = { home: home('canonique', true) };
  const payload = { tool_name: 'mcp__piecebridge__pm_read', tool_input: {}, cwd: sandbox, canonical_operation: 'legal.Search_Jurisprudence', canonical_arguments: { query: 'bail commercial' } };
  assert.equal(searchDecision(payload, installed).hookSpecificOutput.permissionDecision, 'deny');
  assert.equal(searchDecision({ ...payload, canonical_operation: 'legal.consulter_article' }, installed), null);
  assert.equal(searchDecision({ ...payload, tool_name: 'mcp__legifrance__Search_Jurisprudence', canonical_operation: '' }, installed).hookSpecificOutput.permissionDecision, 'deny');
});
