import { DEFAULT_DOCUMENT_TYPES, documentTypeNames, iconSvg } from './document-types.js';
import type { DocumentType } from './document-types.js';
import { NODE_KINDS } from './types.js';
import { detectedLegalForm, nodePosition } from './party-codes.js';
import type { KnowledgeNode, KnowledgeSnapshot, NodeKind } from './types.js';
import type { CompanySearchResult, ScanJob } from './api.js';
import { ficheLinks } from './okf.js';
import type { OkfIndex, PendingProposals } from './okf.js';

export type Tab = 'general' | 'chronology' | 'graph';
export type BodaccScanState = {
  status: 'idle' | 'loading' | 'error';
  error?: string;
  companySearchStatus?: 'idle' | 'loading' | 'loaded' | 'error';
  companySearchResults?: CompanySearchResult[];
  companySearchError?: string;
};
export type ViewData = {
  graph: KnowledgeSnapshot;
  okf?: OkfIndex | null;
};

export const labels: Record<NodeKind, string> = {
  person: 'Personnes physiques',
  company: 'Personnes morales',
  document: 'Documents',
  iban: 'IBAN',
  address: 'Adresses',
  phone: 'Téléphones',
  email: 'E-mails',
  url: 'URL',
  siren: 'SIREN',
  other: 'Autres',
};

export const kindLabels: Record<NodeKind, string> = {
  person: 'Personne physique',
  company: 'Personne morale',
  document: 'Document',
  iban: 'IBAN',
  address: 'Adresse',
  phone: 'Téléphone',
  email: 'E-mail',
  url: 'URL',
  siren: 'SIREN',
  other: 'Autre',
};

export const entityKinds = NODE_KINDS.filter((kind) => kind !== 'document');
export const escapeHtml = (value: unknown): string => String(value ?? '').replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] || character);
export const textValue = (value: unknown): string => typeof value === 'string' ? value : '';
export const dateFor = (node: KnowledgeNode): string => node.date || '';
export const parseAliases = (value: unknown): string[] => String(value || '').split(/[\n,]/).map((entry) => entry.trim()).filter(Boolean);

export function nodeVariants(node: KnowledgeNode, mappings: Array<{ nodeId: string; real: string }>): string[] {
  const label = node.label.trim();
  const seen = new Set<string>(label ? [label] : []);
  const variants: string[] = [];
  for (const value of [...node.aliases, ...mappings.filter((mapping) => mapping.nodeId === node.id).map((mapping) => mapping.real)]) {
    const variant = value.trim();
    if (!variant || seen.has(variant)) continue;
    seen.add(variant);
    variants.push(variant);
  }
  return variants;
}

export function aliasEditorMarkup(variants: string[]): string {
  return `<div class="pmd-alias-editor" data-alias-editor><div class="pmd-alias-pills" data-alias-pills>${variants.map((variant, index) => `<span class="pmd-alias-pill">${escapeHtml(variant)}<button type="button" data-remove-alias="${index}" aria-label="Supprimer ${escapeHtml(variant)}">×</button></span>`).join('')}</div><input class="pmd-input pmd-alias-input" data-alias-input aria-label="Ajouter une variante" placeholder="Ajouter une variante, puis Entrée"><input type="hidden" name="aliases" value="${escapeHtml(variants.join('\n'))}"></div>`;
}

export type CitationEntry = { texte: string; source: string; remove?: { attribute: string; value: string } };

export function citationListMarkup(entries: CitationEntry[]): string {
  if (!entries.length) return '';
  return `<ul class="pmd-citations">${entries.map((entry) => `<li class="pmd-citation"><span class="pmd-citation-text" data-toggle-citation title="${escapeHtml(entry.texte)}">${escapeHtml(entry.texte)}</span><small class="pmd-citation-source">${escapeHtml(entry.source)}</small>${entry.remove ? `<button type="button" class="pmd-document-entity-remove" ${entry.remove.attribute}="${escapeHtml(entry.remove.value)}" aria-label="Supprimer cette citation">×</button>` : ''}</li>`).join('')}</ul>`;
}

const userIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 21a8 8 0 0 0-16 0"></path><circle cx="10" cy="7" r="4"></circle><path d="M22 21a8 8 0 0 0-5-7.7"></path></svg>';
const companyIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 22V4c0-.5.4-1 1-1h10c.6 0 1 .5 1 1v18"></path><path d="M6 12H4c-.6 0-1 .4-1 1v9"></path><path d="M18 9h2c.6 0 1 .4 1 1v12"></path><path d="M10 6h4M10 10h4M10 14h4M10 18h4"></path></svg>';
const tagIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.6 2.8A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .8 1.4l8.5 8.5a2.4 2.4 0 0 0 3.4 0l6.4-6.4a2.4 2.4 0 0 0 0-3.4z"></path><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"></circle></svg>';
const gearIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.2a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.2a2 2 0 0 1 1 1.7v.2a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.2a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.2a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2z"></path><circle cx="12" cy="12" r="3"></circle></svg>';
const moreIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="5" r="1"></circle><circle cx="12" cy="12" r="1"></circle><circle cx="12" cy="19" r="1"></circle></svg>';
const pencilIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"></path></svg>';
const trashIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"></path><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"></path><path d="M19 6v14a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6"></path><path d="M10 11v6M14 11v6"></path></svg>';

function profileKind(node: KnowledgeNode): { label: string; icon: string; kind: string } {
  if (node.kind === 'person') return { label: 'Personne physique', icon: userIcon, kind: 'person' };
  if (node.kind === 'company') return { label: 'Personne morale', icon: companyIcon, kind: 'company' };
  return { label: labels[node.kind].replace(/s$/, ''), icon: tagIcon, kind: 'other' };
}

function positionLabel(node: KnowledgeNode): string {
  const position = nodePosition(node);
  const labelsByPosition: Record<string, string> = { demandeur: 'Demandeur', defendeur: 'Défendeur', appelant: 'Appelant', intime: 'Intimé', requerant: 'Requérant', mis_en_cause: 'Mis en cause', intervenant: 'Intervenant' };
  return labelsByPosition[position] || position || 'Non précisée';
}

function nodeCard(node: KnowledgeNode, graph: KnowledgeSnapshot, state?: BodaccScanState): string {
  const side = textValue(node.data.partySide);
  const showRelations = side === 'client' || side === 'adversaire';
  const nodesById = new Map(graph.nodes.map((entry) => [entry.id, entry]));
  const relations = showRelations ? graph.links.filter((link) => {
    if (link.fromNodeId === node.id && link.relation.toLowerCase() === 'dirigeant') return false;
    if (link.fromNodeId !== node.id && link.toNodeId !== node.id) return false;
    const other = nodesById.get(link.fromNodeId === node.id ? link.toNodeId : link.fromNodeId);
    return link.relation !== 'mentions' && (other?.kind === 'person' || other?.kind === 'company');
  }) : [];
  const history = partyHistoryMarkup(node, graph);
  const kind = profileKind(node);
  const accent = side === 'client' ? 'client' : side === 'adversaire' ? 'adverse' : 'neutral';
  return `
    <article class="pmd-profile-card" data-side="${accent}" draggable="true" data-profile-id="${escapeHtml(node.id)}">
      <div class="pmd-profile-accent"></div>
      <div class="pmd-card-head">
        <span class="pmd-kind-icon" data-kind="${kind.kind}">${kind.icon}</span>
        <div class="pmd-profile-heading"><div class="pmd-card-title">${escapeHtml(node.label || 'Sans libellé')}</div><div class="pmd-profile-kind">${escapeHtml(kind.label)}</div></div>
        <div class="pmd-profile-menu-wrap">
          <button class="pmd-profile-menu-trigger" data-node-menu aria-label="Options pour ${escapeHtml(node.label)}">${moreIcon}</button>
          <div class="pmd-profile-menu"><button data-edit-node="${escapeHtml(node.id)}">${userIcon}<span>Modifier</span></button><button class="pmd-menu-danger" data-delete-node="${escapeHtml(node.id)}">×<span>Supprimer</span></button></div>
        </div>
      </div>
      ${side === 'client' || side === 'adversaire' ? `<div class="pmd-party-line"><span class="pmd-party-badge" data-side="${accent}">${side === 'client' ? 'Partie cliente' : 'Partie adverse'} · ${escapeHtml(positionLabel(node))}<button type="button" class="pmd-party-badge-remove" data-remove-party="${escapeHtml(node.id)}" aria-label="Retirer la désignation de partie" title="Retirer la désignation de partie">×</button></span></div>` : ''}
      ${showRelations ? `<div class="pmd-relations-box" data-relation-drop="${escapeHtml(node.id)}">
        ${relations.length ? relations.map((link) => {
          const otherId = link.fromNodeId === node.id ? link.toNodeId : link.fromNodeId;
          const other = nodesById.get(otherId);
          return `<div class="pmd-related"><div><span>Profil lié</span><strong>${escapeHtml(other?.label || otherId)}</strong><small>${escapeHtml(textValue(link.data.role) || link.relation)}</small></div><button data-unlink-from="${escapeHtml(link.fromNodeId)}" data-unlink-to="${escapeHtml(link.toNodeId)}" data-unlink-relation="${escapeHtml(link.relation)}" aria-label="Supprimer le lien">×</button></div>`;
        }).join('<div class="pmd-related-separator"></div>') : '<div class="pmd-relation-empty">Glissez un profil ici<br>pour établir un lien</div>'}
        ${relations.length ? '<div class="pmd-drop-hint">Glissez un autre profil ici pour ajouter un lien</div>' : ''}
      </div>` : ''}
      ${profileFields(node, graph, nodesById, history?.registry)}
      ${companyEnrichment(node, graph, state)}
      ${history ? `<details class="pmd-company-enrichment pmd-party-history"><summary>Historique judiciaire${history.summary}</summary>${history.judicial}</details>` : ''}
    </article>`;
}

const shieldCheckIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"></path><path d="m9 12 2 2 4-4"></path></svg>';
const scanSearchIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2"></path><path d="M17 3h2a2 2 0 0 1 2 2v2"></path><path d="M21 17v2a2 2 0 0 1-2 2h-2"></path><path d="M7 21H5a2 2 0 0 1-2-2v-2"></path><circle cx="12" cy="12" r="3"></circle><path d="m16 16-1.9-1.9"></path></svg>';
const tiersProfileIcon = '<svg class="pmd-tiers-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 21a8 8 0 0 0-16 0"></path><circle cx="10" cy="7" r="4"></circle><path d="M22 21a8 8 0 0 0-5-7.7"></path></svg>';

const folderTreeIcon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 10a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2.5a1 1 0 0 1-.8-.4l-.9-1.2A1 1 0 0 0 15 3h-2a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1Z"></path><path d="M20 21a1 1 0 0 0 1-1v-3a1 1 0 0 0-1-1h-2.9a1 1 0 0 1-.88-.55l-.42-.85a1 1 0 0 0-.92-.6H13a1 1 0 0 0-1 1v5a1 1 0 0 0 1 1Z"></path><path d="M3 5a2 2 0 0 0 2 2h3"></path><path d="M3 3v13a2 2 0 0 0 2 2h3"></path></svg>';
const partiesIcon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>';
const bodaccSearchIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h10v16H4z"></path><path d="M7 8h4M7 12h4"></path><circle cx="16.5" cy="16.5" r="3.5"></circle><path d="m19.2 19.2 2 2"></path></svg>';
const companySearchIcon = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-4-4"></path></svg>';
const graphIcon = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="6" r="3"></circle><circle cx="18" cy="8" r="3"></circle><circle cx="9" cy="18" r="3"></circle><path d="m8.7 7.3 6.5.4M7 8.8l1.4 6.3M16.3 10.4l-5.4 5.4"></path></svg>';
const TABS: Array<{ id: Tab; label: string; icon: string }> = [
  { id: 'general', label: 'Parties', icon: partiesIcon },
  { id: 'chronology', label: 'Index', icon: folderTreeIcon },
  { id: 'graph', label: 'Graphe', icon: graphIcon },
];

export function scanPercentLabel(job: ScanJob): string {
  return `${Math.round(Math.max(0, Math.min(100, job.percent || 0)))} %`;
}

export function scanProgress(job: ScanJob): string {
  const percent = Math.max(0, Math.min(100, job.percent || 0));
  return `
    <span class="pmd-scan-progress" data-scan-progress>
      <span class="pmd-scan-progress-label">${escapeHtml(scanPercentLabel(job))}</span>
      <span class="pmd-scan-progress-track" role="progressbar" aria-label="Anonymisation du dossier" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(percent)}">
        <span class="pmd-scan-progress-bar" style="width:${percent}%"></span>
      </span>
      <button type="button" class="pmd-scan-cancel" data-action="cancel-scan" aria-label="Arrêter l’analyse" title="Arrêter l’analyse">×</button>
    </span>`;
}

export function shell(active: Tab, job: ScanJob | null = null): string {
  return `
    <div class="pmd-header">
      <div class="pmd-tabs" role="tablist">
        ${TABS.map(({ id, label, icon }) => `<button type="button" class="pmd-tab piecemaker-button piecemaker-button--sm" role="tab" data-tab="${id}" aria-selected="${active === id}" tabindex="${active === id ? 0 : -1}">${icon}<span>${label}</span></button>`).join('')}
        <button class="pmd-button pmd-agents-button piecemaker-button piecemaker-button--glass piecemaker-button--sm" data-action="agents"><span>▤</span> Agents.md</button>
      </div>
      <div class="pmd-scan-status">${job?.state === 'running' ? scanProgress(job) : ''}</div>
    </div>
    <div data-error></div>
    <div class="pmd-workspace"><main class="pmd-content" data-content></main></div>`;
}

function noPartiesMarkup(scanned: boolean, scanning: boolean): string {
  if (!scanned) {
    return `<div class="pmd-no-parties">${scanSearchIcon}<h3 class="piecemaker-display">Dossier non analysé</h3><p>Lancez l’analyse pour détecter les entités et désigner les parties.</p><button class="pmd-button piecemaker-button piecemaker-button--glass piecemaker-button--sm" data-action="scan" ${scanning ? 'disabled' : ''}>${scanning ? 'Analyse en cours…' : 'Lancer l’analyse'}</button></div>`;
  }
  return `<div class="pmd-no-parties">${shieldCheckIcon}<h3 class="piecemaker-display">Aucune partie désignée</h3><p>Ouvrez le mapping pour désigner une entité détectée comme partie, ou ajoutez une partie.</p><button class="pmd-button piecemaker-button piecemaker-button--glass piecemaker-button--sm" data-action="mapping">◇ Ouvrir le mapping</button></div>`;
}

export function generalView(data: ViewData, tiersCollapsed = false, job: ScanJob | null = null, states: Map<string, BodaccScanState> = new Map()): string {
  const entities = data.graph.nodes.filter((node) => node.kind !== 'document');
  const clients = entities.filter((node) => node.data.partySide === 'client');
  const adversaries = entities.filter((node) => node.data.partySide === 'adversaire');
  const tiers = entities.filter((node) => (node.kind === 'person' || node.kind === 'company') && node.data.partySide !== 'client' && node.data.partySide !== 'adversaire');
  const scanned = Boolean(data.graph.anonymizationComplete);
  const scanning = Boolean(job && job.state === 'running');
  const card = (node: KnowledgeNode) => nodeCard(node, data.graph, states.get(node.id));
  return `
    <div class="pmd-general">
    ${clients.length || adversaries.length || tiers.length ? `<div class="pmd-party-layout" data-tiers-collapsed="${tiersCollapsed}"><div class="pmd-party-columns">
      <section class="pmd-party-column"><h3 class="piecemaker-display" data-side="client">Parties clientes</h3>${clients.map(card).join('')}<button type="button" class="pmd-column-empty" data-party-picker="client" data-party-drop="client"><span>${clients.length ? 'Ajouter une autre partie cliente' : 'Aucune partie cliente désignée.'}</span><small>Cliquer ou déposer un profil</small></button></section>
      <section class="pmd-party-column"><h3 class="piecemaker-display" data-side="adverse">Parties adverses</h3>${adversaries.map(card).join('')}<button type="button" class="pmd-column-empty" data-party-picker="adversaire" data-party-drop="adversaire"><span>${adversaries.length ? 'Ajouter une autre partie adverse' : 'Aucune partie adverse désignée.'}</span><small>Cliquer ou déposer un profil</small></button></section>
    </div>${tiers.length ? `<aside class="pmd-tiers-column" data-tiers-column data-collapsed="${tiersCollapsed}"><button type="button" class="pmd-tiers-toggle" data-action="toggle-tiers" aria-expanded="${!tiersCollapsed}" aria-controls="pmd-tiers-content">${tiersProfileIcon}<span class="pmd-tiers-label">Tiers</span><span class="pmd-tiers-count">${tiers.length}</span></button><div id="pmd-tiers-content" class="pmd-tiers-content" role="region" aria-label="Tiers">${tiers.map(card).join('')}</div></aside>` : ''}</div>` : noPartiesMarkup(scanned, scanning)}
    </div>
  `;
}

export function validatedCompany(graph: KnowledgeSnapshot, id: string, result: CompanySearchResult): KnowledgeNode {
  const name = (result.fields.legalName || result.name).trim();
  const matches = graph.nodes.filter((node) => node.kind === 'company' && node.label === name && companyIdentifiers(node, graph).siren === result.siren);
  const company = matches.find((node) => node.id === id) || (matches.length === 1 && matches[0]);
  if (!company) throw new Error('La fiche a changé. Relancez la recherche.');
  return company;
}

function companyIdentifiers(node: KnowledgeNode, graph: KnowledgeSnapshot): { siren: string; siret: string } {
  const identifiers = { siren: '', siret: '' };
  for (const link of graph.links.filter((entry) => entry.fromNodeId === node.id || entry.toNodeId === node.id)) {
    const relation = link.relation.toLocaleLowerCase();
    const related = graph.nodes.find((entry) => entry.id === (link.fromNodeId === node.id ? link.toNodeId : link.fromNodeId));
    const value = related?.label || '';
    const digits = value.replace(/\D/g, '');
    if (relation === 'siren' && digits.length === 9) identifiers.siren = digits;
    if (relation === 'siret' && digits.length === 14) identifiers.siret = digits;
  }
  const dataSiren = textValue(node.data.siren).replace(/\D/g, '');
  const dataSiret = textValue(node.data.siret).replace(/\D/g, '');
  if (!identifiers.siren && dataSiren.length === 9) identifiers.siren = dataSiren;
  if (!identifiers.siret && dataSiret.length === 14) identifiers.siret = dataSiret;
  if (!identifiers.siren && identifiers.siret) identifiers.siren = identifiers.siret.slice(0, 9);
  return identifiers;
}

function designatedCompany(node: KnowledgeNode): boolean {
  return node.kind === 'company' && (node.data.partySide === 'client' || node.data.partySide === 'adversaire');
}

function companyEnrichment(node: KnowledgeNode, graph: KnowledgeSnapshot, state?: BodaccScanState): string {
  if (!designatedCompany(node)) return '';
  const identifiers = companyIdentifiers(node, graph);
  const identified = Boolean(node.data.registrePublic && typeof node.data.registrePublic === 'object');
  const hasIdentifier = Boolean(identifiers.siren || identifiers.siret);
  const identifierLabel = [identifiers.siren ? `SIREN ${identifiers.siren}` : '', identifiers.siret ? `SIRET ${identifiers.siret}` : ''].filter(Boolean).join(' · ') || 'SIREN / SIRET non renseigné';
  const searchOpen = Boolean(state?.companySearchStatus && state.companySearchStatus !== 'idle');
  const bodaccLoading = state?.status === 'loading';
  return `<div class="pmd-company-enrichment">
    <div class="pmd-company-enrichment-row">
      <p>${escapeHtml(identifierLabel)}</p>
      <button type="button" class="pmd-button piecemaker-button piecemaker-button--glass piecemaker-button--sm" data-action="company-search" data-scan-company="${escapeHtml(node.id)}" data-siren="${escapeHtml(identifiers.siren)}" data-siret="${escapeHtml(identifiers.siret)}" title="Rechercher dans le Registre Public">${companySearchIcon}<span>${identified ? 'Actualiser' : 'Identifier'}</span></button>
      ${hasIdentifier ? `<button type="button" class="pmd-button piecemaker-button piecemaker-button--glass piecemaker-button--sm" data-action="bodacc-search" data-scan-company="${escapeHtml(node.id)}" data-siren="${escapeHtml(identifiers.siren)}" data-siret="${escapeHtml(identifiers.siret)}" title="Actualiser le BODACC, Légifrance et Judilibre" ${bodaccLoading ? 'disabled' : ''}>${bodaccSearchIcon}<span>${bodaccLoading ? 'Recherche…' : 'BODACC et décisions'}</span></button>` : ''}
    </div>
    ${state?.status === 'error' ? `<p class="pmd-bodacc-status pmd-bodacc-error">${escapeHtml(state.error || 'Recherche impossible.')}</p>` : ''}
    ${searchOpen ? `<details class="pmd-bodacc-accordion" open><summary>Résultats Registre Public</summary><div class="pmd-bodacc-content">${companySearchStateMarkup(state || { status: 'idle' }, node.id)}</div></details>` : ''}
  </div>`;
}

function fieldList(fields: (string | undefined)[][]): string {
  return `<dl class="pmd-company-fields">${fields.filter(([, value]) => value).map(([label, value]) => `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('')}</dl>`;
}

function profileFields(node: KnowledgeNode, graph: KnowledgeSnapshot, nodes: Map<string, KnowledgeNode>, sources = ''): string {
  const fields: string[][] = [];
  if (node.kind === 'company') {
    const registry = node.data.registrePublic as Record<string, unknown> | undefined;
    fields.push(['Forme sociale', textValue(node.data.legalForm)], ['Capital social', textValue(node.data.capital) || (registry ? 'Non communiqué' : '')],
      ['Statut', textValue(registry?.status)], ['Création', textValue(registry?.creationDate)], ['NAF', textValue(registry?.naf)], ['Catégorie', textValue(registry?.category)]);
  }
  for (const link of graph.links) {
    if (link.fromNodeId !== node.id) continue;
    const target = nodes.get(link.toNodeId);
    if (!target) continue;
    const relation = link.relation.toLowerCase();
    if (relation === 'adresse' && target.kind === 'address') fields.push(['Adresse', target.label]);
    if (relation === 'tva') fields.push(['TVA', target.label]);
    if (!designatedCompany(node) && (relation === 'siren' || relation === 'siret')) fields.push([relation.toUpperCase(), target.label]);
    if (relation === 'dirigeant') {
      const start = historyDate(link.data.startDate);
      fields.push([textValue(link.data.role) || 'Dirigeant', start ? `${target.label} · depuis le ${start}` : target.label]);
    }
  }
  return sources || fields.some(([, value]) => value) ? `<div class="pmd-company-enrichment">${fieldList(fields)}${sources}</div>` : '';
}

export function companySearchResultMarkup(result: CompanySearchResult, companyId: string, index: number): string {
  const fields = [['SIREN', result.fields.siren || result.siren], ['SIRET', result.fields.siret], ['Forme sociale', result.fields.legalForm], ['Capital social', result.fields.capital], ['Siège', result.fields.address], ['Dirigeants', result.fields.directors.map((director) => director.name).join(', ')]];
  return `<article class="pmd-company-result"><h4>${escapeHtml(result.name)}</h4><p>${escapeHtml(result.summary)}</p>${fieldList(fields)}${result.url ? `<a class="pmd-company-result-link" href="${escapeHtml(result.url)}" target="_blank" rel="noopener noreferrer">Voir la fiche Registre Public ↗</a>` : ''}<details><summary>Voir toutes les informations</summary><pre>${escapeHtml(result.details)}</pre></details><button type="button" class="pmd-button pmd-button-primary piecemaker-button piecemaker-button--black piecemaker-button--sm pmd-company-validate" data-action="company-validate" data-scan-company="${escapeHtml(companyId)}" data-company-result="${index}">Valider cette personne morale</button></article>`;
}

function companySearchStateMarkup(state: BodaccScanState, companyId: string): string {
  if (state.companySearchStatus === 'loading') return '<p class="pmd-bodacc-status">Recherche dans le Registre Public…</p>';
  if (state.companySearchStatus === 'error') return `<p class="pmd-bodacc-status pmd-bodacc-error">${escapeHtml(state.companySearchError || 'Recherche Registre Public impossible.')}</p>`;
  if (!state.companySearchResults?.length) return '<p class="pmd-bodacc-status">Aucun résultat Registre Public.</p>';
  return `<p class="pmd-bodacc-summary">${state.companySearchResults.length} résultat${state.companySearchResults.length > 1 ? 's' : ''} Registre Public.</p><div class="pmd-company-search-results">${state.companySearchResults.map((result, index) => companySearchResultMarkup(result, companyId, index)).join('')}</div>`;
}

export function mappingView(data: ViewData, mappingValidated: string | null = null): string {
  const entries = data.graph.nodes.filter((node) => node.kind !== 'document' && !node.data.historyType);
  const categories = entityKinds.map((kind) => ({ kind, label: labels[kind], entries: entries.filter((node) => node.kind === kind) })).filter((category) => category.entries.length);
  return `<div class="pmd-mapping-dialog"><div class="pmd-mapping-header"><h2 class="piecemaker-display">Mapping de pseudonymisation</h2><button class="pmd-icon-button piecemaker-button piecemaker-button--icon" data-action="institutional-terms" aria-label="Termes institutionnels" title="Termes institutionnels jamais pseudonymisés">${gearIcon}</button><button class="pmd-icon-button piecemaker-button piecemaker-button--icon" data-close>×</button></div><div class="pmd-mapping-body"><section class="pmd-review" aria-label="Vérification du mapping"><div class="pmd-review-top"><strong>Revue du mapping</strong><button type="button" class="piecemaker-button piecemaker-button--glass piecemaker-button--sm" data-review-plan>Vérifier avec l’IA</button></div><div role="status" data-review-status></div><div data-review-report></div></section><p>Vérifiez les noms et leurs variantes. Pour les personnes morales, corrigez ou complétez la forme juridique si nécessaire.</p>${categories.map((category) => `<section class="pmd-mapping-category" data-kind="${category.kind}"><header><h3>${escapeHtml(category.label)} <span>${category.entries.length}</span></h3><button type="button" class="piecemaker-button piecemaker-button--glass piecemaker-button--xs" data-action="add-node">＋ Ajouter</button></header><div class="pmd-mapping-legend"><span>Nom principal</span>${category.kind === 'company' ? '<span>Forme juridique</span>' : ''}<span>Autres écritures</span></div><div>${category.entries.map((node) => {
    const variants = nodeVariants(node, data.graph.mappings);
    const form = node.kind === 'company' ? `<input class="pmd-mapping-input" name="legalForm" maxlength="120" aria-label="Forme juridique de ${escapeHtml(node.label)}" placeholder="Non détectée" value="${escapeHtml(detectedLegalForm(node.label, node.data))}">` : '';
    return `<form class="pmd-mapping-row" data-mapping-row data-node-id="${escapeHtml(node.id)}"><input class="pmd-mapping-input" name="label" aria-label="Nom principal" value="${escapeHtml(node.label)}" required>${form}${aliasEditorMarkup(variants)}<div class="pmd-mapping-actions"><div class="pmd-profile-menu-wrap"><button type="button" class="pmd-profile-menu-trigger pmd-mapping-menu-trigger" data-row-menu aria-label="Options pour ${escapeHtml(node.label)}">${moreIcon}</button><div class="pmd-profile-menu"><button type="button" data-edit-node="${escapeHtml(node.id)}">${pencilIcon}<span>Modifier</span></button><button type="button" class="pmd-menu-danger" data-delete-node="${escapeHtml(node.id)}">${trashIcon}<span>Supprimer</span></button></div></div></div></form>`;
  }).join('')}</div></section>`).join('') || '<div class="pmd-empty">Aucune entité détectée.</div>'}</div><div class="pmd-mapping-footer"><button class="pmd-button piecemaker-button piecemaker-button--glass piecemaker-button--sm" data-close>Fermer</button><button class="pmd-button piecemaker-button piecemaker-button--glass piecemaker-button--sm" data-save-mapping>Enregistrer</button><button class="pmd-button piecemaker-button piecemaker-button--glass piecemaker-button--sm" data-action="scan">Relancer l’anonymisation</button>${mappingValidated ? `<span class="pmd-mapping-validated">✓ Validé le ${escapeHtml(new Date(mappingValidated).toLocaleDateString('fr-FR'))}</span>` : '<button class="pmd-button pmd-button-primary piecemaker-button piecemaker-button--black piecemaker-button--sm" data-validate-mapping>✓ Valider le mapping</button>'}</div></div>`;
}

export function natureOptionsMarkup(nature: string, types: DocumentType[] = DEFAULT_DOCUMENT_TYPES): string {
  return [...new Set([nature, ...documentTypeNames(types)].filter(Boolean))]
    .sort((left, right) => left.localeCompare(right, 'fr', { sensitivity: 'base' }))
    .map((value) => `<option value="${escapeHtml(value)}" ${value === nature ? 'selected' : ''}>${escapeHtml(value)}</option>`).join('');
}

/** Nom proposé `AAAA-MM-JJ_<Type>[ - <lieu>]`, vide tant que la date ou le type manque. */
export function proposedPieceName(date: string, nature: string, localisation: string): string {
  const type = nature.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !type) return '';
  const place = localisation.trim();
  const title = `${type.charAt(0).toLocaleUpperCase('fr')}${type.slice(1)}${place && !/\b[A-Z][A-Z_]*_\d+\b/.test(place) ? ` - ${place}` : ''}`;
  return `${date}_${title.replace(/[\\/:*?"<>|]/g, '-')}`;
}

function chronologyFolder(node: KnowledgeNode, projectPath: string): string {
  const current = textValue(node.data.path).replace(/\\/g, '/');
  const root = projectPath.replace(/\\/g, '/').replace(/\/+$/, '');
  const relative = root && current.startsWith(`${root}/`) ? current.slice(root.length + 1) : current;
  return relative.includes('/') ? relative.slice(0, relative.lastIndexOf('/')) : '';
}

export function documentResource(node: KnowledgeNode, projectPath: string): string {
  const folder = chronologyFolder(node, projectPath);
  const name = textValue(node.data.path).replace(/\\/g, '/').split('/').pop() || '';
  return folder ? `${folder}/${name}` : name;
}

export function documentTitle(node: KnowledgeNode, okf: OkfIndex | null | undefined, projectPath: string): string {
  return okf?.fiches.find((fiche) => fiche.resource === documentResource(node, projectPath))?.title || textValue(node.data.title) || textValue(node.data.titre) || node.label;
}

export function linksMarkup(okf: OkfIndex | null, resource: string): string {
  return ficheLinks(okf, resource).map((link) => `<span class="pmd-badge" title="${escapeHtml(link.citation)}">${escapeHtml(`${link.label} ${link.title}`)}</span>`).join('');
}

export function graphView(okf: OkfIndex | null, showPremises = true): string {
  const hasDocuments = okf?.fiches.some((fiche) => okf.typesGraphe.includes(fiche.type));
  const emptyMessage = okf ? `Aucune pièce de type ${escapeHtml(okf.typesGraphe.join(', '))} dans l’index.` : 'Case index indisponible.';
  const key = (kind: string, label: string) => `<span class="pmd-okf-key">${iconSvg(kind)}${label}</span>`;
  return `<div class="pmd-okf-graph-wrap"${hasDocuments ? ' data-chat-pick="Graphe de l’index" data-chat-kind="Index" data-chat-file=".piecemaker/okf/index.md" data-chat-note="Graphe des pièces, fiches LOF et parties : fiches dans .piecemaker/okf/"' : ''}>
    ${hasDocuments ? '<div class="pmd-okf-graph" data-okf-graph role="img" aria-label="Graphe de l’index : pièces, fiches LOF et parties reliées entre elles"></div>' : `<div class="pmd-empty">${emptyMessage}</div>`}
    <div class="pmd-okf-legend" role="group" aria-label="Légende du graphe">
      ${key('file', 'Type du document')}${key('diamond', 'Fiche LOF')}${key('users', 'Partie')}
      <button type="button" class="pmd-button piecemaker-button piecemaker-button--sm ${showPremises ? 'piecemaker-button--black' : 'piecemaker-button--glass'}" data-action="okf-premises" aria-pressed="${showPremises}">Concepts</button>
      <a href="#" data-action="edit-tree" title="Organiser l’arborescence du dossier (colonne Classement)">Arborescence</a>
    </div>
  </div>`;
}

export function proposalBanner(proposals?: PendingProposals): string {
  const plural = (count: number, word: string) => `${count} ${word}${count > 1 ? 's' : ''}`;
  const entries = [
    proposals?.arborescence ? `<button type="button" class="pmd-button piecemaker-button piecemaker-button--sm" data-action="edit-tree">Arborescence : ${plural(proposals.arborescence, 'modification')}</button>` : '',
  ].filter(Boolean);
  return `<div class="pmd-proposals" data-proposals role="status"${entries.length ? '' : ' hidden'}><span>L’assistant propose des modifications à examiner.</span>${entries.join('')}</div>`;
}

/** L'onglet Case index : une seule vue, la revue tabulaire du Case index (SQLite), montée dans `[data-index-analysis]` avec les liens OKF de chaque pièce. */
export function chronologyView(proposals?: PendingProposals, chronology = false): string {
  return `
    ${proposalBanner(proposals)}
    <div class="pmd-index-analysis" data-index-analysis></div>
    <div class="pmd-okf-legend" role="group" aria-label="Légende de l’index">
      <button type="button" class="pmd-button piecemaker-button piecemaker-button--sm ${chronology ? 'piecemaker-button--black' : 'piecemaker-button--glass'}" data-action="index-chronology" aria-pressed="${chronology}" title="Afficher seulement les pièces, de la plus ancienne à la plus récente">Chronologie</button>
      <a href="#" data-action="edit-tree" title="Organiser l’arborescence du dossier (colonne Classement)">Arborescence</a>
    </div>`;
}

function historyDate(value: unknown): string {
  const date = textValue(value).slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date.split('-').reverse().join('/') : '';
}

function historySource(value: unknown, title: string): string {
  const url = textValue(value);
  if (!/^https:\/\/(?:www\.)?(?:data\.inpi\.fr|bodacc\.fr|legifrance\.gouv\.fr|courdecassation\.fr|registre-public\.com)\//i.test(url)) return '';
  return `<a class="pmd-company-result-link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(title)} ↗</a>`;
}

export function partyHistoryMarkup(node: KnowledgeNode | null, graph: KnowledgeSnapshot) {
  if (node?.kind !== 'company') return null;
  const status = node.data.historique as Record<string, unknown> | undefined;
  const ids = new Set(graph.links.filter((link) => link.fromNodeId === node.id).map((link) => link.toNodeId));
  const records = graph.nodes.filter((entry) => ids.has(entry.id) && entry.data.historyType)
    .sort((a, b) => (b.date || b.createdAt).localeCompare(a.date || a.createdAt));
  if (!status && !records.some((entry) => entry.data.historyType !== 'capital')) return null;
  const judgments = records.filter((entry) => entry.data.historyType === 'jugement');
  const decisions = records.filter((entry) => entry.data.historyType === 'decision');
  const publications = records.filter((entry) => entry.data.historyType === 'bodacc');
  const registers = records.filter((entry) => entry.data.historyType === 'registre');
  const certificates = records.filter((entry) => entry.data.historyType === 'rne');
  const warnings = Array.isArray(status?.avertissements) ? status.avertissements.map(textValue) : [];
  if (status?.bodaccDisponible === false) warnings.unshift('Recherche BODACC indisponible.');
  const item = (entry: KnowledgeNode) => {
    const data = entry.data;
    const source = data.origine === 'judilibre' ? 'Judilibre' : data.origine === 'legifrance' ? 'Légifrance' : 'BODACC';
    const details = [data.avis, data.commercant, data.ville, data.nature, data.complement, data.acte, data.capital].map(textValue).filter(Boolean);
    return `<li><strong>${escapeHtml(historyDate(entry.date) || 'Date non précisée')} · ${escapeHtml(entry.label)}</strong>
      <div>${escapeHtml(data.tribunal)}${data.publication ? ` · Publié le ${historyDate(data.publication)}` : ''}</div>
      ${details.length ? `<details><summary>Lire l’avis</summary>${details.map((value) => `<p>${escapeHtml(value)}</p>`).join('')}</details>` : ''}
      ${Array.isArray(data.dispositif) && data.dispositif.length ? `<details><summary>Dispositif</summary>${data.dispositif.map((line) => `<p>${escapeHtml(line)}</p>`).join('')}</details>` : ''}
      ${historySource(data.source, source)} ${historySource(data.judilibre, 'Judilibre')}</li>`;
  };
  const registry = `
    ${node.data.capital && node.data.capital === node.data.capitalImporte ? historySource(node.data.capitalSource, `Capital · ${textValue(node.data.capitalOrigine)} du ${historyDate(node.data.capitalDate)}`) : ''}
    ${status?.rneDisponible === false && /^\d{9}$/.test(textValue(status.siren)) ? `<p>Capital non vérifié au RNE lors de cette recherche. ${historySource(`https://data.inpi.fr/export/companies?format=pdf&ids=%5B${status.siren}%5D`, 'Consulter l’attestation INPI')}</p>` : ''}
    ${registers.map((entry) => `<details><summary>Registre Public · ${historyDate(entry.data.consulteLe)}</summary><p>${escapeHtml(entry.data.summary)}</p><pre>${escapeHtml(entry.data.details)}</pre>${historySource(entry.data.source, 'Fiche du registre')}</details>`).join('')}
    ${node.data.capitalSaisi && node.data.capitalSaisi !== node.data.capital ? `<p>Ancien montant saisi · ${escapeHtml(node.data.capitalSaisi)}</p>` : ''}
    ${certificates.length > 1 ? `<details><summary>Attestations RNE</summary>${certificates.map((entry) => `<p>${historyDate(entry.date)} · ${escapeHtml(entry.data.capital)}</p>`).join('')}</details>` : ''}
  `.trim();
  const judicial = `
    ${status?.consulteLe ? `<small>Dernière recherche le ${historyDate(status.consulteLe)}</small>` : ''}
    ${warnings.map((warning) => `<p role="status">${escapeHtml(warning)}</p>`).join('')}
    <h4>Procédures collectives · ${judgments.length}</h4>
    ${judgments.length ? `<ol>${judgments.map(item).join('')}</ol>` : status?.bodaccDisponible ? '<p>Aucun jugement trouvé au BODACC.</p>' : ''}
    <details><summary>Décisions à vérifier · ${decisions.length}</summary>
      <p>Les résultats de Légifrance et Judilibre ne prouvent ni le rôle de la partie ni une condamnation. La couverture est partielle.</p>
      <ol>${decisions.map(item).join('')}</ol>
    </details>
    <details><summary>Publications BODACC · ${publications.length}</summary><ol>${publications.map(item).join('')}</ol></details>
  `;
  const summary = judgments.length ? ` · ${judgments.length} jugement${judgments.length > 1 ? 's' : ''}` : '';
  return { registry: registry ? `<div class="pmd-party-history pmd-registry">${registry}</div>` : '', judicial, summary };
}
