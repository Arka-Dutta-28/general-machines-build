import type { ExpressionSpecification, Map, StyleSpecification } from 'maplibre-gl';
import { localFrame, overlapTest, type LngLat, type XY } from './geo';

// Buildings and roads come from the basemap's own vector tiles: OpenStreetMap data in the OpenMapTiles
// schema, served by OpenFreeMap. Live Overpass queries were tried and dropped: on 2026-12-16 the main
// server was at capacity, one mirror was broken and the third took 25 s.
export const BASEMAP = 'https://tiles.openfreemap.org/styles/positron';

// If OpenFreeMap fails, a snapshot of the demo area ships with the site (scripts/snapshot-osm.mjs).
const SNAPSHOT_URL = new URL('data/osm-demo.geojson', document.baseURI).href;

/** A plain ground, for when the basemap style itself does not load. */
export const plainStyle: StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: 'ground', type: 'background', paint: { 'background-color': '#f1efe9' } }],
};

type Source = 'openmaptiles' | 'snapshot';
const VISIBLE: ExpressionSpecification[] = [['!=', ['get', 'hide_3d'], true], ['!=', ['geometry-type'], 'LineString']];
const layerOf = (source: Source) => `buildings-${source}`;
// Site layers go under the 3D layer and the labels: a flat layer drawn later paints over the buildings.
const under = (map: Map) => (map.getLayer('three') ? 'three' : map.getStyle().layers.find((l) => l.type === 'symbol')?.id);

/** Extrude every OSM building in `source` to its mapped height, under the labels and the 3D layer. */
export function addBuildings(map: Map, source: Source) {
  map.addLayer(
    {
      id: layerOf(source),
      type: 'fill-extrusion',
      source,
      ...(source === 'openmaptiles' ? { 'source-layer': 'building' } : {}),
      minzoom: 14,
      filter: ['all', ...VISIBLE],
      paint: {
        'fill-extrusion-color': '#dcd7cf',
        'fill-extrusion-height': ['get', 'render_height'],
        'fill-extrusion-base': ['get', 'render_min_height'],
        'fill-extrusion-opacity': 0.92,
      },
    },
    under(map),
  );
}

/** Draw roads and buildings from the shipped snapshot, and drop the tile buildings if there are any. */
export function useSnapshot(map: Map) {
  if (map.getSource('snapshot')) return;
  map.addSource('snapshot', {
    type: 'geojson',
    data: SNAPSHOT_URL,
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors, offline copy',
  });
  map.addLayer(
    {
      id: 'snapshot-roads',
      type: 'line',
      source: 'snapshot',
      filter: ['==', ['geometry-type'], 'LineString'],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      // About 8 m wide on the ground at Bangkok's latitude.
      paint: { 'line-color': '#ffffff', 'line-width': ['interpolate', ['exponential', 2], ['zoom'], 14, 0.9, 20, 55] },
    },
    under(map),
  );
  if (map.getLayer(layerOf('openmaptiles'))) map.removeLayer(layerOf('openmaptiles'));
  addBuildings(map, 'snapshot');
}

const hidden: Record<string, string> = {};

/** Hide every building that overlaps the plot: the plot is built on from scratch. */
export function hideBuildingsOn(map: Map, plot: LngLat[] | null) {
  for (const source of ['openmaptiles', 'snapshot'] as const) {
    const layer = layerOf(source);
    if (!map.getLayer(layer)) continue;
    const ids = new Set<string | number>();
    if (plot) {
      const { toLocal } = localFrame(plot[0]);
      const local = plot.map(toLocal);
      const overlaps = overlapTest(local);
      const xs = local.map((p) => p[0]);
      const ys = local.map((p) => p[1]);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const features = map.querySourceFeatures(source, source === 'openmaptiles' ? { sourceLayer: 'building' } : undefined);
      for (const f of features) {
        const g = f.geometry;
        if (f.id === undefined || ids.has(f.id) || (g.type !== 'Polygon' && g.type !== 'MultiPolygon')) continue;
        const polygons = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
        for (const [outer] of polygons) {
          const ring = (outer as LngLat[]).map(toLocal);
          const off = ring.every(([x]) => x < x0) || ring.every(([x]) => x > x1) ||
            ring.every(([, y]) => y < y0) || ring.every(([, y]) => y > y1);
          if (!off && overlaps(ring as XY[])) {
            ids.add(f.id);
            break;
          }
        }
      }
    }
    const key = [...ids].sort().join();
    if (key === hidden[layer]) continue;
    hidden[layer] = key;
    const notOnPlot: ExpressionSpecification = ['!', ['in', ['id'], ['literal', [...ids]]]];
    map.setFilter(layer, ['all', ...VISIBLE, ...(ids.size ? [notOnPlot] : [])]);
  }
}

// Tile `class` (OpenMapTiles) or snapshot `highway` (OSM) values that are roads a car can use.
const CAR_ROAD = /^(motorway|trunk|primary|secondary|tertiary|minor|service|unclassified|residential|living_street|road)(_link)?$/;

/** Index of the plot side nearest to a mapped road, or -1 when no road is loaded nearby. */
export function sideNearestRoad(map: Map, plot: LngLat[]): number {
  const source = map.getSource('snapshot') ? 'snapshot' : 'openmaptiles';
  const { toLocal } = localFrame(plot[0]);
  const local = plot.map(toLocal);
  const roads = map
    .querySourceFeatures(source, source === 'openmaptiles' ? { sourceLayer: 'transportation' } : undefined)
    .filter((f) => f.geometry.type === 'LineString' && CAR_ROAD.test(String(f.properties.class ?? f.properties.highway)))
    .map((f) => ((f.geometry as GeoJSON.LineString).coordinates as LngLat[]).map(toLocal));
  let best = -1;
  let bestDist = 60; // metres: no road within this of any side means no guess
  local.forEach((a, i) => {
    const b = local[(i + 1) % local.length];
    const mid: XY = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    for (const road of roads)
      for (let k = 1; k < road.length; k++) {
        const d = segmentDistance(mid, road[k - 1], road[k]);
        if (d < bestDist) (bestDist = d), (best = i);
      }
  });
  return best;
}

function segmentDistance([px, py]: XY, [ax, ay]: XY, [bx, by]: XY): number {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
