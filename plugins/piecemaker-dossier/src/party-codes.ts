import type { JsonData, KnowledgeMapping, KnowledgeNode, KnowledgeSnapshot, KnowledgeUpdateOperation, NodeKind } from './types.js';

const LEGAL_FORM_TOKENS = new Set([
  'SELARL', 'SELAS', 'SELASU', 'SELAFA', 'SELCA', 'SELCS', 'SEL',
  'SASU', 'SARLU', 'SARL', 'EURL', 'EARL', 'SCOP', 'SCIC', 'GAEC', 'SPFPL',
  'SAS', 'SICAV', 'SCCV', 'SCEA', 'SCPI', 'SPLA', 'SEMOP', 'SCI', 'SCA', 'SCS',
  'SCP', 'SCM', 'SNC', 'GFA', 'GFR', 'GIE', 'SLP', 'SPL', 'SEM', 'SA',
  'EEIG', 'CIC', 'CIO', 'CLG', 'RTM', 'PLC', 'LTD',
  'LLLP', 'PLLC', 'LLC', 'LLP', 'INC', 'CORP', 'LP', 'GP', 'PC', 'PA', 'CO',
  'PARTG', 'GMBH', 'GMBHCOKG', 'KGAA', 'OHG', 'GBR', 'KG', 'AG', 'UG', 'EG', 'EK',
  'SCE', 'SE', 'SAU', 'SLU', 'BV', 'NV', 'SPA', 'SRL', 'SL', 'LDA', 'AB', 'OY',
  'APS', 'AS', 'PTYLTD', 'PVTLTD',
]);

export function isLegalFormCode(code: string): boolean {
  const tokens = code.toUpperCase().replace(/_\d+$/, '').split('_').filter(Boolean);
  return tokens.some((token) => LEGAL_FORM_TOKENS.has(token));
}

export const PROCEDURE_POSITIONS = [
  { value: 'demandeur', label: 'Demandeur' },
  { value: 'defendeur', label: 'Défendeur' },
  { value: 'appelant', label: 'Appelant' },
  { value: 'intime', label: 'Intimé' },
  { value: 'requerant', label: 'Requérant' },
  { value: 'mis_en_cause', label: 'Mis en cause' },
  { value: 'intervenant', label: 'Intervenant' },
  { value: 'autre', label: 'Autre' },
] as const;

export type PartySide = 'client' | 'adversaire' | 'tiers' | '';

export type PartyIdentity = {
  kind: NodeKind;
  legalForm?: string;
  side: PartySide;
  position?: string;
};

export type PartyCodeChange = {
  nodeId: string;
  code: string;
  data: JsonData;
  operations: KnowledgeUpdateOperation[];
};

const clean = (value: unknown): string => typeof value === 'string' ? value.trim() : '';
const entityId = (code: string): string => `entity:${code}`;
export const isPartyCode = (code: string): boolean => /^(CLIENT|ADVERSAIRE)_/.test(code);

export function codeToken(value: unknown, fallback = 'AUTRE'): string {
  return clean(value)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '') || fallback;
}

export function companyFormToken(value: unknown): string {
  const collapsed = clean(value)
    .replace(/\./g, '')
    .replace(/\b(?:[A-Za-z]\s+){2,}[A-Za-z]\b/g, (match) => match.replace(/\s+/g, ''));
  const token = codeToken(collapsed, 'PERSONNE_MORALE');
  return LEGAL_FORM_TOKENS.has(token) ? token : token.split('_').find((part) => LEGAL_FORM_TOKENS.has(part)) || token;
}

export function detectedLegalForm(label: string, data: JsonData = {}): string {
  if (typeof data.legalForm === 'string' && data.legalForm !== 'Personne morale') return data.legalForm.trim();
  return [data.code, label].map(companyFormToken).find(token => LEGAL_FORM_TOKENS.has(token)) || '';
}

export function nodeCode(node: Pick<KnowledgeNode, 'id' | 'data'>): string {
  return clean(node.data.code) || (node.id.startsWith('entity:') ? node.id.slice('entity:'.length) : '');
}

export function nodePosition(node: Pick<KnowledgeNode, 'id' | 'data'>): string {
  const position = clean(node.data.position);
  return position ? PROCEDURE_POSITIONS.find(({ value }) => codeToken(value) === codeToken(position))?.value || position : '';
}

export type CodeRegistry = {
  has(code: string): boolean;
  add(code: string): void;
  next(prefix: string): string;
};

export function codeRegistry(codes: Iterable<string>): CodeRegistry {
  const used = new Set<string>();
  const highest = new Map<string, number>();
  const add = (code: string): void => {
    used.add(code);
    const numbered = /^(.*)_(\d+)$/.exec(code);
    if (numbered) highest.set(numbered[1], Math.max(highest.get(numbered[1]) || 0, Number(numbered[2])));
  };
  for (const code of codes) if (code) add(code);
  return {
    has: (code) => used.has(code),
    add,
    next(prefix) {
      const code = `${prefix}_${String((highest.get(prefix) || 0) + 1).padStart(2, '0')}`;
      add(code);
      return code;
    },
  };
}

function numberedCode(prefix: string, used: CodeRegistry, current: string): string {
  if (current.startsWith(`${prefix}_`) && /^\d+$/.test(current.slice(prefix.length + 1))) return current;
  return used.next(prefix);
}

export function partyCode(identity: PartyIdentity, current: string, used: CodeRegistry, originalCode = ''): string {
  if (identity.side !== 'client' && identity.side !== 'adversaire') {
    if (originalCode && (originalCode === current || !used.has(originalCode))) return originalCode;
    return numberedCode(identity.kind === 'company' ? companyFormToken(identity.legalForm) : 'PERSONNE_PHYSIQUE', used, current);
  }
  const sideToken = identity.side === 'client' ? 'CLIENT' : 'ADVERSAIRE';
  const positionToken = codeToken(identity.position, '');
  const formToken = identity.kind === 'company' ? companyFormToken(identity.legalForm) : 'PERSONNE_PHYSIQUE';
  return numberedCode([sideToken, positionToken, formToken].filter(Boolean).join('_'), used, current);
}

export function partyCodeChange(
  node: Pick<KnowledgeNode, 'id' | 'kind' | 'data'>,
  identity: PartyIdentity,
  nodes: Array<Pick<KnowledgeNode, 'id' | 'data'>>,
  mappings: KnowledgeMapping[],
  reserved: Iterable<string> = [],
  customCode?: string,
): PartyCodeChange {
  const current = nodeCode(node);
  const used = codeRegistry(nodes.filter((entry) => entry.id !== node.id).map((entry) => nodeCode(entry)));
  for (const code of reserved) if (clean(code)) used.add(clean(code));
  for (const mapping of mappings) {
    if (mapping.nodeId !== node.id && clean(mapping.masked)) used.add(clean(mapping.masked));
  }
  const originalCode = clean(node.data.originalCode) || (isPartyCode(current) ? '' : current);
  const code = clean(customCode) || partyCode(identity, current, used, originalCode);
  if (clean(customCode) && code !== current && used.has(code)) throw new Error('Ce code anonymisé est déjà utilisé par une autre entité.');
  const nodeId = code ? entityId(code) : node.id;
  const side = identity.side === 'client' || identity.side === 'adversaire' ? identity.side : identity.side || null;
  const data: JsonData = {
    ...node.data,
    code: code || undefined,
    partySide: side,
    position: identity.side === 'client' || identity.side === 'adversaire' ? clean(identity.position) || null : null,
    originalCode: originalCode || undefined,
  };
  const operations: KnowledgeUpdateOperation[] = nodeId === node.id
    ? []
    : [{ op: 'renameNode', rename: { fromNodeId: node.id, toNodeId: nodeId } }];
  return { nodeId, code, data, operations };
}

export function partyRemovalOperations(
  node: Pick<KnowledgeNode, 'id' | 'kind' | 'label' | 'aliases' | 'data'>,
  graph: Pick<KnowledgeSnapshot, 'nodes' | 'mappings' | 'reservedCodes'>,
): KnowledgeUpdateOperation[] {
  const change = partyCodeChange(
    node,
    { kind: node.kind, legalForm: typeof node.data.legalForm === 'string' ? node.data.legalForm : '', side: '', position: '' },
    graph.nodes,
    graph.mappings,
    graph.reservedCodes,
  );
  const operations: KnowledgeUpdateOperation[] = [...change.operations];
  operations.push({ op: 'upsertNode', node: { id: change.nodeId, kind: node.kind, label: node.label, aliases: node.aliases, data: change.data } });
  for (const real of [node.label, ...node.aliases]) if (change.code) operations.push({ op: 'upsertMapping', mapping: { nodeId: change.nodeId, real, masked: change.code } });
  return operations;
}
