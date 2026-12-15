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

// The lead's reported tower areas are baselines. A better-fitting design can exceed them.
export const soi31OfficeCases = [
  { width: 11, nearStation: false, baselineTowerFloorArea: 8_753, exceedsOfficeCap: false },
  { width: 11, nearStation: true, baselineTowerFloorArea: 10_450, exceedsOfficeCap: true },
  { width: 12, nearStation: false, baselineTowerFloorArea: 10_450, exceedsOfficeCap: true },
] as const
