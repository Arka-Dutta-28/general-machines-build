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
  // A band all round: one polygon with a hole in it.
  assert.equal(open.pieces[0].geometry.coordinates[0].length, 2)
})

test('the slope takes nothing when the building class stops below it', () => {
  // 11 m of frontage is too little for a high-rise (MR 33 cl.2), so the space stops under 23 m.
  // The slope would start at 2 x (1.6 m + 16 m) = 35.2 m.
  const a = run([[0, 0], [11, 0], [11, 40], [0, 40]], 16)
  assert.ok(a.envelope.height < 23)
  const height = cut(a, 'road-height')
  near(height.value, 35.2, 1e-6)
  assert.equal(height.takes, 0)
  assert.equal(a.envelope.slope.coordinates.length, 0)
})
