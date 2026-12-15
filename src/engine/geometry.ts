import ClipperLib from 'clipper-lib'

/** Local metres, x east and y north. */
export type Pt = [number, number]
/** Open ring: the first point is not repeated at the end. */
export type Ring = Pt[]
/** One or more outer rings, with holes wound the other way (Clipper's output). */
export type Region = Ring[]
export type Seg = [Pt, Pt]

// Clipper works on integers, which is what keeps it stable on awkward shapes. 1 unit = 1 mm.
const SCALE = 1000
const toPath = (r: Ring) => r.map(([x, y]) => ({ X: Math.round(x * SCALE), Y: Math.round(y * SCALE) }))

function clip(op: number, subject: Region, clips: Region): Region {
  const c = new ClipperLib.Clipper()
  const { ptSubject, ptClip } = ClipperLib.PolyType
  const nonZero = ClipperLib.PolyFillType.pftNonZero
  c.AddPaths(subject.map(toPath), ptSubject, true)
  c.AddPaths(clips.map(toPath), ptClip, true)
  const out: { X: number; Y: number }[][] = []
  c.Execute(op, out, nonZero, nonZero)
  return out.map((p) => p.map((q): Pt => [q.X / SCALE, q.Y / SCALE]))
}
export const difference = (a: Region, b: Region) => clip(ClipperLib.ClipType.ctDifference, a, b)
export const intersection = (a: Region, b: Region) => clip(ClipperLib.ClipType.ctIntersection, a, b)

export function signedArea(r: Ring): number {
  let s = 0
  for (let i = 0; i < r.length; i++) {
    const [x1, y1] = r[i]
    const [x2, y2] = r[(i + 1) % r.length]
    s += x1 * y2 - x2 * y1
  }
  return s / 2
}
export const area = (region: Region) => Math.abs(region.reduce((s, r) => s + signedArea(r), 0))
export const largest = (region: Region): Ring | undefined =>
  region.filter((r) => signedArea(r) > 0).sort((a, b) => signedArea(b) - signedArea(a))[0]

export const edges = (r: Ring): Seg[] => r.map((p, i) => [p, r[(i + 1) % r.length]])
export const length = ([a, b]: Seg) => Math.hypot(b[0] - a[0], b[1] - a[1])

/** Convex hull, counter-clockwise (Andrew's monotone chain). */
export function hull(points: Pt[]): Ring {
  const p = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const half = (pts: Pt[]) => {
    const h: Pt[] = []
    for (const q of pts) {
      while (h.length > 1) {
        const [a, b] = [h[h.length - 2], h[h.length - 1]]
        if ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]) > 0) break
        h.pop()
      }
      h.push(q)
    }
    return h.slice(0, -1)
  }
  return [...half(p), ...half(p.reverse())]
}

/** The area covered when a convex shape centred on the origin slides along a segment. */
const sweep = ([a, b]: Seg, shape: Ring): Ring =>
  hull([a, b].flatMap((e) => shape.map((s): Pt => [e[0] + s[0], e[1] + s[1]])))

/**
 * A 48-sided disc drawn just outside the true circle, with one side parallel to `angle`.
 * Straight runs are exact and rounded corners err on the safe side, by 0.2 % of the radius.
 */
function disc(radius: number, angle = 0): Ring {
  const n = 48
  const r = radius / Math.cos(Math.PI / n)
  return Array.from({ length: n }, (_, i): Pt => {
    const t = angle + ((2 * i + 1) * Math.PI) / n
    return [r * Math.cos(t), r * Math.sin(t)]
  })
}

/**
 * Inward offset with its own distance per segment: what is left of the plot after removing
 * every point closer than `distance` to each segment. This is the definition of a setback,
 * so concave corners, necks and plots that split in two need no special case.
 */
export function inset(plot: Ring, setbacks: { seg: Seg; distance: number }[]): Region {
  const strips = setbacks
    .filter((s) => s.distance > 0)
    .map(({ seg, distance }) =>
      sweep(seg, disc(distance, Math.atan2(seg[1][1] - seg[0][1], seg[1][0] - seg[0][0]))),
    )
  return difference([plot], strips)
}

const rotate = ([x, y]: Pt, t: number): Pt => [x * Math.cos(t) - y * Math.sin(t), x * Math.sin(t) + y * Math.cos(t)]

/**
 * Place `count` equal w x d rectangles inside the region, all at this angle and `gap` apart.
 * Returns null when they do not all fit.
 *
 * It turns the region so the rectangle is level, then looks at horizontal bands d deep. An
 * edge that enters a band blocks the x range it covers there, so any clear range at least w
 * wide holds a rectangle. One rectangle goes near the middle; several pack from one corner.
 * ponytail: x is exact but bands are sampled, so a fit tighter than 1/40 of the region's depth
 * can be missed. Add more bands if that ever shows.
 */
export function pack(region: Region, count: number, w: number, d: number, angle: number, gap: number): Ring[] | null {
  if (area(region) < count * w * d) return null
  const turned = region.map((r) => r.map((p) => rotate(p, -angle)))
  const lines = turned.flatMap(edges)
  const ys = turned.flat().map((p) => p[1])
  const [low, high] = [Math.min(...ys), Math.max(...ys) - d]
  if (high < low) return null
  const level = lines.filter(([a, b]) => Math.abs(a[1] - b[1]) < 0.01).map(([a]) => a[1])
  const bands = [...new Set([
    ...Array.from({ length: 41 }, (_, i) => low + ((high - low) * i) / 40),
    ...level, ...level.map((y) => y - d),
  ])].filter((y) => y >= low && y <= high).sort((a, b) => a - b)
  const middle = centroid(largest(turned)!)

  const placed: Pt[] = []
  while (placed.length < count) {
    let best: Pt | null = null
    let bestScore = Infinity
    for (const y of bands) {
      const [y0, y1] = [y + 1e-6, y + d - 1e-6]
      const blocked: [number, number][] = []
      for (const [[ax, ay], [bx, by]] of lines) {
        if (Math.max(ay, by) <= y0 || Math.min(ay, by) >= y1) continue
        const at = (v: number) => (ay === by ? ax : ax + ((bx - ax) * (v - ay)) / (by - ay))
        const [p, q] = [at(Math.max(y0, Math.min(ay, by))), at(Math.min(y1, Math.max(ay, by)))]
        blocked.push(ay === by ? [Math.min(ax, bx), Math.max(ax, bx)] : [Math.min(p, q), Math.max(p, q)])
      }
      for (const [bx, by] of placed) if (y < by + d + gap && y + d + gap > by) blocked.push([bx - gap, bx + w + gap])
      blocked.sort((a, b) => a[0] - b[0])
      let edge = blocked[0]?.[1] ?? 0
      for (const [from, to] of blocked) {
        if (from - edge >= w && inside([(from + edge) / 2, y + d / 2], turned)) {
          const x = count > 1 ? edge : Math.max(edge, Math.min(from - w, middle[0] - w / 2))
          const score = count > 1 ? y * 1e4 + x : Math.hypot(x + w / 2 - middle[0], y + d / 2 - middle[1])
          if (score < bestScore) [best, bestScore] = [[x, y], score]
        }
        edge = Math.max(edge, to)
      }
    }
    if (!best) return null
    placed.push(best)
  }
  return placed.map(([x, y]) => ([[x, y], [x + w, y], [x + w, y + d], [x, y + d]] as Ring).map((p) => rotate(p, angle)))
}

export function centroid(r: Ring): Pt {
  const [ox, oy] = r[0]
  let x = 0, y = 0, s = 0
  for (const [[ax, ay], [bx, by]] of edges(r)) {
    const k = (ax - ox) * (by - oy) - (bx - ox) * (ay - oy)
    x += (ax + bx - 2 * ox) * k
    y += (ay + by - 2 * oy) * k
    s += k
  }
  return s ? [ox + x / (3 * s), oy + y / (3 * s)] : r[0]
}

export function inside([x, y]: Pt, region: Region): boolean {
  let odd = false
  for (const [[ax, ay], [bx, by]] of region.flatMap(edges))
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) odd = !odd
  return odd
}

function pointSeg(p: Pt, [a, b]: Seg): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const l2 = dx * dx + dy * dy
  const t = l2 ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2)) : 0
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
}

const side = (a: Pt, b: Pt, p: Pt) => Math.sign((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]))
export const crosses = ([a, b]: Seg, [c, d]: Seg) =>
  side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0

const segSeg = (s: Seg, t: Seg) =>
  crosses(s, t) ? 0 : Math.min(pointSeg(s[0], t), pointSeg(s[1], t), pointSeg(t[0], s), pointSeg(t[1], s))

/** Shortest distance from a ring's outline to any of the segments. */
export const distanceTo = (r: Ring, segs: Seg[]) =>
  Math.min(...edges(r).flatMap((e) => segs.map((s) => segSeg(e, s))))

export function selfIntersects(r: Ring): boolean {
  const e = edges(r)
  // Neighbouring edges share a point, so only a strict crossing or a touch between others counts.
  return e.some((s, i) =>
    e.some((t, j) => j > i + 1 && !(i === 0 && j === e.length - 1) && segSeg(s, t) < 1e-3),
  )
}

/**
 * A road carries on past the corners of the plot. Extend the segment from `from` through
 * `to` until it leaves the area or would re-enter the plot, so that a wing sitting behind a
 * neighbour's land is still measured square to the road.
 */
export function extendPast(from: Pt, to: Pt, plot: Ring): Pt {
  const len = length([from, to])
  if (!len) return to
  const [ux, uy] = [(to[0] - from[0]) / len, (to[1] - from[1]) / len]
  const at = (t: number): Pt => [to[0] + ux * t, to[1] + uy * t]
  const far = 4 * Math.max(...plot.map((p) => length([to, p])))
  let t = far
  for (const [a, b] of edges(plot)) {
    const [ex, ey] = [b[0] - a[0], b[1] - a[1]]
    const det = ex * uy - ey * ux
    if (Math.abs(det) < 1e-9) continue
    const [rx, ry] = [a[0] - to[0], a[1] - to[1]]
    const along = (ex * ry - ey * rx) / det
    const onEdge = (ux * ry - uy * rx) / det
    if (along > 1e-3 && onEdge >= 0 && onEdge <= 1) t = Math.min(t, along)
  }
  return inside(at(t / 2), [plot]) ? to : at(t)
}

/** Flat-earth metres around an origin, from WGS84. Error over a 500 m plot is under 1 cm. */
export function projection([lng0, lat0]: Pt) {
  const s = Math.sin((lat0 * Math.PI) / 180)
  const k = 1 - 0.00669437999014 * s * s
  const perLat = ((Math.PI / 180) * 6378137 * (1 - 0.00669437999014)) / k ** 1.5
  const perLng = ((Math.PI / 180) * 6378137 * Math.cos((lat0 * Math.PI) / 180)) / Math.sqrt(k)
  return {
    toLocal: ([lng, lat]: number[]): Pt => [(lng - lng0) * perLng, (lat - lat0) * perLat],
    toLngLat: ([x, y]: Pt): Pt => [lng0 + x / perLng, lat0 + y / perLat],
  }
}
