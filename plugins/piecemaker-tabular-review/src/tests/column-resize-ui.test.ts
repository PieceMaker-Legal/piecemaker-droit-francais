import { beforeEach, expect, it } from 'vitest';

import { enableColumnResize, RESIZE_HANDLE } from '../client/column-resize.js';

const pointer = (type: string, clientX: number) => new MouseEvent(type, { bubbles: true, cancelable: true, button: 0, clientX });
const table = `<table><thead><tr><th>${RESIZE_HANDLE}</th></tr></thead></table>`;

function mountRoot(): HTMLElement {
  const root = document.createElement('div');
  root.innerHTML = table;
  enableColumnResize(root);
  document.body.replaceChildren(root);
  return root;
}

const width = (root: HTMLElement) => root.style.getPropertyValue('--ptr-label-width');

beforeEach(() => localStorage.clear());

it('suit la souris même si le tableau est redessiné, puis retient la largeur', () => {
  const root = mountRoot();
  root.querySelector('[data-resize-label]')!.dispatchEvent(pointer('pointerdown', 0));
  window.dispatchEvent(pointer('pointermove', 200));
  root.innerHTML = table;
  window.dispatchEvent(pointer('pointermove', 310));
  window.dispatchEvent(pointer('pointerup', 310));
  window.dispatchEvent(pointer('pointermove', 500));
  expect(width(root)).toBe('310px');
  expect(width(mountRoot())).toBe('310px');
});

it('respecte la largeur minimale et les flèches du clavier', () => {
  const root = mountRoot();
  root.querySelector('[data-resize-label]')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
  expect(width(root)).toBe('120px');
});
