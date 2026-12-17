import { requestJson } from '../../../src/shared/authToken.js';
import { STYLES } from './styles.js';

type Context = { theme: 'dark' | 'light'; project: { name: string; path: string } | null };
type Host = { readonly context: Context; onContextChange(callback: (context: Context) => void): () => void; openFileInEditor(filePath: string): void };

type Summary = {
  url: string; id: string; title: string; description: string; icon: string | null; type: string | null;
  pinned: boolean; version: number; versions: number; created_at: string; updated_at: string; capabilities: Record<string, unknown>;
};
type Version = { version: number; label: string | null; published_at: string; files: number };
type Detail = Summary & { versions: Version[]; data_stamp: number; format?: 'docx' | 'file'; document_path?: string | null };
type Thread = { id: string; anchor: Record<string, unknown> | null; resolved: boolean; messages: Array<{ author: string; text: string; at: string }> };
type Bridge = { channel?: string; id?: string; op?: string; args?: Record<string, unknown> };
type TemplateItem = { type_url: string; name: string; title: string; description: string; intent: string; icon: string | null; source: string };
type TemplateStatus = { repository: string; branch: string; last_sync: string | null; clone: string; cloned: boolean; head: string | null; local_changes: string[]; templates: string[] };
type GalleryFilter = 'all' | 'pinned' | 'templates';

const TAB = 'plugin:piecemaker-artifacts';
const SHOW_EVENT = 'piecemaker:artifacts-show';
const SHOW_KEY = '__piecemakerArtifactsShow';
const POLL_MS = 3000;
const ICONS: Record<string, string> = { chart: 'chart', dashboard: 'chart', calendar: 'calendar', document: 'file', page: 'file', slides: 'presentation', checklist: 'check', tracker: 'check', map: 'map', table: 'table', code: 'code', timeline: 'clock' };
const ICON_PATHS: Record<string, string> = {
  chart: '<path d="M3 3v18h18"/><path d="m19 9-5 5-4-4-3 3"/>',
  calendar: '<rect x="3" y="4" width="18" height="17" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/>',
  presentation: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M12 17v4m-4 0h8M12 17l-4-4m4 4 4-4"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15m6-12v15"/>',
  table: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18m6-18v18"/>',
  code: '<path d="m8 17-5-5 5-5m8 10 5-5-5-5m-2-3-4 16"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  pin: '<path d="m16 3 5 5-4 1-3 3-1 5-2 2-1-6-6-6 2-2 5 1 3-3z"/><path d="m2 22 7-7"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
};
const icon = (name: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[name] ?? ICON_PATHS.file}</svg>`;
const escape = (value: unknown) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
const date = (value: string) => {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? '' : new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }).format(parsed);
};
const cleanups = new WeakMap<HTMLElement, () => void>();

export function mount(container: HTMLElement, api: Host) {
  unmount(container);
  const style = document.createElement('style');
  style.textContent = STYLES;
  const root = document.createElement('section');
  root.className = 'pma piecemaker-ui';
  root.setAttribute('aria-label', 'Artifacts du dossier');
  container.replaceChildren(style, root);

  let context = api.context;
  let items: Summary[] = [];
  let filter: GalleryFilter = 'all';
  let templates: TemplateItem[] = [];
  let templateStatus: TemplateStatus | null = null;
  let notice = '';
  let syncing = false;
  let current: Detail | null = null;
  let shownVersion: number | null = null;
  let frame: HTMLIFrameElement | null = null;
  let threads: Thread[] = [];
  let commentsOpen = false;
  let dataStamp = 0;
  let confirmDelete = false;
  let error = '';
  let stopped = false;
  let serialized = '';

  const project = () => context.project?.path ?? '';
  const query = (extra = '') => `projectPath=${encodeURIComponent(project())}${extra}`;
  const call = <T>(route: string, body?: unknown, method?: string) => requestJson<T>(`/api/piecemaker/${route}`, body, method);
  const focus = () => window.dispatchEvent(new CustomEvent('piecemaker:panel-focus', { detail: { tab: TAB, ...(current ? { file: current.id } : {}) } }));

  async function loadList() {
    if (!project()) { items = []; return; }
    items = await call<Summary[]>(`artifacts?${query()}`);
  }

  async function loadTemplates() {
    const [list, status] = await Promise.all([
      call<TemplateItem[]>(`artifact-templates?${query()}`),
      call<TemplateStatus>(`artifact-templates/status?${query()}`),
    ]);
    templates = list;
    templateStatus = status;
  }

  async function loadGallery() {
    if (filter === 'templates') await loadTemplates();
    else await loadList();
  }

  async function open(id: string, version: number | null = null) {
    const path = project();
    const detail = await call<Detail>(`artifacts/${id}?${query()}`);
    if (stopped || project() !== path) return;
    if (detail.format === 'docx' || detail.format === 'file') {
      if (!detail.document_path) throw new Error('Le fichier est introuvable dans ce dossier.');
      api.openFileInEditor(detail.document_path);
      return;
    }
    current = detail;
    shownVersion = version;
    if (version !== null) commentsOpen = true;
    dataStamp = current.data_stamp;
    confirmDelete = false;
    threads = await call<Thread[]>(`artifacts/${id}/comments?${query()}`).catch(() => []);
    render();
    await loadFrame();
    focus();
  }

  async function loadFrame() {
    if (!current || !frame) return;
    const { src } = await call<{ src: string }>(`artifacts/${current.id}/frame?${query(shownVersion ? `&ver=${shownVersion}` : '')}`, {});
    frame.src = src;
  }

  function postToFrame(message: Record<string, unknown>) {
    frame?.contentWindow?.postMessage({ channel: 'piecemaker-artifact', ...message }, '*');
  }

  const onMessage = async (event: MessageEvent) => {
    const message = event.data as Bridge;
    if (!frame || event.source !== frame.contentWindow || message?.channel !== 'piecemaker-artifact' || !current) return;
    if (message.op === 'ready') { postToFrame({ kind: 'theme', theme: context.theme }); return; }
    const reply = (result: unknown, failure?: { message: string; code?: string }) => postToFrame({ id: message.id, result, error: failure });
    try {
      if (message.op === 'download') {
        const { name, content, type } = message.args as { name: string; content: string; type: string };
        const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([content], { type })), download: name });
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        reply({ saved: name });
        return;
      }
      const result = await call(`artifacts/${current.id}/data?${query()}`, { op: message.op, args: message.args });
      if (message.op && !['get', 'list', 'query'].includes(message.op)) dataStamp = Date.now();
      reply(result);
    } catch (failure) {
      reply(null, { message: (failure as Error).message });
    }
  };
  window.addEventListener('message', onMessage);

  function templatesHtml() {
    const status = templateStatus;
    const cards = templates.map((template) => `
      <article class="pma-card" data-template="${escape(template.name)}" tabindex="0" title="Copier le lien du template pour le donner à l’assistant">
        <div class="pma-card-icon">${icon(ICONS[template.icon ?? ''] ?? 'file')}</div>
        <div class="pma-card-body">
          <h3>${escape(template.title)}</h3>
          ${template.description ? `<p>${escape(template.description)}</p>` : ''}
          <span class="pma-muted">${escape(template.name)} · ${escape(template.intent)} · ${template.source === 'repository' ? 'dépôt GitHub' : 'embarqué'}</span>
        </div>
      </article>`).join('');
    const head = status?.head ? ` · ${escape(status.head.split(' ')[0] ?? '')}` : '';
    const changes = status?.local_changes.length ? ` · ${status.local_changes.length} modification(s) locale(s)` : '';
    const git = status ? `
      <div class="pma-git">
        <div class="pma-git-info">
          <span><b>${status.cloned ? 'Dépôt GitHub connecté' : 'Dépôt non cloné'}</b> · ${escape(status.repository)} (${escape(status.branch)})</span>
          <span class="pma-muted"${status.local_changes.length ? ` title="${escape(status.local_changes.join('\n'))}"` : ''}>${status.last_sync ? `dernière synchro ${escape(date(status.last_sync))}` : 'jamais synchronisé'}${head}${changes}</span>
        </div>
        <button data-sync${syncing ? ' disabled' : ''}>${syncing ? 'Synchronisation…' : 'Synchroniser'}</button>
      </div>` : '';
    return `${git}
      ${templates.length ? `<div class="pma-grid">${cards}</div>` : '<p class="pma-empty">Aucun template. Synchronisez le dépôt GitHub pour charger la bibliothèque, les templates embarqués restent disponibles.</p>'}`;
  }

  function galleryHtml() {
    const shown = filter === 'pinned' ? items.filter((item) => item.pinned) : items;
    const cards = shown.map((item) => `
      <article class="pma-card" data-open="${escape(item.id)}" tabindex="0">
        <div class="pma-card-icon">${icon(ICONS[item.icon ?? ''] ?? 'file')}</div>
        <div class="pma-card-body">
          <h3>${escape(item.title)}</h3>
          ${item.description ? `<p>${escape(item.description)}</p>` : ''}
          <span class="pma-muted">v${item.version} · ${escape(date(item.updated_at))}${item.type ? ` · ${escape(item.type.replace('piecemaker://template/', ''))}` : ''}</span>
        </div>
        <button class="pma-pin" data-pin="${escape(item.id)}" title="${item.pinned ? 'Désépingler' : 'Épingler'}" aria-label="${item.pinned ? 'Désépingler' : 'Épingler'}" aria-pressed="${item.pinned}">${icon('pin')}</button>
      </article>`).join('');
    const body = filter === 'templates'
      ? templatesHtml()
      : !project() ? '<p class="pma-empty">Ouvrez un dossier.</p>'
      : shown.length ? `<div class="pma-grid">${cards}</div>`
      : `<p class="pma-empty">${filter === 'pinned' ? 'Aucun artifact épinglé.' : 'Aucun artifact. Demandez à l’assistant une page, un tableau de bord, un suivi ou une présentation : il la publie ici.'}</p>`;
    return `
      <header class="pma-bar">
        <h2>Artifacts</h2>
        <div class="pma-tabs" role="tablist">
          <button role="tab" aria-selected="${filter === 'all'}" data-filter="all">Artefacts</button>
          <button role="tab" aria-selected="${filter === 'pinned'}" data-filter="pinned">Épinglés</button>
          <button role="tab" aria-selected="${filter === 'templates'}" data-filter="templates">Templates</button>
        </div>
      </header>
      ${error ? `<p class="pma-error">${escape(error)}</p>` : ''}
      ${notice ? `<p class="pma-notice">${escape(notice)}</p>` : ''}
      ${body}`;
  }

  function threadsHtml() {
    const open = threads.filter((thread) => !thread.resolved);
    const done = threads.filter((thread) => thread.resolved);
    const one = (thread: Thread) => `
      <li class="pma-thread${thread.resolved ? ' resolved' : ''}">
        ${thread.anchor?.source === 'plannotator' ? `<span class="pma-tag">Plannotator · v${escape(thread.anchor.version)}</span>` : ''}
        ${thread.messages.map((entry) => `<p><b>${entry.author === 'lawyer' ? 'Vous' : 'Assistant'}</b> ${escape(entry.text)}</p>`).join('')}
        ${thread.resolved ? '<span class="pma-muted">Résolu</span>' : ''}
      </li>`;
    return `
      <aside class="pma-comments">
        <h3>Commentaires</h3>
        <form data-comment><textarea name="text" rows="3" placeholder="Un commentaire pour l’assistant" aria-label="Commentaire" required></textarea><button>Envoyer</button></form>
        <ul>${open.map(one).join('') || '<li class="pma-muted">Aucun fil ouvert.</li>'}</ul>
        ${done.length ? `<details><summary>${done.length} résolu(s)</summary><ul>${done.map(one).join('')}</ul></details>` : ''}
      </aside>`;
  }

  function viewerHead(detail: Detail) {
    const options = detail.versions.map((entry) => `<option value="${entry.version}"${(shownVersion ?? detail.version) === entry.version ? ' selected' : ''}>v${entry.version}${entry.label ? ` · ${escape(entry.label)}` : ''} · ${escape(date(entry.published_at))}</option>`).join('');
    const open = threads.filter((thread) => !thread.resolved).length;
    return `
      <header class="pma-bar">
        <button class="pma-back" data-back aria-label="Retour à la galerie">${icon('back')}</button>
        <h2 title="${escape(detail.url)}">${escape(detail.title)}</h2>
        <select data-version aria-label="Version">${options}</select>
        <button class="pma-pin" data-pin="${escape(detail.id)}" aria-pressed="${detail.pinned}" aria-label="${detail.pinned ? 'Désépingler' : 'Épingler'}" title="${detail.pinned ? 'Désépingler' : 'Épingler'}">${icon('pin')}</button>
        <button data-comments aria-pressed="${commentsOpen}">Commentaires${open ? ` (${open})` : ''}</button>
        <button data-copy title="Copier le lien">Lien</button>
        <button class="pma-danger" data-delete>${confirmDelete ? 'Confirmer la suppression' : 'Supprimer'}</button>
      </header>
      ${error ? `<p class="pma-error">${escape(error)}</p>` : ''}`;
  }

  let viewing: string | null = null;
  const parts = { head: '', side: '' };
  function render() {
    root.dataset.theme = context.theme;
    if (!current) {
      viewing = null;
      frame = null;
      const html = galleryHtml();
      if (html === serialized) return;
      serialized = html;
      root.innerHTML = html;
      return;
    }
    if (viewing !== current.id || !frame || !root.contains(frame)) {
      viewing = current.id;
      serialized = '';
      parts.head = parts.side = '';
      root.innerHTML = `<div data-head></div><div class="pma-view"><iframe title="${escape(current.title)}" sandbox="allow-scripts allow-forms allow-popups allow-modals allow-downloads" referrerpolicy="no-referrer"></iframe><div data-side></div></div>`;
      frame = root.querySelector('iframe');
    }
    const head = viewerHead(current);
    if (head !== parts.head) { parts.head = head; root.querySelector('[data-head]')!.innerHTML = head; }
    const side = commentsOpen ? threadsHtml() : '';
    if (side !== parts.side) { parts.side = side; root.querySelector('[data-side]')!.innerHTML = side; }
    root.querySelector('.pma-view')!.classList.toggle('with-comments', commentsOpen);
  }

  const act = async (work: () => Promise<void>) => {
    error = '';
    notice = '';
    try { await work(); } catch (failure) { error = (failure as Error).message; }
    serialized = '';
    parts.head = '';
    render();
  };

  root.addEventListener('click', (event) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>('button, [data-open]');
    if (!target) return;
    const pin = target.dataset.pin;
    if (pin) {
      event.stopPropagation();
      const pinned = !(current?.id === pin ? current.pinned : items.find((item) => item.id === pin)?.pinned);
      void act(async () => {
        await call(`artifacts/${pin}/pin?${query()}`, { pinned });
        await loadList();
        if (current) current = { ...current, pinned };
      });
      return;
    }
    if (target.dataset.filter) { filter = target.dataset.filter as GalleryFilter; void act(loadGallery); return; }
    if (target.dataset.open) { void act(() => open(target.dataset.open!)); return; }
    if (target.hasAttribute('data-back')) { current = null; commentsOpen = false; void act(loadGallery).then(focus); return; }
    if (target.dataset.template) {
      const link = `piecemaker://template/${target.dataset.template}`;
      const show = () => { notice = `Lien copié : ${link} — demandez à l’assistant de créer un artefact à partir de ce template.`; render(); };
      void navigator.clipboard?.writeText(link).then(show, () => { notice = `Template à donner à l’assistant : ${link}`; render(); });
      return;
    }
    if (target.hasAttribute('data-sync')) {
      void (async () => {
        syncing = true;
        render();
        await act(async () => {
          await call(`artifact-templates/sync?${query()}`, {});
          await loadTemplates();
          notice = 'Dépôt synchronisé (aucune publication sur GitHub).';
        });
        syncing = false;
        render();
      })();
      return;
    }
    if (!current) return;
    const id = current.id;
    if (target.hasAttribute('data-comments')) { commentsOpen = !commentsOpen; render(); return; }
    if (target.hasAttribute('data-copy')) { void navigator.clipboard?.writeText(current.url); return; }
    if (target.hasAttribute('data-delete')) {
      if (!confirmDelete) { confirmDelete = true; render(); return; }
      void act(async () => {
        await call(`artifacts/${id}?${query()}`, undefined, 'DELETE');
        current = null;
        await loadList();
      });
    }
  });

  root.addEventListener('change', (event) => {
    const select = (event.target as HTMLElement).closest<HTMLSelectElement>('[data-version]');
    if (!select || !current) return;
    const wanted = Number(select.value);
    shownVersion = wanted === current.version ? null : wanted;
    void act(loadFrame);
  });

  root.addEventListener('submit', (event) => {
    const form = (event.target as HTMLElement).closest<HTMLFormElement>('[data-comment]');
    if (!form || !current) return;
    event.preventDefault();
    const text = String(new FormData(form).get('text') ?? '').trim();
    if (!text) return;
    const id = current.id;
    void act(async () => {
      await call(`artifacts/${id}/comments?${query()}`, { text, anchor: { tab: TAB, version: shownVersion ?? current?.version } });
      threads = await call<Thread[]>(`artifacts/${id}/comments?${query()}`);
    });
  });

  const takeShow = () => {
    const holder = window as unknown as Record<string, { project?: string | null; artifact?: string | null } | undefined>;
    const request = holder[SHOW_KEY];
    if (!request || (request.project && request.project !== project())) return;
    delete holder[SHOW_KEY];
    const target = request.artifact?.replace(/^piecemaker:\/\/artifact\//, '');
    const match = target?.match(/^([a-z][a-z0-9-]{2,63})(?:@v([1-9]\d*))?$/);
    if (match) void act(() => open(match[1], match[2] ? Number(match[2]) : null));
  };
  window.addEventListener(SHOW_EVENT, takeShow);

  async function poll() {
    if (stopped || document.hidden) return;
    try {
      if (!current) {
        if (filter === 'templates') templates = await call<TemplateItem[]>(`artifact-templates?${query()}`);
        else await loadList();
        render(); return;
      }
      const fresh = await call<Detail>(`artifacts/${current.id}?${query()}`);
      const newVersion = fresh.version !== current.version;
      const newData = fresh.data_stamp > dataStamp;
      dataStamp = Math.max(dataStamp, fresh.data_stamp);
      threads = await call<Thread[]>(`artifacts/${current.id}/comments?${query()}`).catch(() => threads);
      current = fresh;
      render();
      if (newVersion && shownVersion === null) await loadFrame();
      else if (newData) postToFrame({ kind: 'data' });
    } catch {
      if (current) { current = null; await loadGallery().catch(() => {}); render(); }
    }
  }
  const timer = window.setInterval(() => void poll(), POLL_MS);

  const stopContext = api.onContextChange((next) => {
    const moved = next.project?.path !== context.project?.path;
    context = next;
    root.dataset.theme = next.theme;
    postToFrame({ kind: 'theme', theme: next.theme });
    if (moved) { current = null; commentsOpen = false; void act(loadGallery).then(takeShow); }
  });

  void act(loadGallery).then(() => { takeShow(); focus(); });

  cleanups.set(container, () => {
    stopped = true;
    window.clearInterval(timer);
    window.removeEventListener('message', onMessage);
    window.removeEventListener(SHOW_EVENT, takeShow);
    stopContext();
  });
}

export function unmount(container: HTMLElement) {
  cleanups.get(container)?.();
  cleanups.delete(container);
  container.replaceChildren();
}
