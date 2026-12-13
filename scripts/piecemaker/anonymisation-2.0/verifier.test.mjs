import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import Database from 'better-sqlite3';
import { review } from './verifier.mjs';

function fixture(t, text = 'Jean Dupont représente ZETABIO.') {
  const dir = mkdtempSync(join(tmpdir(), 'pm-verification-'));
  const source = join(dir, 'piece.md');
  const path = join(dir, 'auth.db');
  const env = process.env;
  process.env = { ...env, DATABASE_PATH: path, OPENAI_API_KEY: 'test' };
  const db = new Database(path);
  t.after(() => {
    process.env = env;
    db.close();
    rmSync(dir, { recursive: true, force: true });
  });
  db.exec('CREATE TABLE projects(project_id,project_path); CREATE TABLE piecemaker_nodes(project_id,id,label); CREATE TABLE piecemaker_mappings(project_id,node_id,real_value,masked_value,updated_at)');
  db.prepare('INSERT INTO projects VALUES (?,?)').run('projet', dir);
  function add(code, name, id = code) {
    db.prepare('INSERT INTO piecemaker_nodes VALUES (?,?,?)').run('projet', id, name);
    db.prepare('INSERT INTO piecemaker_mappings VALUES (?,?,?,?,?)').run('projet', id, name, code, '2026');
  }
  add('PERS_1', 'Jean Dupont');
  add('ORG_2', 'ZETABIO');
  writeFileSync(source, text);
  const args = ['projet', dir, 'piece.md'];
  const run = (...options) => review([...args, ...options]);
  async function send(...options) {
    const { empreinte } = await run(...options);
    return run(...options, '--envoyer', empreinte, '--plafond', '1');
  }
  const network = t.mock.method(globalThis, 'fetch', () => { throw new Error('Réseau interdit'); });
  return { dir, path, source, args, add, run, send, network };
}

function answer(body, reason = 'ok') {
  const { cibles } = JSON.parse(body.messages[1].content);
  const avis = cibles.map(code => ({ code, motif: reason, extrait: ['ok', 'incertain'].includes(reason) ? 0 : 1 }));
  return {
    choices: [{ finish_reason: 'stop', message: { content: JSON.stringify({ avis }) } }],
    usage: { prompt_tokens: 100, completion_tokens: 20 },
  };
}

test('isole la base, masque les coordonnées et conserve les mentions dans les fenêtres fusionnées', async t => {
  const filler = 'mot '.repeat(60);
  const f = fixture(t, filler + 'Jean Dupont et Jean Dupont, abc@example.invalid +33 6 01 02 03 04 https://example.invalid ZETABIO_annexe ' + filler + 'Jean Dupont');
  const plan = await f.run('--apercu', '--grouper');
  assert.equal(plan.etapes[0].requetes, 1);
  const content = plan.apercu[0][0].messages[1].content;
  assert.doesNotMatch(content, /Dupont|example|https|01 02|ZETABIO/);
  const { extraits } = JSON.parse(content);
  assert.equal(extraits.length, 2);
  assert.equal(extraits.join('').match(/PERS_1/g).length, 3);
  assert.match(extraits[0], /ORG_2_annexe/);
  assert.equal(extraits[0].split('PERS_1')[0].trim().split(' ').length, 24);
  assert.equal(f.network.mock.callCount(), 0);
  assert.equal(existsSync(f.path + '.revue.sqlite'), false);
  await assert.rejects(review(['autre', f.dir, 'piece.md']), /correspond pas/);
  await assert.rejects(review(['projet', f.dir, import.meta.filename]), /Markdown/);
});

test('un numéro de téléphone adjacent ne supprime pas le pseudonyme', async t => {
  const f = fixture(t, 'Jean Dupont 06 01 02 03 04');
  const plan = await f.run('--apercu');
  const content = plan.apercu[0][0].messages[1].content;
  assert.match(content, /PERS_1 \s*\[MASQUÉ\]/);
  assert.doesNotMatch(content, /06 01/);
});

test('export reproductible sans écraser une édition', t => {
  const f = fixture(t);
  const run = () => spawnSync(process.execPath, [join(import.meta.dirname, 'generer-chunks-par-pseudonyme.mjs'), ...f.args], { encoding: 'utf8' });
  assert.equal(JSON.parse(run().stdout).fichiers, 2);
  assert.equal(run().status, 0);
  const file = join(f.dir, readdirSync(f.dir).find(name => name.startsWith('Anonymisation')), 'PERS_1.md');
  writeFileSync(file, 'édition');
  assert.equal(run().status, 1);
  assert.equal(readFileSync(file, 'utf8'), 'édition');
});

test('les collisions sortent du circuit payant et les codes invalides bloquent la revue', async t => {
  const f = fixture(t);
  f.add('PERS_3', 'JEAN DUPONT');
  f.add('ORG_2', 'Société Exemple', 'autre');
  const plan = await f.send();
  assert.equal(Object.keys(plan.alertesLocales).length, 3);
  assert.equal(f.network.mock.callCount(), 0);
  f.add('../invalide', 'Exemple');
  await assert.rejects(f.run(), /Mapping invalide/);
});

test('contrôle le budget cumulé et le contenu avant envoi puis réutilise seulement les requêtes inchangées', async t => {
  const f = fixture(t, 'Jean Dupont ' + 'mot '.repeat(150) + 'ZETABIO');
  const { empreinte } = await f.run();
  await assert.rejects(f.run('--envoyer', empreinte, '--plafond', '0.000001'), /Plafond/);
  await assert.rejects(f.run('--envoyer', empreinte), /Envoi refusé/);
  assert.equal(f.network.mock.callCount(), 0);
  f.network.mock.mockImplementation((url, init) => Response.json(answer(JSON.parse(init.body))));
  const report = await f.send();
  assert.equal(report.cumulReserveInclusUSD, 0.00033);
  assert.equal((await f.send()).cache, 2);
  writeFileSync(f.source, 'Mme Jean Dupont ' + 'mot '.repeat(150) + 'ZETABIO');
  await assert.rejects(f.run('--envoyer', empreinte, '--plafond', '1'), /Envoi refusé/);
  const next = await f.run();
  await assert.rejects(f.run('--envoyer', next.empreinte, '--plafond', String(next.etapes[0].reserveUSD)), /Plafond/);
  assert.equal((await f.send()).cache, 1);
  assert.equal(f.network.mock.callCount(), 3);
  assert.doesNotMatch(readFileSync(f.path + '.revue.sqlite', 'utf8'), /Dupont|ZETABIO|mot mot/);
});

test('élargit uniquement les avis incertains et limite le grand modèle à la dernière étape', async t => {
  const f = fixture(t, 'Jean Dupont ' + 'mot '.repeat(140) + 'ZETABIO');
  const calls = [];
  f.network.mock.mockImplementation((url, init) => {
    const body = JSON.parse(init.body);
    const { cibles, extraits } = JSON.parse(body.messages[1].content);
    calls.push([cibles[0], body.model, extraits[0].split(' ').length]);
    return Response.json(answer(body, cibles[0] === 'ORG_2' ? 'ok' : body.model === 'gpt-5.4' ? 'fusion' : 'incertain'));
  });
  const result = await f.send('--progressif');
  assert.deepEqual(calls, [
    ['PERS_1', 'gpt-5.4-mini', 13], ['ORG_2', 'gpt-5.4-mini', 13],
    ['PERS_1', 'gpt-5.4-mini', 25], ['PERS_1', 'gpt-5.4', 65],
  ]);
  assert.deepEqual(result.aRelire, ['PERS_1']);
  assert.equal(result.avis.PERS_1.extrait, 1);
  assert.match((await f.run('--progressif', '--apercu')).avis.PERS_1.passage, /^PERS_1 /);
});

test('refuse un verdict incomplet et empêche un second débit automatique', async t => {
  const f = fixture(t);
  f.network.mock.mockImplementation(() => Response.json({ choices: [{ finish_reason: 'stop', message: { content: '{"avis":[]}' } }] }));
  await assert.rejects(f.send('--grouper'), /Verdicts/);
  await assert.rejects(f.send('--grouper'), /Réservation/);
  assert.equal(f.network.mock.callCount(), 1);
  const [id] = (await f.run('--grouper')).reservationsSansResultat;
  f.network.mock.mockImplementation((url, init) => Response.json(answer(JSON.parse(init.body))));
  const report = await f.send('--grouper', '--reessayer', id);
  assert.ok(report.cumulReserveInclusUSD > report.etapes[0].reserveUSD);
  assert.equal(f.network.mock.callCount(), 2);
});

test('le modèle local ne reçoit ni clé ni repli externe', async t => {
  const f = fixture(t);
  f.network.mock.mockImplementation((url, init) => {
    assert.ok(url.startsWith('http://127.0.0.1:11434/'));
    assert.equal(init.headers.Authorization, undefined);
    return Response.json(url.endsWith('/show') ? { model_info: { 'general.architecture': 'local' } } : answer(JSON.parse(init.body)));
  });
  const result = await f.run('--local', 'modele-test', '--grouper');
  assert.equal(result.cumulReserveInclusUSD, 0);
  assert.deepEqual(result.aRelire, []);
  assert.equal((await f.run('--local', 'modele-test', '--grouper')).cache, 2);
  await assert.rejects(f.run('--local', 'modele-test', '--lot'), /mode local/);
  assert.equal(f.network.mock.callCount(), 2);
});

test('reprend le lot sans le soumettre deux fois et rapproche les réponses dans le désordre', async t => {
  const f = fixture(t);
  let rows;
  let ready = false;
  f.network.mock.mockImplementation(async (url, init) => {
    if (url.endsWith('/files')) {
      assert.equal(rows, undefined);
      rows = (await init.body.get('file').text()).trim().split('\n').map(line => JSON.parse(line));
      return Response.json({ id: 'file-test' });
    }
    if (url.endsWith('/batches')) return Response.json({ id: 'batch_test' });
    if (url.endsWith('/batch_test')) return Response.json(ready ? { status: 'completed', output_file_id: 'file-out' } : { status: 'in_progress' });
    assert.ok(url.endsWith('/file-out/content'));
    return new Response(rows.reverse().map(row => JSON.stringify({
      custom_id: row.custom_id, response: { status_code: 200, body: answer(row.body) },
    })).join('\n'));
  });
  assert.deepEqual((await f.send('--lot')).lotsEnCours, ['batch_test']);
  assert.equal((await f.send('--lot')).sansAvis.length, 2);
  ready = true;
  const report = await f.send('--lot');
  assert.deepEqual(report.sansAvis, []);
  assert.equal(report.cumulReserveInclusUSD, 0.000165);
  assert.equal(f.network.mock.callCount(), 5);
});


test('lot partiel : garde les bons verdicts et réserve uniquement la reprise demandée', async t => {
  const f = fixture(t);
  let rows;
  f.network.mock.mockImplementation(async (url, init) => {
    if (url.endsWith('/files')) {
      rows = (await init.body.get('file').text()).trim().split('\n').map(line => JSON.parse(line));
      return Response.json({ id: 'file-test' });
    }
    if (url.endsWith('/batches')) return Response.json({ id: 'batch_test' });
    if (url.endsWith('/batch_test')) return Response.json({ status: 'expired', output_file_id: 'file-out' });
    return new Response(JSON.stringify({ custom_id: rows[0].custom_id, response: { status_code: 200, body: answer(rows[0].body) } }));
  });
  await f.send('--lot');
  await assert.rejects(f.send('--lot'), /Lot incomplet/);
  const plan = await f.run('--lot');
  assert.equal(plan.cache, 1);
  assert.deepEqual(plan.reservationsSansResultat, [rows[1].custom_id]);
  await f.send('--lot', '--reessayer', rows[1].custom_id);
  assert.equal(rows.length, 1);
});

test('refuse un modèle distant déclaré par le serveur local avant tout envoi de contexte', async t => {
  const f = fixture(t);
  f.network.mock.mockImplementation((url, init) => {
    assert.equal(url, 'http://127.0.0.1:11434/api/show');
    assert.deepEqual(JSON.parse(init.body), { model: 'alias' });
    return Response.json({ remote_host: 'service', model_info: { 'general.architecture': 'test' } });
  });
  await assert.rejects(f.run('--local', 'alias'), /Modèle distant/);
  assert.equal(f.network.mock.callCount(), 1);
});
