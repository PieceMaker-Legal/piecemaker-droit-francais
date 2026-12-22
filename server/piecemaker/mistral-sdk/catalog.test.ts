import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { appConfigDb, closeConnection, credentialsDb, initializeDatabase, providerModelsDb, userDb } from '@/modules/database/index.js';

import { CREDENTIAL_TYPE, mistralSdkAuth } from './auth.service.js';
import { mistralCatalog } from './catalog.js';
import { migrateMistralCustomModels } from './custom-models.js';

test('Le catalogue UE filtre les fiches SDK, isole les comptes et se replie sans perdre les modèles personnalisés', async t => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'pm-mistral-catalog-'));
  const previous = process.env.DATABASE_PATH;
  closeConnection();
  const database = path.join(directory, 'auth.db');
  await fs.writeFile(database, '');
  process.env.DATABASE_PATH = database;
  t.after(async () => {
    closeConnection();
    if (previous === undefined) delete process.env.DATABASE_PATH;
    else process.env.DATABASE_PATH = previous;
    await fs.rm(directory, { recursive: true, force: true });
  });
  await initializeDatabase();
  const existing = providerModelsDb.createCustomProviderModel('codex', { id: 'modele-codex', model: 'Modèle Codex' });
  migrateMistralCustomModels();
  migrateMistralCustomModels();
  assert.deepEqual(providerModelsDb.listCustomProviderModels('codex'), [existing]);
  const firstUser = Number(userDb.createUser('premier-fictif', 'empreinte-fictive').id);
  const otherUser = Number(userDb.createUser('second-fictif', 'empreinte-fictive').id);
  credentialsDb.createCredential(firstUser, 'Compte fictif', CREDENTIAL_TYPE, 'cle-fictive-1');
  credentialsDb.createCredential(otherUser, 'Compte fictif', CREDENTIAL_TYPE, 'cle-fictive-2');
  providerModelsDb.createCustomProviderModel('mistral', { id: 'modele-perso', model: 'Modèle personnalisé' });

  t.mock.timers.enable({ apis: ['Date'], now: new Date('2026-01-01') });
  const card = (id: string, extra: Record<string, unknown> = {}) => ({
    id, type: 'base', capabilities: { completion_chat: true, function_calling: true }, ...extra,
  });
  const data = [
    card('zai-glm-latest'),
    card('zai-glm-5-3', { name: 'Zêta', aliases: ['zai-glm-latest'] }),
    card('mistral-fixture', { name: 'Mistral', aliases: ['mistral-medium-latest'] }),
    card('modele-bravo', { name: 'Alpha', deprecation: '2026-12-01T00:00:00Z' }),
    card('modele-alpha', { name: 'Alpha' }),
    card('modele-alpha', { name: 'Alpha' }),
    card('regle-affinee', { name: 'Bravo', type: 'fine-tuned', job: 'fictif', root: 'mistral-fixture' }),
    card('ocr-test', { capabilities: { ocr: true } }),
    card('audio-test', { capabilities: { audio: true } }),
    card('embed-test', { capabilities: { embedding: true } }),
    card('chat-seul', { capabilities: { completion_chat: true } }),
    card('interne-test', { internal: true }),
    card('archive-test', { type: 'fine-tuned', archived: true, job: 'fictif', root: 'mistral-fixture' }),
    card('type-inconnu', { type: 'other' }),
    card('retire-test', { aliases: ['retire-latest'], deprecation: '2025-12-01T00:00:00Z' }),
  ];
  let unavailable = false;
  const requests = t.mock.method(globalThis, 'fetch', async (input: Request) => {
    assert.equal(input.url, 'https://api.eu.mistral.ai/v1/models');
    const account = input.headers.get('authorization');
    if (account === 'Bearer cle-fictive-2') return Response.json({ data: [card('modele-compte-second')] });
    assert.equal(account, 'Bearer cle-fictive-1');
    return unavailable ? Response.json({ message: 'Indisponible' }, { status: 503 }) : Response.json({ data });
  });

  const unused = await mistralSdkAuth.createClient(firstUser);
  await unused.close();
  assert.equal(mistralSdkAuth.status(firstUser).lastUsedAt, null);
  const [first, concurrent] = await Promise.all([mistralCatalog(firstUser), mistralCatalog(firstUser)]);
  assert.deepEqual(first, concurrent);
  const firstUse = new Date().toISOString();
  assert.equal(mistralSdkAuth.status(firstUser).lastUsedAt, firstUse);
  assert.equal(mistralSdkAuth.status(otherUser).lastUsedAt, null);
  assert.deepEqual(first.OPTIONS.map(model => model.value), [
    'mistral-medium-latest', 'modele-alpha', 'modele-bravo', 'regle-affinee', 'zai-glm-5-3', 'modele-perso',
  ]);
  assert.equal(first.DEFAULT, 'mistral-medium-latest');
  assert.deepEqual(first.OPTIONS.find(model => model.value === 'zai-glm-5-3')?.aliases, ['zai-glm-latest', 'glm-5.3']);
  assert.match(first.OPTIONS.find(model => model.value === 'modele-bravo')!.description!, /Déprécié.*2026-12-01/);
  assert.equal(requests.mock.callCount(), 1);
  assert.equal((await mistralCatalog(otherUser)).DEFAULT, 'modele-compte-second');
  assert.equal(requests.mock.callCount(), 2);
  data.push(card('nouveau-fictif'));
  const refreshed = await mistralCatalog(firstUser, true);
  assert.equal(refreshed.OPTIONS.some(model => model.value === 'nouveau-fictif'), true);
  assert.deepEqual(await mistralCatalog(firstUser, true), refreshed);
  assert.equal(requests.mock.callCount(), 3);

  unavailable = true;
  t.mock.timers.tick(599_999);
  assert.deepEqual(await mistralCatalog(firstUser), refreshed);
  assert.equal(requests.mock.callCount(), 3);
  t.mock.timers.tick(1);
  const fallback = await mistralCatalog(firstUser);
  assert.match(fallback.warning!, /disponibilité.*vérifier/);
  assert.equal(fallback.DEFAULT, 'mistral-medium-latest');
  assert.equal(fallback.OPTIONS.some(model => model.value === 'glm-5.3'), true);
  assert.equal(fallback.OPTIONS.some(model => model.value === 'modele-perso'), true);
  assert.deepEqual(await mistralCatalog(firstUser, true), fallback);
  assert.equal(requests.mock.callCount(), 4);

  assert.equal(mistralSdkAuth.status(firstUser).lastUsedAt, firstUse);
  t.mock.timers.tick(3_000_000);
  assert.equal(mistralSdkAuth.status(firstUser).lastUsedAt, firstUse);
  await mistralCatalog(firstUser);
  assert.equal(mistralSdkAuth.status(firstUser).lastUsedAt, new Date().toISOString());
  assert.equal(mistralSdkAuth.status(otherUser).lastUsedAt, firstUse);
  appConfigDb.set('provider_models_custom_only:mistral', 'true');
  const customOnly = await mistralCatalog(firstUser);
  assert.deepEqual(customOnly.OPTIONS.map(model => model.value), ['modele-perso']);
  assert.equal(customOnly.DEFAULT, 'modele-perso');
  assert.equal(customOnly.warning, undefined);
});
