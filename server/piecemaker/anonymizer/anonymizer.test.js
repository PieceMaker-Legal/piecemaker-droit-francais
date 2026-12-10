/**
 * Bout en bout du proxy PII, contre un faux amont : un nom réel ne doit jamais
 * franchir la frontière réseau, et une réponse codée doit revenir en clair —
 * y compris quand le code arrive découpé sur plusieurs événements SSE.
 *
 * Le mapping utilisé est fictif et créé dans une base SQLite temporaire ; il
 * n'a aucun rapport avec le mapping de la machine.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import Database from 'better-sqlite3';

const require = createRequire(import.meta.url);
const { anonymize, buildDictionary, deanonymize } = require('./dictionary.cjs');
const { postThrough, startHudsuckerSession } = require('./hudsucker-fixture.cjs');
const { createSseRewriter, heldLength, rewriteJsonBody } = require('./rewrite.cjs');
const { installCursorGuard, resolveUpstream, writeTrustBundle } = require('./service.cjs');
const tls = require('node:tls');

const CODE = 'PERSONNE_PHYSIQUE_01';
const NAME = 'Jean Dupont';

function writeMappingDatabase(directory, entries) {
  const file = path.join(directory, 'auth.db');
  const database = new Database(file);
  database.exec(`
    CREATE TABLE piecemaker_nodes (project_id TEXT, id TEXT, label TEXT, PRIMARY KEY (project_id,id));
    CREATE TABLE piecemaker_mappings (project_id TEXT,node_id TEXT,real_value TEXT,masked_value TEXT,updated_at TEXT);
  `);
  const insertNode = database.prepare('INSERT OR IGNORE INTO piecemaker_nodes(project_id,id,label) VALUES(?,?,?)');
  const insertMapping = database.prepare('INSERT INTO piecemaker_mappings(project_id,node_id,real_value,masked_value,updated_at) VALUES(?,?,?,?,?)');
  entries.forEach((entry, index) => {
    const nodeId = `n${index}`;
    insertNode.run('p', nodeId, entry.label || entry.real);
    insertMapping.run('p', nodeId, entry.real, entry.masked, '2026-01-01T00:00:00.000Z');
  });
  database.close();
  return file;
}

function makeHome() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-anon-'));
  writeMappingDatabase(dir, [{ real: NAME, masked: CODE, label: NAME }]);
  return dir;
}

/** Faux amont : renvoie ce qu'il a reçu, plus une réponse codée du type demandé. */
function startUpstream(respond) {
  const seen = [];
  const server = http.createServer((req, res) => {
    const chunks = [];
    req.on('data', (chunk) => chunks.push(chunk));
    req.on('end', () => {
      seen.push({ url: req.url, body: Buffer.concat(chunks).toString('utf8') });
      respond(res);
    });
  });
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve({ seen, server, port: server.address().port }));
  });
}

let activeCa = null;

async function withProxy(homeDir, respond, run) {
  const upstream = await startUpstream(respond);
  const session = await startHudsuckerSession({
    databasePath: path.join(homeDir, 'auth.db'),
    upstreamPort: upstream.port,
  });
  activeCa = session.caFile;
  try {
    return await run({ origin: session.origin, seen: upstream.seen });
  } finally {
    activeCa = null;
    await session.close();
    await new Promise((resolve) => upstream.server.close(resolve));
  }
}

function post(origin, body, route = '/v1/messages', host = 'api.anthropic.com') {
  return postThrough(origin, activeCa, body, route, host);
}

/** Rend le texte reconstitué par un client, qui concatène les fragments dans l'ordre. */
function concatDeltas(answer, field) {
  const pattern = new RegExp(`"${field}":("(?:[^"\\\\]|\\\\.)*")`, 'g');
  return [...answer.matchAll(pattern)].map((match) => JSON.parse(match[1])).join('');
}

test('le nom réel ne franchit pas la frontière réseau', async () => {
  const homeDir = makeHome();
  const json = { content: [{ type: 'text', text: `Réponse sur ${CODE}.` }] };
  const answer = await withProxy(homeDir, (res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify(json));
  }, async ({ origin, seen }) => {
    const body = JSON.stringify({ messages: [{ role: 'user', content: `Analyse le contrat de ${NAME}.` }] });
    const received = await post(origin, body);
    assert.equal(seen.length, 1);
    assert.ok(!seen[0].body.includes(NAME), 'le nom réel a fuité vers l’amont');
    assert.ok(seen[0].body.includes(CODE), 'le code n’a pas été substitué');
    return received;
  });
  assert.ok(answer.includes(NAME), 'la réponse n’a pas été dé-anonymisée');
  assert.ok(!answer.includes(CODE), 'un code est resté visible dans la réponse');
});

test('un code découpé sur plusieurs événements SSE est recollé', async () => {
  const homeDir = makeHome();
  const fragments = ['Le client ', 'PERSONNE_', 'PHYSIQUE', '_01', ' a signé.'];
  const answer = await withProxy(homeDir, (res) => {
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.write('event: content_block_start\ndata: {"type":"content_block_start","index":0}\n\n');
    for (const text of fragments) {
      res.write(`event: content_block_delta\ndata: ${JSON.stringify({
        type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text },
      })}\n\n`);
    }
    res.write('event: content_block_stop\ndata: {"type":"content_block_stop","index":0}\n\n');
    res.end();
  }, ({ origin }) => post(origin, JSON.stringify({ stream: true, messages: [] })));

  assert.equal(concatDeltas(answer, 'text'), `Le client ${NAME} a signé.`);
});

test('sans mapping, le proxy est transparent', async () => {
  const homeDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-anon-vide-'));
  const payload = JSON.stringify({ messages: [{ role: 'user', content: `Bonjour ${NAME}.` }] });
  await withProxy(homeDir, (res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end('{"ok":true}');
  }, async ({ origin, seen }) => {
    const answer = await post(origin, payload);
    assert.equal(seen[0].body, payload);
    assert.equal(answer, '{"ok":true}');
  });
});

test('la réécriture JSON préserve les clés et transforme les valeurs imbriquées', () => {
  const rewritten = rewriteJsonBody(
    JSON.stringify({ [NAME]: { note: `vu par ${NAME}`, liste: [NAME] } }),
    (text) => text.split(NAME).join(CODE),
  );
  assert.equal(rewritten, JSON.stringify({ [NAME]: { note: `vu par ${CODE}`, liste: [CODE] } }));
});

test('les entités courtes exigent des frontières et des majuscules', () => {
  const dictionary = {
    empty: false,
    mapping: { Li: 'COURT_1', Max: 'COURT_2', Paul: 'MOYEN_1', Dupont: 'LONG_1' },
  };
  const apply = (text) => anonymize(text, dictionary);

  assert.equal(apply(`LI li ALI (LI) /LI/ _LI_ \"LI\" d'LI LI,`), `COURT_1 li ALI (COURT_1) /COURT_1/ _COURT_1_ \"COURT_1\" d'COURT_1 COURT_1,`);
  assert.equal(apply('Max max MAX xMAXx'), 'Max max COURT_2 xMAXx');
  assert.equal(apply('Paul paul (PAUL) pauliste _Paul_'), 'MOYEN_1 MOYEN_1 (MOYEN_1) pauliste _MOYEN_1_');
  assert.equal(apply('Dupont xduponty DUPONT.pdf'), 'LONG_1 xLONG_1y LONG_1.pdf');
});

test('une filiale au nom plus long garde son propre code', () => {
  const dictionary = { empty: false, mapping: { Calice: 'SA_01', 'Calice International': 'PERS_MORALE_01' } };
  assert.equal(
    anonymize('Calice International, filiale de Calice, assigne Calice.', dictionary),
    'PERS_MORALE_01, filiale de SA_01, assigne SA_01.',
  );
});

test('un code posé à l’aller n’est jamais recodé par une entité plus courte', () => {
  const dictionary = buildDictionary({
    mapping: { 'Société Exemple SAS': 'SA_10', Exemple: 'SA_10', SA: 'SA_11' },
    reverse_mapping: { SA_10: ['Société Exemple SAS', 'Exemple'], SA_11: ['SA'] },
  }, 1);
  const coded = anonymize('Lettre_par_Exemple_SA.pdf', dictionary);
  assert.equal(coded, 'Lettre_par_SA_10_SA_11.pdf');
  assert.equal(anonymize(deanonymize(coded, dictionary), dictionary), coded);
});

test('les identifiants d’appel et de résultat restent appariés', () => {
  const toolUseId = 'toolu_01JeanDupont_X';
  const payload = {
    messages: [
      { role: 'assistant', content: [{ type: 'tool_use', id: toolUseId, name: 'rechercher', input: {} }] },
      { role: 'user', content: [{ type: 'tool_result', tool_use_id: toolUseId, content: 'Résultat' }] },
    ],
  };
  const rewritten = JSON.parse(rewriteJsonBody(
    JSON.stringify(payload),
    (text) => text.split('JeanDupont').join(CODE),
  ));

  assert.equal(rewritten.messages[0].content[0].id, toolUseId);
  assert.equal(rewritten.messages[1].content[0].tool_use_id, toolUseId);
});

test('le nom d’outil d’une référence d’outil reste intact', () => {
  const payload = {
    messages: [{ role: 'user', content: [{ type: 'tool_reference', tool_name: 'mcp__JeanDupont__lire' }] }],
  };
  const rewritten = JSON.parse(rewriteJsonBody(
    JSON.stringify(payload),
    (text) => text.split('JeanDupont').join(CODE),
  ));

  assert.equal(rewritten.messages[0].content[0].tool_name, 'mcp__JeanDupont__lire');
});

test('les schémas gardent leur contrat et anonymisent leurs données', () => {
  const payload = {
    max_tokens: 1000,
    tools: [{
      name: NAME,
      description: `Recherche ${NAME}`,
      input_schPERS_MORALE_7: {
        type: 'object',
        properties: { client: { type: 'string', enum: [NAME] } },
        required: ['client'],
      },
    }],
  };
  const rewritten = JSON.parse(rewriteJsonBody(
    JSON.stringify(payload),
    (text) => text.split(NAME).join(CODE),
  ));
  const functionCall = JSON.parse(rewriteJsonBody(
    JSON.stringify({
      function_call: { name: 'rechercher', arguments: JSON.stringify({ client: CODE }) },
      content: [{ type: 'tool_use', id: 'toolu_1', name: 'rechercher', input: { id: CODE } }],
    }),
    (text) => text.split(CODE).join(NAME),
  ));

  assert.equal(rewritten.max_tokens, 1000);
  assert.equal(rewritten.tools[0].name, NAME);
  assert.equal(rewritten.tools[0].description, `Recherche ${CODE}`);
  assert.equal(rewritten.tools[0].input_schPERS_MORALE_7.type, 'object');
  assert.deepEqual(rewritten.tools[0].input_schPERS_MORALE_7.required, ['client']);
  assert.deepEqual(rewritten.tools[0].input_schPERS_MORALE_7.properties.client.enum, [CODE]);
  assert.equal(functionCall.function_call.name, 'rechercher');
  assert.deepEqual(JSON.parse(functionCall.function_call.arguments), { client: NAME });
  assert.equal(functionCall.content[0].id, 'toolu_1');
  assert.deepEqual(functionCall.content[0].input, { id: NAME });
});

test('la retenue de fin de tampon est bornée', () => {
  assert.equal(heldLength('Bonjour PERSONNE_'), 'PERSONNE_'.length);
  assert.equal(heldLength('fin de phrase. '), 0);
  assert.equal(heldLength('x'.repeat(500)), 0, 'un mot démesuré ne doit pas être retenu');
});

test('un flux SSE non terminé est vidé à la fermeture', () => {
  const rewriter = createSseRewriter((text) => text.toUpperCase());
  rewriter.push(`event: content_block_delta\ndata: ${JSON.stringify({
    type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'reste' },
  })}\n\n`);
  assert.match(rewriter.end(), /RESTE/);
});

test('une base locale préexistante est ignorée, une base distante est respectée', () => {
  assert.equal(resolveUpstream('http://127.0.0.1:4000/anthropic'), 'https://api.anthropic.com');
  assert.equal(resolveUpstream(undefined), 'https://api.anthropic.com');
  assert.equal(resolveUpstream('https://gateway.exemple.fr'), 'https://gateway.exemple.fr');
});

test('Codex : un code découpé dans un flux Responses est recollé', async () => {
  const homeDir = makeHome();
  const fragments = ['Le client ', 'PERSONNE_', 'PHYSIQUE', '_01', ' a signé.'];
  const answer = await withProxy(homeDir, (res) => {
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    for (const delta of fragments) {
      res.write(`event: response.output_text.delta\ndata: ${JSON.stringify({
        type: 'response.output_text.delta', item_id: 'msg_1', output_index: 0, content_index: 0, delta,
      })}\n\n`);
    }
    res.write('event: response.completed\ndata: {"type":"response.completed"}\n\n');
    res.end();
  }, ({ origin }) => post(origin, JSON.stringify({ stream: true }), '/chatgpt/responses'));

  assert.equal(concatDeltas(answer, 'delta'), `Le client ${NAME} a signé.`);
  assert.ok(!answer.includes(CODE), 'un code est resté visible dans le flux Responses');
});

test('opencode : un code découpé dans un flux Chat Completions est recollé', async () => {
  const homeDir = makeHome();
  const fragments = ['Le client ', 'PERSONNE_', 'PHYSIQUE', '_01', ' a signé.'];
  const answer = await withProxy(homeDir, (res) => {
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    for (const content of fragments) {
      res.write(`data: ${JSON.stringify({ choices: [{ index: 0, delta: { content }, finish_reason: null }] })}\n\n`);
    }
    res.write('data: [DONE]\n\n');
    res.end();
  }, ({ origin }) => post(origin, JSON.stringify({ stream: true }), '/openai/v1/chat/completions'));

  assert.equal(concatDeltas(answer, 'content'), `Le client ${NAME} a signé.`);
  assert.ok(answer.includes('[DONE]'), 'la sentinelle de fin a disparu');
});

test('Anthropic réidentifie les arguments fragmentés d’un outil', () => {
  const rewriter = createSseRewriter((text) => text.split(CODE).join(NAME));
  const fragments = ['{"client":"PERSONNE_', 'PHYSIQUE_01', '"}'];
  let answer = '';
  for (const partial_json of fragments) {
    answer += rewriter.push(`event: content_block_delta\ndata: ${JSON.stringify({
      type: 'content_block_delta', index: 0, delta: { type: 'input_json_delta', partial_json },
    })}\n\n`);
  }
  answer += rewriter.push('event: content_block_stop\ndata: {"type":"content_block_stop","index":0}\n\n');
  answer += rewriter.end();
  const argumentsText = answer
    .split('\n')
    .filter((line) => line.startsWith('data: {'))
    .map((line) => JSON.parse(line.slice(6)).delta?.partial_json || '')
    .join('');
  assert.deepEqual(JSON.parse(argumentsText), { client: NAME });
});

test('Responses réidentifie les arguments fragmentés d’un outil', () => {
  const rewriter = createSseRewriter((text) => text.split(CODE).join(NAME));
  const fragments = ['{"client":"PERSONNE_', 'PHYSIQUE_01', '"}'];
  let answer = '';
  for (const delta of fragments) {
    answer += rewriter.push(`event: response.function_call_arguments.delta\ndata: ${JSON.stringify({
      type: 'response.function_call_arguments.delta', item_id: 'call_1', output_index: 0, delta,
    })}\n\n`);
  }
  answer += rewriter.push('event: response.function_call_arguments.done\ndata: {"type":"response.function_call_arguments.done","item_id":"call_1","output_index":0}\n\n');
  answer += rewriter.end();
  const argumentsText = answer
    .split('\n')
    .filter((line) => line.startsWith('data: {'))
    .map((line) => JSON.parse(line.slice(6)).delta || '')
    .join('');
  assert.deepEqual(JSON.parse(argumentsText), { client: NAME });
});

test('Chat Completions réidentifie les arguments fragmentés d’un outil', () => {
  const rewriter = createSseRewriter((text) => text.split(CODE).join(NAME));
  const fragments = ['{"client":"PERSONNE_', 'PHYSIQUE_01', '"}'];
  let answer = '';
  fragments.forEach((argumentsText, index) => {
    answer += rewriter.push(`data: ${JSON.stringify({
      choices: [{
        index: 0,
        delta: { tool_calls: [{ index: 0, function: { ...(index === 0 ? { name: 'rechercher' } : {}), arguments: argumentsText } }] },
        finish_reason: null,
      }],
    })}\n\n`);
  });
  answer += rewriter.push('data: {"choices":[{"index":0,"delta":{},"finish_reason":"tool_calls"}]}\n\n');
  answer += rewriter.end();
  const argumentsText = answer
    .split('\n')
    .filter((line) => line.startsWith('data: {'))
    .map((line) => JSON.parse(line.slice(6)))
    .flatMap((event) => event.choices || [])
    .flatMap((choice) => choice.delta?.tool_calls || [])
    .map((toolCall) => toolCall.function?.arguments || '')
    .join('');
  assert.deepEqual(JSON.parse(argumentsText), { client: NAME });
});
test('un chemin d’API est filtré quel que soit son préfixe', async () => {
  const homeDir = makeHome();
  await withProxy(homeDir, (res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end('{"ok":true}');
  }, async ({ origin, seen }) => {
    const answer = await post(origin, JSON.stringify({ note: NAME }), '/v1/messages');
    assert.equal(seen.length, 1);
    assert.ok(seen[0].body.includes(CODE));
    assert.ok(!seen[0].body.includes(NAME));
    assert.equal(answer, '{"ok":true}');
  });
});

test('le premier événement SSE part avant la fin du flux', async () => {
  const homeDir = makeHome();
  let release = () => {};
  const hold = new Promise((resolve) => { release = resolve; });
  const { ProxyAgent, fetch } = await import('undici');
  const answer = await withProxy(homeDir, async (res) => {
    res.writeHead(200, { 'content-type': 'text/event-stream' });
    res.write(`event: content_block_delta\ndata: ${JSON.stringify({
      type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: 'Bonjour. ' },
    })}\n\n`);
    await hold;
    res.write(`event: content_block_delta\ndata: ${JSON.stringify({
      type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: CODE },
    })}\n\n`);
    res.write('event: content_block_stop\ndata: {"type":"content_block_stop","index":0}\n\n');
    res.end();
  }, async ({ origin }) => {
    const agent = new ProxyAgent({ uri: origin, requestTls: { ca: fs.readFileSync(activeCa) } });
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ stream: true }),
      dispatcher: agent,
    });
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let text = '';
    const deadline = Date.now() + 4000;
    while (Date.now() < deadline) {
      const next = await Promise.race([
        reader.read(),
        new Promise((resolve) => setTimeout(() => resolve({ timedOut: true }), Math.max(1, deadline - Date.now()))),
      ]);
      if (next.timedOut) break;
      if (next.done) break;
      text += decoder.decode(next.value, { stream: true });
      if (text.includes('Bonjour')) release();
    }
    return text;
  });
  assert.ok(answer.includes('Bonjour'), 'le premier token n’est pas sorti avant la fin du flux');
  assert.ok(answer.includes(NAME), 'le code tenu jusqu’à la fin du bloc n’a pas été réidentifié');
});

test('Cursor : le shim refuse tant qu’un mapping existe', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-cursor-'));
  const binDir = path.join(dir, 'bin');
  const mappingFile = path.join(dir, 'central-mapping.json');
  const { file } = installCursorGuard({ binDir, mappingFile });

  const { execFileSync } = require('node:child_process');
  const run = () => {
    try {
      execFileSync(file, [], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
        env: { ...process.env, PATH: '/usr/bin:/bin' },
      });
      return { code: 0, stderr: '' };
    } catch (error) {
      return { code: error.status, stderr: String(error.stderr || '') };
    }
  };

  fs.writeFileSync(mappingFile, '{"mapping":{}}');
  const blocked = run();
  assert.equal(blocked.code, 78, 'le shim n’a pas bloqué alors qu’un mapping existe');
  assert.match(blocked.stderr, /PieceMaker/);

  // Sans mapping, le shim relaie : ici `cursor-agent` est absent, donc l’échec
  // vient du shell (127) et non du refus (78) — le garde-fou s’est bien effacé.
  fs.rmSync(mappingFile);
  assert.notEqual(run().code, 78);
});

function variantsDictionary() {
  return buildDictionary({
    mapping: { 'Jean Dupont': CODE, 'M. Dupont': CODE, Dupont: CODE, US: 'ADRESSE_01' },
    reverse_mapping: { [CODE]: ['Jean Dupont', 'M. Dupont'], ADRESSE_01: ['US'] },
  }, 1);
}

test('le dictionnaire expose les orthographes que le moteur code vraiment', () => {
  const dictionary = variantsDictionary();

  assert.equal(dictionary.canonical[CODE], 'Jean Dupont');
  assert.deepEqual(dictionary.displayNames, ['Jean Dupont', 'M. Dupont', 'Dupont']);
  assert.deepEqual(dictionary.displayAcronyms, ['US']);
});

test('tout ce qui est surligné est codé par le moteur, quelle que soit la casse', () => {
  const dictionary = variantsDictionary();

  for (const name of dictionary.displayNames) {
    for (const written of [name, name.toLocaleLowerCase(), name.toLocaleUpperCase()]) {
      const coded = anonymize(`avant ${written} après`, dictionary);
      assert.equal(coded.includes(written), false, `laissé en clair : ${written}`);
      assert.equal(coded.includes(CODE), true, `non codé : ${written}`);
    }
  }

  for (const acronym of dictionary.displayAcronyms) {
    assert.equal(anonymize(`avant ${acronym} après`, dictionary).includes('ADRESSE_01'), true);
  }
});

test('un nom dans un fuseau IANA revient à l\'humain', () => {
  const dictionary = buildDictionary({
    mapping: { Zetaville: 'ADRESSE_01' },
    reverse_mapping: { ADRESSE_01: ['Zetaville'] },
  }, 1);
  const banner = "You've hit your weekly limit · resets 7am (Europe/ADRESSE_01)";

  assert.equal(anonymize('Europe/Zetaville', dictionary), 'Europe/ADRESSE_01');
  assert.equal(deanonymize(banner, dictionary), banner.replace('ADRESSE_01', 'Zetaville'));
});

test('Chat Completions restitue le texte d\'un refus', () => {
  const rewriter = createSseRewriter((text) => text.replaceAll('ADRESSE_01', 'Zetaville'));
  const output = rewriter.push(`data: ${JSON.stringify({
    choices: [{ index: 0, delta: { refusal: 'Europe/ADRESSE_01' }, finish_reason: null }],
  })}\n\n`) + rewriter.end();
  const refusal = output
    .split('\n')
    .filter((line) => line.startsWith('data: {'))
    .map((line) => JSON.parse(line.slice(6)).choices?.[0]?.delta?.refusal || '')
    .join('');

  assert.equal(output.includes('ADRESSE_01'), false);
  assert.equal(refusal, 'Europe/Zetaville');
});

test('le retour à l\'humain ignore la casse du code et rend la forme principale', () => {
  const dictionary = variantsDictionary();

  assert.equal(deanonymize(`voir ${CODE}`, dictionary), 'voir Jean Dupont');
  assert.equal(deanonymize(`voir ${CODE.toLowerCase()}`, dictionary), 'voir Jean Dupont');
  assert.equal(deanonymize('voir Personne_Physique_01', dictionary), 'voir Jean Dupont');
});

test('un code soudé au mot précédent par le masquage non borné revient à l\'humain', () => {
  const dictionary = buildDictionary({
    mapping: { Exemplon: 'PAYS_01' },
    reverse_mapping: { PAYS_01: ['Exemplon'] },
  }, 1);
  const url = 'https://www.contreexemplon.gouv.fr/codes/article_lc/FAKE000000000001';
  const coded = anonymize(url, dictionary);

  assert.equal(coded, 'https://www.contrePAYS_01.gouv.fr/codes/article_lc/FAKE000000000001');
  assert.equal(deanonymize(coded, dictionary), url);
});

test('un code soudé à un mot garde l\'orthographe d\'une entité en plusieurs mots', () => {
  const dictionary = buildDictionary({
    mapping: { 'Jean Dupont': 'PERSONNE_1' },
    reverse_mapping: { PERSONNE_1: ['Jean Dupont'] },
  }, 1);
  const text = 'ContactJean Dupont';
  const coded = anonymize(text, dictionary);

  assert.equal(coded, 'ContactPERSONNE_1');
  assert.equal(deanonymize(coded, dictionary), text);
});

test('un code précédé d\'un chiffre n\'est pas réidentifié, un code soudé à un soulignement l\'est', () => {
  const dictionary = buildDictionary({
    mapping: { 'Jean Dupont': 'PERSONNE_1', 'Anne Martin': 'PERSONNE_12' },
    reverse_mapping: { PERSONNE_1: ['Jean Dupont'], PERSONNE_12: ['Anne Martin'] },
  }, 1);

  assert.equal(deanonymize('PERSONNE_1234', dictionary), 'PERSONNE_1234');
  assert.equal(deanonymize('2PERSONNE_1', dictionary), '2PERSONNE_1');
  assert.equal(deanonymize('_PERSONNE_1', dictionary), '_Jean Dupont');
});

test('le bundle de confiance garde les racines publiques et ajoute l’autorité locale', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'piecemaker-trust-'));
  try {
    const caFile = path.join(directory, 'ca.crt');
    const localCa = '-----BEGIN CERTIFICATE-----\nLOCALE\n-----END CERTIFICATE-----';
    fs.writeFileSync(caFile, `${localCa}\n`);
    const bundle = fs.readFileSync(writeTrustBundle(caFile, path.join(directory, 'bundle.pem')), 'utf8');
    assert.ok(bundle.includes(tls.rootCertificates[0]));
    assert.ok(bundle.includes(localCa));
    assert.equal(bundle.match(/BEGIN CERTIFICATE/g).length, tls.rootCertificates.length + 1);
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

test('les événements finaux Responses (.done, completed) et Anthropic (content_block_start) sont restitués', () => {
  const rewriter = createSseRewriter((text) => text.replaceAll('PERSONNE_PHYSIQUE_01', 'Jean Dupont'));
  const events = [
    { type: 'response.output_text.done', item_id: 'i1', text: 'Signé par PERSONNE_PHYSIQUE_01.' },
    { type: 'response.output_item.done', item: { id: 'i1', type: 'message', content: [{ type: 'output_text', text: 'Signé par PERSONNE_PHYSIQUE_01.' }] } },
    { type: 'response.completed', response: { id: 'r1', output: [{ type: 'message', content: [{ type: 'output_text', text: 'Signé par PERSONNE_PHYSIQUE_01.' }] }] } },
    { type: 'content_block_start', index: 0, content_block: { type: 'text', text: 'PERSONNE_PHYSIQUE_01' } },
  ];
  const output = rewriter.push(events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join('')) + rewriter.end();
  assert.ok(!output.includes('PERSONNE_PHYSIQUE_01'), output);
  assert.equal(output.split('Jean Dupont').length - 1, 4);
  assert.ok(output.includes('"id":"r1"'));
});

const MASK = (text) => text.replace(/dupont/gi, 'PSEUDO');

function assertNoLeak(serialized, spared) {
  let rest = serialized;
  for (const token of spared) rest = rest.split(token).join('');
  assert.ok(!/dupont/i.test(rest), rest);
}

test('Anthropic : aucun nom d’outil ni de serveur MCP n’est pseudonymisé, le reste l’est', () => {
  const payload = {
    system: [{ type: 'text', text: 'Outils différés :\nmcp__dupont__lire\nlire_dupont\nClient : Jean Dupont.' }],
    tools: [
      { name: 'mcp__dupont__lire', description: 'Lit le dossier de Jean Dupont via mcp__dupont__lire.', input_schema: { type: 'object' } },
      { name: 'lire_dupont', description: 'Voir lire_dupont, pas Dupont.', input_schema: { type: 'object' } },
    ],
    mcp_servers: [{ type: 'url', name: 'dupont', url: 'https://exemple.test/mcp', tool_configuration: { allowed_tools: ['lire_dupont'] } }],
    tool_choice: { type: 'tool', name: 'lire_dupont' },
    messages: [
      { role: 'user', content: [{ type: 'text', text: '<system-reminder>mcp__dupont__lire est prêt. Jean Dupont attend.</system-reminder>' }] },
      { role: 'assistant', content: [
        { type: 'server_tool_use', id: 's1', name: 'lire_dupont', input: { q: 'Dupont' } },
        { type: 'mcp_tool_use', id: 'm1', name: 'lire_dupont', server_name: 'dupont', input: { q: 'Dupont' } },
        { type: 'tool_use', id: 't1', name: 'mcp__dupont__lire', input: { q: 'Dupont' } },
      ] },
      { role: 'user', content: [
        { type: 'tool_result', tool_use_id: 't1', content: [{ type: 'tool_reference', tool_name: 'mcp__dupont__lire' }] },
        { type: 'text', text: 'Pièce de Dupont, outil mcp__dupont__lire.' },
      ] },
    ],
  };
  const output = rewriteJsonBody(JSON.stringify(payload), MASK);
  const rewritten = JSON.parse(output);

  assert.equal(rewritten.system[0].text, 'Outils différés :\nmcp__dupont__lire\nlire_dupont\nClient : Jean PSEUDO.');
  assert.equal(rewritten.tools[0].name, 'mcp__dupont__lire');
  assert.equal(rewritten.tools[0].description, 'Lit le dossier de Jean PSEUDO via mcp__dupont__lire.');
  assert.equal(rewritten.tools[1].description, 'Voir lire_dupont, pas PSEUDO.');
  assert.equal(rewritten.mcp_servers[0].name, 'dupont');
  assert.deepEqual(rewritten.mcp_servers[0].tool_configuration.allowed_tools, ['lire_dupont']);
  assert.deepEqual(rewritten.tool_choice, payload.tool_choice);
  assert.equal(rewritten.messages[0].content[0].text, '<system-reminder>mcp__dupont__lire est prêt. Jean PSEUDO attend.</system-reminder>');
  const [server, mcp, tool] = rewritten.messages[1].content;
  assert.equal(server.name, 'lire_dupont');
  assert.equal(mcp.name, 'lire_dupont');
  assert.equal(mcp.server_name, 'dupont');
  assert.equal(tool.name, 'mcp__dupont__lire');
  assert.equal(tool.input.q, 'PSEUDO');
  assert.equal(rewritten.messages[2].content[0].content[0].tool_name, 'mcp__dupont__lire');
  assert.equal(rewritten.messages[2].content[1].text, 'Pièce de PSEUDO, outil mcp__dupont__lire.');
  assertNoLeak(output, ['mcp__dupont__lire', 'lire_dupont', '"name":"dupont"', '"server_name":"dupont"']);
});

test('un nom d’outil connu n’épargne que son jeton exact', () => {
  const payload = {
    tools: [{ name: 'lire_dupont', input_schema: { type: 'object' } }],
    messages: [{ role: 'user', content: 'lire_dupont_bis, xlire_dupont, Dupont, mcp__dupont et lire_dupont.' }],
  };
  const rewritten = JSON.parse(rewriteJsonBody(JSON.stringify(payload), MASK));

  assert.equal(rewritten.messages[0].content, 'lire_PSEUDO_bis, xlire_PSEUDO, PSEUDO, mcp__PSEUDO et lire_dupont.');
});

test('Responses : noms de fonction, d’outil personnalisé et de serveur MCP intacts', () => {
  const payload = {
    instructions: 'Appelle lire_dupont ou mcp__dupont__lire pour Jean Dupont.',
    tools: [
      { type: 'function', name: 'lire_dupont', description: 'Dossier Dupont.', parameters: { type: 'object' } },
      { type: 'custom', name: 'mcp__dupont__lire' },
      { type: 'mcp', server_label: 'dupont', server_url: 'https://exemple.test/mcp', allowed_tools: ['lire_dupont'] },
    ],
    tool_choice: { type: 'function', name: 'lire_dupont' },
    input: [
      { type: 'function_call', call_id: 'c1', name: 'lire_dupont', arguments: '{"q":"Dupont"}' },
      { type: 'custom_tool_call', call_id: 'c2', name: 'mcp__dupont__lire', input: 'Dupont' },
      { type: 'mcp_call', id: 'm1', name: 'lire_dupont', server_label: 'dupont', arguments: '{"q":"Dupont"}', output: 'Dupont' },
      { type: 'mcp_list_tools', id: 'l1', server_label: 'dupont', tools: [{ name: 'lire_dupont', input_schema: {} }] },
      { type: 'mcp_approval_request', id: 'a1', name: 'lire_dupont', server_label: 'dupont', arguments: '{}' },
    ],
  };
  const output = rewriteJsonBody(JSON.stringify(payload), MASK);
  const rewritten = JSON.parse(output);

  assert.equal(rewritten.instructions, 'Appelle lire_dupont ou mcp__dupont__lire pour Jean PSEUDO.');
  assert.deepEqual(rewritten.tools.map((tool) => tool.name ?? tool.server_label), ['lire_dupont', 'mcp__dupont__lire', 'dupont']);
  assert.deepEqual(rewritten.tools[2].allowed_tools, ['lire_dupont']);
  assert.equal(rewritten.tools[0].description, 'Dossier PSEUDO.');
  const [call, custom, mcp, list, approval] = rewritten.input;
  assert.equal(call.name, 'lire_dupont');
  assert.equal(call.arguments, '{"q":"PSEUDO"}');
  assert.equal(custom.name, 'mcp__dupont__lire');
  assert.equal(custom.input, 'PSEUDO');
  assert.equal(mcp.name, 'lire_dupont');
  assert.equal(mcp.server_label, 'dupont');
  assert.equal(mcp.output, 'PSEUDO');
  assert.equal(list.server_label, 'dupont');
  assert.equal(list.tools[0].name, 'lire_dupont');
  assert.equal(approval.name, 'lire_dupont');
  assert.equal(approval.server_label, 'dupont');
  assertNoLeak(output, ['mcp__dupont__lire', 'lire_dupont', '"server_label":"dupont"']);
});

test('Chat Completions et Mistral : noms de fonction intacts dans les définitions, appels et résultats', () => {
  const payload = {
    tools: [{ type: 'function', function: { name: 'lire_dupont', description: 'Dossier Dupont.', parameters: { type: 'object' } } }],
    tool_choice: { type: 'function', function: { name: 'lire_dupont' } },
    messages: [
      { role: 'system', content: 'Outils : lire_dupont, mcp__dupont__lire. Client : Jean Dupont.' },
      { role: 'assistant', content: null, tool_calls: [{ id: 'c1', type: 'function', function: { name: 'lire_dupont', arguments: '{"q":"Dupont"}' } }] },
      { role: 'tool', tool_call_id: 'c1', name: 'lire_dupont', content: 'Dupont' },
      { role: 'function', name: 'mcp__dupont__lire', content: 'Dupont' },
    ],
  };
  const output = rewriteJsonBody(JSON.stringify(payload), MASK);
  const rewritten = JSON.parse(output);

  assert.equal(rewritten.tools[0].function.name, 'lire_dupont');
  assert.equal(rewritten.tools[0].function.description, 'Dossier PSEUDO.');
  assert.deepEqual(rewritten.tool_choice, payload.tool_choice);
  assert.equal(rewritten.messages[0].content, 'Outils : lire_dupont, mcp__dupont__lire. Client : Jean PSEUDO.');
  assert.equal(rewritten.messages[1].tool_calls[0].function.name, 'lire_dupont');
  assert.equal(rewritten.messages[1].tool_calls[0].function.arguments, '{"q":"PSEUDO"}');
  assert.equal(rewritten.messages[2].name, 'lire_dupont');
  assert.equal(rewritten.messages[2].content, 'PSEUDO');
  assert.equal(rewritten.messages[3].name, 'mcp__dupont__lire');
  assert.equal(rewritten.messages[3].content, 'PSEUDO');
  assertNoLeak(output, ['mcp__dupont__lire', 'lire_dupont']);
});

test('réponse JSON : les noms d’outils ne sont pas touchés au retour', () => {
  const unmask = (text) => text.replace(/dupont/gi, 'Martin');
  const payload = {
    content: [
      { type: 'text', text: 'J’appelle mcp__dupont__lire pour Dupont.' },
      { type: 'tool_use', id: 't1', name: 'mcp__dupont__lire', input: {} },
      { type: 'mcp_tool_use', id: 'm1', name: 'lire_dupont', server_name: 'dupont', input: {} },
    ],
  };
  const rewritten = JSON.parse(rewriteJsonBody(JSON.stringify(payload), unmask));

  assert.equal(rewritten.content[0].text, 'J’appelle mcp__dupont__lire pour Martin.');
  assert.equal(rewritten.content[1].name, 'mcp__dupont__lire');
  assert.equal(rewritten.content[2].name, 'lire_dupont');
  assert.equal(rewritten.content[2].server_name, 'dupont');
});

test('flux SSE : les noms d’outils restent intacts pour chaque fournisseur', () => {
  const rewriter = createSseRewriter(MASK);
  const events = [
    { type: 'content_block_start', index: 0, content_block: { type: 'server_tool_use', id: 's1', name: 'lire_dupont', input: {} } },
    { type: 'content_block_start', index: 1, content_block: { type: 'mcp_tool_use', id: 'm1', name: 'lire_dupont', server_name: 'dupont', input: {} } },
    { type: 'content_block_start', index: 2, content_block: { type: 'tool_use', id: 't1', name: 'mcp__dupont__lire', input: {} } },
    { type: 'content_block_delta', index: 3, delta: { type: 'text_delta', text: 'Outil mcp__du' } },
    { type: 'content_block_delta', index: 3, delta: { type: 'text_delta', text: 'pont__lire pour Dupont.' } },
    { type: 'content_block_stop', index: 3 },
    { type: 'response.output_item.added', output_index: 0, item: { type: 'mcp_call', id: 'm2', name: 'lire_dupont', server_label: 'dupont' } },
    { type: 'response.output_item.added', output_index: 1, item: { type: 'function_call', id: 'f1', call_id: 'c1', name: 'lire_dupont', arguments: '' } },
    { type: 'response.function_call_arguments.done', item_id: 'f1', output_index: 1, name: 'lire_dupont', arguments: '{"q":"Dupont"}' },
    { id: 'k1', choices: [{ index: 0, delta: { tool_calls: [{ index: 0, id: 'c1', type: 'function', function: { name: 'lire_dupont', arguments: '' } }] } }] },
  ];
  const output = rewriter.push(events.map((event) => `data: ${JSON.stringify(event)}\n\n`).join('')) + rewriter.end();
  const parsed = output.split('\n').filter((line) => line.startsWith('data: {')).map((line) => JSON.parse(line.slice(6)));
  const text = parsed.filter((event) => event.index === 3 && event.delta).map((event) => event.delta.text).join('');

  assert.equal(parsed[0].content_block.name, 'lire_dupont');
  assert.equal(parsed[1].content_block.name, 'lire_dupont');
  assert.equal(parsed[1].content_block.server_name, 'dupont');
  assert.equal(parsed[2].content_block.name, 'mcp__dupont__lire');
  assert.equal(text, 'Outil mcp__dupont__lire pour PSEUDO.');
  const mcpItem = parsed.find((event) => event.item?.type === 'mcp_call').item;
  assert.equal(mcpItem.name, 'lire_dupont');
  assert.equal(mcpItem.server_label, 'dupont');
  assert.equal(parsed.find((event) => event.item?.type === 'function_call').item.name, 'lire_dupont');
  const done = parsed.find((event) => event.type === 'response.function_call_arguments.done');
  assert.equal(done.name, 'lire_dupont');
  assert.equal(done.arguments, '{"q":"PSEUDO"}');
  assert.equal(parsed.find((event) => event.choices).choices[0].delta.tool_calls[0].function.name, 'lire_dupont');
});
