import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import express from 'express';
import JSZip from 'jszip';

import { closeConnection, initializeDatabase, projectsDb } from '@/modules/database/index.js';

import { createDocxDocumentRouter } from '../docx-document.js';
import { openArtifacts } from '../vendor/mcp/artifacts/artifacts.mjs';

async function withDocxServer(run: (baseUrl: string, projectId: string, projectRoot: string) => Promise<void>) {
  const previousDatabasePath = process.env.DATABASE_PATH;
  const temporaryDirectory = await mkdtemp(path.join(tmpdir(), 'docx-document-'));
  const projectRoot = path.join(temporaryDirectory, 'project');
  await mkdir(projectRoot);
  closeConnection();
  process.env.DATABASE_PATH = path.join(temporaryDirectory, 'database.sqlite');
  await initializeDatabase();
  const project = projectsDb.createProjectPath(projectRoot).project;
  assert.ok(project);

  const app = express();
  app.use('/api', createDocxDocumentRouter());
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');

  try {
    const address = server.address();
    if (!address || typeof address === 'string') throw new Error('Local server address unavailable.');
    await run(`http://127.0.0.1:${address.port}/api`, project.project_id, projectRoot);
  } finally {
    await new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
    closeConnection();
    if (previousDatabasePath === undefined) delete process.env.DATABASE_PATH;
    else process.env.DATABASE_PATH = previousDatabasePath;
    await rm(temporaryDirectory, { recursive: true, force: true });
  }
}

const documentUrl = (baseUrl: string, route: string, projectId: string, filePath: string) =>
  `${baseUrl}/docx-document${route}?${new URLSearchParams({ projectId, path: filePath })}`;

const docxBytes = () => new JSZip().file('word/document.xml', '<w:document/>').generateAsync({ type: 'uint8array' });

test('PUT saves the DOCX and GET version returns the saved version', async () => {
  await withDocxServer(async (baseUrl, projectId, projectRoot) => {
    const bytes = await docxBytes();
    const saved = await fetch(documentUrl(baseUrl, '', projectId, 'acte.docx'), { method: 'PUT', body: bytes });
    const body = await saved.json() as { version: number };

    assert.equal(saved.status, 200);
    assert.deepEqual(await readFile(path.join(projectRoot, 'acte.docx')), Buffer.from(bytes));
    const version = await fetch(documentUrl(baseUrl, '/version', projectId, 'acte.docx'));
    assert.deepEqual(await version.json(), { version: body.version });
  });
});

test('enregistre les choix avec le document et refuse une sélection concurrente', async () => {
  await withDocxServer(async (baseUrl, projectId) => {
    const url = documentUrl(baseUrl, '', projectId, 'acte.docx');
    const versionUrl = documentUrl(baseUrl, '/version', projectId, 'acte.docx') + '&includeChoices=true';
    const initial = await fetch(url, { method: 'PUT', body: await docxBytes() });
    const { version } = await initial.json() as { version: number };
    const upload = async (commands: unknown, match = version) => {
      const body = new FormData();
      body.append('commands', JSON.stringify(commands));
      body.append('document', new Blob([new Uint8Array(await docxBytes())]), 'acte.docx');
      return fetch(url, { method: 'PUT', headers: { 'If-Match': String(match) }, body });
    };
    const choose = { type: 'select', commentId: 0, optionId: '0' };
    const saved = await upload([{ type: 'add-options', commentId: 0, original: 'A', options: [{ id: '0', text: 'B' }] }, choose]);
    assert.equal(saved.status, 200);
    const current = await saved.json() as { version: number; choices: Record<number, { selected: string }> };
    assert.equal(current.choices[0].selected, '0');
    assert.equal((await upload([{ ...choose, optionId: null }], 1)).status, 409);
    assert.equal((await upload(null, current.version)).status, 400);
    assert.deepEqual(await (await fetch(versionUrl)).json(), current);
  });
});

test('PUT refuses a stale version with a conflict', async () => {
  await withDocxServer(async (baseUrl, projectId) => {
    const url = documentUrl(baseUrl, '', projectId, 'acte.docx');
    await fetch(url, { method: 'PUT', body: await docxBytes() });
    const stale = await fetch(url, { method: 'PUT', headers: { 'If-Match': '1' }, body: await docxBytes() });
    assert.equal(stale.status, 409);
  });
});

test('GET version rejects an unknown project or unsafe path and reports a missing file', async () => {
  await withDocxServer(async (baseUrl, projectId) => {
    assert.equal((await fetch(documentUrl(baseUrl, '/version', 'project-absent', 'acte.docx'))).status, 400);
    assert.equal((await fetch(documentUrl(baseUrl, '/version', projectId, '../outside.docx'))).status, 400);
    assert.equal((await fetch(documentUrl(baseUrl, '/version', projectId, 'absent.docx'))).status, 404);
  });
});


test('a Word artifact stays marked when the original file is saved and reopened by path', async () => {
  await withDocxServer(async (baseUrl, projectId, projectRoot) => {
    const file = 'rapport-fictif.docx';
    const url = documentUrl(baseUrl, '', projectId, file);
    const versionUrl = `${documentUrl(baseUrl, '/version', projectId, path.join(projectRoot, file))}&includeArtifact=true`;
    await fetch(url, { method: 'PUT', body: await docxBytes() });
    const before = await (await fetch(versionUrl)).json() as { version: number; artifact?: boolean };
    assert.equal(before.artifact, undefined);

    const { url: artifact } = openArtifacts(projectRoot).publishDocument({
      filePath: file, title: 'Rapport fictif', description: undefined, icon: undefined, pin: undefined,
    });
    const updated = await new JSZip().file('word/document.xml', '<w:document><w:body/></w:document>').generateAsync({ type: 'uint8array' });
    const saved = await fetch(url, { method: 'PUT', headers: { 'If-Match': String(before.version) }, body: updated });
    assert.equal(saved.status, 200);
    const reopened = await (await fetch(versionUrl)).json() as { version: number; artifact?: boolean };
    assert.equal(reopened.artifact, true);
    assert.deepEqual(await readFile(path.join(projectRoot, file)), Buffer.from(updated));

    openArtifacts(projectRoot).remove({ url: artifact });
    assert.deepEqual(await (await fetch(versionUrl)).json(), { version: reopened.version });
  });
});

test('requires the current version and explicit consent for received exhibits and refuses escaped links', async () => {
  await withDocxServer(async (baseUrl, projectId, projectRoot) => {
    await mkdir(path.join(projectRoot, 'Pièces'));
    const name = 'Pièces/Exemple.docx';
    const body = await docxBytes();
    await writeFile(path.join(projectRoot, name), body);
    const url = documentUrl(baseUrl, '', projectId, name);
    const { original, version } = await (await fetch(documentUrl(baseUrl, '/version', projectId, name))).json() as { original: boolean; version: number };
    assert.equal(original, true);
    const put = (headers: Record<string, string>) => fetch(url, { method: 'PUT', body, headers });
    assert.equal((await put({})).status, 428);
    assert.equal((await put({ 'If-Match': String(version) })).status, 403);
    assert.equal((await put({ 'If-Match': String(version), 'X-PieceMaker-Edit-Original': 'true' })).status, 200);
    const outside = path.join(projectRoot, '..', 'externe.docx');
    await writeFile(outside, body);
    await symlink(outside, path.join(projectRoot, 'lien.docx'));
    assert.equal((await fetch(documentUrl(baseUrl, '/version', projectId, 'lien.docx'))).status, 403);
    assert.equal((await fetch(documentUrl(baseUrl, '', projectId, 'lien.docx'), { method: 'PUT', body })).status, 403);
  });
});
