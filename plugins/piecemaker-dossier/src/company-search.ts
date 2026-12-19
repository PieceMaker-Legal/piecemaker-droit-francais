import { partyHistoryOperations } from './party-history.js';
import type { BodaccSearchResult, CompanySearchResult } from './api.js';
import { codeRegistry, nodeCode } from './party-codes.js';
import type { PartySide } from './party-codes.js';
import type { JsonData, KnowledgeNode, KnowledgeSnapshot, KnowledgeUpdateOperation, NodeKind } from './types.js';

type CompanyValidationInput = {
  nodeId: string;
  node: KnowledgeNode | null;
  partySide: PartySide;
  position: string;
  legalForm: string;
  capital?: string;
  maskedCode?: string;
};

type ValueEntity = {
  value: string;
  kind: NodeKind;
  prefix: string;
  relation: string;
};

const PUBLIC_REGISTER_SOURCE = 'Registre national des entreprises';
const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';

function unique(values: string[]): string[] {
  return [...new Set(values.map(clean).filter(Boolean))];
}

export function matchingAddress(nodes: KnowledgeNode[], value: string): KnowledgeNode | undefined {
  const normalize = (address: string) => address.toLowerCase().replace(/[,\s]+/g, ' ').trim();
  const key = normalize(value);
  const matches = nodes.filter((node) => node.kind === 'address' && [node.label, ...node.aliases].some((entry) => normalize(entry) === key));
  return matches.length === 1 ? matches[0] : undefined;
}

export function buildCompanyValidationOperations(result: CompanySearchResult, input: CompanyValidationInput, graph: KnowledgeSnapshot, history?: BodaccSearchResult | null): KnowledgeUpdateOperation[] {
  const fields = result.fields;
  const legalForm = clean(fields.legalForm) || /^([A-Z][A-Z0-9.-]{1,9})\s*·/.exec(result.summary)?.[1] || input.legalForm;
  const legalName = clean(fields.legalName) || clean(result.name);
  const currentLabel = clean(input.node?.label);
  const aliases = unique([legalName.replace(/\s+\([^()]*\)$/, ''), ...(input.node?.aliases || []), currentLabel, clean(result.name)]).filter((value) => value !== legalName);
  const companyId = input.nodeId;
  const companyCode = input.node ? nodeCode(input.node) : '';
  const usedCodes = codeRegistry([
    ...graph.nodes.map((node) => nodeCode(node)),
    ...graph.mappings.map((mapping) => clean(mapping.masked)),
    ...(graph.reservedCodes || []),
    companyCode,
  ]);
  const operations: KnowledgeUpdateOperation[] = [];
  const references = new Map<string, string>();
  const fieldOperations: Array<{ entity: ValueEntity; nodeId: string }> = [];
  const addValueEntity = (entity: ValueEntity): string => {
    const value = clean(entity.value);
    if (!value) return '';
    const key = `${entity.kind}:${value}`;
    const cached = references.get(key);
    if (cached) return cached;
    const address = entity.kind === 'address' ? matchingAddress(graph.nodes, value) : undefined;
    const mapping = graph.mappings.find((entry) => entry.real === value && graph.nodes.some((node) => node.id === entry.nodeId && node.kind === entity.kind));
    const existingId = address?.id || mapping?.nodeId;
    const code = address ? nodeCode(address) : mapping?.masked || usedCodes.next(entity.prefix);
    const nodeId = existingId || `entity:${code}`;
    if (!existingId) {
      operations.push({ op: 'upsertNode', node: { id: nodeId, kind: entity.kind, label: value, aliases: [], data: { code, source: 'registre-public' } } });
    }
    if (!mapping && code) operations.push({ op: 'upsertMapping', mapping: { nodeId, real: value, masked: code, data: { source: 'registre-public' } } });
    references.set(key, nodeId);
    return nodeId;
  };
  for (const entity of [
    { value: fields.siren, kind: 'siren' as const, prefix: 'SIREN', relation: 'SIREN' },
    { value: fields.siret, kind: 'other' as const, prefix: 'SIRET', relation: 'SIRET' },
    { value: fields.vat, kind: 'other' as const, prefix: 'TVA', relation: 'TVA' },
    { value: fields.address, kind: 'address' as const, prefix: 'ADRESSE', relation: 'adresse' },
    { value: fields.source || result.url, kind: 'url' as const, prefix: 'URL', relation: 'URL' },
  ]) {
    const nodeId = addValueEntity(entity);
    if (nodeId) fieldOperations.push({ entity, nodeId });
  }
  const companyData: JsonData = {
    ...(input.node?.data || {}),
    partySide: input.partySide || null,
    position: input.partySide === 'client' || input.partySide === 'adversaire' ? clean(input.position) || null : null,
    legalForm: legalForm || null,
    capital: input.node?.data.capitalDate ? input.node.data.capital : fields.capital || input.capital || input.node?.data.capital || null,
    registrePublic: {
      provider: 'registre-public.com',
      status: fields.status,
      legalForm: fields.legalForm,
      legalFormCode: fields.legalFormCode,
      naf: fields.naf,
      creationDate: fields.creationDate,
      category: fields.category,
      capital: fields.capital || null,
      source: fields.source || result.url,
      finances: fields.finances,
    },
  };
  operations.push({ op: 'upsertNode', node: { id: companyId, kind: 'company', label: legalName, aliases, data: companyData } });
  for (const real of unique([legalName, ...aliases])) if (companyCode) operations.push({ op: 'upsertMapping', mapping: { nodeId: companyId, real, masked: companyCode } });
  for (const { entity, nodeId } of fieldOperations) {
    if (['SIREN', 'SIRET', 'TVA', 'adresse'].includes(entity.relation)) {
      for (const link of graph.links.filter((entry) => entry.fromNodeId === input.nodeId && entry.relation.toLocaleLowerCase() === entity.relation.toLocaleLowerCase() && entry.toNodeId !== nodeId)) operations.push({ op: 'unlink', link: { fromNodeId: companyId, toNodeId: link.toNodeId, relation: link.relation } });
    }
    operations.push({ op: 'link', link: { fromNodeId: companyId, toNodeId: nodeId, relation: entity.relation, data: { source: 'registre-public' } } });
    operations.push({ op: 'cite', citation: { fromNodeId: companyId, toNodeId: nodeId, relation: entity.relation, texte: entity.value, source: PUBLIC_REGISTER_SOURCE } });
  }
  for (const director of fields.directors) {
    const nodeId = addValueEntity({ value: director.name, kind: 'person', prefix: 'PERSONNE_PHYSIQUE', relation: 'dirigeant' });
    if (!nodeId) continue;
    const previous = graph.links.find((link) => link.fromNodeId === companyId && link.toNodeId === nodeId && link.relation.toLowerCase() === 'dirigeant');
    const data = { ...previous?.data, role: director.role, source: 'registre-public', ...(director.startDate && { startDate: director.startDate }) };
    operations.push({ op: 'link', link: { fromNodeId: companyId, toNodeId: nodeId, relation: previous?.relation || 'dirigeant', data } });
    operations.push({ op: 'cite', citation: { fromNodeId: companyId, toNodeId: nodeId, relation: 'dirigeant', texte: director.name, source: PUBLIC_REGISTER_SOURCE } });
  }
  if (history === null) companyData.historique = { consulteLe: new Date().toISOString(), bodaccDisponible: false, avertissements: ['Recherche judiciaire indisponible. Relancez la recherche.'] };
  mapDirectorDates(graph, operations);
  const mapped = new Set(operations.flatMap((operation) => operation.op === 'upsertMapping' ? [operation.mapping.real] : []));
  const archive = partyHistoryOperations(graph, { id: companyId, kind: 'company', label: legalName, aliases, data: companyData }, history || null, result);
  operations.push(...archive.filter((operation) => operation.op !== 'upsertMapping' || !mapped.has(operation.mapping.real)));
  operations.push({ op: 'syncPartyCode', nodeId: companyId, customCode: input.maskedCode });
  return operations;
}

export function mapDirectorDates(graph: KnowledgeSnapshot, operations: KnowledgeUpdateOperation[]): void {
  const dates = new Set(operations.flatMap((op) => op.op === 'link' && op.link.relation.toLowerCase() === 'dirigeant' ? [clean(op.link.data?.startDate)] : []).filter(Boolean));
  if (!dates.size) return;
  const codes = codeRegistry([...graph.nodes.map(nodeCode), ...graph.mappings.map((entry) => entry.masked), ...(graph.reservedCodes || [])]);
  for (const date of dates) {
    const values = [date, date.split('-').reverse().join('/')].filter((value) => !graph.mappings.some((entry) => entry.real === value));
    if (!values.length) continue;
    const code = codes.next('DATE_MANDAT');
    const nodeId = `entity:${code}`;
    operations.push({ op: 'upsertNode', node: { id: nodeId, kind: 'other', label: values[0], aliases: values.slice(1), data: { code } } });
    for (const real of values) operations.push({ op: 'upsertMapping', mapping: { nodeId, real, masked: code } });
  }
}
