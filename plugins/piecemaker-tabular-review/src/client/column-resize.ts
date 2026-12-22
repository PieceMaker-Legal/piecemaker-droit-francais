const STORAGE_KEY = 'ptr-label-width';
const MIN_WIDTH = 120;
const KEY_STEP = 20;

export const RESIZE_HANDLE = '<span class="ptr-resize" data-resize-label role="separator" aria-orientation="vertical" tabindex="0" aria-label="Largeur de la première colonne" title="Glisser pour régler la largeur"></span>';

export function enableColumnResize(root: HTMLElement): void {
  const apply = (width: number) => root.style.setProperty('--ptr-label-width', `${Math.max(MIN_WIDTH, Math.round(width))}px`);
  const save = () => localStorage.setItem(STORAGE_KEY, String(parseInt(root.style.getPropertyValue('--ptr-label-width'), 10)));
  const columnOf = (event: Event) => (event.target as HTMLElement).closest('[data-resize-label]')?.closest('th');

  const stored = Number(localStorage.getItem(STORAGE_KEY));
  if (stored) apply(stored);

  root.addEventListener('pointerdown', (event) => {
    const column = columnOf(event);
    if (!column || event.button !== 0) return;
    event.preventDefault();
    const offset = column.getBoundingClientRect().width - event.clientX;
    const move = (next: PointerEvent) => apply(next.clientX + offset);
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
      if (root.style.getPropertyValue('--ptr-label-width')) save();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  });

  root.addEventListener('keydown', (event) => {
    const column = columnOf(event);
    const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!column || !direction) return;
    event.preventDefault();
    apply(column.getBoundingClientRect().width + direction * KEY_STEP);
    save();
  });
}
