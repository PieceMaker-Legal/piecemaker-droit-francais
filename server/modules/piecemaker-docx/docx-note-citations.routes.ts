import express from 'express';

import type { SourceConnectors } from '@/modules/piecemaker-suivi/index.js';

import { linkDocxNoteSources, DocxNoteCitationError, readDocxNoteCitations, resolveDocxNoteSource } from './docx-note-citations.service.js';
import { checkAgentSources, checkDocxSources, summarizeDocxSources, readDocxNoteCitationOverview } from './docx-sources-check.service.js';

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
    const english = request.body?.language === 'en';
    if (!isLoopback(request)) {
      response.status(403).json({ error: english ? 'Only local requests can link sources.' : 'Sources Word réservées aux appels locaux.' });
      return;
    }
    void Promise.resolve().then(async () => {
      const body = request.body ?? {};
      const project = projects.getProjectPath(String(body.folder ?? '').trim());
      if (!project) throw new DocxNoteCitationError('Dossier introuvable.', 404, 'Case folder not found.');
      if (typeof body.document !== 'string' || !body.document) throw new DocxNoteCitationError('Document Word requis.', 400, 'Specify document.');
      const links = body.links === undefined ? [{
        note: Number(body.note), type: body.type, piece: body.piece, legal_id: body.juridique,
        quote: body.extrait, context: body.contexte, sheet: body.feuille, cell: body.cellule, date: body.date,
      }] : body.links;
      const results = await linkDocxNoteSources(project.project_path, body.document, links, readSource, body.links !== undefined, english);
      return body.links === undefined ? results[0] : results;
    }).then((resultat) => response.json({ resultat })).catch((error: unknown) => {
      response.status(error instanceof DocxNoteCitationError ? error.status : 500)
        .json({ error: english
          ? error instanceof DocxNoteCitationError ? error.english : 'Cannot save the link.'
          : error instanceof DocxNoteCitationError ? error.message : 'Enregistrement des sources Word impossible.' });
    });
  });
  router.post('/docx-sources', express.json({ limit: '1mb' }), (request, response) => {
    const english = request.body?.language === 'en';
    if (!isLoopback(request)) {
      response.status(403).json({ error: english ? 'Only local requests can check sources.' : 'Vérification des sources réservée aux appels locaux.' });
      return;
    }
    void Promise.resolve().then(async () => {
      const project = projects.getProjectPath(String(request.body?.folder ?? '').trim());
      if (!project) throw new DocxNoteCitationError('Dossier introuvable.', 404, 'Case folder not found.');
      if (typeof request.body.document !== 'string' || !request.body.document) throw new DocxNoteCitationError('Attendu : document.', 400, 'Specify document.');
      if (english) return checkAgentSources(project.project_path, request.body.document, request.body.compact === true);
      if (request.body.compact === true) return { summary: await summarizeDocxSources(project.project_path, request.body.document) };
      return { elements: await checkDocxSources(project.project_path, request.body.document) };
    }).then((result) => response.json(result)).catch((error: unknown) => {
      response.status(error instanceof DocxNoteCitationError ? error.status : 500)
        .json({ error: english
          ? error instanceof DocxNoteCitationError && error.english !== 'Cannot save the link.' ? error.english : 'Cannot check document sources.'
          : error instanceof DocxNoteCitationError ? error.message : 'Vérification des sources impossible.' });
    });
  });
  return router;
}
