import type { ZoneRules } from '../rules/types.ts'
import { area, difference, distanceTo, edges, inset, intersection, type Pt, type Region } from './geometry.ts'
import { applies, maxFootprint, roadSetback, sideSetback, type Facts, type LocalSite, type Slice } from './envelope.ts'

export type CutKind = 'road-setback' | 'side-setback' | 'road-height' | 'open-space'

/** What one rule takes out of the allowed space, so the page can show each rule on its own (brief: "each rule visibly changes it"). */
export interface Cut {
  kind: CutKind
  source: string
  /** The rule's own figure: the setback (m), the height where the slope starts (m), or the open ground it asks for (m²). */
  value: number
  /** What it takes from the allowed space: ground (m²), or volume (m³) for the height limit. 0 when it takes nothing here. */
  takes: number
  /** The part it removes, as prisms in local metres. Empty when it removes nothing here. */
  pieces: Slice[]
}

const shrink = (region: Region, d: number): Region =>
  region.flatMap((ring) => inset(ring, edges(ring).map((seg) => ({ seg, distance: d }))))
const volume = (pieces: Slice[]) => pieces.reduce((s, p) => s + area(p.region) * (p.top - p.base), 0)
const solid = (pieces: Slice[]) => pieces.filter((p) => p.top > p.base && area(p.region) > 0.01)

/**
 * Each rule's share of the allowed space. `slices` and `height` are the envelope; `footprint` is
 * the most ground a building of `gfa` may cover. Pieces may overlap: a corner of the plot is
 * taken by both the road and the side setback, and both show it.
 */
export function cuts(
  site: LocalSite, rules: ZoneRules, facts: Facts, slices: Slice[], height: number, footprint: number, gfa: number,
): { cuts: Cut[]; slope: Region; heightAt: (p: Pt) => number } {
  const plot: Region = [site.ring]
  const strip = (setbacks: Parameters<typeof inset>[1]) => difference(plot, inset(site.ring, setbacks))
  const upTo = (region: Region): Slice[] => (height > 0 ? solid([{ base: 0, top: height, region }]) : [])

  // Setbacks: the strip along each edge, at every height of the allowed space.
  // shortcut: one figure per kind of edge; with roads of different widths the label shows the first.
  const roads = site.roads.map((r) => ({ ...r, metres: roadSetback(rules, facts, r.width) }))
  const road = strip(roads.map((r) => ({ seg: r.reach, distance: r.metres.metres })))
  const side = sideSetback(rules, facts)
  const sides = site.sides.length ? strip(site.sides.map((seg) => ({ seg, distance: side.metres }))) : []

  // Height against road width: above the height where the slope meets the road setback, each slice
  // steps back under it. The slope itself is drawn over the steps.
  const ratio = rules.roadHeight.ratio
  const start = Math.min(...roads.map((r) => ratio * (r.metres.metres + r.width)))
  const [first, ...upper] = slices
  const stepped = first ? solid(upper.map((s) => ({ base: s.base, top: s.top, region: difference(first.region, s.region) }))) : []
  // shortcut: z is exact at every vertex, and the surface is flat between them only for one road. With two roads the
  // fold between them is cut straight; split the region per road if that ever shows.
  const heightAt = (p: Pt) =>
    Math.min(height, Math.max(start, Math.min(...site.roads.map((r) => ratio * (distanceTo([p], [r.reach]) + r.width)))))
  const slope = first && upper.length ? difference(first.region, slices[slices.length - 1].region) : []

  // Open space: the rules fix how much ground stays open, not where. If the setbacks leave less than
  // that, show the rest as an even band just inside them.
  const f = { ...facts, gfa }
  const binding = rules.openSpace.filter((r) => applies(r.when, f))
    .map((r) => ({ r, fp: maxFootprint(site, { ...rules, openSpace: [r] }, f) }))
    .sort((a, b) => a.fp - b.fp)[0]
  const ground = first?.region ?? []
  const extra = area(ground) - footprint
  let band: Region = []
  if (extra > 0.5) {
    let [lo, hi] = [0, 1]
    while (area(shrink(ground, hi)) > footprint && hi < 1e4) hi *= 2
    for (let i = 0; i < 14; i++) {
      const mid = (lo + hi) / 2
      if (area(shrink(ground, mid)) > footprint) lo = mid
      else hi = mid
    }
    band = difference(ground, shrink(ground, hi))
  }

  return {
    cuts: [
      { kind: 'road-setback', source: roads[0]?.metres.source ?? '', value: roads[0]?.metres.metres ?? 0, takes: area(road), pieces: upTo(road) },
      { kind: 'side-setback', source: side.source, value: side.metres, takes: area(sides), pieces: upTo(sides) },
      { kind: 'road-height', source: rules.roadHeight.source, value: start, takes: volume(stepped), pieces: stepped },
      {
        kind: 'open-space', source: binding?.r.source ?? '', value: site.area - footprint, takes: Math.max(0, area(band)),
        pieces: band.length ? solid(slices.map((s) => ({ ...s, region: intersection(band, s.region) }))) : [],
      },
    ],
    slope,
    heightAt,
  }
}
