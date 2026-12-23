import fs from 'node:fs';
import path from 'node:path';

import Database from 'better-sqlite3';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

import { KnowledgeStore } from '../../plugins/piecemaker-dossier/src/knowledge.js';
import { agentInstructionsTemplate } from '../../server/piecemaker/agent-instructions.js';
import { createSqlTool } from '../../server/piecemaker/knowledge/sql-tool.js';
import { parseFacts, isFacts } from '../../server/piecemaker/okf/faits.js';
import { pieceOf, readBundle, text } from '../../server/piecemaker/okf/bundle.js';
import { createIndexStore } from '../../server/piecemaker/okf/index-store.js';
import { createOkfBackend } from '../../server/piecemaker/okf/index.js';
import { createSourceConnectors } from '../../server/piecemaker/source-connectors.js';

const [etape, casBrut, base, creation] = process.argv.slice(2);
const cas = path.resolve(casBrut);
const lire = (fichier: string) => JSON.parse(fs.readFileSync(path.join(creation, fichier), 'utf8'));
const plat = (valeur: string) => valeur.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

function backend(db: InstanceType<typeof Database>) {
  const store = new KnowledgeStore(db);
  const projet = { project_id: 'cas', project_path: fs.realpathSync(cas) };
  return createOkfBackend({
    projects: { getProjectById: () => projet, getProjectPath: () => projet }, snapshot: () => store.snapshot('cas'),
    indexStore: createIndexStore(db), skillRoot: path.resolve('server/piecemaker/vendor/skills/okf'),
    python: () => process.env.PYTHON_OKF || 'python3', sources: createSourceConnectors(), isLoopback: () => true,
  });
}

if (etape === 'preparer') {
  fs.mkdirSync(cas, { recursive: true });
  fs.cpSync(path.join(creation, 'Pièces'), path.join(cas, 'Pièces'), { recursive: true });
  fs.mkdirSync(path.join(cas, '.piecemaker/okf'), { recursive: true });
  fs.writeFileSync(path.join(cas, '.piecemaker/okf/index.md'), '---\nokf_version: "0.3"\n---\n\n# Dossier\n');
  fs.cpSync('server/piecemaker/vendor/skills/okf', path.join(cas, '.vibe/skills/okf'), { recursive: true });
  fs.writeFileSync(path.join(cas, 'AGENTS.md'), agentInstructionsTemplate());
  const db = new Database(base);
  db.exec('CREATE TABLE IF NOT EXISTS projects(project_id TEXT PRIMARY KEY, project_path TEXT UNIQUE, custom_project_name TEXT)');
  db.prepare('INSERT INTO projects VALUES (?,?,?)').run('cas', fs.realpathSync(cas), 'Cas');
  const store = new KnowledgeStore(db);
  const pieces = lire('index.json') as Array<{ fichier: string; titre: string; date: string; nature: string }>;
  const now = new Date().toISOString();
  store.update({ projectId: 'cas', operations: pieces.map((piece, i) => ({ op: 'upsertNode', node: { id: `document:${i + 1}`, kind: 'document', label: path.basename(piece.fichier), aliases: [], data: { path: piece.fichier } } })) as never });
  const cellule = (summary: string) => ({ summary: summary || '', flag: 'grey', reasoning: '', citations: [], status: 'done' });
  const columns = [['Date', 'date'], ['Type', 'text']].map(([name, format], index) => ({ index, name, prompt: name, format }));
  createIndexStore(db).write('cas', 'Case index.json', {
    version: 1, title: 'Case index', templateName: 'Case index', category: 'documents', projectPath: cas, createdAt: now, updatedAt: now, provider: 'mistral', model: 'x', concurrency: 1, columns,
    rows: pieces.map((piece, i) => ({ id: `r${i + 1}`, label: piece.titre, piece: piece.fichier, documents: [{ source: piece.fichier, name: piece.titre }], status: 'done' })),
    cells: Object.fromEntries(pieces.map((piece, i) => [`r${i + 1}`, { 0: cellule(piece.date), 1: cellule(piece.nature) }])),
  } as never);
  const presentes = (fs.readdirSync(path.join(cas, 'Pièces'), { recursive: true }) as string[]).filter((f) => f.endsWith('.md')).map((f) => `Pièces/${f}`.normalize('NFC'));
  await backend(db).verify('cas');
  console.log(JSON.stringify({ presentes: presentes.length, absentesDeIndex: presentes.filter((f) => !pieces.some((p) => p.fichier.normalize('NFC') === f)), fichesDocuments: fs.readdirSync(path.join(cas, '.piecemaker/okf/documents')).length - 1 }));
  const verite = lire('verite.json');
  const connecteurs = createSourceConnectors();
  for (const lien of [...verite.liens_personnes, ...verite.liens_pieces.map((l: { de: string }) => ({ ...l, piece: l.de })), ...verite.pieges]) {
    const source = await connecteurs.source(cas, lien.piece).catch(() => null);
    if (!source || !connecteurs.match(source.text, lien.extrait)) console.log('extrait de référence introuvable', JSON.stringify(lien));
  }
  process.exit(0);
}

if (etape === 'outils') {
  const vide = { mapping: {}, reverse: {}, empty: true };
  const sql = createSqlTool({ databasePath: base, dataRoot: path.dirname(base), dictionary: { getForOutbound: () => vide, refresh: () => vide }, rename: async () => { throw new Error('indisponible'); } });
  const source = fs.readFileSync('server/piecemaker/vendor/mcp/piecemaker/server.mjs', 'utf8');
  const description = Function(`return ${/const SQL_DESCRIPTION =([\s\S]*?);\n/.exec(source)![1]}`)() as string;
  const serveur = new McpServer({ name: 'piecemaker', version: '1' });
  serveur.registerTool('sql', { description, inputSchema: { requete: z.string() } }, async ({ requete }) => {
    try { return { content: [{ type: 'text' as const, text: await sql.execute({ requete, cwd: cas }) }] }; }
    catch (error) { return { isError: true, content: [{ type: 'text' as const, text: error instanceof Error ? error.message : String(error) }] }; }
  });
  await serveur.connect(new StdioServerTransport());
}

if (etape === 'verifier') {
  const db = new Database(base);
  const rapport = await backend(db).verify('cas');
  console.log(`${rapport.erreurs.length} erreur(s), ${rapport.lints.length} remarque(s)`);
  for (const e of rapport.erreurs) console.log(`${e.fiche}: ${e.erreur}`);
  if (creation) {
    const verite = lire('verite.json');
    const image = new KnowledgeStore(db).snapshot('cas');
    const noeuds = image.nodes.filter((n) => n.kind === 'person' || n.kind === 'company');
    const noms = (n: { label: string; aliases: string[] }) => [n.label, ...n.aliases].map(plat);
    const trouver = (nom: string) => noeuds.find((n) => noms(n).includes(plat(nom))) ?? noeuds.find((n) => noms(n).some((x) => x && (x.includes(plat(nom)) || plat(nom).includes(x))));
    const concepts = readBundle(cas);
    const pieceDe = new Map(concepts.filter((c) => c.id.startsWith('/documents/')).map((c) => [c.id, pieceOf(c.frontmatter.resource)]));
    const faits = concepts.filter(isFacts).flatMap((c) => parseFacts(c).facts.map((f) => ({ ...f, de: pieceOf(c.frontmatter.resource) })));
    const genres: Record<string, number> = {};
    for (const f of faits) genres[f.kind] = (genres[f.kind] ?? 0) + 1;
    const paire = (a: string, b: string) => [a, b].map((x) => x.normalize('NFC')).join(' > ');
    const liens = faits.filter((f) => f.target).map((f) => ({ cle: paire(f.de, pieceDe.get(f.target) ?? f.target), genre: f.kind }));
    const relies = image.links.filter((l) => l.relation !== 'mentions');
    const cites = relies.filter((l) => image.citations.some((c) => c.fromNodeId === l.fromNodeId && c.toNodeId === l.toNodeId && c.relation === l.relation));
    console.log(JSON.stringify({
      fiches: concepts.filter(isFacts).length, faits: genres, personnes: noeuds.map((n) => [n.kind, n.label, n.aliases]),
      personnesManquantes: verite.personnes.filter((p: { nom: string }) => !trouver(p.nom)).map((p: { nom: string }) => p.nom),
      liensPersonnes: relies.map((l) => [l.fromNodeId, l.relation, l.toNodeId]), liensPersonnesCites: cites.length,
      liensPersonnesManquants: verite.liens_personnes.filter((l: { de: string; vers: string }) => { const a = trouver(l.de)?.id, b = trouver(l.vers)?.id; return !relies.some((r) => (r.fromNodeId === a && r.toNodeId === b) || (r.fromNodeId === b && r.toNodeId === a)); }),
      liensPiecesAttendus: verite.liens_pieces.length,
      liensPiecesManquants: verite.liens_pieces.filter((l: { de: string; vers: string }) => !liens.some((x) => x.cle === paire(l.de, l.vers) || x.cle === paire(l.vers, l.de))),
      liensPiecesAutreGenre: verite.liens_pieces.filter((l: { de: string; vers: string; genre: string }) => liens.some((x) => x.cle === paire(l.de, l.vers)) && !liens.some((x) => x.cle === paire(l.de, l.vers) && x.genre === l.genre)),
      liensEnPlus: liens.filter((x) => !verite.liens_pieces.some((l: { de: string; vers: string }) => x.cle === paire(l.de, l.vers) || x.cle === paire(l.vers, l.de))),
    }, null, 1));
  }
  process.exit(0);
}
