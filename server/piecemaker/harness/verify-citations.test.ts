import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';

const { verifyQuoteAgainstSource } = createRequire(import.meta.url)('../vendor/piecemaker-plugin/scripts/lib/verify-citations.cjs');

const SOURCE = 'Le taux est fixé à 4.50 % l’an. Le prix est de 1.500,00 euros. La pénalité atteint 450 euros, payable le 12/03/2026. Le Vendeur, Société Exemple SAS, garantit le bien. L’Acheteur renonce à tout recours.';
const verified = (quote: string, source = SOURCE): boolean => verifyQuoteAgainstSource(source, quote).verified;

test('un nombre dont la ponctuation change n’est pas vérifié', () => {
  for (const quote of ['fixé à 450 %', 'fixé à 45.0 %', 'fixé à 4,50 %', 'prix est de 150.000 euros', 'payable le 1/203/2026']) assert.equal(verified(quote), false, quote);
});

test('un nombre coupé n’est pas vérifié', () => {
  for (const quote of ['50 % l’an', '50 euros, payable', 'fixé à 4', 'prix est de 1.500']) assert.equal(verified(quote), false, quote);
});

test('un nombre exact reste vérifié, même après une occurrence coupée', () => {
  for (const quote of ['fixé à 4.50 % l’an', 'prix est de 1.500,00 euros', 'payable le 12/03/2026']) assert.equal(verified(quote), true, quote);
  assert.equal(verified('50 euros', 'Un acompte de 450 euros, puis 50 euros.'), true);
  assert.equal(verified('taux de 4.50 %', 'Un taux de 4\\.50 % est convenu.'), true);
});

test('la casse, les espaces et la ponctuation des mots restent tolérés', () => {
  assert.equal(verified('le vendeur  Société Exemple SAS garantit le bien'), true);
});

test('les segments d’un extrait abrégé suivent l’ordre de la source', () => {
  assert.equal(verified('Le taux est fixé … garantit le bien'), true);
  assert.equal(verified('garantit le bien … Le taux est fixé'), false);
  assert.equal(verified('renonce à tout recours ... renonce à tout recours'), false);
});
