import { getConnection } from '@/modules/database/index.js';

export function migrateMistralCustomModels(db = getConnection()) {
  db.transaction(() => {
    const table = db.prepare("SELECT sql FROM sqlite_schema WHERE type = 'table' AND name = 'provider_models'")
      .get() as { sql: string };
    const constraint = /CHECK\s*\(\s*provider\s+IN\s*\(([^)]+)\)\s*\)/i;
    const providers = constraint.exec(table.sql)?.[1];
    if (!providers || providers.includes("'mistral'")) return;

    const definitions = db.prepare("SELECT sql FROM sqlite_schema WHERE tbl_name = 'provider_models' AND type IN ('index', 'trigger') AND sql IS NOT NULL")
      .all() as Array<{ sql: string }>;
    db.exec(`
      ALTER TABLE provider_models RENAME TO provider_models_before_mistral;
      ${table.sql.replace(constraint, `CHECK (provider IN (${providers}, 'mistral'))`)};
      INSERT INTO provider_models SELECT * FROM provider_models_before_mistral;
      INSERT INTO sqlite_sequence (name, seq)
        SELECT 'provider_models', seq FROM sqlite_sequence WHERE name = 'provider_models_before_mistral'
        AND NOT EXISTS (SELECT 1 FROM sqlite_sequence WHERE name = 'provider_models');
      UPDATE sqlite_sequence SET seq = MAX(seq, COALESCE(
        (SELECT seq FROM sqlite_sequence WHERE name = 'provider_models_before_mistral'), 0
      )) WHERE name = 'provider_models';
      DROP TABLE provider_models_before_mistral;
    `);
    for (const { sql } of definitions) db.exec(sql);
  }).immediate();
}
