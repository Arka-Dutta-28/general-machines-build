import * as THREE from 'three';
import type { Position } from 'geojson';
import type { Analysis, Kind } from './engine/index.ts';
import type { LngLat, XY } from './geo';

export const ACCENT = 0x0b7285;
const MASS = 0xe8e2d6;
const MASS_EDGE = 0x5f6b73;

/** A prism from `base` to `top` metres over one polygon (outer ring first, then holes). */
function prism(polygon: Position[][], toLocal: (p: LngLat) => XY, base: number, top: number,
  fill: THREE.Material, edge: THREE.Material): THREE.Object3D[] {
  const ring = (r: Position[]) => r.slice(0, -1).map((p) => new THREE.Vector2(...toLocal(p as LngLat)));
  const [outer, ...holes] = polygon;
  const shape = new THREE.Shape(ring(outer));
  shape.holes = holes.map((h) => new THREE.Path(ring(h)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: top - base, bevelEnabled: false });
  geometry.translate(0, 0, base);
  return [new THREE.Mesh(geometry, fill), new THREE.LineSegments(new THREE.EdgesGeometry(geometry), edge)];
}

/** The allowed space, and the chosen design inside it. `view` 'envelope' shows the space alone. */
export function buildMassing(a: Analysis, view: 'envelope' | Kind, toLocal: (p: LngLat) => XY): THREE.Group {
  const group = new THREE.Group();
  const design = view === 'envelope' ? null : a.designs[view];
  const envFill = new THREE.MeshLambertMaterial({
    color: ACCENT, transparent: true, opacity: design ? 0.08 : 0.25, depthWrite: false,
  });
  const envEdge = new THREE.LineBasicMaterial({ color: ACCENT, transparent: true, opacity: design ? 0.35 : 1 });
  for (const s of a.envelope.slices)
    for (const polygon of s.geometry.coordinates)
      group.add(...prism(polygon, toLocal, s.properties.base, s.properties.top, envFill, envEdge));

  if (design) {
    const fill = new THREE.MeshLambertMaterial({ color: MASS });
    const edge = new THREE.LineBasicMaterial({ color: MASS_EDGE });
    for (const b of design.blocks)
      group.add(...prism(b.geometry.coordinates, toLocal, b.properties.base, b.properties.top, fill, edge));
  }
  return group;
}
