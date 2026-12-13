import { z } from 'zod';

import { threadToolContracts } from '../../piecemaker/vendor/mcp/fil/contracts.mjs';
import { orchestratorToolContracts } from '../../piecemaker/vendor/mcp/orchestrateur/contracts.mjs';
import { featureToolContracts } from '../../piecemaker/vendor/mcp/features/contracts.mjs';
import { artifactToolContracts } from '../../piecemaker/vendor/mcp/artifacts/contracts.mjs';
import legalContracts from '../../piecemaker/vendor/mcp/legifrance/contracts.json' with { type: 'json' };
import herisson from '../../piecemaker/vendor/piecemaker-plugin/herisson.json' with { type: 'json' };

export type OperationClassification = 'read' | 'action';
export type OperationOrigin = {
  server: 'fil' | 'orchestrateur' | 'features' | 'artifacts' | 'legifrance';
  tool: string;
  action: string;
  fixedParameters: Record<string, unknown>;
};
export type Operation = {
  id: string;
  origin: OperationOrigin;
  contract: unknown;
  classification: OperationClassification;
  profiles: readonly ('dossier' | 'fil' | 'coordinateur')[];
};

const readThreadTools = new Set(['read_memory']);
const readOrchestratorTools = new Set([
  'read_thread',
  'list_threads',
  'read_project_chat',
  'read_messages_by_id',
  'read_pending',
  'list_routines',
  'lookup',
  'read_memory',
  'get_project_settings',
  'list_providers',
  'list_devices',
  'list_thread_connectors',
  'list_project_artifacts',
  'list_deliverables',
]);
const readLegalTools = new Set([
  'Search_Jurisprudence',
  'Search_Code',
  'consulter_article',
  'consulter_decision',
  'Historique_Judiciaire',
  'Tracking_BODACC',
  'dictionnaire_juridique',
]);
const readDataActions = new Set(['get', 'list', 'query']);
const readFeatureToolActions: Readonly<Record<string, ReadonlySet<string>>> = {
  Feature: new Set(['list', 'read', 'quickstart']),
  FeatureData: readDataActions,
  FeatureComments: new Set(['read']),
};
const readArtifactToolActions: Readonly<Record<string, ReadonlySet<string>>> = {
  Artifact: new Set(['read', 'list', 'quickstart']),
  ArtifactData: readDataActions,
  ArtifactComments: new Set(['read']),
  ArtifactTemplates: new Set(['list', 'read', 'status']),
};
const featureSplitActions = new Set(['run']);

function makeOperation(
  id: string,
  server: OperationOrigin['server'],
  tool: string,
  action: string,
  fixedParameters: Record<string, unknown>,
  contract: unknown,
  classification: OperationClassification,
  profiles: Operation['profiles'],
): Operation {
  return { id, origin: { server, tool, action, fixedParameters }, contract, classification, profiles };
}

type ActionEnumSchema = { options: readonly string[] };
type WrappedActionEnumSchema = { unwrap: () => ActionEnumSchema };
type CompositeToolContract = { inputSchema: { action: ActionEnumSchema | WrappedActionEnumSchema } };

function actionEnumValues(schema: ActionEnumSchema | WrappedActionEnumSchema): readonly string[] {
  return 'unwrap' in schema ? schema.unwrap().options : schema.options;
}

function compositeToolOperations(
  server: 'features' | 'artifacts',
  contracts: Readonly<Record<string, CompositeToolContract>>,
  readToolActions: Readonly<Record<string, ReadonlySet<string>>>,
  splitToolActions: ReadonlySet<string>,
): readonly Operation[] {
  return Object.entries(contracts).flatMap(([tool, contract]) =>
    actionEnumValues(contract.inputSchema.action)
      .filter((action) => !splitToolActions.has(action))
      .map((action) => makeOperation(
        `${server}.${tool}.${action}`,
        server,
        tool,
        action,
        { action },
        contract,
        readToolActions[tool].has(action) ? 'read' : 'action',
        ['dossier'],
      )),
  );
}

export function createCatalogue(operations: readonly Operation[]): readonly Operation[] {
  const ids = new Set<string>();
  for (const operation of operations) {
    if (ids.has(operation.id)) throw new Error(`Identifiant d’opération en collision : ${operation.id}`);
    if (operation.classification !== 'read' && operation.classification !== 'action') {
      throw new Error(`Opération non classifiée : ${operation.id}`);
    }
    if (!operation.origin.server || !operation.origin.tool || !operation.origin.action) {
      throw new Error(`Origine canonique incomplète : ${operation.id}`);
    }
    ids.add(operation.id);
  }
  return operations;
}

const threadOperations = Object.entries(threadToolContracts).map(([tool, contract]) => makeOperation(
  `thread.${tool}`,
  'fil',
  tool,
  tool,
  {},
  contract,
  readThreadTools.has(tool) ? 'read' : 'action',
  ['fil'],
));

const orchestratorOperations = Object.entries(orchestratorToolContracts).map(([tool, contract]) => makeOperation(
  `project.${tool}`,
  'orchestrateur',
  tool,
  tool,
  {},
  contract,
  readOrchestratorTools.has(tool) ? 'read' : 'action',
  ['coordinateur'],
));

const documentPath = z.string().min(1).describe('DOCX path relative to the case folder');
const noteFields = {
  note: z.number().int().positive().describe('Displayed note number, starting at 1'),
  type: z.enum(['footnote', 'endnote']).optional(),
  piece: z.string().min(1).optional().describe('Case file path, exclusive with legal_id'),
  legal_id: z.string().min(1).optional().describe('Official article or decision ID, exclusive with piece'),
  context: z.string().optional(),
  sheet: z.string().optional(),
  cell: z.string().optional(),
  date: z.string().date().optional(),
};

function docxArguments(id: string): Record<string, z.ZodType> | undefined {
  switch (id) {
    case 'check_docx_sources': return { document: documentPath, compact: z.boolean().optional() };
    case 'link_note_source': return { document: documentPath, ...noteFields, quote: z.string().min(1) };
    case 'link_note_sources': return { document: documentPath, links: z.array(z.strictObject({
      ...noteFields,
      quote: z.string().min(1).optional(),
      quotes: z.array(z.string().min(1)).min(1).max(100).optional(),
    })).min(1).max(100) };
  }
}

function featureCommandContract(name: string) {
  const args = docxArguments(name);
  if (!args) return featureToolContracts.Feature;
  return { ...featureToolContracts.Feature, inputSchema: { ...featureToolContracts.Feature.inputSchema, args: z.strictObject(args) } };
}

const featureMetadata = herisson.catalogue as unknown as readonly {
  nom: string;
  commandes: readonly { nom: string; readOnly?: boolean; pm: readonly string[]; parametres?: Record<string, string> }[];
}[];
const featureOperations = [
  ...compositeToolOperations('features', featureToolContracts, readFeatureToolActions, featureSplitActions),
  ...featureMetadata.flatMap((feature) => feature.commandes.map((command) => makeOperation(
    `features.${feature.nom}.${command.nom}`,
    'features',
    'Feature',
    'run',
    { feature: feature.nom, command: command.nom, pm: command.pm, parameters: command.parametres ?? {} },
    featureCommandContract(command.nom),
    command.readOnly ? 'read' : 'action',
    ['dossier'],
  ))),
];

const artifactOperations = compositeToolOperations(
  'artifacts',
  artifactToolContracts,
  readArtifactToolActions,
  new Set<string>(),
);

const legalOperations = [
  ...legalContracts.tools.map((tool) => makeOperation(
    `legal.${tool.name}`,
    'legifrance',
    tool.name,
    'invoke',
    {},
    tool,
    readLegalTools.has(tool.name) ? 'read' : 'action',
    tool.name === 'consulter_article' || tool.name === 'consulter_decision'
      ? ['dossier', 'fil', 'coordinateur']
      : ['dossier', 'fil'],
  )),
  makeOperation(
    `legal.${legalContracts.connectionTool.name}`,
    'legifrance',
    legalContracts.connectionTool.name,
    'invoke',
    {},
    legalContracts.connectionTool,
    'action',
    ['dossier', 'fil'],
  ),
];

export const catalogue = createCatalogue([
  ...threadOperations,
  ...orchestratorOperations,
  ...featureOperations,
  ...artifactOperations,
  ...legalOperations,
]);

export const legalCatalogueMetadata = {
  initializeInstructions: legalContracts.initializeInstructions,
  instructionsConnexion: legalContracts.instructionsConnexion,
  resources: legalContracts.resources,
};

export function findOperation(id: string): Operation | undefined {
  return catalogue.find((operation) => operation.id === id);
}
