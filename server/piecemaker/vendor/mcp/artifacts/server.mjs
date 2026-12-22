#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { LIMITS, openStore } from '../features/store.mjs';
import { queryResult, runPmScript, unknownListCursor, unknownQueryCursor, writeFailure } from '../features/server.mjs';
import { applyEdits, CUSTOM_VIEW_ID, idOf, isCustomView, isText, ID_PATTERN, openArtifacts, required, sourceFile, urlOf } from './artifacts.mjs';
import { openTemplates } from './templates.mjs';
import { artifactToolContracts, SKILL } from './contracts.mjs';
import { openArtifactReviews } from './reviews.mjs';
import { runPython } from './python.mjs';

/** Le skill interne qui dit comment faire un artifact : renvoyé par quickstart et par toute création. */
export { SKILL };
const INLINE_TEXT_BYTES = 64 * 1024;
const OWNER = ID_PATTERN;
const casePathHint = ' Give a path inside the case folder.';
const artifactListHint = ' Call artifacts.Artifact.list to see the artifact links.';
const STORE_OPTIONS = { base: ['.piecemaker', 'artifacts'], namePattern: OWNER, views: false, checkListCursor: true, dataTool: 'artifacts.ArtifactData' };

const text = (value, isError = false) => ({ content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }], isError });
const displayNotConfirmed = (url) => text(`not_confirmed: The PieceMaker app did not confirm the display of ${url}. No app window is open on this case. Ask the lawyer to open the case in the app. Then call again.`, true);
function failure(error) {
  const message = error.code === 'invalid_argument'
    ? `Invalid arguments. ${/^(file_path|path|url):/.test(error.message) ? error.message : error.message.charAt(0).toUpperCase() + error.message.slice(1)}`
    : `${error.code ? `${error.code}: ` : ''}${error.message}`;
  return text([message, ...(error.details ? [JSON.stringify(error.details)] : [])].join('\n'), true);
}

function header(meta, extra = [], version = meta.version) {
  return [
    `Artifact ${meta.url} — ${meta.title}`,
    `version ${version} of ${meta.versions}${version === meta.version ? '' : ` (live version: ${meta.version})`} · updated ${meta.updated_at}${meta.pinned ? ' · pinned' : ''}${meta.type ? ` · from ${meta.type}` : ''}`,
    ...extra,
  ].join('\n');
}

function documentData(root, { data, file_path }) {
  const invalid = (message) => { throw Object.assign(new Error(message), { code: 'invalid_argument' }); };
  if (file_path === undefined) {
    if (data === undefined) invalid('data: required. Pass data or file_path.');
    return data;
  }
  if (data !== undefined) invalid('file_path: pass data or file_path, not both.');
  let fields;
  try {
    fields = JSON.parse(fs.readFileSync(sourceFile(root, file_path), 'utf8'));
  } catch (error) {
    if (error instanceof SyntaxError) invalid('file_path: invalid JSON.');
    if (error.code === 'permission_denied') invalid('file_path: the path is outside the case folder.' + casePathHint);
    if (error.code === 'not_found') invalid('file_path: the path does not exist or is not a file. Give a file path relative to the case folder.');
    if (error.code === 'invalid_argument') invalid('file_path: the file is a symbolic link. Give the path to the file.');
    invalid('file_path: cannot read the file.');
  }
  if (!fields || typeof fields !== 'object' || Array.isArray(fields)) invalid('file_path: expected a JSON object.');
  return fields;
}

export function createServer({ root = process.cwd(), pm = runPmScript, templates = openTemplates(), python = runPython } = {}) {
  const server = new McpServer({ name: 'artifacts', version: '0.1.0' });
  const artifacts = openArtifacts(root);
  const store = openStore(root, STORE_OPTIONS);
  const comments = openArtifactReviews(root);
  const caseArgs = (args) => [...args, '--dossier', root];
  const existing = (url) => { const id = idOf(url); artifacts.load(id); return id; };

  function readFirst(template) {
    return [
      ...template.read_first.map((relative) => `\n## Read first: ${relative}\n\n${templates.read(template.type_url, relative)}`),
      ...(template.references.length ? ['\n## References (read when the README points to them)\n', ...template.references.map((relative) => `- Call artifacts.ArtifactTemplates.read with {"type_url": "${template.type_url}", "path": ${JSON.stringify(relative)}}.`)] : []),
      ...(template.scripts.length ? ['\n## Scripts (run in the PieceMaker Python environment)\n', ...template.scripts.map((script) => `- ${script.name}${script.args.length ? ` (${script.args.join(' ')})` : ''}: ${script.description} → Call artifacts.ArtifactTemplates.run with {"type_url": "${template.type_url}", "script": "${script.name}", "args": ${JSON.stringify(script.args)}}.`)] : []),
    ].join('\n');
  }

  async function createFromTemplate({ type_url: typeUrl, title, description, icon, label, pin, file_path: filePath, files, edits }) {
    const template = templates.get(typeUrl);
    let page = fs.readFileSync(templates.entryFile(typeUrl), 'utf8');
    let source;
    if (filePath) {
      source = sourceFile(root, filePath);
      page = applyEdits(fs.readFileSync(source, 'utf8'), edits);
    }
    // Les fichiers du template passent par le dossier temporaire, seule source admise hors du dossier.
    const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'pm-template-'));
    const copied = Object.fromEntries(templates.files(template).map((relative) => {
      const copy = path.join(staging, relative);
      fs.mkdirSync(path.dirname(copy), { recursive: true });
      fs.copyFileSync(templates.fileOf(template, relative), copy);
      return [relative, copy];
    }));
    const result = artifacts.publish({ page, files: { ...copied, ...(files ?? {}) }, title: title || template.title, description, icon: icon ?? template.icon, label, pin, type: template.type_url, capabilities: template.capabilities, sourcePath: filePath });
    fs.rmSync(staging, { recursive: true, force: true });
    if (source && edits?.length) fs.writeFileSync(source, page);
    const filled = template.data_files.length > 0 && template.data_files.every((name) => files?.[name] != null);
    const filePaths = template.data_files.map((name) => `${JSON.stringify(name)}: "<path of your file>"`).join(', ');
    return [
      header(result, [`created from ${template.type_url}`]),
      filled ? null : filePaths
        ? `\nTo fill it, replace only the data files (${template.data_files.join(', ')}). The page does not change.
1. Follow "Read first" below to make the data files.
2. Call artifacts.Artifact.publish with {"url": "${result.url}", "files": {${filePaths}}}.`
        : `\nTo fill it:
1. Call artifacts.Artifact.read with {"url": "${result.url}"} to get the page.
2. Write your version as an .html file in the case folder.
3. Call artifacts.Artifact.publish with {"url": "${result.url}", "file_path": "<path of your file>"}.`,
      `Follow the skill ${SKILL}.`,
      readFirst(filled ? { ...template, read_first: [] } : template),
    ].filter((line) => line !== null).join('\n');
  }

  server.registerTool('Artifact', artifactToolContracts.Artifact, async (input) => {
    const action = input.action ?? 'publish';
    try {
      if (action === 'quickstart') {
        const intent = required(input.intent, 'intent', action);
        const matching = templates.list({ intent });
        return text([
          `# Quickstart: ${intent}`,
          `Follow the skill ${SKILL}. It gives the page rules (title, colors, light and dark themes, phone width, no outside data) and the design steps.`,
          matching.length ? '\n## Start from a template\n' : '\n## No template for this intent\n\nWrite one .html page in the case folder. Then call artifacts.Artifact.publish with {"file_path": "<path of the page>"}.',
          ...matching.map((template) => `- ${template.type_url} (template title: ${JSON.stringify(template.title)}; description: ${JSON.stringify(template.description)}). Call artifacts.Artifact.publish with {"type_url": "${template.type_url}"}.`),
          '\nTo see all the templates, call artifacts.ArtifactTemplates.list.',
        ].join('\n'));
      }
      if (action === 'list') {
        if (['files', 'versions', 'assets'].includes(input.scope) && !input.url) {
          return text(`Invalid arguments. url: ${input.url === undefined ? 'required string' : 'must not be empty'}. Scopes files, versions and assets need url.`, true);
        }
        if (input.scope === 'types') return text(templates.list({}));
        return text(artifacts.list({ scope: input.scope, limit: input.limit, url: input.url, type: input.type }));
      }
      if (action === 'read') {
        const result = artifacts.read({ url: required(input.url, 'url', action), path: input.path, ver: input.ver });
        const size = fs.statSync(result.file).size;
        const extra = [`file: ${result.path} (version ${result.version}${result.label ? `, label ${JSON.stringify(result.label)}` : ''}, ${result.type}, ${size} bytes)`];
        if (result.files) extra.push(`files: ${result.files}`);
        if (result.meta.format === 'docx') {
          extra.push('This artifact shows the .docx file in the case folder as it is. To read or change its text, use the docx-cli skill on the file named above.');
        }
        if (!isText(result.type)) return text(header(result.meta, extra, result.version));
        const body = fs.readFileSync(result.file, 'utf8');
        return text([header(result.meta, extra, result.version), '', size > INLINE_TEXT_BYTES && result.path !== 'index.html' ? `(${size} bytes: too large to display. Read the file at ${path.relative(root, result.file)}.)` : body].join('\n'));
      }
      if (action === 'delete') return text(artifacts.remove({ url: required(input.url, 'url', action), path: input.path }));
      if (action === 'pin' || action === 'unpin') return text(artifacts.pin(required(input.url, 'url', action), action === 'pin'));
      if (action === 'open') {
        const id = existing(required(input.url, 'url', action));
        const url = urlOf(id);
        if (isCustomView(artifacts.load(id))) return text(`Shown in the "Agent" panel ("Vue personnalisée"): ${url}.`);
        const result = await pm(caseArgs(['tab', 'afficher', 'artifacts', id]), root);
        if (result.code !== 0) return displayNotConfirmed(url);
        return text(`Shown in the Artifacts tab: ${url}.`);
      }
      const customView = action === 'save_view';
      if (customView) {
        const parameters = Object.keys(artifactToolContracts.Artifact.actions.save_view.inputSchema);
        const unknown = Object.keys(input).filter(key => key !== 'action' && !parameters.includes(key));
        if (unknown.length) return text(`Invalid arguments. Unknown parameter: ${unknown.join(', ')}. Parameters: ${parameters.join(', ')}.`, true);
        if (!input.file_path) return text(`Invalid arguments. file_path: ${input.file_path === undefined ? 'required string' : 'must not be empty'}.`, true);
        if (!/\.html$/i.test(input.file_path)) return text('Invalid arguments. file_path: must be an .html page.', true);
      }
      // publish
      if (action === 'publish' && input.url !== undefined && input.icon !== undefined) {
        return text('Invalid arguments. icon: set only on the first publish. Remove it.', true);
      }
      if (input.asset) {
        const url = required(input.url, 'url', 'publish with asset');
        const sources = input.file_paths ?? [required(input.file_path, 'file_path', 'publish with asset')];
        return text(sources.map((source) => { try { return { file: source, ...artifacts.uploadAsset(url, source) }; } catch (error) { return { file: source, error: error.message }; } }));
      }
      if (input.file_path && /\.docx$/i.test(input.file_path)) {
        const rejected = ['label', 'url', 'edits', 'files', 'type_url', 'capabilities', 'force'].filter((key) => input[key] !== undefined);
        if (rejected.length) {
          throw Object.assign(new Error(`A .docx file_path takes only title, description, icon and pin. Remove: ${rejected.join(', ')}.`), { code: 'invalid_argument' });
        }
        const result = artifacts.publishDocument({ filePath: input.file_path, title: input.title, description: input.description, icon: input.icon, pin: input.pin });
        const lines = [`Word document: ${result.published_files[0]}`];
        if (!result.created) lines.push('This .docx file is already published. A Word artifact shows the file as it is: edit the file to change it.');
        return text(header(result, lines));
      }
      if (input.type_url && !input.url) return text(await createFromTemplate(input));
      if (!customView && input.url && idOf(input.url) === CUSTOM_VIEW_ID) {
        throw Object.assign(new Error('Use Artifact save_view to edit the project view.'), { code: 'invalid_argument' });
      }
      let page;
      let source;
      if (input.file_path) {
        source = sourceFile(root, input.file_path);
        if (!/\.html?$/i.test(source)) throw Object.assign(new Error('file_path: must be an .html page or a .docx document.'), { code: 'invalid_argument' });
        page = applyEdits(fs.readFileSync(source, 'utf8'), input.edits);
      } else if (input.edits) {
        throw Object.assign(new Error('edits need file_path.'), { code: 'invalid_argument' });
      } else if (!input.url) {
        return text('Invalid arguments. A first publish needs file_path or type_url.', true);
      }
      const result = artifacts.publish({ url: input.url, customView, page, files: input.files, title: input.title, description: input.description, icon: input.icon, label: input.label, capabilities: input.capabilities, pin: input.pin, force: input.force, sourcePath: input.file_path });
      if (source && input.edits?.length) fs.writeFileSync(source, page);
      if (customView) return text(header(result, ['Preview: Agent › Vue personnalisée']));
      return text([header(result, [`published: ${result.published_files.join(', ')}`]), result.created ? `\nShown in the Artifacts tab. Give the lawyer the link ${result.url}.` : '\nThe Artifacts tab shows the new version.'].join('\n'));
    } catch (error) {
      if (['read', 'list', 'publish', 'save_view', 'delete', 'open', 'pin', 'unpin'].includes(action) && error.code === 'not_found' && error.message.startsWith('No artifact found at ')) {
        if (['open', 'pin', 'unpin'].includes(action) && idOf(input.url) === CUSTOM_VIEW_ID) {
          error.message = 'The custom view does not exist yet.';
          if (action !== 'unpin') error.message += ' If the lawyer asks for one, create it with artifacts.Artifact.save_view.';
        } else if (action === 'read' && input.url === urlOf(CUSTOM_VIEW_ID)) {
          error.message = 'the custom view is empty. Call artifacts.Artifact.save_view to create it.';
        } else {
          error.message += artifactListHint;
        }
      }
      if (action === 'publish' || action === 'save_view') {
        if (error.code === 'not_found') {
          if (error.message.endsWith('does not exist or is not a file.')) error.message += ' file_path is relative to the case folder.';
        }
        if (error.code === 'permission_denied' && error.message.endsWith('is outside the case folder.')) {
          error.message += casePathHint;
        }
        if (error.code === 'invalid_argument') {
          if (error.message.includes('old_str is absent from the file.')) error.message += ' Read file_path and copy old_str exactly.';
          if (error.message.includes('it must occur exactly once.')) error.message += ' Add more context to old_str so it is unique.';
        }
      }
      return failure(error);
    }
  });

  const docPath = (collection, docId) => `${collection}/${docId}`;

  server.registerTool('ArtifactData', artifactToolContracts.ArtifactData, async (input) => {
    const { action, collection } = input;
    const options = input.if_version === undefined ? {} : { if_version: input.if_version };
    try {
      const owner = existing(input.url);
      if (action === 'batch') return text(await store.batch(owner, required(input.writes, 'writes', action).map(({ collection: folder, doc_id: docId, ...write }) => ({ ...write, path: docPath(folder, docId) }))));
      required(collection, 'collection', action);
      if (action === 'list') return text(store.list(owner, collection, input.query));
      if (action === 'query') return queryResult(store.query(owner, collection, input.query));
      const target = docPath(collection, required(input.doc_id, 'doc_id', action));
      switch (action) {
        case 'get': return text(store.get(owner, target));
        case 'set': return text(await store.set(owner, target, documentData(root, input), { ...options, returnDocument: true }));
        case 'update': return text(await store.update(owner, target, documentData(root, input), options));
        case 'str_replace': return text(await store.strReplace(owner, target, required(input.field, 'field', action), required(input.old_str, 'old_str', action), input.new_str ?? required(undefined, 'new_str', action), { ...options, replace_all: input.replace_all }));
        default: return text(await store.delete(owner, target, options));
      }
    } catch (error) {
      if (action === 'list' && error.code === 'unknown_cursor') return text(unknownListCursor, true);
      if (action === 'query' && error.code === 'unknown_cursor') return text(unknownQueryCursor, true);
      if (error.code === 'not_found') {
        if (error.message.startsWith('No artifact found at ')) error.message += artifactListHint;
        else if (action === 'get') error.message += ` To see the documents, call artifacts.ArtifactData.list with {"url": "${input.url}", "collection": "${collection}"}.`;
      }
      if (!['get', 'list', 'query'].includes(action)) return writeFailure(error, STORE_OPTIONS.dataTool);
      return failure(error);
    }
  });

  server.registerTool('ArtifactComments', artifactToolContracts.ArtifactComments, async ({ action, url, thread_id: threadId, text: answer, ver }) => {
    try {
      const id = existing(url);
      const missingThread = (threads) => {
        if (!threads.length) return text(`Comment thread "${threadId}" not found in ${urlOf(id)}. This artifact has no comment threads.`, true);
        return text(`Comment thread "${threadId}" not found in ${urlOf(id)}. Call artifacts.ArtifactComments.read with only url to see the thread ids.`, true);
      };
      if (action === 'read') {
        const threads = await comments.read(id);
        if (threadId === undefined) return text(threads);
        const thread = threads.find(item => item.id === threadId);
        if (thread) return text([thread]);
        return missingThread(threads);
      }
      if (action === 'annotate') {
        const meta = artifacts.load(id);
        if (meta.document || isCustomView(meta)) return text('This artifact has no comments pane. Call artifacts.Artifact.open to show it.', true);
        const page = artifacts.read({ url: id, ver });
        const result = await pm(caseArgs(['tab', 'afficher', 'artifacts', `${id}@v${page.version}`]), root);
        if (result.code !== 0) return displayNotConfirmed(urlOf(id));
        return text(`Comments pane opened for ${urlOf(id)} (version ${page.version}). After the lawyer comments, call artifacts.ArtifactComments.read to read the feedback.`);
      }
      required(threadId, 'thread_id', action);
      if (action === 'reply') {
        required(answer, 'text', action);
        if (!answer.trim()) return text('Invalid arguments. text: must contain a character that is not a space, tab or line break.', true);
        if (Buffer.byteLength(answer) > LIMITS.reply) return text(`Invalid arguments. text: must be at most ${LIMITS.reply} bytes.`, true);
      }
      try {
        if (action === 'reply') return text(await comments.reply(id, threadId, answer));
        return text(await comments.resolve(id, threadId));
      } catch (error) {
        if (error.code === 'not_found') return missingThread(await comments.read(id));
        throw error;
      }
    } catch (error) {
      if (error.code === 'not_found' && error.message.startsWith('No artifact found at ')) error.message += artifactListHint;
      return failure(error);
    }
  });

  server.registerTool('ArtifactTemplates', artifactToolContracts.ArtifactTemplates, async (input) => {
    try {
      switch (input.action) {
        case 'list': return text(templates.list({ intent: input.intent, query: input.query }));
        case 'read':
          if (!input.type_url) return text(`Invalid arguments. type_url: ${input.type_url === undefined ? 'required string' : 'must not be empty'}.`, true);
          if (input.path === '') return text('Invalid arguments. path: must not be empty.', true);
          return text(templates.read(input.type_url, input.path));
        case 'run': {
          if (!input.script) return text(`Invalid arguments. script: ${input.script === undefined ? 'required string' : 'must not be empty'}.`, true);
          if (input.type_url === '') return text('Invalid arguments. type_url: must not be empty.', true);
          if (input.url === '') return text('Invalid arguments. url: must not be empty.', true);
          if (!input.type_url && !input.url) return text('Invalid arguments. Give type_url or url.', true);
          const typeUrl = input.type_url || artifacts.load(existing(input.url)).type;
          if (!typeUrl) return text('This artifact has no template. Give type_url.', true);
          const script = templates.script(typeUrl, input.script);
          const out = path.join(root, 'Artifacts', script.template.name);
          fs.mkdirSync(out, { recursive: true });
          const result = await python(script.path, input.args ?? [], {
            cwd: root,
            env: { PIECEMAKER_CASE: root, PIECEMAKER_TEMPLATE_DIR: script.template.folder, PIECEMAKER_ARTIFACT_OUT: out, ...(input.url ? { PIECEMAKER_ARTIFACT_URL: urlOf(idOf(input.url)) } : {}) },
          });
          const report = [`script ${script.name} of ${script.template.type_url} → exit code ${result.code} (python: ${result.python})`, `output folder: ${path.relative(root, out)}`, result.stdout.trim(), result.stderr.trim() && `stderr:\n${result.stderr.trim()}`].filter(Boolean).join('\n');
          return text(report, result.code !== 0);
        }
        case 'status': return text(await templates.status());
        case 'sync': return text(await templates.sync({ repository: input.repository, branch: input.branch }));
        case 'push': {
          const key = Object.keys(input).find((key) => key !== 'action');
          if (key) return text(`Invalid arguments. Unknown parameter: ${key}. This tool takes no parameters. Call it with {}.`, true);
          return text(await templates.push());
        }
        default: {
          const schema = artifactToolContracts.ArtifactTemplates.actions.save.inputSchema;
          for (const [key, field] of Object.entries(schema)) {
            const result = field.safeParse(input[key]);
            if (!result.success) {
              const reason = input[key] === undefined ? 'required string' : result.error.issues[0].message;
              return text(`Invalid arguments. ${key}: ${reason.replace(/\.$/, '')}.`, true);
            }
          }
          for (const key of Object.keys(input)) {
            if (key !== 'action' && !Object.hasOwn(schema, key)) return text(`Invalid arguments. Unknown parameter: ${key}. Parameters: ${Object.keys(schema).join(', ')}.`, true);
          }
          const id = existing(input.url);
          const meta = artifacts.load(id);
          if (meta.document) return text(`"${meta.document}" is a document. Only a page can become a template. Call artifacts.Artifact.list to find an HTML page.`, true);
          const current = meta.versions.at(-1);
          const folder = artifacts.versionFolder(id, current.version);
          return text(await templates.save({
            ...input,
            from: { page: path.join(folder, 'index.html'), title: meta.title, description: meta.description, icon: meta.icon },
            files: current.files.map((published) => ({ published, file: path.join(folder, published) })),
          }));
        }
      }
    } catch (error) {
      return failure(error);
    }
  });

  return server;
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) await createServer().connect(new StdioServerTransport());
