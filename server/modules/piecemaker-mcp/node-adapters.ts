import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';

import { createServer as createArtifactsServer } from '../../piecemaker/vendor/mcp/artifacts/server.mjs';
import { openTemplates } from '../../piecemaker/vendor/mcp/artifacts/templates.mjs';
import { createServer as createFeaturesServer } from '../../piecemaker/vendor/mcp/features/server.mjs';
import { createServer as createFilServer } from '../../piecemaker/vendor/mcp/fil/server.mjs';
import { createServer as createOrchestratorServer } from '../../piecemaker/vendor/mcp/orchestrateur/server.mjs';

export type NodeEngineName = 'features' | 'artifacts' | 'fil' | 'orchestrateur';

export type NodeAdapterContext = {
  caseRoot: string;
  artifactsTemplatesHome?: string;
};

export type NodeAdapter = {
  callTool(tool: string, input: Record<string, unknown>): Promise<CallToolResult>;
  close(): Promise<void>;
};

type McpServerLike = { connect(transport: unknown): Promise<void>; close(): Promise<void> };

function buildServer(engine: NodeEngineName, context: NodeAdapterContext): McpServerLike {
  if (engine === 'features') return createFeaturesServer({ root: context.caseRoot });
  if (engine === 'artifacts') {
    return createArtifactsServer(context.artifactsTemplatesHome
      ? { root: context.caseRoot, templates: openTemplates({ home: context.artifactsTemplatesHome }) }
      : { root: context.caseRoot });
  }
  if (engine === 'fil') return createFilServer();
  return createOrchestratorServer();
}

export function createNodeAdapter(engine: NodeEngineName, context: NodeAdapterContext): NodeAdapter {
  let server: McpServerLike | null = null;
  let clientPromise: Promise<InstanceType<typeof Client>> | null = null;
  let closed = false;

  const connect = async (): Promise<InstanceType<typeof Client>> => {
    const built = buildServer(engine, context);
    const client = new Client({ name: `piecebridge-${engine}`, version: '0.1.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await Promise.all([built.connect(serverTransport), client.connect(clientTransport)]);
    server = built;
    return client;
  };

  return {
    async callTool(tool, input) {
      if (closed) throw new Error(`Adaptateur ${engine} fermé : plus aucun appel n’est accepté.`);
      clientPromise ??= connect();
      const client = await clientPromise;
      return await client.callTool({ name: tool, arguments: input }, undefined, { timeout: 600_000 }) as CallToolResult;
    },
    async close() {
      closed = true;
      const pending = clientPromise;
      clientPromise = null;
      const closingServer = server;
      server = null;
      const client = pending ? await pending.catch(() => null) : null;
      if (client) await client.close();
      if (closingServer) await closingServer.close();
    },
  };
}
