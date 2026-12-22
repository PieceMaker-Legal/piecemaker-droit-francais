import { JSDOM } from 'jsdom';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import type { ReviewPlan, ReviewReport } from '../../../../shared/piecemaker/mapping-review.js';
import { reviewApi } from '../api.js';
import { modal } from '../editors.js';
import { bindMappingReview } from '../mapping-review.js';
import { mappingView } from '../views.js';

const report: ReviewReport = {
  revision: 'r', provider: 'codex', model: 'choisi', documents: 2, skipped: 0, calls: 1, cached: 0,
  items: [
    { id: 1, label: 'Jean Dupont', kind: 'person', nodeId: 'n1', verdict: 'ok' },
    { id: 2, label: 'contact@example.invalid', kind: 'email', verdict: 'ajout', piece: 'piece.md', passage: 'T1 écrit à T2 <img src=x>' },
    { id: 3, label: 'Société Exemple', kind: 'company', nodeId: 'n2', verdict: 'incertain' },
  ],
};
const plan: ReviewPlan = { revision: 'r', tokens: 234, documents: 2, skipped: 0, calls: 1, terms: 3, providers: [{ provider: 'codex', model: 'choisi' }] };
let dom: JSDOM;
const click = (selector: string) => document.querySelector<HTMLButtonElement>(selector)!.click();
const done = vi.fn();

beforeEach(() => {
  dom = new JSDOM('<div id="root"></div>', { url: 'http://localhost:5173' });
  vi.stubGlobal('window', dom.window);
  vi.stubGlobal('document', dom.window.document);
  const root = document.querySelector<HTMLElement>('#root')!;
  const layer = modal(root, mappingView({ graph: {
    projectId: 'test', mappings: [], nodes: [], links: [], citations: [],
  } }));
  vi.spyOn(reviewApi, 'status').mockResolvedValue({ status: 'idle', message: '' });
  bindMappingReview(root, layer, 'test', done);
  vi.spyOn(reviewApi, 'plan').mockResolvedValue(plan);
  vi.spyOn(reviewApi, 'run').mockResolvedValue(report);
  vi.spyOn(reviewApi, 'validate').mockResolvedValue({ mappingValide: '2026-01-01' });
});
afterEach(() => { dom.window.close(); vi.restoreAllMocks(); vi.unstubAllGlobals(); done.mockReset(); });

it('présélectionne le modèle unique, classe les incertitudes et attend la décision finale', async () => {
  click('[data-review-plan]');
  await vi.waitFor(() => expect(document.querySelector('[data-review-run]')).not.toBeNull());
  expect(document.querySelector('[data-entity-choice]')).toBeNull();
  expect(document.querySelector('[data-review-status]')!.textContent).toContain('choisi');
  expect(reviewApi.run).not.toHaveBeenCalled();
  click('[data-review-run]');
  await vi.waitFor(() => expect(document.querySelector('.pmd-review-item')?.textContent).toContain('Société Exemple'));
  expect(document.querySelector('.pmd-review-item img')).toBeNull();
  expect(document.querySelector('[data-review-report]')!.textContent).toContain('Jean Dupont écrit à contact@example.invalid');
  expect(document.querySelector('[data-review-report]')!.textContent).not.toMatch(/T[12]/);
  expect(document.querySelector<HTMLButtonElement>('[data-validate-mapping]')!.hidden).toBe(true);
  click('[data-filter="2"]');
  expect(document.querySelector<HTMLElement>('.pmd-review-item')!.hidden).toBe(true);
  click('[data-review-validate]');
  expect(document.querySelector('[data-confirm]')).toBeNull();
  expect(document.activeElement).toBe(document.querySelector('[data-choice="3"]'));
  document.querySelector<HTMLSelectElement>('[data-choice="3"]')!.value = 'keep';
  click('[data-review-validate]');
  expect(reviewApi.validate).not.toHaveBeenCalled();
  click('[data-confirm]');
  await vi.waitFor(() => expect(reviewApi.validate).toHaveBeenCalledWith('test', report, [2], {}));
  expect(done).toHaveBeenCalledWith('2026-01-01');
});

it('demande le fournisseur lorsqu’il y a deux comptes et exclut une proposition refusée', async () => {
  vi.mocked(reviewApi.plan).mockResolvedValue({ ...plan, providers: [...plan.providers, { provider: 'claude', model: 'sonnet' }] });
  vi.mocked(reviewApi.run).mockResolvedValue({ ...report, provider: 'claude', model: 'sonnet' });
  click('[data-review-plan]');
  await vi.waitFor(() => expect(document.querySelectorAll('[data-entity-choice]')).toHaveLength(2));
  click('[data-entity-choice="claude"]');
  await vi.waitFor(() => expect(document.querySelector('[data-review-run]')).not.toBeNull());
  click('[data-review-run]');
  await vi.waitFor(() => expect(document.querySelector('[data-choice="2"]')).not.toBeNull());
  expect(reviewApi.run).toHaveBeenCalledWith('test', 'r', { provider: 'claude', model: 'sonnet' }, expect.any(AbortSignal));
  document.querySelector<HTMLSelectElement>('[data-choice="2"]')!.value = 'skip';
  document.querySelector<HTMLSelectElement>('[data-choice="3"]')!.value = 'keep';
  click('[data-review-validate]');
  click('[data-confirm]');
  await vi.waitFor(() => expect(reviewApi.validate).toHaveBeenCalledWith('test', expect.objectContaining({ provider: 'claude' }), [], {}));
});

it('ne lance rien si aucun compte n’est connecté', async () => {
  vi.mocked(reviewApi.plan).mockResolvedValue({ ...plan, providers: [] });
  click('[data-review-plan]');
  await vi.waitFor(() => expect(document.querySelector('[data-review-status]')!.textContent).toContain('Connectez'));
  expect(reviewApi.run).not.toHaveBeenCalled();
});

it('lance la revue automatique dès le choix du fournisseur, sans valider le mapping', async () => {
  vi.mocked(reviewApi.status).mockResolvedValue({ status: 'choice', message: '', requestId: 'r1' });
  vi.mocked(reviewApi.plan).mockResolvedValue({ ...plan, providers: [...plan.providers, { provider: 'claude', model: 'sonnet' }] });
  document.querySelector('.pmd-modal')!.dispatchEvent(new window.Event('pmd-review-request'));
  await vi.waitFor(() => expect(document.querySelectorAll('[data-entity-choice]')).toHaveLength(2));
  expect(reviewApi.run).not.toHaveBeenCalled();
  click('[data-entity-choice="codex"]');
  await vi.waitFor(() => expect(document.querySelector('[data-choice="2"]')).not.toBeNull());
  expect(reviewApi.run).toHaveBeenCalledTimes(1);
  expect(reviewApi.validate).not.toHaveBeenCalled();
});

it('permet de corriger la forme d’une société étrangère avant de valider son ajout', async () => {
  const company: ReviewReport = { ...report, items: [{ id: 8, label: 'Exemple GmbH', kind: 'company', verdict: 'ajout' }] };
  vi.mocked(reviewApi.plan).mockResolvedValue({ ...plan, report: company });
  click('[data-review-plan]');
  await vi.waitFor(() => expect(document.querySelector('[data-new-form]')).not.toBeNull());
  const field = document.querySelector<HTMLInputElement>('[data-new-form]')!;
  expect(field.value).toBe('GMBH');
  field.value = 'GmbH & Co. KG';
  click('[data-review-validate]');
  click('[data-confirm]');
  await vi.waitFor(() => expect(reviewApi.validate).toHaveBeenCalledWith('test', company, [8], { 'new:8': 'GmbH & Co. KG' }));
});
