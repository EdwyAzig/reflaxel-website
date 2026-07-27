import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractFormatFromQuery,
  formatsAreExact,
  formatsAreSimilar,
  stripFormatFromQuery,
} from './formatSearch.ts';
import {
  detectSupplierInQuery,
  normalizeSupplierKey,
  suppliersEquivalent,
} from './supplierSearch.ts';

test('formatsAreSimilar matches within ±1 cm', () => {
  assert.equal(formatsAreSimilar('30x60', '31x61'), true);
  assert.equal(formatsAreSimilar('30x60', '29x59'), true);
  assert.equal(formatsAreSimilar('30x60', '30x90'), false);
});

test('formatsAreSimilar supports rotation', () => {
  assert.equal(formatsAreSimilar('30x60', '60x30'), true);
  assert.equal(formatsAreExact('30x60', '60x30'), true);
});

test('extractFormatFromQuery finds spaced dimensions in text', () => {
  const extracted = extractFormatFromQuery('marazzi 30 x 60 bianco');
  assert.ok(extracted);
  assert.equal(extracted.widthCm, 30);
  assert.equal(extracted.heightCm, 60);
  assert.equal(stripFormatFromQuery('marazzi 30 x 60 bianco'), 'marazzi bianco');
});

test('supplier normalization and equivalence', () => {
  assert.equal(normalizeSupplierKey('Marazzi S.p.A.'), 'marazzi');
  assert.equal(suppliersEquivalent('Marazzi S.p.A.', 'marazzi'), true);
});

test('detectSupplierInQuery removes supplier phrase from query', () => {
  const suppliers = ['Marazzi Group', 'Marazzi'];
  const detected = detectSupplierInQuery('marazzi 30x60', suppliers);
  assert.equal(detected.supplier, 'Marazzi');
  assert.equal(detected.remainingQuery, '30x60');
});
