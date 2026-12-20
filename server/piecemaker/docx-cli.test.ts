import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { DocxDocumentConflictError, readDocxReview, readDocxSnapshot, runDirectDocxReview, runDocxReview, runDocxCli } from '@/modules/piecemaker-docx/index.js';
import { installDocxCommand } from '@/piecemaker/docx-command.js';

const binary = execFileSync('/bin/sh', ['-c', 'command -v docx'], { encoding: 'utf8' }).trim();

async function fixture(context: { after(fn: () => Promise<unknown>): void }) {
  const project = await mkdtemp(path.join(os.homedir(), '.docx-cli-review-test-'));
  context.after(() => rm(project, { recursive: true, force: true }));
  const file = path.join(project, 'contrat.docx');
  execFileSync(binary, ['create', file, '--text', 'Paiement sous 90 jours. Plafond de 100 euros.']);
  return { project, file, source: await readFile(file) };
}

test('une édition réelle docx-cli produit les cartes avec motifs, conserve la source et permet les décisions Mike', async (context) => {
  const { project, file, source } = await fixture(context);
  const batch = [
    { pattern: '90', replacement: '30', reason: 'Réduire le délai.' },
    { pattern: '100', replacement: '500', reason: 'Relever le plafond.' },
  ].map((entry) => JSON.stringify(entry)).join('\n');
  const runtime = path.join(project, 'runtime');
  const env = { ...process.env, PIECEMAKER_HOME: runtime };
  installDocxCommand(runtime, process.cwd(), env);
  await writeFile(path.join(runtime, 'projects.json'), JSON.stringify({ sources: { test: [project] } }));
  execFileSync('docx', ['replace', file, '--batch', '-', '--track', '--author', 'Codex'], { env, input: batch });
  const review = await readDocxReview(project, file);
  assert.equal(review.versions.length, 2);
  assert.deepEqual(await readDocxSnapshot(project, file, review.versions[0].id), source);
  assert.deepEqual(review.annotations.map((entry) => [entry.deleted_text, entry.inserted_text, entry.reason]), [
    ['90', '30', 'Réduire le délai.'], ['100', '500', 'Relever le plafond.'],
  ]);
  await runDocxReview(project, file, { action: 'reject', edit_id: review.annotations[0].edit_id, expected_sha256: review.sha256 });
  await runDocxReview(project, file, { action: 'accept', edit_id: review.annotations[1].edit_id });
  const text = execFileSync(binary, ['read', file], { encoding: 'utf8' });
  assert.match(text, /Paiement sous 90 jours\. Plafond de 500 euros\./);
  assert.deepEqual(JSON.parse(execFileSync(binary, ['track-changes', 'list', file, '--json'], { encoding: 'utf8' })), []);
  assert.deepEqual((await readDocxReview(project, file)).annotations.map((entry) => entry.status), ['rejected', 'accepted']);
});

test('un lot partiellement en erreur publie seulement les révisions effectivement produites', async (context) => {
  const { project, file } = await fixture(context);
  const batch = path.join(project, 'substitutions.jsonl');
  await writeFile(batch, [
    { pattern: '90', replacement: '45', reason: 'Ajuster le délai.' },
    { pattern: 'ABSENT', replacement: 'autre' },
  ].map((entry) => JSON.stringify(entry)).join('\n'));
  const result = await runDocxCli(['replace', file, '--batch', batch, '--track'], binary, project);
  assert.equal(result.code, 3);
  const review = await readDocxReview(project, file);
  assert.equal(review.annotations.length, 1);
  assert.equal(review.annotations[0].reason, 'Ajuster le délai.');
  assert.match(execFileSync(binary, ['read', file], { encoding: 'utf8' }), /45 jours/);
});

test('les révisions préexistantes ne deviennent pas des cartes de la nouvelle commande et une lecture ne crée pas de version', async (context) => {
  const { project, file } = await fixture(context);
  execFileSync(binary, ['replace', file, '100', '200', '--track', '--author', 'Avocat']);
  await runDocxCli(['replace', file, '90', '30', '--track', '--author', 'Codex'], binary, project);
  const review = await readDocxReview(project, file);
  assert.equal(review.annotations.length, 1);
  assert.equal(review.annotations[0].deleted_text, '90');
  await runDocxReview(project, file, { action: 'reject', edit_id: review.annotations[0].edit_id });
  const revisions = JSON.parse(execFileSync(binary, ['track-changes', 'list', file, '--json'], { encoding: 'utf8' }));
  assert.deepEqual(revisions.map((entry: { author: string }) => entry.author), ['Avocat', 'Avocat']);
  const env = { ...process.env };
  installDocxCommand(path.join(project, 'runtime'), process.cwd(), env);
  assert.match(execFileSync('docx', ['--version'], { cwd: project, env: { ...env, TSX_TSCONFIG_PATH: 'server/tsconfig.json' }, encoding: 'utf8' }), /^docx /);
  assert.equal((await readDocxReview(project, file)).versions.length, 2);
});

test('une écriture concurrente est conservée et empêche la publication du fichier préparé', async (context) => {
  const { project, file } = await fixture(context);
  await assert.rejects(runDirectDocxReview(project, file, {
    inventory: async () => [], reasons: [],
    mutate: async (staging) => {
      execFileSync(binary, ['replace', staging, '90', '30', '--track']);
      execFileSync(binary, ['replace', file, '100', '800']);
    },
  }), DocxDocumentConflictError);
  const text = execFileSync(binary, ['read', file], { encoding: 'utf8' });
  assert.match(text, /90 jours\. Plafond de 800 euros/);
  assert.equal((await readDocxReview(project, file)).versions.length, 0);
});

test('les décisions natives et les hyperliens suivent la revue, les lectures restent sans effet', async (context) => {
  const { project, file } = await fixture(context);
  const run = async (...args: string[]) => assert.equal((await runDocxCli(args, binary, project)).code, 0);
  await run('replace', file, '90', '30', '--track');
  await run('replace', file, '100', '200', '--track');
  await run('track-changes', 'apply', file, '--accept', 'rev0', '--reject', 'rev1');
  const review = await readDocxReview(project, file);
  assert.deepEqual(review.annotations.map((entry) => entry.status), ['accepted', 'rejected']);
  await run('hyperlinks', 'add', file, '--at', 'p0:0-8', '--url', 'https://example.org');
  await run('comments', 'list', file);
  assert.equal((await readDocxReview(project, file)).versions.length, 5);
  assert.match(execFileSync(binary, ['read', file], { encoding: 'utf8' }), /30 jours\. Plafond de 100 euros/);
});

test('la création du cabinet publie une seule version complète et ne remplace jamais un fichier existant', async (context) => {
  const { project } = await fixture(context);
  const runtime = path.join(project, 'runtime');
  const env = { ...process.env, PIECEMAKER_HOME: runtime, PIECEMAKER_STYLE_DOCX: path.join(project, 'style') };
  installDocxCommand(runtime, process.cwd(), env);
  await writeFile(path.join(runtime, 'projects.json'), JSON.stringify({ sources: { test: [project] } }));
  const file = path.join(project, 'projet.docx');
  const draft = path.join(project, 'texte.md');
  await writeFile(draft, 'Projet fictif du cabinet.');
  const create = () => execFileSync('python3', [path.resolve('server/piecemaker/vendor/piecemaker-plugin/skills/style-redaction-cabinet/scripts/style-docx.py'), 'creer', file, '--markdown-file', draft], { env, cwd: project, stdio: 'pipe' });
  create();
  const review = await readDocxReview(project, file);
  assert.equal(review.versions.length, 1);
  assert.match(execFileSync(binary, ['read', file], { encoding: 'utf8' }), /Projet fictif du cabinet/);
  const initial = await readDocxSnapshot(project, file, review.current_version_id!);
  assert.throws(create);
  assert.deepEqual(initial, await readFile(file));
});

test('les pièces reçues restent intactes et une copie de travail démarre avec son propre historique', async (context) => {
  const { project, file, source } = await fixture(context);
  const originals = path.join(project, 'Pièces originales');
  await mkdir(originals);
  const original = path.join(originals, 'exemple.docx');
  await rename(file, original);
  const edit = ['replace', original, '90', '30'];
  await assert.rejects(runDocxCli(edit, binary, project), /copie de travail/);
  await assert.rejects(runDocxReview(project, original, { action: 'edit', edits: [] }), /copie de travail/);
  assert.equal((await runDocxCli([...edit, '--output', file], binary, project)).code, 0);
  assert.deepEqual(await readFile(original), source);
  assert.equal((await readDocxReview(project, file)).versions.length, 1);
  assert.match(execFileSync(binary, ['read', file], { encoding: 'utf8' }), /30 jours/);
  await assert.rejects(runDocxCli(['replace', file, '30', '10', '-o', original], binary, project), /copie de travail/);
  assert.deepEqual(await readFile(original), source);
});
