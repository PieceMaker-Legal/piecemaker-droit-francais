import { pathToFileURL } from 'node:url';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createRelayServer } from '../orchestrateur/client.mjs';
import { threadToolContracts } from './contracts.mjs';

export function createServer() {
  return createRelayServer('fil', threadToolContracts);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await createServer().connect(new StdioServerTransport());
}
