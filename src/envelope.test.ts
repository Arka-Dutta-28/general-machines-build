import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyse, type Analysis } from './engine/index.ts';
import { zone } from './rules/zone.ts';
import { buildMassing } from './envelope.ts';
import { localFrame, type LngLat } from './geo.ts';

// three.js logs "Object3D.add: object not an instance of THREE.Object3D" for add() with nothing to add,
// which a rule that takes nothing, or a space too low for the slope, used to cause.
test('the 3D draws without a three.js error when a rule takes nothing or there is no slope', () => {
  const demo: LngLat[] = [[100.5643, 13.738295], [100.56469, 13.738242], [100.56472, 13.73861], [100.56433, 13.738663]];
  const a = analyse({ plot: { type: 'Polygon', coordinates: [[...demo, demo[0]]] }, roads: [{ edge: 0, width: 12 }], nearStation: false }, 'condo', zone) as Analysis;
  assert.ok(a.envelope.cuts.some((c) => !c.pieces.length), 'the demo plot has a rule that takes nothing (open space)');
  const flat: Analysis = { ...a, envelope: { ...a.envelope, slope: { type: 'MultiPolygon', coordinates: [] } } };

  const said: unknown[] = [];
  const error = console.error;
  console.error = (...args: unknown[]) => said.push(args[0]);
  try {
    for (const each of [a, flat])
      for (const view of ['envelope', 'tower-on-podium', 'slab'] as const) {
        const m = buildMassing(each, view, localFrame(demo[0]).toLocal);
        for (const c of each.envelope.cuts) m.highlight(c.kind);
      }
  } finally {
    console.error = error;
  }
  assert.deepEqual(said, []);
});
