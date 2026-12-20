import path from 'path';

import express, { type Request, type Response } from 'express';
import multer from 'multer';

import { DocxDocumentLocationError, locateDocxDocument, isDocxOriginal } from './docx-document-location.service.js';
import { commitDocxState, DocxDocumentConflictError, readDocxDocumentVersion, saveDocxDocument } from './docx-document.service.js';
import { sourcesVersionAt } from './docx-note-citations.service.js';
import { DocxReviewError, readDocxViewerChoices, saveDocxViewerDocument } from './docx-review.service.js';

type DocumentHost = {
  getProjectPathById(id: string): string | null;
  externalRegularFile(projectRoot: string, candidate: string): Promise<string | null>;
  hasDocument(projectRoot: string, relativeFile: string): boolean;
};

const MAX_DOCX_BYTES = '100mb';

async function resolveDocxPath(request: Request, host: DocumentHost): Promise<{ filePath: string; projectRoot: string; external: boolean } | null> {
  const projectId = typeof request.query.projectId === 'string' ? request.query.projectId : '';
  const filePath = typeof request.query.path === 'string' ? request.query.path : '';
  const projectRoot = projectId ? host.getProjectPathById(projectId) : null;
  if (!projectRoot || !filePath.toLowerCase().endsWith('.docx')) return null;
  const resolved = path.resolve(projectRoot, filePath);
  const external = !resolved.startsWith(path.resolve(projectRoot) + path.sep);
  const allowedPath = !external ? resolved : await host.externalRegularFile(projectRoot, filePath);
  return allowedPath ? { filePath: allowedPath, projectRoot, external } : null;
}

export function createDocxDocumentRouter(host: DocumentHost) {
  const router = express.Router();
  const upload = multer({ limits: { fileSize: 100 * 1024 * 1024, files: 1, fields: 1 } }).single('document');
  const raw = express.raw({ type: () => true, limit: MAX_DOCX_BYTES });
  router.get('/docx-document/version', async (request: Request, response: Response) => {
    const document = await resolveDocxPath(request, host);
    if (!document) return response.status(400).json({ error: 'Invalid docx path' });
    const { projectRoot } = document;
    try {
      const target = document.external ? null : await locateDocxDocument(projectRoot, document.filePath);
      const filePath = target?.file ?? document.filePath;
      const original = target && isDocxOriginal(target);
      const version = await readDocxDocumentVersion(filePath);
      const artifact = request.query.includeArtifact === 'true' && host.hasDocument(projectRoot, path.relative(projectRoot, document.filePath));
      const sourcesVersion = target && request.query.includeSources === 'true' ? await sourcesVersionAt(target) : 0;
      const choices = target && request.query.includeChoices === 'true' ? await readDocxViewerChoices(target) : undefined;
      response.json({ version, ...(document.external && { external: true }), ...(original && { original }), ...(artifact && { artifact: true }), ...(sourcesVersion && { sourcesVersion }), choices });
    } catch (error) {
      if (error instanceof DocxDocumentLocationError) return response.status(error.status).json({ error: error.message });
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return response.status(404).json({ error: 'File not found' });
      response.status(500).json({ error: 'Lecture du document ou de son historique impossible.' });
    }
  });

  router.put('/docx-document', (request, response, next) => {
    if (request.is('multipart/form-data')) upload(request, response, (error) => error ? response.status(400).json({ error: 'Invalid Word upload' }) : next());
    else raw(request, response, next);
  }, async (request: Request, response: Response) => {
    const document = await resolveDocxPath(request, host);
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
      if (expectedVersion === undefined) {
        if (document.external) throw new DocxReviewError('Version du document requise.', 428);
        const target = await locateDocxDocument(document.projectRoot, document.filePath, { allowMissing: true });
        if (target.fileIdentity) throw new DocxReviewError('Version du document requise.', 428);
        return response.json({ version: await commitDocxState(target, { buffer: bytes }) });
      }
      if (document.external) {
        const version = await saveDocxDocument(document.filePath, bytes, Number(expectedVersion));
        return response.json({ version });
      }
      const commands = request.file ? JSON.parse(request.body.commands) : [];
      const { version, choices } = await saveDocxViewerDocument(document.projectRoot, document.filePath, bytes, Number(expectedVersion), commands, request.get('X-PieceMaker-Edit-Original') === 'true');
      response.json({ version, ...(request.file && { choices }) });
    } catch (error) {
      response.status(error instanceof DocxDocumentConflictError ? 409 : error instanceof DocxReviewError || error instanceof DocxDocumentLocationError ? error.status : error instanceof SyntaxError ? 400 : 500).json({ error: error instanceof Error ? error.message : String(error) });
    }
  });

  return router;
}
