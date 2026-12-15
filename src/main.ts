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
import type { Object3D } from 'three';
import { area, localFrame, type LngLat } from './geo';
import { createScene, dispose } from './scene';
import { addBuildings, hideBuildingsOn } from './site';
import { buildMassing } from './envelope';
import { zone } from './rules/zone';
import type { Analysis, Binding, Check, Design, Kind } from './engine/index.ts';
import type { BuildingType } from './rules/types.ts';
import type { Request } from './engine.worker.ts';

type Result = Analysis | { errors: string[] };
type View = 'envelope' | Kind;

const m = (n: number) => `${(Math.round(n * 10) / 10).toLocaleString('en-US')} m`;
const m2 = (n: number) => `${Math.round(n).toLocaleString('en-US')} m²`;
const unit = (n: number, u: Check['unit']) =>
  u === 'm²' ? m2(n) : u === 'm' ? m(n) : u === 'x' ? `${n.toFixed(2)}` : `${n.toFixed(1)} %`;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);

// shortcut: demo plot off Sukhumvit Soi 12, not yet checked against the zone map; move it once the zone is picked.
const DEMO_PLOT: LngLat[] = [
  [100.5588, 13.73625],
  [100.559188, 13.736214],
  [100.559244, 13.736521],
  [100.558966, 13.736648],
  [100.558763, 13.736503],
];

const $ = (id: string) => document.getElementById(id)!;

// MapLibre finds its worker next to its own module, which bundling moves. Point it at the real file.
setWorkerUrl(workerUrl);

const map = new Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/positron',
  center: [100.559, 13.7364],
  zoom: 17.3,
  pitch: 55,
  bearing: -25,
  maxPitch: 75,
});
map.addControl(new NavigationControl({ visualizePitch: true }), 'bottom-right');
if (import.meta.env.DEV) Object.assign(window, { map }); // for poking at it from the console

map.on('load', () => {
  addBuildings(map);
  const three = createScene(map);
  map.addLayer(three.layer);

  // Reject self-intersecting plots. While drawing, only check committed corners.
  const noSelfCrossing = (f: GeoJSONStoreFeatures, { updateType }: { updateType: string }) =>
    updateType === 'provisional' ? { valid: true } : ValidateNotSelfIntersecting(f);
  const draw = new TerraDraw({
    adapter: new TerraDrawMapLibreGLAdapter({ map }),
    modes: [
      new TerraDrawPolygonMode({
        validation: noSelfCrossing,
        styles: { fillColor: '#0b7285', fillOpacity: 0.15, outlineColor: '#0b7285', outlineWidth: 2 },
      }),
      new TerraDrawSelectMode({
        allowManualDeselection: false,
        keyEvents: null,
        flags: {
          polygon: {
            feature: {
              draggable: true,
              validation: ValidateNotSelfIntersecting,
              coordinates: { draggable: true, midpoints: true, deletable: true },
            },
          },
        },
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
  let mass: Object3D | undefined;
  let last: { ring: LngLat[]; result: Result } | undefined;

  const plotRing = (): LngLat[] | null => {
    const f = plotId === undefined ? undefined : draw.getSnapshotFeature(plotId);
    return f?.geometry.type === 'Polygon' ? (f.geometry.coordinates[0].slice(0, -1) as LngLat[]) : null;
  };

  // The side marked as facing the road, drawn on the map.
  map.addSource('road-edge', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({
    id: 'road-edge', type: 'line', source: 'road-edge',
    paint: { 'line-color': '#e8590c', 'line-width': 6, 'line-opacity': 0.9 },
  });

  const edgeSelect = $('road-edge') as HTMLSelectElement;
  const widthInput = $('road-width') as HTMLInputElement;
  const typeSelect = $('building-type') as HTMLSelectElement;
  const view = (): View => (document.querySelector('input[name=view]:checked') as HTMLInputElement).value as View;

  // One request at a time. A drag makes about 60 a second and the engine answers about 15, so
  // only the newest waits its turn. Every answer is drawn, so the 3D follows the pointer.
  const worker = new Worker(new URL('./engine.worker.ts', import.meta.url), { type: 'module' });
  type Job = { request: Request; ring: LngLat[] };
  let running: Job | undefined;
  let next: Job | undefined;
  let seq = 0;
  let clearedAt = 0;
  function ask(job: Job) {
    if (running) return void (next = job);
    running = job;
    worker.postMessage(job.request);
  }
  worker.onmessage = ({ data }: MessageEvent<{ id: number; result: Result }>) => {
    const { ring } = running!;
    running = undefined;
    if (next) {
      const job = next;
      next = undefined;
      ask(job);
    }
    if (data.id <= clearedAt) return; // The plot it describes has been removed.
    last = { ring, result: data.result };
    render();
  };

  function syncEdges(ring: LngLat[]) {
    const { toLocal } = localFrame(ring[0]);
    const local = ring.map(toLocal);
    const keep = Math.min(Number(edgeSelect.value) || 0, ring.length - 1);
    edgeSelect.innerHTML = local
      .map((a, i) => {
        const b = local[(i + 1) % local.length];
        return `<option value="${i}">Side ${i + 1}, ${m(Math.hypot(b[0] - a[0], b[1] - a[1]))}</option>`;
      })
      .join('');
    edgeSelect.value = String(keep);
    (map.getSource('road-edge') as import('maplibre-gl').GeoJSONSource).setData({
      type: 'Feature', properties: {},
      geometry: { type: 'LineString', coordinates: [ring[keep], ring[(keep + 1) % ring.length]] },
    });
  }

  // Runs on every edit, including each frame of a drag, so it only measures and asks the worker.
  function update() {
    const ring = plotRing();
    if (ring) {
      const local = ring.map(localFrame(ring[0]).toLocal);
      $('plot-area').textContent = m2(area(local));
      $('plot-corners').textContent = String(ring.length);
      syncEdges(ring);
      const request: Request = {
        id: ++seq,
        site: {
          plot: { type: 'Polygon', coordinates: [[...ring, ring[0]]] },
          roads: [{ edge: Number(edgeSelect.value), width: Number(widthInput.value) }],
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
      edgeSelect.innerHTML = '';
      (map.getSource('road-edge') as import('maplibre-gl').GeoJSONSource).setData({ type: 'FeatureCollection', features: [] });
      render();
    }
  }

  function render() {
    if (mass) three.scene.remove(mass), dispose(mass), (mass = undefined);
    const errors = $('errors');
    const out = (id: string, text: string) => ($(id).textContent = text);
    if (!last || 'errors' in last.result) {
      for (const id of ['max-gfa', 'env-height', 'max-footprint', 'min-open']) out(id, '–');
      out('env-class', '');
      errors.hidden = !last;
      errors.textContent = last && 'errors' in last.result ? last.result.errors.join(' ') : '';
      $('design').innerHTML = '';
      three.repaint();
      return;
    }
    const a = last.result;
    errors.hidden = true;
    out('max-gfa', m2(a.limits.maxFloorArea));
    out('env-height', m(a.envelope.height));
    out('max-footprint', m2(a.limits.maxFootprint));
    out('min-open', m2(a.limits.minOpenSpace));
    const f = a.envelope.assumes;
    out('env-class',
      `Setbacks assume a building ${Number.isFinite(f.height) ? `up to ${m(f.height)} tall` : 'of any height'} with up to ${m2(f.gfa)} of floor area. ` +
      'A taller or larger building falls into a stricter class (high-rise from 23 m, extra-large from 10,000 m²).');

    three.setOrigin(last.ring[0]);
    mass = buildMassing(a, view(), localFrame(last.ring[0]).toLocal);
    three.scene.add(mass);
    $('design').innerHTML = view() === 'envelope' ? '' : designHtml(a.designs[view() as Kind], a);
    three.repaint();
  }

  function bindingHtml(b: Binding | null, far: number): string {
    if (!b) return '';
    if (!b.floorsShort) return `<p class="hint">Uses all the floor area the zone allows, to the nearest whole floor.</p>`;
    const floors = (n: number) => `${n} more floor${n > 1 ? 's' : ''}`;
    const rule = b.rule && `<strong>${esc(b.rule.label)}</strong> (${esc(b.rule.source)})`;
    const why = !b.floorsFree ? `The rule that stops it: ${rule}.`
      : 'Our own limit on how slim a building may be stops it first.' +
        (rule ? ` After ${floors(b.floorsFree)}, a rule would: ${rule}.` : ' No rule does.');
    return `<p class="hint">Stops at FAR ${far.toFixed(2)}. FAR ${zone.far.max} would take ${floors(b.floorsShort)} at this shape. ${why}</p>`;
  }

  function designHtml(d: Design | null, a: Analysis): string {
    if (!d) return '<p class="verdict fail">No design of this kind fits this plot.</p>';
    const failed = d.checks.filter((c) => !c.pass).length;
    const rows = d.checks.map((c) => {
      const vs = c.actual === undefined ? '' :
        ` ${unit(c.actual, c.unit)} ${c.compare === '<=' ? '≤' : '≥'} ${unit(c.limit!, c.unit)}`;
      return `<li class="${c.pass ? 'pass' : 'fail'}"><span class="mark">${c.pass ? 'Pass' : 'Fail'}</span>` +
        `${esc(c.label)}${vs}<span class="src">${esc(c.source)}</span></li>`;
    }).join('');
    const notices = d.notices.map((n) => `<p class="hint">${esc(n.text)} <em>${esc(n.source)}</em></p>`).join('');
    return `
      <p class="verdict ${d.pass ? 'pass' : 'fail'}">${d.pass ? 'Passes every check' : `${failed} check${failed > 1 ? 's' : ''} failed`}</p>
      <dl class="summary">
        <dt>Height</dt><dd>${m(d.height)}</dd>
        <dt>Floor area</dt><dd>${m2(d.gfa)}</dd>
        <dt>Floor area ratio</dt><dd>${(d.gfa / a.plotArea).toFixed(2)} of ${zone.far.max}</dd>
        <dt>Footprint</dt><dd>${m2(d.footprint)}</dd>
        <dt>Open space</dt><dd>${m2(a.plotArea - d.footprint)}</dd>
        <dt>Parking</dt><dd>${d.parking.spaces} spaces, ${m2(d.parking.area)}</dd>
      </dl>
      ${bindingHtml(d.binding, d.gfa / a.plotArea)}
      <ul class="checks">${rows}</ul>${notices}`;
  }

  edgeSelect.addEventListener('change', update);
  widthInput.addEventListener('input', update);
  typeSelect.addEventListener('change', update);
  $('views').addEventListener('change', render);

  function selectPlot(id: string | number) {
    plotId = id;
    draw.setMode('select');
    draw.selectFeature(id);
    $('hint').textContent =
      'Drag a corner to move it, a midpoint to add a corner, or the inside to move the plot. Right-click a corner to remove it.';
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
  // New tiles bring new buildings to check against the plot.
  map.on('idle', () => hideBuildingsOn(map, plotRing()));

  $('draw-new').addEventListener('click', () => {
    draw.clear();
    plotId = undefined;
    update();
    hideBuildingsOn(map, null);
    draw.setMode('polygon');
    $('hint').textContent = 'Click to place each corner. Click the first corner again to close the plot.';
  });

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

  $('zone-name').textContent = zone.name;
});
