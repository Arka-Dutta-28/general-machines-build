import assert from 'node:assert/strict'
import { test } from 'node:test'
import { localFrame } from '../geo.ts'
import { zone } from '../rules/zone.ts'
import type { Ring } from './geometry.ts'
import type { Site } from './envelope.ts'
import { analyse, type Analysis, type CutKind } from './index.ts'

const { toLngLat } = localFrame([100.56, 13.74])
const run = (ring: Ring, width: number): Analysis => {
  const site: Site = { plot: { type: 'Polygon', coordinates: [[...ring, ring[0]].map(toLngLat)] }, roads: [{ edge: 0, width }] }
  const a = analyse(site, 'condo', zone)
  assert.ok(!('errors' in a), JSON.stringify(a))
  return a
}
const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`)
const cut = (a: Analysis, kind: CutKind) => a.envelope.cuts.find((c) => c.kind === kind)!

test('each rule takes its own part of a 40 x 50 m plot on a 12 m road', () => {
  const a = run([[0, 0], [40, 0], [40, 50], [0, 50]], 12)
  // High-rise class: 6 m from the road and from the other boundaries (MR 33 cl.4).
  near(cut(a, 'road-setback').value, 6, 1e-9)
  near(cut(a, 'road-setback').takes, 40 * 6, 0.5)
  near(cut(a, 'side-setback').takes, 2000 - 28 * 44, 0.5)

  // The slope starts where it meets the road setback: 2 x (6 m + 12 m).
  const height = cut(a, 'road-height')
  near(height.value, 36, 1e-9)
  assert.ok(height.pieces.length > 0 && height.takes > 0)
  // What the slope takes and what is left above 36 m make up the whole setback footprint.
  const [first, ...upper] = a.envelope.slices
  const left = upper.reduce((s, x) => s + x.properties.area * (x.properties.top - x.properties.base), 0)
  near(height.takes + left, first.properties.area * (a.envelope.height - first.properties.top), 1)

  // Each point of the slope sits on 2 x (its distance from the far side of the road), within the envelope.
  const zs = a.envelope.slope.coordinates.flat(2).map((p) => p[2])
  assert.ok(zs.length > 0)
  assert.ok(zs.every((z) => z >= 36 - 1e-6 && z <= a.envelope.height + 1e-6))
  near(Math.min(...zs), 36, 0.01)
  near(Math.max(...zs), a.envelope.height, 0.01)

  // The setbacks leave 28 x 38 = 1,064 m² of ground, less than the 1,360 m² the open space allows: it takes nothing more.
  assert.equal(cut(a, 'open-space').takes, 0)
  assert.equal(cut(a, 'open-space').pieces.length, 0)
})

test('on a large plot the open space takes an even band inside the setbacks', () => {
  const a = run([[0, 0], [100, 0], [100, 100], [0, 100]], 12)
  // The setbacks leave 88 x 88 = 7,744 m². 30 % of the plot must stay open, so at most 7,000 m² is covered.
  near(a.limits.maxFootprint, 7000, 1)
  const open = cut(a, 'open-space')
  near(open.value, 3000, 1)
  near(open.takes, 7744 - 7000, 1)
  assert.match(open.source, /cl\.(6|52\(1\))$/)
  // A band all round: one polygon with a hole in it, drawn as a low strip on the ground.
  assert.equal(open.pieces[0].geometry.coordinates[0].length, 2)
  assert.deepEqual([open.pieces[0].properties.base, open.pieces[0].properties.top], [0, 1])
})

test('the slope takes nothing when the building class stops below it', () => {
  // 11 m of frontage is too little for a high-rise (MR 33 cl.2), so the space stops under 23 m.
  // Over 15 m it keeps 2 m from the road (BMA cl.55), so the slope would start at 2 x (2 m + 16 m) = 36 m.
  const a = run([[0, 0], [11, 0], [11, 40], [0, 40]], 16)
  assert.ok(a.envelope.height < 23)
  const height = cut(a, 'road-height')
  near(height.value, 36, 1e-6)
  assert.equal(height.takes, 0)
  assert.equal(a.envelope.slope.coordinates.length, 0)
  // A high-rise's 6 m setbacks leave nothing of an 11 m plot, so the shape stops it, not the road.
  assert.equal(a.envelope.cuts.find((c) => c.kind === 'class-cap'), undefined)
})

test('a road too narrow for a high-rise cuts the space at the 23 m class line', () => {
  const a = run([[0, 0], [40, 0], [40, 50], [0, 50]], 8)
  const cap = cut(a, 'class-cap')
  assert.ok(a.envelope.height < 23)
  near(cap.value, a.envelope.height, 1e-9)
  assert.match(cap.source, /Ministerial Regulation 33 \(1992\), cl\.2/)
  assert.deepEqual(cap.access, { minRoadWidth: 10, minFrontage: 12, width: 8, frontage: 0 })
  // Its part starts at the cap and is the high-rise space above it, under the slope from the 8 m road.
  assert.ok(cap.pieces.length > 0 && cap.takes > 0)
  assert.ok(cap.pieces.every((p) => p.properties.base >= a.envelope.height - 1e-9))
  // 6 m setbacks all round and the slope from the 8 m road: no higher than 2 x (44 m + 8 m).
  assert.ok(Math.max(...cap.pieces.map((p) => p.properties.top)) <= 2 * (44 + 8) + 1e-6)
})

test('too little frontage for a high-rise cuts the space too', () => {
  // A 10 m neck on a 12 m road, opening into a wide plot behind the neighbours.
  const a = run([[40, 0], [50, 0], [50, 20], [90, 20], [90, 70], [0, 70], [0, 20], [40, 20]], 12)
  const cap = cut(a, 'class-cap')
  const { frontage, ...rest } = cap.access!
  assert.deepEqual(rest, { minRoadWidth: 10, minFrontage: 12, width: 12 })
  near(frontage, 10, 1e-6)
  assert.ok(cap.takes > 0)
})
