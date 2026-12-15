import * as THREE from 'three';
import type { XY } from './geo';
import { zone } from './rules/zone';

export const ACCENT = 0x0b7285;

// shortcut: extrudes the plot outline straight up to the height limit; no setbacks, FAR or open space yet.
// Replace with the real allowed-space calculation.
export function buildEnvelope(ring: XY[]): THREE.Group {
  const shape = new THREE.Shape(ring.map(([x, y]) => new THREE.Vector2(x, y)));
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: zone.maxHeightM, bevelEnabled: false });
  const group = new THREE.Group();
  group.add(
    new THREE.Mesh(
      geometry,
      new THREE.MeshLambertMaterial({ color: ACCENT, transparent: true, opacity: 0.28, depthWrite: false }),
    ),
    new THREE.LineSegments(new THREE.EdgesGeometry(geometry), new THREE.LineBasicMaterial({ color: ACCENT })),
  );
  return group;
}
