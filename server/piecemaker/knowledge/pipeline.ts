import { createRequire } from 'node:module';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { findApplicationRoot, getModuleDirectory } from '../../shared/utils.js';
import { resolveKnowledgeDatabasePath } from '../../../plugins/piecemaker-dossier/src/knowledge.js';
import type { KnowledgeStore } from '../../../plugins/piecemaker-dossier/src/knowledge.js';
import { persistScanResult } from '../../../plugins/piecemaker-dossier/src/scan-result.js';
import type { GlinerDocument, GlinerMappingDocument, JsonData } from '../../../plugins/piecemaker-dossier/src/types.js';

import { OcrRequiredError } from './scan-jobs.js';
import type { KnowledgeScanProgress, OcrMissingChoice } from './scan-jobs.js';

type ProjectLookup = {
  getProjectById(projectId: string): { project_id: string; project_path: string } | null;
};

type PipelineOptions = {
  applicationRoot: string;
  projects: ProjectLookup;
  store: KnowledgeStore;
  pythonPath?: string;
};

type OriginalFile = { path: string; resource?: boolean; protected?: boolean };

type RenamedPiece = { previous: string; current: string; markdown: string | null };

type ConversionFailure = { reason: string; failedAt: string };

type CasePiece = { path: string; status: string; protected: boolean; markdown: string | null; conversionFailure: ConversionFailure | null };

type OriginalsPipeline = {
  listOriginals(caseRoot: string): Promise<Array<OriginalFile & { status: string; conversionFailure: ConversionFailure | null }>>;
  runManagedPythonJob(options: {
    action: 'convert' | 'anonymize';
    script: string;
    args: string[];
    onProgress?: (progress: KnowledgeScanProgress) => void;
    signal?: AbortSignal;
    input?: string;
    onMapping?: (mapping: unknown) => void;
    onOcrRequired?: (payload: unknown) => void;
    onConversionReady?: (payload: { file: string; markdown: string; reused: boolean }) => void;
    onConversionFailed?: (payload: unknown) => void;
  }): Promise<unknown>;
};

type FailedDocument = { file: string; reason: string };

const require = createRequire(import.meta.url);
const {
  listOriginals,
  runManagedPythonJob,
} = require(path.join(
  findApplicationRoot(getModuleDirectory(import.meta.url)),
  'server',
  'piecemaker',
  'vendor',
  'websocket-server',
  'originals-pipeline.cjs',
)) as OriginalsPipeline;
const { renamePiece } = require(path.join(
  findApplicationRoot(getModuleDirectory(import.meta.url)),
  'server',
  'piecemaker',
  'vendor',
  'websocket-server',
  'renamed-originals.cjs',
)) as { renamePiece(caseRoot: string, piecePath: string, name: unknown, directory?: unknown): Promise<RenamedPiece> };
const { invalidateOriginals, listOriginalsCached } = require(path.join(
  findApplicationRoot(getModuleDirectory(import.meta.url)),
  'server',
  'piecemaker',
  'originals-cache.cjs',
)) as { invalidateOriginals(caseRoot: string): void; listOriginalsCached: OriginalsPipeline['listOriginals'] };
const { markdownCounterpart } = require(path.join(
  findApplicationRoot(getModuleDirectory(import.meta.url)),
  'server',
  'piecemaker',
  'vendor',
  'piecemaker-plugin',
  'scripts',
  'lib',
  'protection.cjs',
)) as { markdownCounterpart(filePath: string, caseRoot: string): { path: string; exists: boolean } };
const { moveConversionFailure, recordConversionOutcome } = require(path.join(
  findApplicationRoot(getModuleDirectory(import.meta.url)),
  'server',
  'piecemaker',
  'vendor',
  'piecemaker-plugin',
  'scripts',
  'lib',
  'conversion-failures.cjs',
)) as {
  moveConversionFailure(caseRoot: string, previous: string, current: string): void;
  recordConversionOutcome(caseRoot: string, outcome: { attempted: string[]; failed: FailedDocument[] }): unknown;
};

function relativeKey(projectPath: string, filePath: string): string {
  const relative = path.relative(projectPath, filePath).split(path.sep).join('/').normalize('NFC');
  return crypto.createHash('sha256').update(relative).digest('hex');
}

/** Pièces scannées par défaut : même liste que l'administration, récursive, hors Markdown généré. */
export async function defaultScanFiles(projectPath: string): Promise<string[]> {
  const root = fs.realpathSync(projectPath);
  const originals = await listOriginals(root);
  return originals
    .filter((file) => !file.resource)
    .map((file) => path.resolve(root, file.path));
}

async function safeFiles(projectPath: string, requested: unknown): Promise<string[]> {
  const root = fs.realpathSync(projectPath);
  const candidates = Array.isArray(requested) && requested.length ? requested : await defaultScanFiles(root);
  return [...new Set(candidates.map((candidate) => {
    const raw = String(candidate || '');
    const resolved = path.resolve(root, raw);
    const real = fs.realpathSync(resolved);
    if (real !== root && !real.startsWith(`${root}${path.sep}`)) throw new Error('File outside project.');
    if (!fs.statSync(real).isFile()) throw new Error('Not a file.');
    return real;
  }))];
}

function parseObject(filePath: string): JsonData {
  const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '')) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new Error('Invalid pipeline output.');
  return parsed as JsonData;
}

function readDocumentIndex(projectPath: string): JsonData {
  const indexPath = path.join(projectPath, '.piecemaker', 'document-index.json');
  if (!fs.existsSync(indexPath)) return { documents: {} };
  return parseObject(indexPath);
}

function documentsFromIndex(projectPath: string, files: string[], documentIndex: JsonData): GlinerDocument[] {
  const entries = documentIndex.documents && typeof documentIndex.documents === 'object' && !Array.isArray(documentIndex.documents)
    ? documentIndex.documents as Record<string, JsonData>
    : {};
  return files.map((filePath) => {
    const id = relativeKey(projectPath, filePath);
    const metadata = entries[id] && typeof entries[id] === 'object' ? entries[id] : {};
    const entityCodes = Array.isArray(metadata.personnes_visees)
      ? metadata.personnes_visees.filter((value): value is string => typeof value === 'string')
      : [];
    return { id, name: path.basename(filePath), path: filePath, metadata, entityCodes };
  });
}

export function convertedMarkdown(projectPath: string, document: Pick<GlinerDocument, 'path'>): string | null {
  try {
    const markdown = markdownCounterpart(String(document.path || ''), projectPath);
    return markdown.exists ? fs.readFileSync(markdown.path, 'utf8') : null;
  } catch {
    return null;
  }
}

export function pythonExecutable(explicit: string | undefined): string {
  if (explicit) return explicit;
  const home = process.env.PIECEMAKER_HOME || path.join(os.homedir(), '.piecemaker');
  let config: { pythonPath?: unknown; pythonRuntime?: { kind?: unknown } } | null = null;
  try {
    config = JSON.parse(fs.readFileSync(path.join(home, 'config.json'), 'utf8'));
  } catch {}
  const configured = typeof config?.pythonPath === 'string' && fs.existsSync(config.pythonPath) ? config.pythonPath : null;
  if (config?.pythonRuntime?.kind === 'shared') {
    if (!configured) throw new Error('Environnement Python commun introuvable : réinstallez les composants de cette version.');
    return configured;
  }
  if (process.env.PYTHON_PATH) return process.env.PYTHON_PATH;
  if (configured) return configured;
  const candidate = process.platform === 'win32'
    ? path.join(home, 'venv', 'Scripts', 'python.exe')
    : path.join(home, 'venv', 'bin', 'python');
  if (fs.existsSync(candidate)) return candidate;
  try {
    const { pythonPath } = JSON.parse(fs.readFileSync(path.join(home, 'config.json'), 'utf8'));
    if (typeof pythonPath === 'string' && fs.existsSync(pythonPath)) return pythonPath;
  } catch {}
  return process.platform === 'win32' ? 'python' : 'python3';
}

function mappingSeed(projectId: string, store: KnowledgeStore) {
  const snapshot = store.snapshot(projectId);
  const mapping: Record<string, string> = {};
  const reverseMapping: Record<string, string[]> = {};
  const extractedData: Record<string, Record<string, JsonData>> = {};
  for (const entry of snapshot.mappings) {
    mapping[entry.real] = entry.masked;
    reverseMapping[entry.masked] = [...new Set([...(reverseMapping[entry.masked] || []), entry.real])];
  }
  for (const node of snapshot.nodes) {
    if (node.kind === 'document') continue;
    const code = textValue(node.data.code);
    const category = textValue(node.data.category) || 'autres';
    if (!code) continue;
    extractedData[category] ||= {};
    extractedData[category][code] = node.data;
  }
  const ignored = snapshot.exclusions || [];
  return { mapping, reverse_mapping: reverseMapping, extracted_data: extractedData, ignored };
}

function textValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function ocrRequiredFiles(payload: unknown): string[] {
  const files = payload && typeof payload === 'object' ? (payload as { files?: unknown }).files : null;
  return Array.isArray(files) ? files.filter((file): file is string => typeof file === 'string') : [];
}

function conversionFailure(payload: unknown): FailedDocument | null {
  const record = payload && typeof payload === 'object' ? payload as { file?: unknown; reason?: unknown } : {};
  if (typeof record.file !== 'string') return null;
  return { file: record.file, reason: typeof record.reason === 'string' ? record.reason : '' };
}

async function withPythonPath<T>(pythonPath: string, run: () => Promise<T>): Promise<T> {
  const previous = process.env.PYTHON_PATH;
  process.env.PYTHON_PATH = pythonPath;
  try {
    return await run();
  } finally {
    if (previous === undefined) delete process.env.PYTHON_PATH;
    else process.env.PYTHON_PATH = previous;
  }
}

export function createKnowledgePipeline(options: PipelineOptions) {
  const script = path.join(options.applicationRoot, 'server', 'piecemaker', 'vendor', 'websocket-server', 'scripts', 'convert_and_scan_pipeline.py');
  return {
    async scan(
      projectId: string,
      requestedFiles?: unknown,
      onProgress?: (progress: KnowledgeScanProgress) => void,
      signal?: AbortSignal,
      ocrMissing: OcrMissingChoice = 'continue',
    ) {
      const project = options.projects.getProjectById(projectId);
      if (!project) throw new Error('Project not found.');
      const projectPath = fs.realpathSync(project.project_path);
      const explicitFiles = Array.isArray(requestedFiles) && requestedFiles.length > 0;
      const files = await safeFiles(projectPath, requestedFiles);
      if (!files.length) throw new Error('No file to scan.');
      const stateFile = path.join(projectPath, '.piecemaker', 'anonymization-state.json');
      const markdownFolder = 'Fichiers convertis PieceMaker';
      const outputDirectory = path.join(projectPath, markdownFolder);
      fs.mkdirSync(path.dirname(stateFile), { recursive: true });
      fs.mkdirSync(outputDirectory, { recursive: true });
      const seed = mappingSeed(projectId, options.store);
      const args = [
        ...files,
        '-o',
        outputDirectory,
        '--database',
        resolveKnowledgeDatabasePath(),
        '--case-root',
        projectPath,
        '--state-file',
        stateFile,
        '--ocr-missing',
        ocrMissing,
      ];
      if (!explicitFiles) args.push('--skip-existing');
      if (!explicitFiles && !Object.keys(seed.mapping ?? {}).length && !Object.keys(seed.extracted_data ?? {}).length) args.push('--rescan');
      let received: GlinerMappingDocument | null = null;
      let ocrRequired: string[] | null = null;
      const failedDocuments: FailedDocument[] = [];
      const markdownFiles: { file: string; markdown: string }[] = [];
      let converted = 0;
      let alreadyReady = 0;
      try {
        await withPythonPath(pythonExecutable(options.pythonPath), () => runManagedPythonJob({
          action: 'anonymize',
          script,
          args,
          onProgress,
          signal,
          input: JSON.stringify(seed),
          onMapping: (value) => { received = value as GlinerMappingDocument; },
          onOcrRequired: (value) => { ocrRequired = ocrRequiredFiles(value); },
          onConversionReady: ({ file, markdown, reused }) => {
            if (reused) alreadyReady++;
            else converted++;
            if (explicitFiles && markdownFiles.length < 20) {
              markdownFiles.push({ file, markdown: `${markdownFolder}/${markdown}` });
            }
          },
          onConversionFailed: (value) => {
            const failure = conversionFailure(value);
            if (failure) failedDocuments.push(failure);
          },
        }));
      } catch (error) {
        invalidateOriginals(projectPath);
        if (ocrRequired) throw new OcrRequiredError(ocrRequired);
        if (received) persistScanResult({ projectId, mapping: received, documents: [] }, options.store);
        throw error;
      }
      recordConversionOutcome(projectPath, {
        attempted: files.map((file) => path.relative(projectPath, file)),
        failed: failedDocuments,
      });
      invalidateOriginals(projectPath);
      const mapping: GlinerMappingDocument = received || seed;
      const documents = documentsFromIndex(projectPath, files, readDocumentIndex(projectPath));
      const scanResult = { projectId, mapping, documents };
      const result = persistScanResult(scanResult, options.store, (document) => convertedMarkdown(projectPath, document));
      return {
        ...result, documents: documents.length, converted, alreadyReady, markdownFolder, failedDocuments,
        ...(explicitFiles ? { markdownFiles } : {}),
      };
    },

    /** Pièces originales du dossier, avec leur statut et leur Markdown converti. */
    async pieces(projectId: string): Promise<CasePiece[]> {
      const project = options.projects.getProjectById(projectId);
      if (!project) throw new Error('Project not found.');
      const projectPath = fs.realpathSync(project.project_path);
      return (await listOriginalsCached(projectPath)).map((file) => {
        const markdown = markdownCounterpart(path.join(projectPath, file.path), projectPath);
        return {
          path: file.path,
          status: file.status,
          protected: Boolean(file.protected),
          markdown: markdown.exists ? path.relative(projectPath, markdown.path).split(path.sep).join('/') : null,
          conversionFailure: file.conversionFailure,
        };
      });
    },

    /** Renomme et/ou range une pièce avec son Markdown, puis reporte le nouveau chemin sur son nœud document. */
    async rename(projectId: string, piecePath: unknown, name: unknown, directory?: unknown): Promise<RenamedPiece> {
      const project = options.projects.getProjectById(projectId);
      if (!project) throw new Error('Project not found.');
      const projectPath = fs.realpathSync(project.project_path);
      const previous = String(piecePath ?? '');
      const previousPath = path.resolve(projectPath, previous);
      const expectedId = `document:${relativeKey(projectPath, previousPath)}`;
      const normalizedPath = previousPath.normalize('NFC');
      const documents = options.store.snapshot(projectId).nodes.filter(node => node.kind === 'document');
      const matches = documents.filter(node => typeof node.data.path === 'string'
        && path.resolve(projectPath, node.data.path).normalize('NFC') === normalizedPath);
      if (matches.length > 1) throw new TypeError('Plusieurs pièces correspondent à ce chemin.');
      const node = documents.find(candidate => candidate.id === expectedId) ?? matches[0];
      const renamed = await renamePiece(projectPath, previous, name, directory);
      if (renamed.current === renamed.previous) return renamed;
      moveConversionFailure(projectPath, renamed.previous, renamed.current);
      invalidateOriginals(projectPath);
      if (!node) return renamed;
      const currentPath = path.join(projectPath, renamed.current);
      const toNodeId = `document:${relativeKey(projectPath, currentPath)}`;
      options.store.update({
        projectId,
        operations: [
          { op: 'renameNode', rename: { fromNodeId: node.id, toNodeId } },
          { op: 'upsertNode', node: { id: toNodeId, kind: 'document', label: path.basename(currentPath), aliases: node.aliases, data: { ...node.data, path: currentPath } } },
        ],
      });
      return renamed;
    },
  };
}
