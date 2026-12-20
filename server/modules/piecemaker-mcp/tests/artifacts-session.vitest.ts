import { afterEach, describe, expect, it, vi } from 'vitest';

const roots: string[] = [];
const firstText = (result: unknown) => (result as { content: Array<{ text: string }> }).content[0].text;

afterEach(async () => {
  vi.restoreAllMocks();
  vi.resetModules();
  const fs = await import('node:fs');
  for (const root of roots.splice(0)) fs.rmSync(root, { recursive: true, force: true });
});

describe('contrats Artifacts autonomes', () => {
  it('importe des schémas utilisables sans ouvrir de magasins ni produire d’effet métier', async () => {
    const blocked = () => {
      throw new Error('Un contrat Artifacts ne doit pas produire d’effet métier.');
    };
    const boundaries = {
      openStore: vi.fn(blocked),
      openComments: vi.fn(blocked),
      openArtifacts: vi.fn(blocked),
      openArtifactReviews: vi.fn(blocked),
      openTemplates: vi.fn(blocked),
      fileRead: vi.fn(blocked),
      fileOpen: vi.fn(blocked),
      fileWrite: vi.fn(blocked),
      fileAppend: vi.fn(blocked),
      asyncFileRead: vi.fn(blocked),
      asyncFileOpen: vi.fn(blocked),
      asyncFileWrite: vi.fn(blocked),
      spawn: vi.fn(blocked),
      exec: vi.fn(blocked),
      execFile: vi.fn(blocked),
      spawnSync: vi.fn(blocked),
      execSync: vi.fn(blocked),
      execFileSync: vi.fn(blocked),
      fork: vi.fn(blocked),
      http: vi.fn(blocked),
      https: vi.fn(blocked),
      connect: vi.fn(blocked),
      fetch: vi.fn(blocked),
      homeDirectory: vi.fn(blocked),
    };
    const defaultOverrides = (actual: Record<string, unknown>, overrides: Record<string, unknown>) => ({
      ...actual,
      ...overrides,
      default: { ...(actual.default as Record<string, unknown>), ...actual, ...overrides },
    });

    vi.doMock('../../../piecemaker/vendor/mcp/features/store.mjs', async importOriginal => {
      const actual = await importOriginal<typeof import('../../../piecemaker/vendor/mcp/features/store.mjs')>();
      return defaultOverrides(actual, { openStore: boundaries.openStore, openComments: boundaries.openComments });
    });
    vi.doMock('../../../piecemaker/vendor/mcp/artifacts/artifacts.mjs', async importOriginal => {
      const actual = await importOriginal<typeof import('../../../piecemaker/vendor/mcp/artifacts/artifacts.mjs')>();
      return defaultOverrides(actual, { openArtifacts: boundaries.openArtifacts });
    });
    vi.doMock('../../../piecemaker/vendor/mcp/artifacts/reviews.mjs', async importOriginal => {
      const actual = await importOriginal<typeof import('../../../piecemaker/vendor/mcp/artifacts/reviews.mjs')>();
      return defaultOverrides(actual, { openArtifactReviews: boundaries.openArtifactReviews });
    });
    vi.doMock('../../../piecemaker/vendor/mcp/artifacts/templates.mjs', async importOriginal => {
      const actual = await importOriginal<typeof import('../../../piecemaker/vendor/mcp/artifacts/templates.mjs')>();
      return defaultOverrides(actual, { openTemplates: boundaries.openTemplates });
    });
    vi.doMock('node:fs', async importOriginal => {
      const actual = await importOriginal<typeof import('node:fs')>();
      return defaultOverrides(actual, {
        readFileSync: boundaries.fileRead,
        readdirSync: boundaries.fileRead,
        statSync: boundaries.fileRead,
        existsSync: boundaries.fileRead,
        realpathSync: boundaries.fileRead,
        lstatSync: boundaries.fileRead,
        openSync: boundaries.fileOpen,
        writeFileSync: boundaries.fileWrite,
        appendFileSync: boundaries.fileAppend,
      });
    });
    vi.doMock('node:fs/promises', async importOriginal => {
      const actual = await importOriginal<typeof import('node:fs/promises')>();
      return defaultOverrides(actual, {
        readFile: boundaries.asyncFileRead,
        readdir: boundaries.asyncFileRead,
        stat: boundaries.asyncFileRead,
        open: boundaries.asyncFileOpen,
        writeFile: boundaries.asyncFileWrite,
      });
    });
    vi.doMock('node:child_process', async importOriginal => {
      const actual = await importOriginal<typeof import('node:child_process')>();
      return defaultOverrides(actual, {
        spawn: boundaries.spawn,
        exec: boundaries.exec,
        execFile: boundaries.execFile,
        spawnSync: boundaries.spawnSync,
        execSync: boundaries.execSync,
        execFileSync: boundaries.execFileSync,
        fork: boundaries.fork,
      });
    });
    vi.doMock('node:http', async importOriginal => {
      const actual = await importOriginal<typeof import('node:http')>();
      return defaultOverrides(actual, { request: boundaries.http });
    });
    vi.doMock('node:https', async importOriginal => {
      const actual = await importOriginal<typeof import('node:https')>();
      return defaultOverrides(actual, { request: boundaries.https });
    });
    vi.doMock('node:net', async importOriginal => {
      const actual = await importOriginal<typeof import('node:net')>();
      return defaultOverrides(actual, { connect: boundaries.connect });
    });
    vi.doMock('node:os', async importOriginal => {
      const actual = await importOriginal<typeof import('node:os')>();
      return defaultOverrides(actual, { homedir: boundaries.homeDirectory });
    });

    const stdoutWrite = vi.spyOn(process.stdout, 'write').mockImplementation(blocked);
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(boundaries.fetch);
    try {
      const { artifactToolContracts } = await import('../../../piecemaker/vendor/mcp/artifacts/contracts.mjs');

      expect(Object.keys(artifactToolContracts)).toEqual(['Artifact', 'ArtifactData', 'ArtifactComments', 'ArtifactTemplates']);
      expect(Object.values(artifactToolContracts).every(({ description, inputSchema }) => description.length > 0 && Object.keys(inputSchema).length > 0)).toBe(true);
      expect(() => artifactToolContracts.Artifact.inputSchema.action.parse('quickstart')).not.toThrow();
      expect(() => artifactToolContracts.Artifact.inputSchema.file_paths.parse(Array(26).fill('page.html'))).toThrow();
      expect(() => artifactToolContracts.ArtifactData.inputSchema.collection.parse('items/first')).not.toThrow();
      expect(() => artifactToolContracts.ArtifactData.inputSchema.collection.parse('items/bad segment')).toThrow();
      expect(() => artifactToolContracts.ArtifactComments.inputSchema.action.parse('annotate')).not.toThrow();
      expect(() => artifactToolContracts.ArtifactTemplates.inputSchema.intent.parse('design')).not.toThrow();
      expect(() => artifactToolContracts.ArtifactTemplates.inputSchema.intent.parse('invalid')).toThrow();
      for (const boundary of Object.values(boundaries)) expect(boundary).not.toHaveBeenCalled();
      expect(stdoutWrite).not.toHaveBeenCalled();
      expect(fetch).not.toHaveBeenCalled();
    } finally {
      vi.doUnmock('../../../piecemaker/vendor/mcp/features/store.mjs');
      vi.doUnmock('../../../piecemaker/vendor/mcp/artifacts/artifacts.mjs');
      vi.doUnmock('../../../piecemaker/vendor/mcp/artifacts/reviews.mjs');
      vi.doUnmock('../../../piecemaker/vendor/mcp/artifacts/templates.mjs');
      vi.doUnmock('node:fs');
      vi.doUnmock('node:fs/promises');
      vi.doUnmock('node:child_process');
      vi.doUnmock('node:http');
      vi.doUnmock('node:https');
      vi.doUnmock('node:net');
      vi.doUnmock('node:os');
      vi.restoreAllMocks();
      vi.resetModules();
    }
  });
});

describe('sessions Artifacts', () => {
  it('isole les lectures et conserve les versions vues après chaque refus', async () => {
    const fs = await import('node:fs');
    const os = await import('node:os');
    const path = await import('node:path');
    const { Client } = await import('@modelcontextprotocol/sdk/client/index.js');
    const { InMemoryTransport } = await import('@modelcontextprotocol/sdk/inMemory.js');
    const { createServer } = await import('../../../piecemaker/vendor/mcp/artifacts/server.mjs');
    const { openTemplates } = await import('../../../piecemaker/vendor/mcp/artifacts/templates.mjs');
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'artifacts-sessions-'));
    roots.push(root);
    const servers: Array<{ client: InstanceType<typeof Client>; server: ReturnType<typeof createServer> }> = [];

    const connect = async (label: string) => {
      const server = createServer({
        root,
        templates: openTemplates({ home: path.join(root, `home-${label}`), bundled: path.join(root, 'empty-templates'), env: {} }),
      });
      const client = new Client({ name: label, version: '0' });
      const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
      await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
      servers.push({ client, server });
      return client;
    };

    try {
      const sessionA = await connect('session-a');
      const sessionB = await connect('session-b');
      const source = path.join(root, 'page.html');
      const page = (version: number) => `<!doctype html><title>Example</title><p>Version ${version}</p>`;
      fs.writeFileSync(source, page(1));
      const created = await sessionA.callTool({ name: 'Artifact', arguments: { file_path: source } });
      const url = /piecemaker:\/\/artifact\/[a-z0-9-]+/.exec(firstText(created))?.[0];
      expect(url).toBeTruthy();
      await sessionA.callTool({ name: 'Artifact', arguments: { action: 'read', url } });

      const unknownSession = await sessionB.callTool({ name: 'Artifact', arguments: { url, file_path: source } });
      expect(unknownSession.isError).toBe(true);
      expect(firstText(unknownSession)).toContain('neither read nor published in this session');

      fs.writeFileSync(source, page(2));
      const updated = await sessionA.callTool({ name: 'Artifact', arguments: { url, file_path: source } });
      expect(updated.isError).not.toBe(true);
      expect(firstText(updated)).toContain('version 2 of 2');

      const staleSession = await sessionB.callTool({ name: 'Artifact', arguments: { url, file_path: source } });
      expect(staleSession.isError).toBe(true);
      expect(firstText(staleSession)).toContain('changed since you read it');

      const accepted = await sessionB.callTool({ name: 'Artifact', arguments: { url, file_path: source } });
      expect(accepted.isError).not.toBe(true);
      expect(firstText(accepted)).toContain('version 3 of 3');
    } finally {
      await Promise.all(servers.flatMap(({ client, server }) => [client.close(), server.close()]));
    }
  });
});
