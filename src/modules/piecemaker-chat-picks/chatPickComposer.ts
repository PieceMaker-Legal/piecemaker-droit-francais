import { activeProject } from '@/piecemaker/chat/fileRef';
import { authenticatedFetch } from '@/shared/api';

type Card = { titre: string; tab?: string; comment?: boolean; nature?: string; note?: string; fichier?: string; debut?: number; fin?: number; identifiant?: string; valeur?: string; scenario?: string; demande?: string };
type Thread = { card: Card; feature: string; id: string };
type Pending = { target: HTMLTextAreaElement; original: string; full: string; threads: Thread[]; docxCited: boolean };

const CATALA_TAB = 'plugin:piecemaker-catala';
const CATALA_CARD_EVENT = 'piecemaker:catala-card-pick';
const PICK_EVENTS = ['piecemaker:chat-pick', CATALA_CARD_EVENT];
const FORM = 'form[data-slot="prompt-input"]';
const FIELD = 'textarea[data-slot="prompt-input-textarea"]';
const WATCH_INTERVAL = 200;
const WATCH_ROUNDS = 150;

const STYLES = `
.pmc-picks{display:flex;flex-wrap:wrap;gap:6px;width:100%;padding:8px 12px 0}
.pmc-picks[hidden]{display:none}
.pmc-pick{display:inline-flex;align-items:center;gap:6px;max-width:100%;padding:2px 4px 2px 10px;border:1px solid hsl(var(--border));border-radius:999px;background:hsl(var(--muted));color:hsl(var(--foreground));font-size:12px;line-height:20px}
.pmc-pick>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pmc-pick>button{display:inline-flex;align-items:center;justify-content:center;width:18px;height:18px;border:0;border-radius:999px;background:none;color:hsl(var(--muted-foreground));font-size:14px;line-height:1;cursor:pointer}
.pmc-pick[data-commented]{border-color:hsl(var(--primary))}
.pmc-pick>button[aria-pressed="true"]{background:hsl(var(--primary));color:hsl(var(--primary-foreground))}
.pmc-pick>button:hover{background:hsl(var(--border));color:hsl(var(--foreground))}
`;

const escape = (text: string) => text.replace(/[&<>"]/g, (sign) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[sign]!);
const heading = (card: Card) => `${card.nature || 'Carte'} « ${card.titre.replace(/[[\]]/g, '')} »`;
const lines = (card: Card) => (card.debut ? (card.fin && card.fin > card.debut ? `lignes ${card.debut} à ${card.fin}` : `ligne ${card.debut}`) : '');
const featureOf = (card: Card) => (card.tab === CATALA_TAB ? 'catala' : 'case');
const threadLine = (thread: Thread) => `${cardReference(thread.card)} — commentaire : FeatureComments read feature=${thread.feature} thread_id=${thread.id}`;
const place = (card: Card) => [card.fichier, card.fichier && lines(card)].filter(Boolean).join(', ');

export function cardReference(card: Card): string {
  if (card.demande) return card.demande;
  const label = heading(card);
  const link = card.fichier ? `[${label}](${card.fichier}${card.debut ? `:${card.debut}` : ''}${card.fin && card.debut && card.fin > card.debut ? ` "${lines(card)}"` : ''})` : label;
  const name = card.identifiant ? `\`${card.identifiant.replace(/`/g, '')}\`` : '';
  const value = card.valeur ? `${name ? '= ' : 'valeur '}${card.valeur.replace(/\s+/g, ' ').trim()}` : '';
  const state = [[name, value].filter(Boolean).join(' '), card.scenario && value ? `scénario ${card.scenario}` : ''].filter(Boolean).join(', ');
  return [link, state, card.note?.replace(/\s+/g, ' ').trim()].filter(Boolean).join(' — ');
}

export const DOCX_CITED_EVENT = 'piecemaker:docx-cited';

export function startChatPickComposer(): () => void {
  let cards: Card[] = [];
  let pending: Pending | null = null;
  let watch = 0;
  const style = document.createElement('style');
  style.textContent = STYLES;
  document.head.append(style);
  const row = document.createElement('div');
  row.className = 'pmc-picks';
  row.hidden = true;

  const form = () => document.querySelector(`[data-chat-picks-target] ${FORM}`) ?? document.querySelector(FORM);
  const field = () => form()?.querySelector<HTMLTextAreaElement>(FIELD) ?? null;
  const write = (target: HTMLTextAreaElement, value: string) => {
    Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')!.set!.call(target, value);
    target.dispatchEvent(new window.Event('input', { bubbles: true }));
  };
  const documentChip = document.createElement('span');
  documentChip.className = 'pmc-pick';
  const name = document.createElement('span');
  documentChip.append(name);
  const partyChip = document.createElement('span');
  partyChip.className = 'pmc-pick';
  const openParty = (form: Element | null | undefined) => form?.closest('.pm-main-chat')
    ?.closest('[data-ide="true"], [data-ide="mobile"]')
    ?.querySelector<HTMLElement>('[data-ide-files="true"][data-tree-visible="true"] [data-ide-dossier="parties"]:not([hidden]) [data-ide-party]');
  const attach = () => {
    const target = form();
    if (target && row.parentElement !== target) target.prepend(row);
    const path = target?.closest<HTMLElement>('[data-ide-path]')?.dataset.idePath;
    if (path) {
      if (documentChip.title !== path) {
        documentChip.title = path;
        name.textContent = path.split(/[\\/]/).pop() ?? path;
      }
      if (documentChip.parentElement !== row) row.prepend(documentChip);
    } else documentChip.remove();
    const party = openParty(target);
    if (party) {
      const label = party.querySelector('[data-profile-name]')?.textContent || party.dataset.ideParty;
      const title = `Fiche · ${label}`;
      if (partyChip.textContent !== title) partyChip.textContent = title;
      if (partyChip.parentElement !== row) row.append(partyChip);
    } else partyChip.remove();
    const hidden = !party && !path && !cards.length;
    if (row.hidden !== hidden) row.hidden = hidden;
  };
  const paint = () => {
    row.innerHTML = cards.map((card, index) => `<span class="pmc-pick"${card.comment ? ' data-commented' : ''} title="${escape(place(card))}"><span>${escape(card.demande ? card.titre : heading(card))}</span>${card.demande ? '' : `<button type="button" data-comment="${index}" aria-pressed="${Boolean(card.comment)}" aria-label="Commenter">💬</button>`}<button type="button" data-remove="${index}" aria-label="Retirer">×</button></span>`).join('');
    attach();
  };
  const stopWatch = () => { window.clearInterval(watch); watch = 0; };
  const clear = () => { stopWatch(); cards = []; paint(); };
  const startWatch = () => {
    stopWatch();
    let rounds = 0;
    watch = window.setInterval(() => {
      if (field()?.value === '') clear();
      else if (++rounds >= WATCH_ROUNDS) stopWatch();
    }, WATCH_INTERVAL);
  };

  const pick = (event: Event) => {
    const detail = (event as CustomEvent<Card>).detail;
    if (!detail?.titre) return;
    const card = { ...detail, tab: detail.tab ?? (event.type === CATALA_CARD_EVENT ? CATALA_TAB : undefined) };
    if (card.demande) cards = cards.filter((other) => !other.demande);
    if (card.nature === 'Passage') cards = cards.filter((other) => other.nature !== 'Passage');
    if (!cards.some((other) => other.titre === card.titre && other.fichier === card.fichier && other.debut === card.debut)) cards.push(card);
    paint();
    field()?.focus();
  };
  const remove = (event: Event) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-remove], [data-comment]');
    if (!button) return;
    if (button.dataset.comment !== undefined) cards[Number(button.dataset.comment)].comment = !cards[Number(button.dataset.comment)].comment;
    else cards.splice(Number(button.dataset.remove), 1);
    paint();
  };
  const sending = (event: Event) => {
    if (pending) return;
    const origin = event.target as Element | null;
    if (!origin?.closest) return;
    if (event.type === 'keydown') {
      const key = event as KeyboardEvent;
      if (key.key !== 'Enter' || key.shiftKey || key.isComposing || !origin.matches(FIELD)) return;
    } else if (event.type === 'click') {
      if (!origin.closest?.(`${FORM} button[type="submit"]`)) return;
    } else if (!origin.matches?.(FORM)) return;
    const sourceForm = origin.closest(FORM);
    const target = sourceForm?.querySelector<HTMLTextAreaElement>(FIELD);
    if (!target) return;
    const docx = sourceForm?.closest<HTMLElement>('[data-docx-path]')?.dataset.docxPath;
    const path = docx ?? sourceForm?.closest<HTMLElement>('[data-ide-path]')?.dataset.idePath;
    const picks = sourceForm === row.parentElement ? cards : [];
    const original = target.value;
    const party = openParty(sourceForm)?.dataset.ideParty;
    if (!picks.length && ((!path && !party) || !original.trim())) return;
    if (original.trimStart().startsWith('/')) return;
    const documentContext = path && !picks.some(card => !card.demande && card.fichier === path)
      ? `${docx ? 'Document Word ouvert' : 'Document ouvert dans l’IDE'} : ${JSON.stringify(path)}` : '';
    const threads = picks.filter((card) => card.comment).map((card) => ({ card, feature: featureOf(card), id: window.crypto.randomUUID().slice(0, 8) }));
    const partyContext = party ? `Fiche ouverte dans l’IDE (sql, piecemaker_nodes.id, project_id = dossier()) : ${JSON.stringify(party)}` : '';
    const full = [original.trimEnd(), documentContext, partyContext, picks.map((card) => { const thread = threads.find((entry) => entry.card === card); return thread ? threadLine(thread) : cardReference(card); }).join('\n')].filter(Boolean).join('\n\n');
    stopWatch();
    write(target, full);
    pending = { target, original, full, threads, docxCited: Boolean(docx) };
  };
  const settled = (event: Event) => {
    if (!pending) return;
    const { target, original, full, threads, docxCited } = pending;
    pending = null;
    if (target.value === full) write(target, original);
    if (event.type !== 'submit' && !event.defaultPrevented) return;
    if (docxCited) target.form?.dispatchEvent(new CustomEvent(DOCX_CITED_EVENT, { bubbles: true }));
    if (!cards.length || target.form !== row.parentElement) return;
    for (const thread of threads) {
      thread.card.comment = false;
      const { tab, titre: title, nature: kind, fichier: file, debut: start, fin: end } = thread.card;
      void authenticatedFetch(`/api/piecemaker/feature-comments?${new URLSearchParams({ projectId: activeProject() })}`, {
        method: 'POST',
        body: JSON.stringify({ feature: thread.feature, id: thread.id, text: original.trim() || heading(thread.card), anchor: { tab, title, kind, file, start, end } }),
      }).catch(() => undefined);
    }
    if (threads.length) paint();
    if (target.value === '') clear();
    else startWatch();
  };
  const typed = (event: Event) => { if (event.isTrusted) stopWatch(); };

  const observer = new window.MutationObserver(attach);
  observer.observe(document.body, { childList: true, subtree: true, attributeFilter: ['data-ide-path', 'data-tree-visible', 'data-ide-party', 'hidden'] });
  row.addEventListener('click', remove);
  for (const type of PICK_EVENTS) window.addEventListener(type, pick);
  window.addEventListener('input', typed, true);
  for (const type of ['keydown', 'click', 'submit']) {
    window.addEventListener(type, sending, true);
    window.addEventListener(type, settled);
  }
  attach();

  return () => {
    observer.disconnect();
    stopWatch();
    for (const type of PICK_EVENTS) window.removeEventListener(type, pick);
    window.removeEventListener('input', typed, true);
    for (const type of ['keydown', 'click', 'submit']) {
      window.removeEventListener(type, sending, true);
      window.removeEventListener(type, settled);
    }
    row.remove();
    style.remove();
  };
}
