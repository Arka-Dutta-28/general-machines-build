import * as THREE from 'three';
import type { MultiPolygon, Position } from 'geojson';
import type { Analysis, CutKind, Kind } from './engine/index.ts';
import type { LngLat, XY } from './geo';

// Keep in step with the map key colours in style.css.
export const ACCENT = 0x0b7285;
const MASS = 0xe8e2d6;
const MASS_EDGE = 0x5f6b73;
export const CUT_COLOURS: Record<CutKind, number> = {
  'road-setback': 0xf08c00,
  'side-setback': 0x7048e8,
  'road-height': 0xd6336c,
  'class-cap': 0x495057,
  'open-space': 0x2f9e44,
};

const see = (color: number, opacity: number, side: THREE.Side = THREE.FrontSide) =>
  new THREE.MeshLambertMaterial({ color, transparent: true, opacity, depthWrite: false, side });
const line = (color: number, opacity = 1) => new THREE.LineBasicMaterial({ color, transparent: opacity < 1, opacity });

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

/** A surface through points that carry their own height ([lng, lat, z]), such as the sloped height limit. */
function surface(shape: MultiPolygon, toLocal: (p: LngLat) => XY, fill: THREE.Material, edge: THREE.Material): THREE.Object3D[] {
  const position: number[] = [];
  const index: number[] = [];
  for (const polygon of shape.coordinates) {
    const rings = polygon.map((r) => r.slice(0, -1));
    const flat = rings.map((r) => r.map((p) => new THREE.Vector2(...toLocal(p as LngLat))));
    const offset = position.length / 3;
    rings.forEach((r, i) => r.forEach((p, k) => position.push(flat[i][k].x, flat[i][k].y, p[2])));
    // Indices run over the outer ring, then each hole, in the order the points were pushed.
    for (const t of THREE.ShapeUtils.triangulateShape(flat[0], flat.slice(1))) index.push(...t.map((n) => n + offset));
  }
  if (!index.length) return [];
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(position, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return [new THREE.Mesh(geometry, fill), new THREE.LineSegments(new THREE.EdgesGeometry(geometry), edge)];
}

/**
 * The allowed space, the chosen design inside it, and what each rule takes out of the space.
 * `view` 'envelope' shows the space alone. `highlight` shows one rule's part and fades the rest.
 */
export function buildMassing(a: Analysis, view: 'envelope' | Kind, toLocal: (p: LngLat) => XY) {
  const group = new THREE.Group();
  const design = view === 'envelope' ? null : a.designs[view];
  // Light, with dashed edges, so the space reads as a limit, not a building; fainter still behind a design.
  const shown = { fill: design ? 0.04 : 0.14, edge: design ? 0.3 : 0.9 };
  const envFill = see(ACCENT, shown.fill);
  const envEdge = new THREE.LineDashedMaterial({ color: ACCENT, dashSize: 1.2, gapSize: 0.9, transparent: true, opacity: shown.edge });
  for (const s of a.envelope.slices)
    for (const polygon of s.geometry.coordinates)
      group.add(...prism(polygon, toLocal, s.properties.base, s.properties.top, envFill, envEdge));
  // The height limit is a slope; the slices step under it.
  const slopeFill = see(ACCENT, shown.fill, THREE.DoubleSide);
  // No slope when the space stops below it; three.js logs an error for add() with nothing, so add one by one.
  for (const o of surface(a.envelope.slope, toLocal, slopeFill, envEdge)) group.add(o);
  group.traverse((o) => o instanceof THREE.LineSegments && o.computeLineDistances()); // the dashes need them

  const cuts = new Map<CutKind, THREE.Group>();
  for (const c of a.envelope.cuts) {
    const colour = CUT_COLOURS[c.kind];
    const part = new THREE.Group();
    part.visible = false;
    const fill = see(colour, 0.35);
    // The height limit's part is many thin steps: lighter edges keep the slope over them readable.
    const edge = line(colour, c.kind === 'road-height' ? 0.45 : 1);
    for (const p of c.pieces)
      for (const polygon of p.geometry.coordinates)
        part.add(...prism(polygon, toLocal, p.properties.base, p.properties.top, fill, edge));
    if (c.kind === 'road-height')
      for (const o of surface(a.envelope.slope, toLocal, see(colour, 0.5, THREE.DoubleSide), line(colour))) part.add(o);
    cuts.set(c.kind, part);
    group.add(part);
  }

  if (design) {
    const fill = new THREE.MeshLambertMaterial({ color: MASS });
    const edge = new THREE.LineBasicMaterial({ color: MASS_EDGE });
    for (const b of design.blocks)
      group.add(...prism(b.geometry.coordinates, toLocal, b.properties.base, b.properties.top, fill, edge));
  }

  const highlight = (kind: CutKind | null) => {
    for (const [k, part] of cuts) part.visible = k === kind;
    // A rule that takes nothing here leaves the space as it is.
    const fade = !!kind && !!cuts.get(kind)?.children.length;
    envFill.opacity = slopeFill.opacity = fade ? 0.05 : shown.fill;
    envEdge.opacity = fade ? 0.15 : shown.edge;
  };
  return { group, highlight };
}
