import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));
const launcher = path.join(repoRoot, 'server', 'piecemaker', 'vendor', 'mcp', 'unified', 'server.mjs');
const historicalServers = {
  features: path.join(repoRoot, 'server', 'piecemaker', 'vendor', 'mcp', 'features', 'server.mjs'),
  artifacts: path.join(repoRoot, 'server', 'piecemaker', 'vendor', 'mcp', 'artifacts', 'server.mjs'),
  fil: path.join(repoRoot, 'server', 'piecemaker', 'vendor', 'mcp', 'fil', 'server.mjs'),
  orchestrateur: path.join(repoRoot, 'server', 'piecemaker', 'vendor', 'mcp', 'orchestrateur', 'server.mjs'),
};
const legalContracts = JSON.parse(fs.readFileSync(path.join(repoRoot, 'server', 'piecemaker', 'vendor', 'mcp', 'legifrance', 'contracts.json'), 'utf8'));

const REFERENCE_DOSSIER_TOKENS = 8770;
const REFERENCE_COORDINATEUR_TOKENS = 14140;
const BUDGET_COMPACT_MIN_TOKENS = 1200;
const BUDGET_COMPACT_MAX_TOKENS = 1800;
const CHARS_PER_ESTIMATED_TOKEN = 4;

const arguments_ = process.argv.slice(2);
if (arguments_.length !== 1 || arguments_[0] !== '--offline') {
  console.error('Usage : node scripts/piecemaker/measure-mcp-context.mjs --offline');
  console.error('Ce script ne mesure rien en ligne : aucun appel IA, aucune clé, aucun réseau.');
  process.exit(1);
}

const estimateTokens = (text) => Math.ceil(text.length / CHARS_PER_ESTIMATED_TOKEN);
const sdkApiName = (toolName) => /^[a-zA-Z0-9_-]{1,64}$/.test(toolName)
  ? toolName
  : `${toolName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48)}_${createHash('sha256').update(toolName).digest('hex').slice(0, 10)}`;
const modelDefinition = (serverName, tool) => {
  const toolName = `mcp__${serverName}__${tool.name}`;
  return {
    type: 'function',
    function: {
      name: sdkApiName(toolName),
      description: `${toolName}\n${tool.description ?? ''}`,
      parameters: tool.inputSchema,
    },
  };
};

async function withClient(command, args, cwd, run) {
  const client = new Client({ name: 'mesure-fictive', version: '0.1.0' });
  const transport = new StdioClientTransport({ command, args, cwd, stderr: 'ignore' });
  try {
    await client.connect(transport);
    return await run(client);
  } finally {
    await client.close();
  }
}

async function listTools(command, args, cwd) {
  return withClient(command, args, cwd, async (client) => {
    const tools = [];
    let cursor;
    do {
      const page = await client.listTools(cursor ? { cursor } : {});
      tools.push(...page.tools);
      cursor = page.nextCursor;
    } while (cursor);
    return tools;
  });
}

async function runScenario() {
  return withClient(process.execPath, launch('fil', 'compact'), caseRoot, async (client) => {
    const call = async (name, arguments_) => {
      const result = await client.callTool({ name, arguments: arguments_ });
      const blocks = Array.isArray(result.content) ? result.content : [];
      return blocks.map(block => (block.type === 'text' ? block.text : JSON.stringify(block))).join('\n');
    };
    const steps = [];
    const push = (label, text) => steps.push({ label, chars: text.length, estimatedTokens: estimateTokens(text) });
    const searchFirst = await call('pm_search', { query: 'data', limit: 8 });
    push('pm_search data (première page)', searchFirst);
    const cursor = JSON.parse(searchFirst).next_cursor;
    const searchSecond = await call('pm_search', { query: 'data', cursor });
    push('pm_search data (page suivante)', searchSecond);
    const described = await call('pm_describe', { operations: ['thread.read_memory', 'features.Feature.list'] });
    push('pm_describe de deux contrats', described);
    const read = await call('pm_read', { operation: 'features.Feature.list', args: {} });
    push('pm_read features.Feature.list', read);
    return steps;
  });
}

const caseRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'piecebridge-mesure-'));
fs.writeFileSync(path.join(caseRoot, 'page.html'), '<!doctype html><title>Dossier Exemple</title><p>Page fictive.</p>');
const launch = (profile, mode) => [launcher, '--profile', profile, '--mode', mode];

const surfaces = [];
for (const mode of ['compact', 'native']) {
  for (const profile of ['dossier', 'fil', 'coordinateur']) {
    const tools = await listTools(process.execPath, launch(profile, mode), caseRoot);
    surfaces.push({ label: `piecebridge ${mode} / ${profile}`, server: 'piecebridge', tools });
  }
}

const historical = {};
for (const [name, script] of Object.entries(historicalServers)) {
  historical[name] = await listTools(process.execPath, [script], caseRoot);
}
historical.legifrance = [...legalContracts.tools, legalContracts.connectionTool].map(tool => ({
  name: tool.name,
  description: tool.description,
  inputSchema: tool.inputSchema,
}));

const sessions = {
  dossier: ['legifrance', 'features', 'artifacts', 'fil'],
  coordinateur: ['legifrance', 'features', 'artifacts', 'fil', 'orchestrateur'],
};

const measure = (tools) => {
  const schemas = JSON.stringify(tools);
  const transmitted = tools.map(tool => modelDefinition('piecebridge', tool));
  const request = JSON.stringify(transmitted);
  return {
    toolCount: tools.length,
    schemaChars: schemas.length,
    schemaEstimatedTokens: estimateTokens(schemas),
    transmittedChars: request.length,
    transmittedEstimatedTokens: estimateTokens(request),
  };
};

const historicalMeasure = (serverNames) => {
  const tools = serverNames.flatMap(name => historical[name].map(tool => modelDefinition(name, tool)));
  const request = JSON.stringify(tools);
  return { toolCount: tools.length, transmittedChars: request.length, transmittedEstimatedTokens: estimateTokens(request) };
};

const scenario = await runScenario();

fs.rmSync(caseRoot, { recursive: true, force: true });

const report = [];
report.push('Mesure du budget de contexte piecebridge — hors réseau, aucun appel IA, aucune clé.');
report.push('');
report.push('Méthode de comptage : les caractères sont comptés exactement ; les tokens sont ESTIMÉS à un token pour quatre caractères (approximation explicite, jamais une mesure de tokens). Les références 8 770 et 14 140 tokens sont des mesures réelles fournies par le plan de fusion.');
report.push('');
report.push('## Schémas MCP et outils transmis au modèle');
report.push('');
report.push('« Schémas MCP » = réponses tools/list brutes. « Transmis au modèle » = définitions reformattées comme le SDK Mistral les envoie (préfixe mcp__piecebridge__, description et schéma d’entrée).');
report.push('');
report.push('| Surface | Outils | Schémas (caractères) | Schémas (tokens estimés) | Transmis (caractères) | Transmis (tokens estimés) |');
report.push('|---|---:|---:|---:|---:|---:|');
for (const surface of surfaces) {
  const row = measure(surface.tools);
  report.push(`| ${surface.label} | ${row.toolCount} | ${row.schemaChars} | ${row.schemaEstimatedTokens} | ${row.transmittedChars} | ${row.transmittedEstimatedTokens} |`);
}
for (const [label, session] of Object.entries(sessions)) {
  const row = historicalMeasure(session);
  report.push(`| historique ${label} | ${row.toolCount} | — | — | ${row.transmittedChars} | ${row.transmittedEstimatedTokens} |`);
}
report.push('');
report.push('Légifrance n’est pas démarré pour cette mesure : ses définitions viennent de contracts.json, vérifié égal à l’export Python par les tests du module (legal-contracts). Sans connexion PISTE, le moteur réel n’expose que l’outil connexion ; la ligne historique retient les huit définitions de la session connectée.');
report.push('');
report.push('## Scénario compact observé (profil fil, dossier fictif)');
report.push('');
report.push('| Tour | Appel | Caractères du résultat | Tokens estimés du résultat |');
report.push('|---|---|---:|---:|');
for (const step of scenario) {
  report.push(`| ${scenario.indexOf(step) + 1} | ${step.label} | ${step.chars} | ${step.estimatedTokens} |`);
}
const scenarioChars = scenario.reduce((total, step) => total + step.chars, 0);
const scenarioEstimated = scenario.reduce((total, step) => total + step.estimatedTokens, 0);
report.push(`| Total | ${scenario.length} tours | ${scenarioChars} | ${scenarioEstimated} |`);
report.push('');
report.push('Les définitions d’outils accompagnent chaque requête : le coût par tour est la surface transmise plus le résultat du tour.');
report.push('');
report.push('## Comparaison aux références réelles et au budget visé');
report.push('');
const compactFil = measure(surfaces.find(surface => surface.label === 'piecebridge compact / fil').tools);
const historicalDossier = historicalMeasure(sessions.dossier);
const historicalCoordinateur = historicalMeasure(sessions.coordinateur);
const calibrationDossier = REFERENCE_DOSSIER_TOKENS / historicalDossier.transmittedEstimatedTokens;
const calibrationCoordinateur = REFERENCE_COORDINATEUR_TOKENS / historicalCoordinateur.transmittedEstimatedTokens;
const calibrated = Math.round(compactFil.transmittedEstimatedTokens * calibrationDossier);
report.push(`- Référence réelle du plan : ${REFERENCE_DOSSIER_TOKENS} tokens pour une session de dossier historique, ${REFERENCE_COORDINATEUR_TOKENS} pour un coordinateur.`);
report.push(`- Même estimation appliquée à la surface historique : ${historicalDossier.transmittedEstimatedTokens} tokens estimés (${historicalDossier.transmittedChars} caractères) pour le dossier, ${historicalCoordinateur.transmittedEstimatedTokens} pour le coordinateur.`);
report.push(`- Calibration de l’approximation sur les mesures réelles : ${calibrationDossier.toFixed(2)} pour le dossier, ${calibrationCoordinateur.toFixed(2)} pour le coordinateur.`);
report.push(`- Surface compacte piecebridge (profil fil) : ${compactFil.transmittedChars} caractères, ${compactFil.transmittedEstimatedTokens} tokens estimés, ${calibrated} tokens estimés après calibration.`);
const compactNative = measure(surfaces.find(surface => surface.label === 'piecebridge native / fil').tools);
const nativeCalibrated = Math.round(compactNative.transmittedEstimatedTokens * calibrationDossier);
report.push(`- Surface native piecebridge (profil fil) : ${compactNative.toolCount} opérations, ${compactNative.transmittedChars} caractères, ${nativeCalibrated} tokens estimés après calibration. Elle dépasse la surface historique : le registre expose une opération par action (features.Feature.list, artifacts.Artifact.publish…) là où les serveurs historiques exposaient un outil composite par famille ; l’économie vient du mode compact, pas du mode natif.`);
const budgetGap = calibrated > BUDGET_COMPACT_MAX_TOKENS
  ? `DÉPASSEMENT : la surface compacte estimée (${calibrated} tokens) dépasse le budget de ${BUDGET_COMPACT_MAX_TOKENS} tokens. Les descriptions des quatre méta-outils et les deux contrats des lecteurs directs pèsent ${compactFil.transmittedChars} caractères.`
  : calibrated < BUDGET_COMPACT_MIN_TOKENS
    ? `pas de dépassement : la surface compacte estimée (${calibrated} tokens) est inférieure au plancher de ${BUDGET_COMPACT_MIN_TOKENS} tokens.`
    : `pas de dépassement : la surface compacte estimée (${calibrated} tokens) reste entre ${BUDGET_COMPACT_MIN_TOKENS} et ${BUDGET_COMPACT_MAX_TOKENS} tokens.`;
report.push(`- Budget visé pour le mode compact : ${BUDGET_COMPACT_MIN_TOKENS} à ${BUDGET_COMPACT_MAX_TOKENS} tokens, ${budgetGap}`);
report.push(`- Coût par tour au-delà de la surface : les résultats observés vont de ${Math.min(...scenario.map(step => step.estimatedTokens))} à ${Math.max(...scenario.map(step => step.estimatedTokens))} tokens estimés par appel (recherche, contrat, lecture) ; une recherche large coûte plus qu’une lecture directe.`);
report.push('');
report.push('Ces chiffres sont des estimations calibrées, pas des mesures de tokens. Aucun gain de chargement différé n’est affirmé ici : les surfaces natives sont mesurées telles qu’un client les reçoit à tools/list, sans observation d’un client qui ne chargerait qu’à la demande.');

console.log(report.join('\n'));
