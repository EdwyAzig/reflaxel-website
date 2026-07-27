import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeLinearMetersDirect,
  computeLinearSaleTotals,
  computePerimeter,
} from './showroomCalculators.ts';

test('computePerimeter subtracts door widths from room perimeter', () => {
  assert.equal(computePerimeter(4, 3, [0.9]), 13.1);
  assert.equal(computePerimeter(3, 3, []), 12);
});

test('computeLinearMetersDirect rounds up to whole bars', () => {
  const result = computeLinearMetersDirect({
    mlRequired: 11.1,
    pieceLengthM: 4.5,
    wastePercent: 10,
    roomCount: 0,
    spareBarPerRoom: false,
  });
  assert.equal(result.mlWithWaste, 12.21);
  assert.equal(result.piecesRounded, 3);
  assert.equal(result.spareBars, 0);
  assert.equal(result.piecesNeeded, 3);
  assert.equal(result.actualMl, 13.5);
});

test('computeLinearMetersDirect adds spare bar per room', () => {
  const result = computeLinearMetersDirect({
    mlRequired: 11.1,
    pieceLengthM: 4.5,
    wastePercent: 10,
    roomCount: 1,
    spareBarPerRoom: true,
  });
  assert.equal(result.piecesRounded, 3);
  assert.equal(result.spareBars, 1);
  assert.equal(result.piecesNeeded, 4);
  assert.equal(result.actualMl, 18);
});

test('bar length 4 m vs 4.5 m changes piece count for same perimeter', () => {
  const at45 = computeLinearMetersDirect({
    mlRequired: 11.1,
    pieceLengthM: 4.5,
    wastePercent: 10,
    spareBarPerRoom: false,
  });
  const at40 = computeLinearMetersDirect({
    mlRequired: 11.1,
    pieceLengthM: 4,
    wastePercent: 10,
    spareBarPerRoom: false,
  });
  assert.equal(at45.piecesNeeded, 3);
  assert.equal(at40.piecesNeeded, 4);
  assert.ok(at40.actualMl >= at45.actualMl);
});

test('computeLinearSaleTotals bills client on net ml and materials on actual ml', () => {
  const totals = computeLinearSaleTotals({
    ml: 11.1,
    pieceLengthM: 4.5,
    pricePerMl: 10,
    discountPercent: 0,
    vatRate: 22,
    wastePercent: 10,
    roomCount: 1,
    spareBarPerRoom: true,
  });
  assert.equal(totals.ml, 11.1);
  assert.equal(totals.piecesNeeded, 4);
  assert.equal(totals.pricing.billing.grossBase, 111);
  assert.equal(totals.pricing.materials.grossBase, 180);
});
