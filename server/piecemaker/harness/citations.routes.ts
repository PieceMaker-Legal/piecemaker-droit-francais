import { Router, type Response } from 'express';

import type { createCitationStore } from './citation-store.js';
import { loadLegifranceBlocks } from './legifrance-html.js';

const TEXT_ID = /^(JURITEXT|CETATEXT|LEGIARTI)\d{12}$/;

export function createCitationsRouter(
  store: ReturnType<typeof createCitationStore>,
  sessionExists: (id: string) => boolean,
  loadBlocks: (id: string) => Promise<string[] | null> = loadLegifranceBlocks,
) {
  const router = Router();
  const sendBlocks = async (id: string, response: Response) => {
    response.setHeader('Cache-Control', 'no-store');
    const blocks = TEXT_ID.test(id) ? await loadBlocks(id) : null;
    if (!blocks?.length) {
      response.status(404).json({ error: 'Page indisponible.' });
      return;
    }
    response.json({ blocks });
  };
  router.get('/legifrance/:id', (request, response) => sendBlocks(request.params.id, response));
  router.get('/citations/:token/legifrance', async (request, response) => {
    const snapshot = await store.read(String(request.params.token), { forViewing: true });
    const id = snapshot && sessionExists(snapshot.sessionId) ? snapshot.citation.decision_id ?? snapshot.citation.article_id : null;
    await sendBlocks(id ?? '', response);
  });
  router.get('/citations/:token', async (request, response) => {
    const snapshot = await store.read(String(request.params.token), { forViewing: true });
    response.setHeader('Cache-Control', 'no-store');
    if (!snapshot || !sessionExists(snapshot.sessionId)) {
      response.status(404).json({ error: 'Source indisponible.' });
      return;
    }
    const { sessionId: _sessionId, ...source } = snapshot;
    response.json(source);
  });
  return router;
}
