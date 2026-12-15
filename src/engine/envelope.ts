import type { Polygon } from 'geojson'
import { localFrame, plotArea as wholePlotArea } from '../geo.ts'
import type { BuildingType, When, ZoneRules } from '../rules/types.ts'
import {
  area, distanceTo, edges, extendPast, inset, length, selfIntersects,
  type Pt, type Region, type Ring, type Seg,
} from './geometry.ts'

export interface Site {
  /** WGS84. Outer ring only. */
  plot: Polygon
  /** Edge i runs from ring vertex i to vertex i + 1. Width is the full right of way in metres. */
  roads: { edge: number; width: number }[]
  /** The user says a station is close enough for the rules that accept one (D19). Not checked. */
  nearStation?: boolean
}

/** `floors` counts storeys above ground. */
export interface Facts { type: BuildingType; height: number; gfa: number; floors: number }

/** A validated site in local metres. */
export interface LocalSite {
  ring: Ring
  /** Whole square metres. */
  area: number
  sides: Seg[]
  roads: { edge: number; width: number; seg: Seg; reach: Seg }[]
  nearStation: boolean
  toLngLat: (p: Pt) => Pt
}

export function readSite(site: Site): { site: LocalSite } | { errors: string[] } {
  const raw = site.plot.coordinates[0] ?? []
  if (site.plot.coordinates.length > 1) return { errors: ['The plot has a hole in it. Draw one outline.'] }
  if (raw.some((p) => p.length < 2 || !p.every(Number.isFinite))) return { errors: ['The plot has a point with no valid position.'] }
  const [first, last] = [raw[0], raw[raw.length - 1]]
  const open = raw.length > 1 && first[0] === last[0] && first[1] === last[1] ? raw.slice(0, -1) : raw
  if (open.length < 3) return { errors: ['The plot needs at least three corners.'] }

  const { toLocal, toLngLat } = localFrame(open[0] as Pt)
  const ring = (open as Pt[]).map(toLocal)
  const errors: string[] = []
  if (selfIntersects(ring)) errors.push('The plot outline crosses itself.')
  const plotArea = wholePlotArea(ring)
  if (plotArea < 1) errors.push('The plot has no area.')
  if (!site.roads.length) errors.push('Mark at least one side of the plot as facing a road.')
  for (const r of site.roads) {
    if (!Number.isInteger(r.edge) || r.edge < 0 || r.edge >= ring.length) errors.push(`The plot has no side ${r.edge}.`)
    if (!(r.width > 0 && Number.isFinite(r.width))) errors.push('A road width must be more than zero.')
  }
  if (errors.length) return { errors }

  const all = edges(ring)
  const isRoad = (i: number) => site.roads.some((r) => r.edge === (i + ring.length) % ring.length)
  return {
    site: {
      ring,
      area: plotArea,
      sides: all.filter((_, i) => !isRoad(i)),
      roads: site.roads.map(({ edge, width }) => {
        const seg = all[edge]
        const [a, b] = seg
        const reach: Seg = [
          isRoad(edge - 1) ? a : extendPast(b, a, ring),
          isRoad(edge + 1) ? b : extendPast(a, b, ring),
        ]
        return { edge, width, seg, reach }
      }),
      nearStation: !!site.nearStation,
      toLngLat,
    },
  }
}

export const applies = (w: When, f: Facts): boolean =>
  (!w.types || w.types.includes(f.type)) &&
  (w.heightFrom === undefined || f.height >= w.heightFrom) &&
  (w.heightOver === undefined || f.height > w.heightOver) &&
  (w.gfaFrom === undefined || f.gfa >= w.gfaFrom) &&
  (w.gfaOver === undefined || f.gfa > w.gfaOver) &&
  (w.floorsFrom === undefined || f.floors >= w.floorsFrom)

export interface Limit { metres: number; source: string }
const strictest = (list: Limit[]): Limit =>
  list.reduce((a, b) => (b.metres > a.metres ? b : a), { metres: 0, source: 'No setback rule applies' })

export const sideSetback = (rules: ZoneRules, f: Facts): Limit =>
  strictest(rules.sideSetback.filter((r) => applies(r.when, f)))

export const roadSetback = (rules: ZoneRules, f: Facts, width: number): Limit =>
  strictest([
    ...rules.frontSetback
      .filter((r) => applies(r.when, f) && width >= (r.roadFrom ?? 0) && width < (r.roadUnder ?? Infinity))
      .map((r) => ({
        metres: Math.max(r.metres ?? 0, (r.widthFraction ?? 0) * width, (r.fromCentre ?? 0) - width / 2),
        source: r.source,
      })),
    ...rules.sideSetback.filter((r) => r.alsoRoad && applies(r.when, f)),
  ])

/** The open space each rule asks of a building, in square metres. */
export const openSpace = (site: LocalSite, rules: ZoneRules, f: Facts, largestFloor: number) =>
  rules.openSpace.filter((r) => applies(r.when, f)).map((rule) => ({
    rule,
    base: { plot: site.area, 'largest floor': largestFloor, 'total floor area': f.gfa }[rule.of],
  }))

/** The most ground a building may cover and still leave the open space every rule asks for. */
export const maxFootprint = (site: LocalSite, rules: ZoneRules, f: Facts): number =>
  Math.min(...rules.openSpace.filter((r) => applies(r.when, f)).map((r) => ({
    plot: site.area * (1 - r.min),
    // The ground floor is the largest, so f <= area - min * f.
    'largest floor': site.area / (1 + r.min),
    'total floor area': site.area - r.min * f.gfa,
  })[r.of]), site.area)

/**
 * The part of the plot where a building with these facts may have volume at height z.
 * `extra` pulls the sides in by that much more, and `roadExtra` the road front.
 */
export function regionAt(site: LocalSite, rules: ZoneRules, f: Facts, z: number, extra = 0, roadExtra = extra): Region {
  const side = sideSetback(rules, f).metres
  return inset(site.ring, [
    ...site.sides.map((seg) => ({ seg, distance: side + extra })),
    ...site.roads.map((r) => ({
      seg: r.reach,
      distance: roadExtra + Math.max(roadSetback(rules, f, r.width).metres, z / rules.roadHeight.ratio - r.width),
    })),
  ])
}

/**
 * The tallest a shape may be under the road-width rule: its point nearest the road decides.
 * With more than one road the strictest one applies.
 */
export const roadHeightLimit = (site: LocalSite, rules: ZoneRules, shape: Ring): number =>
  Math.min(...site.roads.map((r) => rules.roadHeight.ratio * (distanceTo(shape, [r.reach]) + r.width)))

/** Does the site have the road, or the station, that this building needs? */
export function roadAccess(site: LocalSite, rules: ZoneRules, f: Facts) {
  return rules.roadAccess
    .filter((r) => applies(r.when, f))
    .map((r) => {
      // The law asks for one side this long on the road, so two short sides do not add up.
      const frontage = Math.max(0, ...site.roads.filter((s) => s.width >= r.minRoadWidth).map((s) => length(s.seg)))
      const byRoad = frontage >= r.minFrontage - 0.005
      const station = !byRoad && site.nearStation ? r.orStationWithin : undefined
      return { rule: r, frontage, station, pass: byRoad || !!station }
    })
}

/**
 * Bangkok rules switch on at thresholds, for example 23 m. So there is one set of limits per
 * side of each threshold. Return the ceiling of every combination, tallest first.
 */
export function buildingClasses(site: LocalSite, rules: ZoneRules, type: BuildingType): Facts[] {
  const whens = [
    ...rules.openSpace, ...rules.frontSetback, ...rules.sideSetback, ...rules.roadAccess,
  ].map((r) => r.when).filter((w) => !w.types || w.types.includes(type))
  const caps = (max: number, from: (w: When) => number | undefined, over: (w: When) => number | undefined) => {
    const under = whens.flatMap((w) => [(from(w) ?? Infinity) - 0.01, over(w) ?? Infinity])
    const all = [...new Set([max, ...under.filter((v) => v > 0 && v < max)])].sort((a, b) => b - a)
    // "Over 10,000" and "from 10,000" leave two ceilings 0.01 apart. The lower one is enough.
    return all.filter((v, i) => i === all.length - 1 || v - all[i + 1] > 0.02)
  }
  const heights = caps(Infinity, (w) => w.heightFrom, (w) => w.heightOver)
  const gfas = caps(rules.far.max * site.area, (w) => w.gfaFrom, (w) => w.gfaOver)
  const storeys = [...new Set([Infinity, ...whens.flatMap((w) => (w.floorsFrom ? [w.floorsFrom - 1] : []))])]
  const setbacks = (f: Facts) =>
    [sideSetback(rules, f), ...site.roads.map((r) => roadSetback(rules, f, r.width))].map((l) => l.metres).join()
  return heights.flatMap((height) => gfas.flatMap((gfa) => storeys.map((floors) => ({ type, height, gfa, floors }))))
    // Fewer storeys are worth a class of their own only where they bring the building closer to a boundary.
    .filter((f) => f.floors === Infinity || setbacks(f) !== setbacks({ ...f, floors: Infinity }))
}

export const isAllowed = (site: LocalSite, rules: ZoneRules, f: Facts) =>
  !!rules.uses[f.type]?.allowed && roadAccess(site, rules, f).every((a) => a.pass)

export interface Slice { base: number; top: number; region: Region }

/**
 * The allowed volume as a stack of slices, for the tallest class of building that the road
 * allows and that leaves room on the plot. A slim plot can be too narrow for the high-rise
 * setbacks and still take a low building.
 * Each slice uses its top, so the stack always sits inside the true sloping limit.
 */
export function envelope(site: LocalSite, rules: ZoneRules, type: BuildingType) {
  const classes = buildingClasses(site, rules, type)
  const room = (f: Facts, z: number) => area(regionAt(site, rules, f, z)) > 1
  const allowed = classes.filter((f) => isAllowed(site, rules, f))
  const facts = allowed.find((f) => room(f, 0)) ?? allowed[0] ?? classes[0]
  const { height, slices } = stack(site, rules, facts)
  // The most floor area of any class that the road allows and that has room.
  const usable = allowed.filter((f) => room(f, 0))
  const maxGfa = Math.max(...(usable.length ? usable : allowed.length ? allowed : classes).map((f) => f.gfa))
  return { facts, height, slices, maxGfa }
}

/** The allowed volume of one class of building, as a stack of slices (see `envelope`). */
export function stack(site: LocalSite, rules: ZoneRules, facts: Facts): { height: number; slices: Slice[] } {
  const exists = (z: number) => area(regionAt(site, rules, facts, z)) > 1
  let top = 0
  if (exists(0)) {
    const reach = Math.max(...site.roads.flatMap((r) => site.ring.map((p) => length([p, r.seg[0]]) + r.width)))
    let hi = Math.min(facts.height, rules.roadHeight.ratio * reach)
    if (exists(hi)) top = hi
    else for (let i = 0; i < 20; i++) {
      const mid = (top + hi) / 2
      if (exists(mid)) top = mid
      else hi = mid
    }
  }
  // Below this height the setback is stricter than the slope, so one slice is exact.
  const straight = Math.min(top, ...site.roads.map((r) =>
    rules.roadHeight.ratio * (roadSetback(rules, facts, r.width).metres + r.width)))
  const slices: Slice[] = top > 0 ? [{ base: 0, top: straight, region: regionAt(site, rules, facts, straight) }] : []
  const n = Math.min(40, Math.ceil((top - straight) / 3))
  for (let i = 0; i < n; i++) {
    const at = (k: number) => straight + ((top - straight) * k) / n
    slices.push({ base: at(i), top: at(i + 1), region: regionAt(site, rules, facts, at(i + 1)) })
  }
  return { height: top, slices }
}

export interface AccessCap { minRoadWidth: number; minFrontage: number; orStationWithin?: number; source: string }

/** The road rule that keeps a building at `gfa` from being any larger, or null when none does. */
export function accessCap(site: LocalSite, rules: ZoneRules, type: BuildingType, gfa: number): AccessCap | null {
  if (gfa >= rules.far.max * site.area - 0.01) return null
  const hit = roadAccess(site, rules, { type, height: 0, floors: 1, gfa: gfa + 0.02 }).find((a) => !a.pass)
  return hit ? {
    minRoadWidth: hit.rule.minRoadWidth, minFrontage: hit.rule.minFrontage,
    orStationWithin: hit.rule.orStationWithin?.metres, source: hit.rule.source,
  } : null
}
