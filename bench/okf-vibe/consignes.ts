import fs from 'node:fs';
import path from 'node:path';
import { agentInstructionsTemplate } from '../../server/piecemaker/agent-instructions.js';
const dossier = process.argv[2];
fs.writeFileSync(path.join(dossier, 'AGENTS.md'), agentInstructionsTemplate());
const index = path.join(dossier, '.piecemaker', 'okf', 'documents', 'index.md');
fs.writeFileSync(index, fs.readFileSync(index, 'utf8').replace(/^(- \[(.+?)\].+?)(?: · `.+`)?$/gm, (_, ligne, titre) => `${ligne} · \`Pièces/${titre}.md\``));
process.exit(0);
