import { area as regionArea, edges, inset, intersection, type Region } from './engine/geometry.ts';

export type LngLat = [number, number];
export type XY = [number, number];

/**
 * Returns a test for "this building reaches onto the plot", in local metres. Slivers thinner than
 * `tolerance` along the plot edge do not count: the zoom-14 tile grid is 0.58 m at Bangkok, so a
 * neighbour's wall on the plot line can land up to 0.3 m inside it.
 */
export function overlapTest(plot: XY[], tolerance = 0.5) {
  const core = inset(plot, edges(plot).map((seg) => ({ seg, distance: tolerance })));
  return (building: XY[]) => core.length > 0 && regionArea(intersection([building], core)) > 0.01;
}

const A = 6378137; // WGS84 semi-major axis, metres
const F = 1 / 298.257223563;
const E2 = F * (2 - F);
const RAD = Math.PI / 180;

/**
 * Local tangent plane on the WGS84 ellipsoid: x metres east, y metres north of `origin`.
 * Within 1 km of the origin, distances are off by less than 0.01%. Web Mercator metres are not used
 * for measuring, because at Bangkok they overstate areas by about 0.4%.
 */
export function localFrame([lng0, lat0]: LngLat) {
  const sin = Math.sin(lat0 * RAD);
  const w = 1 - E2 * sin * sin;
  const mPerLng = (A / Math.sqrt(w)) * Math.cos(lat0 * RAD) * RAD;
  const mPerLat = ((A * (1 - E2)) / w ** 1.5) * RAD;
  return {
    toLocal: ([lng, lat]: LngLat): XY => [(lng - lng0) * mPerLng, (lat - lat0) * mPerLat],
    toLngLat: ([x, y]: XY): LngLat => [lng0 + x / mPerLng, lat0 + y / mPerLat],
  };
}

/** Area of a ring (open or closed) in the ring's units squared. */
export function area(ring: XY[]): number {
  let a = 0;
  for (let i = 0; i < ring.length; i++) {
    const [x1, y1] = ring[i];
    const [x2, y2] = ring[(i + 1) % ring.length];
    a += x1 * y2 - x2 * y1;
  }
  return Math.abs(a) / 2;
}

/**
 * Plot area in whole square metres, rounded down. The page and the engine both use it, so the
 * ratio of two printed numbers is the printed ratio. The 0.01 absorbs the noise of the projection.
 */
export const plotArea = (ring: XY[]): number => Math.floor(area(ring) + 0.01);

/** Even-odd point-in-polygon test. Works on lng/lat or local metres alike. */
export function inside([px, py]: XY, ring: XY[]): boolean {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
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
