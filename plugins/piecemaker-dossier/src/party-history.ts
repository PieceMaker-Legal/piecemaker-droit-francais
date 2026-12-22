import { codeRegistry, nodeCode } from './party-codes.js';
import type { BodaccSearchResult, CompanySearchResult, JsonData, KnowledgeNode, KnowledgeSnapshot, KnowledgeUpdateOperation } from './types.js';

function historyWriter(graph: KnowledgeSnapshot, companyId: string, consulteLe: string) {
  const operations: KnowledgeUpdateOperation[] = [];
  const codes = codeRegistry([...graph.nodes.map(nodeCode), ...graph.mappings.map((entry) => entry.masked), ...(graph.reservedCodes || [])]);
  const mapped = new Set(graph.mappings.map((entry) => entry.real));
  const records = new Map(graph.nodes.filter((node) => node.data.historyKey).map((node) => [node.data.historyKey, node.id]));
  function link(fromNodeId: string, toNodeId: string, relation: string, texte: string, source: string) {
    const key = { fromNodeId, toNodeId, relation };
    operations.push({ op: 'link', link: { ...key, data: { source, consulteLe } } });
    operations.push({ op: 'cite', citation: { ...key, texte, source } });
  }
  function record(key: string, relation: string, label: string, date: string, source: string, data: JsonData, sensitive: string[]) {
    const id = records.get(key) || `history:${crypto.randomUUID()}`;
    if (!records.has(key)) {
      records.set(key, id);
      operations.push({ op: 'upsertNode', node: { id, kind: 'other', label, date: /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null,
        data: { ...data, historyKey: key, source, consulteLe } } });
      for (const value of [...(source.startsWith('https://') ? [source] : []), ...sensitive]) {
        const real = value?.trim();
        if (!real || mapped.has(real) || !/[\p{L}\p{N}]/u.test(real)) continue;
        mapped.add(real);
        operations.push({ op: 'upsertMapping', mapping: { nodeId: id, real, masked: codes.next('DONNEE_FICHE') } });
      }
    }
    link(companyId, id, relation, label, source);
    return id;
  }
  return { operations, record, link };
}

function judgmentFields(value: string) {
  try {
    const parsed = JSON.parse(value);
    return { date: String(parsed.date || ''), nature: String(parsed.nature || ''), complement: String(parsed.complementJugement || '') };
  } catch {
    return { date: '', nature: '', complement: value };
  }
}

export function partyHistoryOperations(graph: KnowledgeSnapshot, company: Pick<KnowledgeNode, 'id' | 'label' | 'kind' | 'aliases' | 'data'>, result: BodaccSearchResult | null, registry?: CompanySearchResult): KnowledgeUpdateOperation[] {
  const { operations, record, link } = historyWriter(graph, company.id, result?.consulteLe || new Date().toISOString());
  const enteredCapital = company.data.capital;
  if (typeof enteredCapital === 'string' && enteredCapital && !registry?.fields.capital && !graph.mappings.some((item) => item.real === enteredCapital)) {
    record(crypto.randomUUID(), 'capital_saisi', 'Capital saisi', '', 'Saisie dans la fiche', { historyType: 'capital', capital: enteredCapital }, [enteredCapital]);
  }
  if (registry && result && registry.siren !== result.siren) throw new Error('Le SIREN des annonces diffère de la fiche du registre.');
  if (registry && !result) {
    const { fields, details, summary } = registry;
    const previous = graph.nodes.find((node) => node.data.historyType === 'registre' && node.data.details === details && node.data.summary === summary && node.data.siren === registry.siren);
    record(String(previous?.data.historyKey || crypto.randomUUID()), 'registre', 'Fiche Registre Public', '', fields.source || registry.url || 'Registre Public',
      { historyType: 'registre', details, summary, siren: registry.siren }, [fields.capital || '', fields.creationDate, ...fields.finances, ...details.split('\n').filter((line) => !/^(?:Source|Dirigeants)\s*:/.test(line)), summary]);
  }
  if (!result) return operations;
  const announcements = [...result.annonces].sort((a, b) => b.datePublication.localeCompare(a.datePublication));
  for (const item of announcements) {
    if (!item.id) throw new Error('Annonce sans identifiant BODACC.');
    const source = item.url || `BODACC ${item.id}`;
    const { date, nature, complement } = judgmentFields(item.jugement);
    const publication = record(`bodacc:${item.id}`, 'publication', item.familleAvis || item.typeAvis || 'Annonce BODACC', item.datePublication, source,
      { historyType: 'bodacc', reference: item.id, tribunal: item.tribunal, avis: item.typeAvis, ville: item.ville, commercant: item.commercant,
        capital: item.capital || '', acte: item.acte, nature, complement },
      [result.siren, item.id, item.commercant, item.ville, item.capital || '', item.acte, complement]);
    if (item.jugement && /proc[eé]dures? collectives?/i.test(item.familleAvis) && !/^dépôt/i.test(nature)) {
      const title = nature || 'Avis de procédure collective';
      const judgment = record(`jugement:${item.id}`, 'procedure_collective', title, date, source,
        { historyType: 'jugement', tribunal: item.tribunal, publication: item.datePublication, complement, reference: item.id }, []);
      link(judgment, publication, 'publié dans', title, source);
    }
  }
  for (const decision of result.decisions) {
    record(`${decision.source}:${decision.id}`, 'decision_a_verifier', decision.titre, decision.date, decision.lien,
      { historyType: 'decision', tribunal: decision.juridiction, reference: decision.id, origine: decision.source, judilibre: decision.judilibre, numeros: decision.numeros, dispositif: decision.dispositif },
      [result.siren, decision.id, ...decision.numeros, decision.judilibre || '', ...(decision.dispositif || [])]);
  }
  const rne = result.capitalRne;
  if (rne) {
    record(`rne:${result.siren}:${rne.date}`, 'registre', 'Attestation RNE', rne.date, rne.url,
      { historyType: 'rne', capital: rne.capital }, [result.siren, rne.capital]);
  }
  const publication = announcements.find((item) => item.capital && item.datePublication);
  const latest = rne && (!publication || rne.date >= publication.datePublication)
    ? { ...rne, origine: 'RNE' }
    : publication && { capital: publication.capital, date: publication.datePublication, url: publication.url, origine: 'BODACC' };
  const data = { ...company.data, historique: { consulteLe: result.consulteLe, bodaccDisponible: result.bodaccDisponible, avertissements: result.avertissements, siren: result.siren, rneDisponible: Boolean(rne) } };
  const previousDate = String(company.data.capitalDate || '');
  if (latest && (latest.date > previousDate || (latest.date === previousDate && latest.origine === 'RNE'))) {
    if (company.data.capital && !company.data.capitalImporte && !registry?.fields.capital) {
      Object.assign(data, { capitalSaisi: company.data.capital });
    }
    Object.assign(data, { capital: latest.capital, capitalImporte: latest.capital, capitalOrigine: latest.origine, capitalSource: latest.url, capitalDate: latest.date });
  }
  operations.push({ op: 'upsertNode', node: { id: company.id, kind: company.kind, label: company.label, aliases: company.aliases, data } });
  return operations;
}
