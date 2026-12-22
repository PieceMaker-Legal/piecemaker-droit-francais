import JSZip from 'jszip';

import type { DocxNoteSourcesCompact, DocxNoteCitationOverview, DocxNoteCitationSource } from '../../../shared/piecemaker/docx-note-citations.js';
import type { WorkflowElement, WorkflowStatut } from '../../../shared/piecemaker/workflows.js';

import { citationOf, DocxNoteCitationError, loadArchive, location, noteFingerprints, parseXml, readRecord, recordedSource, resolveRecordedSource } from './docx-note-citations.service.js';

const WORD_NAMESPACE = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const LECTURE: Record<string, { statut: WorkflowStatut; raison: string; english: string }> = {
  verified: { english: 'The quote matches the source. Check legal relevance.', statut: 'vert', raison: 'extrait retrouvé mot pour mot' },
  ambiguous: { english: 'The quote matches several places. Link again with context.', statut: 'jaune', raison: 'extrait présent à plusieurs endroits' },
  partial: { english: 'The copy is incomplete. Check the full source.', statut: 'jaune', raison: 'copie partielle de la source' },
  'cached-later': { english: 'The copy is too recent. Check the version for the requested date.', statut: 'jaune', raison: 'version de la source postérieure à la date demandée' },
  stale: { english: 'The quote no longer matches the source. Check the original.', statut: 'rouge', raison: 'source modifiée ou extrait introuvable' },
  unavailable: { english: 'The source is unavailable. Check the source reference.', statut: 'rouge', raison: 'source introuvable' },
};

type Appel = { type: 'footnote' | 'endnote'; id: number; phrase: string; quote?: string };

const LONGUEUR_CIBLE = 160;

function avantAppel(texte: string) {
  const fin = texte.trim();
  return fin.length <= LONGUEUR_CIBLE ? fin : fin.slice(-LONGUEUR_CIBLE).replace(/^\S*\s+/, '');
}

async function appels(archive: JSZip): Promise<Appel[]> {
  const xml = await archive.file('word/document.xml')?.async('string');
  if (!xml) throw new DocxNoteCitationError('Document Word illisible.', 400, 'Cannot read document as a DOCX file.');
  const vus = new Map<string, Appel>();
  for (const paragraphe of [...parseXml(xml).getElementsByTagNameNS(WORD_NAMESPACE, 'p')]) {
    let texte = '';
    for (const element of [...paragraphe.getElementsByTagNameNS(WORD_NAMESPACE, '*')]) {
      if (element.localName === 't') texte += element.textContent ?? '';
      if (element.localName !== 'footnoteReference' && element.localName !== 'endnoteReference') continue;
      const type = element.localName === 'footnoteReference' ? 'footnote' : 'endnote';
      const id = Number(element.getAttributeNS(WORD_NAMESPACE, 'id'));
      const match = /(?:«([^«»]+)»|“([^“”]+)”|"([^"]+)")\s*[.,;:!?]?\s*$/u.exec(texte);
      const quote = match && (match[1] ?? match[2] ?? match[3]).trim();
      if (!vus.has(`${type}:${id}`)) vus.set(`${type}:${id}`, { type, id, phrase: avantAppel(texte), quote: quote || undefined });
    }
  }
  return [...vus.values()];
}

async function verifierExtrait(project: string, source: DocxNoteCitationSource, ambiguous: boolean, english: boolean) {
  const resultat = await resolveRecordedSource(project, source);
  if (resultat.kind === 'unavailable') return { statut: 'rouge' as const, raison: english ? LECTURE.unavailable.english : resultat.message };
  const entry = LECTURE[resultat.result.status] ?? LECTURE.unavailable;
  const lecture = { statut: entry.statut, raison: english ? entry.english : entry.raison };
  if (lecture.statut === 'rouge') return lecture;
  if (resultat.kind === 'legal' && resultat.result.requestedDate) {
    const { validityAtRequestedDate, requestedDate } = resultat.result;
    if (english && validityAtRequestedDate === 'out-of-force') {
      const limit = source.validTo && requestedDate >= source.validTo ? `End date: ${source.validTo}` : `Start date: ${source.validFrom}`;
      return { statut: 'rouge' as const, raison: `The text was not in force on ${requestedDate}. ${limit}. Check the date or the source.` };
    }
    if (validityAtRequestedDate === 'out-of-force') return { statut: 'rouge' as const, raison: `Hors vigueur au ${requestedDate}.` };
    if (validityAtRequestedDate === 'unknown') return { statut: 'jaune' as const, raison: english ? `Validity on ${requestedDate} is unknown. Check the official dates.` : `Vigueur inconnue au ${requestedDate}.` };
  }
  if (english && resultat.result.status === 'ambiguous') {
    return { statut: 'jaune' as const, raison: `The quote matches ${resultat.result.source.quotes.length} places. Link again with context.` };
  }
  if (ambiguous && lecture.statut === 'vert') return { statut: 'jaune' as const, raison: english ? 'The link is ambiguous. Link again with context.' : 'Liaison ambiguë.' };
  return lecture;
}

export async function readDocxNoteCitationOverview(project: string, filename: string, english = false): Promise<DocxNoteCitationOverview> {
  const target = await location(project, filename);
  const archive = await loadArchive(target.file);
  const notes = await appels(archive);
  if (!notes.length) return { citations: [] };
  const references = new Map<string, string>();
  const fingerprints = await noteFingerprints(archive, ['footnote', 'endnote'], references);
  const record = await readRecord(target);
  const numeros = { footnote: 0, endnote: 0 };
  const citations: DocxNoteCitationOverview['citations'] = [];
  for (const { type, id, phrase, quote: bodyQuote } of notes) {
    if (!Number.isSafeInteger(id) || id < 0) throw new DocxNoteCitationError('Identifiant de note invalide.');
    const key = `${type}:${id}`;
    const anchor = { type, id, number: ++numeros[type], excerpt: english ? references.get(key) ?? '' : phrase };
    const fingerprint = fingerprints.get(key);
    const copies = [...fingerprints].filter(([name, value]) => name.startsWith(type + ':') && value === fingerprint).length;
    const citation = fingerprint && citationOf(record, target.relativeFile, { part: 'body', type, id, fingerprint, copies });
    if (!fingerprint || !citation || !citation.sources.length) {
      citations.push({ ...anchor, quote: bodyQuote, title: english ? '' : references.get(key) || 'Référence inconnue', status: 'rouge', explanation: english ? 'No source linked. Use link_note_source.' : 'Source non liée.' });
      continue;
    }
    const ambiguousAnchor = copies > 1 || (citation.status === 'ambiguous' && !citation.sources.some((entry) => entry.ambiguous));
    for (const source of citation.sources) {
      const title = source.title || source.reference;
      const stored = recordedSource(record, type, fingerprint, source.id, id);
      const passages = new Map(source.quotes.map((item) => [JSON.stringify([item.quote, item.sheet, item.cell]), item]));
      for (const item of passages.values()) {
        const quote = bodyQuote && citation.sources.length === 1 && passages.size === 1 ? bodyQuote : item.quote;
        const check = citation.status === 'stale' || !stored
          ? { statut: 'rouge' as const, raison: english ? 'The note changed. Link the source again.' : 'La référence a changé depuis sa liaison.' }
          : await verifierExtrait(project, { ...stored, quotes: [{ ...item, quote }] }, ambiguousAnchor || !!source.ambiguous, english);
        citations.push({ ...anchor, title, quote, status: check.statut, explanation: check.raison });
      }
    }
  }
  return { citations };
}

async function sourceOverview(project: string, filename: string) {
  const { citations } = await readDocxNoteCitationOverview(project, filename);
  return citations.map(({ type, number, title, quote, status, explanation, excerpt }) => ({
    type, number, titre: title, statut: status,
    explication: quote ? `« ${quote} » — ${explanation}` : explanation ?? '',
    ...(excerpt ? { cible: excerpt } : {}),
  }));
}

export async function checkDocxSources(project: string, filename: string): Promise<WorkflowElement[]> {
  return (await sourceOverview(project, filename)).map(({ type: _type, number: _number, ...element }) => element);
}

export async function summarizeDocxSources(project: string, filename: string): Promise<DocxNoteSourcesCompact> {
  const summary: DocxNoteSourcesCompact = { counts: { vert: 0, jaune: 0, rouge: 0 }, anomalies: [] };
  for (const { type, number, titre, statut, explication, cible } of await sourceOverview(project, filename)) {
    summary.counts[statut] += 1;
    if (statut !== 'vert') summary.anomalies.push({ type, number, titre, statut, explication, cible });
  }
  return summary;
}

export async function checkAgentSources(project: string, filename: string, compact: boolean) {
  if (!filename.toLowerCase().endsWith('.docx')) throw new DocxNoteCitationError('Document DOCX requis.', 403, 'document must be a DOCX file.');
  const { citations } = await readDocxNoteCitationOverview(project, filename, true);
  const statuses = { vert: 'verified', jaune: 'warning', rouge: 'error' } as const;
  const elements = citations.map(({ type, number, title, status, explanation, excerpt }) => ({
    type, number, source: title, status: statuses[status], explanation, note_text: excerpt,
  }));
  if (!compact) return { elements };
  const counts = { verified: 0, warning: 0, error: 0 };
  for (const element of elements) counts[element.status]++;
  return { summary: { counts, issues: elements.filter(element => element.status !== 'verified') } };
}
