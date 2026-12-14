import type { ReviewItem, ReviewPlan, ReviewProvider, ReviewReport } from '../../../shared/piecemaker/mapping-review.js';
import { detectedLegalForm } from './party-codes.js';
import { reviewApi } from './api.js';
import { askConfirm, askEntity } from './editors.js';
import { escapeHtml, kindLabels } from './views.js';

const names = { claude: 'Claude', codex: 'Codex', mistral: 'Mistral' };
const verdicts = { ok: 'Cohérente', incertain: 'Incertaine', ajout: 'Ajout proposé', type: 'Catégorie à vérifier', fusion: 'Fusion possible', doublon: 'Doublon possible', ignorer: 'Écartée' };
const groups = ['Incertaines', 'Anomalies', 'Ajouts proposés', 'Cohérentes', 'Écartées'];
const group = (item: ReviewItem) => ({ incertain: 0, type: 1, fusion: 1, doublon: 1, ajout: 2, ok: 3, ignorer: 4 })[item.verdict];
const button = 'piecemaker-button piecemaker-button--glass piecemaker-button--sm';

function reportMarkup(report: ReviewReport) {
  const labels = new Map(report.items.map(item => [item.id, item.label]));
  const passage = (text: string) => escapeHtml(text.replace(/T(\d+)/g, (_, id) => labels.get(Number(id)) ?? '[entité validée]'));
  const sorted = [...report.items].sort((a, b) => group(a) - group(b) || a.label.localeCompare(b.label, 'fr'));
  const counts = groups.map((_, i) => sorted.filter(item => group(item) === i).length);
  const bars = counts.map((n, i) => n ? `<span data-tone="${i}" style="flex:${n}"></span>` : '').join('');
  const legend = groups.map((label, i) => counts[i] ? `<button type="button" data-tone="${i}" data-filter="${i}" aria-pressed="false">${label} <b>${counts[i]}</b></button>` : '').join('');
  return `<div class="pmd-review-chart" aria-hidden="true">${bars}</div><div class="pmd-review-filters">${legend}</div>
    <div class="pmd-review-items">${sorted.map(item => {
      const proposed = !item.nodeId;
      const form = proposed && item.kind === 'company' && item.verdict !== 'ignorer'
        ? `<label>Forme juridique <input class="pmd-mapping-input" maxlength="120" data-new-form="${item.id}" placeholder="Non détectée" value="${escapeHtml(detectedLegalForm(item.label))}"></label>` : '';
      const decision = group(item) <= 2 ? `<select data-choice="${item.id}" aria-label="Décision pour ${escapeHtml(item.label)}" required>
        ${item.verdict === 'ajout' ? '' : '<option value="">À décider</option>'}
        ${proposed ? '<option value="add">Ajouter</option><option value="skip">Écarter</option>' : '<option value="keep">Conserver</option>'}
      </select>` : '';
      return `<div class="pmd-review-item" data-tone="${group(item)}">
        <details><summary><b>${escapeHtml(item.label)}</b> · ${kindLabels[item.kind]} <span>${verdicts[item.verdict]}</span></summary>
        <p>${item.passage ? `<b>${escapeHtml(item.piece)}</b><br>${passage(item.passage)}` : 'Aucun passage exploitable pour cette entité.'}</p>
        ${item.nodeId ? `<button type="button" class="${button}" data-inspect="${escapeHtml(item.nodeId)}">Voir dans le mapping</button>` : ''}</details>${form}${decision}</div>`;
    }).join('')}</div>`;
}

async function choose(root: HTMLElement, providers: ReviewProvider[]) {
  if (providers.length === 1) return providers[0];
  const id = await askEntity(root, 'Choisir le fournisseur de la revue', providers.map(({ provider, model }) => ({
    id: provider, label: names[provider], detail: model,
  })));
  return providers.find(choice => choice.provider === id);
}

export function bindMappingReview(root: HTMLElement, layer: HTMLElement, projectId: string, done: (date: string) => Promise<void>) {
  const start = layer.querySelector<HTMLButtonElement>('[data-review-plan]')!;
  const status = layer.querySelector<HTMLElement>('[data-review-status]')!;
  const host = layer.querySelector<HTMLElement>('[data-review-report]')!;
  const footer = layer.querySelector<HTMLElement>('.pmd-mapping-footer')!;
  const validate = footer.querySelector<HTMLButtonElement>('[data-validate-mapping]');
  const final = document.createElement('button');
  final.type = 'button';
  final.className = 'piecemaker-button piecemaker-button--black piecemaker-button--sm';
  final.dataset.reviewValidate = '';
  final.textContent = 'Valider les décisions et le mapping';
  final.hidden = true;
  footer.appendChild(final);
  const inputs = Array.from(layer.querySelectorAll<HTMLInputElement>('[data-mapping-row] input:not([name=legalForm])'));
  const fields = () => JSON.stringify(inputs.map(field => field.value));
  const initial = fields();
  const clean = () => {
    if (fields() === initial) return true;
    status.textContent = 'Enregistrez vos modifications puis rouvrez le mapping avant de poursuivre.';
    return false;
  };
  const error = (cause: unknown) => { status.textContent = cause instanceof Error ? cause.message : 'Vérification indisponible.'; };
  let report: ReviewReport | undefined;
  const show = (result: ReviewReport) => {
    report = result;
    status.textContent = `${names[result.provider]} · ${result.model} · ${result.documents} pièce(s) · ${result.calls} appel(s) · ${result.cached} lot(s) en cache`
      + (result.skipped ? ` · ${result.skipped} pièce(s) non convertie(s), hors revue` : '');
    host.innerHTML = reportMarkup(result);
    start.textContent = 'Relancer la revue';
    if (validate) validate.hidden = true;
    final.hidden = false;
    const rows = Array.from(layer.querySelectorAll<HTMLFormElement>('[data-mapping-row]'));
    const urgent = new Set(result.items.filter(item => item.verdict === 'incertain').map(item => item.nodeId));
    for (const row of rows) row.classList.toggle('pmd-uncertain', urgent.has(row.dataset.nodeId));
    for (const section of Array.from(layer.querySelectorAll('.pmd-mapping-category'))) {
      for (const row of Array.from(section.querySelectorAll('.pmd-uncertain')).reverse()) row.parentElement!.prepend(row);
    }
    host.querySelectorAll<HTMLButtonElement>('[data-inspect]').forEach(link => link.onclick = () => {
      rows.find(row => row.dataset.nodeId === link.dataset.inspect)?.querySelector<HTMLInputElement>('[name=label]')?.focus();
    });
    const filters = host.querySelectorAll<HTMLButtonElement>('[data-filter]');
    filters.forEach(filter => filter.onclick = () => {
      const active = filter.getAttribute('aria-pressed') === 'true' ? undefined : filter.dataset.filter;
      filters.forEach(other => other.setAttribute('aria-pressed', String(other.dataset.filter === active)));
      host.querySelectorAll<HTMLElement>('.pmd-review-item').forEach(row => row.hidden = !!active && row.dataset.tone !== active);
    });
  };
  const launch = async (plan: ReviewPlan, choice: ReviewProvider) => {
    if (!clean() || !layer.isConnected) return;
    const controller = new AbortController();
    const observer = new window.MutationObserver(() => { if (!layer.isConnected) controller.abort(); });
    observer.observe(root, { childList: true });
    start.disabled = final.disabled = true;
    if (validate) validate.disabled = true;
    status.textContent = `Vérification avec ${names[choice.provider]} · ${choice.model}…`;
    host.innerHTML = `<progress aria-label="Vérification en cours"></progress> <button class="${button}" type="button">Arrêter</button>`;
    host.querySelector('button')!.onclick = () => controller.abort();
    try {
      const result = await reviewApi.run(projectId, plan.revision, choice, controller.signal);
      if (layer.isConnected && !controller.signal.aborted) show(result);
    } catch (cause) {
      host.replaceChildren();
      if (report) show(report);
      error(controller.signal.aborted ? new Error('Vérification arrêtée.') : cause);
    } finally {
      observer.disconnect();
      start.disabled = final.disabled = false;
      if (validate) validate.disabled = false;
    }
  };
  const begin = async (automatic = false) => {
    if (!clean()) return;
    start.disabled = true;
    status.textContent = 'Préparation des extraits masqués…';
    try {
      const plan = await reviewApi.plan(projectId);
      if (!layer.isConnected) return;
      if (!report && plan.report) { show(plan.report); return; }
      if (!plan.terms) { status.textContent = 'Aucun nouveau terme à vérifier.'; return; }
      if (!plan.providers.length) throw new Error('Connectez Claude, Codex ou Mistral dans les paramètres de PieceMaker.');
      const choice = await choose(root, plan.providers);
      if (!choice || !layer.isConnected) { status.textContent = 'Revue annulée.'; return; }
      if (automatic) { await launch(plan, choice); return; }
      status.textContent = `${names[choice.provider]} · ${choice.model} · ${plan.documents} pièce(s) · ${plan.calls} appel(s) maximum · ≈ ${plan.tokens.toLocaleString('fr')} jetons d’entrée`
        + (plan.skipped ? ` · ${plan.skipped} pièce(s) non convertie(s)` : '');
      const run = document.createElement('button');
      run.type = 'button';
      run.className = button;
      run.textContent = 'Lancer la vérification';
      run.dataset.reviewRun = '';
      run.onclick = () => void launch(plan, choice);
      status.append(' ', run);
    } catch (cause) { error(cause); }
    finally { start.disabled = false; }
  };
  start.onclick = () => void begin();
  const follow = async () => {
    const state = await reviewApi.status(projectId).catch(() => null);
    if (!layer.isConnected || !state || start.disabled || report) return;
    if (state.status === 'running') {
      status.textContent = state.message;
      window.setTimeout(() => { if (layer.isConnected) void follow(); }, 1800);
    } else if (state.status === 'done' || state.status === 'choice') {
      await begin(state.status === 'choice');
    } else if (state.message) status.textContent = state.message;
  };
  layer.addEventListener('pmd-review-request', () => void follow());
  void follow();
  final.onclick = async () => {
    if (!report || !clean() || !layer.isConnected) return;
    const choices = Array.from(host.querySelectorAll<HTMLSelectElement>('[data-choice]'));
    const undecided = choices.find(field => !field.value);
    if (undecided) {
      host.querySelectorAll<HTMLElement>('.pmd-review-item').forEach(row => row.hidden = false);
      host.querySelectorAll('[data-filter]').forEach(filter => filter.setAttribute('aria-pressed', 'false'));
      undecided.focus();
      undecided.reportValidity();
      return;
    }
    const selected = choices.filter(field => field.value === 'add').map(field => Number(field.dataset.choice));
    final.disabled = start.disabled = true;
    try {
      if (!await askConfirm(root, `Valider le mapping avec ${selected.length} ajout(s) et conserver les entités existantes ?`, 'Valider définitivement') || !layer.isConnected) return;
      const forms: Record<string, string> = {};
      layer.querySelectorAll<HTMLInputElement>('[data-mapping-row] [name=legalForm]').forEach(field => {
        if (field.value !== field.defaultValue) forms[field.closest<HTMLElement>('[data-mapping-row]')!.dataset.nodeId!] = field.value.trim();
      });
      host.querySelectorAll<HTMLInputElement>('[data-new-form]').forEach(field => {
        if (selected.includes(Number(field.dataset.newForm))) forms['new:' + field.dataset.newForm] = field.value.trim();
      });
      const result = await reviewApi.validate(projectId, report, selected, forms);
      if (!result.mappingValide) throw new Error('Validation non confirmée. Rouvrez le mapping.');
      await done(result.mappingValide);
    } catch (cause) { error(cause); }
    finally { final.disabled = start.disabled = false; }
  };
}
