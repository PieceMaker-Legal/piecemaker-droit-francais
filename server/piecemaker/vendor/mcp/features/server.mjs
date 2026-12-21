#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { featureNamed, listFeatures, readFeature, readReference, referencePaths } from './catalogue.mjs';
import { LIMITS, openComments, openStore } from './store.mjs';
import { CATALOGUE, commandOf, pmArgv } from '../../piecemaker-plugin/scripts/lib/herisson.mjs';
import { featureToolContracts, INTENTS, intentByFeature } from './contracts.mjs';

export { INTENTS };

export const PM_SCRIPT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'skills', 'Skill-PieceMaker', 'scripts', 'pm.mjs');
const PM_TIMEOUT_MS = 10 * 60 * 1000;
const CHECK_LINES = 40;
const FILE_LINES = 200;
const dataTool = 'features.FeatureData';

export function runPmScript(args, cwd) {
  return new Promise((resolve) => {
    execFile(process.execPath, [PM_SCRIPT, ...args], { cwd, timeout: PM_TIMEOUT_MS, maxBuffer: 16 * 1024 * 1024, windowsHide: true }, (error, stdout, stderr) => {
      resolve({ code: error ? (typeof error.code === 'number' ? error.code : 1) : 0, stdout: String(stdout), stderr: String(stderr || (error && !stdout ? error.message : '')) });
    });
  });
}

export const unknownListCursor = 'Invalid arguments. query.cursor: unknown cursor for this collection. Use next_cursor from the previous result, or omit cursor for the first page.';
export const unknownQueryCursor = 'Invalid arguments. query.cursor: unknown cursor for this collection and filter. Use next_cursor from the previous result with the same where, or omit cursor for the first page.';
const text = (value, isError = false) => ({ content: [{ type: 'text', text: typeof value === 'string' ? value : JSON.stringify(value, null, 2) }], isError });
export const queryResult = ({ documents, next_cursor = null }) => text({ documents, next_cursor });
const failure = (error) => text(`${error.code ? `${error.code}: ` : ''}${error.message}`, true);
const commands = CATALOGUE.flatMap(({ nom, commandes = [] }) => commandes.map((command) => ({
  name: 'features.' + nom + '.' + command.nom,
  readOnly: command.readOnly,
  path: command.pm.join(' '),
  parameters: Object.entries(commandOf(nom, command.nom).parametres),
}))).sort((a, b) => b.path.length - a.path.length);
const paths = commands.map(({ path }) => path.replace(/^dossier index /, 'dossier (?:case-)?index '));
const option = /[ \t]+(--[\w-]+)[ \t]+(?:"([^"\n]*)"|([^\s,;)`"]+))/g;
const instruction = new RegExp(String.raw`(?<!\d[ \t]+)\bpm (${paths.join('|')})(?![\w-])((?:${option.source})*)`, 'g');

function toolNames(output) {
  return output.replace(instruction, (original, path, flags) => {
    const canonical = path.replace(/^dossier case-index /, 'dossier index ');
    const values = [...flags.matchAll(option)];
    for (const command of commands) {
      if (command.path !== canonical) continue;
      const args = {};
      for (const [, flag, quoted, value] of values) {
        const parameter = command.parameters.find(([, spec]) => spec === flag);
        if (parameter) args[parameter[0]] = quoted ?? value;
      }
      if (Object.keys(args).length === values.length) return command.name + (flags ? ' ' + JSON.stringify(args) : '');
    }
    return original;
  });
}

function pmResult({ stdout, stderr, code }) {
  const error = code ? stderr?.replace(/^Usage: pm <outil> <commande>[^]*$/m, '') : stderr;
  const output = [stdout, error].map((part) => String(part || '').trim()).filter(Boolean).join('\n');
  return text(toolNames(output || `exit code ${code}`), code !== 0);
}

function required(value, name, action) {
  if (value === undefined || value === null || value === '') throw Object.assign(new Error(`${action} needs "${name}".`), { code: 'invalid_argument' });
  return value;
}

export function caseFiles(root) {
  const walk = (folder) => fs.readdirSync(path.join(root, folder), { withFileTypes: true })
    .filter((entry) => !entry.name.startsWith('.'))
    .flatMap((entry) => (entry.isDirectory() ? walk(path.join(folder, entry.name)) : entry.isFile() ? [path.join(folder, entry.name)] : []));
  return walk('')
    .map((file) => ({ file, stat: fs.statSync(path.join(root, file)) }))
    .sort((a, b) => Number(b.file.endsWith('.docx')) - Number(a.file.endsWith('.docx')) || a.file.localeCompare(b.file))
    .map(({ file, stat }) => `- ${file} (${Math.ceil(stat.size / 1024)} KiB, ${stat.mtime.toISOString().slice(0, 10)})`);
}

function markReadOnly(call) {
  const name = call.split(' ', 1)[0];
  return commands.some((command) => command.name === name && command.readOnly === true) ? `${call} (read-only)` : call;
}

function featureText(name, root, includeFiles = true) {
  const feature = readFeature(name);
  const files = name === 'projects' && includeFiles ? caseFiles(root) : [];
  return [
    `# Feature ${feature.name} (tab: ${feature.title})`,
    feature.description,
    ...(feature.commands.length ? ['\n## Tools\n', ...feature.commands.map((command) => {
      const parameters = command.parameters.length ? `(${command.parameters.join(', ')})` : '{}';
      const call = `features.${feature.name}.${command.name} ${parameters}`;
      return `- ${markReadOnly(call)}: ${command.role}`;
    })] : []),
    '\n## Read first\n',
    ...referencePaths(feature).map((reference) => `- features.Feature.read ${JSON.stringify({ name, path: reference })}`),
    ...(name === 'projects' && includeFiles ? ['\n## File paths relative to the case folder (features.Feature.open {"name":"projects","file":"<path>"})\n', ...(files.length ? files.slice(0, FILE_LINES) : ['(none)']), ...(files.length > FILE_LINES ? [`… ${files.length - FILE_LINES} more file(s).`] : [])] : []),
  ].join('\n');
}

function openFileError(root, file) {
  const missing = `File not found in the case: ${file}. Give a file path relative to the case folder. Get a path from features.Feature.read with name="projects".`;
  if (path.win32.isAbsolute(file) || file.split(/[\\/]/).includes('..')) return missing;
  try {
    const target = fs.realpathSync(path.resolve(root, file));
    const relative = path.relative(fs.realpathSync(root), target);
    if (path.isAbsolute(relative) || relative.split(path.sep)[0] === '..') return missing;
    const stat = fs.statSync(target);
    if (stat.isDirectory()) return `${file} is a folder. Feature.open cannot open a folder. Give a file path relative to the case folder. Get one from features.Feature.read with name="projects".`;
    return stat.isFile() ? null : missing;
  } catch {
    return missing;
  }
}

export function writeFailure(error, tool) {
  const write = error.writePath ? `${error.writePath}: ` : '';
  if (error.code === 'conflict') return text(`Version conflict. ${write}${error.message}`, true);
  if (error.code === 'permission_denied') return text(`Read-only collection. ${write}${error.message}`, true);
  if (error.code === 'invalid_argument') {
    const field = error.writePath ? `${error.writePath}.` : '';
    if (error.deletePath) return text(`Invalid arguments. ${field}${error.deletePath}: set rejects {"__delete__": true}. Use ${tool}.update to remove a field.`, true);
    const message = error.message
      .replace(/^(data|doc_id|collection|if_version|old_str) /, '$1: ')
      .replace(/^\w+ needs "(\w+)"\.$/, '$1: required.')
      .replace(/^(?=\{"__delete__")/, 'data: ')
      .replace(/^update needs an existing document: /, 'doc_id: ');
    const prefix = /^(data[.:]|if_version:|doc_id:|collection:)/.test(message) ? field : write;
    return text(`Invalid arguments. ${prefix}${message}`, true);
  }
  if (error.code === 'version_target_not_found') return text(write + error.message, true);
  if (write) return failure({ code: error.code, message: write + error.message });
  return failure(error);
}

export function createServer({ root = process.cwd(), pm = runPmScript } = {}) {
  const server = new McpServer({ name: 'features', version: '0.1.0' });
  const store = openStore(root, { checkListCursor: true, dataTool });
  const comments = openComments(root);
  const caseArgs = (args) => [...args, '--dossier', root];

  server.registerTool('Feature', featureToolContracts.Feature, async ({ action, intent, name, path: reference, command, args, file }) => {
    try {
      if (action === 'list') return text(listFeatures());
      if (action === 'quickstart') {
        const feature = INTENTS[required(intent, 'intent', action)];
        if (intent === 'other') {
          return text([
            ...listFeatures().map(({ name, description }) => `${name} (intent: ${intentByFeature.get(name)}) — ${description}`),
            'Call quickstart with the matching intent.',
          ].join('\n'));
        }
        const check = await pm(caseArgs(['check']), root);
        const lines = toolNames(String(check.stdout || check.stderr).trim()).split('\n');
        return text([
          featureText(feature, root, false),
          toolNames('\n## Case state (pm check)\n'),
          ...lines.slice(0, CHECK_LINES), ...(lines.length > CHECK_LINES ? [`… ${lines.length - CHECK_LINES} more line(s). Call features.case.check_case {}.`] : []),
          ...(readFeature(feature).start.length ? [`\n## First calls\n`, ...readFeature(feature).start.map((call, index) => `${index + 1}. ${markReadOnly(call)}`)] : []),
        ].join('\n'));
      }
      required(name, 'name', action);
      if (action === 'read') return text(reference ? readReference(name, reference) : featureText(name, root));
      if (action === 'run') return pmResult(await pm(caseArgs(pmArgv(name, required(command, 'command', action), args ?? {})), root));
      const feature = featureNamed(name);
      if (!feature.volet && file === undefined) return text(`Invalid arguments. file: required for ${name}. Get a path from features.Feature.read with name="projects".`, true);
      if (file !== undefined) {
        const error = openFileError(root, file);
        if (error) return text(error, true);
      }
      const target = file && feature.volet === 'tabular_review' ? ['tabular_review', file] : file ? ['fichier', file] : [feature.volet];
      const { code } = await pm(caseArgs(['tab', 'afficher', ...target]), root);
      const tab = `the ${name} tab (${feature.titre})`;
      const label = file ? `${file} in ${tab}` : tab;
      if (code !== 0) return text(`PieceMaker did not confirm that it opened ${label}. The PieceMaker window may be closed or disconnected. Ask the lawyer to open PieceMaker. Then call again.`, true);
      return text(`Opened ${label}.`);
    } catch (error) {
      return failure(error);
    }
  });

  const docPath = (collection, docId) => `${collection}/${docId}`;

  server.registerTool('FeatureData', featureToolContracts.FeatureData, async (input) => {
    const { action, feature, collection } = input;
    const options = input.if_version === undefined ? {} : { if_version: input.if_version };
    try {
      featureNamed(feature);
      if (action === 'batch') return text(await store.batch(feature, required(input.writes, 'writes', action).map(({ collection: folder, doc_id: docId, ...write }) => ({ ...write, path: docPath(folder, docId) }))));
      required(collection, 'collection', action);
      if (action === 'list') return text(store.list(feature, collection, input.query));
      if (action === 'query') return queryResult(store.query(feature, collection, input.query));
      const target = docPath(collection, required(input.doc_id, 'doc_id', action));
      switch (action) {
        case 'get': return text(store.get(feature, target));
        case 'set': return text(await store.set(feature, target, required(input.data, 'data', action), { ...options, returnDocument: true }));
        case 'update': return text(await store.update(feature, target, required(input.data, 'data', action), options));
        case 'str_replace': return text(await store.strReplace(feature, target, required(input.field, 'field', action), required(input.old_str, 'old_str', action), input.new_str ?? required(undefined, 'new_str', action), { ...options, replace_all: input.replace_all }));
        default: return text(await store.delete(feature, target, options));
      }
    } catch (error) {
      if (!['get', 'list', 'query'].includes(action)) return writeFailure(error, dataTool);
      if (error.code === 'unknown_cursor') {
        if (action === 'query') return text(unknownQueryCursor, true);
        return text(unknownListCursor, true);
      }
      if (action === 'get' && error.code === 'not_found') {
        return text(`Document "${input.doc_id}" not found in collection "${collection}". Call features.FeatureData.list with feature and collection to see the document ids.`, true);
      }
      return failure(error);
    }
  });

  server.registerTool('FeatureComments', featureToolContracts.FeatureComments, async ({ action, feature, thread_id: threadId, text: answer }) => {
    try {
      featureNamed(feature);
      const missingThread = (threads) => {
        if (!threads.length) return text(`Comment thread "${threadId}" not found in feature "${feature}". This feature has no comment threads.`, true);
        return text(`Comment thread "${threadId}" not found in feature "${feature}". Call features.FeatureComments.read with only the feature to see the thread ids.`, true);
      };
      if (action === 'read') {
        const threads = comments.read(feature);
        if (threadId === undefined) return text(threads);
        const thread = threads.find(item => item.id === threadId);
        if (thread) return text([thread]);
        return missingThread(threads);
      }
      required(threadId, 'thread_id', action);
      if (action === 'reply') {
        required(answer, 'text', action);
        if (!answer.trim()) return text('Invalid arguments. text: must contain a character that is not a space, tab or line break.', true);
        if (Buffer.byteLength(answer) > LIMITS.reply) return text(`Invalid arguments. text: must be at most ${LIMITS.reply} bytes.`, true);
      }
      try {
        if (action === 'reply') return text(await comments.reply(feature, threadId, answer));
        return text(await comments.resolve(feature, threadId));
      } catch (error) {
        if (error.code === 'not_found') return missingThread(comments.read(feature));
        throw error;
      }
    } catch (error) {
      return failure(error);
    }
  });

  return server;
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) await createServer().connect(new StdioServerTransport());
