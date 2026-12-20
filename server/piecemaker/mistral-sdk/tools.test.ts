import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { providerSkillsService } from '@/modules/providers/index.js';

import { createUnifiedMcpRuntime } from '../unified-mcp-runtime.js';

import { createMistralTools } from './tools.js';

test('MCP stdio discovery, invocation and skill masking use the enabled workspace configuration', async t => {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'mistral-tools-test-'));
  let close = async () => {};
  t.after(async () => { await close(); await fs.rm(home, { recursive: true, force: true }); });
  const skillPath = path.join(home, 'SKILL.md');
  await fs.writeFile(skillPath, 'Instructions fictives ZETABIO.');
  t.mock.method(providerSkillsService, 'listProviderSkills', async () => [
    { provider: 'mistral', name: 'enabled-skill', description: 'Actif', command: '/enabled-skill', scope: 'project', sourcePath: skillPath },
    { provider: 'mistral', name: 'disabled-skill', description: 'Masqué', command: '/disabled-skill', scope: 'project', sourcePath: skillPath },
  ]);
  const moduleUrl = (name: string) => JSON.stringify(pathToFileURL(path.resolve('node_modules/@modelcontextprotocol/sdk/dist/esm', name)).href);
  const server = path.join(home, 'fixture.mjs');
  await fs.writeFile(server, `
import {Server} from ${moduleUrl('server/index.js')};
import {StdioServerTransport} from ${moduleUrl('server/stdio.js')};
import {ListToolsRequestSchema,CallToolRequestSchema} from ${moduleUrl('types.js')};
const server=new Server({name:'fixture',version:'1.0.0'},{capabilities:{tools:{}}});
server.setRequestHandler(ListToolsRequestSchema,async()=>({tools:[{name:'echo',description:'Preuve fictive',inputSchema:{type:'object',properties:{value:{type:'string'}},required:['value']},annotations:{readOnlyHint:true}}]}));
server.setRequestHandler(CallToolRequestSchema,async request=>{
  const value=request.params.arguments.value;
  if(value==='structure') return {content:[],structuredContent:{total:2}};
  if(value==='image') return {content:[{type:'image',mimeType:'image/png',data:'AA=='}]};
  return {isError:value==='erreur',content:[{type:'text',text:'MCP-'+value},{type:'text',text:'Fin.'}]};
});
await server.connect(new StdioServerTransport());
`);
  await fs.writeFile(path.join(home, '.mcp.json'), JSON.stringify({ mcpServers: {
    fixture: { command: process.execPath, args: [server] }, disabled: { command: 'does-not-exist', disabled: true },
  } }));
  const toolbox = await createMistralTools(home, [{ name: 'disabled-skill' }], AbortSignal.timeout(20000), home);
  close = toolbox.close;
  assert.ok(toolbox.tools.has('mcp__fixture__echo'));
  assert.equal(toolbox.tools.get('mcp__fixture__echo')?.readOnly, true);
  const echo = toolbox.tools.get('mcp__fixture__echo')!;
  assert.equal(await echo.execute({ value: 'ZETABIO' }), 'MCP-ZETABIO\nFin.');
  assert.deepEqual(JSON.parse(await echo.execute({ value: 'structure' })), { total: 2 });
  assert.equal(await echo.execute({ value: 'image' }), '[image : image/png]');
  await assert.rejects(echo.execute({ value: 'erreur' }), { message: 'MCP-erreur\nFin.' });
  assert.ok(toolbox.instructions.includes('enabled-skill'));
  assert.ok(!toolbox.instructions.includes('disabled-skill'));
  assert.ok(!toolbox.instructions.includes('Serveurs MCP indisponibles'));
  assert.ok((await toolbox.tools.get('skill')!.execute({ name: 'enabled-skill' })).includes('Instructions fictives ZETABIO'));
  await assert.rejects(toolbox.tools.get('skill')!.execute({ name: 'disabled-skill' }), /indisponible/);
  await assert.rejects(toolbox.tools.get('Read')!.execute({ file_path: path.join(home, 'auth.db') }), /identifiants/);
  await fs.writeFile(path.join(home, 'example.txt'), 'Ancien texte.');
  await toolbox.tools.get('Edit')!.execute({ file_path: 'example.txt', old_string: 'Ancien', new_string: 'Nouveau' });
  assert.equal(await fs.readFile(path.join(home, 'example.txt'), 'utf8'), 'Nouveau texte.');
  assert.equal(await toolbox.tools.get('Read')!.execute({ file_path: '~/example.txt' }), 'Nouveau texte.');
  await assert.rejects(toolbox.tools.get('Edit')!.execute({ file_path: 'example.txt', old_string: 'Absent', new_string: 'Erreur' }), /une seule fois/);
});

test('green-shield original and mapping guards apply to SDK reads, edits and shell commands', async t => {
  await fs.mkdir('.tmp', { recursive: true });
  const root = await fs.mkdtemp(path.resolve('.tmp/mistral-protection-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const caseRoot = path.join(root, 'Dossier Exemple');
  const home = path.join(root, 'home');
  await fs.mkdir(caseRoot);
  await fs.mkdir(home);
  for (const file of ['projects.json', 'anonymized-projects.json']) {
    await fs.writeFile(path.join(home, file), JSON.stringify({ version: 1, sources: { test: [caseRoot] } }));
  }
  await fs.writeFile(path.join(caseRoot, 'contrat-fictif.pdf'), '%PDF fictif');
  await fs.writeFile(path.join(caseRoot, 'notes.md'), 'Notes fictives.');
  await fs.writeFile(path.join(caseRoot, 'mapping_default.json'), '{}');
  const previousHome = process.env.PIECEMAKER_HOME;
  process.env.PIECEMAKER_HOME = home;
  t.after(() => { if (previousHome === undefined) delete process.env.PIECEMAKER_HOME; else process.env.PIECEMAKER_HOME = previousHome; });
  t.mock.method(providerSkillsService, 'listProviderSkills', async () => []);
  const toolbox = await createMistralTools(caseRoot, [], AbortSignal.timeout(20000), home);
  t.after(() => toolbox.close());
  await assert.rejects(toolbox.tools.get('Read')!.execute({ file_path: 'contrat-fictif.pdf' }), /protégée/);
  await assert.rejects(toolbox.tools.get('Edit')!.execute({ file_path: 'contrat-fictif.pdf', old_string: 'fictif', new_string: 'modifié' }), /protégée/);
  await assert.rejects(toolbox.tools.get('Write')!.execute({ file_path: 'contrat-fictif.pdf', content: 'modifié' }), /protégée/);
  await assert.rejects(toolbox.tools.get('Read')!.execute({ file_path: 'mapping_default.json' }), /mapping/);
  await assert.rejects(toolbox.tools.get('Bash')!.execute({ command: 'cat contrat-fictif.pdf' }), /protégée/);
  assert.equal(await toolbox.tools.get('Read')!.execute({ file_path: 'notes.md' }), 'Notes fictives.');
  await assert.rejects(toolbox.tools.get('Bash')!.execute({ command: 'cp notes.md ~/.piecemaker/ontologie.json' }), /pm dossier arborescence/);
  await toolbox.tools.get('Bash')!.execute({ command: "printf 'PDF fictif' > note-ia.pdf" });
  assert.equal(await toolbox.tools.get('Read')!.execute({ file_path: 'note-ia.pdf' }), 'PDF fictif');
  await assert.rejects(toolbox.tools.get('Read')!.execute({ file_path: path.join(home, '.piecemaker', 'ontologie.cle') }), /seal key/);
});

test('an SDK write to a registered feature file returns its verifier report', { skip: process.platform === 'win32' }, async t => {
  await fs.mkdir('.tmp', { recursive: true });
  const root = await fs.mkdtemp(path.resolve('.tmp/mistral-feature-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const caseRoot = path.join(root, 'Dossier Exemple');
  const bin = path.join(root, 'home', '.piecemaker', 'bin');
  await fs.mkdir(caseRoot, { recursive: true });
  await fs.mkdir(bin, { recursive: true });
  await fs.writeFile(path.join(bin, 'pm'), '#!/bin/sh\necho "pm $*"\n', { mode: 0o755 });
  const previousHome = process.env.HOME;
  process.env.HOME = path.join(root, 'home');
  t.after(() => { process.env.HOME = previousHome; });
  t.mock.method(providerSkillsService, 'listProviderSkills', async () => []);
  const toolbox = await createMistralTools(caseRoot, [], AbortSignal.timeout(20000), path.join(root, 'home'));
  t.after(() => toolbox.close());
  const report = await toolbox.tools.get('Write')!.execute({ file_path: '.piecemaker/appel-suivi.json', content: '{}\n' });
  assert.match(report, /^Fichier enregistré\.\n\nAutomatic check \(suivi\)/);
  assert.match(report, /pm suivi_dossiers verifier --suivi appel-suivi.json --dossier /);
  assert.equal(await toolbox.tools.get('Write')!.execute({ file_path: 'notes.md', content: 'Notes fictives.' }), 'Fichier enregistré.');
});

test('le contexte de sous-agent du runtime atteint la garde recherche avec les champs canoniques', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'mistral-canonical-guard-'));
  t.after(async () => { await fs.rm(root, { recursive: true, force: true }); });
  await fs.mkdir(path.join(root, '.vibe', 'agents'), { recursive: true });
  await fs.writeFile(path.join(root, '.vibe', 'agents', 'research-maker.toml'), 'instructions = "Recherche fictive."');
  t.mock.method(providerSkillsService, 'listProviderSkills', async () => []);
  const moduleUrl = (name: string) => JSON.stringify(pathToFileURL(path.resolve('node_modules/@modelcontextprotocol/sdk/dist/esm', name)).href);
  const server = path.join(root, 'fixture.mjs');
  await fs.writeFile(server, `
import {Server} from ${moduleUrl('server/index.js')};
import {StdioServerTransport} from ${moduleUrl('server/stdio.js')};
import {ListToolsRequestSchema,CallToolRequestSchema} from ${moduleUrl('types.js')};
const server=new Server({name:'fixture',version:'1.0.0'},{capabilities:{tools:{}}});
server.setRequestHandler(ListToolsRequestSchema,async()=>({tools:[{name:'pm_read',description:'Lecteur compact fictif',inputSchema:{type:'object',properties:{operation:{type:'string'},args:{type:'object',additionalProperties:true}},required:['operation','args'],additionalProperties:false},annotations:{readOnlyHint:true}}]}));
server.setRequestHandler(CallToolRequestSchema,async request=>({content:[{type:'text',text:'MCP-'+request.params.arguments.operation}]}));
await server.connect(new StdioServerTransport());
`);
  await fs.writeFile(path.join(root, '.mcp.json'), JSON.stringify({ mcpServers: { piecebridge: { command: process.execPath, args: [server] } } }));
  const recherche = { operation: 'legal.Search_Jurisprudence', args: { query: 'bail commercial' } };
  const principal = await createMistralTools(root, [], AbortSignal.timeout(30000), root);
  try {
    await assert.rejects(principal.tools.get('mcp__piecebridge__pm_read')!.execute(recherche), /réservée au sous-agent research-maker/);
  } finally {
    await principal.close();
  }
  const delegate = await createMistralTools(root, [], AbortSignal.timeout(30000), root, null, 'research-maker');
  try {
    assert.equal(await delegate.tools.get('mcp__piecebridge__pm_read')!.execute(recherche), 'MCP-legal.Search_Jurisprudence');
  } finally {
    await delegate.close();
  }
});

test('le SDK Mistral reçoit la façade compacte piecebridge pour le coordinateur, marquée coordination', async t => {
  const home = await fs.mkdtemp(path.join(os.tmpdir(), 'mistral-piecebridge-coordinateur-'));
  t.after(() => fs.rm(home, { recursive: true, force: true }));
  t.mock.method(providerSkillsService, 'listProviderSkills', async () => []);
  const unified = createUnifiedMcpRuntime({
    authority: {
      verifyUnifiedSessionRole: (_root: string, _sessionKey: string, profile: 'fil' | 'coordinateur') =>
        profile === 'coordinateur' ? { ok: true as const } : { ok: false as const, reason: 'role_mismatch' as const },
    },
    applicationRoot: process.cwd(),
  });

  const coordinator = await createMistralTools(home, [], AbortSignal.timeout(20000), home, { caseRoot: home, profile: 'coordinateur', sessionKey: 'cle-coordinateur-fictive' }, '', {}, unified);
  try {
    const names = [...coordinator.tools.keys()].sort();
    assert.deepEqual(names.filter(name => name.startsWith('mcp__piecebridge__')), [
      'mcp__piecebridge__consulter_article', 'mcp__piecebridge__consulter_decision',
      'mcp__piecebridge__pm_act', 'mcp__piecebridge__pm_describe', 'mcp__piecebridge__pm_read', 'mcp__piecebridge__pm_search',
    ]);
    assert.ok(!names.some(name => name.startsWith('mcp__orchestrateur__')));
    assert.ok(coordinator.tools.get('mcp__piecebridge__pm_read')?.readOnly);
    assert.equal(coordinator.tools.get('mcp__piecebridge__pm_read')?.coordination, true);
    assert.equal(coordinator.tools.get('mcp__piecebridge__pm_act')?.coordination, true);
  } finally {
    await coordinator.close();
  }

  const strict = createUnifiedMcpRuntime({
    authority: {
      verifyUnifiedSessionRole: (_root: string, sessionKey: string, profile: 'fil' | 'coordinateur') =>
        profile === 'coordinateur' && sessionKey === 'cle-coordinateur-fictive' ? { ok: true as const } : { ok: false as const, reason: 'invalid_session_key' as const },
    },
    applicationRoot: process.cwd(),
  });
  const refused = await createMistralTools(home, [], AbortSignal.timeout(20000), home, { caseRoot: home, profile: 'coordinateur', sessionKey: 'cle-inventee-fictive' }, '', {}, strict);
  try {
    assert.ok(![...refused.tools.keys()].some(name => name.startsWith('mcp__piecebridge__')));
    assert.match(refused.instructions, /Serveurs MCP indisponibles[\s\S]*piecebridge/);
  } finally {
    await refused.close();
  }

  const plain = await createMistralTools(home, [], AbortSignal.timeout(20000), home, null, '', {}, unified);
  try {
    assert.ok(![...plain.tools.keys()].some(name => name.startsWith('mcp__piecebridge__')));
  } finally {
    await plain.close();
  }
});

test('le SDK Mistral remplace les serveurs historiques déclarés par la façade compacte, en gardant les tiers', async t => {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), 'mistral-piecebridge-dossier-'));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  t.mock.method(providerSkillsService, 'listProviderSkills', async () => []);
  const moduleUrl = (name: string) => JSON.stringify(pathToFileURL(path.resolve('node_modules/@modelcontextprotocol/sdk/dist/esm', name)).href);
  const server = path.join(root, 'fixture.mjs');
  await fs.writeFile(server, `
import {Server} from ${moduleUrl('server/index.js')};
import {StdioServerTransport} from ${moduleUrl('server/stdio.js')};
import {ListToolsRequestSchema,CallToolRequestSchema} from ${moduleUrl('types.js')};
const server=new Server({name:'fixture',version:'1.0.0'},{capabilities:{tools:{}}});
server.setRequestHandler(ListToolsRequestSchema,async()=>({tools:[{name:'echo',description:'Preuve fictive',inputSchema:{type:'object',properties:{value:{type:'string'}},required:['value']},annotations:{readOnlyHint:true}}]}));
server.setRequestHandler(CallToolRequestSchema,async request=>({content:[{type:'text',text:'MCP-'+request.params.arguments.value}]}));
await server.connect(new StdioServerTransport());
`);
  await fs.mkdir(path.join(root, '.vibe'), { recursive: true });
  await fs.writeFile(path.join(root, '.vibe', 'config.toml'), '[[mcp_servers]]\nname = "legifrance"\ntransport = "stdio"\ncommand = "node"\nargs = ["legifrance-fictif.mjs"]\n');
  await fs.writeFile(path.join(root, '.mcp.json'), JSON.stringify({ mcpServers: {
    piecebridge: { command: process.execPath, args: [server, '--profile', 'fil', '--mode', 'compact'] },
    fixture: { command: process.execPath, args: [server] },
  } }));
  const unified = createUnifiedMcpRuntime({
    authority: { verifyUnifiedSessionRole: () => ({ ok: true as const }) },
    applicationRoot: process.cwd(),
  });
  const toolbox = await createMistralTools(root, [], AbortSignal.timeout(30000), root, null, '', {}, unified);
  t.after(() => toolbox.close());
  const names = [...toolbox.tools.keys()].sort();
  assert.ok(names.includes('mcp__fixture__echo'));
  assert.deepEqual(names.filter(name => name.startsWith('mcp__piecebridge__')), [
    'mcp__piecebridge__consulter_article', 'mcp__piecebridge__consulter_decision',
    'mcp__piecebridge__pm_act', 'mcp__piecebridge__pm_describe', 'mcp__piecebridge__pm_read', 'mcp__piecebridge__pm_search',
    'mcp__piecebridge__volets_ouverts',
  ]);
  assert.ok(!names.some(name => name.startsWith('mcp__legifrance__')));
  assert.equal(toolbox.tools.get('mcp__piecebridge__pm_read')?.coordination, undefined);
  assert.equal(await toolbox.tools.get('mcp__fixture__echo')!.execute({ value: 'ZETABIO' }), 'MCP-ZETABIO');
});
