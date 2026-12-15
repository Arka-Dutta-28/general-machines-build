import type { Feature, MultiPolygon, Polygon } from 'geojson'
import type { BuildingType, ZoneRules } from '../rules/types.ts'
import { area, type Pt, type Ring } from './geometry.ts'
import { accessCap, envelope, maxFootprint, readSite, type AccessCap, type Facts, type Site } from './envelope.ts'
import { concept, floorArea, type Concept, type Kind } from './concepts.ts'

export type { Site, Facts } from './envelope.ts'
export type { Check, Concept, Kind, LimitedBy } from './concepts.ts'

/** Extrude `geometry` from `base` to `top`, both in metres above the ground. */
export type Block = Feature<Polygon, { name: string; base: number; top: number; floors: number; floorHeight: number; floorArea: number }>
export type EnvelopeSlice = Feature<MultiPolygon, { base: number; top: number; area: number }>

export interface Design extends Omit<Concept, 'volumes'> { blocks: Block[] }

export interface Analysis {
  plotArea: number
  limits: {
    /** The most the road allows, up to the zone's ratio. `zoneFloorArea` is the ratio alone. */
    maxFloorArea: number
    zoneFloorArea: number
    /** The road rule that makes the first smaller than the second, or null. */
    cappedBy: AccessCap | null
    maxFootprint: number; minOpenSpace: number; minPlanted: number
  }
  /** `assumes` is the building size whose setbacks the envelope uses. */
  envelope: { height: number; assumes: Facts; slices: EnvelopeSlice[] }
  /** Null when no building of that kind fits the plot. */
  designs: Record<Kind, Design | null>
}

/** Everything the page shows, from the plot, its roads, the building type and the zone's rules. */
export function analyse(input: Site, type: BuildingType, rules: ZoneRules): Analysis | { errors: string[] } {
  if (!rules.uses[type]) return { errors: [`The rules for this building type in ${rules.id} have not been researched yet.`] }
  const read = readSite(input)
  if ('errors' in read) return read
  const { site } = read
  const polygon = (r: Ring): Pt[][] => [[...r, r[0]].map(site.toLngLat)]
  const env = envelope(site, rules, type)
  const maxFloorArea = env.maxGfa
  // At full floor area. A smaller building may cover a little more.
  const footprint = maxFootprint(site, rules, { ...env.facts, gfa: maxFloorArea })
  const perFloorArea = rules.openSpace.filter((r) => r.of === 'total floor area').reduce((m, r) => Math.max(m, r.min), 0)

  const cappedBy = accessCap(site, rules, type, maxFloorArea)

  const design = (kind: Kind): Design | null => {
    const c = concept(site, rules, kind, type)
    if (!c) return null
    const { volumes, ...rest } = c
    return {
      ...rest,
      // Even a design stopped by its height cannot reach the ratio when the road caps the whole plot.
      limitedBy: rest.limitedBy && { ...rest.limitedBy, byRoad: rest.limitedBy.byRoad || !!cappedBy },
      blocks: volumes.map((v) => ({
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: polygon(v.ring) },
        properties: {
          name: v.name, base: v.base, top: v.base + v.floors * v.floorHeight,
          floors: v.floors, floorHeight: v.floorHeight, floorArea: v.floors * floorArea(v),
        },
      })),
    }
  }
  return {
    plotArea: site.area,
    limits: {
      maxFloorArea, zoneFloorArea: rules.far.max * site.area,
      cappedBy,
      maxFootprint: footprint, minOpenSpace: site.area - footprint,
      minPlanted: rules.planted.shareOfOpenSpace * perFloorArea * maxFloorArea,
    },
    envelope: {
      height: env.height,
      assumes: env.facts,
      // An inset never has holes: every strip it removes touches the plot's outline.
      slices: env.slices.map((s) => ({
        type: 'Feature',
        geometry: { type: 'MultiPolygon', coordinates: s.region.map(polygon) },
        properties: { base: s.base, top: s.top, area: area(s.region) },
      })),
    },
    designs: { 'tower-on-podium': design('tower-on-podium'), slab: design('slab') },
  }
}
