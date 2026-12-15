import assert from 'node:assert/strict'
import { test } from 'node:test'
import { floorTable } from '../floor-table.ts'
import { localFrame } from '../geo.ts'
import type { ZoneRules } from '../rules/types.ts'
import { zone } from '../rules/zone.ts'
import { area, difference, distanceTo, edges, inset, inside, length, selfIntersects, type Pt, type Ring } from './geometry.ts'
import { buildingClasses, envelope, readSite, regionAt, roadHeightLimit, roadSetback, sideSetback, type Site } from './envelope.ts'
import { checkDesign } from './concepts.ts'
import { analyse, type Analysis } from './index.ts'
import { soi31OfficeCases, soi31OfficePlot, soi31RoadEdge } from './fixtures/soi31.ts'

/** The real zone, plus one banned use so that a failing checklist can be tested. */
const RULES: ZoneRules = { ...zone, uses: { ...zone.uses, hotel: { allowed: false, source: 'test' } } }

const { toLngLat } = localFrame([100.56, 13.74])
const makeSite = (ring: Ring, roads: Site['roads']): Site => ({
  plot: { type: 'Polygon', coordinates: [[...ring, ring[0]].map(toLngLat)] }, roads,
})
const local = (s: Site) => {
  const r = readSite(s)
  assert.ok('site' in r, JSON.stringify(r))
  return r.site
}
const ok = (a: ReturnType<typeof analyse>): Analysis => {
  assert.ok(!('errors' in a), JSON.stringify(a))
  return a
}
const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`)

const SQUARE: Ring = [[0, 0], [60, 0], [60, 60], [0, 60]]
const L: Ring = [[0, 0], [70, 0], [70, 30], [30, 30], [30, 80], [0, 80]]
// A 10 m neck on the road, opening into a wide plot behind the neighbours.
const FLAG: Ring = [[40, 0], [50, 0], [50, 20], [90, 20], [90, 70], [0, 70], [0, 20], [40, 20]]

/** Repeatable random numbers (mulberry32). */
const random = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

test('inset of a square with a different distance per side', () => {
  const d = [5, 2, 3, 2]
  near(area(inset(SQUARE, edges(SQUARE).map((seg, i) => ({ seg, distance: d[i] })))), 56 * 52, 0.1)
})

test('inset matches brute force on concave plots, in both directions', () => {
  const rnd = random(1)
  for (const ring of [L, FLAG, [...L].reverse() as Ring]) {
    const set = edges(ring).map((seg, i) => ({ seg, distance: 2 + (i % 3) * 2 }))
    const region = inset(ring, set)
    for (let i = 0; i < 4000; i++) {
      const p: Pt = [rnd() * 95 - 2, rnd() * 85 - 2]
      const slack = inside(p, [ring]) ? Math.min(...set.map((s) => distanceTo([p], [s.seg]) - s.distance)) : -1
      if (Math.abs(slack) > 0.05) assert.equal(inside(p, region), slack > 0, `${p} slack ${slack}`)
    }
  }
})

test('an inset can split a plot in two, or use it up', () => {
  const dumbbell: Ring = [[0, 0], [30, 0], [30, 12], [50, 12], [50, 0], [80, 0], [80, 30], [50, 30], [50, 18], [30, 18], [30, 30], [0, 30]]
  const by = (distance: number) => inset(dumbbell, edges(dumbbell).map((seg) => ({ seg, distance })))
  assert.equal(by(1).length, 1)
  assert.equal(by(4).length, 2)
  assert.equal(by(16).length, 0)
})

test('setbacks follow road width and building height', () => {
  const low = { type: 'condo' as const, height: 9, gfa: 100, floors: 2 }
  assert.equal(sideSetback(RULES, low).metres, 2)
  near(roadSetback(RULES, low, 8).metres, 2, 1e-9) // 6 m from the centre of an 8 m road
  near(roadSetback(RULES, low, 16).metres, 1.6, 1e-9)
  near(roadSetback(RULES, low, 30).metres, 2, 1e-9)
  assert.equal(sideSetback(RULES, { ...low, height: 22.99 }).metres, 3)
  assert.equal(sideSetback(RULES, { ...low, gfa: 10_000 }).metres, 6)
  assert.equal(sideSetback(RULES, { ...low, height: 23 }).metres, 6)
  assert.equal(roadSetback(RULES, { ...low, height: 23 }, 30).metres, 6)
})

test('height limit is twice the distance to the far side of the road', () => {
  const site = local(makeSite(SQUARE, [{ edge: 0, width: 12 }]))
  near(roadHeightLimit(site, RULES, [[20, 10], [40, 10], [40, 30], [20, 30]]), 2 * (10 + 12), 0.01)
  const high = { type: 'condo' as const, height: 100, gfa: 1, floors: 30 }
  // At 60 m the front must be 60 / 2 - 12 = 18 m back. The sides stay at 6 m.
  near(area(regionAt(site, RULES, high, 60)), 48 * (60 - 18 - 6), 0.1)
})

test('land behind a neighbour is measured square to the road', () => {
  const site = local(makeSite(FLAG, [{ edge: 0, width: 12 }]))
  near(roadHeightLimit(site, RULES, [[2, 30], [12, 30], [12, 40], [2, 40]]), 2 * (30 + 12), 0.01)
})

test('a wider road gives a taller envelope, and slices only shrink going up', () => {
  const tall = [10, 16, 30].map((width) => {
    const site = local(makeSite(L, [{ edge: 0, width }]))
    const env = envelope(site, RULES, 'condo')
    env.slices.forEach((s, i) => {
      assert.ok(area(difference(s.region, [site.ring])) < 0.01)
      if (i) assert.ok(area(s.region) <= area(env.slices[i - 1].region) + 0.01)
    })
    return env.height
  })
  assert.ok(tall[0] < tall[1] && tall[1] < tall[2], String(tall))
})

test('a narrow road keeps every design below the high-rise threshold', () => {
  const a = ok(analyse(makeSite(SQUARE, [{ edge: 0, width: 8 }]), 'condo', RULES))
  assert.ok(a.envelope.height < 23)
  for (const d of Object.values(a.designs)) assert.ok(d && d.pass && d.height < 23)
})

test('both designs fit a normal plot, and the floor areas add up', () => {
  for (const ring of [SQUARE, L]) {
    const a = ok(analyse(makeSite(ring, [{ edge: 0, width: 20 }]), 'condo', RULES))
    near(a.plotArea, area([ring]), 0.05)
    for (const [kind, d] of Object.entries(a.designs)) {
      assert.ok(d, `${kind} missing`)
      assert.ok(d.pass, JSON.stringify(d.checks.filter((c) => !c.pass)))
      near(d.floorAreas.reduce((s, f) => s + f.area, 0), d.gfa, 1e-6)
      near(d.blocks.reduce((s, b) => s + b.properties.floorArea, 0), d.gfa, 0.01)
      assert.ok(d.gfa <= a.limits.maxFloorArea + 1e-3)
      near(d.checks.find((c) => c.id === 'far')!.actual! * a.plotArea, d.gfa, 1e-6)
    }
  }
})

test('parking takes whole spaces at 1 per 120 m², from the ground up, inside the floor area', () => {
  const a = ok(analyse(makeSite(SQUARE, [{ edge: 0, width: 20 }]), 'condo', RULES))
  for (const d of Object.values(a.designs)) {
    assert.ok(d)
    assert.equal(d.parking.spaces, Math.ceil(d.gfa / 120))
    near(d.floorAreas.reduce((s, f) => s + f.parking, 0), d.parking.spaces * 30, 1e-6)
    assert.ok(d.floorAreas.every((f) => f.parking <= f.area))
  }
})

test('road and frontage cap the size of a building', () => {
  const square = (side: number): Ring => [[0, 0], [side, 0], [side, side], [0, side]]
  // FAR 8 on 6,400 m² is 51,200 m². A 12 m road allows 30,000 at most; an 18 m road allows more.
  const gfa = (width: number) => ok(analyse(makeSite(square(80), [{ edge: 0, width }]), 'condo', RULES)).designs['tower-on-podium']!
  assert.ok(gfa(12).pass && gfa(12).gfa <= 30_000)
  assert.ok(gfa(18).pass && gfa(18).gfa > 30_000)
  // 11 m of frontage on a wide road still keeps the building low.
  const slim = ok(analyse(makeSite([[0, 0], [11, 0], [40, 60], [-29, 60]], [{ edge: 0, width: 30 }]), 'condo', RULES))
  assert.ok(slim.envelope.height < 23)
  for (const d of Object.values(slim.designs)) assert.ok(!d || (d.height < 23 && d.gfa < 10_000))
})

test('the binding rule is the one whose removal lets the design grow', () => {
  const lift: Record<string, Partial<ZoneRules>> = {
    'road-height': { roadHeight: { ...RULES.roadHeight, ratio: 1e6 } },
    'road-width-0': { roadAccess: [] },
  }
  for (const [ring, width, id] of [[L, 12, 'road-height'], [SQUARE, 8, 'road-width-0']] as const) {
    const site = makeSite(ring, [{ edge: 0, width }])
    const now = ok(analyse(site, 'condo', RULES)).designs
    const lifted = ok(analyse(site, 'condo', { ...RULES, ...lift[id] })).designs
    for (const kind of ['tower-on-podium', 'slab'] as const) {
      const [d, more] = [now[kind]!, lifted[kind]!]
      const l = d.limitedBy!
      assert.ok(l.isRule && l.floorsShort > 0, `${kind} on a ${width} m road`)
      assert.equal(l.broken.find((c) => c.label === l.label && c.source === l.clause)?.id, id)
      assert.ok(more.gfa > d.gfa * 1.05, `${kind}: ${d.gfa} to ${more.gfa} without ${id}`)
    }
  }
})

test('a design that uses the whole ratio is bound by the ratio', () => {
  const d = ok(analyse(makeSite(SQUARE, [{ edge: 0, width: 30 }]), 'condo', RULES)).designs['tower-on-podium']!
  assert.deepEqual([d.limitedBy!.label, d.limitedBy!.value, d.limitedBy!.floorsShort], ['Floor area ratio', 8, 0])
})

test('a slab stopped by our slimness limit does not blame a rule', () => {
  const big = L.map(([x, y]): Pt => [x * 2.5, y * 2.5])
  const d = ok(analyse(makeSite(big, [{ edge: 0, width: 30 }]), 'condo', RULES)).designs.slab!
  assert.ok(!d.limitedBy!.isRule && d.limitedBy!.floorsShort > 0)
})

test('a plot too slim for a high-rise still shows its low-rise envelope', () => {
  const a = ok(analyse(makeSite([[0, 0], [55, 0], [55, 11], [0, 11]], [{ edge: 0, width: 12 }]), 'condo', RULES))
  assert.ok(a.envelope.slices.length > 0 && a.envelope.height < 23)
})

test('office over 10,000 m² needs a 12 m road or a station (D19)', () => {
  const run = (width: number, nearStation = false) => {
    const d = ok(analyse({ ...makeSite(SQUARE, [{ edge: 0, width }]), nearStation }, 'office', zone)).designs['tower-on-podium']!
    assert.ok(d.pass, JSON.stringify(d.checks.filter((c) => !c.pass)))
    return d
  }
  // An 11 m road is wide enough for a high-rise, so only the office condition caps the floor area.
  const narrow = run(11)
  assert.ok(narrow.gfa <= 10_000)
  assert.deepEqual([narrow.limitedBy!.clause, narrow.limitedBy!.value], ['Bangkok Comprehensive Plan 2013, cl.17(10) and cl.36(2)', 12])
  const station = run(11, true)
  assert.ok(station.gfa > 10_000 && station.checks.some((c) => c.id.startsWith('station')))
  assert.ok(station.notices.some((n) => /Assumed.*500 m of a station/.test(n.text)))
  const wide = run(12)
  assert.ok(wide.gfa > 10_000 && wide.notices.some((n) => /road list/.test(n.text)))
  // The station replaces the plan's road, not the fire rule: 8 m still blocks a high-rise.
  assert.ok(run(8, true).height < 23)
  // Condos have no such condition.
  assert.ok(ok(analyse(makeSite(SQUARE, [{ edge: 0, width: 11 }]), 'condo', zone)).designs['tower-on-podium']!.gfa > 10_000)
})

test('Soi 31 office tower respects the cap and responds to either exception', () => {
  for (const { width, nearStation, baselineTowerFloorArea, exceedsOfficeCap } of soi31OfficeCases) {
    const result = ok(analyse({
      plot: soi31OfficePlot,
      roads: [{ edge: soi31RoadEdge, width }],
      nearStation,
    }, 'office', zone))
    near(result.plotArea, 2_240, 1)
    const tower = result.designs['tower-on-podium']
    assert.ok(tower?.pass, JSON.stringify(tower?.checks.filter(check => !check.pass)))
    assert.ok(tower.gfa >= baselineTowerFloorArea)
    assert.equal(tower.gfa > 10_000, exceedsOfficeCap)
  }
})

test('office open space, walkway, parking and EIA rows (D20 to D23)', () => {
  const a = ok(analyse(makeSite(SQUARE, [{ edge: 0, width: 20 }]), 'office', zone))
  // 4 % of FAR 8 is 32 % of the plot, so the plan still sets the open space: 1,152 of 3,600 m².
  near(a.limits.minOpenSpace, 1152, 0.1)
  const d = a.designs['tower-on-podium']!
  const open = d.checks.filter((c) => c.id.startsWith('open-space')).map((c) => [c.source.match(/cl.*/)![0], c.limit])
  assert.deepEqual(open, [['cl.17(2)', 4], ['cl.52(2)', 10], ['cl.6(2)', 10], ['cl.33(2)', 10]])
  assert.ok(d.checks.some((c) => c.source.endsWith('cl.52(7)') && c.limit === 2 && c.pass))
  // One space per 60 m² of floor that is not parking, at 30 m² a space.
  const offices = d.gfa - d.parking.area
  assert.ok(d.parking.spaces >= offices / 60 && d.parking.spaces - 1 < (offices + 30) / 60)
  assert.ok(d.notices.some((n) => /Environmental Impact/.test(n.text) && /27\.3/.test(n.source)))
  assert.ok(d.notices.some((n) => /approximation/.test(n.text)))
  const condo = ok(analyse(makeSite(SQUARE, [{ edge: 0, width: 20 }]), 'condo', zone)).designs['tower-on-podium']!
  assert.ok(!condo.checks.some((c) => c.source.endsWith('cl.52(7)')))
  assert.equal(condo.parking.spaces, Math.ceil(condo.gfa / 120))
})

test('window setback: 3 m from 3 storeys (BMA cl.54) or above 9 m (MR 55 cl.50), else 2 m', () => {
  const site = local(makeSite(SQUARE, [{ edge: 0, width: 12 }]))
  const row = (floors: number, floorHeight: number, gap: number) =>
    checkDesign(site, zone, 'condo', [{ name: 'x', ring: [[10, 10], [60 - gap, 10], [60 - gap, 30], [10, 30]], base: 0, floorHeight, floors }])
      .find((c) => c.id === 'side-setback')!
  const got = ([[2, 4.5], [3, 3], [2, 4.6], [3, 4]] as const).map(([n, fh]) => [row(n, fh, 2.5).limit, row(n, fh, 2.5).pass, row(n, fh, 3).pass])
  assert.deepEqual(got, [[2, true, true], [3, false, true], [3, false, true], [3, false, true]]) // 9 m in 2 storeys, 9 m in 3, 9.2 m in 2, 12 m in 3
  assert.match(row(3, 3, 3).source, /cl\.54/)
  assert.match(row(2, 4.6, 3).source, /cl\.50\(2\)/)
  // A 4 m deep plot has room behind the road setback at 2 m, not at 3 m, so its allowed space is 2 storeys.
  const slim = envelope(local(makeSite([[0, 0], [40, 0], [40, 4], [0, 4]], [{ edge: 0, width: 12 }])), zone, 'condo')
  assert.deepEqual([slim.facts.height, slim.facts.floors], [9, 2])
  assert.ok(slim.height > 0)
})

// A deep plot. The building stands 40 m back unless y says otherwise, so the cl.53 road test cannot apply.
const frontRow = (type: 'condo' | 'office', floors: number, floorHeight: number, y = 40, x = 45) =>
  checkDesign(local(makeSite([[0, 0], [60, 0], [60, 90], [0, 90]], [{ edge: 0, width: 12 }])), zone, type,
    [{ name: 'x', ring: [[15, y], [x, y], [x, y + 18], [15, y + 18]], base: 0, floorHeight, floors }])
    .find((c) => c.id === 'front-space')

test('front space goes by use and size (BMA cl.52(6))', () => {
  // An office is a commercial building, so it needs the space even at one low floor.
  assert.match(frontRow('office', 1, 3)!.label, /^6 m clear/)
  assert.match(frontRow('office', 3, 2.6)!.label, /^6 m clear/)
  assert.match(frontRow('office', 4, 4)!.label, /^12 m clear/)
  // Homes of up to 3 storeys away from a public way are exempt. A fourth storey ends that.
  assert.equal(frontRow('condo', 2, 4.5), undefined)
  assert.equal(frontRow('condo', 3, 3.2), undefined)
  assert.match(frontRow('condo', 4, 3.2)!.label, /^12 m clear/)
  // Beside the road the exemption does not hold. A thin end on the road is under 1/8 of the outline.
  assert.equal(frontRow('condo', 2, 4, 10), undefined) // 8 m, 2 storeys: under both triggers
  assert.match(frontRow('condo', 3, 3.2, 10)!.label, /no 6 m front space/) // faces the road, so cl.53 applies
  assert.match(frontRow('condo', 3, 3.2, 10, 17)!.label, /^6 m clear/)
  assert.match(frontRow('office', 4, 4, 10)!.label, /no 12 m front space/)
})

test('the front space conditions we cannot measure are listed as not checked, only where the space is required', () => {
  let [listed, exempt] = [0, 0]
  for (const [ring, type] of [[SQUARE, 'condo'], [L, 'office'], [FLAG, 'condo'], [FLAG, 'office']] as const)
    for (const d of Object.values(ok(analyse(makeSite(ring, [{ edge: 0, width: 12 }]), type, zone)).designs)) {
      const row = d?.checks.find((c) => c.id === 'front-space')
      if (!d || !row) continue
      if (!/clear space/.test(row.label)) { exempt++; assert.ok(d.notChecked.every((n) => n.assumed)); continue }
      listed++
      const front = d.notChecked.filter((n) => !n.assumed)
      assert.equal(front.length, 3)
      for (const [i, re] of [/unbroken/, /connects to the public road.*6 m/, /5 m of clear height/].entries()) assert.match(front[i].label, re)
      assert.ok(front.every((n) => n.source === zone.frontSpace.source))
      assert.ok(!d.checks.some((c) => d.notChecked.some((n) => n.label === c.label))) // never counted as a pass
    }
  assert.ok(listed && exempt, `${listed} listed, ${exempt} exempt`)
})

test('road setback bands cover only the buildings MR 55 cl.41 and BMA cl.50 name (D29)', () => {
  const small = { type: 'condo' as const, height: 8, floors: 2, gfa: 2000 }
  const at = (f: Partial<typeof small> | { type: 'office' }, width: number) => roadSetback(zone, { ...small, ...f }, width)
  // Under every trigger: 3 m from the centre of a road under 6 m, and 1 m of clear space on any other.
  for (const [width, metres, clause] of [[3, 1.5, 'cl.41'], [5.99, 1, 'cl.55'], [8, 1, 'cl.55'], [16, 1, 'cl.55'], [30, 1, 'cl.55']] as const) {
    near(at({}, width).metres, metres, 1e-9)
    assert.ok(at({}, width).source.endsWith(clause), `${width} m: ${at({}, width).source}`)
  }
  // Each trigger alone brings in all three bands, and the checklist names the law it comes from.
  for (const [over, clause] of [[{ height: 8.01 }, 'cl.41'], [{ floors: 3 }, 'cl.41'], [{ type: 'office' }, 'cl.41'], [{ gfa: 2001 }, 'cl.50']] as const)
    for (const [width, metres] of [[4, 4], [8, 2], [16, 1.6], [20, 2], [30, 2]]) {
      near(at(over, width).metres, metres, 1e-9)
      assert.ok(at(over, width).source.endsWith(clause), `${JSON.stringify(over)}: ${at(over, width).source}`)
    }
  // The ordinance exempts homes of 3 storeys, 10 m and 1,000 m². The regulation does not, so the band stays.
  near(at({ height: 10, floors: 3, gfa: 1000 }, 8).metres, 2, 1e-9)

  // A 4.5 m deep plot on an 8 m road has room only without the band: 4.5 - 2 - 2 m leaves 0.5 m, 4.5 - 1 - 2 m leaves 1.5 m.
  const tight = local(makeSite([[0, 0], [5.5, 0], [5.5, 4.5], [0, 4.5]], [{ edge: 0, width: 8 }]))
  const { facts } = envelope(tight, zone, 'condo')
  assert.deepEqual([facts.height, facts.floors, facts.gfa <= 2000], [8, 2, true])
})

test('a building over 15 m keeps 2 m of clear space on the road side, inside the plot (BMA cl.55)', () => {
  const at = (height: number, width: number) => roadSetback(zone, { type: 'condo', height, floors: 5, gfa: 900 }, width)
  // 9.9 m and 12 m roads: the bands alone ask for 1.05 m and 1.2 m.
  for (const [width, band] of [[9.9, 1.05], [12, 1.2]]) {
    near(at(15, width).metres, band, 1e-9)
    near(at(15.01, width).metres, 2, 1e-9)
    assert.match(at(15.01, width).source, /cl\.55/)
  }
  near(at(22, 6).metres, 3, 1e-9) // A larger band still wins.

  // The same on finished shapes: a 16 m building 1.5 m from a 12 m road fails, a 14 m one passes.
  const site = local(makeSite(SQUARE, [{ edge: 0, width: 12 }]))
  const row = (floorHeight: number, y: number) =>
    checkDesign(site, zone, 'condo', [{ name: 'x', ring: [[10, y], [40, y], [40, y + 18], [10, y + 18]], base: 0, floorHeight, floors: 5 }])
      .find((c) => c.id === 'road-setback-12')!.pass
  assert.deepEqual([row(3.2, 1.5), row(3.2, 2), row(2.8, 1.5)], [false, true, true])
})

test('fire access and the rear walkway are listed as assumed, only for the buildings that need them', () => {
  const assumed = (type: 'condo' | 'office', width: number) =>
    Object.values(ok(analyse(makeSite(SQUARE, [{ edge: 0, width }]), type, zone)).designs).map((d) => {
      const rows = d!.notChecked.filter((n) => n.assumed)
      assert.ok(!d!.checks.some((c) => rows.some((n) => n.label === c.label))) // never counted as a pass
      return rows.map((n) => n.source.match(/cl.*/)![0])
    })
  const [strip, round, walkway] = ['cl.2', 'cl.3', 'cl.52(7)']
  // High-rise or extra-large on a 20 m road. An 8 m road allows neither.
  assert.deepEqual(assumed('condo', 20), [[strip, round], [strip, round]])
  assert.deepEqual(assumed('office', 20), [[strip, round, walkway], [strip, round, walkway]])
  assert.deepEqual(assumed('condo', 8), [[], []])
  assert.deepEqual(assumed('office', 8), [[walkway], [walkway]])
  for (const [re, clause] of [[/12 m wide.*unbroken from the road/, 'cl.2'], [/6 m wide all round/, 'cl.3'], [/uncovered and connected/, 'cl.52(7)']] as const)
    assert.ok(zone.assumed.some((r) => re.test(r.text) && r.source.endsWith(clause)))
})

test('the stated maximum is the one the road allows, and names the road it would take', () => {
  const huge: Ring = [[0, 0], [650, 0], [650, 650], [0, 650]]
  const limits = (width: number, type: 'condo' | 'office' = 'condo', nearStation = false, ring = huge) =>
    ok(analyse({ ...makeSite(ring, [{ edge: 0, width }]), nearStation }, type, zone)).limits
  const twelve = limits(12)
  near(twelve.maxFloorArea, 30_000, 0.1)
  near(twelve.zoneFloorArea, 8 * 650 * 650, 1)
  assert.deepEqual(twelve.cappedBy, { minRoadWidth: 18, minFrontage: 12, orStationWithin: undefined, source: 'Ministerial Regulation 33 (1992), cl.2' })
  // Below the fire rule's 10 m road the cap is just under 10,000 m².
  near(limits(8).maxFloorArea, 10_000, 0.1)
  assert.equal(limits(8).cappedBy!.minRoadWidth, 10)
  // The office test is the plan's, and a station lifts it to the next cap.
  near(limits(11, 'office').maxFloorArea, 10_000, 0.1)
  assert.equal(limits(11, 'office').cappedBy!.orStationWithin, 500)
  near(limits(11, 'office', true).maxFloorArea, 30_000, 0.1)
  // An 18 m road lifts every cap, and a small plot never meets one.
  near(limits(18).maxFloorArea, limits(18).zoneFloorArea, 0.1)
  assert.equal(limits(18).cappedBy, null)
  assert.equal(limits(12, 'condo', false, SQUARE).cappedBy, null)
})

/** Height over the narrowest side of the tower, and the podium's floors. */
const shape = (d: Analysis['designs']['slab']) => {
  const tower = d!.blocks.at(-1)!
  const ring = tower.geometry.coordinates[0].map((p) => localFrame([100.56, 13.74]).toLocal(p as Pt)).slice(0, -1) as Ring
  return { slim: d!.height / Math.min(...edges(ring).map(length)), podium: d!.blocks[0].properties.floors }
}

test('for the same floor area, the wider and lower tower wins', () => {
  // This plot and cap once gave a 31-floor tower, 8 times as tall as it was wide, on a one-floor podium.
  const a = ok(analyse(makeSite(L, [{ edge: 0, width: 11 }]), 'office', zone))
  const tower = a.designs['tower-on-podium']!
  assert.ok(tower.pass && tower.gfa > 9_000, String(tower.gfa))
  for (const d of [tower, a.designs.slab]) assert.ok(shape(d).slim <= 4, String(shape(d).slim))
  // Where the area can only come from height, the tower still goes up for it.
  const tall = ok(analyse(makeSite(L, [{ edge: 0, width: 20 }]), 'condo', zone)).designs['tower-on-podium']!
  assert.ok(shape(tall).slim > 4 && tall.gfa > 20_000)
})

test('limitedBy names the office cap when a station would lift it, even if this shape also meets the height limit', () => {
  for (const ring of [[[31, 6], [3, 28], [-23, 16], [-23, -22], [13, -29]], [[33, 11], [-7, 30], [-25, -14], [8, -34]]] as Ring[]) {
    const site = makeSite(ring, [{ edge: 0, width: 11 }])
    const [now, station] = [false, true].map((nearStation) =>
      ok(analyse({ ...site, nearStation }, 'office', zone)).designs['tower-on-podium']!)
    assert.ok(now.pass && station.gfa > now.gfa * 1.03)
    assert.match(now.limitedBy!.clause, /cl\.17\(10\)/, now.limitedBy!.label)
    assert.equal(now.limitedBy!.value, 12)
  }
})

/** The printed table as numbers: the floor rows, the total row, and the sentence under it. */
const readTable = (html: string) => {
  const rows = (part: string) => [...html.match(new RegExp(`<${part}>(.*)</${part}>`, 's'))![1].matchAll(/<tr>(.*?)<\/tr>/gs)]
    .map((r) => [...r[1].matchAll(/<td>(.*?)<\/td>/g)].map((c) => Number(c[1].replaceAll(',', ''))))
  const [, total, plot, far] = html.match(/([\d,]+) m² ÷ ([\d,]+) m² of plot = floor area ratio ([\d.]+)\./)!
  return { floors: rows('tbody'), total: rows('tfoot')[0], sum: [total, plot].map((n) => Number(n.replaceAll(',', ''))), far }
}

test('the printed floor table adds up, and agrees with the ratio and the checklist exactly', () => {
  const rnd = random(11)
  let designs = 0
  for (let k = 0; k < 40; k++) {
    const n = 4 + Math.floor(rnd() * 5)
    const ring = Array.from({ length: n }, (_, i): Pt => {
      const t = ((i + rnd() * 0.6) / n) * 2 * Math.PI
      const r = (18 + rnd() * 60) * (0.6 + 0.4 * rnd())
      return [r * Math.cos(t), r * Math.sin(t)]
    })
    if (selfIntersects(ring)) continue
    const type = k % 2 ? 'condo' : 'office'
    const a = ok(analyse(makeSite(ring, [{ edge: 0, width: 6 + rnd() * 25 }]), type, zone))
    for (const d of Object.values(a.designs)) {
      if (!d) continue
      designs++
      const t = readTable(floorTable(d, a.plotArea, type))
      const column = (i: number) => t.floors.reduce((s, r) => s + r[i], 0)
      // Strict equality throughout: these are the digits a client would add up by hand.
      assert.equal(t.floors.length, d.floorAreas.length)
      for (const [use, parking, floor] of [...t.floors, t.total]) assert.equal(use + parking, floor)
      assert.deepEqual([column(0), column(1), column(2)], t.total)
      assert.deepEqual([t.total[1], t.total[2]], [d.parking.spaces * 30, d.gfa])
      assert.deepEqual(t.sum, [d.gfa, a.plotArea])
      const far = d.checks.find((c) => c.id === 'far')!
      assert.equal(t.sum[0] / t.sum[1], far.actual)
      assert.equal(t.far, far.actual!.toFixed(2))
      const osr = d.checks.find((c) => c.source.endsWith('cl.17(2)'))!
      assert.equal((100 * (a.plotArea - d.footprint)) / t.total[2], osr.actual)
      assert.equal(d.blocks.reduce((s, b) => s + b.properties.floorArea, 0), t.total[2])
      // Whole metres must not drift from the drawn shapes: under 1 m² for each floor of each block.
      const drawn = d.blocks.reduce((s, b) => s + b.properties.floors * area([b.geometry.coordinates[0].map((p) => localFrame(b.geometry.coordinates[0][0] as Pt).toLocal(p as Pt)) as Ring]), 0)
      const parts = d.blocks.reduce((s, b) => s + b.properties.floors, 0)
      assert.ok(d.gfa >= drawn - 1 && d.gfa - drawn < parts + 1, `${d.gfa} against ${drawn}`)
    }
  }
  assert.ok(designs > 50, String(designs))
})

test('byRoad marks designs that the road keeps from the ratio, and only those', () => {
  const run = (ring: Ring, width: number) => ok(analyse(makeSite(ring, [{ edge: 0, width }]), 'condo', zone))
  const huge: Ring = [[0, 0], [200, 0], [200, 200], [0, 200]]
  const flags = (a: Analysis) => Object.values(a.designs).map((d) => d!.limitedBy!.byRoad)
  assert.deepEqual(flags(run(huge, 12)), [true, true]) // capped at 30,000 m²
  assert.deepEqual(flags(run(SQUARE, 8)), [true, true]) // no high-rise on an 8 m road
  assert.deepEqual(flags(run(L, 20)), [false, false]) // height against road width
  assert.deepEqual(flags(run(SQUARE, 30)), [false, false]) // the ratio itself
})

test('a type with no researched rules is refused', () => {
  assert.ok('errors' in analyse(makeSite(SQUARE, [{ edge: 0, width: 12 }]), 'hotel', zone))
})

test('the checklist fails a building that breaks the rules', () => {
  const site = local(makeSite(SQUARE, [{ edge: 0, width: 12 }]))
  const banned = { ...RULES, uses: { condo: { allowed: false, source: 'test' } } }
  const bad = checkDesign(site, banned, 'condo', [{ name: 'x', ring: [[1, 1], [59, 1], [59, 61], [1, 61]], base: 0, floorHeight: 4, floors: 20 }])
  const failed = bad.filter((c) => !c.pass).map((c) => c.id)
  for (const id of ['use', 'inside', 'far', 'open-space-0', 'open-space-1', 'road-setback-12', 'side-setback', 'road-height'])
    assert.ok(failed.includes(id), `${id} should fail`)
})

test('a banned building type still gets a design, marked as failing', () => {
  const a = ok(analyse(makeSite(SQUARE, [{ edge: 0, width: 20 }]), 'hotel', RULES))
  const d = a.designs.slab
  assert.ok(d && !d.pass)
  assert.deepEqual(d.checks.filter((c) => !c.pass).map((c) => c.id), ['use'])
})

test('bad input returns messages, not exceptions', () => {
  const road = [{ edge: 0, width: 12 }]
  const bad: Site[] = [
    makeSite([[0, 0], [50, 50], [50, 0], [0, 50]], road),
    makeSite([[0, 0], [50, 0]], road),
    makeSite([[0, 0], [50, 0], [100, 0]], road),
    makeSite(SQUARE, []),
    makeSite(SQUARE, [{ edge: 9, width: 12 }]),
    makeSite(SQUARE, [{ edge: 0, width: NaN }]),
    { plot: { type: 'Polygon', coordinates: [] }, roads: road },
    { plot: { type: 'Polygon', coordinates: [[[100, NaN], [101, 13], [101, 14]]] }, roads: road },
  ]
  for (const s of bad) assert.ok('errors' in analyse(s, 'condo', RULES))
})

test('a plot too small to build on gives no design and no crash', () => {
  const a = ok(analyse(makeSite([[0, 0], [5, 0], [5, 5], [0, 5]], [{ edge: 0, width: 12 }]), 'condo', RULES))
  assert.deepEqual(a.designs, { 'tower-on-podium': null, slab: null })
})

test("random plots: every design passes its own checklist, quickly", () => {
  const rnd = random(7)
  const times: number[] = []
  let designs = 0, plots = 0, noFront = 0
  for (let k = 0; k < 60; k++) {
    const n = 3 + Math.floor(rnd() * 9)
    const size = 15 + rnd() * 100
    const ring = Array.from({ length: n }, (_, i): Pt => {
      const t = ((i + rnd() * 0.8) / n) * 2 * Math.PI
      const r = size * (0.35 + 0.65 * rnd())
      return [r * Math.cos(t), r * Math.sin(t)]
    })
    if (selfIntersects(ring)) continue
    const roads = [{ edge: 0, width: 4 + rnd() * 36 }]
    if (rnd() > 0.5) roads.push({ edge: 1 + Math.floor(rnd() * (n - 1)), width: 4 + rnd() * 36 })
    const t0 = performance.now()
    const a = ok(analyse(makeSite(ring, roads), rnd() > 0.5 ? 'condo' : 'office', RULES))
    times.push(performance.now() - t0)
    plots++
    for (const d of Object.values(a.designs)) {
      if (!d) continue
      designs++
      if (d.kind === 'tower-on-podium') assert.ok(shape(d).podium > 1 || shape(d).slim <= 4, `plot ${k}: a needle on a one-floor podium`)
      const failed = d.checks.filter((c) => !c.pass)
      // Some plots barely touch their road, so no building can meet the front space rule there.
      if (failed.every((c) => c.id === 'front-space')) noFront += failed.length
      else assert.fail(`plot ${k}: ${JSON.stringify(failed)}`)
    }
  }
  times.sort((x, y) => x - y)
  console.log(`${plots} plots, ${designs} designs, ${noFront} without front space, median ${times[plots >> 1].toFixed(0)} ms, worst ${times.at(-1)!.toFixed(0)} ms`)
  assert.ok(buildingClasses(local(makeSite(SQUARE, [{ edge: 0, width: 12 }])), RULES, 'condo').length >= 3)
})
