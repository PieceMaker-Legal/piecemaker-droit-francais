import assert from 'node:assert/strict';
import test from 'node:test';
import { display } from './reasoning-map.ts';

const shown = (type, value, name, title = '') => display({ type, value, name, title });

test('shows native Catala durations with French units', () => {
  assert.equal(shown('durée', '[30 days]', 'délai'), '30 jours');
  assert.equal(shown('durée', '[1 year]', 'délai'), '1 an');
  assert.equal(shown('durée', '[0 days]', 'délai'), '0 jour');
  assert.equal(shown('durée', '[2 years, 3 months, 1 day]', 'délai'), '2 ans, 3 mois et 1 jour');
  assert.equal(shown('liste', '[30; 40]', 'valeurs'), '');
});

test('adds a unit to a number only when its name or title states it', () => {
  assert.equal(shown('entier', '72', 'heures_de_retard'), '72 heures');
  assert.equal(shown('entier', '1', 'heures_de_retard'), '1 heure');
  assert.equal(shown('entier', '48', 'délai', 'Délai (en heures)'), '48 heures');
  assert.equal(shown('entier', '5', 'ancienneté', 'Nombre d’années'), '5 années');
  assert.equal(shown('décimal', '24', 'mois_contractuels'), '24 mois');
  assert.equal(shown('entier', '48', 'délai_contractuel', 'Fixer le délai d’intervention'), '48');
  assert.equal(shown('entier', '3', 'mois_de_départ'), '3');
  assert.equal(shown('entier', '15', 'jour_de_paiement'), '15');
  assert.equal(shown('argent', '$576.00', 'heures_facturées'), '576 €');
});
