import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { readOntology } from '../../../../server/piecemaker/okf/ontology.js';
import type { ClassificationFolder, Draft, Provider, Review, ReviewDetail, ReviewSummary, RowRequest, Template, TemplateColumn } from '../shared.js';
import { classificationColumn, classifyColumn, DEFAULT_CLASSIFICATION, DEFAULT_MODEL, DEFAULT_PROVIDER, documentTitle, emptyColumns, hasActions, INDEX_MODEL, INDEX_TEMPLATE_NAME, isCaseIndex, isCellFilled, LEGACY_INDEX_NAMES, reviewCategory } from '../shared.js';
import { verifyCitation } from './citations.js';
import { addClassification, proposeClassification, readClassification, readClassificationProposal } from './classification.js';
import { assertHostOrigin } from './classify.js';
import { columnQuestions, reviewQuestionKeys, reviewQuestions } from './column-questions.js';
import { listMarkdownDocuments, resolveMarkdownDocument } from './documents.js';
import { deleteDraft, listDrafts, readDrafts, upsertDraft } from './drafts.js';
import { assertProject, assertReviewFile, isInside, isRealPathInside, UserError } from './paths.js';
import { legifranceConfigured, researchState, startResearch, validateFilters } from './research.js';
import { deriveStatus, listReviews, readReview, updateReview } from './reviews.js';
import { INDEX_TEMPLATE, MAX_COLUMNS, MENTIONS_COLUMN, normalizeColumn, readTemplates, upsertTemplate } from './templates.js';

type Input = Record<string, unknown>;

export type AssistantLaunchers = {
  isRunning(project: string, file: string): boolean;
  launchAnalysis(body: Input): Promise<ReviewDetail>;
  launchResearch(body: Input): Promise<ReviewDetail>;
  appendDocuments(body: Input & { resume: string[] }): Promise<ReviewDetail>;
};

const RESEARCH_POLL_MS = 1000;
const RESEARCH_RUNNING = new Set(['counting', 'listing', 'downloading']);
const CONCURRENCY = 3;
const INDEX_REQUEST = /chronolog|tri des pi[eè]ces|^(index|case[ -]index)$|(case[ -]index|index|inventaire) (des pi[eè]ces|du dossier)|inventaire int[eé]gral|(scan|revue|lecture) int[eé]grale?/i;
const SINGLE_INDEX = 'Une seule analyse lit toutes les pièces du dossier, pour la chronologie et le tri : complétez-la avec pm dossier case-index, elle s’affiche dans l’onglet Dossier.';

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '');

const question = (column: TemplateColumn) => ({ nom: column.name, consigne: column.prompt, format: column.format, ...(column.tags ? { etiquettes: column.tags } : {}) });

function columns(value: unknown, english = false): TemplateColumn[] {
  if (!Array.isArray(value)) throw new UserError(english ? 'Use an array of questions.' : 'questions : liste attendue.');
  return value.map((entry) => {
    const input = (entry ?? {}) as Input;
    const prompt = text(english ? input.instruction ?? input.consigne : input.consigne);
    if (english && !prompt) throw new UserError('Enter an instruction for each question.');
    return normalizeColumn({ name: text(english ? input.name ?? input.nom : input.nom) || prompt.replace(/\s+/g, ' ').slice(0, 60), prompt, format: input.format, tags: input.etiquettes });
  });
}

function findTemplate(value: unknown, english = false): Template {
  const wanted = text(value).toLowerCase();
  const template = readTemplates().find((entry) => entry.id === text(value) || entry.name.toLowerCase() === wanted);
  if (!template) throw new UserError(english ? `Unknown template: ${text(value)}. Use an ID or name from list_templates.` : `Modèle introuvable : ${text(value)} (action modeles).`);
  return template;
}

function documentRows(project: string, value: unknown, english = false): RowRequest[] {
  if (!Array.isArray(value)) throw new UserError(english ? 'Use an array of document or folder paths.' : 'documents : liste de fichiers ou de dossiers attendue.');
  const available = listMarkdownDocuments(project).map((document) => document.path);
  const rows: RowRequest[] = [];
  for (const entry of value) {
    const wanted = text(entry).replace(/\\/g, '/').replace(/^\.(\/|$)/, '').replace(/\/+$/, '');
    const matches = available.includes(wanted) ? [wanted] : available.filter((document) => !wanted || document.startsWith(`${wanted}/`));
    if (!matches.length) {
      if (!english) throw new UserError(`Aucun document Markdown pour « ${text(entry)} » (Glob sur les .md du dossier).`);
      const absolute = path.resolve(project, wanted);
      const exists = absolute === project || (isInside(project, absolute) && fs.existsSync(absolute) && isRealPathInside(project, absolute));
      const reason = exists ? 'No Markdown documents at' : 'Path not found:';
      const folders = [...new Set(available.map(file => file.includes('/') ? file.split('/')[0] : '.'))].slice(0, 10);
      const fix = folders.length ? `Use one of these case folders: ${folders.join(', ')}.` : 'Add a Markdown document to the case folder.';
      throw new UserError(`${reason} ${text(entry)}. ${fix}`);
    }
    for (const match of matches) {
      if (!rows.some((row) => row.documents[0] === match)) rows.push({ label: path.posix.basename(match, '.md'), documents: [match] });
    }
  }
  return rows;
}

function resolved(draft: Draft): { provider: Provider; model: string } {
  const provider = draft.provider ?? DEFAULT_PROVIDER;
  return { provider, model: draft.model || (isCaseIndex(draft) ? INDEX_MODEL : DEFAULT_MODEL)[provider] };
}

function reviewSettings(input: Input, current: { provider?: Provider; model?: string }, running = false, defaults = INDEX_MODEL) {
  const currentProvider = current.provider ?? DEFAULT_PROVIDER;
  const provider = input.ia === undefined ? currentProvider : input.ia;
  if (provider !== 'claude' && provider !== 'codex' && provider !== 'mistral') throw new UserError('Set ai to claude, codex or mistral.');
  if (running) return { provider: current.provider, model: current.model };
  const model = text(input.modele_ia) || (provider === currentProvider && current.model) || defaults[provider];
  if (!model) throw new UserError(`Set ai_model. ${provider} has no default model.`);
  return { provider, model };
}

function missing(draft: Draft, english = false): string[] {
  const absent: string[] = [];
  if (!draft.columns.length) absent.push('questions');
  if (draft.mode === 'recherche') {
    if (!text(draft.research?.query)) absent.push(english ? 'search.query' : 'recherche.query');
    try {
      validateFilters(draft.research);
    } catch (error) {
      if (english) {
        const filters = draft.research;
        if (!filters?.sources?.length) absent.push('search.sources');
        if (filters?.sources?.includes('cassation') && !filters.matieres?.length) absent.push('search.matieres');
        if (filters?.sources?.includes('premiere_instance') && !filters.typesPremiereInstance?.length) absent.push('search.typesPremiereInstance');
        if (!absent.some(item => item.startsWith('search.'))) absent.push('valid search query and date range');
      } else absent.push(`recherche : ${error instanceof Error ? error.message : String(error)}`);
    }
  } else if (!draft.rows.length) absent.push('documents');
  if (!resolved(draft).model) absent.push(english ? 'ai_model' : 'modele_ia');
  return absent;
}

function draftSummary(draft: Draft, english = false) {
  const { provider, model } = resolved(draft);
  return {
    projet: draft.id,
    nom: draft.title,
    ...(isCaseIndex(draft) ? { index: true } : {}),
    mode: draft.mode ?? 'analyse',
    ...(draft.templateName ? { modele: draft.templateName } : {}),
    questions: draft.columns.map((column) => column.name),
    ...(draft.mode === 'recherche' ? { recherche: draft.research ?? {} } : { documents: draft.rows.map((row) => row.documents[0]) }),
    ia: provider,
    modele_ia: model,
    ...(draft.error ? { erreur: draft.error } : {}),
    a_completer: missing(draft, english),
  };
}

function reviewSummary(review: ReviewSummary) {
  return { fichier: review.file, nom: review.title, ...(isCaseIndex(review) ? { index: true } : {}), categorie: review.category, statut: review.status, lignes: `${review.doneCount}/${review.rowCount}`, date: review.createdAt };
}

async function findDraft(project: string, id: unknown, english = false): Promise<Draft> {
  if (english && !text(id)) throw new UserError('Set draft to the draft ID from prepare_review.');
  const draft = listDrafts([project]).find((entry) => entry.id === text(id));
  if (!draft && english) {
    const started = (await listReviews([project], () => false)).find(review => review.draftId === text(id));
    if (started) throw new UserError(`This draft already started. Call read_review with file ${started.file} to follow progress.`);
    throw new UserError(`Unknown draft: ${text(id)}. Call list_reviews to get draft IDs.`);
  }
  if (!draft) throw new UserError(`Projet de tabular review introuvable : ${text(id)} (action lister).`);
  return draft;
}

async function prepare(project: string, input: Input, launchers: AssistantLaunchers) {
  const english = input.language === 'en';
  if (input.mode !== undefined && !['analysis', 'research', 'analyse', 'recherche'].includes(String(input.mode))) {
    throw new UserError(english ? 'Set mode to analysis or research.' : 'Choisissez le mode analyse ou recherche.');
  }
  if (input.ia !== undefined && input.ia !== 'claude' && input.ia !== 'codex' && input.ia !== 'mistral') {
    throw new UserError(english ? 'Set ai to claude, codex or mistral.' : 'Choisissez claude, codex ou mistral.');
  }
  if (Array.isArray(input.questions) && !input.questions.length) {
    throw new UserError(english ? 'Add at least one question.' : 'Ajoutez au moins une question.');
  }
  const previous = input.projet ? await findDraft(project, input.projet, english) : undefined;
  const mode = input.mode === 'research' || input.mode === 'recherche' || (input.mode === undefined && previous?.mode === 'recherche') ? 'recherche' : undefined;
  const template = input.modele ? findTemplate(LEGACY_INDEX_NAMES.includes(input.modele) ? INDEX_TEMPLATE_NAME : input.modele, english) : null;
  const indexed = previous && isCaseIndex(previous);
  const wantsIndex = !mode && (template?.name === INDEX_TEMPLATE_NAME || (template && hasActions(template.columns)) || INDEX_REQUEST.test(text(input.nom)));
  if (wantsIndex && !indexed) return { ...await caseIndex(project, launchers), index: true, suite: SINGLE_INDEX };
  if (english && !previous && !text(input.nom)) throw new UserError('Set name to the review name.');
  const questions = input.questions === undefined ? null : columns(input.questions, english);
  const chosenColumns = template || questions ? [...(template?.columns ?? []), ...(questions ?? [])] : previous?.columns ?? [];
  const nextColumns = indexed && !classifyColumn(chosenColumns) ? [...chosenColumns, classificationColumn(readClassification(project))] : chosenColumns;
  if (hasActions(nextColumns)) throw new UserError(english ? 'Ask the lawyer to prepare document sorting in the panel.' : 'Tri des pièces : l’avocat le prépare depuis le volet Tabular Review.');
  const draft = upsertDraft({
    id: previous?.id,
    project,
    title: indexed ? previous.title : text(input.nom) || previous?.title,
    templateName: indexed ? previous.templateName : template?.name ?? (questions ? '' : previous?.templateName ?? ''),
    columns: nextColumns,
    rows: !mode && input.documents !== undefined ? documentRows(project, input.documents, english) : mode ? [] : previous?.rows ?? [],
    mode,
    research: mode ? { ...(previous?.research ?? {}), ...((input.recherche ?? {}) as Input) } : undefined,
    ...(indexed && input.language === 'en' ? reviewSettings(input, previous) : {
      provider: input.ia ?? previous?.provider,
      model: input.modele_ia ?? previous?.model,
    }),
    error: '',
  });
  return draftSummary(draft, english);
}

async function caseIndex(project: string, launchers: AssistantLaunchers) {
  const review = (await listReviews([project], launchers.isRunning)).find(isCaseIndex);
  if (review) {
    await addClassification(project, review.file);
    return { fichier: review.file, absentes: unindexedDocuments(project, await readReview(project, review.file)).length };
  }
  const classification = classificationColumn(readClassification(project));
  const draft = listDrafts([project]).find(isCaseIndex);
  if (draft) {
    if (!classifyColumn(draft.columns)) upsertDraft({ ...draft, columns: [...draft.columns, classification] });
    return { projet: draft.id };
  }
  const columns = readTemplates().find((entry) => entry.name === INDEX_TEMPLATE_NAME)?.columns ?? INDEX_TEMPLATE.columns;
  const created = upsertDraft({ project, title: INDEX_TEMPLATE_NAME, templateName: INDEX_TEMPLATE_NAME, columns: [...columns, ...(columns.some((entry) => entry.name === MENTIONS_COLUMN.name) ? [] : [MENTIONS_COLUMN]), classification], rows: documentRows(project, ['']) });
  return { projet: created.id };
}

function reviewName(project: string, value: unknown, reviewCommand = false): string {
  const file = reviewCommand ? text(value) : path.basename(text(value));
  if (reviewCommand && !file) throw new UserError('Set file to a review file from list_reviews.');
  try {
    assertReviewFile(project, file);
  } catch (error) {
    if (reviewCommand && error instanceof UserError) throw new UserError(`Unknown review: ${file}. Call list_reviews to get review files.`);
    throw error;
  }
  return file;
}

function indexRows(review: Review, documents: ReturnType<typeof listMarkdownDocuments>) {
  const available = new Set(documents.map((document) => document.path.normalize('NFC')));
  const incomplete = review.rows.filter((row) => emptyColumns(review, row.id).length);
  const missingSources = new Set(incomplete.filter((row) => row.documents.some((document) => !available.has(document.source.normalize('NFC')))));
  return { incomplete, missingSources };
}

async function verifyReview(project: string, file: string, launchers: AssistantLaunchers) {
  const review = await readReview(project, file);
  let answers = 0;
  let found = 0;
  let missing = 0;
  const problems: { row: number; label: string; question: number; document: string }[] = [];
  for (const [index, row] of review.rows.entries()) {
    const cells = review.cells[row.id];
    if (!cells || !Object.values(cells).some(cell => cell.citations?.length)) continue;
    const documents = row.documents.flatMap(({ source }) => {
      try {
        return [{ name: source, text: fs.readFileSync(resolveMarkdownDocument(project, source), 'utf8') }];
      } catch (error) {
        if (error instanceof UserError) return [];
        throw error;
      }
    });
    for (const column of review.columns) {
      const citations = cells[String(column.index)]?.citations;
      if (!citations?.length) continue;
      answers++;
      for (const citation of citations) {
        if (verifyCitation(documents, citation).verified) found++;
        else {
          missing++;
          if (missing <= 10) problems.push({ row: index + 1, label: row.label, question: column.index, document: citation.document });
        }
      }
    }
  }
  return { status: deriveStatus(review, launchers.isRunning(project, file)), answers, found, missing, problems };
}

async function readOut(project: string, file: string, launchers: AssistantLaunchers, input?: Input) {
  const review = await readReview(project, file);
  const running = launchers.isRunning(project, file);
  const header = {
    fichier: file,
    nom: review.title,
    categorie: reviewCategory(review),
    statut: deriveStatus(review, running),
    colonnes: review.columns.map((column) => ({ colonne: column.index, ...question(column), ...(column.action ? { action: column.action } : {}) })),
  };
  const line = (row: Review['rows'][number]) => ({
    ligne: row.id,
    document: documentTitle(review, row),
    sources: row.documents.map((document) => document.source),
    statut: row.status,
    ...(row.piece ? { piece: row.piece } : {}),
  });
  const answers = (row: Review['rows'][number]) => Object.fromEntries(review.columns.map((column) => [column.index, review.cells[row.id]?.[String(column.index)]?.summary ?? '']));
  if (input?.language !== 'en' || !isCaseIndex(review)) {
    return { ...header, lignes: review.rows.map((row) => ({ ...line(row), reponses: answers(row) })) };
  }

  const documents = listMarkdownDocuments(project);
  const { incomplete, missingSources } = indexRows(review, documents);
  const unanswered = new Set(incomplete);
  const normalize = (value: string) => value.normalize('NFC').toLowerCase();
  const search = normalize(text(input.document));
  const matches = review.rows.filter((row) => {
    if (input.status && input.status !== (unanswered.has(row) ? 'unanswered' : 'answered')) return false;
    return !search || normalize(documentTitle(review, row) ?? '').includes(search)
      || row.documents.some((document) => normalize(document.source).includes(search));
  });
  const offset = Number(input.offset ?? 0);
  const next = offset + 50;
  const total = review.rows.length;
  const answered = total - incomplete.length;
  const sentences: string[] = [];
  const progress = `${answered} of ${total} index rows are complete.`;
  if (running) sentences.push('Analysis is running.', progress, 'Check again with read_index.');
  else if (header.statut === 'cancelled') sentences.push('At least one row was cancelled.', progress);
  if (missingSources.size) sentences.push('Add or convert the missing source documents.', "Then get the lawyer's approval and call build_index.");
  else if (!running && (incomplete.length || unindexedDocuments(project, review, documents).length)) {
    sentences.push("Get the lawyer's approval before you call build_index.");
  }
  if (!matches.length) sentences.push('No rows match.', 'Change or remove the filters.');
  else if (offset >= matches.length) sentences.push('Use offset 0 to see the first page.');
  else if (next < matches.length) sentences.push(`Use offset ${next} for the next page.`);
  return {
    ...header, total, avec_reponse: answered, sans_reponse: incomplete.length, sans_source: missingSources.size,
    correspondances: matches.length, ...(next < matches.length ? { offset_suivant: next } : {}),
    lignes: matches.slice(offset, next).map((row) => {
      if (!unanswered.has(row)) return { ...line(row), reponses: answers(row) };
      const raison = missingSources.has(row) ? 'Source document missing from the case.'
        : running && row.status === 'running' ? 'Analysis is running.' : row.error || 'Waiting for analysis.';
      const reponses = Object.fromEntries(Object.entries(answers(row)).filter(([index]) => isCellFilled(review.cells[row.id]?.[index])));
      return { ...line(row), raison, ...(Object.keys(reponses).length ? { reponses } : {}) };
    }),
    message: sentences.join(' ') || 'The index is complete.',
  };
}

async function editColumns(project: string, input: Input, launchers: AssistantLaunchers) {
  const english = input.language === 'en';
  const reviewCommand = english && input.command === 'add_columns';
  const file = reviewName(project, input.fichier, reviewCommand);
  let questions = input.questions;
  const running = launchers.isRunning(project, file);
  if (english) {
    const parsed = (reviewCommand ? reviewQuestions : columnQuestions).safeParse(questions);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      const field = issue.code === 'unrecognized_keys' ? '.' + issue.keys[0] : '';
      const path = issue.path.map(part => typeof part === 'number' ? `[${part}]` : '.' + String(part)).join('');
      if (reviewCommand && field) throw new UserError(`Unknown parameter: questions${path}${field}. Expected keys: ${reviewQuestionKeys}.`);
      if (reviewCommand && issue.code === 'too_small' && !path) throw new UserError('Add at least one question.');
      throw new UserError(`questions${path}${field}: ${issue.message}`);
    }
    if (running) throw new UserError(`Wait for the analysis to finish. Then call ${reviewCommand ? 'add_columns' : 'add_index_columns'} again.`);
    questions = parsed.data;
  } else {
    if (running) throw new UserError('Attendez la fin de l’analyse pour modifier ses colonnes.');
    if (!Array.isArray(questions) || !questions.length) throw new UserError('questions : liste attendue.');
  }
  const summary = ({ index, name, format }: Review['columns'][number]) => ({ number: index, name, format });
  const result: Record<'added' | 'edited' | 'removed', ReturnType<typeof summary>[]> = { added: [], edited: [], removed: [] };
  const saved = await updateReview(project, file, (review) => {
    for (const list of Object.values(result)) list.length = 0;
    const key = (name: string) => name.trim().normalize('NFC').toLowerCase();
    const nameSources = new Map<number, string>();
    for (const [i, raw] of (questions as Input[]).entries()) {
      const entry = raw ?? {};
      const source = `questions[${i}]`;
      const checkName = (name: string, index: number) => {
        const duplicate = review.columns.find(column => column.index !== index && key(column.name) === key(name));
        if (duplicate) {
          if (reviewCommand) throw new UserError(`${source}.nom: Column Q${duplicate.index} already has the name "${duplicate.name}". Use a different name.`);
          const other = nameSources.get(duplicate.index) ?? `Column ${duplicate.index}`;
          throw new UserError(`${source}.nom: ${other} already has this name. Use a different name.`);
        }
        nameSources.set(index, source);
      };
      if (entry.colonne === undefined) {
        if (review.columns.length >= MAX_COLUMNS) throw new UserError(english ? `${source}.consigne: The ${reviewCommand ? 'review' : 'index'} can have up to ${MAX_COLUMNS} columns.` : `Une analyse tabulaire contient au plus ${MAX_COLUMNS} questions.`);
        const index = Math.max(-1, ...review.columns.map((column) => column.index)) + 1;
        const column = { index, ...columns([entry])[0] };
        if (english) {
          checkName(column.name, index);
          result.added.push(summary(column));
        }
        review.columns.push(column);
        continue;
      }
      const position = review.columns.findIndex((column) => column.index === Number(entry.colonne));
      if (position < 0) throw new UserError(english ? `${source}.colonne: Column ${entry.colonne} was not found. Use a number from ${reviewCommand ? 'read_review' : 'read_index'}.` : `Colonne introuvable : ${String(entry.colonne)}`);
      const target = review.columns[position];
      if (entry.supprimer === true) {
        if (english) result.removed.push(summary(target));
        review.columns.splice(position, 1);
        for (const cells of Object.values(review.cells)) delete cells[String(target.index)];
        continue;
      }
      if (target.action === 'classify' && (entry.consigne !== undefined || entry.format !== undefined || entry.etiquettes !== undefined)) {
        const field = entry.consigne !== undefined ? 'consigne' : entry.format !== undefined ? 'format' : 'etiquettes';
        throw new UserError(english ? `${source}.${field}: You can only change nom for the classification column.` : 'Le classement suit l’arborescence : modifiez-la avec l’action arborescence.');
      }
      if (english) {
        if (entry.nom && key(text(entry.nom)) !== key(target.name)) checkName(text(entry.nom), target.index);
        if (entry.etiquettes && (entry.format ?? target.format) !== 'tags') throw new UserError(`${source}.etiquettes: Use labels only with format tags.`);
        if (entry.format === 'tags' && !entry.etiquettes && !target.tags?.length) throw new UserError(`${source}.etiquettes: Enter 1 to 30 labels for format tags.`);
      }
      review.columns[position] = {
        index: target.index,
        ...normalizeColumn({ ...target, name: text(entry.nom) || target.name, prompt: text(entry.consigne) || target.prompt, format: entry.format ?? target.format, tags: entry.etiquettes ?? target.tags }),
      };
      if (english) result.edited.push(summary(review.columns[position]));
    }
  });
  if (english) {
    if (reviewCommand) return { fichier: file, ...result };
    const questionEdited = (questions as Input[]).some(entry => entry.colonne !== undefined &&
      (entry.consigne !== undefined || entry.format !== undefined || entry.etiquettes !== undefined));
    const message = [
      result.added.length && 'New columns have no answers.',
      questionEdited && "The answers of the edited columns did not change. They answer the previous question. To get new answers, get the lawyer's approval, remove the column, add it again, then call build_index.",
      result.removed.length && 'The tool deleted the answers in the removed columns.',
      result.added.length && "Get the lawyer's approval. Then call build_index to analyze empty cells.",
      !result.added.length && !questionEdited && 'No analysis is necessary.',
    ].filter(Boolean).join(' ');
    return { ...result, total: saved.columns.length, message };
  }
  return readOut(project, file, launchers);
}

function classificationTree(project: string, input: Input) {
  const out = (folders: ClassificationFolder[]) => folders.map((folder) => ({ nom: folder.name, explication: folder.explanation, ...(folder.type ? { type: folder.type } : {}) }));
  if (input.dossiers === undefined) {
    const { arborescence, erreur } = readOntology(project);
    const dossiers = out(arborescence ?? DEFAULT_CLASSIFICATION);
    const proposal = readClassificationProposal(project);
    return {
      dossiers,
      ...(erreur ? { warning: 'The stored filing plan is invalid. This is the default plan. The lawyer must save the plan again in Case index > Classement.' } : {}),
      ...(proposal ? { proposition: { dossiers: out(proposal.dossiers), motif: proposal.motif, date: proposal.date } } : {}),
    };
  }
  const dossiers = out(readClassification(project));
  const pending = readClassificationProposal(project);
  const proposal = proposeClassification(project, Array.isArray(input.dossiers) ? input.dossiers.map((entry: Input) => ({ name: entry?.nom, explanation: entry?.explication, type: entry?.type })) : input.dossiers, input.motif);
  if (!proposal) {
    const removed = pending ? ' The pending proposal was removed.' : '';
    return { dossiers, message: `The proposed plan is identical to the plan in force. No proposal is stored.${removed}` };
  }
  const review = 'The filing plan in force did not change. The lawyer can accept, reject or edit each change in Case index > Classement.';
  const saved = pending ? 'The new proposal replaced the pending proposal.' : 'Proposal saved.';
  return { dossiers, proposition: { dossiers: out(proposal.dossiers), motif: proposal.motif, date: proposal.date }, message: `${saved} ${review}` };
}

function unindexedDocuments(project: string, review: Review, documents = listMarkdownDocuments(project)) {
  const known = new Set(review.rows.flatMap((row) => row.documents.map((document) => document.source.normalize('NFC'))));
  return documents.filter((document) => !known.has(document.path.normalize('NFC')));
}

async function checkMistral(project: string, input: Input, message: string) {
  const origin = assertHostOrigin(input.hostOrigin);
  const response = origin && await fetch(`${origin}/api/piecemaker/local/mistral-sdk/delegation`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ project }), redirect: 'error',
  });
  if (!response || !response.ok) throw new UserError(message);
}

async function relaunch(project: string, input: Input, launchers: AssistantLaunchers) {
  const english = input.language === 'en';
  const file = reviewName(project, input.fichier, english);
  const review = await readReview(project, file);
  if (reviewCategory(review) !== 'documents') throw new UserError(english
    ? 'Only document reviews can run again here. Use the sort or research button in the review panel.'
    : 'Seule une analyse de documents se relance ici : le tri et la recherche ont leur propre bouton dans le volet.');
  const running = launchers.isRunning(project, file);
  const index = isCaseIndex(review);
  const documents = listMarkdownDocuments(project);
  const { incomplete, missingSources } = indexRows(review, documents);
  const resume = incomplete.filter((row) => !missingSources.has(row)).map((row) => row.id);
  const skipped = missingSources.size;
  const rows = unindexedDocuments(project, review, documents)
    .map((document) => ({ label: path.posix.basename(document.path, '.md'), documents: [document.path] }));
  const start = !running && Boolean(rows.length || resume.length);
  const settings = index || english ? reviewSettings(input, review, running, index ? INDEX_MODEL : DEFAULT_MODEL) : { provider: review.provider, model: review.model };
  const { provider, model } = start ? settings : review;
  if (start && english && !index && provider === 'mistral') {
    await checkMistral(project, input, 'Connect a Mistral account in the PieceMaker settings, or call rerun_review with ai claude or codex.');
  }
  const detail = start ? await launchers.appendDocuments({ project, file, rows, resume, ...(index || english ? settings : {}), language: input.language, proxyOrigin: input.proxyOrigin, hostOrigin: input.hostOrigin }) : null;
  const result = { fichier: file, ajoutes: start ? rows.length : 0, statut: detail?.status ?? deriveStatus(review, running) };
  if (!index && english) return { ...result, relancees: start ? resume.length : 0, running, ignorees: skipped };
  if (!index) return result;
  let message = running ? 'Analysis is already running.' : start ? 'Analysis started.' : skipped ? 'Only rows with missing source documents remain.' : 'The index is complete.';
  if (running && (input.ia !== undefined || input.modele_ia !== undefined)) message += ' The AI did not change.';
  if (skipped) message += skipped === 1
    ? ' 1 row has no source document in the case; it was not analyzed.'
    : ` ${skipped} rows have no source document in the case; they were not analyzed.`;
  if (skipped) message += ' Add or convert these documents, then call build_index again.';
  return {
    ...result, ia: provider, modele_ia: model, relancees: start ? resume.length : 0,
    sans_reponse: incomplete.length + (start ? rows.length : 0),
    ...(skipped ? { ignorees: skipped } : {}),
    message: `${message} Use read_index to check the index.`,
  };
}

function saveTemplate(input: Input) {
  const previous = input.modele ? findTemplate(input.modele) : null;
  const id = previous?.id ?? randomUUID();
  const saved = upsertTemplate({
    id,
    name: text(input.nom) || previous?.name,
    description: input.description ?? previous?.description ?? '',
    columns: input.questions === undefined ? previous?.columns : columns(input.questions),
  });
  const template = saved.find((entry) => entry.id === id);
  return { id: template?.id, nom: template?.name, description: template?.description, questions: template?.columns.map(question) };
}

function watchResearch(id: string, draft: Draft, launch: (body: Input) => Promise<unknown>) {
  const fail = (error: unknown) => {
    if (readDrafts().some((entry) => entry.id === draft.id)) upsertDraft({ ...draft, error: error instanceof Error ? error.message : String(error) });
  };
  const check = () => {
    let state;
    try {
      state = researchState(id);
    } catch (error) {
      fail(error);
      return;
    }
    if (RESEARCH_RUNNING.has(state.phase)) {
      setTimeout(check, RESEARCH_POLL_MS).unref();
      return;
    }
    if (state.phase !== 'done') {
      fail(new Error(state.error ?? (state.phase === 'too_broad' ? `Recherche trop large : ${state.total} résultats.` : `Recherche ${state.phase}.`)));
      return;
    }
    launch({ id }).then(() => deleteDraft(draft.id), fail);
  };
  check();
}

async function launch(project: string, input: Input, launchers: AssistantLaunchers) {
  const english = input.language === 'en';
  const draft = await findDraft(project, input.projet, english);
  const index = isCaseIndex(draft);
  if (index) Object.assign(draft, reviewSettings(input, draft));
  const absent = missing(draft, english);
  if (absent.length && english) throw new UserError(`Missing: ${absent.join(', ')}. Call prepare_review with draft ${draft.id} to add the missing items.`);
  if (absent.length) throw new UserError(`À compléter avant de lancer : ${absent.join(', ')}.`);
  const { provider, model } = resolved(draft);
  if (english && draft.mode === 'recherche' && !legifranceConfigured()) {
    throw new UserError('Ask the lawyer to connect Légifrance (PISTE) in the PieceMaker settings, then call run_review again.');
  }
  if (!index && provider === 'mistral') {
    await checkMistral(project, input, english
      ? 'Connect a Mistral account in the PieceMaker settings, or prepare the draft with ai claude or codex.'
      : 'Connectez un compte Mistral dans les paramètres PieceMaker ou choisissez Claude ou Codex.');
  }
  const settings = { project, draftId: draft.id, title: draft.title, columns: draft.columns, provider, model, concurrency: CONCURRENCY, language: input.language, proxyOrigin: input.proxyOrigin, hostOrigin: input.hostOrigin };
  if (draft.mode === 'recherche') {
    const state = startResearch(draft.research);
    watchResearch(state.id, draft, (body) => launchers.launchResearch({ ...settings, ...body }));
    if (english) return { recherche: state.id, ia: provider };
    return { recherche: state.id, suite: 'Recherche lancée : la revue démarre à la fin du téléchargement (action lister).' };
  }
  const detail = await launchers.launchAnalysis({ ...settings, templateName: draft.templateName || 'Questions personnalisées', rows: draft.rows });
  deleteDraft(draft.id);
  if (index) return {
    fichier: detail.file, statut: detail.status, ia: provider, modele_ia: model,
    ajoutes: draft.rows.length, relancees: 0, sans_reponse: draft.rows.length,
    message: 'Analysis started. Use read_index to check progress.',
  };
  if (english) return { fichier: detail.file, lignes: draft.rows.length, ia: provider };
  return { fichier: detail.file, statut: detail.status };
}

export async function assistant(body: Input, launchers: AssistantLaunchers): Promise<unknown> {
  const action = text(body.action);
  if (action === 'modeles') {
    if (body.modele) {
      const template = findTemplate(body.modele);
      return { id: template.id, nom: template.name, description: template.description, questions: template.columns.map(question) };
    }
    return readTemplates().map((template) => ({ id: template.id, nom: template.name, description: template.description, questions: template.columns.length }));
  }
  if (action === 'create_template') return saveTemplate(body);
  const project = assertProject(body.project);
  if (action === 'lister') {
    return {
      projets: listDrafts([project]).map(draft => draftSummary(draft)),
      analyses: (await listReviews([project], launchers.isRunning)).map(reviewSummary),
    };
  }
  if (action === 'preparer') return prepare(project, body, launchers);
  if (action === 'lancer') return launch(project, body, launchers);
  if (action === 'index') return caseIndex(project, launchers);
  if (action === 'verifier') return verifyReview(project, reviewName(project, body.fichier, true), launchers);
  if (action === 'lire') return readOut(project, reviewName(project, body.fichier), launchers, body);
  if (action === 'colonnes') return editColumns(project, body, launchers);
  if (action === 'arborescence') return classificationTree(project, body);
  if (action === 'relancer') return relaunch(project, body, launchers);
  throw new UserError(`Action inconnue : ${action}`);
}
