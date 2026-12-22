import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';

import { renameError } from '../rename-error.js';

test('suggests up to five current paths for a missing file', async () => {
  const { renamePiece } = await import('../../vendor/websocket-server/renamed-originals.cjs');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'filing-'));
  try {
    for (let i = 0; i < 6; i++) {
      fs.mkdirSync(path.join(root, String(i)));
      fs.writeFileSync(path.join(root, String(i), 'Note.pdf'), '');
    }
    fs.writeFileSync(path.join(root, 'Note.docx'), '');
    const error = await renamePiece(root, 'Old/Note.pdf', undefined, 'Plan').catch((cause: Error & { alternatives: string[] }) => cause);
    if (!(error instanceof Error)) throw new Error('Expected a missing file error.');
    assert.equal(error.message, 'Pièce introuvable dans le dossier : Old/Note.pdf');
    const message = renameError(error.message, error.alternatives);
    assert.ok(message.includes('relative to the case folder'));
    assert.equal(message.match(/^\d\/Note\.pdf$/gm)?.length, 5);
    assert.ok(!message.includes('Note.docx'));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test('translates filing errors for the agent', () => {
  assert.equal(renameError('Dossier de rangement invalide : ..', []), 'Invalid destination folder: "..". Folder names must not start with a dot or contain : * ? " < > | or control characters.');
  assert.ok(renameError('Une pièce ne se range pas dans « node_modules ».', []).includes('technical folder: node_modules'));
  assert.ok(renameError('Une autre pièce du dossier porte déjà ce nom : Note', []).includes('has this name: Note'));
  assert.ok(renameError('Un fichier existe déjà à cet emplacement : Note.pdf', []).includes('already exists at this path: Note.pdf'));
});
