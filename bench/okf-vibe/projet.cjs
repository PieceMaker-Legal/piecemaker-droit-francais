const path = require('node:path'), fs = require('node:fs'), { randomUUID } = require('node:crypto');
const [repo, base, dossier] = process.argv.slice(2);
const D = require(path.join(repo, 'node_modules/better-sqlite3'));
const db = new D(base);
db.prepare('INSERT OR IGNORE INTO projects (project_id, project_path, custom_project_name, isArchived) VALUES (?,?,?,0)').run(randomUUID(), fs.realpathSync(dossier), 'Test Vibe');
console.log(db.prepare('SELECT count(*) n FROM projects').get());
