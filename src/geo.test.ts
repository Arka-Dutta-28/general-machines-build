import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { area, inside, localFrame, type LngLat } from './geo.ts';
import { overlapTest, zoneShare } from './overlap.ts';

test('a plot is inside, partly inside or outside the traced zone', () => {
  const zone = JSON.parse(readFileSync(new URL('../public/zone-y10-4.geojson', import.meta.url), 'utf8')).geometry.coordinates as LngLat[][];
  const demo: LngLat[] = [[100.5643, 13.738295], [100.56469, 13.738242], [100.56472, 13.73861], [100.56433, 13.738663]];
  const soi31: LngLat[] = [[100.567373, 13.73975], [100.56745, 13.7402], [100.567866, 13.7402], [100.567789, 13.73975]];
  const soi12: LngLat[] = [[100.5588, 13.73625], [100.559188, 13.736214], [100.559244, 13.736521], [100.558966, 13.736648], [100.558763, 13.736503]];
  assert.equal(zoneShare(demo, zone), 'inside', 'demo plot (D17)');
  assert.equal(zoneShare(soi31, zone), 'inside', 'Soi 31 office example');
  assert.equal(zoneShare(soi12, zone), 'outside', 'old Soi 12 plot, in P.5-4');
  // A box astride Sukhumvit Road, the zone's south edge, next to the demo plot.
  const { toLngLat } = localFrame([100.5645, 13.7343]);
  const box = ([[-30, -60], [30, -60], [30, 60], [-30, 60]] as [number, number][]).map(toLngLat);
  assert.equal(zoneShare(box, zone), 'partly', 'astride Sukhumvit');
});

test('a building overlaps the plot when any real part of it is on the plot', () => {
  const overlaps = overlapTest([[0, 0], [20, 0], [20, 20], [0, 20]]);
  const box = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  assert.equal(overlaps(box(5, 5, 10, 10)), true, 'inside');
  assert.equal(overlaps(box(-10, -10, 30, 30)), true, 'covers the whole plot');
  assert.equal(overlaps(box(17, 5, 25, 10)), true, 'straddles an edge, centre outside');
  assert.equal(overlaps(box(19.7, 0, 30, 20)), false, 'neighbour wall 0.3 m inside the line');
  assert.equal(overlaps(box(25, 0, 40, 20)), false, 'next door');
});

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
