import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { afterEach, describe, expect, it, vi } from 'vitest';

import herisson from '../../../piecemaker/vendor/piecemaker-plugin/herisson.json' with { type: 'json' };
import legalContracts from '../../../piecemaker/vendor/mcp/legifrance/contracts.json' with { type: 'json' };
import { createUnifiedServer, getProfileOperations, runUnifiedServer } from '../index.js';
import type { ExecutionProfile, UnifiedServerMode } from '../index.js';

const mockScript = fileURLToPath(new URL('./fake-legal-server.mjs', import.meta.url));

type FacadeTool = {
  name: string;
  description?: string;
  inputSchema: Record<string, unknown>;
  annotations?: { readOnlyHint?: boolean };
};

type FacadeCall = { isError: boolean; text: string };

type Facade = {
  client: Client;
  tools(): Promise<FacadeTool[]>;
  call(name: string, args: Record<string, unknown>): Promise<FacadeCall>;
  close(): Promise<void>;
};

const roots: string[] = [];

const firstText = (result: { content: readonly unknown[] }) => {
  for (const block of result.content) {
    const text = (block as { text?: unknown }).text;
    if (typeof text === 'string') return text;
  }
  return '';
};

afterEach(async () => {
  vi.restoreAllMocks();
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

function newCaseRoot(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'piecebridge-facade-'));
  roots.push(root);
  return root;
}

async function openFacade(options: {
  profile: ExecutionProfile;
  mode?: UnifiedServerMode;
  caseRoot: string;
  legalServerScript?: string;
}): Promise<Facade> {
  const unified = createUnifiedServer({
    mode: options.mode,
    context: {
      profile: options.profile,
      caseRoot: options.caseRoot,
      ...(options.legalServerScript ? { legalServerScript: options.legalServerScript } : {}),
    },
  });
  const client = new Client({ name: 'client-fictif', version: '0.1.0' });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([unified.server.connect(serverTransport), client.connect(clientTransport)]);
  return {
    client,
    async tools() {
      const listed = await client.listTools();
      return listed.tools as FacadeTool[];
    },
    async call(name, args) {
      const result = await client.callTool({ name, arguments: args }) as { isError?: boolean; content: readonly unknown[] };
      return { isError: result.isError === true, text: firstText(result) };
    },
    async close() {
      await client.close();
      await unified.close();
    },
  };
}

async function callJson(facade: Facade, name: string, args: Record<string, unknown>): Promise<Record<string, unknown>> {
  const call = await facade.call(name, args);
  expect(call.isError).toBe(false);
  return JSON.parse(call.text) as Record<string, unknown>;
}

describe('façade MCP unifiée', () => {
  it('publie les paramètres de chaque commande et valide les arguments SQL', async () => {
    const facade = await openFacade({ profile: 'dossier', mode: 'native', caseRoot: newCaseRoot() });
    try {
      const tools = new Map((await facade.tools()).map(tool => [tool.name, tool.inputSchema]));
      for (const feature of herisson.catalogue) {
        for (const command of feature.commandes) {
          const id = `features.${feature.nom}.${command.nom}`;
          const parameters = ('parametres' in command && command.parametres) || feature.parametres || {};
          const schema = tools.get(id);
          expect(schema?.additionalProperties, id).toBe(false);
          const properties = schema?.properties as Record<string, unknown>;
          expect(Object.keys(properties), id).toEqual(Object.keys(parameters));
          for (const key of ('required' in command && command.required) || []) {
            expect(properties, id).toHaveProperty(key);
            expect(schema?.required, id).toContain(key);
          }
          for (const field of Object.values(properties)) {
            expect(field).toMatchObject({ type: expect.any(String), description: expect.stringMatching(/\S/) });
          }
        }
      }
      const id = 'features.case.query_database';
      expect(tools.get(id)).toMatchObject({ required: ['query'], properties: { query: { type: 'string' } } });
      for (const args of [{}, { query: 1 }, { query: ' ' }, { query: 'SELECT 1', file: 'a' }]) {
        expect(await facade.call(id, args)).toMatchObject({ isError: true, text: expect.stringContaining('query') });
      }
    } finally {
      await facade.close();
    }
  });

  it('expose en mode natif les opérations autorisées avec des noms du registre et des annotations lecture/action', async () => {
    const facade = await openFacade({ profile: 'dossier', mode: 'native', caseRoot: newCaseRoot() });
    try {
      const tools = await facade.tools();
      const names = tools.map((tool) => tool.name);
      expect(names).toContain('features.Feature.list');
      expect(names).toContain('artifacts.Artifact.publish');
      expect(names).toContain('legal.consulter_article');
      expect(names.some((name) => name.startsWith('thread.'))).toBe(false);
      expect(names.some((name) => name.startsWith('project.'))).toBe(false);
      expect(new Set(names)).toEqual(new Set([...getProfileOperations('dossier').map((operation) => operation.id), 'volets_ouverts']));

      const byName = new Map(tools.map((tool) => [tool.name, tool]));
      expect(byName.get('features.Feature.list')?.annotations?.readOnlyHint).toBe(true);
      expect(byName.get('artifacts.Artifact.publish')?.annotations?.readOnlyHint).toBeUndefined();
      const sql = byName.get('features.case.query_database');
      expect(sql?.annotations?.readOnlyHint).toBeUndefined();
      expect(sql?.description?.length).toBeLessThanOrEqual(800);
      expect(sql?.description).toContain("dossier() returns the current case's project_id");
      expect(sql?.description).toContain("piecemaker_nodes WHERE project_id=dossier() AND kind='document'");
      expect(sql?.description).toContain('In data_json, use $.path and $.doc_date. The document date format can vary.');
      expect(sql?.description).toContain('Nodes need an id');
      expect(sql?.description).toContain('Only entity names in label and aliases_json (a JSON array) get a mask.');
      expect(sql?.description).toContain('New entities get a code for masking');
      expect(sql?.description).toContain('ID changes appear as "New ID"');
      expect(sql?.description).toContain('excludes its name and aliases from the case');
      expect(sql?.description).toContain('Users, credentials, API and VAPID keys, Telegram bots and app settings are blocked');
      expect(sql?.description).toContain('INSERT, UPDATE and DELETE can change any case');
      expect(sql?.description).toContain('renames the file. Use YYYY-MM-DD_Title.');

      const legalArticle = legalContracts.tools.find((tool) => tool.name === 'consulter_article');
      expect(legalArticle).toBeDefined();
      expect(byName.get('legal.consulter_article')?.inputSchema).toEqual(legalArticle?.inputSchema);
      expect(byName.get('legal.consulter_article')?.annotations?.readOnlyHint).toBe(true);
      const featureListSchema = byName.get('features.Feature.list')?.inputSchema;
      expect(featureListSchema).toMatchObject({ type: 'object' });
      expect(Object.keys((featureListSchema as { properties: Record<string, unknown> }).properties)).not.toContain('action');

      const listing = await facade.call('features.Feature.list', {});
      expect(listing.isError).toBe(false);
      expect(listing.text).toContain('"name": "case"');
    } finally {
      await facade.close();
    }
  });

  it('expose en mode natif du coordinateur la coordination et les lecteurs, sans production de dossier', async () => {
    const facade = await openFacade({ profile: 'coordinateur', mode: 'native', caseRoot: newCaseRoot() });
    try {
      const tools = await facade.tools();
      const names = tools.map((tool) => tool.name);
      expect(new Set(names)).toEqual(new Set(getProfileOperations('coordinateur').map((operation) => operation.id)));
      expect(names).toContain('project.read_memory');
      expect(names).toContain('legal.consulter_decision');
      expect(names.some((name) => name.startsWith('features.') || name.startsWith('artifacts.'))).toBe(false);
      const byName = new Map(tools.map((tool) => [tool.name, tool]));
      expect(byName.get('project.read_memory')?.annotations?.readOnlyHint).toBe(true);
      expect(byName.get('project.post_message')?.annotations?.readOnlyHint).toBeUndefined();
      const postMessageSchema = byName.get('project.post_message')?.inputSchema as { properties: Record<string, unknown> } | undefined;
      expect(Object.keys(postMessageSchema?.properties ?? {})).toContain('session_key');
    } finally {
      await facade.close();
    }
  });

  it('lit les volets du seul dossier de la session sans accepter de cible', async () => {
    const home = newCaseRoot();
    const caseRoot = newCaseRoot();
    const other = newCaseRoot();
    vi.stubEnv('PIECEMAKER_HOME', home);
    const facade = await openFacade({ profile: 'dossier', mode: 'compact', caseRoot });
    try {
      fs.writeFileSync(path.join(home, 'volets-ouverts.json'), JSON.stringify({
        [caseRoot]: { panels: ['plugin:piecemaker-tabular-review'] },
        [other]: { panels: ['git'] },
      }));
      expect(await facade.call('volets_ouverts', {})).toMatchObject({ isError: false, text: expect.stringContaining('Analyse tabulaire') });
      expect(await facade.call('volets_ouverts', { root: other })).toMatchObject({
        isError: true, text: 'Invalid arguments. Unknown parameter: root. This tool takes no parameters. Call it with {}.',
      });
    } finally {
      vi.unstubAllEnvs();
      await facade.close();
    }
  });

  it('expose les lecteurs directs autorisés pour chaque profil en mode compact', async () => {
    for (const profile of ['dossier', 'fil', 'coordinateur'] as const) {
      const facade = await openFacade({ profile, mode: 'compact', caseRoot: newCaseRoot() });
      try {
        const names = (await facade.tools()).map((tool) => tool.name);
        expect(new Set(names)).toEqual(new Set(['pm_search', 'pm_describe', 'pm_read', 'pm_act', 'consulter_article', 'consulter_decision', ...(profile === 'coordinateur' ? [] : ['volets_ouverts'])]));
      } finally {
        await facade.close();
      }
    }
    const dossier = await openFacade({ profile: 'dossier', mode: 'compact', caseRoot: newCaseRoot() });
    try {
      const byName = new Map((await dossier.tools()).map((tool) => [tool.name, tool]));
      expect(byName.get('volets_ouverts')?.description).toBe('List the tabs and panels open beside the chat for the case folder of this session. Show the displayed document and the last panel or document opened.');
      expect(byName.get('volets_ouverts')?.annotations?.readOnlyHint).toBe(true);
      expect(byName.get('pm_search')?.annotations?.readOnlyHint).toBe(true);
      expect(byName.get('pm_describe')?.annotations?.readOnlyHint).toBe(true);
      expect(byName.get('pm_read')?.annotations?.readOnlyHint).toBe(true);
      expect(byName.get('pm_act')?.annotations?.readOnlyHint).toBeUndefined();
      expect(byName.get('consulter_article')?.annotations?.readOnlyHint).toBe(true);
    } finally {
      await dossier.close();
    }
  });

  it('renvoie cinq résultats par défaut, huit au maximum, avec des curseurs validés et versionnés', async () => {
    const facade = await openFacade({ profile: 'fil', mode: 'compact', caseRoot: newCaseRoot() });
    const allowed = new Set(getProfileOperations('fil').map((operation) => operation.id));
    try {
      const first = await callJson(facade, 'pm_search', { query: 'data' }) as { results: { id: string }[]; next_cursor: string | null };
      expect(first.results).toHaveLength(5);
      expect(first.next_cursor).toBeTruthy();
      for (const result of first.results) expect(allowed.has(result.id)).toBe(true);

      const second = await callJson(facade, 'pm_search', { query: 'data', cursor: first.next_cursor }) as { results: { id: string }[] };
      expect(second.results).toHaveLength(5);
      const seen = [...first.results.map((result) => result.id), ...second.results.map((result) => result.id)];
      expect(new Set(seen).size).toBe(seen.length);
      for (const id of seen) expect(allowed.has(id)).toBe(true);

      const wide = await callJson(facade, 'pm_search', { query: 'data', limit: 8 }) as { results: unknown[] };
      expect(wide.results).toHaveLength(8);

      await expect(facade.client.callTool({ name: 'pm_search', arguments: { query: 'data', limit: 9 } })).rejects.toThrow(/limit/);
      await expect(facade.client.callTool({ name: 'pm_search', arguments: { query: 'data', limit: 0 } })).rejects.toThrow(/limit/);
      await expect(facade.client.callTool({ name: 'pm_search', arguments: { limit: 5 } })).rejects.toThrow(/query/);
      await expect(facade.client.callTool({ name: 'pm_search', arguments: { query: 'data', inconnu: 1 } })).rejects.toThrow(/inconnu/);
      await expect(facade.client.callTool({ name: 'pm_search', arguments: { query: 'data', cursor: 'curseur-invalide' } })).rejects.toThrow(/Curseur invalide/);
      const otherVersion = Buffer.from(JSON.stringify({ v: 'deadbeef', o: 0 }), 'utf8').toString('base64url');
      await expect(facade.client.callTool({ name: 'pm_search', arguments: { query: 'data', cursor: otherVersion } })).rejects.toThrow(/autre version/);
    } finally {
      await facade.close();
    }
  });

  it('ne révèle aucune opération interdite au profil, en recherche comme en description', async () => {
    const coordinateur = await openFacade({ profile: 'coordinateur', mode: 'compact', caseRoot: newCaseRoot() });
    try {
      const search = await callJson(coordinateur, 'pm_search', { query: 'artifacts' }) as { results: { id: string }[] };
      expect(search.results.length).toBeGreaterThan(0);
      expect(search.results.some((result) => result.id.startsWith('artifacts.'))).toBe(false);
      const described = await callJson(coordinateur, 'pm_describe', { operations: ['artifacts.Artifact.publish', 'features.FeatureData.set'] }) as { operations: Record<string, unknown>[] };
      expect(described.operations).toEqual([
        { operation: 'artifacts.Artifact.publish', disponible: false },
        { operation: 'features.FeatureData.set', disponible: false },
      ]);
    } finally {
      await coordinateur.close();
    }
    const dossier = await openFacade({ profile: 'dossier', mode: 'compact', caseRoot: newCaseRoot() });
    try {
      const search = await callJson(dossier, 'pm_search', { query: 'artifacts' }) as { results: { id: string }[] };
      expect(search.results.some((result) => result.id.startsWith('artifacts.'))).toBe(true);
      const described = await callJson(dossier, 'pm_describe', { operations: ['thread.read_memory', 'does.not.exist'] }) as { operations: Record<string, unknown>[] };
      expect(described.operations).toEqual([
        { operation: 'thread.read_memory', disponible: false },
        { operation: 'does.not.exist', disponible: false },
      ]);
    } finally {
      await dossier.close();
    }
  });

  it('restitue les contrats exacts d’une à trois opérations et refuse les demandes mal formées', async () => {
    const facade = await openFacade({ profile: 'fil', mode: 'compact', caseRoot: newCaseRoot() });
    try {
      const described = await callJson(facade, 'pm_describe', {
        operations: ['legal.consulter_article', 'features.Feature.list', 'thread.read_memory'],
      }) as { operations: Record<string, unknown>[] };
      expect(described.operations).toHaveLength(3);
      const [article, featureList, thread] = described.operations;
      const legalArticle = legalContracts.tools.find((tool) => tool.name === 'consulter_article');
      expect(article).toMatchObject({ operation: 'legal.consulter_article', disponible: true, classification: 'read' });
      expect(article.inputSchema).toEqual(legalArticle?.inputSchema);
      expect(article.description).toBe(legalArticle?.description);
      expect(featureList).toMatchObject({ operation: 'features.Feature.list', disponible: true, classification: 'read' });
      expect(Object.keys((featureList.inputSchema as { properties: Record<string, unknown> }).properties)).not.toContain('action');
      const threadSchema = thread.inputSchema as { properties: Record<string, { description?: string }>; required: string[] };
      expect(threadSchema.properties.session_key?.description).toBe('Use the session key from the wake or the first message.');
      expect(threadSchema.required).toContain('session_key');

      await expect(facade.client.callTool({ name: 'pm_describe', arguments: { operations: [] } })).rejects.toThrow(/un à trois/);
      await expect(facade.client.callTool({
        name: 'pm_describe',
        arguments: { operations: ['legal.consulter_article', 'legal.consulter_decision', 'legal.connexion', 'legal.Search_Code'] },
      })).rejects.toThrow(/un à trois/);
      await expect(facade.client.callTool({ name: 'pm_describe', arguments: { operations: ['legal.consulter_article', 7] } })).rejects.toThrow(/non vides/);
      await expect(facade.client.callTool({ name: 'pm_describe', arguments: { operation: 'legal.consulter_article' } })).rejects.toThrow(/inconnu/);
    } finally {
      await facade.close();
    }
  });

  it('sépare lecture et action : pm_read refuse une action, pm_act l’exécute, et les erreurs moteur passent intactes', async () => {
    const root = newCaseRoot();
    const facade = await openFacade({ profile: 'fil', mode: 'compact', caseRoot: root });
    const fetch = vi.spyOn(globalThis, 'fetch');
    try {
      fetch.mockResolvedValue({ ok: true, json: async () => ({ sujets: ['Délais fictifs du fil.'] }) } as unknown as Response);
      const memory = await facade.call('pm_read', { operation: 'thread.read_memory', args: { session_key: 'cle-fil-fictive', subject: 'delais' } });
      expect(memory.isError).toBe(false);
      expect(memory.text).toContain('Délais fictifs du fil.');

      const refused = await facade.call('pm_read', { operation: 'thread.reply', args: { session_key: 'cle-fil-fictive', text: 'Réponse fictive du fil.' } });
      expect(refused.isError).toBe(true);
      expect(refused.text).toContain('pm_act');

      const sent = await facade.call('pm_act', { operation: 'thread.reply', args: { session_key: 'cle-fil-fictive', text: 'Réponse fictive du fil.' } });
      expect(sent.isError).toBe(false);
      const body = JSON.parse(String((fetch.mock.calls.at(-1)?.[1] as { body?: string } | undefined)?.body ?? '{}'));
      expect(body).toEqual({ root: process.cwd(), session_key: 'cle-fil-fictive', tool: 'reply', args: { text: 'Réponse fictive du fil.' } });

      fetch.mockResolvedValue({ ok: false, status: 403, json: async () => ({ error: 'Unknown session key. Use the key from the wake or the first message.' }) } as unknown as Response);
      const failed = await facade.call('pm_act', { operation: 'thread.reply', args: { session_key: 'cle-fil-fictive', text: 'Réponse fictive du fil.' } });
      expect(failed.isError).toBe(true);
      expect(failed.text).toContain('Unknown session key. Use the key from the wake or the first message.');

      await expect(facade.client.callTool({ name: 'pm_read', arguments: { operation: 'thread.reply' } })).rejects.toThrow(/args/);
      await expect(facade.client.callTool({ name: 'pm_act', arguments: { operation: '' } })).rejects.toThrow(/operation/);
      await expect(facade.client.callTool({ name: 'pm_act', arguments: { operation: 'thread.reply', args: {}, inconnu: 1 } })).rejects.toThrow(/inconnu/);
    } finally {
      await facade.close();
    }
  });

  it('garde les deux lecteurs directs visibles sans connexion PISTE et renvoie le parcours de connexion', async () => {
    for (const profile of ['dossier', 'coordinateur'] as const) {
      const facade = await openFacade({ profile, mode: 'compact', caseRoot: newCaseRoot(), legalServerScript: mockScript });
      try {
        const call = await facade.call('consulter_article', { article_id: 'LEGIARTI000099999999' });
        expect(call.isError).toBe(true);
        expect(call.text).toContain('The PISTE connection is not set up or the tool was removed.');
        expect(call.text).toContain('legal.connexion');
        const native = await openFacade({ profile, mode: 'native', caseRoot: newCaseRoot(), legalServerScript: mockScript });
        try {
          const nativeCall = await native.call('legal.consulter_decision', { text_id: 'JURITEXT00009999999' });
          expect(nativeCall.isError).toBe(true);
          expect(nativeCall.text).toContain('legal.connexion');
        } finally {
          await native.close();
        }
      } finally {
        await facade.close();
      }
    }
  });

  it('transmet une requête juridique intacte, sans aucun alias de navigation', async () => {
    const facade = await openFacade({ profile: 'dossier', mode: 'compact', caseRoot: newCaseRoot(), legalServerScript: mockScript });
    try {
      const connection = await facade.call('pm_act', { operation: 'legal.connexion', args: { etape: 'client_id' } });
      expect(connection.isError).toBe(false);

      const direct = await facade.call('consulter_article', { article_id: 'LEGIARTI000099999999' });
      expect(direct.isError).toBe(false);
      expect(direct.text).toContain('Résultat fictif de consulter_article');
      expect(direct.text).toContain('"article_id":"LEGIARTI000099999999"');

      const compact = await facade.call('pm_read', { operation: 'legal.consulter_article', args: { article_id: 'LEGIARTI000099999999' } });
      expect(compact.isError).toBe(false);
      expect(compact.text).toContain('"article_id":"LEGIARTI000099999999"');
    } finally {
      await facade.close();
    }
  });

  it('n’écrit jamais sur stdout et adresse les diagnostics de lancement à stderr', async () => {
    const previousExitCode = process.exitCode;
    const stdoutWrite = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const stderrWrite = vi.spyOn(console, 'error').mockImplementation(() => {});
    try {
      await runUnifiedServer({ argv: ['--profile', 'hote'], env: {} });
      expect(process.exitCode).toBe(1);
      expect(stderrWrite).toHaveBeenCalledTimes(1);
      expect(String(stderrWrite.mock.calls[0]?.[0])).toContain('Profil inconnu');

      const facade = await openFacade({ profile: 'dossier', mode: 'compact', caseRoot: newCaseRoot(), legalServerScript: mockScript });
      try {
        await facade.tools();
        await facade.call('pm_search', { query: 'memory' });
        await facade.call('consulter_article', { article_id: 'LEGIARTI000099999999' });
      } finally {
        await facade.close();
      }
      expect(stdoutWrite).not.toHaveBeenCalled();
      expect(stderrWrite).toHaveBeenCalledTimes(1);
    } finally {
      stdoutWrite.mockRestore();
      stderrWrite.mockRestore();
      process.exitCode = previousExitCode;
    }
  });

  it('ferme proprement la façade : double fermeture silencieuse et plus aucun appel accepté', async () => {
    const unified = createUnifiedServer({ mode: 'compact', context: { profile: 'dossier', caseRoot: newCaseRoot(), legalServerScript: mockScript } });
    const client = new Client({ name: 'client-fictif', version: '0.1.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([unified.server.connect(serverTransport), client.connect(clientTransport)]);
    const connection = await client.callTool({ name: 'pm_act', arguments: { operation: 'legal.connexion', args: { etape: 'client_id' } } }) as { isError?: boolean };
    expect(connection.isError).not.toBe(true);
    const article = await client.callTool({ name: 'consulter_article', arguments: { article_id: 'LEGIARTI000099999999' } }) as { isError?: boolean };
    expect(article.isError).not.toBe(true);
    await unified.close();
    await unified.close();
    await expect(client.callTool({ name: 'pm_search', arguments: { query: 'memory' } })).rejects.toThrow();
    await client.close();
  });
});
