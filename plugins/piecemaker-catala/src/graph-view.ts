export function mountExplanation(view: HTMLElement, openReference: (target: string, origin: string, quote: string, id: string, parent: string) => void) {
  const goto = (id: string) => {
    const panel = view.querySelector<HTMLElement>(view.dataset.mode === 'written' ? '.pmc-written' : '.pmc-explanation');
    const card = id.startsWith('#')
      ? panel?.querySelector<HTMLElement>(`[data-step="${id.slice(1)}"] > :is(details, article)`)
      : panel?.querySelector<HTMLElement>(`[data-card="${id}"], [data-summary-of~="${id}"]`);
    if (!card) return;
    for (let details = card.closest('details'); details; details = details.parentElement?.closest('details') ?? null) details.open = true;
    card.scrollIntoView?.({ block: 'start', behavior: 'smooth' });
    (card.querySelector<HTMLElement>(':scope > summary') ?? card).focus({ preventScroll: true });
    card.classList.add('is-focus');
    window.setTimeout(() => card.classList.remove('is-focus'), 1200);
  };
  const click = (event: MouseEvent) => {
    const target = event.target as Element;
    const reference = target.closest<HTMLElement>('[data-open-reference]');
    if (reference) { event.preventDefault(); openReference(reference.dataset.target ?? '', reference.dataset.origin ?? '', reference.dataset.quote ?? '', reference.dataset.id ?? '', reference.dataset.parent ?? ''); return; }
    const link = target.closest<HTMLElement>('[data-goto]');
    if (link) { event.preventDefault(); goto(link.dataset.goto!); }
  };
  view.addEventListener('click', click);
  return () => view.removeEventListener('click', click);
}
