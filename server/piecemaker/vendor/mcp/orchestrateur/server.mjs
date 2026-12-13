import { pathToFileURL } from 'node:url';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createRelayServer } from './client.mjs';
import { orchestratorToolContracts } from './contracts.mjs';

export function createServer() {
  return createRelayServer('orchestrateur', orchestratorToolContracts);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await createServer().connect(new StdioServerTransport());
}
