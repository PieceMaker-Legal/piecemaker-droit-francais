import path from 'path';

import express, { type Request, type Response } from 'express';
import multer from 'multer';

import { projectsDb } from '@/modules/database/index.js';
import { DocxDocumentConflictError, DocxReviewError, readDocxDocumentVersion, readDocxSourcesVersion, readDocxViewerChoices, saveDocxDocument, saveDocxViewerDocument } from '@/modules/piecemaker-docx/index.js';

import { externalRegularFile } from './file-links.js';
import { openArtifacts } from './vendor/mcp/artifacts/artifacts.mjs';

const MAX_DOCX_BYTES = '100mb';

async function resolveDocxPath(request: Request): Promise<{ filePath: string; projectRoot: string; external: boolean } | null> {
  const projectId = typeof request.query.projectId === 'string' ? request.query.projectId : '';
  const filePath = typeof request.query.path === 'string' ? request.query.path : '';
  const projectRoot = projectId ? projectsDb.getProjectPathById(projectId) : null;
  if (!projectRoot || !filePath.toLowerCase().endsWith('.docx')) return null;
  const resolved = path.resolve(projectRoot, filePath);
  const external = !resolved.startsWith(path.resolve(projectRoot) + path.sep);
  const allowedPath = !external ? resolved : await externalRegularFile(projectRoot, filePath);
  return allowedPath ? { filePath: allowedPath, projectRoot, external } : null;
}

export function createDocxDocumentRouter() {
  const router = express.Router();
  const upload = multer({ limits: { fileSize: 100 * 1024 * 1024, files: 1, fields: 1 } }).single('document');
  const raw = express.raw({ type: () => true, limit: MAX_DOCX_BYTES });
  router.get('/docx-document/version', async (request: Request, response: Response) => {
    const document = await resolveDocxPath(request);
    if (!document) return response.status(400).json({ error: 'Invalid docx path' });
    const { filePath, projectRoot } = document;
    try {
      const version = await readDocxDocumentVersion(filePath);
      const artifact = request.query.includeArtifact === 'true' && openArtifacts(projectRoot).hasDocument(path.relative(projectRoot, filePath));
      const sourcesVersion = !document.external && request.query.includeSources === 'true' ? await readDocxSourcesVersion(projectRoot, filePath) : 0;
      const choices = !document.external && request.query.includeChoices === 'true' ? await readDocxViewerChoices(projectRoot, filePath) : undefined;
      response.json({ version, ...(artifact && { artifact: true }), ...(sourcesVersion && { sourcesVersion }), choices });
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return response.status(404).json({ error: 'File not found' });
      response.status(500).json({ error: 'Lecture du document ou de son historique impossible.' });
    }
  });

  router.put('/docx-document', (request, response, next) => {
    if (request.is('multipart/form-data')) upload(request, response, (error) => error ? response.status(400).json({ error: 'Invalid Word upload' }) : next());
    else raw(request, response, next);
  }, async (request: Request, response: Response) => {
    const document = await resolveDocxPath(request);
    const bytes = request.file?.buffer ?? request.body;
    if (!document || !Buffer.isBuffer(bytes) || bytes.length === 0) {
      return response.status(400).json({ error: 'Invalid docx payload' });
    }
    const expectedVersion = request.get('If-Match');
    if (expectedVersion !== undefined && (!expectedVersion.trim() || !Number.isFinite(Number(expectedVersion)))) {
      return response.status(400).json({ error: 'Invalid document version' });
    }
    try {
      if (request.file && (expectedVersion === undefined || document.external)) throw new DocxReviewError('Les choix exigent un document versionné du dossier.');
      if (expectedVersion === undefined || document.external) {
        const version = await saveDocxDocument(document.filePath, bytes, expectedVersion === undefined ? undefined : Number(expectedVersion));
        return response.json({ version });
      }
      const commands = request.file ? JSON.parse(request.body.commands) : [];
      const { version, choices } = await saveDocxViewerDocument(document.projectRoot, document.filePath, bytes, Number(expectedVersion), commands);
      response.json({ version, ...(request.file && { choices }) });
    } catch (error) {
      response.status(error instanceof DocxDocumentConflictError ? 409 : error instanceof DocxReviewError ? error.status : error instanceof SyntaxError ? 400 : 500).json({ error: error instanceof Error ? error.message : String(error) });
    }
  });

  return router;
}
