import { z } from 'zod';
import type { Tool } from '@modelcontextprotocol/sdk/types.js';

import herisson from '../../piecemaker/vendor/piecemaker-plugin/herisson.json' with { type: 'json' };

import { catalogue } from './catalogue.js';
import type { Operation, OperationClassification } from './catalogue.js';
import { getProfileOperations, resolveOperation } from './profiles.js';
import type { ExecutionProfile } from './profiles.js';

export const DEFAULT_SEARCH_LIMIT = 5;
export const MAX_SEARCH_LIMIT = 8;
export const MAX_DESCRIBE_OPERATIONS = 3;

export type OperationInputSchema = Tool['inputSchema'];

type RelayToolContract = [description: string, fields: Record<string, z.ZodType>];
type CompositeToolContract = { description: string; inputSchema: Record<string, z.ZodType> };
type LegalToolContract = { description: string; inputSchema: Record<string, unknown> };
type FeatureCatalogueEntry = { nom: string; keywords?: string; commandes: readonly { nom: string; role?: string; keywords?: string }[] };

export type DiscoveryEntry = {
  id: string;
  description: string;
  classification: OperationClassification;
};

export type DiscoverySearchOutcome =
  | { ok: true; results: readonly DiscoveryEntry[]; nextCursor: string | null }
  | { ok: false; message: string };

export type DescribedOperation =
  | {
      operation: string;
      disponible: true;
      description: string;
      classification: OperationClassification;
      inputSchema: OperationInputSchema;
      annotations: ReturnType<typeof operationAnnotations>;
    }
  | { operation: string; disponible: false };

export type DiscoveryDescribeOutcome =
  | { ok: true; operations: readonly DescribedOperation[] }
  | { ok: false; message: string };

const SESSION_KEY_FIELD = z.string().min(1).describe('Clé de session reçue dans le wake ou le premier message.');
const CURSOR_VERSION_PATTERN = /^[0-9a-f]{8}$/;
const INVALID_CURSOR_MESSAGE = 'Curseur invalide : utiliser le next_cursor renvoyé par pm_search.';
const VERSION_MISMATCH_MESSAGE = 'Curseur d’une autre version du catalogue : relancer pm_search sans curseur.';

const featureCatalogue = herisson.catalogue as unknown as readonly FeatureCatalogueEntry[];
const featureCommandRoles = new Map<string, string>();
const keywords = new Map<string, string>();
for (const feature of featureCatalogue) {
  if (feature.nom === 'projects' && feature.keywords) keywords.set('features.Feature.read', feature.keywords);
  for (const command of feature.commandes) {
    if (command.keywords) keywords.set(`features.${feature.nom}.${command.nom}`, command.keywords);
    if (command.role) featureCommandRoles.set(`features.${feature.nom}.${command.nom}`, command.role);
  }
}

function catalogueFingerprint(text: string): string {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export const discoveryCatalogueVersion = catalogueFingerprint(
  catalogue.map((operation) => `${operation.id}\u0000${operation.classification}\u0000${keywords.get(operation.id) ?? ''}`).sort().join('\u0001'),
);

function normalizeText(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

function zodInputSchema(shape: Record<string, z.ZodType>): OperationInputSchema {
  const converted = z.toJSONSchema(z.strictObject(shape), { io: 'input' }) as Record<string, unknown>;
  delete converted.$schema;
  return converted as OperationInputSchema;
}

function compositeShape(operation: Operation): Record<string, z.ZodType> {
  const shape = (operation.contract as CompositeToolContract).inputSchema;
  if (operation.origin.action === 'run' && shape.args instanceof z.ZodObject) return shape.args.shape;
  const fixed = new Set(['action']);
  if (typeof operation.origin.fixedParameters.feature === 'string') fixed.add('name');
  if (typeof operation.origin.fixedParameters.command === 'string') fixed.add('command');
  return Object.fromEntries(Object.entries(shape).filter(([key]) => !fixed.has(key)));
}

export function operationDescription(operation: Operation): string {
  if (operation.id === 'features.Feature.read') return 'Read a feature or a skill reference. For Word drafting, editing, comments, choices and revisions, use name="projects", path="docx-cli/SKILL.md".';
  if (operation.origin.server === 'legifrance') return (operation.contract as LegalToolContract).description;
  if (operation.origin.server === 'fil' || operation.origin.server === 'orchestrateur') {
    return (operation.contract as RelayToolContract)[0];
  }
  if (typeof operation.origin.fixedParameters.feature === 'string' && typeof operation.origin.fixedParameters.command === 'string') {
    return featureCommandRoles.get(operation.id)
      ?? `Commande ${operation.origin.fixedParameters.command} de la feature ${operation.origin.fixedParameters.feature}.`;
  }
  return (operation.contract as CompositeToolContract).description;
}

export function operationInputSchema(operation: Operation): OperationInputSchema {
  if (operation.origin.server === 'legifrance') {
    return { ...(operation.contract as LegalToolContract).inputSchema, type: 'object' };
  }
  if (operation.origin.server === 'fil' || operation.origin.server === 'orchestrateur') {
    return zodInputSchema({ session_key: SESSION_KEY_FIELD, ...(operation.contract as RelayToolContract)[1] });
  }
  return zodInputSchema(compositeShape(operation));
}

export function operationAnnotations(operation: Operation): NonNullable<Tool['annotations']> {
  if (operation.classification === 'read') return { readOnlyHint: true };
  return operation.idempotent ? { destructiveHint: false, idempotentHint: true } : {};
}

function encodeCursor(offset: number): string {
  return Buffer.from(JSON.stringify({ v: discoveryCatalogueVersion, o: offset }), 'utf8').toString('base64url');
}

function decodeCursor(cursor: string): { ok: true; offset: number } | { ok: false; message: string } {
  let payload: unknown;
  try {
    payload = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
  } catch {
    return { ok: false, message: INVALID_CURSOR_MESSAGE };
  }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return { ok: false, message: INVALID_CURSOR_MESSAGE };
  const record = payload as Record<string, unknown>;
  if (typeof record.v !== 'string' || !CURSOR_VERSION_PATTERN.test(record.v)
    || typeof record.o !== 'number' || !Number.isInteger(record.o) || record.o < 0) {
    return { ok: false, message: INVALID_CURSOR_MESSAGE };
  }
  if (record.v !== discoveryCatalogueVersion) return { ok: false, message: VERSION_MISMATCH_MESSAGE };
  return { ok: true, offset: record.o };
}

function asRequest(request: unknown): Record<string, unknown> {
  return request && typeof request === 'object' && !Array.isArray(request) ? request as Record<string, unknown> : {};
}

export function searchOperations(profile: ExecutionProfile, request: unknown): DiscoverySearchOutcome {
  const input = asRequest(request);
  const unknownKey = Object.keys(input).find((key) => key !== 'query' && key !== 'limit' && key !== 'cursor');
  if (unknownKey) return { ok: false, message: `Paramètre inconnu : ${unknownKey}.` };
  if (typeof input.query !== 'string' || !input.query.trim()) {
    return { ok: false, message: 'query : mots recherchés dans les opérations, obligatoire.' };
  }
  const tokens = [...new Set(normalizeText(input.query).split(/[^\p{L}\p{N}]+/u).filter((token) => token))];
  if (tokens.length === 0) return { ok: false, message: 'query : mots recherchés dans les opérations, obligatoire.' };
  let limit = DEFAULT_SEARCH_LIMIT;
  if (input.limit !== undefined) {
    if (typeof input.limit !== 'number' || !Number.isInteger(input.limit) || input.limit < 1 || input.limit > MAX_SEARCH_LIMIT) {
      return { ok: false, message: `limit : nombre entier de 1 à ${MAX_SEARCH_LIMIT}.` };
    }
    limit = input.limit;
  }
  let offset = 0;
  if (input.cursor !== undefined) {
    if (typeof input.cursor !== 'string' || !input.cursor) return { ok: false, message: INVALID_CURSOR_MESSAGE };
    const decoded = decodeCursor(input.cursor);
    if (!decoded.ok) return decoded;
    offset = decoded.offset;
  }
  const scored: { entry: DiscoveryEntry; score: number }[] = [];
  for (const operation of getProfileOperations(profile)) {
    const normalizedId = normalizeText(operation.id);
    const description = operationDescription(operation);
    const terms = normalizeText(keywords.get(operation.id) ?? '');
    const haystack = normalizeText(`${operation.id} ${description} ${terms}`);
    let score = terms.split(' ').includes(tokens.join(' ')) ? 2 : 0;
    let matched = true;
    for (const token of tokens) {
      if (!haystack.includes(token)) {
        matched = false;
        break;
      }
      score += normalizedId.includes(token) ? 2 : 1;
    }
    if (matched) scored.push({ entry: { id: operation.id, description, classification: operation.classification }, score });
  }
  scored.sort((first, second) => second.score - first.score || (first.entry.id < second.entry.id ? -1 : 1));
  return {
    ok: true,
    results: scored.slice(offset, offset + limit).map((item) => item.entry),
    nextCursor: offset + limit < scored.length ? encodeCursor(offset + limit) : null,
  };
}

export function describeOperations(profile: ExecutionProfile, request: unknown): DiscoveryDescribeOutcome {
  const input = asRequest(request);
  const unknownKey = Object.keys(input).find((key) => key !== 'operations');
  if (unknownKey) return { ok: false, message: `Paramètre inconnu : ${unknownKey}.` };
  const ids = input.operations;
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > MAX_DESCRIBE_OPERATIONS) {
    return { ok: false, message: `operations : un à trois identifiants d’opérations, sous forme de tableau.` };
  }
  if (ids.some((id) => typeof id !== 'string' || !id.trim())) {
    return { ok: false, message: 'operations : identifiants d’opérations non vides.' };
  }
  const operations = (ids as string[]).map((id) => {
    const access = resolveOperation(profile, id);
    if (!access.allowed) return { operation: id, disponible: false as const };
    return {
      operation: id,
      disponible: true as const,
      description: operationDescription(access.operation),
      classification: access.classification,
      inputSchema: operationInputSchema(access.operation),
      annotations: operationAnnotations(access.operation),
    };
  });
  return { ok: true, operations };
}
