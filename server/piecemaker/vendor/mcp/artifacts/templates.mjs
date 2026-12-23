import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/**
 * Bibliothèque de templates d'artifacts (les « Artifact types » de Claude). Deux sources, la
 * seconde l'emporte à nom égal :
 *   1. les templates embarqués (`templates/` à côté de ce fichier), toujours présents ;
 *   2. le clone local du dépôt de templates (`~/.piecemaker/artifacts-templates/`).
 *
 * Un template est un dossier `<nom>/` : `template.json`, la page `index.html`, les pages à lire
 * d'abord (`read_first`, `README.md` par défaut), des références (`references`, lues à la demande)
 * et des scripts Python (`scripts`, lancés par `ArtifactTemplates run` dans l'environnement Python
 * de PieceMaker). Références et scripts ne sont jamais copiés dans l'artifact. Son lien est
 * `piecemaker://template/<nom>`.
 */

export const TEMPLATE_PREFIX = 'piecemaker://template/';
/** Ancien dépôt PieceMaker_Electron, vidé pour servir de bibliothèque ; GitHub redirige après un renommage. */
export const DEFAULT_REPOSITORY = 'https://github.com/PieceMaker-Legal/PieceMaker_Electron.git';
export const INTENTS = ['document', 'slides', 'design', 'other'];
const NAME = /^[a-z][a-z0-9-]{1,63}$/;
const SCRIPT_NAME = /^[a-z][a-z0-9_-]{0,63}$/;
const BUNDLED = path.join(path.dirname(fileURLToPath(import.meta.url)), 'templates');
const NO_LOCAL_COPY = 'There is no local copy. Call artifacts.ArtifactTemplates.sync first.';
const GIT_TIMEOUT_MS = 120000;

const fail = (code, message) => { throw Object.assign(new Error(message), { code }); };

export function templateName(link) {
  const raw = String(link ?? '').trim();
  const name = raw.startsWith(TEMPLATE_PREFIX) ? raw.slice(TEMPLATE_PREFIX.length).replace(/\/+$/, '') : raw;
  if (!NAME.test(name)) fail('invalid_argument', `"${raw}" is not a template link: expected ${TEMPLATE_PREFIX}<name>.`);
  return name;
}

function runGit(args, cwd, environment) {
  return new Promise((resolve) => {
    execFile('git', args, { cwd, timeout: GIT_TIMEOUT_MS, windowsHide: true, env: { ...process.env, ...environment, GIT_TERMINAL_PROMPT: '0' } }, (error, stdout, stderr) => {
      resolve({ code: error ? (typeof error.code === 'number' ? error.code : 1) : 0, stdout: String(stdout).trimEnd(), stderr: String(stderr || error?.message || '').trim() });
    });
  });
}

export function openTemplates({ home = path.join(os.homedir(), '.piecemaker'), bundled = BUNDLED, git = runGit, env = process.env } = {}) {
  const clone = path.join(home, 'artifacts-templates');
  const configFile = path.join(home, 'artifacts-templates.json');

  function config() {
    let stored = {};
    try { stored = JSON.parse(fs.readFileSync(configFile, 'utf8')); } catch {}
    return {
      repository: env.PIECEMAKER_ARTIFACT_TEMPLATES_REPO || stored.repository || DEFAULT_REPOSITORY,
      branch: env.PIECEMAKER_ARTIFACT_TEMPLATES_BRANCH || stored.branch || 'main',
      last_sync: stored.last_sync ?? null,
    };
  }

  const writeConfig = (changes) => {
    fs.mkdirSync(home, { recursive: true });
    fs.writeFileSync(configFile, `${JSON.stringify({ ...config(), ...changes }, null, 2)}\n`);
  };

  function readFolder(folder, source) {
    const manifest = path.join(folder, 'template.json');
    if (!fs.existsSync(manifest)) return null;
    let data;
    try { data = JSON.parse(fs.readFileSync(manifest, 'utf8')); } catch { return null; }
    const name = path.basename(folder);
    if (!NAME.test(name) || !fs.existsSync(path.join(folder, data.entry || 'index.html'))) return null;
    return {
      type_url: `${TEMPLATE_PREFIX}${name}`,
      name,
      title: String(data.title || name),
      description: String(data.description || ''),
      intent: INTENTS.includes(data.intent) ? data.intent : 'other',
      icon: data.icon ?? null,
      capabilities: data.capabilities ?? {},
      read_first: Array.isArray(data.read_first) ? data.read_first : fs.existsSync(path.join(folder, 'README.md')) ? ['README.md'] : [],
      entry: data.entry || 'index.html',
      data_files: Array.isArray(data.data_files) ? data.data_files : [],
      references: Array.isArray(data.references) ? data.references.filter((file) => typeof file === 'string') : [],
      scripts: Array.isArray(data.scripts) ? data.scripts.filter((entry) => SCRIPT_NAME.test(String(entry?.name)) && typeof entry.file === 'string' && entry.file.endsWith('.py'))
        .map(({ name, file, description, args }) => ({ name, file, description: String(description || ''), args: Array.isArray(args) ? args.map(String) : [] })) : [],
      source,
      folder,
    };
  }

  function scan(base, source) {
    if (!fs.existsSync(base)) return [];
    return fs.readdirSync(base, { withFileTypes: true }).filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
      .map((entry) => readFolder(path.join(base, entry.name), source)).filter(Boolean);
  }

  function all() {
    const byName = new Map();
    for (const template of [...scan(bundled, 'bundled'), ...scan(clone, 'repository')]) byName.set(template.name, template);
    return [...byName.values()].sort((a, b) => a.name.localeCompare(b.name));
  }

  const strip = ({ folder, ...template }) => template;

  function find(link) {
    const name = templateName(link);
    return all().find((template) => template.name === name) ?? fail('not_found', `no template ${TEMPLATE_PREFIX}${name}. Call artifacts.ArtifactTemplates.list to see the templates.`);
  }

  function fileOf(template, relative) {
    const file = path.resolve(template.folder, String(relative));
    if (!file.startsWith(`${path.resolve(template.folder)}${path.sep}`)) fail('invalid_argument', `"${relative}" is outside the template. Call artifacts.ArtifactTemplates.list to see the files of this template.`);
    if (!fs.existsSync(file) || !fs.statSync(file).isFile()) fail('not_found', `${template.type_url} has no file "${relative}". Call artifacts.ArtifactTemplates.list to see the files of this template.`);
    return file;
  }

  /** Fichiers du template à copier dans un nouvel artifact (tout sauf template.json et les pages à lire). */
  function files(template) {
    const skip = new Set(['template.json', template.entry, ...template.read_first, ...template.references, ...template.scripts.map((script) => script.file)]);
    const walk = (folder) => fs.readdirSync(path.join(template.folder, folder), { withFileTypes: true })
      .filter((entry) => !entry.name.startsWith('.') && entry.name !== '__pycache__')
      .flatMap((entry) => {
        const relative = folder ? `${folder}/${entry.name}` : entry.name;
        return entry.isDirectory() ? (relative === 'scripts' || relative === 'references' ? [] : walk(relative)) : skip.has(relative) || relative.endsWith('.py') ? [] : [relative];
      });
    return walk('');
  }

  return {
    clone,
    config,
    list({ intent, query } = {}) {
      const normalize = (text) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '');
      const words = normalize(String(query || '')).split(/\s+/).filter(Boolean);
      return all()
        .filter((template) => !intent || template.intent === intent)
        .filter((template) => {
          const text = normalize(`${template.name} ${template.title} ${template.description}`);
          return words.every((word) => text.includes(word));
        })
        .map(strip);
    },
    get(link) { return find(link); },
    describe(link) { return strip(find(link)); },
    read(link, relative) {
      const template = find(link);
      return fs.readFileSync(fileOf(template, relative ?? template.entry), 'utf8');
    },
    entryFile(link) {
      const template = find(link);
      return fileOf(template, template.entry);
    },
    files,
    fileOf,

    /** Chemin d'un script déclaré par le template, ou une erreur qui liste ceux qu'il déclare. */
    script(link, name) {
      const template = find(link);
      const entry = template.scripts.find((script) => script.name === name);
      if (!template.scripts.length) fail('not_found', `${template.type_url} has no scripts. Call artifacts.ArtifactTemplates.list to see the scripts of each template.`);
      if (!entry) fail('not_found', `${template.type_url} has no script "${name}". It declares ${template.scripts.map((script) => script.name).join(', ')}.`);
      return { ...entry, path: fileOf(template, entry.file), template };
    },

    async status(currentBranch) {
      const settings = config();
      const present = fs.existsSync(path.join(clone, '.git'));
      const changes = present ? (await git(['status', '--porcelain'], clone)).stdout : '';
      const head = present ? (await git(['log', '-1', '--format=%h %cs %s'], clone)).stdout : null;
      const pending = present ? await git(['log', '--format=%h %cs %s', `refs/remotes/origin/${currentBranch ?? settings.branch}..HEAD`, '--'], clone) : null;
      const commits_to_push = pending?.code ? null : pending?.stdout ? pending.stdout.split('\n') : [];
      return { ...settings, clone, cloned: present, head, commits_to_push, local_changes: changes ? changes.split('\n') : [], templates: all().map(({ name, source }) => `${name} (${source})`) };
    },

    /** Clone le dépôt, ou le met à jour en avance rapide. Ne touche jamais une modification locale. */
    async sync({ repository, branch } = {}) {
      const settings = config();
      repository ??= settings.repository;
      branch ??= settings.branch;
      for (const [key, value, variable] of [
        ['repository', repository, 'PIECEMAKER_ARTIFACT_TEMPLATES_REPO'],
        ['branch', branch, 'PIECEMAKER_ARTIFACT_TEMPLATES_BRANCH'],
      ]) {
        if (!value.trim()) fail('invalid_argument', `${key}: must not be empty.`);
        if (value.startsWith('-')) fail('invalid_argument', `${key} must not start with "-".`);
        if (env[variable] && value !== env[variable]) fail('invalid_argument', `The environment variable ${variable} sets ${key}. Omit the ${key} parameter.`);
      }
      const present = fs.existsSync(path.join(clone, '.git'));
      const origin = present && (await git(['config', '--get', 'remote.origin.url'], clone)).stdout;
      const current = present && (await git(['branch', '--show-current'], clone)).stdout;
      if (origin === repository && current === branch) {
        const result = await git(['-c', 'advice.diverging=false', 'pull', '--ff-only', 'origin', branch], clone, { LC_ALL: 'C' });
        if (result.code !== 0) {
          const cause = result.stderr.replace(/^hint:.*$/gm, '').trim();
          if (/not possible to fast-forward|divergent branches/i.test(cause)) {
            fail('unavailable', `The local copy has commits that the remote does not have. No files changed. The lawyer must decide what to do.\n${cause}`);
          }
          fail('unavailable', `Cannot update ${repository}.\n${cause}`);
        }
      } else {
        if (present) {
          const { local_changes, commits_to_push } = await this.status(current);
          if (local_changes.length) fail('failed_precondition', 'The requested repository or branch would replace the local copy, so the current repository and branch stay in use. The lawyer must decide what to do with the local changes.');
          if (!current || commits_to_push === null) fail('failed_precondition', 'The requested repository or branch would replace the local copy, so the current repository and branch stay in use. Git cannot check for commits to push. The lawyer must decide how to handle any local work.');
          if (commits_to_push.length) fail('failed_precondition', 'The requested repository or branch would replace the local copy, so the current repository and branch stay in use. The lawyer must decide what to do with the commits to push. artifacts.ArtifactTemplates.push sends them only when the lawyer asks.');
        }
        fs.mkdirSync(home, { recursive: true });
        const temp = fs.mkdtempSync(`${clone}-`);
        const next = path.join(temp, 'next');
        const previous = path.join(temp, 'previous');
        try {
          const result = await git(['clone', '--quiet', '--branch', branch, '--', repository, next], home);
          if (result.code !== 0) fail('unavailable', `Cannot clone branch "${branch}" of ${repository}. The bundled templates stay available.\n${result.stderr}`);
          if (present) fs.renameSync(clone, previous);
          try {
            fs.renameSync(next, clone);
          } catch (error) {
            if (present) fs.renameSync(previous, clone);
            throw error;
          }
        } finally {
          if (!fs.existsSync(previous) || !fs.existsSync(next)) fs.rmSync(temp, { recursive: true, force: true });
        }
      }
      writeConfig({ repository, branch, last_sync: new Date().toISOString() });
      return this.status();
    },

    /**
     * Enregistre un dossier comme template dans le clone local et le commite. Rien ne part : le push
     * est une action à part, à la demande de l'avocat.
     */
    async save({ name, title, description, intent, from, files: extra = [], readme }) {
      if (!NAME.test(String(name || ''))) fail('invalid_argument', `invalid template name "${name}": lowercase letters, digits and "-".`);
      if (intent !== undefined && !INTENTS.includes(intent)) fail('invalid_argument', `intent is one of ${INTENTS.join(', ')}.`);
      if (!fs.existsSync(path.join(clone, '.git'))) fail('failed_precondition', NO_LOCAL_COPY);
      const target = path.join(clone, name);
      const manifest = path.join(target, 'template.json');
      let previous = null;
      if (fs.existsSync(manifest)) {
        const content = fs.readFileSync(manifest, 'utf8');
        try { previous = JSON.parse(content); } catch {
          fail('failed_precondition', `"${name}/template.json" contains invalid JSON. Correct the file and try again.`);
        }
      }
      const replaced = previous ? 'repository' : readFolder(path.join(bundled, name), 'bundled')?.source ?? null;
      const data = previous ?? { icon: from.icon ?? null, read_first: ['README.md'] };
      data.title = title ?? data.title ?? from.title ?? name;
      data.description = description ?? data.description ?? from.description ?? '';
      data.intent = intent ?? data.intent ?? 'other';
      data.entry = 'index.html';
      fs.mkdirSync(target, { recursive: true });
      fs.copyFileSync(from.page, path.join(target, 'index.html'));
      for (const { published, file } of extra) {
        fs.mkdirSync(path.dirname(path.join(target, published)), { recursive: true });
        fs.copyFileSync(file, path.join(target, published));
      }
      fs.writeFileSync(manifest, `${JSON.stringify(data, null, 2)}\n`);
      if (readme || !fs.existsSync(path.join(target, 'README.md'))) fs.writeFileSync(path.join(target, 'README.md'), readme || `# ${data.title}\n\n${data.description}\n`);
      const gitFailure = (result) => fail('unavailable', `The files are saved in the local copy but are not committed. Git: ${result.stderr || result.stdout}\nCall artifacts.ArtifactTemplates.save again to retry.`);
      const added = await git(['add', '--', name], clone);
      if (added.code !== 0) gitFailure(added);
      const diff = await git(['diff', '--cached', '--quiet', '--', name], clone);
      if (diff.code === 1) {
        const commit = await git(['commit', '-m', `template ${name}`, '--', name], clone);
        if (commit.code !== 0) gitFailure(commit);
      } else if (diff.code !== 0) gitFailure(diff);
      return { ...this.describe(name), replaced, committed: diff.code === 1 };
    },

    async push() {
      const { repository, branch } = config();
      if (!fs.existsSync(path.join(clone, '.git'))) fail('failed_precondition', NO_LOCAL_COPY);
      const origin = (await git(['config', '--get', 'remote.origin.url'], clone)).stdout;
      if (origin !== repository) fail('failed_precondition', 'The local copy uses a different repository. Call artifacts.ArtifactTemplates.sync first.');
      const result = await git(['push', '--porcelain', 'origin', `HEAD:refs/heads/${branch}`], clone, { LC_ALL: 'C' });
      if (result.code !== 0) {
        if (/^!\t.*\[rejected\] \((fetch first|non-fast-forward)\)/m.test(result.stdout)) {
          fail('failed_precondition', 'The remote has commits that the local copy does not have. Nothing was sent. The lawyer must decide what to do.');
        }
        const cause = result.stderr.split('\n').find((line) => line && !line.startsWith('hint:') && !line.startsWith('error: failed to push'));
        const rejection = result.stdout.split('\n').find((line) => line.startsWith('!'));
        fail('unavailable', `Cannot send to ${repository}. Nothing was sent.\n${cause || rejection || 'Git rejected the push.'}`);
      }
      const changes = (await git(['status', '--porcelain'], clone)).stdout;
      const local_changes = changes ? changes.split('\n') : [];
      const update = result.stdout.split('\n').find((line) => line.includes(`:refs/heads/${branch}\t`));
      const pushed = update[0] !== '=';
      const range = update[0] === '*' ? 'HEAD' : update.split('\t')[2];
      const log = pushed ? await git(['log', '--format=%h %cs %s', range, '--'], clone) : null;
      const commits = log?.stdout ? log.stdout.split('\n') : [];
      return { pushed, repository, branch, commits, local_changes, output: result.stdout };
    },
  };
}
