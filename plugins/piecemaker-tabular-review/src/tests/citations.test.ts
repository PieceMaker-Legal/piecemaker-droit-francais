import { expect, it } from 'vitest';

import { quoteRanges } from '../server/citations.js';

const SOURCE = 'Le taux est fixé à 4.50 % l’an. La pénalité atteint 450 euros. Le Vendeur, Société Exemple SAS, garantit le bien.';

it('refuse un nombre modifié ou coupé', () => {
  for (const quote of ['fixé à 450 %', 'fixé à 45.0 %', '50 % l’an', '50 euros', 'fixé à 4']) expect(quoteRanges(SOURCE, quote), quote).toBeNull();
});

it('garde les extraits exacts et les écarts de ponctuation entre les mots', () => {
  for (const quote of ['fixé à 4.50 % l’an', 'atteint 450 euros', 'le Vendeur Société Exemple SAS garantit']) expect(quoteRanges(SOURCE, quote), quote).toHaveLength(1);
});

it('exige l’ordre de la source dans un extrait abrégé', () => {
  expect(quoteRanges(SOURCE, 'Le taux est fixé … garantit le bien')).toHaveLength(2);
  expect(quoteRanges(SOURCE, 'garantit le bien … Le taux est fixé')).toBeNull();
});
