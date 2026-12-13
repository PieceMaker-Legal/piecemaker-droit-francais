import { projectsDb } from '@/modules/database/index.js';
import { createDocxDocumentRouter as documentRouter } from '@/modules/piecemaker-docx/index.js';

import { externalRegularFile } from './file-links.js';
import { openArtifacts } from './vendor/mcp/artifacts/artifacts.mjs';

export function createDocxDocumentRouter() {
  return documentRouter({
    getProjectPathById: (id) => projectsDb.getProjectPathById(id),
    externalRegularFile,
    hasDocument: (project, file) => openArtifacts(project).hasDocument(file),
  });
}
