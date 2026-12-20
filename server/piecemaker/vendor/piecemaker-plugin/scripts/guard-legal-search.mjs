#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { noop, readHookPayload, runHook } from './lib/hook-io.mjs';

const SEARCH_TOOL = /^mcp__.*legifrance.*__Search_/;
const UNIFIED_SEARCH_TOOL = /(?:^|[._])legal\.Search_/;
const COMPACT_TOOL = /(?:^|[._])pm_(?:read|act)$/;
const SEARCH_OPERATION = /^legal\.Search_/;
const AGENT_FILES = [path.join('.claude', 'agents', 'research-maker.md'), path.join('.codex', 'agents', 'research-maker.toml'), path.join('.vibe', 'agents', 'research-maker.toml')];
const RESEARCH_AGENT = /(^|:)research-maker$/;

function researchMakerInstalled(cwd, home) {
  return [home, cwd].filter(Boolean).some((root) => AGENT_FILES.some((file) => fs.existsSync(path.join(root, file))));
}

function searchedOperation(payload) {
  const canonical = String(payload?.canonical_operation || '');
  if (canonical) return canonical;
  const name = String(payload?.tool_name || '');
  if (!COMPACT_TOOL.test(name)) return '';
  const input = payload?.tool_input;
  return input && typeof input === 'object' ? String(input.operation || '') : '';
}

export function searchDecision(payload, { home = os.homedir() } = {}) {
  if (!payload) return null;
  const name = String(payload.tool_name || '');
  const operation = searchedOperation(payload);
  if (!(SEARCH_TOOL.test(name) || UNIFIED_SEARCH_TOOL.test(name) || SEARCH_OPERATION.test(operation))) return null;
  if (RESEARCH_AGENT.test(String(payload.agent_type || ''))) return null;
  if (!researchMakerInstalled(payload.cwd, home)) return null;
  const reason = 'Recherche Légifrance réservée au sous-agent research-maker ; pour examiner tout un point de droit, '
    + 'préparez une tabular review en mode recherche (Feature quickstart intent=review). Déléguez la question, '
    + 'puis relisez chaque source qu’il cite avec consulter_article ou consulter_decision.';
  return {
    hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: reason },
    systemMessage: reason,
  };
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) runHook(async () => searchDecision(await readHookPayload(3000)), { timeoutMs: 5000 }).catch(() => noop());
