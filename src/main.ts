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
import { buildEnvelope } from './envelope';
import { zone } from './rules/zone';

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

  const plotRing = (): LngLat[] | null => {
    const f = plotId === undefined ? undefined : draw.getSnapshotFeature(plotId);
    return f?.geometry.type === 'Polygon' ? (f.geometry.coordinates[0].slice(0, -1) as LngLat[]) : null;
  };

  // Runs on every edit, including each frame of a drag, so keep it cheap.
  function update() {
    const ring = plotRing();
    if (mass) three.scene.remove(mass), dispose(mass), (mass = undefined);
    if (ring) {
      const { toLocal } = localFrame(ring[0]);
      const local = ring.map(toLocal);
      three.setOrigin(ring[0]);
      mass = buildEnvelope(local);
      three.scene.add(mass);
      $('plot-area').textContent = `${Math.round(area(local)).toLocaleString('en-US')} m²`;
      $('plot-corners').textContent = String(ring.length);
    } else {
      $('plot-area').textContent = '–';
      $('plot-corners').textContent = '–';
    }
    three.repaint();
  }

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
  $('zone-height').textContent = `${zone.maxHeightM} m`;
});
