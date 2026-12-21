import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'ptr-assistant-')));
const project = path.join(home, 'Dossier Exemple');
vi.stubEnv('HOME', home);
vi.stubEnv('USERPROFILE', home);

const { assistant } = await import('../server/assistant.js');

const launchers = () => ({
  isRunning: () => false,
  launchAnalysis: vi.fn(async (body: Record<string, unknown>) => ({ project, file: `${String(body.title)}.json`, status: 'running' as const, review: {} as never })),
  launchResearch: vi.fn(async () => ({ project, file: 'r.json', status: 'running' as const, review: {} as never })),
  appendDocuments: vi.fn(async () => ({ project, file: 'r.json', status: 'running' as const, review: {} as never })),
});

beforeAll(() => {
  fs.mkdirSync(path.join(project, 'Pièces', 'Contrats'), { recursive: true });
  fs.writeFileSync(path.join(project, 'Pièces', 'Contrats', 'bail.md'), '# Bail');
  fs.writeFileSync(path.join(project, 'Pièces', 'Contrats', 'avenant.md'), '# Avenant');
  fs.writeFileSync(path.join(project, 'Pièces', 'courrier.md'), '# Courrier');
  fs.mkdirSync(path.join(home, '.piecemaker'), { recursive: true });
  fs.writeFileSync(path.join(home, '.piecemaker', 'projects.json'), JSON.stringify({ sources: { test: [project] } }));
});

afterAll(() => {
  vi.unstubAllEnvs();
  fs.rmSync(home, { recursive: true, force: true });
});

describe('outil tabular_review', () => {
  it('prépare l’index du dossier puis retrouve le même projet', async () => {
    const run = launchers();
    const first = await assistant({ action: 'index', project }, run) as { projet: string };
    const listed = await assistant({ action: 'lister', project }, run) as { projets: { projet: string; nom: string; documents: string[]; questions: string[] }[] };
    const draft = listed.projets.find((entry) => entry.projet === first.projet);
    expect(draft).toMatchObject({ nom: 'Case index', ia: 'mistral', modele_ia: 'mistral-medium-3.5', questions: ['Date', 'Événement', 'Importance', 'Secret professionnel', 'Mentions', 'Classement'] });
    expect(draft?.documents).toContain('Pièces/courrier.md');
    expect(await assistant({ action: 'index', project }, run)).toEqual({ projet: first.projet });
    const { deleteDraft } = await import('../server/drafts.js');
    deleteDraft(first.projet);
  });

  it('prépare une analyse depuis un dossier de documents puis la lance', async () => {
    const run = launchers();
    const prepared = await assistant({ action: 'preparer', project, nom: 'Baux', documents: ['Pièces/Contrats/'], questions: [{ consigne: 'Quelle est la durée du bail ?' }] }, run) as Record<string, unknown>;
    expect(prepared).toMatchObject({ nom: 'Baux', mode: 'analyse', documents: ['Pièces/Contrats/avenant.md', 'Pièces/Contrats/bail.md'], questions: ['Quelle est la durée du bail ?'], ia: 'mistral', modele_ia: 'mistral-small', a_completer: [] });
    const listed = await assistant({ action: 'lister', project }, run) as { projets: { projet: string }[] };
    expect(listed.projets.map((entry) => entry.projet)).toEqual([prepared.projet]);
    const delegation = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({}));
    const launched = await assistant({ action: 'lancer', project, hostOrigin: 'http://127.0.0.1:3003', projet: prepared.projet, proxyOrigin: 'http://127.0.0.1:9' }, run);
    delegation.mockRestore();
    expect(launched).toEqual({ fichier: 'Baux.json', statut: 'running' });
    expect(run.launchAnalysis).toHaveBeenCalledWith(expect.objectContaining({ project, provider: 'mistral', model: 'mistral-small', proxyOrigin: 'http://127.0.0.1:9', rows: [{ label: 'avenant', documents: ['Pièces/Contrats/avenant.md'] }, { label: 'bail', documents: ['Pièces/Contrats/bail.md'] }] }));
    expect((await assistant({ action: 'lister', project }, run) as { projets: unknown[] }).projets).toEqual([]);
  });

  it('prépare une recherche incomplète, la complète et signale ce qui manque', async () => {
    const run = launchers();
    const draft = await assistant({ action: 'preparer', project, mode: 'recherche', nom: 'Faute grave', recherche: { query: '"faute grave"' } }, run) as Record<string, unknown>;
    expect(draft.a_completer).toEqual(['questions', 'recherche : Choisissez au moins une juridiction.']);
    await expect(assistant({ action: 'lancer', project, projet: draft.projet }, run)).rejects.toThrow('À compléter avant de lancer');
    const completed = await assistant({ action: 'preparer', project, projet: draft.projet, recherche: { sources: ['cassation'], matieres: ['SOCIAL'] }, questions: [{ nom: 'Solution', consigne: 'Quelle est la solution ?' }] }, run) as Record<string, unknown>;
    expect(completed).toMatchObject({ mode: 'recherche', recherche: { query: '"faute grave"', sources: ['cassation'], matieres: ['SOCIAL'] }, questions: ['Solution'], a_completer: [] });
  });

  it('crée, lit et modifie un modèle', async () => {
    const run = launchers();
    const created = await assistant({ action: 'create_template', nom: 'Modèle exemple', questions: [{ nom: 'Date', consigne: 'Quelle date ?', format: 'date' }] }, run) as Record<string, unknown>;
    expect(created).toMatchObject({ nom: 'Modèle exemple', questions: [{ nom: 'Date', consigne: 'Quelle date ?', format: 'date' }] });
    await assistant({ action: 'create_template', modele: created.id, description: 'Pour les baux' }, run);
    expect(await assistant({ action: 'modeles', modele: 'modèle exemple' }, run)).toMatchObject({ id: created.id, description: 'Pour les baux', questions: [{ nom: 'Date' }] });
    expect((await assistant({ action: 'modeles' }, run) as { nom: string }[]).some((entry) => entry.nom === 'Modèle exemple')).toBe(true);
  });

  it('garde Claude et les autres fournisseurs tels qu’ils sont choisis', async () => {
    const run = launchers();
    const claude = await assistant({ action: 'preparer', project, nom: 'Claude', ia: 'claude', documents: ['Pièces/courrier.md'], questions: [{ consigne: 'Quel est l’objet ?' }] }, run) as Record<string, unknown>;
    expect(claude).toMatchObject({ ia: 'claude', modele_ia: 'haiku', a_completer: [] });
    const codex = await assistant({ action: 'preparer', project, nom: 'Codex', ia: 'codex', documents: ['Pièces/courrier.md'], questions: [{ consigne: 'Quel est l’objet ?' }] }, run) as Record<string, unknown>;
    expect(codex).toMatchObject({ ia: 'codex', modele_ia: '', a_completer: ['modele_ia'] });
    const mistral = await assistant({ action: 'preparer', project, nom: 'Mistral', ia: 'mistral', modele_ia: 'mistral-medium-3.5', documents: ['Pièces/courrier.md'], questions: [{ consigne: 'Quel est l’objet ?' }] }, run) as Record<string, unknown>;
    expect(mistral).toMatchObject({ ia: 'mistral', modele_ia: 'mistral-medium-3.5', a_completer: [] });
  });

  it('refuse un document inconnu et le tri des pièces', async () => {
    const run = launchers();
    await expect(assistant({ action: 'preparer', project, nom: 'X', documents: ['Absent/'] }, run)).rejects.toThrow('Aucun document Markdown pour « Absent/ »');
  });
});

const { REVIEW_FOLDER } = await import('../shared.js');
const { appendRows, readReview, restoreMissingCopies } = await import('../server/reviews.js');
const { launchEnvironment } = await import('../server/sessions.js');
const relaunch = { action: 'relancer', project, fichier: 'index.json', hostOrigin: 'http://127.0.0.1:3003' };

function storedIndex() {
  const sources = ['Pièces/courrier.md', 'Pièces/Contrats/bail.md', 'absent.md'];
  const review = {
    title: 'Case index', templateName: 'Case index', category: 'documents', provider: 'claude', model: 'haiku',
    columns: [{ index: 0 }],
    rows: sources.map((source) => ({ id: source, documents: [{ source }], status: 'cancelled' })),
    cells: { 'Pièces/Contrats/bail.md': { 0: { summary: 'Bail' } } },
  };
  const save = () => fs.writeFileSync(path.join(project, REVIEW_FOLDER, relaunch.fichier), JSON.stringify(review));
  fs.mkdirSync(path.join(project, REVIEW_FOLDER), { recursive: true });
  save();
  return { review, save };
}

describe('rerun_review', () => {
  const input = { ...relaunch, language: 'en' };
  function documents() {
    const { review, save } = storedIndex();
    Object.assign(review, { title: 'Example', templateName: 'Example', provider: 'mistral', model: 'mistral-small' });
    save();
    return { review, save };
  }

  it('validates the AI and sends the selected model with new and incomplete rows', async () => {
    documents();
    const run = launchers();
    await expect(assistant({ ...input, ia: 'foo' }, run)).rejects.toThrow('Set ai to claude, codex or mistral.');
    expect(run.appendDocuments).not.toHaveBeenCalled();
    expect(await assistant({ ...input, ia: 'claude' }, run)).toMatchObject({ ajoutes: 1, relancees: 1, statut: 'running' });
    expect(run.appendDocuments).toHaveBeenCalledWith(expect.objectContaining({ provider: 'claude', model: 'haiku', resume: ['Pièces/courrier.md'] }));
    await assistant({ ...input, ia: 'codex', modele_ia: 'example' }, run);
    expect(run.appendDocuments).toHaveBeenLastCalledWith(expect.objectContaining({ provider: 'codex', model: 'example' }));
  });

  it('checks Mistral before any write or launch', async () => {
    documents();
    const run = launchers();
    const file = path.join(project, REVIEW_FOLDER, input.fichier);
    const before = fs.readFileSync(file);
    const request = vi.fn(async () => ({ ok: false }));
    vi.stubGlobal('fetch', request);
    try {
      await expect(assistant(input, run)).rejects.toThrow('Connect a Mistral account in the PieceMaker settings, or call rerun_review with ai claude or codex.');
      expect(request).toHaveBeenCalledWith(input.hostOrigin + '/api/piecemaker/local/mistral-sdk/delegation', expect.objectContaining({ body: JSON.stringify({ project }) }));
      expect(fs.readFileSync(file)).toEqual(before);
      run.isRunning = () => true;
      expect(await assistant(input, run)).toMatchObject({ running: true, ajoutes: 0, relancees: 0 });
      expect(request).toHaveBeenCalledTimes(1);
      expect(run.appendDocuments).not.toHaveBeenCalled();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('explains how to correct the file or review type', async () => {
    const run = launchers();
    await expect(assistant({ ...input, fichier: 'unknown.json' }, run)).rejects.toThrow('Unknown review: unknown.json. Call list_reviews to get review files.');
    const { review, save } = documents();
    for (const category of ['tri-pieces', 'recherche-juridique']) {
      review.category = category;
      save();
      await expect(assistant(input, run)).rejects.toThrow('Use the sort or research button in the review panel.');
    }
    expect(run.appendDocuments).not.toHaveBeenCalled();
  });
});

describe('build_index', () => {
  it('reports the first launch and the next step', async () => {
    const run = launchers();
    const draft = await assistant({ action: 'index', project }, run) as { projet: string };
    expect(await assistant({ action: 'lancer', project, projet: draft.projet, ia: 'claude' }, run)).toMatchObject({
      statut: 'running', ia: 'claude', modele_ia: 'sonnet', ajoutes: 3, relancees: 0, sans_reponse: 3, message: expect.stringContaining('read_index'),
    });
  });

  it('queues new and unfinished documents once and skips missing or answered documents', async () => {
    storedIndex();
    const run = launchers();
    expect(await assistant(relaunch, run)).toMatchObject({ ajoutes: 1, relancees: 1, ignorees: 1, sans_reponse: 3, statut: 'running' });
    expect(run.appendDocuments).toHaveBeenCalledTimes(1);
    expect(run.appendDocuments).toHaveBeenCalledWith(expect.objectContaining({
      hostOrigin: relaunch.hostOrigin, rows: [{ label: 'avenant', documents: ['Pièces/Contrats/avenant.md'] }],
      resume: ['Pièces/courrier.md'],
    }));
  });

  it('matches an NFC index path to an NFD file for resume and append', async () => {
    const { review, save } = storedIndex();
    const source = 'Résumé.md';
    const disk = source.normalize('NFD');
    fs.writeFileSync(path.join(project, disk), 'Exemple');
    try {
      review.rows[2].documents[0].source = source;
      save();
      const run = launchers();
      const result = await assistant(relaunch, run);
      expect(result).toMatchObject({ ajoutes: 1, relancees: 2 });
      expect(result).not.toHaveProperty('ignorees');
      expect(await appendRows(project, relaunch.fichier, [{ label: 'Résumé', documents: [disk] }])).toEqual([]);
      expect((await readReview(project, relaunch.fichier)).rows[2].documents[0].source).toBe(source);
    } finally {
      fs.unlinkSync(path.join(project, disk));
    }
  });

  it('restores a missing copy from the NFD source and keeps the NFC source path', async () => {
    storedIndex();
    const source = 'Échéance.md';
    const disk = path.join(project, source.normalize('NFD'));
    fs.writeFileSync(disk, 'Exemple');
    try {
      const { rows } = await readReview(project, relaunch.fichier);
      const document = { source, copy: 'docs/absent.md', chars: 0 };
      rows[0].documents = [document];
      restoreMissingCopies(project, [rows[0]]);
      expect(document).toMatchObject({ source, chars: 7 });
      const copy = path.join(project, REVIEW_FOLDER, document.copy);
      expect(fs.readFileSync(copy, 'utf8')).toBe('Exemple');
      fs.writeFileSync(disk, 'Autre texte');
      restoreMissingCopies(project, [rows[0]]);
      expect(fs.readFileSync(path.join(project, REVIEW_FOLDER, document.copy), 'utf8')).toBe('Exemple');
    } finally {
      fs.unlinkSync(disk);
    }
  });

  it('resumes interrupted rows even when there are no new documents', async () => {
    const { review, save } = storedIndex();
    review.rows[0].status = 'running';
    review.rows[1].documents.push({ source: 'Pièces/Contrats/avenant.md' });
    save();
    const run = launchers();
    expect(await assistant(relaunch, run)).toMatchObject({ ajoutes: 0, relancees: 1, statut: 'running' });
    expect(run.appendDocuments).toHaveBeenCalledWith(expect.objectContaining({ rows: [], resume: ['Pièces/courrier.md'] }));
  });

  it('rejects unknown providers and requires a model for codex', async () => {
    storedIndex();
    const run = launchers();
    await expect(assistant({ ...relaunch, ia: 'gemini' }, run)).rejects.toThrow('claude, codex or mistral');
    await expect(assistant({ ...relaunch, ia: 'codex' }, run)).rejects.toThrow('ai_model');
    expect(run.appendDocuments).not.toHaveBeenCalled();
  });

  it.each([
    [{ ia: 'claude' }, 'claude', 'haiku'],
    [{ modele_ia: 'opus' }, 'claude', 'opus'],
    [{ ia: 'codex', modele_ia: 'example' }, 'codex', 'example'],
  ] as const)('uses the requested model for %j', async (input, provider, model) => {
    storedIndex();
    const run = launchers();
    expect(await assistant({ ...relaunch, ...input }, run)).toMatchObject({ ia: provider, modele_ia: model });
    expect(run.appendDocuments).toHaveBeenCalledWith(expect.objectContaining({ provider, model }));
  });

  it('keeps the stored codex model when ai is codex', async () => {
    const { review, save } = storedIndex();
    review.provider = 'codex';
    review.model = 'example';
    save();
    const run = launchers();
    expect(await assistant({ ...relaunch, ia: 'codex' }, run)).toMatchObject({ ia: 'codex', modele_ia: 'example' });
    expect(run.appendDocuments).toHaveBeenCalledWith(expect.objectContaining({ provider: 'codex', model: 'example' }));
  });

  it('leaves a running analysis alone', async () => {
    storedIndex();
    const run = { ...launchers(), isRunning: () => true };
    expect(await assistant({ ...relaunch, ia: 'mistral' }, run)).toMatchObject({
      ia: 'claude', modele_ia: 'haiku', ajoutes: 0, relancees: 0, message: expect.stringMatching(/already running.*AI did not change.*read_index/),
    });
    expect(run.appendDocuments).not.toHaveBeenCalled();
  });

  it('explains why no rows can start', async () => {
    const { review, save } = storedIndex();
    const run = launchers();
    review.rows[1].documents.push({ source: 'Pièces/Contrats/avenant.md' });
    review.rows[1].documents.push({ source: 'Pièces/courrier.md' });
    review.rows.shift();
    save();
    expect(await assistant(relaunch, run)).toMatchObject({ ignorees: 1, message: expect.stringMatching(/missing source.*1 row has no source document in the case; it was not analyzed.*Add or convert these documents, then call build_index again/) });
    review.rows.pop();
    save();
    expect(await assistant(relaunch, run)).toMatchObject({ message: expect.stringMatching(/complete.*read_index/) });
    expect(run.appendDocuments).not.toHaveBeenCalled();
  });

  it('blocks launches without the proxy in both languages', async () => {
    await expect(launchEnvironment(null, 'en')).rejects.toThrow(/lawyer must turn on anonymization or restart PieceMaker/);
    await expect(launchEnvironment(null)).rejects.toThrow('Proxy d’anonymisation indisponible');
  });
});

describe('prepare_review', () => {
  const prepare = (input: Record<string, unknown>) => assistant({ project, action: 'preparer', language: 'en', ...input }, launchers());

  it.each([
    [{ mode: 'foo' }, 'analysis or research'],
    [{ ia: 'foo-provider' }, 'claude, codex or mistral'],
    [{ questions: [] }, 'Add at least one question'],
    [{ nom: '' }, 'Set name'],
    [{ questions: [{ name: 'Date' }] }, 'Enter an instruction'],
    [{ documents: ['Missing/'] }, 'Path not found: Missing/. Use one of these case folders: Pièces.'],
    [{ modele: 'Missing' }, 'list_templates'],
  ] as const)('rejects %j with a fix', async (input, message) => {
    await expect(prepare({ nom: 'Example', ...input })).rejects.toThrow(message);
  });

  it('distinguishes empty folders and lists up to ten top-level folders with Markdown', async () => {
    fs.mkdirSync(path.join(project, 'Empty'));
    for (let i = 0; i < 11; i++) {
      const folder = path.join(project, `Folder${i}`, 'Nested');
      fs.mkdirSync(folder, { recursive: true });
      fs.writeFileSync(path.join(folder, 'Example.md'), 'Example');
    }
    await expect(prepare({ nom: 'Example', documents: ['Empty'] })).rejects.toThrow(/^No Markdown documents at Empty\. Use one of these case folders: Folder0(, Folder\d+){9}\.$/);
  });

  it('updates a research draft with English questions and reports missing filters', async () => {
    const draft = await prepare({ nom: 'Example', mode: 'research', ia: 'codex' }) as { projet: string };
    expect(draft).toMatchObject({ a_completer: ['questions', 'search.query', 'search.sources', 'ai_model'] });
    expect(await prepare({ projet: draft.projet, recherche: { query: 'example', sources: ['cassation'] },
      questions: [{ name: 'Date', instruction: 'Find the date.', format: 'text' }], modele_ia: 'example' }))
      .toMatchObject({ projet: draft.projet, mode: 'recherche', questions: ['Date'], a_completer: ['search.matieres'] });
  });
});

describe('run_review', () => {
  const start = { project, action: 'lancer', language: 'en', hostOrigin: 'http://127.0.0.1:3003' };
  const draft = { project, action: 'preparer', language: 'en', nom: 'Example', questions: [{ instruction: 'Find the date.' }] };

  it('explains how to correct missing fields and invalid draft IDs', async () => {
    const run = launchers();
    const { projet } = await assistant({ ...draft, mode: 'research', recherche: { query: 'example' } }, run) as { projet: string };
    await expect(assistant({ ...start, projet }, run)).rejects.toThrow(`Missing: search.sources. Call prepare_review with draft ${projet} to add the missing items.`);
    await expect(assistant({ ...start, projet: 'unknown' }, run)).rejects.toThrow('Unknown draft: unknown. Call list_reviews to get draft IDs.');
    await expect(assistant(start, run)).rejects.toThrow('draft ID from prepare_review');
  });

  it('returns the saved file on a second start without launching again', async () => {
    const run = launchers();
    const { projet } = await assistant({ ...draft, ia: 'claude', documents: ['Pièces/courrier.md'] }, run) as { projet: string };
    expect(await assistant({ ...start, projet }, run)).toEqual({ fichier: 'Example.json', lignes: 1, ia: 'claude' });
    const { draftId } = run.launchAnalysis.mock.calls[0][0];
    fs.mkdirSync(path.join(project, REVIEW_FOLDER), { recursive: true });
    fs.writeFileSync(path.join(project, REVIEW_FOLDER, 'Example.json'), JSON.stringify({
      version: 1, draftId, title: 'Example', templateName: 'Example', rows: [], columns: [], createdAt: '2026-01-01',
    }));
    await expect(assistant({ ...start, projet }, run)).rejects.toThrow('already started. Call read_review with file Example.json');
    expect(run.launchAnalysis).toHaveBeenCalledTimes(1);
  });

  it('asks the lawyer to connect PISTE before creating a research job', async () => {
    const run = launchers();
    const { projet } = await assistant({ ...draft, ia: 'claude', mode: 'research', recherche: { query: 'example', sources: ['appel'] } }, run) as { projet: string };
    const credentials = vi.spyOn(await import('../server/legifrance.js'), 'legifranceCredentials').mockReturnValue(null);
    try {
      await expect(assistant({ ...start, projet }, run)).rejects.toMatchObject({ message: 'Ask the lawyer to connect Légifrance (PISTE) in the PieceMaker settings, then call run_review again.' });
      await expect(assistant({ ...start, projet, language: 'fr' }, run)).rejects.toThrow('Identifiants Légifrance absents');
      expect(fs.existsSync(path.join(home, '.piecemaker', 'tabular-review', 'research'))).toBe(false);
      expect(run.launchResearch).not.toHaveBeenCalled();
    } finally {
      credentials.mockRestore();
    }
  });

  it('refuses Mistral before creating a review when no account is connected', async () => {
    const run = launchers();
    const { projet } = await assistant({ ...draft, ia: 'mistral', documents: ['Pièces/courrier.md'] }, run) as { projet: string };
    const delegation = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(Response.json({}, { status: 409 }));
    try {
      await expect(assistant({ ...start, projet }, run)).rejects.toThrow('Connect a Mistral account in the PieceMaker settings, or prepare the draft with ai claude or codex.');
      expect(delegation).toHaveBeenCalledWith(`${start.hostOrigin}/api/piecemaker/local/mistral-sdk/delegation`, expect.objectContaining({ body: JSON.stringify({ project }) }));
      expect(run.launchAnalysis).not.toHaveBeenCalled();
    } finally {
      delegation.mockRestore();
    }
  });
});
