import { z } from 'zod';

import { columnQuestions, reviewQuestions } from '../../../plugins/piecemaker-tabular-review/src/server/column-questions.js';
import { APPEL_SIEGES, BULLETIN_PUBLICATIONS, CAA_VILLES, CASSATION_MATIERES, COLUMN_FORMATS, LEBON_PUBLICATIONS, PREMIERE_INSTANCE_TYPES, RESEARCH_SOURCES, REVIEW_FOLDER } from '../../../plugins/piecemaker-tabular-review/src/shared.js';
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
  idempotent?: boolean;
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
  idempotent?: boolean,
): Operation {
  return { id, origin: { server, tool, action, fixedParameters }, contract, classification, profiles, ...(idempotent && { idempotent }) };
}

type ActionEnumSchema = { options: readonly string[] };
type WrappedActionEnumSchema = { unwrap: () => ActionEnumSchema };
type CompositeToolContract = {
  inputSchema: { action: ActionEnumSchema | WrappedActionEnumSchema };
  actions?: Record<string, { description: string; inputSchema: Record<string, z.ZodType> }>;
};

function actionContract(contract: CompositeToolContract, action: string) {
  const split = contract.actions?.[action];
  return split ? { description: split.description, inputSchema: { action: contract.inputSchema.action, ...split.inputSchema } } : contract;
}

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
        actionContract(contract, action),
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
  type: z.enum(['footnote', 'endnote']).optional().describe('Default: footnote. Footnotes and endnotes have separate numbers.'),
  piece: z.string().min(1).optional().describe('Path relative to the case folder. Omit legal_id.'),
  legal_id: z.string().min(1).optional().describe('Official article or decision ID, exclusive with piece'),
  context: z.string().optional().describe('For piece only. A longer passage that contains the quote, copied word for word.'),
  sheet: z.string().optional().describe('For an .xlsx piece, use the sheet name with cell.'),
  cell: z.string().optional().describe('For an .xlsx piece, use the cell address with sheet.'),
  date: z.string().refine(value => z.string().date().safeParse(value).success, 'Use YYYY-MM-DD').optional().describe('For legal_id only. The text must be in force on this date (YYYY-MM-DD).'),
};

const templateFormats = COLUMN_FORMATS.map(({ value }) => value);

function commandArguments(id: string): Record<string, z.ZodType> | undefined {
  switch (id) {
    case 'add_section':
      return {
        program: z.string().regex(/\S/, 'Set program to a valid name or omit it').optional().describe('Omit program to use the only program. If there are several programs, specify one name from list_programs.'),
        file: z.string().regex(/\S/, 'Set file to a .catala_fr path inside the program folder, outside resultats/').describe('Catala file to write, relative to the program folder, for example rules.catala_fr. The tool creates it or adds the section at its end.'),
        source: z.string().regex(/\S/, 'Set source to a Légifrance or Judilibre ID').describe('Légifrance or Judilibre ID: LEGIARTI, JORFARTI, JURITEXT, CETATEXT or CONSTEXT followed by 12 digits.'),
        excerpt: z.string().regex(/\S/, 'Copy the applied passage word for word from the official text').describe('The applied passage, copied word for word from the official text. Mark a cut with …'),
        title: z.string().regex(/\S/, 'Set title to a section title without | or omit it').optional().describe('Section title without |. The default is the article number from the official text.'),
      };
    case 'check_articles':
      return {
        program: z.string().regex(/\S/, 'Set program to a valid name or omit it').optional().describe('Omit program to use the only program. If there are several programs, specify one name from list_programs.'),
        file: z.string().regex(/\S/, 'Set file to a valid path or omit it to check every file').optional().describe('Path relative to the program folder. Omit it to check every Catala file.'),
        date: z.string().regex(/\S/, 'Set date to today or YYYY-MM-DD, or omit it to use date_vigueur in tache.json').optional().describe('Date to check: today or YYYY-MM-DD. The default is date_vigueur in tache.json.'),
      };
    case 'show_exceptions':
      return {
        program: z.string().regex(/\S/, 'Set program to a valid name or omit it').optional().describe('Omit program to use the only program.'),
        scope: z.string().optional().describe('Scope that contains the variable. Omit it to list the names.'),
        variable: z.string().optional().describe('Variable whose base rule and exceptions to show. Omit it to list the names.'),
        file: z.string().optional().describe('Path relative to the program folder. The default is the only non-test Catala file.'),
      };
    case 'test_skeleton':
    case 'run_scenario':
    case 'explain':
    case 'prove':
      return {
        program: z.string().regex(/\S/, 'Set program to a valid name or omit it').optional().describe('Omit program to use the only program. If there are several programs, specify one name from list_programs.'),
        scope: z.string().optional().describe(id === 'run_scenario' ? 'Scenario to run: a scope without inputs. Omit it to list the names.'
          : id === 'test_skeleton' ? 'Scope to test. Omit it to list the names.'
          : id === 'explain' ? 'Select a scope without inputs. Omit scope to list names.' : 'Scope to prove. Omit it to get the list of scope names.'),
        file: z.string().optional().describe('Use a path relative to the program folder. The default is the only non-test Catala file. If there are several, specify one.'),
      };
    case 'format_program':
      return {
        program: z.string().regex(/\S/, 'Set program to a valid name or omit it').optional().describe('Omit program to format the only program. If there are several programs, specify one name from list_programs.'),
      };
    case 'verify_program':
      return {
        program: z.string().regex(/\S/, 'Set program to a valid name or omit it').optional().describe('Omit program to check the only program. If there are several programs, specify one name from list_programs.'),
        date: featureFields.date.optional().describe('Use today or YYYY-MM-DD. Omit date to use date_vigueur from tache.json.'),
      };
    case 'write_board': {
      const pathError = 'Set path to a board path, for example projects/cabinet/notes or projects/cabinet/matters/<id>. Do not use a file path';
      return {
        path: z.string({ error: pathError }).min(1, pathError).describe('Board document path, for example projects/cabinet/notes or projects/cabinet/matters/<id>.'),
        data: z.record(z.string(), z.unknown(), { error: 'Set data to a JSON object with the document fields' }).describe('JSON object with the document fields. Supplied fields replace existing values. All other fields stay unchanged.'),
      };
    }
    case 'prepare_review': {
      const option = (options: { value: string }[]) => z.enum(options.map(entry => entry.value));
      return {
        name: z.string().trim().min(1).max(120).optional().describe('Required for a new draft.'),
        mode: z.enum(['analysis', 'research']).optional().describe('New drafts use analysis by default.'),
        template: z.string().trim().min(1).optional().describe('ID or name from list_templates.'),
        questions: z.array(z.strictObject({
          name: z.string().trim().min(1).max(120),
          instruction: z.string({ error: 'Enter an instruction for each question' }).trim().min(1, 'Enter an instruction for each question').max(4000),
          format: z.enum(templateFormats).optional().describe('Default: text.'),
        })).min(1, 'Add at least one question').optional().describe('Required if the review has no template or questions.'),
        documents: z.array(z.string().trim().min(1)).optional().describe('Analysis requires case-relative Markdown paths. Include a folder to select all its documents.'),
        search: z.strictObject({
          query: z.string().trim().min(1).max(2000).optional(),
          sources: z.array(option(RESEARCH_SOURCES)).min(1).optional(),
          matieres: z.array(option(CASSATION_MATIERES)).optional().describe('Required for cassation.'),
          publicationBulletin: option(BULLETIN_PUBLICATIONS).optional(),
          sieges: z.array(option(APPEL_SIEGES)).optional(),
          publicationConseilEtat: option(LEBON_PUBLICATIONS).optional().describe('Lebon publication status for Conseil d’État decisions.'),
          villesCaa: z.array(option(CAA_VILLES)).optional().describe('Cities of the administrative appeal courts.'),
          publicationCaa: option(LEBON_PUBLICATIONS).optional().describe('Lebon publication status for administrative appeal court decisions.'),
          typesPremiereInstance: z.array(option(PREMIERE_INSTANCE_TYPES)).optional().describe('Required for premiere_instance.'),
          dateDebut: z.iso.date().optional().describe('First decision date (YYYY-MM-DD).'),
          dateFin: z.iso.date().optional().describe('Last decision date (YYYY-MM-DD).'),
          dispositifOnly: z.boolean().optional().describe('Search only the operative part of each decision. Default: true.'),
        }).optional().describe('Research requires query and sources.'),
        ai: z.enum(['claude', 'codex', 'mistral']).optional().describe('AI provider for the review.'),
        ai_model: z.string().trim().min(1).optional().describe('Model name. Required for codex.'),
        draft: z.string().trim().min(1).optional().describe('Draft ID to update.'),
      };
    }
    case 'run_review': {
      const message = 'Required. Use the draft ID from prepare_review';
      return { draft: z.string({ error: message }).trim().min(1, message).describe('Draft ID from prepare_review.') };
    }
    case 'read_review': {
      const message = 'Required. Use the File value from list_reviews';
      return {
        file: z.string({ error: message }).refine(file => file.trim().length > 0, message).describe('File value from list_reviews.'),
        offset: z.int({ error: 'Use an integer of 0 or more' }).nonnegative('Use an integer of 0 or more').optional().describe('First row to show. Default 0.'),
      };
    }
    case 'create_template': return {
      name: z.string().trim().min(1).max(120).describe('Unique template name.'),
      description: z.string().optional().describe('Purpose of the template.'),
      questions: z.array(z.strictObject({
        nom: z.string().trim().min(1).max(120).describe('Question name.'),
        consigne: z.string().trim().min(1).max(4000).describe('Question to answer for each document.'),
        format: z.enum(templateFormats, {
          error: issue => `Unknown format: ${String(issue.input)}. Use ${templateFormats.join(', ')}`,
        }).optional().describe('Answer format. The default is text.'),
      })).min(1, 'add at least one question').max(40, 'use at most 40 questions').describe('Full list of 1 to 40 questions.'),
      template: z.string().trim().min(1).optional().describe('ID of the template to replace.'),
    };
    case 'verify_review': {
      const message = 'Set file to a review file from list_reviews';
      return { file: z.string({ error: message }).trim().min(1, message).describe('Review file from list_reviews.') };
    }
    case 'rerun_review': {
      const message = 'Set file to a review file from list_reviews';
      return {
        file: z.string({ error: message }).trim().min(1, message).describe('Review file from list_reviews.'),
        ai: z.enum(['claude', 'codex', 'mistral'], { error: 'Set ai to claude, codex or mistral' }).optional().describe('AI provider. Omit ai to keep the current provider.'),
        ai_model: z.string().trim().min(1).optional().describe('Model name. Set ai_model when you switch to codex.'),
      };
    }
    case 'add_columns': {
      const message = 'Set file to a review file from list_reviews';
      return {
        file: z.string({ error: message }).trim().min(1, message).describe('Review file from list_reviews.'),
        questions: reviewQuestions,
      };
    }
    case 'add_index_columns': return { questions: columnQuestions };
    case 'read_index': return {
      document: z.string().trim().min(1, 'Enter text').optional().describe('Text in the document title or source path. The search ignores case and uses NFC.'),
      status: z.enum(['answered', 'unanswered']).optional().describe('Use answered for complete rows or unanswered for rows with missing answers.'),
      offset: z.number().int().nonnegative().optional().describe('Number of matching rows to skip. The default is 0.'),
    };
    case 'build_index': return {
      ai: z.enum(['claude', 'codex', 'mistral']).optional().describe('If you omit ai, the tool keeps the AI of the index. A change to codex requires ai_model.'),
      ai_model: z.string().trim().min(1).optional().describe('Model name. If you omit ai, this model applies to the current provider.'),
    };
    case 'file_document': return {
      document: z.string().min(1).describe('Path relative to the case folder. Include the file extension.'),
      folder: z.string().min(1).describe('Use the exact spelling of a plan folder from read_folder_tree. You can add a subfolder with "/". The tool creates the subfolder if it does not exist.'),
    };
    case 'verify_index': return { compact: z.boolean().optional().describe('Show counts, errors grouped by message and lints by kind. Each error group shows up to 3 example files.') };
    case 'check_docx_sources': return { document: documentPath, compact: z.boolean().optional().describe('Return counts and issues only.') };
    case 'link_note_source': return { document: documentPath, ...noteFields, quote: z.string().min(1).describe('Exact quote from the source.') };
    case 'link_note_sources': return { document: documentPath, links: z.array(z.strictObject({
      ...noteFields,
      quote: z.string().min(1).optional().describe('Exact quote from the source. Omit quotes.'),
      quotes: z.array(z.string().min(1)).min(1).max(100).optional().describe('1 to 100 exact quotes from the same source. Omit quote.'),
    })).min(1).max(100).describe('Notes and their sources.') };
  }
}

function folderPath(value: string) {
  const name = value.trim().replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  return { name, segments: name.split('/').map(part => part.trim()) };
}

const folderName = z.string().regex(/^[^:*?"<>|]*$/, 'Do not use : * ? " < > |').superRefine((value, ctx) => {
  const { name, segments } = folderPath(value);
  let message;
  if (name.length > 200) message = 'Use at most 200 characters';
  else if (segments.includes('')) message = 'Give each folder a name';
  else if (segments[0] === REVIEW_FOLDER) message = 'Do not use "Tabular Review" as the first folder';
  else if (segments.some(part => part.startsWith('.'))) message = 'Do not start a folder name with a dot';
  else if (segments.some(part => /[\u0000-\u001f]/.test(part))) message = 'Do not use control characters';
  if (message) ctx.addIssue({ code: 'custom', message });
});

const proposalFolders = z.array(z.strictObject({
  nom: folderName.describe('Use "/" for subfolders. No folder name can start with a dot.'),
  explication: z.string().optional().describe('Folder purpose.'),
  type: z.string().optional().describe('Document type. The default is the first-level folder name.'),
})).min(1).max(30).refine(folders => {
  const names = folders.map(({ nom }) => folderPath(nom).segments.join('/').toLowerCase());
  return new Set(names).size === names.length;
}, 'Use each folder path only once, regardless of case').describe('Complete list of proposed folders.');

const exhibitPathsMessage = 'Set exhibits to case file paths in exhibit order';

const featureFields: Record<string, z.ZodType> = {
  query: z.string().regex(/\S/).describe('SQL statement to run in the case database.'),
  documents: z.array(z.string()).describe('Document paths relative to the case folder.'),
  force: z.boolean().describe('Convert previously converted documents again.'),
  folders: proposalFolders,
  reason: z.string().describe('Reason for the proposal.'),
  ai: z.string().describe('AI provider name.'),
  ai_model: z.string().describe('Model name.'),
  questions: z.array(z.unknown()).describe('Questions for the new columns.'),
  ontology: z.strictObject({ arborescence: proposalFolders }, {
    error: issue => issue.code === 'invalid_type' ? 'required object. Use {"arborescence":[{"nom":"Example"}]}' : undefined,
  }).describe('Complete folder tree for the lawyer to review.'),
  search: z.record(z.string(), z.unknown()).describe('Search settings.'),
  exhibits: z.array(z.string(), { error: exhibitPathsMessage }).min(1, exhibitPathsMessage).describe('File paths relative to the case root in exhibit order.'),
  path: z.string().min(1, 'Set path to a board path, for example projects/cabinet/matters').describe('Board path, for example projects/cabinet/matters or projects/cabinet/matters/<id>.'),
  file: z.string().describe('Path to the review or Catala file.'),
  project: z.string().describe('Project ID.'),
  mode: z.string().describe('Use analyse or recherche.'),
  name: z.string().describe('Review or template name.'),
  template: z.string().describe('Review template ID.'),
  description: z.string().describe('Review description.'),
  deadlines: z.string().describe('Optional deadline file name, not a path. Use suivi.json for the main goal or <goal>-suivi.json for another goal. Omit deadlines to check all deadline files of the case.'),
  memory: z.string().describe('Optional goal name, for example appeal. Do not use a path or file extension. Omit memory to check all memories.'),
  program: z.string().describe('Catala program name.'),
  scope: z.string().describe('Catala scope name.'),
  variable: z.string().describe('Catala variable name.'),
  date: z.string().describe('Use today or YYYY-MM-DD.'),
  source: z.string().describe('Source ID.'),
  excerpt: z.string().describe('Exact text from the source.'),
  title: z.string().describe('Section title.'),
};

function featureCommandContract(name: string, parameters: Record<string, string>, required: readonly string[] = []) {
  const fields = commandArguments(name);
  const args = Object.fromEntries(Object.entries(parameters).map(([key, spec]) => {
    const field = fields?.[key] ?? (spec === '--documents'
      ? z.string().describe('Document paths separated by commas.')
      : featureFields[key] ?? z.string());
    const input = fields || spec === '#' || required.includes(key) ? field : field.optional();
    return [key, input];
  }));
  return { ...featureToolContracts.Feature, inputSchema: { ...featureToolContracts.Feature.inputSchema, args: z.strictObject(args) } };
}

const featureMetadata = herisson.catalogue as unknown as readonly {
  nom: string;
  parametres?: Record<string, string>;
  commandes: readonly { nom: string; readOnly?: boolean; idempotent?: boolean; required?: readonly string[]; pm: readonly string[]; parametres?: Record<string, string> }[];
}[];
const featureOperations = [
  ...compositeToolOperations('features', featureToolContracts, readFeatureToolActions, featureSplitActions),
  ...featureMetadata.flatMap((feature) => feature.commandes.map(({ parametres = feature.parametres ?? {}, ...command }) => makeOperation(
    `features.${feature.nom}.${command.nom}`,
    'features',
    'Feature',
    'run',
    { feature: feature.nom, command: command.nom, pm: command.pm, parameters: parametres },
    featureCommandContract(command.nom, parametres, command.required),
    command.readOnly ? 'read' : 'action',
    ['dossier'],
    command.idempotent,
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
