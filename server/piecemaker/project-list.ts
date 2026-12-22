import express from 'express';

import { scanStateDb } from '@/modules/database/index.js';
import { getArchivedProjectsWithSessions } from '@/modules/projects/services/projects-with-sessions-fetch.service.js';
import { asyncHandler, createApiSuccessResponse } from '@/shared/utils.js';

export function createIndexedProjectListRouter() {
  const router = express.Router();
  router.use((_req, _res, next) => next(scanStateDb.getLastScannedAt() ? undefined : 'router'));
  router.get('/', (req, _res, next) => {
    req.query.skipSynchronization = '1';
    next();
  });
  router.get('/archived', asyncHandler(async (_req, res) => {
    res.json(createApiSuccessResponse({ projects: await getArchivedProjectsWithSessions({ skipSynchronization: true }) }));
  }));
  return router;
}
