import express from 'express';

import { DocxNoteCitationError, readDocxNoteCitations, resolveDocxNoteSource } from '@/modules/piecemaker-docx/index.js';

type Projects = { getProjectPathById(id: string): string | null };

export function createDocxNoteCitationsRouter(projects: Projects) {
  const router = express.Router();
  router.get('/docx-note-citations', (request, response) => {
    void Promise.resolve().then(async () => {
      const projectId = typeof request.query.projectId === 'string' ? request.query.projectId : '';
      const project = projects.getProjectPathById(projectId);
      if (!project) throw new DocxNoteCitationError('Dossier introuvable.', 404);
      const filename = typeof request.query.path === 'string' ? request.query.path : '';
      const type = request.query.type;
      const id = typeof request.query.id === 'string' ? Number(request.query.id) : NaN;
      const sourceId = typeof request.query.sourceId === 'string' ? request.query.sourceId : undefined;
      if (!filename || !['footnote', 'endnote'].includes(String(type)) || !Number.isSafeInteger(id) || id < 0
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
