import type { Reasoning, Step } from './graph.js';

export const escape = (value: string) => value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
export const container = (step: Step) => step.answer && (step.value.startsWith('{') || step.name.includes('|'));
const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
export const date = (text: string) => text.replace(/\|?(\d{4})-(\d{2})-(\d{2})\|?/g, (_, year, month, day) => `${Number(day) === 1 ? '1er' : Number(day)} ${MONTHS[Number(month) - 1]} ${year}`);
const number = (value: number, digits = 3) => value.toLocaleString('fr-FR', { maximumFractionDigits: digits });
const ratio = (text: string) => { const [a, b] = text.split('/').map(Number); return b ? a / b : a; };

export const bare = (value: string) => value.trim().replace(/\s*\(\)$/, '');

const NATIVE_DURATION = /^\[-?\d+ (?:year|month|day)s?(?:, -?\d+ (?:year|month|day)s?)*\]$/;
const NATIVE_UNITS: Record<string, string> = { year: 'an', month: 'mois', day: 'jour' };
const counted = (value: number, unit: string) => `${number(value)} ${unit}${Math.abs(value) < 2 || unit.endsWith('s') ? '' : 's'}`;
const duration = (value: string) => [...value.matchAll(/(-?\d+) (year|month|day)/g)].map(([, count, unit]) => counted(Number(count), NATIVE_UNITS[unit])).join(', ').replace(/, (?=[^,]*$)/, ' et ');
const statedUnit = (label: string, decimal: boolean) => {
  const text = label.normalize('NFC').toLowerCase().replace(/[\s_'’()]+/g, '_').replace(/^_|_$/g, '');
  const unit = (text.match(/^(minutes|heures|jours|semaines|années|annees|ans)(?=_|$)/) ?? text.match(/^nombre_d(?:e_)?_?(minutes|heures|jours|semaines|mois|années|annees|ans)(?=_|$)/) ?? text.match(/_en_(minutes|heures|jours|semaines|mois|années|annees|ans)$/) ?? (decimal ? text.match(/^(mois)(?=_|$)/) : null))?.[1];
  return unit === 'mois' ? unit : unit?.replace('annees', 'années').slice(0, -1) ?? '';
};

export const structured = (value: string) => !NATIVE_DURATION.test(value.trim()) && /^(?:\[|(?:[\p{L}_][\p{L}\p{N}_]*\s*)?\{)/u.test(value);

export function display(step: Step) {
  const value = bare(step.value);
  if (structured(value)) {
    try {
      const qualification = JSON.parse(value)?.qualification;
      return typeof qualification === 'string' ? qualification : '';
    } catch { return ''; }
  }
  if (NATIVE_DURATION.test(value)) return duration(value);
  const type = step.type.toLowerCase();
  if (/^vrai$/i.test(value)) return 'Oui';
  if (/^faux$/i.test(value)) return 'Non';
  if (type === 'argent' || type === 'money' || /^\$[\d,]+(?:\.\d+)?$/.test(value)) {
    const amount = Number(value.replace(/[$,\s€]/g, ''));
    return Number.isFinite(amount) ? `${number(amount, 2)} €` : value;
  }
  if (type === 'date' || /^\|?\d{4}-\d{2}-\d{2}\|?$/.test(value)) return date(value);
  if ((type === 'décimal' || type === 'decimal' || type === 'entier' || type === 'integer') && /^-?[\d.]+(?:\/[\d.]+)?$/.test(value)) {
    const decimal = type === 'décimal' || type === 'decimal';
    const unit = statedUnit(step.name, decimal) || statedUnit(step.title, decimal);
    return unit ? counted(ratio(value), unit) : number(ratio(value));
  }
  return value || 'Indéterminé';
}

export function tone(step: Step) {
  const value = structured(step.value) ? display(step) || step.value : bare(step.value);
  if (/^(?:Confirmé|Établi)$/i.test(value)) return 'ok';
  if (/^(?:Réfuté|Écarté)$/i.test(value)) return 'ko';
  if (/^(?:Inconnu|Indéterminé|Disputé|Contesté|Non Tranchée|null|None|)$/i.test(value)) return 'warn';
  if (step.kind === 'rule' && /^Vrai$/i.test(value)) return 'ok';
  if (step.kind === 'rule' && /^Faux$/i.test(value)) return 'ko';
  return 'neutral';
}

export const prose = (text: string, human: (text: string) => string) => date(text).replace(/[\p{L}_][\p{L}\p{N}_]*/gu, (word) => /^(?:et|ou|non)$/.test(word) || /^(?:janvier|février|mars|avril|mai|juin|juillet|août|septembre|octobre|novembre|décembre|1er)$/.test(word) ? word : /_/.test(word) ? human(word) : word)
    .replace(/(\d+) jour\b/g, (_, n) => `${n} jour${n === '1' ? '' : 's'}`).replace(/(\d+) an\b/g, (_, n) => `${n} an${n === '1' ? '' : 's'}`).replace(/(\d+) mois\b/g, '$1 mois')
    .replace(/>=/g, '≥').replace(/<=/g, '≤').replace(/\s\*\s/g, ' × ').replace(/\s\/\s/g, ' ÷ ').replace(/\s=\s/g, ' = ').replace(/\((?:décimal|argent) de ([^()]+)\)/g, '$1');

export function formula(step: Step, human: (text: string) => string) {
  const definitions = step.origins.filter((origin) => origin.selected && origin.role === 'definition');
  if (structured(step.value)) return definitions.find((origin) => origin.overrides)?.comment || definitions[0]?.comment || '';
  const body = (definitions.find((origin) => !origin.overrides) ?? definitions[0])?.body ?? '';
  const text = body.replace(/^\s*#.*$/gm, '').replace(/\s+/g, ' ').match(/(?:^|\s)égal à\s+(.+)$/)?.[1]?.trim() ?? step.expression;
  const plain = text.replace(/^qualifier de\s*\((.*)\)$/, '$1').replace(/^qualifier de\s+/, '');
  if (!plain || structured(step.value) || structured(plain) || /\b(?:cumul|qualifier|selon|si|soit|existe|pour)\b/.test(plain)) return '';
  return prose(plain, human);
}

export type Mode = 'litigation' | 'transactional';
type Words = { root: string; outcome: string; rule: string; exception: string; fact: string; yes: string; no: string; open: string; reserve: string; clear: string; others: string; othersNote: string; overridden: string; unused: string; factOpen: string; lawMissing: string; facts: [string, string] };
export const WORDS: Record<Mode, Words> = {
  litigation: { root: 'Prétention', outcome: 'Conclusion', rule: 'Condition', exception: 'Exception', fact: 'Fait', yes: 'Prétention fondée', no: 'Prétention non fondée', open: 'Issue indéterminée', reserve: 'Sous réserve de', clear: 'aucun fait indéterminé, aucune pièce ni aucun fondement manquant, aucune citation introuvable', others: 'Autres résultats du programme', othersNote: 'Calculés dans ce scénario, ils ne fondent pas la prétention.', overridden: 'Principe écarté', unused: 'Exception non retenue', factOpen: 'Indéterminé', lawMissing: 'Fondement à préciser', facts: ['fait indéterminé', 'faits indéterminés'] },
  transactional: { root: 'Stipulation', outcome: 'Effet', rule: 'Condition de la clause', exception: 'Dérogation', fact: 'Hypothèse', yes: 'La stipulation joue', no: 'La stipulation ne joue pas', open: 'Effet indéterminé', reserve: 'À vérifier', clear: 'aucune hypothèse non renseignée, aucune clause à rattacher, aucune citation introuvable', others: 'Autres effets du contrat', othersNote: 'Calculés dans ce cas de figure, ils ne servent pas cette stipulation.', overridden: 'Clause écartée', unused: 'Dérogation non retenue', factOpen: 'Non renseignée', lawMissing: 'Clause à rattacher', facts: ['hypothèse non renseignée', 'hypothèses non renseignées'] },
};
export const modeOf = (model: Reasoning): Mode => model.mode === 'transactional' ? 'transactional' : 'litigation';
export const plural = (count: number, [one, many]: [string, string]) => `${count} ${count > 1 ? many : one}`;

export type Proof = { state: 'ok' | 'warn' | 'ko' | 'neutral'; text: string };
export function proofOf(step: Step, model: Reasoning): Proof | null {
  const mode = modeOf(model);
  if (step.kind === 'fact') {
    const pieces = step.sources.filter((source) => source.kind === 'piece');
    if (!pieces.length) return mode === 'transactional' || step.parents.length ? null : { state: 'warn', text: 'Pièce à rattacher' };
    if (pieces.some((piece) => piece.status === 'failed')) return { state: 'ko', text: 'Citation introuvable dans la pièce' };
    return { state: 'neutral', text: pieces.length > 1 ? `${pieces.length} pièces citées` : 'Pièce citée' };
  }
  if (step.kind === 'rule' && step.issue) return { state: 'warn', text: WORDS[mode].lawMissing };
  if (step.sources.some((source) => source.status === 'failed')) return { state: 'ko', text: 'Citation introuvable dans la source' };
  return null;
}
