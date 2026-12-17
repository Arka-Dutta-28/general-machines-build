import type { ExpressionSpecification, Map, StyleSpecification } from 'maplibre-gl';
import { localFrame, type LngLat, type XY } from './geo';

// Buildings and roads come from the basemap's own vector tiles: OpenStreetMap data in the OpenMapTiles
// schema, served by OpenFreeMap. Live Overpass queries were tried and dropped: on 2026-12-16 the main
// server was at capacity, one mirror was broken and the third took 25 s.
export const BASEMAP = 'https://tiles.openfreemap.org/styles/liberty';
/** Tried if the liberty style does not load; if this fails too, the offline copy below. */
export const FALLBACK_BASEMAP = 'https://tiles.openfreemap.org/styles/positron';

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
        // Warm and light, darker as they get taller, so the teal envelope and designs stay the strongest colour.
        'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 0],
          0, '#f6f0e8', 12, '#eee3d4', 30, '#e4d3bd', 60, '#d8c0a2', 120, '#c8aa88'],
        'fill-extrusion-height': ['get', 'render_height'],
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0], // the snapshot omits a base of 0
        'fill-extrusion-opacity': 0.9,
      },
    },
    under(map),
  );
}

/** Light for the extrusions (one sun, from the south-south-west) and a sky with a pale horizon. Setting a style resets both. */
export function dressMap(map: Map) {
  if (map.getLayer('building-3d')) map.removeLayer('building-3d'); // liberty's own extrusions would double ours and ignore the plot
  // Liberty's shop, food and service icons crowd the plot and its corner markers; the transit stations stay.
  for (const id of ['poi_r1', 'poi_r7', 'poi_r20']) if (map.getLayer(id)) map.removeLayer(id);
  map.setLight({ anchor: 'map', position: [1.5, 210, 35], color: '#ffffff', intensity: 0.4 });
  map.setSky({ 'sky-color': '#a9cbe8', 'horizon-color': '#f3eee6', 'fog-color': '#f3eee6', 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6 });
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

/**
 * Hide every building that overlaps the plot: the plot is built on from scratch. The overlap test
 * loads in its own chunk after the map; calls still apply in the order made, as each waits on it.
 */
export async function hideBuildingsOn(map: Map, plot: LngLat[] | null) {
  const { overlapTest } = await import('./overlap');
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

/** For each side of the plot, the nearest road a car can use within 60 m of the side's midpoint, with its class. */
export function roadsBySide(map: Map, plot: LngLat[]): ({ metres: number; road: string } | null)[] {
  const source = map.getSource('snapshot') ? 'snapshot' : 'openmaptiles';
  const { toLocal } = localFrame(plot[0]);
  const local = plot.map(toLocal);
  const roads = map
    .querySourceFeatures(source, source === 'openmaptiles' ? { sourceLayer: 'transportation' } : undefined)
    .map((f) => ({ g: f.geometry, road: String(f.properties.class ?? f.properties.highway) }))
    .filter(({ road }) => CAR_ROAD.test(road))
    // Tiles often join a road's pieces into one MultiLineString.
    .flatMap(({ g, road }) => (g.type === 'LineString' ? [g.coordinates] : g.type === 'MultiLineString' ? g.coordinates : [])
      .map((line) => ({ road, line: (line as LngLat[]).map(toLocal) })));
  return local.map((a, i) => {
    const b = local[(i + 1) % local.length];
    const mid: XY = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let best: { metres: number; road: string } | null = null;
    for (const { road, line } of roads)
      for (let k = 1; k < line.length; k++) {
        const d = segmentDistance(mid, line[k - 1], line[k]);
        if (d < (best?.metres ?? 60)) best = { metres: d, road }; // metres: no road within this is no guess
      }
    return best;
  });
}

// Right-of-way guesses by road class (D8), kept low: a guess too wide would overstate what may be built.
const WIDTH_GUESS: [RegExp, number, string][] = [
  [/^(motorway|trunk)/, 40, 'a highway'],
  [/^primary/, 30, 'a main road'],
  [/^secondary/, 20, 'a secondary road'],
  [/^tertiary/, 12, 'a main soi'],
  [/^service/, 6, 'a service lane'],
];
/** A guess at a road's right-of-way from its class; a soi (minor, residential and the rest) or no road gives 8 m. */
export function widthGuess(road: string | undefined): { metres: number; kind: string } {
  const hit = road ? WIDTH_GUESS.find(([re]) => re.test(road)) : undefined;
  return hit ? { metres: hit[1], kind: hit[2] } : { metres: 8, kind: 'a soi' };
}

function segmentDistance([px, py]: XY, [ax, ay]: XY, [bx, by]: XY): number {
  const [dx, dy] = [bx - ax, by - ay];
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}
