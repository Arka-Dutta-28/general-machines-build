import { test } from 'node:test';
import assert from 'node:assert/strict';
import { area, inside, localFrame } from './geo.ts';

test('local frame matches published WGS84 degree lengths at 45°', () => {
  const { toLocal } = localFrame([0, 45]);
  // Standard series at 45°: longitude 111412.84cosφ − 93.5cos3φ + 0.118cos5φ = 78,846.6 m,
  // latitude 111132.954 − 559.822cos2φ + 1.175cos4φ = 111,131.8 m.
  assert.ok(Math.abs(toLocal([1, 45])[0] - 78846.6) < 0.5);
  assert.ok(Math.abs(toLocal([0, 45.001])[1] * 1000 - 111131.8) < 0.5);
});

test('lng/lat round trip keeps a 100 m square at 10,000 m² in Bangkok', () => {
  const { toLocal, toLngLat } = localFrame([100.56, 13.738]);
  const square = ([[0, 0], [100, 0], [100, 100], [0, 100]] as const).map((p) => toLocal(toLngLat([...p])));
  assert.ok(Math.abs(area(square) - 10000) < 1e-6);
});

test('point in polygon handles a concave L-shape', () => {
  const L: [number, number][] = [[0, 0], [20, 0], [20, 10], [10, 10], [10, 20], [0, 20]];
  assert.equal(inside([5, 15], L), true);
  assert.equal(inside([15, 15], L), false);
  assert.equal(area(L), 300);
});
