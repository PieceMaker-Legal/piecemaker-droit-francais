import '@/piecemaker/chat/activitySteps.css';

const PANE = '.chat-messages-pane';
const LIST = ':scope > .space-y-3';
const HEADER = ':scope > .pm-activity-toggle';

function stepCount(row: Element) {
  const message = row.querySelector(':scope > .chat-message');
  if (!message || row.hasAttribute('hidden')) return 0;
  if (message.classList.contains('tool')) {
    const badge = message.querySelector(':scope > button > span.rounded-full');
    return Number(badge?.textContent?.match(/^x(\d+)$/)?.[1]) || 1;
  }
  return Number(message.classList.contains('assistant') && Boolean(message.querySelector(
    ':scope > .w-full > .w-full > .scroll-mt-4, :scope > .w-full > .w-full > .not-prose:has(.lucide-brain)',
  )));
}

function headerFor(row: HTMLElement, pane: HTMLElement) {
  const existing = row.querySelector<HTMLButtonElement>(HEADER);
  if (existing) return existing;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pm-activity-toggle';
  button.innerHTML = '<span></span><i aria-hidden="true"><b></b><b></b><b></b></i>';
  button.onclick = () => {
    button.dataset.open = String(button.getAttribute('aria-expanded') !== 'true');
    updateActivity(pane);
  };
  row.prepend(button);
  return button;
}

export function updateActivity(pane: HTMLElement) {
  const list = pane.querySelector<HTMLElement>(LIST);
  if (!list) return;
  const rows = Array.from(list.children) as HTMLElement[];
  let group: HTMLElement[] = [];
  let count = 0;
  const finish = (working: boolean) => {
    if (!count) return;
    const button = headerFor(group[0], pane);
    const label = working ? 'En cours' : `Terminé en ${count} étape${count > 1 ? 's' : ''}`;
    const text = button.firstElementChild!;
    if (text.textContent !== label) text.textContent = label;
    button.toggleAttribute('data-working', working);
    const open = button.dataset.open === undefined ? working : button.dataset.open === 'true';
    button.setAttribute('aria-expanded', String(open));
    for (const row of group) {
      row.dataset.activity = open ? 'open' : 'closed';
      row.toggleAttribute('data-last-step', row === group.at(-1));
    }
    group = [];
    count = 0;
  };
  for (const row of rows) {
    const steps = stepCount(row);
    if (!steps || group.length) row.querySelector(HEADER)?.remove();
    if (steps) {
      count += steps;
      group.push(row);
    } else {
      delete row.dataset.activity;
      row.removeAttribute('data-last-step');
      if (row.querySelector(':scope > .chat-message')) finish(false);
    }
  }
  finish(pane.classList.contains('pb-12') && !pane.parentElement?.querySelector('.chat-activity-exit'));
}

export function startActivitySteps() {
  const panes = new Set<HTMLElement>();
  let frame = 0;
  const schedule = (pane: HTMLElement) => {
    panes.add(pane);
    if (!frame) frame = requestAnimationFrame(() => {
      frame = 0;
      for (const item of panes) if (item.isConnected) updateActivity(item);
      panes.clear();
    });
  };
  const observer = new MutationObserver((changes) => {
    for (const change of changes) {
      const target = change.target;
      if (!(target instanceof HTMLElement)) continue;
      if (change.type === 'attributes') {
        if (target.matches(PANE)) schedule(target);
        continue;
      }
      const pane = target.closest<HTMLElement>(PANE);
      if (pane) schedule(pane);
      else for (const node of change.addedNodes) {
        if (!(node instanceof HTMLElement)) continue;
        if (node.matches(PANE)) schedule(node);
        else node.querySelectorAll<HTMLElement>(PANE).forEach(schedule);
      }
    }
  });
  document.querySelectorAll<HTMLElement>(PANE).forEach(schedule);
  observer.observe(document.body, { childList: true, subtree: true, attributeFilter: ['class'] });
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    document.querySelectorAll('.pm-activity-toggle').forEach((button) => button.remove());
    document.querySelectorAll<HTMLElement>('[data-activity]').forEach((row) => {
      delete row.dataset.activity;
      row.removeAttribute('data-last-step');
    });
  };
}
