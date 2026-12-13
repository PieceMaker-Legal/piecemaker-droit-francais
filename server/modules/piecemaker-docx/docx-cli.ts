import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';

import { recordDocxCreation, runDirectDocxReview } from './docx-review.service.js';
import type { DirectDocxReason, DirectDocxRevision } from './docx-review.service.js';

const directWrites = new Set(['create', 'replace', 'edit', 'insert', 'delete', 'sections']);
const commandsWithActions = new Set(['styles', 'headers', 'footers', 'footnotes', 'endnotes', 'tables', 'images', 'hyperlinks', 'comments', 'lists', 'code', 'equations', 'tasks', 'track-changes', 'raw']);

function changesDocument(args: string[], index: number) {
  if (args.some((arg) => ['--help', '-h', '--dry-run'].includes(arg))) return false;
  if (args[0] === 'validate') return args.includes('--fix');
  if (directWrites.has(args[0])) return true;
  if (!commandsWithActions.has(args[0]) || index < 2) return false;
  const action = args[0] === 'raw' && args[1] === 'part' ? args[2] : args[1];
  return !['list', 'get', 'extract'].includes(action);
}

function trackedDecision(args: string[]) {
  if (args[0] !== 'track-changes' || !['apply', 'accept', 'reject'].includes(args[1])) return;
  const decisions = new Map<string, 'accepted' | 'rejected'>();
  let status: 'accepted' | 'rejected' | undefined;
  for (const arg of args.slice(3)) {
    if (arg === '--accept' || arg === '--reject') status = arg === '--accept' ? 'accepted' : 'rejected';
    else if (arg.startsWith('-')) status = undefined;
    else if (status) for (const handle of arg.split(',')) decisions.set(handle, status);
  }
  return (entry: DirectDocxRevision) => {
    if (args[1] === 'accept') return 'accepted' as const;
    if (args[1] === 'reject') return 'rejected' as const;
    return decisions.get(entry.id) ?? decisions.get(entry.group ?? '');
  };
}

function docxFileArgument(args: string[]) {
  return args.findIndex((arg, index) => index > 0 && arg.toLowerCase().endsWith('.docx') && (args[0] === 'create' || existsSync(path.resolve(arg))));
}

function destination(args: string[]) {
  const output = args.findIndex((arg) => arg === '-o' || arg === '--output' || arg.startsWith('--output='));
  if (output < 0) return;
  const inline = args[output].startsWith('--output=');
  const target = inline ? args[output].slice(9) : args[output + 1];
  if (target) return { output, inline, target };
}

export function docxTarget(args: string[]) {
  const index = docxFileArgument(args);
  if (index < 0) return;
  return changesDocument(args, index) ? destination(args)?.target ?? args[index] : args[index];
}

function execute(binary: string, args: string[], input?: Buffer, inherit = false): Promise<{ code: number; stdout: string; stderr: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, { env: process.env, windowsHide: true, stdio: inherit ? 'inherit' : [input === undefined ? 'inherit' : 'pipe', 'pipe', 'pipe'] });
    let stdout = ''; let stderr = '';
    const timer = setTimeout(() => child.kill('SIGTERM'), 60000);
    child.stdout?.on('data', (chunk) => { stdout += chunk; });
    child.stderr?.on('data', (chunk) => { stderr += chunk; });
    child.on('error', (error) => { clearTimeout(timer); reject(error); });
    child.on('close', (code) => { clearTimeout(timer); resolve({ code: code ?? 1, stdout, stderr }); });
    child.stdin?.on('error', () => {});
    child.stdin?.end(input);
  });
}

export async function runDocxCli(args: string[], binary: string, project: string | null) {
  const index = docxFileArgument(args);
  if (args[0] === '--register-creation') {
    if (project && index === 1) await recordDocxCreation(project, args[index]);
    return { code: 0, stdout: '', stderr: '' };
  }
  if (!project || index < 0 || !changesDocument(args, index)) return execute(binary, args, undefined, true);
  const copy = destination(args);
  const target = copy?.target ?? args[index];
  if (!existsSync(target) && (args[0] === 'create' || copy)) {
    const result = await execute(binary, args, undefined, true);
    if ((result.code === 0 || result.code === 3) && existsSync(target)) await recordDocxCreation(project, target);
    return result;
  }
  const filename = await realpath(path.resolve(target));
  const batchIndex = args.indexOf('--batch');
  let input: Buffer | undefined;
  let reasons: DirectDocxReason[] = [];
  if (batchIndex >= 0) {
    const batch = args[batchIndex + 1];
    if (batch === '-') {
      const chunks: Buffer[] = [];
      for await (const chunk of process.stdin) chunks.push(Buffer.from(chunk));
      input = Buffer.concat(chunks);
    }
    const lines = batch === '-' ? input! : await readFile(batch);
    try { reasons = lines.toString().split(/\r?\n/).filter((line) => line.trim()).map((line) => JSON.parse(line)).filter((entry) => entry && typeof entry === 'object' && typeof entry.reason === 'string'); }
    catch { reasons = []; }
  }
  return runDirectDocxReview(project, filename, {
    reasons,
    decision: copy ? undefined : trackedDecision(args),
    inventory: async (file) => {
      const result = await execute(binary, ['track-changes', 'list', file, '--json']);
      if (result.code) throw new Error('Impossible de lire les révisions Word.');
      return JSON.parse(result.stdout) as DirectDocxRevision[];
    },
    mutate: async (staging) => {
      const command = [...args];
      if (!copy) command[index] = staging;
      else if (copy.inline) command[copy.output] = `--output=${staging}`;
      else command[copy.output + 1] = staging;
      const result = await execute(binary, command, input);
      return { ...result, stdout: result.stdout.split(staging).join(target), stderr: result.stderr.split(staging).join(target) };
    },
  });
}
