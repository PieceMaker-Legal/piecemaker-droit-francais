import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const applicationRoot = path.resolve(here, '..', '..', '..', '..', '..');
const compiledServer = path.join(applicationRoot, 'dist-server', 'server', 'modules', 'piecemaker-mcp', 'server.js');
const sourceServer = path.join(applicationRoot, 'server', 'modules', 'piecemaker-mcp', 'server.ts');

if (fs.existsSync(compiledServer)) {
  const { runUnifiedServer } = await import(pathToFileURL(compiledServer).href);
  await runUnifiedServer();
} else {
  const tsx = path.join(applicationRoot, 'node_modules', '.bin', 'tsx');
  if (!fs.existsSync(tsx) || !fs.existsSync(sourceServer)) {
    console.error(`piecebridge : module serveur introuvable (${compiledServer} absent, sources ou tsx absents).`);
    process.exit(1);
  }
  const child = spawn(process.execPath, [tsx, sourceServer, ...process.argv.slice(2)], {
    stdio: 'inherit',
    windowsHide: true,
  });
  child.on('error', (error) => {
    console.error(`piecebridge : démarrage impossible (${error.message}).`);
    process.exit(1);
  });
  child.on('exit', (code, signal) => {
    if (signal) process.kill(process.pid, signal);
    else process.exit(code ?? 1);
  });
}
