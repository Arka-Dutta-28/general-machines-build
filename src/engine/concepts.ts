import type { BuildingType, ZoneRules } from '../rules/types.ts'
import {
  area, difference, distanceTo, edges, inside, intersection, largest, length, pack,
  type Pt, type Region, type Ring,
} from './geometry.ts'
import {
  applies, buildingClasses, maxFootprint, openSpace, regionAt, roadAccess, roadHeightLimit, roadSetback, sideSetback,
  type Facts, type LocalSite,
} from './envelope.ts'

export type Kind = 'tower-on-podium' | 'slab'

/** Design choices, not law. They shape the concepts and never decide a pass or a fail. */
export const DESIGN = {
  floorHeight: { condo: 3.2, office: 4, hotel: 3.5 } satisfies Record<BuildingType, number>,
  podium: { floorHeight: 3.5, minFloors: 2, maxFloors: 6, shareOfFloorArea: 0.3 },
  /**
   * Height / narrowest side. The search tries shapes up to 4 first, and goes slimmer only for
   * more floor area. Above about 8 a tower needs special structure.
   */
  slenderness: [4, 8],
  /** Designs within 3 % of each other count as the same floor area, so the wider and lower one wins. */
  sameFloorArea: 1.03,
  /** Towers may share a podium. A slab stands alone, because version 1 allows one building per plot (D16). */
  maxBlocks: { 'tower-on-podium': 3, slab: 1 } satisfies Record<Kind, number>,
  towerGap: 12,
  /** One car space with its share of the aisle (D14). */
  parkingArea: 30,
  plates: {
    'tower-on-podium': [
      [32, 32], [36, 24], [28, 28], [32, 20], [24, 24], [32, 16], [20, 20], [24, 16], [16, 16], [24, 12], [12, 12], [9, 9],
    ],
    slab: [18, 14, 10].flatMap((d) => [72, 60, 48, 36, 28, 20].filter((l) => l >= 1.9 * d).map((l) => [l, d])),
  } satisfies Record<Kind, number[][]>,
}

export interface Volume { name: string; ring: Ring; base: number; floorHeight: number; floors: number }
export interface Check {
  id: string
  label: string
  pass: boolean
  source: string
  /** Missing for a yes/no rule. */
  limit?: number
  actual?: number
  compare?: '<=' | '>='
  unit?: 'm' | 'm²' | 'x' | '%'
}
/** What stops a design from reaching the zone's floor area ratio. */
export interface LimitedBy {
  label: string
  clause: string
  /** The limit itself, in `unit`. */
  value?: number
  unit?: Check['unit']
  /** False when our own design choices stop the design before any rule does. */
  isRule: boolean
  /** True when a better road would allow more. The ratio is then out of reach at any height. */
  byRoad: boolean
  /** Floors still missing on each tower or slab, at the same shape. 0 when the ratio is used up. */
  floorsShort: number
  /** Every rule that fails by the time the design reaches the zone's ratio. */
  broken: Check[]
}
export interface Concept {
  kind: Kind
  volumes: Volume[]
  /** `area` is the whole floor. `parking` is the part of it set aside for cars. */
  floorAreas: { floor: number; elevation: number; area: number; parking: number }[]
  parking: { spaces: number; area: number; source: string }
  notices: { text: string; source: string }[]
  /** Conditions the tool does not measure. They are not passes. `assumed`: the design takes it as met. */
  notChecked: { label: string; source: string; assumed: boolean }[]
  gfa: number
  footprint: number
  height: number
  checks: Check[]
  pass: boolean
  /** Null for a design that fails: its failing rows say why. */
  limitedBy: LimitedBy | null
}

/**
 * One floor of a volume in whole square metres, rounded up. Every total is a sum of these, so
 * the table, the ratio and the checklist cannot disagree by a rounding.
 */
export const floorArea = (v: { ring: Ring }): number => Math.ceil(area([v.ring]) - 1e-3)
const topOf = (v: Volume) => v.base + v.floors * v.floorHeight
/** Parts stack, so count the floors that start at different heights. */
const storeys = (volumes: Volume[]) =>
  new Set(volumes.flatMap((v) => Array.from({ length: v.floors }, (_, i) => v.base + i * v.floorHeight))).size
const TOL = 0.005 // Clipper rounds to 1 mm, so 5 mm is noise, not a breach.

/**
 * Walk the building's outline in 0.5 m steps. Return the share of it that faces a road within
 * `within`, and the share that has `depth` metres of open plot straight in front, road side only.
 */
function frontShares(site: LocalSite, ring: Ring, within: number, depth: number) {
  const roads = site.roads.map((r) => r.reach)
  const total = edges(ring).reduce((s, e) => s + length(e), 0)
  let [nearRoad, clear] = [0, 0]
  for (const e of edges(ring)) {
    const [[ax, ay], [bx, by]] = e
    const len = length(e)
    if (!len) continue
    const [nx, ny] = [(by - ay) / len, -(bx - ax) / len] // Rings run counter-clockwise, so this points out.
    const n = Math.ceil(len / 0.5)
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n
      const p = (out: number): Pt => [ax + (bx - ax) * t + nx * out, ay + (by - ay) * t + ny * out]
      const d = distanceTo([p(0)], roads)
      if (d - distanceTo([p(0.1)], roads) < 0.07) continue // More than 45 degrees away from the road.
      if (d <= within) nearRoad += len / n
      if (inside(p(depth / 2), [site.ring]) && inside(p(depth), [site.ring])) clear += len / n
    }
  }
  return { nearRoad: nearRoad / total, clear: clear / total }
}

/** The front space rule for a building with this outline on the ground. Null when its use and size do not need one. */
function frontSpace(site: LocalSite, rules: ZoneRules, ring: Ring, f: Facts) {
  const r = rules.frontSpace
  const depth = Math.max(0, ...r.tiers.filter((t) => applies(t.when, f)).map((t) => t.depth))
  if (!depth) return null
  const away = r.exemptAway
  if (away.types.includes(f.type) && f.floors <= away.maxFloors && distanceTo(ring, site.roads.map((s) => s.reach)) > r.exemptWithin) return null
  const { nearRoad, clear } = frontShares(site, ring, r.exemptWithin, depth)
  const exempt = nearRoad > r.exemptShare
  return { depth, nearRoad, clear, exempt, pass: exempt || clear >= r.shareOfPerimeter }
}

/**
 * Measure a finished design against every rule. This works from the shapes alone and shares
 * no placement code with the generator, so it can catch the generator's mistakes.
 */
export function checkDesign(site: LocalSite, rules: ZoneRules, type: BuildingType, volumes: Volume[]): Check[] {
  const height = Math.max(...volumes.map(topOf))
  const gfa = volumes.reduce((s, v) => s + v.floors * floorArea(v), 0)
  const ground = volumes.filter((v) => v.base === 0)
  const open = site.area - ground.reduce((s, v) => s + floorArea(v), 0)
  const facts: Facts = { type, height, gfa, floors: storeys(volumes) }
  const atMost = (id: string, label: string, actual: number, limit: number, unit: Check['unit'], source: string, tol = TOL): Check =>
    ({ id, label, actual, limit, compare: '<=', unit, source, pass: actual <= limit + tol })
  const atLeast = (id: string, label: string, actual: number, limit: number, unit: Check['unit'], source: string, tol = TOL): Check =>
    ({ id, label, actual, limit, compare: '>=', unit, source, pass: actual >= limit - tol })
  const nearest = (segs: Parameters<typeof distanceTo>[1]) => Math.min(...volumes.map((v) => distanceTo(v.ring, segs)))

  const use = rules.uses[type]
  const side = sideSetback(rules, facts)
  // The podium is the widest part, so the ground floor is the largest floor.
  const largestFloor = site.area - open
  const checks: Check[] = [
    { id: 'use', label: 'Building type allowed in this zone', pass: !!use?.allowed, source: use?.source ?? 'Not researched' },
    {
      id: 'inside', label: 'Building is inside the plot', source: 'Plot outline',
      pass: area(difference(volumes.map((v) => v.ring), [site.ring])) < 0.1,
    },
    atMost('far', 'Floor area ratio', gfa / site.area, rules.far.max, 'x', rules.far.source, 1e-6),
    ...openSpace(site, rules, facts, largestFloor).map(({ rule, base }, i) =>
      atLeast(`open-space-${i}`, `Open space against ${rule.of}`, (100 * open) / base, 100 * rule.min, '%', rule.source, 1e-6)),
  ]
  for (const width of new Set(site.roads.map((r) => r.width))) {
    const limit = roadSetback(rules, facts, width)
    const segs = site.roads.filter((r) => r.width === width).map((r) => r.reach)
    checks.push(atLeast(`road-setback-${width}`, `Setback from the ${width} m road`, nearest(segs), limit.metres, 'm', limit.source))
  }
  if (site.sides.length)
    checks.push(atLeast('side-setback', 'Setback from other boundaries', nearest(site.sides), side.metres, 'm', side.source))

  // Measured to the nearest boundary of any kind, which is never farther than the rear one.
  for (const r of rules.sideSetback)
    if (r.ownRow && site.sides.length && applies(r.when, facts))
      checks.push(atLeast(`side-${r.ownRow}`, r.ownRow, nearest(site.sides), r.metres, 'm', r.source))

  // Each part has its own limit. Report the one with the least room.
  const [tight] = volumes
    .map((v) => ({ actual: topOf(v), limit: roadHeightLimit(site, rules, v.ring) }))
    .sort((a, b) => a.limit - a.actual - (b.limit - b.actual))
  checks.push(atMost('road-height', 'Height against road width, at the tightest point', tight.actual, tight.limit, 'm',
    rules.roadHeight.source, TOL * rules.roadHeight.ratio))

  roadAccess(site, rules, facts).forEach(({ rule, frontage, station, pass }, i) => {
    if (station) {
      checks.push({ id: `station-${i}`, label: `Within ${station.metres} m of a station (assumed)`, pass, source: station.source })
      return
    }
    const widest = Math.max(...site.roads.map((r) => r.width))
    checks.push(
      atLeast(`road-width-${i}`, 'Road wide enough for this size', widest, rule.minRoadWidth, 'm', rule.source, 0),
      { ...atLeast(`frontage-${i}`, 'Frontage on that road', frontage, rule.minFrontage, 'm', rule.source), pass },
    )
  })

  const front = rules.frontSpace
  const space = frontSpace(site, rules, ground[0].ring, facts)
  if (space)
    checks.push(space.exempt
      ? atLeast('front-space', `Building faces the road, so no ${space.depth} m front space is needed`, 100 * space.nearRoad, 100 * front.exemptShare, '%', front.exemptSource)
      : atLeast('front-space', `${space.depth} m clear space in front, as a share of the perimeter`, 100 * space.clear, 100 * front.shareOfPerimeter, '%', front.source))
  // A tall and large building meets the same clause twice. Show it once.
  return checks.filter((c, i) =>
    checks.findIndex((d) => d.label === c.label && d.limit === c.limit && d.source === c.source) === i)
}

/**
 * Add a floor to the finished design and see which rule gives way. It keeps the design's shape,
 * so it explains this design and not every possible building.
 */
function limitedBy(site: LocalSite, rules: ZoneRules, type: BuildingType, volumes: Volume[]): LimitedBy {
  const top = Math.max(...volumes.map((v) => v.base))
  const failed = (n: number) =>
    checkDesign(site, rules, type, volumes.map((v) => (v.base === top ? { ...v, floors: v.floors + n } : v)))
      .filter((c) => !c.pass)
  const gfa = volumes.reduce((s, v) => s + v.floors * floorArea(v), 0)
  const perFloor = volumes.filter((v) => v.base === top).reduce((s, v) => s + floorArea(v), 0)
  const floorsShort = Math.max(0, Math.floor((rules.far.max * site.area - gfa) / perFloor + 1e-6))
  const broken = floorsShort ? failed(floorsShort) : []

  // One floor can break several rules. Name the ratio first, then the road: no redesign can fix it.
  const order = ['far', 'road-width', 'frontage', 'road-height']
  const rank = (c: Check) => (order.findIndex((id) => c.id.startsWith(id)) + order.length + 1) % (order.length + 1)
  const rule = failed(1).sort((a, b) => rank(a) - rank(b))[0]
  return rule
    ? { ...named(rule), floorsShort, broken }
    : { label: 'Our own limits on the shape, such as how slim a building may be', clause: 'Design choice, not law', isRule: false, byRoad: false, floorsShort, broken }
}

const isAccess = (c: Check) => /^(road-width|frontage)/.test(c.id)
const named = (c: Check) => ({ label: c.label, clause: c.source, value: c.limit, unit: c.unit, isRule: true, byRoad: isAccess(c) })

function finish(site: LocalSite, rules: ZoneRules, kind: Kind, type: BuildingType, volumes: Volume[]): Concept {
  const levels = new Map<number, number>()
  for (const v of volumes)
    for (let i = 0; i < v.floors; i++) {
      const z = v.base + i * v.floorHeight
      levels.set(z, (levels.get(z) ?? 0) + floorArea(v))
    }
  const floorAreas = [...levels].sort((a, b) => a[0] - b[0]).map(([elevation, a], i) => ({ floor: i + 1, elevation, area: a, parking: 0 }))
  const gfa = floorAreas.reduce((s, f) => s + f.area, 0)
  const height = Math.max(...volumes.map(topOf))
  const facts: Facts = { type, height, gfa, floors: floorAreas.length }

  // When the cars' own floor does not count, each space uses up its share of floor plus its own area.
  const [demand] = rules.parking.filter((r) => applies(r.when, facts))
    .map((r) => ({ r, n: Math.ceil(gfa / (r.floorAreaPerSpace + (r.excludesParking ? DESIGN.parkingArea : 0)) - 1e-9) }))
    .sort((x, y) => y.n - x.n)
  const spaces = demand?.n ?? 0
  // Cars fill the building from the ground up.
  let left = spaces * DESIGN.parkingArea
  for (const f of floorAreas) left -= f.parking = Math.min(left, f.area)

  const checks = checkDesign(site, rules, type, volumes)
  const pass = checks.every((c) => c.pass)
  // The space has conditions only where it is required, not where the building faces the road.
  const front = rules.frontSpace
  const needsFront = checks.some((c) => c.id === 'front-space' && c.source === front.source)
  return {
    kind, volumes, floorAreas, checks,
    notChecked: [
      ...(needsFront ? front.notChecked.map((label) => ({ label, source: front.source, assumed: false })) : []),
      // A tall and large building meets the same clause twice. Show it once.
      ...rules.assumed.filter((r) => applies(r.when, facts))
        .filter((r, i, all) => all.findIndex((s) => s.text === r.text) === i)
        .map((r) => ({ label: r.text, source: r.source, assumed: true })),
    ],
    gfa, height,
    parking: { spaces, area: spaces * DESIGN.parkingArea, source: demand?.r.source ?? 'No parking rule applies at this size' },
    notices: [
      ...roadAccess(site, rules, facts).flatMap(({ rule, station }) =>
        station ? [{ text: `Assumed: the plot is within ${station.metres} m of a station, measured from the platform edge.`, source: station.source }]
          : rule.confirm ? [{ text: rule.confirm, source: rule.source }] : []),
      ...rules.notices.filter((n) => applies(n.when, facts)).map(({ text, source }) => ({ text, source })),
    ].filter((n, i, all) => all.findIndex((m) => m.text === n.text) === i),
    footprint: volumes.filter((v) => v.base === 0).reduce((s, v) => s + floorArea(v), 0),
    pass,
    limitedBy: pass ? limitedBy(site, rules, type, volumes) : null,
  }
}

/** The podium follows the plot's real outline, pulled in until it covers no more than `maxArea`. */
function podiumRing(pulledIn: (extra: number) => Region, maxArea: number): Ring | undefined {
  const whole = largest(pulledIn(0))
  if (!whole || floorArea({ ring: whole }) <= maxArea) return whole
  let [lo, hi] = [0, Math.sqrt(area([whole]))]
  for (let i = 0; i < 12; i++) {
    const mid = (lo + hi) / 2
    const r = largest(pulledIn(mid))
    if (r && floorArea({ ring: r }) > maxArea) lo = mid
    else hi = mid
  }
  return largest(pulledIn(hi))
}

/** The best design of one kind that fits one building class, or null. */
function massing(site: LocalSite, rules: ZoneRules, kind: Kind, cls: Facts, angles: number[], beat: number): Volume[] | null {
  const cache = new Map<number, Region>()
  const region = (z: number) => {
    const hit = cache.get(z) ?? regionAt(site, rules, cls, z)
    cache.set(z, hit)
    return hit
  }
  const mostGround = maxFootprint(site, rules, cls)
  const fh = DESIGN.floorHeight[cls.type]
  let podium: Volume | null = null
  if (kind === 'tower-on-podium') {
    const { floorHeight, minFloors, maxFloors, shareOfFloorArea } = DESIGN.podium
    const target = shareOfFloorArea * cls.gfa
    const widest = Math.min(mostGround, target, area(region(floorHeight)))
    for (let floors = Math.max(minFloors, Math.min(maxFloors, Math.floor(target / widest))); floors && !podium; floors--) {
      const ground = Math.min(mostGround, target / floors)
      const z = floors * floorHeight
      const even = podiumRing((extra) => regionAt(site, rules, cls, z, extra), ground)
      // Pulled in evenly, a podium on a big plot drifts too far from the road for the front space
      // rule. Then keep its front on the road and pull in only the other sides.
      const meets = even && (frontSpace(site, rules, even, { ...cls, height: Infinity, floors: Infinity })?.pass ?? true)
      const ring = meets ? even : podiumRing((extra) => regionAt(site, rules, cls, z, extra, 0), ground) ?? even
      if (ring && area([ring]) > 60) podium = { name: 'Podium', ring, base: 0, floorHeight, floors }
    }
    if (!podium) return null
  }
  const base = podium ? topOf(podium) : 0
  const used = podium ? podium.floors * floorArea(podium) : 0

  const found: { gfa: number; volumes: Volume[] }[] = []
  let bestGfa = beat
  search: for (const slimmest of DESIGN.slenderness) {
    // A slimmer shape, or a lower class, has to bring clearly more floor area than what we have.
    const clearlyMore = bestGfa * DESIGN.sameFloorArea
    const tallest = new Map<number[], number>()
    for (let count = 1; count <= DESIGN.maxBlocks[kind]; count++)
      for (const plate of DESIGN.plates[kind]) {
        const perFloor = count * plate[0] * plate[1]
        if (!podium && perFloor > mostGround) continue
        const ceiling = Math.min(cls.height, slimmest * plate[1])
        let hi = Math.min(Math.floor((cls.gfa - used) / perFloor + 1e-9), Math.floor((ceiling - base) / fh + 1e-9), cls.floors - (podium?.floors ?? 0), tallest.get(plate) ?? Infinity)
        if (hi < 2 || used + hi * perFloor <= Math.max(bestGfa, clearlyMore)) continue
        const at = (floors: number) => {
          const r = region(base + floors * fh)
          const free = podium ? intersection(r, [podium.ring]) : r
          for (const angle of angles) {
            const rings = pack(free, count, plate[0], plate[1], angle, DESIGN.towerGap)
            if (rings && (podium || (frontSpace(site, rules, rings[0], { ...cls, floors, height: floors * fh })?.pass ?? true))) return rings
          }
          return null
        }
        // Try the most floors first, then the fewest that would still beat the best so far.
        // Most layouts fail the second test, so few reach the search between the two.
        const need = Math.max(2, Math.floor((Math.max(bestGfa, clearlyMore) - used) / perFloor) + 1)
        let [lo, blocks] = [hi, at(hi)]
        if (!blocks) {
          lo = need
          hi--
          blocks = lo <= hi ? at(lo) : null
          if (blocks) while (lo < hi) {
            const mid = Math.ceil((lo + hi) / 2)
            const b = at(mid)
            if (b) [lo, blocks] = [mid, b]
            else hi = mid - 1
          }
          // More blocks never fit where fewer did not.
          tallest.set(plate, blocks ? lo : need - 1)
        }
        const gfa = used + lo * perFloor
        if (!blocks || gfa <= Math.max(bestGfa, clearlyMore)) continue
        bestGfa = gfa
        const name = kind === 'slab' ? 'Slab' : 'Tower'
        const volumes = blocks.map((ring, i) => ({ name: count > 1 ? `${name} ${i + 1}` : name, ring, base, floorHeight: fh, floors: lo }))
        found.push({ gfa, volumes: podium ? [podium, ...volumes] : volumes })
        if (gfa > 0.97 * cls.gfa) break search
      }
  }
  // Of the designs with about the same floor area, the lowest one wins.
  const height = (v: Volume[]) => Math.max(...v.map(topOf))
  const [lowest] = found.filter((d) => d.gfa * DESIGN.sameFloorArea >= bestGfa)
    .sort((a, b) => height(a.volumes) - height(b.volumes))
  return lowest?.volumes ?? null
}

/**
 * The largest design of this kind that passes every rule. When none passes, the one that fails
 * the fewest, with its failing rows. Null when none fits the plot.
 */
export function concept(site: LocalSite, rules: ZoneRules, kind: Kind, type: BuildingType): Concept | null {
  const square = (a: number) => ((a % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2)
  const longest = edges(site.ring).sort((a, b) => length(b) - length(a)).slice(0, 2)
  const angles = [...site.roads.map((r) => r.seg), ...longest]
    .map(([a, b]) => square(Math.atan2(b[1] - a[1], b[0] - a[0])))
    .filter((a, i, all) => all.findIndex((b) => Math.abs(a - b) < 0.02) === i)
    .slice(0, 3)
    .flatMap((a) => (kind === 'slab' ? [a, a + Math.PI / 2] : [a]))

  // A building too big for its road is the worst miss, because no redesign can fix it.
  const failures = (c: Concept) => c.checks.filter((k) => !k.pass).reduce((n, k) => n + (isAccess(k) ? 100 : 1), 0)
  let pass: Concept | null = null
  let fail: Concept | null = null
  // Designs that would pass on a better road. Bigger than the final one, they show that the road is the cap.
  const needRoad: Concept[] = []
  for (const cls of buildingClasses(site, rules, type).sort((a, b) => b.gfa - a.gfa || b.height - a.height)) {
    if (pass && cls.gfa <= pass.gfa) break
    const volumes = massing(site, rules, kind, cls, angles, pass?.gfa ?? 0)
    if (!volumes) continue
    const c = finish(site, rules, kind, type, volumes)
    if (c.pass) pass = c
    else {
      if (c.checks.every((k) => k.pass || isAccess(k))) needRoad.push(c)
      if (!fail || failures(c) < failures(fail)) fail = c
    }
  }
  const { limitedBy: limit, gfa = 0 } = pass ?? {}
  const next = needRoad.filter((c) => c.gfa > gfa * DESIGN.sameFloorArea).sort((a, b) => a.gfa - b.gfa)[0]
  if (pass && limit && next) pass.limitedBy = { ...limit, ...named(next.checks.find((k) => !k.pass)!) }
  return pass ?? fail
}
