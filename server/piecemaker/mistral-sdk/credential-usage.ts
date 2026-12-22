import { getConnection } from '@/modules/database/index.js';

export function recordCredentialUse(id: number) {
  try {
    const db = getConnection();
    db.exec(`CREATE TABLE IF NOT EXISTS piecemaker_credential_usage (
      credential_id INTEGER PRIMARY KEY REFERENCES user_credentials(id) ON DELETE CASCADE,
      last_used_at INTEGER NOT NULL
    )`);
    db.prepare(`INSERT INTO piecemaker_credential_usage (credential_id, last_used_at)
      SELECT id, ? FROM user_credentials WHERE id = ? AND is_active = 1
      ON CONFLICT(credential_id) DO UPDATE SET last_used_at = excluded.last_used_at
      WHERE excluded.last_used_at - last_used_at >= 3600000`).run(Date.now(), id);
  } catch {
    console.warn('[PieceMaker] Horodatage de la dernière utilisation indisponible.');
  }
}

export function lastCredentialUse(id: number): string | null {
  const db = getConnection();
  if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'piecemaker_credential_usage'").get()) return null;
  const row = db.prepare('SELECT last_used_at FROM piecemaker_credential_usage WHERE credential_id = ?')
    .get(id) as { last_used_at: number } | undefined;
  return row ? new Date(row.last_used_at).toISOString() : null;
}
