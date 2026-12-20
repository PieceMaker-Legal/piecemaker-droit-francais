import fs from 'node:fs';

const mode = process.env.FAKE_LEGAL_MODE ?? 'serve';
const pidFile = process.env.FAKE_LEGAL_PIDFILE ?? '';
if (pidFile) fs.appendFileSync(pidFile, `${process.pid}\n`);
if (mode === 'exit') {
  process.stderr.write('Serveur fictif : sortie immédiate demandée.\n');
  process.exit(1);
}

const SUPPORTED_PROTOCOLS = ['2024-11-05', '2025-06-18', '2025-11-25'];
const INITIAL_TOOLS = [
  {
    name: 'connexion',
    description: 'Connexion guidée fictive.',
    inputSchema: {
      type: 'object',
      properties: { etape: { type: 'string', enum: ['client_id', 'client_secret'] } },
      required: ['etape'],
      additionalProperties: false,
    },
  },
];
const CONNECTED_TOOLS = [
  ...INITIAL_TOOLS,
  {
    name: 'consulter_article',
    description: 'Consultation fictive d’article.',
    inputSchema: {
      type: 'object',
      properties: { article_id: { type: 'string', pattern: '^LEGIARTI[0-9]+$' } },
      required: ['article_id'],
    },
  },
  {
    name: 'dictionnaire_juridique',
    description: 'Définition fictive d’un terme.',
    inputSchema: {
      type: 'object',
      properties: { terme: { type: 'string', minLength: 1 } },
      required: ['terme'],
      additionalProperties: false,
    },
  },
];
let tools = INITIAL_TOOLS;

const write = (message) => process.stdout.write(`${JSON.stringify(message)}\n`);
const respond = (id, result) => write({ jsonrpc: '2.0', id, result });
const notify = (method) => write({ jsonrpc: '2.0', method });
const textResult = (text) => ({ content: [{ type: 'text', text }] });

function handle(request) {
  const id = request.id;
  const method = request.method ?? '';
  const params = request.params ?? {};
  if (method === 'initialize') {
    if (mode === 'hang-initialize') return;
    const requested = typeof params.protocolVersion === 'string' ? params.protocolVersion : '';
    respond(id, {
      protocolVersion: SUPPORTED_PROTOCOLS.includes(requested) ? requested : '2024-11-05',
      capabilities: { tools: { listChanged: true }, resources: {} },
      serverInfo: { name: 'legal-fictif', version: '0.1.0' },
    });
    return;
  }
  if (method === 'notifications/initialized') return;
  if (method === 'tools/list') {
    respond(id, { tools });
    return;
  }
  if (method === 'tools/call') {
    if (mode === 'exit-on-call') {
      process.stderr.write('Serveur fictif : sortie pendant l’appel.\n');
      process.exit(1);
    }
    if (mode === 'hang') return;
    const answer = () => {
      if (params.name === 'connexion') {
        tools = CONNECTED_TOOLS;
        notify('notifications/tools/list_changed');
        respond(id, textResult('Connexion fictive établie.'));
        return;
      }
      respond(id, textResult(`Résultat fictif de ${String(params.name)} : ${JSON.stringify(params.arguments ?? {})}`));
    };
    if (mode === 'slow') setTimeout(answer, 4000);
    else answer();
    return;
  }
  if (method === 'resources/list') {
    respond(id, { resources: [{ uri: 'resource://dictionnaire-juridique', name: 'Dictionnaire fictif', mimeType: 'text/markdown' }] });
    return;
  }
  if (method === 'resources/read') {
    respond(id, { contents: [{ uri: 'resource://dictionnaire-juridique', mimeType: 'text/markdown', text: '# Dictionnaire fictif\nTerme fictif : délai.' }] });
    return;
  }
  if (method === 'ping') {
    respond(id, {});
    return;
  }
  if (id !== undefined) write({ jsonrpc: '2.0', id, error: { code: -32601, message: `Méthode inconnue : ${method}` } });
}

let buffer = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => {
  buffer += chunk;
  let index = buffer.indexOf('\n');
  while (index >= 0) {
    const line = buffer.slice(0, index).trim();
    buffer = buffer.slice(index + 1);
    if (line) handle(JSON.parse(line));
    index = buffer.indexOf('\n');
  }
});
process.stdin.on('end', () => process.exit(0));
