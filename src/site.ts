import type { FilterSpecification, Map } from 'maplibre-gl';
import { inside, type LngLat, type XY } from './geo';

// Buildings and roads come from the basemap's own vector tiles: OpenStreetMap data in the OpenMapTiles
// schema, served by OpenFreeMap. Live Overpass queries were tried and dropped: on 2026-12-16 the main
// server was at capacity, one mirror was broken and the third took 25 s.
const SOURCE = 'openmaptiles';
const LAYER = 'buildings-3d';

/** Extrude every OSM building to its mapped height, under the labels. */
export function addBuildings(map: Map) {
  const firstLabel = map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
  map.addLayer(
    {
      id: LAYER,
      type: 'fill-extrusion',
      source: SOURCE,
      'source-layer': 'building',
      minzoom: 14,
      filter: ['!=', ['get', 'hide_3d'], true],
      paint: {
        'fill-extrusion-color': '#dcd7cf',
        'fill-extrusion-height': ['get', 'render_height'],
        'fill-extrusion-base': ['get', 'render_min_height'],
        'fill-extrusion-opacity': 0.92,
      },
    },
    firstLabel,
  );
}

const centre = (ring: XY[]): XY => {
  const c: XY = [0, 0];
  for (const [x, y] of ring) (c[0] += x / ring.length), (c[1] += y / ring.length);
  return c;
};

let hidden = '';

/** Hide the buildings standing on the plot: the plot is built on from scratch. */
export function hideBuildingsOn(map: Map, plot: LngLat[] | null) {
  const ids = new Set<string | number>();
  if (plot) {
    const plotCentre = centre(plot);
    for (const f of map.querySourceFeatures(SOURCE, { sourceLayer: 'building' })) {
      const g = f.geometry;
      if (f.id === undefined || (g.type !== 'Polygon' && g.type !== 'MultiPolygon')) continue;
      const polygons = g.type === 'Polygon' ? [g.coordinates] : g.coordinates;
      // shortcut: "on the plot" means either centre lies inside the other shape. A building that only
      // clips a plot edge stays; an exact overlap test is the upgrade if that shows up.
      for (const [outer] of polygons) {
        const ring = outer as XY[];
        if (inside(centre(ring), plot) || inside(plotCentre, ring)) ids.add(f.id);
      }
    }
  }
  const key = [...ids].sort().join();
  if (key === hidden) return;
  hidden = key;
  const base: FilterSpecification = ['!=', ['get', 'hide_3d'], true];
  map.setFilter(LAYER, ids.size ? ['all', base, ['!', ['in', ['id'], ['literal', [...ids]]]]] : base);
}
