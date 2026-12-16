// The two plot tests that need polygon clipping. They live apart from geo.ts so the clipping
// library loads in its own chunk, after the map (T20).
import { area as regionArea, edges, inset, intersection, type Region } from './engine/geometry.ts';
import { area, localFrame, type LngLat, type XY } from './geo.ts';

/**
 * Returns a test for "this building reaches onto the plot", in local metres. Slivers thinner than
 * `tolerance` along the plot edge do not count: the zoom-14 tile grid is 0.58 m at Bangkok, so a
 * neighbour's wall on the plot line can land up to 0.3 m inside it.
 */
export function overlapTest(plot: XY[], tolerance = 0.5) {
  const core = inset(plot, edges(plot).map((seg) => ({ seg, distance: tolerance })));
  return (building: XY[]) => core.length > 0 && regionArea(intersection([building], core)) > 0.01;
}

/**
 * How much of the plot lies in the zone: 'inside', 'partly' or 'outside'. Both in lng/lat; the
 * zone may be concave or have holes (its rings in GeoJSON order). Measured in metres round the
 * plot's first corner, so 1 m² slivers from tracing the zone line do not count either way.
 */
export function zoneShare(plot: LngLat[], zone: LngLat[][]): 'inside' | 'partly' | 'outside' {
  const { toLocal } = localFrame(plot[0]);
  const local = plot.map(toLocal);
  const inZone = regionArea(intersection([local], zone.map((r) => r.map(toLocal)) as Region));
  return inZone < 1 ? 'outside' : area(local) - inZone < 1 ? 'inside' : 'partly';
}
