import 'maplibre-gl/dist/maplibre-gl.css';
import './style.css';
import { Map, NavigationControl, setWorkerUrl } from 'maplibre-gl';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
import {
  TerraDraw,
  TerraDrawPolygonMode,
  TerraDrawSelectMode,
  ValidateNotSelfIntersecting,
  type GeoJSONStoreFeatures,
} from 'terra-draw';
import { TerraDrawMapLibreGLAdapter } from 'terra-draw-maplibre-gl-adapter';
import { plotArea, localFrame, type LngLat, type XY } from './geo';
import type { zoneShare } from './overlap';
import type { createScene, dispose } from './scene';
import { addBuildings, BASEMAP, dressMap, FALLBACK_BASEMAP, hideBuildingsOn, plainStyle, roadsBySide, useSnapshot, widthGuess } from './site';
import type { buildMassing } from './envelope';
import { floorTable } from './floor-table.ts';
import { verdict } from './verdict.ts';
import { zone } from './rules/zone';
import type { Analysis, Check, CutKind, Design, Kind, LimitedBy } from './engine/index.ts';
import type { BuildingType } from './rules/types.ts';
import type { Request } from './engine.worker.ts';

type Result = Analysis | { errors: string[] };
type View = 'envelope' | Kind;

const m = (n: number) => `${(Math.round(n * 10) / 10).toLocaleString('en-US')} m`;
// Height thresholds, read from the rules (heightFrom / heightOver), so no legal number is copied here.
const THRESHOLDS = [...new Set(JSON.stringify(zone).match(/"height(?:From|Over)":\d+(?:\.\d+)?/g)?.map((x) => Number(x.split(':')[1])) ?? [])];
/** A height, rounded down to 0.1 m so it never shows as reaching a threshold it is below (22.99 m reads 22.9 m). */
const h = (n: number) => {
  if (!Number.isFinite(n)) return 'no limit';
  const down = Math.floor(n * 10 + 1e-9) / 10;
  const over = THRESHOLDS.find((t) => down === t && n > t);
  return over === undefined ? `${down.toLocaleString('en-US')} m` : `just over ${over} m`;
};
const m2 = (n: number) => `${Math.round(n).toLocaleString('en-US')} m²`;
const m3 = (n: number) => `${Math.round(n).toLocaleString('en-US')} m³`;
const unit = (n: number, u: Check['unit'], height = false) =>
  u === 'm²' ? m2(n) : u === 'm' ? (height ? h(n) : m(n)) : u === 'x' ? `${n.toFixed(2)}` : `${n.toFixed(1)} %`;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

// Demo plot in ย.10-4, Watthana, checked against BMA sheet 1039 (research/zone-check.md, D17). Side 1 faces the soi.
const DEMO_PLOT: LngLat[] = [
  [100.5643, 13.738295],
  [100.56469, 13.738242],
  [100.56472, 13.73861],
  [100.56433, 13.738663],
];

const $ = (id: string) => document.getElementById(id)!;
const touch = matchMedia('(pointer: coarse)').matches;
const press = touch ? 'Tap' : 'Click';
/** The quiet label at the top of the map while something is loading or working; null hides it. */
const status = (text: string | null) => {
  $('status').hidden = text === null;
  if (text) $('status-text').textContent = text;
};

// MapLibre finds its worker next to its own module, which bundling moves. Point it at the real file.
setWorkerUrl(workerUrl);
// Started with the page so the engine has loaded by the time the map is ready: first result about
// 0.7 s sooner on Slow 4G, the map about 0.2 s later (T20).
const worker = new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' });

const map = new Map({
  container: 'map',
  style: BASEMAP,
  center: [100.56451, 13.73845],
  zoom: 17.3,
  pitch: 55,
  bearing: -25,
  maxPitch: 75,
});
map.addControl(new NavigationControl({ visualizePitch: true }), 'bottom-right');
// Centre the view in the part of the map the panels leave showing. On wide screens the two cards
// are symmetric and #panels has no box (display: contents), so this pads nothing.
const pad = () => {
  const r = $('panels').getBoundingClientRect();
  const sheet = r.width > innerWidth / 2; // phones: a sheet across the foot; otherwise a column on the left
  map.setPadding({ top: 0, left: sheet ? 0 : r.right, bottom: sheet ? innerHeight - r.top : 0, right: 0 });
};
pad();
addEventListener('resize', pad);
// On a phone the two cards are tabs of the sheet; elsewhere both show and the tabs are hidden.
type Tab = 'inputs' | 'results';
const tab = (id: Tab) => {
  $('panels').dataset.tab = id;
  for (const t of ['inputs', 'results']) $(`tab-${t}`).setAttribute('aria-selected', String(t === id));
};
$('tab-inputs').addEventListener('click', () => tab('inputs'));
$('tab-results').addEventListener('click', () => tab('results'));
$('zone-name').textContent = zone.name;
// On a phone the key would cover the plot, so it starts folded (the 640 px breakpoint in style.css).
if (innerWidth <= 640) ($('legend') as HTMLDetailsElement).open = false;
if (import.meta.env.DEV) Object.assign(window, { map }); // for poking at it from the console

// If OpenFreeMap fails, show a plain ground with the OSM snapshot of the demo area that ships with the site.
let basemap: 'loading' | 'ready' | 'failed' = 'loading';
let tileErrors = 0;
const offline = (why: string) => {
  const notice = $('map-notice');
  notice.textContent = `${why} Showing an offline copy of OpenStreetMap around the demo plot.`;
  notice.hidden = false;
  $('legend-existing').textContent = 'Existing buildings, OpenStreetMap (offline copy)';
};
let fallback: string | undefined = FALLBACK_BASEMAP; // if liberty fails, positron once, then the offline copy
let styleTimer: ReturnType<typeof setTimeout>;
const styleFailed = () => {
  if (basemap !== 'loading') return;
  clearTimeout(styleTimer);
  if (fallback) {
    map.setStyle(fallback);
    fallback = undefined;
    return void (styleTimer = setTimeout(styleFailed, 10_000));
  }
  basemap = 'failed';
  offline('The map server did not answer.');
  map.setStyle(plainStyle);
};
map.on('style.load', () => {
  dressMap(map); // before the first tiles are laid out, so removed layers cost nothing
  if (basemap === 'loading') basemap = 'ready';
});
map.on('error', (e) => {
  if (!map.getSource('snapshot')) console.error(e.error); // once offline, every missing tile would log
  if (basemap === 'loading') return styleFailed();
  // An error without a tile is the source's own TileJSON failing: no tile will ever load, so go offline at once.
  const { sourceId, tile } = e as { sourceId?: string; tile?: unknown };
  if (sourceId === 'openmaptiles' && !map.getSource('snapshot') && (!tile || ++tileErrors === 3)) {
    offline(tile ? 'The map tiles are not loading.' : 'The map server did not answer.');
    useSnapshot(map);
  }
});
styleTimer = setTimeout(styleFailed, 10_000);

map.on('load', () => {
  status('Checking the plot against the rules');
  if (basemap === 'failed') useSnapshot(map);
  else if (!map.getSource('snapshot')) addBuildings(map, 'openmaptiles');
  // three.js comes in its own chunk, after the first result, so it does not hold up the engine's
  // download. Until then this layer holds its place, above the buildings and below the drawing.
  let three: (ReturnType<typeof createScene> & { dispose: typeof dispose; buildMassing: typeof buildMassing }) | undefined;
  let gl: WebGL2RenderingContext;
  map.addLayer({ id: 'three', type: 'custom', renderingMode: '3d', onAdd: (_, g) => void (gl = g), render: (g, o) => three?.layer.render(g, o) });
  let threeAsked = false;
  const loadThree = () => threeAsked || (threeAsked = true, Promise.all([import('./scene'), import('./envelope')]).then(([s, e]) => {
    three = { ...s.createScene(map), dispose: s.dispose, buildMassing: e.buildMassing };
    three.layer.onAdd!(map, gl);
    render();
  }));

  // Reject self-intersecting plots. While drawing, only check committed corners.
  const noSelfCrossing = (f: GeoJSONStoreFeatures, { updateType }: { updateType: string }) =>
    updateType === 'provisional' ? { valid: true } : ValidateNotSelfIntersecting(f);
  // While editing, corners and the plot drag, and a dot between corners adds a corner when tapped or dragged.
  // Removing a corner and picking the road side show the corners but lock them, so a tap moves nothing.
  const flags = (edit: boolean) => ({
    polygon: {
      feature: {
        draggable: edit,
        validation: ValidateNotSelfIntersecting,
        coordinates: { draggable: edit, midpoints: edit && { draggable: true }, deletable: edit },
      },
    },
  });
  const polygon = new TerraDrawPolygonMode({
    validation: noSelfCrossing,
    // A click this close (px) to the first or the last corner closes the plot. The default, 40,
    // closed plots whose corners were merely near each other.
    pointerDistance: 10,
    styles: {
      fillColor: '#0b7285', fillOpacity: 0.15, outlineColor: '#0b7285', outlineWidth: 2,
      coordinatePointColor: '#0b7285', coordinatePointWidth: 5, coordinatePointOutlineColor: '#ffffff', coordinatePointOutlineWidth: 2,
      closingPointWidth: 7, closingPointColor: '#ffffff', closingPointOutlineColor: '#0b7285', closingPointOutlineWidth: 2,
    },
  });
  const draw = new TerraDraw({
    adapter: new TerraDrawMapLibreGLAdapter({ map }),
    modes: [
      polygon,
      new TerraDrawSelectMode({
        allowManualDeselection: false,
        keyEvents: null,
        // terra-draw tries corners before the dots between them, both within this many pixels. At its
        // default, 40, a dot on a small plot fell inside a corner's reach, so dragging it moved the corner.
        pointerDistance: touch ? 22 : 14,
        flags: flags(true),
        styles: {
          selectedPolygonColor: '#0b7285',
          selectedPolygonFillOpacity: 0.15,
          selectedPolygonOutlineColor: '#0b7285',
          selectedPolygonOutlineWidth: 2,
          selectionPointColor: '#ffffff',
          selectionPointOutlineColor: '#0b7285',
          selectionPointWidth: 5,
          selectionPointOutlineWidth: 2,
          midPointColor: '#0b7285',
          midPointOutlineColor: '#ffffff',
        },
      }),
    ],
  });
  draw.start();
  if (import.meta.env.DEV) Object.assign(window, { draw, polygon }); // for poking at drafts from the console

  let plotId: string | number | undefined;
  let mass: ReturnType<typeof buildMassing> | undefined;
  let last: { ring: LngLat[]; result: Result } | undefined;

  const plotRing = (): LngLat[] | null => {
    const f = plotId === undefined ? undefined : draw.getSnapshotFeature(plotId);
    return f?.geometry.type === 'Polygon' ? (f.geometry.coordinates[0].slice(0, -1) as LngLat[]) : null;
  };

  // Zone ย.10-4 as Codex traced it from the 2013 plan (research/zone-y10-4.md), drawn faintly.
  // A plot that is not wholly inside it gets a warning; the rules shown stay the Y.10 ones.
  const ZONE_URL = new URL('zone-y10-4.geojson', document.baseURI).href;
  let zoneRings: LngLat[][] | undefined;
  let zoneFailed = false; // then the results say the zone is not checked
  let share: typeof zoneShare | undefined; // in its own chunk, with the clipping library
  // The warning beside the limits and the verdict on a design both use this.
  const shareOf = (ring: LngLat[]) => zoneRings && share?.(ring, zoneRings);
  map.addSource('zone', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({
    id: 'zone', type: 'line', source: 'zone',
    paint: { 'line-color': '#8c5a2b', 'line-width': 2, 'line-opacity': 0.5, 'line-dasharray': [3, 2] },
  });
  // A faint band along the inside of the line shows which side is the zone. The traced ring runs
  // anticlockwise, so inside is on its left: a negative offset.
  map.addLayer({
    id: 'zone-inside', type: 'line', source: 'zone',
    paint: { 'line-color': '#8c5a2b', 'line-width': 10, 'line-offset': -6, 'line-opacity': 0.2 },
  });
  // One request draws the outline and measures against it.
  Promise.all([fetch(ZONE_URL).then((r) => r.json()), import('./overlap')])
    .then(([f, o]) => {
      (map.getSource('zone') as import('maplibre-gl').GeoJSONSource).setData(f);
      [zoneRings, share] = [f.geometry.coordinates, o.zoneShare];
      update();
    })
    .catch(() => { zoneFailed = true; update(); });

  // The side marked as facing the road, drawn on the map.
  map.addSource('road-edge', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({
    id: 'road-edge', type: 'line', source: 'road-edge',
    paint: { 'line-color': '#e8590c', 'line-width': 6, 'line-opacity': 0.9 },
  });

  const edgeSelect = $('road-edge') as HTMLSelectElement;
  const widthInput = $('road-width') as HTMLInputElement;
  const typeSelect = $('building-type') as HTMLSelectElement;
  const stationBox = $('near-station') as HTMLInputElement;
  const stationRule = zone.roadAccess.find((r) => r.orStationWithin)?.orStationWithin;
  if (stationRule) $('near-station-label').textContent = `A mass-transit platform is within ${stationRule.metres} m (assumed)`;
  const view = (): View => (document.querySelector('input[name=view]:checked') as HTMLInputElement).value as View;

  // One request at a time. A drag makes about 60 a second and the engine answers about 15, so
  // only the newest waits its turn. Every answer is drawn, so the 3D follows the pointer.
  type Job = { request: Request; ring: LngLat[] };
  let running: Job | undefined;
  let next: Job | undefined;
  let seq = 0;
  let clearedAt = 0;
  let slow: ReturnType<typeof setTimeout> | undefined;
  function ask(job: Job) {
    if (running) return void (next = job);
    running = job;
    slow ??= setTimeout(() => $('status').hidden && status('Recalculating'), 400);
    worker.postMessage(job.request);
  }
  worker.onmessage = ({ data }: MessageEvent<{ id: number; result: Result }>) => {
    const { ring } = running!;
    running = undefined;
    if (next) {
      const job = next;
      next = undefined;
      ask(job);
    } else {
      clearTimeout(slow);
      slow = undefined;
      status(null);
    }
    if (data.id <= clearedAt) return; // The plot it describes has been removed.
    last = { ring, result: data.result };
    render();
    loadThree();
  };

  // The road side is an index into the corners. Adding or removing a corner renumbers the sides,
  // so then the side whose midpoint is nearest the old side's midpoint takes over. Typed widths
  // follow their sides the same way.
  let roadEdge = 0;
  let mids: LngLat[] = []; // each side's midpoint, as of the last sync
  let typed: Record<number, string> = {}; // widths the user typed, by side
  let corners = 0;
  let autoRoad = true; // until the user picks a side, use the one nearest a mapped road

  function syncEdges(ring: LngLat[]) {
    const { toLocal } = localFrame(ring[0]);
    const local = ring.map(toLocal);
    const mid = (i: number): XY => {
      const [a, b] = [local[i], local[(i + 1) % local.length]];
      return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    };
    if (autoRoad) {
      const near = roadsBySide(map, ring);
      const side = near.reduce((best, r, i) => (r && r.metres < (near[best]?.metres ?? Infinity) ? i : best), -1);
      if (side >= 0) {
        roadEdge = side;
        autoRoad = false;
        $('road-hint').textContent = 'Set to the side nearest a mapped road. Change it if the plot faces another road.';
        guessWidth(near[side]!.road);
        // A guess made late, once the roads load, is part of the plot as it stands, not an undo step.
        if (mode !== 'draw') keep();
      }
    } else if (ring.length !== corners && mids.length) {
      const nearest = (old: LngLat) => {
        const [x, y] = toLocal(old);
        const d = (i: number) => Math.hypot(mid(i)[0] - x, mid(i)[1] - y);
        return local.reduce((best, _, i) => (d(i) < d(best) ? i : best), 0);
      };
      roadEdge = nearest(mids[roadEdge]);
      typed = Object.fromEntries(Object.entries(typed).map(([side, w]) => [nearest(mids[+side]), w]));
    }
    corners = ring.length;
    roadEdge = Math.min(roadEdge, ring.length - 1);
    const next = (roadEdge + 1) % ring.length;
    mids = ring.map((a, i) => {
      const b = ring[(i + 1) % ring.length];
      return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    });
    edgeSelect.innerHTML = local
      .map((a, i) => {
        const b = local[(i + 1) % local.length];
        return `<option value="${i}">Side ${i + 1}, ${m(Math.hypot(b[0] - a[0], b[1] - a[1]))}</option>`;
      })
      .join('');
    edgeSelect.value = String(roadEdge);
    (map.getSource('road-edge') as import('maplibre-gl').GeoJSONSource).setData({
      type: 'Feature', properties: {},
      geometry: { type: 'LineString', coordinates: [ring[roadEdge], ring[next]] },
    });
    placeNumbers();
  }

  // Side numbers on the map, as in the drop-down. Each sits just outside its side, clear of the dot
  // between corners that adds a corner, and lets taps through. The road side's number is orange.
  const numbers = document.createElement('div');
  numbers.className = 'side-numbers';
  map.getContainer().append(numbers);
  function placeNumbers() {
    const px = (plotRing() ?? []).map((p) => map.project(p));
    while (numbers.children.length > px.length) numbers.lastChild!.remove();
    while (numbers.children.length < px.length) numbers.append(document.createElement('span'));
    const turn = Math.sign(px.reduce((s, a, i) => s + a.x * px[(i + 1) % px.length].y - px[(i + 1) % px.length].x * a.y, 0));
    px.forEach((a, i) => {
      const b = px[(i + 1) % px.length];
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const len = Math.hypot(dx, dy);
      const out = (turn * 22) / (len || 1); // 22 px outward, whichever way the corners run on screen
      const el = numbers.children[i] as HTMLElement;
      el.textContent = String(i + 1);
      el.hidden = len < 28; // too short on screen to label
      el.classList.toggle('road', i === roadEdge);
      el.style.transform = `translate(${(a.x + b.x) / 2 + dy * out}px, ${(a.y + b.y) / 2 - dx * out}px) translate(-50%, -50%)`;
    });
  }
  map.on('move', placeNumbers);

  // Runs on every edit, including each frame of a drag, so it only measures and asks the worker.
  function update() {
    const ring = plotRing();
    if (ring) {
      const local = ring.map(localFrame(ring[0]).toLocal);
      $('plot-area').textContent = m2(plotArea(local));
      $('plot-corners').textContent = String(ring.length);
      const demo = ring.length === DEMO_PLOT.length && ring.every(([x, y], i) => Math.hypot(x - DEMO_PLOT[i][0], y - DEMO_PLOT[i][1]) < 1e-7);
      $('demo-note').hidden = !demo;
      $('hint').textContent = demo ? 'This is a demo plot. Draw a new plot, or edit its corners.' : '';
      const share = shareOf(ring);
      const warn = $('zone-warn');
      warn.hidden = !zoneFailed && (!share || share === 'inside');
      $('panels').classList.toggle('off-zone', share === 'partly' || share === 'outside');
      warn.textContent = zoneFailed ? 'Zone outline did not load; the zone is not checked.'
        : share === 'partly'
        ? 'This plot is only partly inside zone ย.10-4; the rules shown are for ย.10.'
        : 'This plot is outside zone ย.10-4; the rules shown are for ย.10.';
      syncEdges(ring);
      const request: Request = {
        id: ++seq,
        site: {
          plot: { type: 'Polygon', coordinates: [[...ring, ring[0]]] },
          roads: [{ edge: roadEdge, width: Number(widthInput.value) }],
          nearStation: stationBox.checked,
        },
        type: typeSelect.value as BuildingType,
      };
      ask({ request, ring });
    } else {
      clearedAt = seq;
      next = undefined;
      last = undefined;
      $('plot-area').textContent = '–';
      $('plot-corners').textContent = '–';
      $('demo-note').hidden = true;
      $('hint').textContent = '';
      $('zone-warn').hidden = true;
      $('panels').classList.remove('off-zone');
      edgeSelect.innerHTML = '';
      (map.getSource('road-edge') as import('maplibre-gl').GeoJSONSource).setData({ type: 'FeatureCollection', features: [] });
      placeNumbers();
      render();
    }
  }

  let comparing = false; // both designs side by side, in place of one design's card or the rule list
  let pointsShown = false; // a design's open points, once shown, stay shown as the card redraws
  function render() {
    if (mass) three!.scene.remove(mass.group), three!.dispose(mass.group), (mass = undefined); // only three makes a mass
    const errors = $('errors');
    const out = (id: string, text: string) => ($(id).textContent = text);
    legend();
    const ready = !!last && !('errors' in last.result);
    for (const el of document.querySelectorAll<HTMLInputElement>('#views input, #compare')) el.disabled = !ready; // nothing to show yet
    if (!last || 'errors' in last.result) {
      for (const id of ['max-gfa', 'env-height', 'max-footprint', 'min-open']) out(id, '–');
      out('env-class', plotRing() ? '' : 'Draw a plot on the map to see what the rules allow.');
      out('gfa-cap', '');
      $('cuts').innerHTML = '';
      $('rules-section').hidden = true;
      $('legend-class-cap').hidden = true;
      errors.hidden = !last;
      errors.textContent = last && 'errors' in last.result ? last.result.errors.join(' ') : '';
      $('design').innerHTML = '';
      $('tab-gfa').textContent = '';
      for (const el of document.querySelectorAll('.views small')) el.textContent = '';
      map.triggerRepaint();
      return;
    }
    const a = last.result;
    errors.hidden = true;
    out('max-gfa', m2(a.limits.maxFloorArea));
    out('tab-gfa', m2(a.limits.maxFloorArea));
    out('env-height', h(a.envelope.height));
    // Each choice's height under its name, so it is plain which design is the lower one.
    for (const k of ['envelope', 'tower-on-podium', 'slab'] as const)
      out(`h-${k}`, k === 'envelope' ? `up to ${h(a.envelope.height)}` : a.designs[k] ? h(a.designs[k]!.height) : 'does not fit');
    // Rounded toward the safe side, so the two add up to the plot.
    const footprint = Math.floor(a.limits.maxFootprint + 1e-6);
    out('max-footprint', m2(footprint));
    out('min-open', m2(a.plotArea - footprint));
    const cap = a.limits.cappedBy;
    out('gfa-cap', !cap ? '' :
      `The road caps the floor area. The zone ratio alone would allow ${m2(a.limits.zoneFloorArea)}, but a larger building needs ` +
      `${m(cap.minFrontage)} of frontage on a road at least ${m(cap.minRoadWidth)} wide` +
      `${cap.orStationWithin ? `, or a station within ${m(cap.orStationWithin)}` : ''} (${cap.source}).`);
    const f = a.envelope.assumes;
    // Only name a stricter class when one is left: "of any height" with the zone's full floor area is already the strictest.
    const more = [Number.isFinite(f.height) && 'taller', f.gfa < a.limits.zoneFloorArea - 1e-6 && 'larger'].filter(Boolean).join(' or ');
    out('env-class',
      `Setbacks assume a building ${Number.isFinite(f.height) ? `up to ${h(f.height)} tall` : 'of any height'}${Number.isFinite(f.floors) ? ` and ${f.floors} storeys` : ''} with up to ${m2(f.gfa)} of floor area.` +
      (more ? ` A ${more} building falls into a stricter class (high-rise from 23 m, extra-large from 10,000 m²).` : ''));

    if (three) {
      three.setOrigin(last.ring[0]);
      mass = three.buildMassing(a, view(), localFrame(last.ring[0]).toLocal);
      three.scene.add(mass.group);
    }
    $('cuts').innerHTML = cutsHtml(a);
    $('rules-section').hidden = comparing || view() !== 'envelope'; // a design shows its own checklist, whose rule rows light the same parts
    $('legend-class-cap').hidden = !a.envelope.cuts.some((c) => c.kind === 'class-cap');
    if (picked && !a.envelope.cuts.some((c) => c.kind === picked)) picked = null; // the road no longer refuses a high-rise
    $('design').innerHTML = comparing ? compareHtml(a, last.ring) : view() === 'envelope' ? '' : designHtml(a.designs[view() as Kind], a, last.ring);
    showRule();
  }

  // A rule row, in the list of what each rule takes away or on a design's checklist, shows that
  // rule's part of the allowed space in 3D: while the mouse is over it, or until it is tapped again.
  const rowOf = (kind: CutKind) => `data-rule="${kind}" role="button" tabindex="0" aria-pressed="false"`;
  const RULE_OF: [RegExp, CutKind][] = [
    [/^road-setback/, 'road-setback'], [/^side-setback$/, 'side-setback'], [/^road-height$/, 'road-height'], [/^open-space/, 'open-space'],
  ];
  let hovered: CutKind | null = null;
  let picked: CutKind | null = null;
  function showRule() {
    const on = hovered ?? picked;
    mass?.highlight(on);
    for (const el of document.querySelectorAll<HTMLElement>('[data-rule]')) {
      el.classList.toggle('on', el.dataset.rule === on);
      el.setAttribute('aria-pressed', String(el.dataset.rule === picked));
    }
    map.triggerRepaint();
  }
  const ruleAt = (e: Event) => ((e.target as Element).closest?.('[data-rule]') as HTMLElement | null)?.dataset.rule as CutKind | undefined;
  document.addEventListener('pointerover', (e) => {
    const rule = e.pointerType === 'touch' ? hovered : ruleAt(e) ?? null; // a finger has no hover: it taps
    if (rule !== hovered) (hovered = rule), showRule();
  });
  document.addEventListener('click', (e) => {
    const rule = ruleAt(e);
    if (rule) (picked = picked === rule ? null : rule), showRule();
  });
  document.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && ruleAt(e)) e.preventDefault(), (e.target as HTMLElement).click();
  });

  function cutsHtml(a: Analysis): string {
    const width = Number(widthInput.value);
    return a.envelope.cuts.map((c) => {
      const [title, detail, takes] = {
        'road-setback': ['Road setback', `${m(c.value)} from the ${m(width)} road`, `−${m2(c.takes)}`],
        'side-setback': ['Side setbacks', `${m(c.value)} from the other boundaries`, `−${m2(c.takes)}`],
        'road-height': c.takes
          ? ['Height against road width', `Slopes back above ${h(c.value)}, ${zone.roadHeight.ratio} m up for each metre from the far side of the road`, `−${m3(c.takes)}`]
          : ['Height against road width', `Would start at ${h(c.value)}, above this space`, 'none'],
        'class-cap': ['High-rise not allowed on this road', !c.access ? '' : (c.access.width < c.access.minRoadWidth
          ? `A high-rise needs a road at least ${m(c.access.minRoadWidth)} wide; this one is ${m(c.access.width)}.`
          : `A high-rise needs ${m(c.access.minFrontage)} of frontage on the road; this plot has ${m(c.access.frontage)}.`) +
          ` The space stops at ${h(c.value)}`, `−${m3(c.takes)}`],
        'open-space': c.takes
          ? ['Open space', `${m2(c.value)} of the plot stays open. The rules say how much, not where: the band is one way to place it`, `−${m2(c.takes)}`]
          : ['Open space', `${m2(c.value)} of the plot stays open. The setbacks already leave that much`, 'none'],
      }[c.kind];
      return `<li ${rowOf(c.kind)}><i class="sw ${c.kind}"></i><span class="what">${title}<small>${esc(detail)}</small></span>` +
        `<span class="takes">${takes}</span><span class="src">${esc(c.source)}</span></li>`;
    }).join('');
  }

  /** The map key lists the design only while one is shown, by the name on its view switch. */
  function legend() {
    const input = document.querySelector('input[name=view]:checked') as HTMLInputElement;
    const shown = !!last && !('errors' in last.result) && view() !== 'envelope' && !!last.result.designs[view() as Kind];
    $('legend-design').hidden = !shown;
    $('legend-design-name').textContent = `Design: ${input.nextElementSibling!.textContent!.toLowerCase()}`;
  }

  function limitHtml(l: LimitedBy | null, far: number): string {
    if (!l) return '';
    if (!l.floorsShort) return '<p class="hint">Uses all the floor area the zone allows, to the nearest whole floor.</p>';
    const value = l.value === undefined ? '' : `, ${unit(l.value, l.unit)}`;
    return `<p class="hint">Stops at FAR ${far.toFixed(2)}: <strong>${esc(l.label)}</strong>${value} (${esc(l.clause)}).` +
      (l.byRoad ? '' : ` FAR ${zone.far.max} would take ${l.floorsShort} more floor${l.floorsShort > 1 ? 's' : ''} at this shape.`) + '</p>';
  }

  /** Both designs side by side, each with a button that shows it in 3D (and hides it again). */
  function compareHtml(a: Analysis, ring: LngLat[]): string {
    const share = shareOf(ring);
    const kinds: Kind[] = ['tower-on-podium', 'slab'];
    const name = (k: Kind) => document.querySelector(`input[name=view][value="${k}"]`)!.nextElementSibling!.textContent!;
    const head = kinds.map((k) => `<th scope="col">${name(k)}${a.designs[k] ? '' : '<small>Does not fit this plot</small>'}</th>`).join('');
    // The buttons get a row of their own, so they line up when one name wraps.
    const show = kinds.map((k) => `<td>${!a.designs[k] ? '' : view() === k
      ? `<button type="button" data-show="${k}" aria-pressed="true">Shown in 3D</button>`
      : `<button type="button" data-show="${k}" aria-pressed="false">Show in 3D</button>`}</td>`).join('');
    const row = (label: string, value: (d: Design) => string) =>
      `<tr><th scope="row">${label}</th>${kinds.map((k) => `<td>${a.designs[k] ? value(a.designs[k]!) : '–'}</td>`).join('')}</tr>`;
    const limit = ({ limitedBy: l }: Design) => !l ? '–' : !l.floorsShort ? 'Nothing: it uses all the floor area allowed'
      : `${esc(l.label)}${l.value === undefined ? '' : `, ${unit(l.value, l.unit)}`}<small>${esc(l.clause)}</small>`;
    return `<table class="compare"><thead><tr><td></td>${head}</tr><tr><td></td>${show}</tr></thead><tbody>
      ${row('Verdict', (d) => { const v = verdict(d, share); return `<span class="badge ${v.tone}">${v.text}</span>`; })}
      ${row('Floor area, parking included', (d) => m2(d.gfa))}
      ${row('Floor area ratio', (d) => `${(d.gfa / a.plotArea).toFixed(2)} of ${zone.far.max}`)}
      ${row('Height', (d) => h(d.height))}
      ${row('Floors', (d) => String(d.floorAreas.length))}
      ${row('Parking', (d) => `${d.parking.spaces} spaces`)}
      ${row('Limited by', limit)}
    </tbody></table>`;
  }

  function designHtml(d: Design | null, a: Analysis, ring: LngLat[]): string {
    if (!d) return '<p class="verdict fail">No design of this kind fits this plot.</p>';
    const { text, tone } = verdict(d, shareOf(ring));
    const rows = d.checks.map((c) => {
      const isHeight = /height/i.test(c.id);
      const vs = c.actual === undefined ? '' :
        `${unit(c.actual, c.unit, isHeight)} ${c.compare === '<=' ? '≤' : '≥'} ${unit(c.limit!, c.unit, isHeight)}`;
      const rule = RULE_OF.find(([re]) => re.test(c.id))?.[1];
      return `<li class="${c.pass ? 'pass' : 'fail'}" ${rule ? rowOf(rule) : ''}><span class="mark">${c.pass ? 'Pass' : 'Fail'}</span>` +
        `<span>${esc(c.label)}</span><span class="vs">${vs}</span><span class="src">${esc(c.source)}</span></li>`;
    }).join('');
    const open = d.notChecked.map((n) =>
      `<li class="open"><span class="mark">${n.assumed ? 'Assumed, not measured' : 'Not checked'}</span><span>${esc(n.label)}</span><span class="src">${esc(n.source)}</span></li>`).join('');
    const notices = d.notices.map((n) => `<p class="hint">${esc(n.text)} <em>${esc(n.source)}</em></p>`).join('');
    // What the verdict leaves open sits right under it, folded to one line so the figures stay in view (T20).
    const n = d.notChecked.length;
    return `
      <p class="verdict"><span class="badge ${tone}">${text}</span></p>
      ${!n ? notices : `<details class="open-points"${pointsShown ? ' open' : ''}>
        <summary>${n} point${n > 1 ? 's' : ''} assumed or not checked · <span class="show">Show</span><span class="hide">Hide</span></summary>
        <ul class="checks">${open}</ul>${notices}
      </details>`}
      <dl class="summary">
        <dt>Height</dt><dd>${h(d.height)}</dd>
        <dt>Floor area, parking included</dt><dd>${m2(d.gfa)}</dd>
        <dt>Floor area ratio</dt><dd>${(d.gfa / a.plotArea).toFixed(2)} of ${zone.far.max}</dd>
        <dt>Footprint</dt><dd>${m2(d.footprint)}</dd>
        <dt>Open space</dt><dd>${m2(a.plotArea - d.footprint)}</dd>
        <dt>Parking</dt><dd>${d.parking.spaces} spaces, ${m2(d.parking.area)}</dd>
      </dl>
      ${limitHtml(d.limitedBy, d.gfa / a.plotArea)}
      ${floorTable(d, a.plotArea, a.envelope.assumes.type)}
      <ul class="checks">${rows}</ul>`;
  }

  // A new road side, or a new plot's first side, gets a width guessed from that road's class (D8),
  // marked as a guess until the user types a width.
  function guessWidth(road: string | undefined) {
    const g = widthGuess(road);
    widthInput.value = String(g.metres);
    $('width-guess').hidden = false;
    $('width-hint').textContent = (road ? `A guess for ${g.kind} (OSM: ${road}).` : `No mapped road beside this side, so ${g.metres} m is a guess.`) +
      ' Measure boundary to boundary, or check the land office record.';
  }
  // A width the user typed for a side stays with that side; any other side gets a guess.
  function typedWidth(width: string) {
    widthInput.value = width;
    $('width-guess').hidden = true;
    $('width-hint').textContent = 'Boundary to boundary, as you entered it.';
  }
  const pickRoad = (i: number) => {
    if (i !== roadEdge) {
      const width = typed[i];
      if (width === undefined) guessWidth(roadsBySide(map, plotRing() ?? [])[i]?.road);
      else typedWidth(width);
    }
    roadEdge = i;
    autoRoad = false;
    $('road-hint').textContent = '';
    update();
    keep(); // undo keeps the side picked since
  };
  edgeSelect.addEventListener('change', () => pickRoad(Number(edgeSelect.value)));
  widthInput.addEventListener('input', () => {
    typedWidth(widthInput.value);
    typed[roadEdge] = widthInput.value;
    update();
    keep();
  });
  typeSelect.addEventListener('change', update);
  stationBox.addEventListener('change', update);
  $('views').addEventListener('change', render);
  $('compare').addEventListener('click', () => {
    comparing = !comparing;
    $('compare').setAttribute('aria-pressed', String(comparing));
    render();
  });
  $('design').addEventListener('click', (e) => {
    const k = ((e.target as Element).closest('[data-show]') as HTMLElement | null)?.dataset.show;
    if (!k) return;
    (document.querySelector(`input[name=view][value="${k === view() ? 'envelope' : k}"]`) as HTMLInputElement).checked = true;
    render();
  });
  // 'toggle' does not bubble, so listen in the capture phase.
  $('design').addEventListener('toggle', (e) => {
    if ((e.target as Element).matches('.open-points')) pointsShown = (e.target as HTMLDetailsElement).open;
  }, true);

  // Map modes. At rest the plot is locked, so a drag pans the map. Every other mode shows a banner on
  // the map with its instruction and Cancel; Esc cancels too.
  type Mode = 'idle' | 'edit' | 'draw' | 'remove' | 'road';
  let mode: Mode = 'idle';
  let back: Mode = 'idle'; // where removing a corner and picking the road side return to
  let fresh = false; // editing a plot that was just drawn
  let note = ''; // a one-off message in the banner, such as a missed tap

  // Undo: the plot, with its road side and width, before each finished change.
  // widthHint is HTML, so the demo's source link survives Undo and Cancel.
  type Road = { roadEdge: number; roadHint: string; width: string; widthHint: string; guessed: boolean; typed: Record<number, string> };
  type Plot = { ring: LngLat[] } & Road;
  const history: Plot[] = [];
  let stable: Plot | undefined; // the plot as of the last finished change
  let before: Plot | undefined; // the plot when editing or drawing began, for Cancel
  let historyAt = 0; // history length then
  const road = (): Road => ({
    roadEdge, roadHint: $('road-hint').textContent ?? '',
    width: widthInput.value, widthHint: $('width-hint').innerHTML, guessed: !$('width-guess').hidden, typed: { ...typed },
  });
  const current = (): Plot | undefined => {
    const ring = plotRing();
    return ring ? { ring, ...road() } : undefined;
  };
  // The road side and width are not undo steps (D33): a change to them updates the plot as it stands.
  const keep = () => stable && Object.assign(stable, road());
  function commit() {
    const now = current();
    if (stable && JSON.stringify(now) !== JSON.stringify(stable)) history.push(stable);
    stable = now;
    sync();
  }
  function restore(p: Plot) {
    // The road side first: adding the plot fires a change, which would otherwise guess a side.
    [roadEdge, autoRoad, corners, mids, typed] = [p.roadEdge, false, p.ring.length, [], { ...p.typed }];
    $('road-hint').textContent = p.roadHint;
    [widthInput.value, $('width-hint').innerHTML, $('width-guess').hidden] = [p.width, p.widthHint, !p.guessed];
    const geometry = { type: 'Polygon' as const, coordinates: [[...p.ring, p.ring[0]]] };
    if (plotId === undefined) {
      plotId = draw.getFeatureId();
      draw.addFeatures([{ id: plotId, type: 'Feature', geometry, properties: { mode: 'polygon' } }]);
    } else draw.updateFeatureGeometry(plotId, geometry);
    update();
    hideBuildingsOn(map, plotRing());
  }
  function undo() {
    // The last corner placed. Count it now: an animation frame can wait (a background window),
    // and the count then lags the map by one press.
    if (mode === 'draw') return void (polygon.undoSize() && polygon.undo(), sync());
    if (mode !== 'idle' && mode !== 'edit') return;
    const p = history.pop();
    if (!p) return;
    restore(p);
    stable = p;
    fresh = false; // "Plot closed." no longer describes the plot
    sync();
  }

  function setMode(next: Mode) {
    closeGuide(); // the banner takes over from the guide
    const resume = (mode === 'remove' || mode === 'road') && back === 'edit';
    if (next === 'draw' || (next === 'edit' && !resume)) [before, historyAt] = [current(), history.length];
    if (next === 'remove' || next === 'road') back = mode === 'edit' ? 'edit' : 'idle';
    fresh = next === 'edit' && mode === 'draw';
    mode = next;
    note = '';
    polygon.updateOptions({ showCoordinatePoints: next === 'draw' }); // a dot on each placed corner, while drawing
    if (next === 'draw') {
      draw.clear();
      plotId = undefined;
      [autoRoad, mids, corners, typed] = [true, [], 0, {}];
      $('road-hint').textContent = 'Close the plot first, then pick the side that faces the road.';
      update();
      hideBuildingsOn(map, null);
      draw.setMode('polygon');
    } else if (next === 'idle' || plotId === undefined) draw.setMode('static');
    else {
      if (draw.getMode() !== 'select') draw.setMode('select');
      else if (draw.getSnapshotFeature(plotId)?.properties.selected) draw.deselectFeature(plotId);
      draw.updateModeOptions<typeof TerraDrawSelectMode>('select', { flags: flags(next === 'edit') });
      draw.selectFeature(plotId);
    }
    sync();
  }

  function cancel() {
    if (mode === 'draw' || mode === 'edit') {
      if (mode === 'draw') draw.setMode('static'), polygon.updateOptions({ showCoordinatePoints: false }); // drops the unfinished outline
      history.length = Math.min(history.length, historyAt);
      if (before) restore(before);
      stable = current();
      setMode('idle');
    } else setMode(back);
  }

  /** The banner and the buttons, for the current mode. */
  function sync() {
    const n = mode === 'draw' ? polygon.undoSize() : 0; // corners placed so far
    const text = {
      idle: '',
      draw: n === 0 ? `${press} on the map to place the first corner.`
        : n < 3 ? `Corner ${n} placed. ${press} to place the next.`
        : `Corner ${n} placed. ${press} the first corner or press Finish to close.${touch ? '' : ' Esc to cancel.'}`,
      edit: `${fresh ? 'Plot closed. ' : ''}Drag a corner to move it, or a dot between corners to add one. Drag inside the plot to move all of it.`,
      remove: `${press} the corner to remove.`,
      road: `${press} the side of the plot that faces the road.`,
    }[mode];
    $('banner').hidden = mode === 'idle';
    $('banner-text').textContent = note || text;
    $('finish-plot').hidden = !(mode === 'draw' && n >= 3);
    $('banner-remove').hidden = $('banner-done').hidden = mode !== 'edit';
    $('edit-plot').setAttribute('aria-pressed', String(mode === 'edit' || mode === 'remove'));
    $('draw-new').setAttribute('aria-pressed', String(mode === 'draw'));
    $('pick-road').setAttribute('aria-pressed', String(mode === 'road'));
    // While drawing there is no closed plot: count the corners, and keep the plot's other controls until it closes.
    const drafting = mode === 'draw';
    if (drafting) $('plot-corners').textContent = String(n);
    for (const id of ['edit-plot', 'pick-road', 'road-edge']) ($(id) as HTMLButtonElement).disabled = drafting;
    ($('undo') as HTMLButtonElement).disabled = drafting ? !n : !history.length || mode !== 'idle' && mode !== 'edit';
    $('undo').textContent = drafting ? 'Undo last corner' : 'Undo last change';
  }

  $('edit-plot').addEventListener('click', () => {
    setMode(mode === 'edit' || mode === 'remove' ? 'idle' : 'edit');
  });
  $('draw-new').addEventListener('click', () => mode !== 'draw' && setMode('draw'));
  $('pick-road').addEventListener('click', () => {
    setMode(mode === 'road' ? back : 'road');
  });
  $('undo').addEventListener('click', undo);
  $('banner-remove').addEventListener('click', () => setMode('remove'));
  $('banner-done').addEventListener('click', () => setMode('idle'));
  $('banner-cancel').addEventListener('click', cancel);
  // Finish closes the plot the way the Enter key does in terra-draw, so a tap on a phone need not hit the first corner.
  $('finish-plot').addEventListener('click', () => map.getCanvas().dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter' })));
  document.addEventListener('keydown', (e) => {
    const target = e.target as Element;
    if (e.key === 'Escape') step >= 0 ? closeGuide() : mode !== 'idle' && cancel();
    else if (e.key === 'Enter' && mode === 'draw' && !target.closest?.('button, input, select')) $('finish-plot').click();
    // Ctrl/Cmd+Z undoes, and Backspace too while drawing, wherever the focus is, except in a field
    // where the keys edit text.
    else if (((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'z' || e.key === 'Backspace' && mode === 'draw') &&
      !target.matches?.('textarea, input:not([type=checkbox]):not([type=radio])')) {
      e.preventDefault();
      undo();
    }
  });

  // Removing a corner and picking the road side: press the button, then tap the map. Both work the same
  // with a mouse or a finger. (Right-click on a corner also removes it while editing.)
  const TAP = 30; // px: how close a tap must land to a side or a corner
  map.on('click', ({ point }) => {
    const ring = plotRing();
    if ((mode !== 'road' && mode !== 'remove') || !ring) return;
    const say = (text: string) => ((note = text), sync());
    const missed = `That ${press.toLowerCase()} missed`;
    const px = ring.map((p) => map.project(p));
    if (mode === 'road') {
      const dist = px.map((a, i) => {
        const b = px[(i + 1) % px.length];
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy);
      });
      const i = dist.indexOf(Math.min(...dist));
      if (dist[i] > TAP) return say(`${missed} the plot. ${press} one of its sides.`);
      setMode(back);
      pickRoad(i);
    } else {
      const dist = px.map((p) => Math.hypot(p.x - point.x, p.y - point.y));
      const i = dist.indexOf(Math.min(...dist));
      if (dist[i] > TAP) return say(`${missed} the corners. ${press} one of the white dots.`);
      if (ring.length <= 3) return say('A plot needs at least three corners. Press Cancel to keep this one.');
      const rest = ring.filter((_, k) => k !== i);
      const geometry = { type: 'Polygon' as const, coordinates: [[...rest, rest[0]]] };
      if (!ValidateNotSelfIntersecting({ type: 'Feature', geometry, properties: {} }).valid)
        return say(`Removing that corner would make the sides cross. ${press} another corner.`);
      draw.updateFeatureGeometry(plotId!, geometry);
      update();
      hideBuildingsOn(map, plotRing());
      commit();
      setMode(back);
    }
  });

  draw.on('change', (ids) => {
    if (plotId !== undefined && ids.includes(plotId)) update();
    if (mode === 'draw') queueMicrotask(sync); // terra-draw counts the new corner just after the change
  });
  draw.on('finish', (id, { mode: from }) => {
    if (from === 'polygon') {
      plotId = id;
      $('road-hint').textContent = '';
      guessWidth(undefined); // until a mapped road is found beside a side
      update();
      hideBuildingsOn(map, plotRing());
      history.length = Math.min(history.length, historyAt);
      if (before) history.push(before);
      stable = current();
      setMode('edit');
    } else {
      hideBuildingsOn(map, plotRing());
      if (!pressed) commit(); // a tap on a dot adds a corner after the pointer lifts
      if (fresh) (fresh = false), sync(); // "Plot closed." is old news after an edit
    }
  });
  // One undo step per gesture: dragging a dot finishes twice in terra-draw (add the corner, then move it),
  // so a change made while the pointer is down is committed when it lifts.
  let pressed = false;
  map.getCanvas().addEventListener('pointerdown', () => (pressed = true), true);
  addEventListener('pointerup', () => pressed && ((pressed = false), commit()));
  // New tiles bring new buildings to check against the plot, and roads for the first guess at its road side.
  map.on('idle', () => {
    hideBuildingsOn(map, plotRing());
    if (autoRoad && plotRing()) update();
  });

  // First-visit guide: the form's three numbered steps, then the results, each beside the part it explains.
  const GUIDE = [
    {
      at: 'step-plot', title: 'Draw your plot',
      text: `The outline on the map is a demo plot. Press Draw a new plot, then ${press.toLowerCase()} each corner of yours. Edit corners adjusts the plot you have.`,
    },
    {
      at: 'step-road', title: 'Pick the road',
      text: `The orange side faces the road. It sets the setbacks and the height limit. If it is wrong, press Pick on map and ${press.toLowerCase()} the right side. The road width is a guess until you enter it.`,
    },
    {
      at: 'step-type', title: 'Choose the building type',
      text: 'Condominium or office. Each has its own parking rate and size rules, so the results change with it.',
    },
    {
      at: 'results', near: 'views', title: 'Read the results',
      text: `The results show the most floor area the zone allows. The dashed shape on the map is the space a building may fill: a limit, not a design. ${touch ? 'Tap' : 'Point at'} a rule to see what it takes away, or show one of two designs.`,
    },
  ];
  let step = -1;
  /** Phones: centre the map in the space above `el`, the sheet or the guide card over it. */
  const clearOf = (el: HTMLElement) =>
    map.easeTo({ padding: { ...map.getPadding(), bottom: innerHeight - el.getBoundingClientRect().top }, duration: 300 });
  function guide(i: number) {
    document.querySelector('.guide-on')?.classList.remove('guide-on');
    step = i;
    const card = $('guide');
    card.hidden = i < 0;
    if (i < 0) {
      try { localStorage.setItem('gm-guide', 'seen'); } catch { /* private browsing: the guide shows again next time */ }
      if (innerWidth <= 640) clearOf($('panels'));
      return;
    }
    const { at, near, title, text } = GUIDE[i] as (typeof GUIDE)[number] & { near?: string };
    const el = $(at);
    tab(el.closest('.panel')!.id as Tab);
    el.classList.add('guide-on');
    $(near ?? at).scrollIntoView({ block: 'nearest' }); // on a phone, the control the step names
    $('guide-count').textContent = `Step ${i + 1} of ${GUIDE.length}`;
    $('guide-title').textContent = title;
    $('guide-text').textContent = text;
    $('guide-back').hidden = i === 0;
    $('guide-next').textContent = i === GUIDE.length - 1 ? 'Done' : 'Next';
    // Beside the card that holds the step; on a phone, CSS puts it at the foot of the map.
    const panel = el.closest('.panel')!.getBoundingClientRect();
    const r = $(near ?? at).getBoundingClientRect(); // level with this, clear of the plot in the middle
    const wide = innerWidth > 640;
    card.style.left = wide ? `${panel.left < innerWidth / 2 ? panel.right + 16 : panel.left - 16 - card.offsetWidth}px` : '';
    card.style.top = wide ? `${Math.max(16, Math.min(r.top, innerHeight - card.offsetHeight - 16))}px` : '';
    if (!wide) clearOf(card); // a phone: lift the plot above the card, so the side and number it names show
    ($('guide-next') as HTMLButtonElement).focus();
  }
  const closeGuide = () => step >= 0 && guide(-1);
  $('guide-open').addEventListener('click', () => guide(0));
  // Back to step 1 at the end: on a phone, step 3 leaves the panel scrolled down to the results.
  const endGuide = () => (guide(-1), tab('inputs'), $('step-plot').scrollIntoView({ block: 'nearest' }));
  $('guide-skip').addEventListener('click', endGuide);
  $('guide-back').addEventListener('click', () => guide(step - 1));
  $('guide-next').addEventListener('click', () => (step + 1 < GUIDE.length ? guide(step + 1) : endGuide()));
  addEventListener('resize', () => step >= 0 && guide(step));

  // The demo plot's road side was checked on the map (D17): side 1 faces the soi. Tiles and the offline copy
  // disagree on the nearest mapped road here, so it is set, not guessed. A new drawing guesses again.
  restore({ ...road(), ring: DEMO_PLOT, roadEdge: 0, roadHint: 'Side 1 faces the soi. Change it if the plot faces another road.' });
  stable = current();
  setMode('idle');
  let seen = false;
  try { seen = !!localStorage.getItem('gm-guide'); } catch { /* no storage: show it */ }
  if (!seen) guide(0);
});
