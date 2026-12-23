import { afterEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import { createDispatchSession } from '../index.js';
import type { DispatchOutcome } from '../index.js';

const roots: string[] = [];

const resultOf = (outcome: DispatchOutcome) => {
  if (outcome.refused) throw new Error(outcome.message);
  return outcome.result;
};

const firstText = (result: { content: readonly unknown[] }) => {
  for (const block of result.content) {
    const text = (block as { text?: unknown }).text;
    if (typeof text === 'string') return text;
  }
  return '';
};

afterEach(async () => {
  vi.restoreAllMocks();
  const fs = await import('node:fs');
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

async function newCaseRoot(): Promise<string> {
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'dispatch-dossier-'));
  roots.push(root);
  return root;
}

describe('dispatch des opérations Node', () => {
  it('exécute lecture, écriture versionnée et conflit de version sur un dossier fictif', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const root = await newCaseRoot();
    const page = path.join(root, 'page.html');
    const html = (version: number) => `<!doctype html><title>Dossier Exemple</title><p>Version ${version}</p>`;
    fs.writeFileSync(page, html(1));
    const sessionOf = () => createDispatchSession({ profile: 'dossier', caseRoot: root, artifactsTemplatesHome: path.join(root, 'home') });
    const sessionA = sessionOf();
    const sessionB = sessionOf();

    try {
      const features = await sessionA.call('read', 'features.Feature.list', {});
      expect(features.refused).toBe(false);
      expect(resultOf(features).isError).not.toBe(true);
      expect(firstText(resultOf(features))).toContain('"name": "case"');

      const listing = await sessionA.call('read', 'artifacts.Artifact.list', {});
      expect(listing.refused).toBe(false);
      expect(resultOf(listing).isError).not.toBe(true);

      const published = await sessionA.call('act', 'artifacts.Artifact.publish', { file_path: page });
      expect(published.refused).toBe(false);
      const url = /piecemaker:\/\/artifact\/[a-z0-9-]+/.exec(firstText(resultOf(published)))?.[0];
      expect(url).toBeTruthy();

      const read = await sessionA.call('read', 'artifacts.Artifact.read', { url });
      expect(read.refused).toBe(false);
      expect(resultOf(read).isError).not.toBe(true);

      fs.writeFileSync(page, html(2));
      const versioned = await sessionA.call('act', 'artifacts.Artifact.publish', { url, file_path: page });
      expect(versioned.refused).toBe(false);
      expect(firstText(resultOf(versioned))).toContain('version 2 of 2');

      const dataSet = await sessionA.call('act', 'artifacts.ArtifactData.set', { url, collection: 'suivi', doc_id: 'conclusions', data: { etat: 'brouillon' } });
      expect(dataSet.refused).toBe(false);
      expect(resultOf(dataSet).isError).not.toBe(true);
      const dataGet = await sessionA.call('read', 'artifacts.ArtifactData.get', { url, collection: 'suivi', doc_id: 'conclusions' });
      expect(firstText(resultOf(dataGet))).toContain('brouillon');
      const dataConflict = await sessionA.call('act', 'artifacts.ArtifactData.set', { url, collection: 'suivi', doc_id: 'conclusions', data: { etat: 'definitif' }, if_version: 999 });
      expect(dataConflict.refused).toBe(false);
      expect(resultOf(dataConflict).isError).toBe(true);
      expect(firstText(resultOf(dataConflict))).toContain('is at version 1, not 999');

      const readB = await sessionB.call('read', 'artifacts.Artifact.read', { url });
      expect(readB.refused).toBe(false);
      fs.writeFileSync(page, html(3));
      const publishA = await sessionA.call('act', 'artifacts.Artifact.publish', { url, file_path: page });
      expect(firstText(resultOf(publishA))).toContain('version 3 of 3');
      const staleB = await sessionB.call('act', 'artifacts.Artifact.publish', { url, file_path: page });
      expect(staleB.refused).toBe(false);
      expect(resultOf(staleB).isError).toBe(true);
      expect(firstText(resultOf(staleB))).toContain('changed since you read it');
      await sessionB.call('read', 'artifacts.Artifact.read', { url });
      const recovered = await sessionB.call('act', 'artifacts.Artifact.publish', { url, file_path: page });
      expect(firstText(resultOf(recovered))).toContain('version 4 of 4');
    } finally {
      await Promise.all([sessionA.close(), sessionB.close()]);
    }

    const afterClose = await sessionA.call('read', 'features.Feature.list', {});
    expect(afterClose).toMatchObject({ refused: true, reason: 'session_closed' });
  });

  it('refuse en mode lecture toute action, y compris une écriture cachée dans un lot', async () => {
    const path = await import('node:path');
    const root = await newCaseRoot();
    const session = createDispatchSession({ profile: 'dossier', caseRoot: root, artifactsTemplatesHome: path.join(root, 'home') });
    try {
      const publish = await session.call('read', 'artifacts.Artifact.publish', { file_path: path.join(root, 'page.html') });
      expect(publish).toMatchObject({ refused: true, reason: 'read_only' });
      const batch = await session.call('read', 'features.FeatureData.batch', {
        feature: 'case',
        writes: [{ op: 'set', collection: 'suivi', doc_id: 'conclusions', data: { etat: 'brouillon' } }],
      });
      expect(batch).toMatchObject({ refused: true, reason: 'read_only' });
      const run = await session.call('read', 'features.case.read_folder_tree', {});
      expect(run).toMatchObject({ refused: true, reason: 'read_only' });
    } finally {
      await session.close();
    }
  });

  it('suggests listing documents when ArtifactData.get cannot find one', async ({ onTestFinished }) => {
    const root = await newCaseRoot();
    const session = createDispatchSession({ profile: 'dossier', caseRoot: root, artifactsTemplatesHome: root });
    onTestFinished(() => session.close());
    const page = `${root}/page.html`;
    (await import('node:fs')).writeFileSync(page, '<html><title>Example</title></html>');
    const published = await session.call('act', 'artifacts.Artifact.publish', { file_path: page });
    const url = /piecemaker:\/\/artifact\/[a-z0-9-]+/.exec(firstText(resultOf(published)))?.[0];
    const get = await session.call('read', 'artifacts.ArtifactData.get', { url, collection: 'items', doc_id: 'zz' });
    expect(firstText(resultOf(get))).toBe(`not_found: "items/zz" does not exist. To see the documents, call artifacts.ArtifactData.list with {"url": "${url}", "collection": "items"}.`);
  });

  it('checks cursors for ArtifactData.list and query', async ({ onTestFinished }) => {
    const root = await newCaseRoot();
    const session = createDispatchSession({ profile: 'dossier', caseRoot: root, artifactsTemplatesHome: root });
    onTestFinished(() => session.close());
    const page = `${root}/page.html`;
    (await import('node:fs')).writeFileSync(page, '<html><title>Example</title></html>');
    const published = await session.call('act', 'artifacts.Artifact.publish', { file_path: page });
    const url = /piecemaker:\/\/artifact\/[a-z0-9-]+/.exec(firstText(resultOf(published)))?.[0];
    const args = { url, collection: 'items' };
    const list = async (cursor?: string) => firstText(resultOf(await session.call('read', 'artifacts.ArtifactData.list', {
      ...args, query: { limit: 1, cursor },
    })));
    expect(JSON.parse(await list())).toEqual({ documents: [], next_cursor: null });
    for (const doc_id of ['a', 'b']) {
      await session.call('act', 'artifacts.ArtifactData.set', { ...args, doc_id, data: {} });
    }
    const first = JSON.parse(await list());
    expect(first.next_cursor).toBe('a');
    expect(JSON.parse(await list(first.next_cursor))).toMatchObject({ documents: [{ id: 'b' }], next_cursor: null });
    await session.call('act', 'artifacts.ArtifactData.delete', { ...args, doc_id: 'a', if_version: 1 });
    for (const cursor of ['missing', 'b', 'a']) {
      expect(await list(cursor)).toBe('Invalid arguments. query.cursor: unknown cursor for this collection. Use next_cursor from the previous result, or omit cursor for the first page.');
    }
    const query = await session.call('read', 'artifacts.ArtifactData.query', { ...args, query: { cursor: 'missing' } });
    expect(firstText(resultOf(query))).toBe('Invalid arguments. query.cursor: unknown cursor for this collection and filter. Use next_cursor from the previous result with the same where, or omit cursor for the first page.');
  });

  it('returns a null cursor for sorted ArtifactData.query results', async ({ onTestFinished }) => {
    const root = await newCaseRoot();
    const session = createDispatchSession({ profile: 'dossier', caseRoot: root, artifactsTemplatesHome: root });
    onTestFinished(() => session.close());
    const page = `${root}/page.html`;
    (await import('node:fs')).writeFileSync(page, '<html><title>Example</title></html>');
    const published = await session.call('act', 'artifacts.Artifact.publish', { file_path: page });
    const url = /piecemaker:\/\/artifact\/[a-z0-9-]+/.exec(firstText(resultOf(published)))?.[0];
    const sorted = await session.call('read', 'artifacts.ArtifactData.query', { url, collection: 'items', query: { order_by: { field: 'type' } } });
    expect(JSON.parse(firstText(resultOf(sorted)))).toEqual({ documents: [], next_cursor: null });
  });

  it('uses Artifact.read errors for unknown and invalid ArtifactData.get, list and query links', async ({ onTestFinished }) => {
    const root = await newCaseRoot();
    const session = createDispatchSession({ profile: 'dossier', caseRoot: root, artifactsTemplatesHome: root });
    onTestFinished(() => session.close());
    for (const url of ['piecemaker://artifact/example', 'zzz', 'bad link']) {
      const read = await session.call('read', 'artifacts.Artifact.read', { url });
      const get = await session.call('read', 'artifacts.ArtifactData.get', { url, collection: 'items', doc_id: 'zz' });
      expect(firstText(resultOf(get))).toBe(firstText(resultOf(read)));
      const list = await session.call('read', 'artifacts.ArtifactData.list', { url, collection: 'items' });
      expect(firstText(resultOf(list))).toBe(firstText(resultOf(read)));
      const query = await session.call('read', 'artifacts.ArtifactData.query', { url, collection: 'items' });
      expect(firstText(resultOf(query))).toBe(firstText(resultOf(read)));
    }
  });

  it.each(['files', 'versions', 'assets'])('checks the artifact link for list scope %s', async (scope) => {
    const root = await newCaseRoot();
    const session = createDispatchSession({ profile: 'dossier', caseRoot: root, artifactsTemplatesHome: root });
    try {
      const list = async (args: Record<string, string>) =>
        firstText(resultOf(await session.call('read', 'artifacts.Artifact.list', { scope, ...args })));
      expect(await list({})).toBe('Invalid arguments. url: required string. Scopes files, versions and assets need url.');
      expect(await list({ url: '' })).toBe('Invalid arguments. url: must not be empty. Scopes files, versions and assets need url.');
      const url = 'piecemaker://artifact/example';
      expect(await list({ url })).toBe(`not_found: No artifact found at ${url}. Call artifacts.Artifact.list to see the artifact links.`);
    } finally {
      await session.close();
    }
  });

  it('valide les arguments contre le contrat exact et protège les paramètres fixés', async () => {
    const path = await import('node:path');
    const root = await newCaseRoot();
    const session = createDispatchSession({ profile: 'dossier', caseRoot: root, artifactsTemplatesHome: path.join(root, 'home') });
    try {
      const limit = await session.call('read', 'artifacts.Artifact.list', { limit: 0 });
      expect(limit).toMatchObject({ refused: true, reason: 'invalid_arguments' });
      expect(await session.call('read', 'artifacts.Artifact.list', { x: true })).toMatchObject({
        refused: true, message: 'Invalid arguments. Unknown parameter: x. Parameters: scope, url, limit, type.',
      });
      for (const limit of [201, 500]) {
        expect(await session.call('read', 'artifacts.Artifact.list', { limit })).toMatchObject({
          refused: true, message: 'Invalid arguments. limit: must be at most 200.',
        });
      }
      for (const limit of ['a', 1.5]) {
        expect(await session.call('read', 'artifacts.Artifact.list', { limit })).toMatchObject({
          refused: true, message: 'Invalid arguments. limit: must be an integer.',
        });
      }
      expect(await session.call('act', 'features.case.convert_documents', { documents: 'a.pdf' })).toMatchObject({
        message: 'Invalid arguments. documents: must be an array of strings.',
      });
      for (const args of [{}, { exhibits: [] }]) {
        expect(await session.call('act', 'features.exhibits.stamp_exhibits', args)).toMatchObject({
          message: 'Invalid arguments. exhibits: Set exhibits to case file paths in exhibit order.',
        });
      }
      const addColumns = (args: Record<string, unknown>) => session.call('act', 'features.tabular_review.add_columns', args);
      expect(await addColumns({})).toMatchObject({ message: expect.stringContaining('Set file to a review file from list_reviews.') });
      expect(await addColumns({ file: 'example.json', questions: [] })).toMatchObject({ message: expect.stringContaining('Add at least one question.') });
      expect(await addColumns({ file: 'example.json', questions: [{ titre: 'Test', consigne: 'Date' }] })).toMatchObject({
        message: expect.stringContaining('questions[0].titre. Expected keys: nom, consigne, format, etiquettes, colonne, supprimer.'),
      });
      for (const questions of ['a', {}, []]) {
        expect(await session.call('act', 'features.case.add_index_columns', { questions })).toMatchObject({
          message: 'Invalid arguments. questions: Use an array of 1 to 40 objects.',
        });
      }
      expect(await session.call('act', 'features.case.query_database', { query: null })).toMatchObject({
        message: 'Invalid arguments. query: must be a string.',
      });
      expect(await session.call('act', 'features.case.query_database', {})).toMatchObject({
        message: 'Invalid arguments. query: required string.',
      });
      expect(await session.call('act', 'features.case.query_database', { query: 'SELECT 1', file: 'a' })).toMatchObject({
        message: 'Invalid arguments. Unknown parameter: file. Parameters: query.',
      });
      expect(await session.call('act', 'features.case.file_document', { document: 'a' })).toMatchObject({
        message: 'Invalid arguments. folder: required string.',
      });
      const unknownKey = await session.call('read', 'features.Feature.list', { inconnu: 1 });
      expect(unknownKey).toMatchObject({ refused: true, reason: 'invalid_arguments' });
      const fixedAction = await session.call('read', 'artifacts.Artifact.read', { url: 'piecemaker://artifact/exemple', action: 'delete' });
      expect(fixedAction).toMatchObject({ refused: true, reason: 'fixed_parameter' });
      const contextKey = await session.call('act', 'artifacts.Artifact.publish', { file_path: path.join(root, 'page.html'), dossier: '/tmp/ailleurs' });
      expect(contextKey).toMatchObject({ refused: true, reason: 'session_parameter' });
    } finally {
      await session.close();
    }
  });

  it('refuse les méta-outils récursifs, les opérations inconnues, hors profil et les arguments juridiques invalides', async () => {
    const root = await newCaseRoot();
    const dossier = createDispatchSession({ profile: 'dossier', caseRoot: root });
    const coordinateur = createDispatchSession({ profile: 'coordinateur', caseRoot: root });
    const fil = createDispatchSession({ profile: 'fil', caseRoot: root });
    try {
      expect(await dossier.call('read', 'pm_read', {})).toMatchObject({ refused: true, reason: 'meta_operation' });
      expect(await dossier.call('act', 'pm_search', {})).toMatchObject({ refused: true, reason: 'meta_operation' });
      expect(await dossier.call('read', 'features.aucun', {})).toMatchObject({ refused: true, reason: 'unknown_operation' });
      expect(await dossier.call('read', 'thread.read_memory', {})).toMatchObject({ refused: true, reason: 'profile_forbidden' });
      expect(await coordinateur.call('read', 'artifacts.Artifact.list', {})).toMatchObject({ refused: true, reason: 'profile_forbidden' });
      expect(await fil.call('read', 'project.list_threads', {})).toMatchObject({ refused: true, reason: 'profile_forbidden' });
      const legal = await dossier.call('read', 'legal.consulter_article', {});
      expect(legal).toMatchObject({ refused: true, reason: 'invalid_arguments' });
    } finally {
      await Promise.all([dossier.close(), coordinateur.close(), fil.close()]);
    }
  });

  it.each([
    ['fil', 'thread.reply'],
    ['coordinateur', 'project.post_message'],
  ] as const)('refuse un champ inconnu dans une pièce jointe pour %s', async (profile, operation) => {
    const session = createDispatchSession({ profile, caseRoot: await newCaseRoot() });
    onTestFinished(() => session.close());
    expect(await session.call('act', operation, {
      session_key: 'cle-fictive', text: 'Done.', attached_outputs: [{ kind: 'link', ref: 'https://example.org', titre: 'Example' }],
    })).toMatchObject({ refused: true, message: expect.stringContaining('Unknown parameter: attached_outputs[0].titre.') });
  });

  it('refuse un champ inconnu dans une option de thread.ask_decision', async () => {
    const session = createDispatchSession({ profile: 'fil', caseRoot: await newCaseRoot() });
    onTestFinished(() => session.close());
    expect(await session.call('act', 'thread.ask_decision', {
      session_key: 'cle-fictive', question: 'Quel format ?', recommended: 0, options: [
        { label: 'Court', consequence: 'Une page', note: 'Exemple' }, { label: 'Long', consequence: 'Trois pages' },
      ],
    })).toMatchObject({ refused: true, message: expect.stringContaining('Unknown parameter: options[0].note.') });
  });

  it('route le fil vers le relais avec la clé de session des arguments et conserve les erreurs isError', async () => {
    const root = await newCaseRoot();
    const fetch = vi.spyOn(globalThis, 'fetch');
    const session = createDispatchSession({ profile: 'fil', caseRoot: root });
    try {
      fetch.mockResolvedValue({ ok: true, json: async () => ({ sujets: ['Délais fictifs.'] }) } as unknown as Response);
      expect(await session.call('read', 'thread.read_memory', { session_key: '' })).toMatchObject({
        refused: true, message: 'Invalid arguments. session_key: must not be empty.',
      });
      for (const operation of ['thread.message_orchestrator', 'thread.reply', 'thread.update_progress_checklist']) {
        expect(await session.call('act', operation, { session_key: 'cle-fil-fictive', text: '   ' })).toMatchObject({
          refused: true, message: 'Invalid arguments. text: must not be empty.',
        });
      }
      const outcome = await session.call('read', 'thread.read_memory', { session_key: 'cle-fil-fictive', subject: 'delais' });
      expect(outcome.refused).toBe(false);
      expect(resultOf(outcome).isError).not.toBe(true);
      expect(firstText(resultOf(outcome))).toContain('Délais fictifs.');
      const body = JSON.parse(String((fetch.mock.calls[0]?.[1] as { body?: string } | undefined)?.body ?? '{}'));
      expect(body).toEqual({ root: process.cwd(), session_key: 'cle-fil-fictive', tool: 'read_memory', args: { subject: 'delais' } });

      fetch.mockResolvedValue({ ok: false, status: 403, json: async () => ({ error: 'Unknown session key. Use the key from the wake or the first message.' }) } as unknown as Response);
      const failed = await session.call('act', 'thread.reply', { session_key: 'cle-fil-fictive', text: 'Réponse fictive du fil.' });
      expect(failed.refused).toBe(false);
      expect(resultOf(failed).isError).toBe(true);
      expect(firstText(resultOf(failed))).toContain('Unknown session key. Use the key from the wake or the first message.');

      const withoutKey = await session.call('read', 'thread.read_memory', {});
      expect(withoutKey).toMatchObject({ refused: true, reason: 'invalid_arguments' });
      const unknownField = await session.call('read', 'thread.read_memory', { session_key: 'cle-fil-fictive', inconnu: 1 });
      expect(unknownField).toMatchObject({ refused: true, reason: 'invalid_arguments' });
    } finally {
      await session.close();
    }
  });

  it('route le coordinateur vers le relais d’orchestrateur', async () => {
    const root = await newCaseRoot();
    const fetch = vi.spyOn(globalThis, 'fetch');
    const session = createDispatchSession({ profile: 'coordinateur', caseRoot: root });
    try {
      fetch.mockResolvedValue({ ok: true, json: async () => ({ fils: [] }) } as unknown as Response);
      const outcome = await session.call('read', 'project.list_threads', { session_key: 'cle-coordinateur-fictive' });
      expect(outcome.refused).toBe(false);
      expect(resultOf(outcome).isError).not.toBe(true);
      const body = JSON.parse(String((fetch.mock.calls[0]?.[1] as { body?: string } | undefined)?.body ?? '{}'));
      expect(body).toEqual({ root: process.cwd(), session_key: 'cle-coordinateur-fictive', tool: 'list_threads', args: {} });
    } finally {
      await session.close();
    }
  });
});

describe('adaptateurs Node', () => {
  it('crée le serveur au premier appel, le réutilise pour la session puis le ferme', async () => {
    const root = await newCaseRoot();
    const createServerSpy = vi.fn();
    vi.resetModules();
    vi.doMock('../../../piecemaker/vendor/mcp/features/server.mjs', async importOriginal => {
      const actual = await importOriginal<typeof import('../../../piecemaker/vendor/mcp/features/server.mjs')>();
      createServerSpy.mockImplementation(actual.createServer);
      return { ...actual, default: { ...actual, createServer: createServerSpy }, createServer: createServerSpy };
    });
    try {
      const { createNodeAdapter } = await import('../node-adapters.js');
      const adapter = createNodeAdapter('features', { caseRoot: root });
      expect(createServerSpy).not.toHaveBeenCalled();
      const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
      const call = vi.spyOn(Client.prototype, 'callTool');
      const first = await adapter.callTool('Feature', { action: 'list' });
      expect(createServerSpy).toHaveBeenCalledTimes(1);
      expect(call.mock.calls[0]?.[2]?.timeout).toBeGreaterThan(60_000);
      expect(first.isError).not.toBe(true);
      expect(firstText(first)).toContain('"name": "case"');
      await adapter.callTool('Feature', { action: 'list' });
      expect(createServerSpy).toHaveBeenCalledTimes(1);
      const other = createNodeAdapter('features', { caseRoot: root });
      await other.callTool('Feature', { action: 'list' });
      expect(createServerSpy).toHaveBeenCalledTimes(2);
      await adapter.close();
      await expect(adapter.callTool('Feature', { action: 'list' })).rejects.toThrow(/fermé/);
      await other.close();
    } finally {
      vi.doUnmock('../../../piecemaker/vendor/mcp/features/server.mjs');
      vi.restoreAllMocks();
      vi.resetModules();
    }
  });
});
