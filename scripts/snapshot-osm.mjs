// Fetch OSM buildings and car roads around the demo plot from Overpass and write
// public/data/osm-demo.geojson. The map falls back to this file when the OpenFreeMap tiles fail.
// Run by hand: node scripts/snapshot-osm.mjs [south west north east]. The tool never calls Overpass.
import { writeFileSync } from 'node:fs';

const [S, W, N, E] = process.argv.length === 6 ? process.argv.slice(2).map(Number) : [13.7335, 100.5590, 13.7440, 100.5700];
const query = `[out:json][timeout:120];
(way["building"](${S},${W},${N},${E});relation["building"]["type"="multipolygon"](${S},${W},${N},${E});way["highway"](${S},${W},${N},${E}););
out geom;`;
const SERVERS = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];
const ROADS = /^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|road)(_link)?$/;

let osm;
for (const url of SERVERS) {
  try {
    const res = await fetch(url, { method: 'POST', body: new URLSearchParams({ data: query }), signal: AbortSignal.timeout(150_000) });
    if (res.ok) { osm = await res.json(); console.log(`from ${url}`); break; }
    console.log(`${url}: HTTP ${res.status}`);
  } catch (e) {
    console.log(`${url}: ${e.message}`);
  }
}
if (!osm) throw new Error('every Overpass server failed');

const num = (v) => (v === undefined ? undefined : Number.parseFloat(v));
const pt = ({ lon, lat }) => [Math.round(lon * 1e6) / 1e6, Math.round(lat * 1e6) / 1e6];
const closed = (g) => g.length > 3 && g[0].lat === g.at(-1).lat && g[0].lon === g.at(-1).lon;
// Same height rule as the OpenMapTiles render_height the tiles carry: height, else levels x 3.66 m, else 5 m.
// A base of 0 is left out (the map reads a missing base as the ground), to keep the file small.
const heights = (t) => {
  const base = num(t.min_height) || (num(t['building:min_level']) || 0) * 3.66;
  return { render_height: num(t.height) || (num(t['building:levels']) || 0) * 3.66 || 5, ...(base && { render_min_height: base }) };
};

const features = [];
for (const el of osm.elements) {
  const t = el.tags ?? {};
  if (el.type === 'way' && t.building && closed(el.geometry)) {
    features.push({ type: 'Feature', id: el.id, properties: heights(t), geometry: { type: 'Polygon', coordinates: [el.geometry.map(pt)] } });
  } else if (el.type === 'relation' && t.building) {
    // shortcut: outer rings only, and only those mapped as one closed way; holes are dropped.
    const outers = el.members.filter((m) => m.role === 'outer' && m.geometry && closed(m.geometry));
    if (outers.length)
      features.push({
        type: 'Feature', id: 1e10 + el.id, properties: heights(t), // offset keeps relation ids apart from way ids
        geometry: { type: 'MultiPolygon', coordinates: outers.map((m) => [m.geometry.map(pt)]) },
      });
  } else if (el.type === 'way' && ROADS.test(t.highway ?? '')) {
    // No id or name: only buildings are hidden by id, and only the road class is read.
    features.push({ type: 'Feature', properties: { highway: t.highway }, geometry: { type: 'LineString', coordinates: el.geometry.map(pt) } });
  }
}

const out = new URL('../public/data/osm-demo.geojson', import.meta.url);
writeFileSync(out, JSON.stringify({
  type: 'FeatureCollection',
  bbox: [W, S, E, N],
  attribution: '© OpenStreetMap contributors, ODbL',
  fetched: osm.osm3s?.timestamp_osm_base,
  features,
}));
const count = (type) => features.filter((f) => f.geometry.type.endsWith(type)).length;
console.log(`${count('Polygon')} buildings, ${count('LineString')} roads -> ${out.pathname}`);
