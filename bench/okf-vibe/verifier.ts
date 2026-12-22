import path from 'node:path';
import { createSourceConnectors } from '../../server/piecemaker/source-connectors.js';
import { checkFacts, writeDossier } from '../../server/piecemaker/okf/faits.js';
const dossier = path.resolve(process.argv[2]);
const erreurs = await checkFacts(dossier, createSourceConnectors(), false);
writeDossier(dossier);
console.log(`${erreurs.length} erreur(s)`);
for (const e of erreurs) console.log(`${e.fiche}: ${e.erreur}`);
process.exit(0);
