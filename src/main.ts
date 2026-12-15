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
import { plotArea, localFrame, zoneShare, type LngLat, type XY } from './geo';
import { createScene, dispose } from './scene';
import { addBuildings, BASEMAP, hideBuildingsOn, plainStyle, sideNearestRoad, useSnapshot } from './site';
import { buildMassing } from './envelope';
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
/** The quiet label at the top of the map while something is loading or working; null hides it. */
const status = (text: string | null) => {
  $('status').hidden = text === null;
  if (text) $('status-text').textContent = text;
};

// MapLibre finds its worker next to its own module, which bundling moves. Point it at the real file.
setWorkerUrl(workerUrl);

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
  const sheet = r.width > innerWidth / 2; // phones: a sheet across the top; otherwise a column on the left
  map.setPadding({ top: sheet ? r.bottom : 0, left: sheet ? 0 : r.right, bottom: 0, right: 0 });
};
pad();
addEventListener('resize', pad);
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
const styleFailed = () => {
  if (basemap !== 'loading') return;
  basemap = 'failed';
  offline('The map server did not answer.');
  map.setStyle(plainStyle);
};
map.on('style.load', () => basemap === 'loading' && (basemap = 'ready'));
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
setTimeout(styleFailed, 10_000);

map.on('load', () => {
  status('Checking the plot against the rules');
  if (basemap === 'failed') useSnapshot(map);
  else if (!map.getSource('snapshot')) addBuildings(map, 'openmaptiles');
  const three = createScene(map);
  map.addLayer(three.layer);

  // Reject self-intersecting plots. While drawing, only check committed corners.
  const noSelfCrossing = (f: GeoJSONStoreFeatures, { updateType }: { updateType: string }) =>
    updateType === 'provisional' ? { valid: true } : ValidateNotSelfIntersecting(f);
  // A tap near a midpoint dot adds a corner, so picking the road side turns the dots off for one tap.
  const editFlags = (midpoints: boolean) => ({
    polygon: {
      feature: {
        draggable: true,
        validation: ValidateNotSelfIntersecting,
        coordinates: { draggable: true, midpoints, deletable: true },
      },
    },
  });
  const draw = new TerraDraw({
    adapter: new TerraDrawMapLibreGLAdapter({ map }),
    modes: [
      new TerraDrawPolygonMode({
        validation: noSelfCrossing,
        // A click this close (px) to the first or the last corner closes the plot. The default, 40,
        // closed plots whose corners were merely near each other.
        pointerDistance: 10,
        styles: {
          fillColor: '#0b7285', fillOpacity: 0.15, outlineColor: '#0b7285', outlineWidth: 2,
          closingPointWidth: 7, closingPointColor: '#ffffff', closingPointOutlineColor: '#0b7285', closingPointOutlineWidth: 2,
        },
      }),
      new TerraDrawSelectMode({
        allowManualDeselection: false,
        keyEvents: null,
        flags: editFlags(true),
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
  // The warning beside the limits and the verdict on a design both use this.
  const shareOf = (ring: LngLat[]) => zoneRings && zoneShare(ring, zoneRings);
  map.addSource('zone', { type: 'geojson', data: ZONE_URL });
  map.addLayer({
    id: 'zone', type: 'line', source: 'zone',
    paint: { 'line-color': '#8c5a2b', 'line-width': 2, 'line-opacity': 0.5, 'line-dasharray': [3, 2] },
  });
  fetch(ZONE_URL).then((r) => r.json()).then((f) => { zoneRings = f.geometry.coordinates; update(); }).catch(() => {});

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
  const worker = new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' });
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
  };

  // The road side is an index into the corners. Adding or removing a corner renumbers the sides,
  // so then the side whose midpoint is nearest the old road side's midpoint takes over.
  let roadEdge = 0;
  let roadMid: LngLat | undefined;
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
      const side = sideNearestRoad(map, ring);
      if (side >= 0) {
        roadEdge = side;
        autoRoad = false;
        $('road-hint').textContent = 'Set to the side nearest a mapped road. Change it if the plot faces another road.';
      }
    } else if (ring.length !== corners && roadMid) {
      const [x, y] = toLocal(roadMid);
      const d = (i: number) => Math.hypot(mid(i)[0] - x, mid(i)[1] - y);
      roadEdge = local.reduce((best, _, i) => (d(i) < d(best) ? i : best), 0);
    }
    corners = ring.length;
    roadEdge = Math.min(roadEdge, ring.length - 1);
    const next = (roadEdge + 1) % ring.length;
    roadMid = [(ring[roadEdge][0] + ring[next][0]) / 2, (ring[roadEdge][1] + ring[next][1]) / 2];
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
  }

  // Runs on every edit, including each frame of a drag, so it only measures and asks the worker.
  function update() {
    const ring = plotRing();
    if (ring) {
      const local = ring.map(localFrame(ring[0]).toLocal);
      $('plot-area').textContent = m2(plotArea(local));
      $('plot-corners').textContent = String(ring.length);
      $('demo-note').hidden = !(ring.length === DEMO_PLOT.length && ring.every(([x, y], i) => Math.hypot(x - DEMO_PLOT[i][0], y - DEMO_PLOT[i][1]) < 1e-7));
      const share = shareOf(ring);
      const warn = $('zone-warn');
      warn.hidden = !share || share === 'inside';
      warn.textContent = share === 'partly'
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
      $('zone-warn').hidden = true;
      edgeSelect.innerHTML = '';
      (map.getSource('road-edge') as import('maplibre-gl').GeoJSONSource).setData({ type: 'FeatureCollection', features: [] });
      render();
    }
  }

  function render() {
    if (mass) three.scene.remove(mass.group), dispose(mass.group), (mass = undefined);
    const errors = $('errors');
    const out = (id: string, text: string) => ($(id).textContent = text);
    legend();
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
      three.repaint();
      return;
    }
    const a = last.result;
    errors.hidden = true;
    out('max-gfa', m2(a.limits.maxFloorArea));
    out('env-height', h(a.envelope.height));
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

    three.setOrigin(last.ring[0]);
    mass = buildMassing(a, view(), localFrame(last.ring[0]).toLocal);
    three.scene.add(mass.group);
    $('cuts').innerHTML = cutsHtml(a);
    $('rules-section').hidden = view() !== 'envelope'; // a design shows its own checklist, whose rule rows light the same parts
    $('legend-class-cap').hidden = !a.envelope.cuts.some((c) => c.kind === 'class-cap');
    if (picked && !a.envelope.cuts.some((c) => c.kind === picked)) picked = null; // the road no longer refuses a high-rise
    $('design').innerHTML = view() === 'envelope' ? '' : designHtml(a.designs[view() as Kind], a, last.ring);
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
    three.repaint();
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
    return `
      <p class="verdict ${tone}">${text}</p>
      <dl class="summary">
        <dt>Height</dt><dd>${h(d.height)}</dd>
        <dt>Floor area</dt><dd>${m2(d.gfa)}</dd>
        <dt>Floor area ratio</dt><dd>${(d.gfa / a.plotArea).toFixed(2)} of ${zone.far.max}</dd>
        <dt>Footprint</dt><dd>${m2(d.footprint)}</dd>
        <dt>Open space</dt><dd>${m2(a.plotArea - d.footprint)}</dd>
        <dt>Parking</dt><dd>${d.parking.spaces} spaces, ${m2(d.parking.area)}</dd>
      </dl>
      ${limitHtml(d.limitedBy, d.gfa / a.plotArea)}
      ${floorTable(d, a.plotArea, a.envelope.assumes.type)}
      <ul class="checks">${rows}${open}</ul>${notices}`;
  }

  const pickRoad = (i: number) => {
    roadEdge = i;
    autoRoad = false;
    $('road-hint').textContent = '';
    update();
  };
  edgeSelect.addEventListener('change', () => pickRoad(Number(edgeSelect.value)));
  widthInput.addEventListener('input', update);
  typeSelect.addEventListener('change', update);
  stationBox.addEventListener('change', update);
  $('views').addEventListener('change', render);

  const EDIT_HINT = 'Drag a corner, or the inside to move the plot. Tap a dot between corners to add one.';
  const hint = (text: string) => ($('hint').textContent = text);

  // Picking the road side and removing a corner both work the same way with a mouse or a finger:
  // press the button, then tap the map. (Right-click on a corner also removes it.)
  let tapMode: 'road' | 'remove' | null = null;
  const buttons = { road: $('pick-road'), remove: $('remove-corner') };
  function arm(mode: typeof tapMode) {
    if (tapMode === 'road' && plotId !== undefined) {
      draw.updateModeOptions<typeof TerraDrawSelectMode>('select', { flags: editFlags(true) });
      draw.deselectFeature(plotId);
      draw.selectFeature(plotId);
    }
    tapMode = plotId === undefined ? null : mode;
    buttons.road.setAttribute('aria-pressed', String(tapMode === 'road'));
    buttons.remove.setAttribute('aria-pressed', String(tapMode === 'remove'));
    if (tapMode === 'road') {
      draw.updateModeOptions<typeof TerraDrawSelectMode>('select', { flags: editFlags(false) });
      draw.deselectFeature(plotId!);
      draw.selectFeature(plotId!);
    }
    hint(tapMode === 'road' ? 'Tap the side that faces the road.' : tapMode === 'remove' ? 'Tap the corner to remove.' : EDIT_HINT);
  }
  buttons.road.addEventListener('click', () => arm(tapMode === 'road' ? null : 'road'));
  buttons.remove.addEventListener('click', () => arm(tapMode === 'remove' ? null : 'remove'));

  const TAP = 30; // px: how close a tap must land to a side or a corner
  map.on('click', ({ point }) => {
    const ring = plotRing();
    if (!tapMode || !ring) return;
    const px = ring.map((p) => map.project(p));
    if (tapMode === 'road') {
      const dist = px.map((a, i) => {
        const b = px[(i + 1) % px.length];
        const [dx, dy] = [b.x - a.x, b.y - a.y];
        const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
        return Math.hypot(point.x - a.x - t * dx, point.y - a.y - t * dy);
      });
      const i = dist.indexOf(Math.min(...dist));
      if (dist[i] > TAP) return hint('That tap missed the plot. Tap one of its sides.');
      arm(null);
      pickRoad(i);
    } else {
      const dist = px.map((p) => Math.hypot(p.x - point.x, p.y - point.y));
      const i = dist.indexOf(Math.min(...dist));
      if (dist[i] > TAP) return hint('That tap missed the corners. Tap one of the white dots.');
      if (ring.length <= 3) return hint('A plot needs at least three corners.');
      const rest = ring.filter((_, k) => k !== i);
      const geometry = { type: 'Polygon' as const, coordinates: [[...rest, rest[0]]] };
      if (!ValidateNotSelfIntersecting({ type: 'Feature', geometry, properties: {} }).valid)
        return hint('Removing that corner would make the sides cross.');
      arm(null);
      draw.updateFeatureGeometry(plotId!, geometry);
      update();
      hideBuildingsOn(map, plotRing());
    }
  });

  const drawing = (on: boolean) => {
    $('finish-plot').hidden = !on;
    buttons.remove.hidden = on;
  };
  // Finish closes the plot the way the Enter key does in terra-draw, so a tap on a phone need not hit the first corner.
  $('finish-plot').addEventListener('click', () => {
    map.getCanvas().dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter' }));
    if (plotId === undefined) hint('Place at least three corners, then press Finish plot.');
  });

  function selectPlot(id: string | number) {
    drawing(false);
    plotId = id;
    draw.setMode('select');
    draw.selectFeature(id);
    hint(EDIT_HINT);
    update();
    hideBuildingsOn(map, plotRing());
  }

  draw.on('change', (ids) => {
    if (plotId !== undefined && ids.includes(plotId)) update();
  });
  draw.on('finish', (id, { mode }) => {
    if (mode === 'polygon') selectPlot(id);
    else hideBuildingsOn(map, plotRing());
  });
  // New tiles bring new buildings to check against the plot, and roads for the first guess at its road side.
  map.on('idle', () => {
    hideBuildingsOn(map, plotRing());
    if (autoRoad && plotRing()) update();
  });

  $('draw-new').addEventListener('click', () => {
    arm(null);
    draw.clear();
    plotId = undefined;
    [autoRoad, roadMid, corners] = [true, undefined, 0];
    $('road-hint').textContent = '';
    update();
    hideBuildingsOn(map, null);
    draw.setMode('polygon');
    drawing(true);
    hint('Click or tap each corner in turn. To close the plot, click the first corner again or press Finish plot.');
  });

  // The demo plot's road side was checked on the map (D17): side 1 faces the soi. Tiles and the offline copy
  // disagree on the nearest mapped road here, so it is set, not guessed. A new drawing guesses again.
  [autoRoad, roadEdge] = [false, 0];
  $('road-hint').textContent = 'Side 1 faces the soi. Change it if the plot faces another road.';
  const id = draw.getFeatureId();
  draw.addFeatures([
    {
      id,
      type: 'Feature',
      geometry: { type: 'Polygon', coordinates: [[...DEMO_PLOT, DEMO_PLOT[0]]] },
      properties: { mode: 'polygon' },
    },
  ]);
  selectPlot(id);
});
