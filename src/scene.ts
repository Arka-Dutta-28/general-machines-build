import { MercatorCoordinate, type CustomLayerInterface, type Map } from 'maplibre-gl';
import * as THREE from 'three';
import { localFrame, type LngLat } from './geo';

/**
 * A three.js scene drawn inside MapLibre. It shares the map's depth buffer, so real buildings hide it.
 * Put geometry in local metres from `localFrame(origin)`: x east, y north, z up.
 */
export function createScene(map: Map) {
  const scene = new THREE.Scene();
  const camera = new THREE.Camera();
  const toMercator = new THREE.Matrix4();
  let renderer: THREE.WebGLRenderer;

  scene.add(new THREE.HemisphereLight(0xffffff, 0x9a948a, 2.2));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(-0.4, -0.7, 1); // from the south-west, high
  scene.add(sun);

  const layer: CustomLayerInterface = {
    id: 'three',
    type: 'custom',
    renderingMode: '3d',
    onAdd(_map, gl) {
      renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
      renderer.autoClear = false;
    },
    render(_gl, { defaultProjectionData }) {
      // Multiply in float64 here: in the shader, float32 mercator coordinates would jitter by metres.
      camera.projectionMatrix.fromArray(defaultProjectionData.mainMatrix).multiply(toMercator);
      renderer.resetState();
      renderer.render(scene, camera);
    },
  };

  /** Anchor local metres at `origin`. Call before adding geometry built in that frame. */
  function setOrigin(origin: LngLat) {
    const { toLngLat } = localFrame(origin);
    const o = MercatorCoordinate.fromLngLat(origin);
    const e = MercatorCoordinate.fromLngLat(toLngLat([100, 0]));
    const n = MercatorCoordinate.fromLngLat(toLngLat([0, 100]));
    const up = o.meterInMercatorCoordinateUnits();
    toMercator.set(
      (e.x - o.x) / 100, (n.x - o.x) / 100, 0, o.x,
      (e.y - o.y) / 100, (n.y - o.y) / 100, 0, o.y,
      0, 0, up, 0,
      0, 0, 0, 1,
    );
  }

  return { layer, scene, setOrigin, repaint: () => map.triggerRepaint() };
}

/** Free the GPU memory of everything under `obj`. */
export function dispose(obj: THREE.Object3D) {
  obj.traverse((o) => {
    if (o instanceof THREE.Mesh || o instanceof THREE.LineSegments) {
      o.geometry.dispose();
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose());
    }
  });
}
