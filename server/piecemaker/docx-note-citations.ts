import express from 'express';

import type { SourceConnectors } from '@/modules/piecemaker-suivi/index.js';
import { checkDocxSources, linkDocxNoteLegal, DocxNoteCitationError, linkDocxNotePiece, readDocxNoteCitationOverview, readDocxNoteCitations, resolveDocxNoteSource } from '@/modules/piecemaker-docx/index.js';

type Projects = { getProjectPathById(id: string): string | null };
type LocalProjects = { getProjectPath(projectPath: string): { project_path: string } | null };

export function createDocxNoteCitationsRouter(projects: Projects) {
  const router = express.Router();
  router.get('/docx-note-citations', (request, response) => {
    void Promise.resolve().then(async () => {
      const projectId = typeof request.query.projectId === 'string' ? request.query.projectId : '';
      const project = projects.getProjectPathById(projectId);
      if (!project) throw new DocxNoteCitationError('Dossier introuvable.', 404);
      const filename = typeof request.query.path === 'string' ? request.query.path : '';
      const overview = request.query.overview === '1';
      const type = request.query.type;
      const id = typeof request.query.id === 'string' ? Number(request.query.id) : NaN;
      const sourceId = typeof request.query.sourceId === 'string' ? request.query.sourceId : undefined;
      if (!filename) throw new DocxNoteCitationError('Référence de note invalide.');
      if (overview) return readDocxNoteCitationOverview(project, filename);
      if (request.query.overview !== undefined || !['footnote', 'endnote'].includes(String(type)) || !Number.isSafeInteger(id) || id < 0
        || (request.query.sourceId !== undefined && (!sourceId || sourceId.length > 200))) {
        throw new DocxNoteCitationError('Référence de note invalide.');
      }
      return sourceId
        ? resolveDocxNoteSource(project, filename, type as 'footnote' | 'endnote', id, sourceId)
        : readDocxNoteCitations(project, filename, type as 'footnote' | 'endnote', id);
    }).then((result) => response.json(result)).catch((error: unknown) => {
      response.status(error instanceof DocxNoteCitationError ? error.status : 500)
        .json({ error: error instanceof DocxNoteCitationError ? error.message : 'Lecture des sources Word impossible.' });
    });
  });
  return router;
}

export function createDocxNoteCitationsLocalRouter(projects: LocalProjects, isLoopback: (request: express.Request) => boolean, readSource?: SourceConnectors['source']) {
  const router = express.Router();
  router.post('/docx-note-citations', express.json({ limit: '1mb' }), (request, response) => {
    if (!isLoopback(request)) {
      response.status(403).json({ error: 'Sources Word réservées aux appels locaux.' });
      return;
    }
    void Promise.resolve().then(async () => {
      const body = request.body ?? {};
      const project = projects.getProjectPath(String(body.folder ?? '').trim());
      if (!project) throw new DocxNoteCitationError('Dossier introuvable.', 404);
      const type = body.type ?? 'footnote';
      if (typeof body.document !== 'string' || !body.document || !['footnote', 'endnote'].includes(type)
        || (typeof body.piece === 'string') === (typeof body.juridique === 'string') || typeof body.extrait !== 'string' || (body.contexte !== undefined && typeof body.contexte !== 'string')) {
        throw new DocxNoteCitationError('Attendu : document, note, piece ou juridique, extrait, et éventuellement type et contexte.');
      }
      if (typeof body.juridique === 'string') {
        if (!readSource) throw new DocxNoteCitationError('Lecture juridique indisponible.', 503);
        return linkDocxNoteLegal(project.project_path, body.document, type, Number(body.note), body.juridique, body.extrait, readSource);
      }
      return linkDocxNotePiece(project.project_path, body.document, type, Number(body.note), {
        reference: body.piece, quote: body.extrait, ...(body.contexte ? { context: body.contexte } : {}),
      });
    }).then((resultat) => response.json({ resultat })).catch((error: unknown) => {
      response.status(error instanceof DocxNoteCitationError ? error.status : 500)
        .json({ error: error instanceof DocxNoteCitationError ? error.message : 'Enregistrement des sources Word impossible.' });
    });
  });
  router.post('/docx-sources', express.json({ limit: '1mb' }), (request, response) => {
    if (!isLoopback(request)) {
      response.status(403).json({ error: 'Vérification des sources réservée aux appels locaux.' });
      return;
    }
    void Promise.resolve().then(async () => {
      const project = projects.getProjectPath(String(request.body?.folder ?? '').trim());
      if (!project) throw new DocxNoteCitationError('Dossier introuvable.', 404);
      if (typeof request.body.document !== 'string' || !request.body.document) throw new DocxNoteCitationError('Attendu : document.');
      return checkDocxSources(project.project_path, request.body.document);
    }).then((elements) => response.json({ elements })).catch((error: unknown) => {
      response.status(error instanceof DocxNoteCitationError ? error.status : 500)
        .json({ error: error instanceof DocxNoteCitationError ? error.message : 'Vérification des sources impossible.' });
    });
  });
  return router;
}
