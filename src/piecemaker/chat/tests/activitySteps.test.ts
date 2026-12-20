import { expect, it } from 'vitest';

import { updateActivity } from '@/piecemaker/chat/activitySteps';

it('regroupe les outils, se replie à la réponse et conserve le choix manuel', () => {
  const pane = document.createElement('div');
  pane.className = 'chat-messages-pane pb-12';
  pane.innerHTML = '<div class="space-y-3"><div><div class="chat-message user"></div></div><div><div class="chat-message tool"><button><span class="rounded-full">x3</span></button></div></div><div><div class="chat-message assistant"><div class="w-full"><div class="w-full"><div class="scroll-mt-4"></div></div></div></div></div></div>';
  updateActivity(pane);
  const toggle = pane.querySelector<HTMLButtonElement>('.pm-activity-toggle')!;
  expect(toggle.textContent).toBe('En cours');
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  pane.firstElementChild!.insertAdjacentHTML('beforeend', '<div><div class="chat-message assistant">Réponse</div></div>');
  updateActivity(pane);
  expect(toggle.textContent).toBe('Terminé en 4 étapes');
  expect(pane.querySelectorAll('[data-activity="closed"]')).toHaveLength(2);
  toggle.click();
  updateActivity(pane);
  expect(pane.querySelectorAll('[data-activity="open"]')).toHaveLength(2);
  expect(pane.querySelectorAll('.pm-activity-toggle')).toHaveLength(1);
});
