import type { Site } from '../index.ts'

const firstCorner = [100.567373, 13.73975]

export const soi31OfficePlot: Site['plot'] = {
  type: 'Polygon',
  coordinates: [[
    firstCorner,
    [100.567450, 13.74020],
    [100.567866, 13.74020],
    [100.567789, 13.73975],
    firstCorner,
  ]],
}

export const soi31RoadEdge = 0

/**
 * Official right-of-way of Sukhumvit Soi 31 (Sawatdi): 12.50 m, Watthana District road inventory,
 * secondary roads, row 2 (research/road-widths.md, D38). The 11 m and 12 m cases stay as scenarios
 * either side of the 12 m line in plan cl.36(2).
 */
export const soi31OfficialWidth = 12.5

// The lead's reported tower areas are baselines. A better-fitting design can exceed them.
export const soi31OfficeCases = [
  { width: 11, nearStation: false, baselineTowerFloorArea: 8_753, exceedsOfficeCap: false },
  { width: 11, nearStation: true, baselineTowerFloorArea: 10_450, exceedsOfficeCap: true },
  { width: 12, nearStation: false, baselineTowerFloorArea: 10_450, exceedsOfficeCap: true },
  // At the official width the cl.36(2) road exception holds, so the 10,000 m² cap does not bind.
  { width: soi31OfficialWidth, nearStation: false, baselineTowerFloorArea: 12_000, exceedsOfficeCap: true },
] as const
