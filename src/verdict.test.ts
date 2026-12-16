import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { localFrame, type LngLat } from './geo.ts';
import { zoneShare } from './overlap.ts';
import { analyse } from './engine/index.ts';
import { zone } from './rules/zone.ts';
import { verdict } from './verdict.ts';

const outline = JSON.parse(readFileSync(new URL('../public/zone-y10-4.geojson', import.meta.url), 'utf8')).geometry.coordinates as LngLat[][];
/** The verdict on both designs for a real plot: the traced outline, the engine, then the sentence. */
const verdicts = (ring: LngLat[]) => {
  const a = analyse({ plot: { type: 'Polygon', coordinates: [[...ring, ring[0]]] }, roads: [{ edge: 0, width: 12 }] }, 'condo', zone);
  assert.ok(!('errors' in a));
  return Object.values(a.designs).map((d) => {
    assert.ok(d?.pass);
    return { ...verdict(d, zoneShare(ring, outline)), open: d.notChecked.length };
  });
};
// The same plots as geo.test.ts: the demo plot, the old Soi 12 plot, and a box astride Sukhumvit Road.
const demo: LngLat[] = [[100.5643, 13.738295], [100.56469, 13.738242], [100.56472, 13.73861], [100.56433, 13.738663]];
const outside: LngLat[] = [[100.5588, 13.73625], [100.559188, 13.736214], [100.559244, 13.736521], [100.558966, 13.736648], [100.558763, 13.736503]];
const partly = ([[-30, -60], [30, -60], [30, 60], [-30, 60]] as [number, number][]).map(localFrame([100.5645, 13.7343]).toLngLat);

test('a passing design inside ย.10-4 is solid green only when every point was checked (D35)', () => {
  for (const v of verdicts(demo)) {
    assert.ok(v.open > 0, 'the demo designs leave points not checked');
    assert.equal(v.text, `Passes the checked rules · ${v.open} points not checked`);
    assert.equal(v.tone, 'partial');
  }
  const d = { pass: true, checks: [], notChecked: [] };
  assert.deepEqual(verdict(d, 'inside'), { text: 'Passes every check', tone: 'pass' });
  const open = { label: 'x', source: 'x', assumed: true };
  assert.deepEqual(verdict({ ...d, notChecked: [open] }, 'inside'), { text: 'Passes the checked rules · 1 point not checked', tone: 'partial' });
});

test('outside ย.10-4 the verdict says so, and never "Passes every check"', () => {
  for (const v of verdicts(outside)) {
    assert.match(v.text, /^Meets the ย\.10 rules, but the plot is outside zone ย\.10-4(\.|$)/);
    assert.equal(v.tone, 'warn');
  }
});

test('partly inside ย.10-4 the verdict says so, and never "Passes every check"', () => {
  for (const v of verdicts(partly)) {
    assert.match(v.text, /^Meets the ย\.10 rules, but the plot is only partly inside zone ย\.10-4(\.|$)/);
    assert.equal(v.tone, 'warn');
  }
});

test('without the zone outline the verdict claims no pass, and a failing design still says what failed', () => {
  const d = { pass: true, checks: [], notChecked: [] };
  assert.equal(verdict(d, undefined).text, 'Meets the ย.10 rules, but the zone has not been checked');
  const bad = { id: 'x', label: 'x', source: 'x', pass: false };
  assert.deepEqual(verdict({ ...d, pass: false, checks: [bad] }, 'outside'), { text: '1 check failed', tone: 'fail' });
});
