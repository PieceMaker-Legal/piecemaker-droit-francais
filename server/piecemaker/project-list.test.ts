import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';

import express from 'express';

import { closeConnection, initializeDatabase, projectsDb, scanStateDb } from '@/modules/database/index.js';
import projectRoutes from '@/modules/projects/projects.routes.js';
import { sessionSynchronizerService } from '@/modules/providers/services/session-synchronizer.service.js';

import { createIndexedProjectListRouter } from './project-list.js';

test('la liste des projets ne relit les conversations que si elles n’ont jamais été indexées', async (t) => {
  const previousPath = process.env.DATABASE_PATH;
  const directory = await mkdtemp(path.join(tmpdir(), 'project-list-'));
  closeConnection();
  process.env.DATABASE_PATH = path.join(directory, 'auth.db');
  await initializeDatabase();
  const scan = t.mock.method(sessionSynchronizerService, 'synchronizeSessions', async () => ({ processedByProvider: {}, prunedOrphans: 0, failures: [] }) as never);
  const server = express().use('/api/projects', createIndexedProjectListRouter()).use('/api/projects', projectRoutes).listen(0, '127.0.0.1');
  t.after(async () => {
    server.close();
    closeConnection();
    if (previousPath === undefined) delete process.env.DATABASE_PATH;
    else process.env.DATABASE_PATH = previousPath;
    await rm(directory, { recursive: true, force: true });
  });
  await new Promise((resolve) => server.once('listening', resolve));
  const read = async <T = unknown>(suffix = '') => {
    const response = await fetch(`http://127.0.0.1:${(server.address() as AddressInfo).port}/api/projects${suffix}`);
    assert.equal(response.status, 200);
    return await response.json() as T;
  };
  projectsDb.createProjectPath('/workspace/exemple');

  await read();
  await read('/archived');
  assert.equal(scan.mock.callCount(), 2);

  scanStateDb.updateLastScannedAt();
  assert.deepEqual((await read<{ path: string }[]>()).map((project) => project.path), ['/workspace/exemple']);
  assert.deepEqual((await read<{ data: unknown }>('/archived')).data, { projects: [] });
  assert.equal(scan.mock.callCount(), 2);
});
