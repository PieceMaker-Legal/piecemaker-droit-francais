import JSZip from 'jszip';

import type { DocxNoteSourcesCompact, DocxNoteCitationOverview, DocxNoteCitationSource } from '../../../shared/piecemaker/docx-note-citations.js';
import type { WorkflowElement, WorkflowStatut } from '../../../shared/piecemaker/workflows.js';

import { citationOf, DocxNoteCitationError, loadArchive, location, noteFingerprints, parseXml, readRecord, recordedSource, resolveRecordedSource } from './docx-note-citations.service.js';

const WORD_NAMESPACE = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
const ORDRE: WorkflowStatut[] = ['vert', 'jaune', 'rouge'];
const LECTURE: Record<string, { statut: WorkflowStatut; raison: string }> = {
  verified: { statut: 'vert', raison: 'extrait retrouvé mot pour mot' },
  ambiguous: { statut: 'jaune', raison: 'extrait présent à plusieurs endroits' },
  partial: { statut: 'jaune', raison: 'copie partielle de la source' },
  'cached-later': { statut: 'jaune', raison: 'version de la source postérieure à la date demandée' },
  stale: { statut: 'rouge', raison: 'la source a changé depuis la liaison' },
  unavailable: { statut: 'rouge', raison: 'source introuvable' },
};

type Appel = { type: 'footnote' | 'endnote'; id: number; phrase: string };

const LONGUEUR_CIBLE = 160;

function avantAppel(texte: string) {
  const fin = texte.trim();
  return fin.length <= LONGUEUR_CIBLE ? fin : fin.slice(-LONGUEUR_CIBLE).replace(/^\S*\s+/, '');
}

async function appels(archive: JSZip): Promise<Appel[]> {
  const xml = await archive.file('word/document.xml')?.async('string');
  if (!xml) throw new DocxNoteCitationError('Document Word illisible.');
  const vus = new Map<string, Appel>();
  for (const paragraphe of [...parseXml(xml).getElementsByTagNameNS(WORD_NAMESPACE, 'p')]) {
    let texte = '';
    for (const element of [...paragraphe.getElementsByTagNameNS(WORD_NAMESPACE, '*')]) {
      if (element.localName === 't') texte += element.textContent ?? '';
      if (element.localName !== 'footnoteReference' && element.localName !== 'endnoteReference') continue;
      const type = element.localName === 'footnoteReference' ? 'footnote' : 'endnote';
      const id = Number(element.getAttributeNS(WORD_NAMESPACE, 'id'));
      if (!vus.has(`${type}:${id}`)) vus.set(`${type}:${id}`, { type, id, phrase: avantAppel(texte) });
    }
  }
  return [...vus.values()];
}

async function verifierNote(project: string, relativeFile: string, record: Awaited<ReturnType<typeof readRecord>>, fingerprints: Map<string, string>, { type, id }: Appel) {
  if (!Number.isSafeInteger(id) || id < 0) throw new DocxNoteCitationError('Identifiant de note invalide.');
  const fingerprint = fingerprints.get(`${type}:${id}`);
  if (!fingerprint) return { statut: 'rouge' as const, explication: 'Aucune source liée à cette note.', sources: [] };
  const copies = [...fingerprints].filter(([key, value]) => key.startsWith(type + ':') && value === fingerprint).length;
  const citation = citationOf(record, relativeFile, { part: 'body', type, id, fingerprint, copies });
  if (citation.status === 'stale') return { statut: 'rouge' as const, explication: 'La note a changé depuis sa liaison à ses sources.', sources: citation.sources };
  if (!citation.sources.length) return { statut: 'rouge' as const, explication: 'Aucune source liée à cette note.', sources: citation.sources };
  const lectures = await Promise.all(citation.sources.map(async (source) => {
    const resultat = await resolveRecordedSource(project, recordedSource(record, type, fingerprint, source.id, id));
    const lecture = LECTURE[resultat.kind === 'unavailable' ? 'unavailable' : resultat.result.status] ?? LECTURE.unavailable;
    if (resultat.kind === 'legal' && resultat.result.requestedDate && lecture.statut !== 'rouge') {
      const validity = resultat.result.validityAtRequestedDate;
      const date = resultat.result.requestedDate;
      if (validity === 'out-of-force') return { statut: 'rouge' as const, texte: `${source.title ?? source.reference} hors vigueur au ${date}.` };
      if (validity === 'unknown') return { statut: 'jaune' as const, texte: `Vigueur de ${source.title ?? source.reference} inconnue au ${date}.` };
    }
    const statut = citation.status === 'ambiguous' && lecture.statut === 'vert' ? 'jaune' : lecture.statut;
    return { statut, texte: `${source.title ?? source.reference} : ${resultat.kind === 'unavailable' ? resultat.message : lecture.raison}` };
  }));
  const statut = ORDRE[Math.max(...lectures.map((lecture) => ORDRE.indexOf(lecture.statut)))];
  return {
    statut,
    explication: lectures.map((lecture) => lecture.texte).join(' ; '),
    sources: citation.sources,
  };
}

async function sourceOverview(project: string, filename: string) {
  const target = await location(project, filename);
  const archive = await loadArchive(target.file);
  const notes = await appels(archive);
  if (!notes.length) return [];
  const fingerprints = await noteFingerprints(archive, ['footnote', 'endnote']);
  const record = await readRecord(target);
  const numeros = { footnote: 0, endnote: 0 };
  const elements: Array<WorkflowElement & { type: Appel['type']; id: number; number: number; sources: DocxNoteCitationSource[] }> = [];
  for (const appel of notes) {
    numeros[appel.type] += 1;
    const verification = await verifierNote(project, target.relativeFile, record, fingerprints, appel);
    elements.push({
      titre: `${appel.type === 'footnote' ? 'Note' : 'Note de fin'} ${numeros[appel.type]}`,
      type: appel.type,
      id: appel.id,
      number: numeros[appel.type],
      ...verification,
      ...(appel.phrase ? { cible: appel.phrase } : {}),
    });
  }
  return elements;
}

export async function readDocxNoteCitationOverview(project: string, filename: string): Promise<DocxNoteCitationOverview> {
  const notes = await sourceOverview(project, filename);
  return {
    notes: notes.map(({ type, id, number, cible, statut, sources, explication }) => ({
      type, id, number, excerpt: cible ?? '', status: statut, explanation: explication,
      sources,
    })),
  };
}

export async function checkDocxSources(project: string, filename: string): Promise<WorkflowElement[]> {
  return (await sourceOverview(project, filename)).map(({ type: _type, id: _id, number: _number, sources: _sources, ...element }) => element);
}

export async function summarizeDocxSources(project: string, filename: string): Promise<DocxNoteSourcesCompact> {
  const summary: DocxNoteSourcesCompact = { counts: { vert: 0, jaune: 0, rouge: 0 }, anomalies: [] };
  for (const { type, number, titre, statut, explication, cible } of await sourceOverview(project, filename)) {
    summary.counts[statut] += 1;
    if (statut !== 'vert') summary.anomalies.push({ type, number, titre, statut, explication, cible });
  }
  return summary;
}
