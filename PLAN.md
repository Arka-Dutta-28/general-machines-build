# Plan

Deadline: Fri 18 Dec 00:32 IST (2026-12-17 19:02 UTC).

**Feature freeze from 2026-12-16 (Arka): bug fixes only.** What is left is the write-up (T11) and the submission. Target: feature-complete Thu 17 Dec 18:00 IST, leaving 6 h to polish, write up and submit.

## The tool in one paragraph
A static web page. The user draws any plot shape on a map of Bangkok, inside the traced Y.10 area. They click the plot edge that faces the road, enter the road's right-of-way width (a default is offered), and pick a building type (version 1: condominium). The page shows the rules that apply, with their clauses (DECISIONS.md D3–D15). It shows the allowed building space in 3D among the real neighbouring buildings and roads, and at least two concept designs, each with a pass/fail checklist. Any change updates everything at once, with no reload.

## Smallest version that works end to end (milestone M1, by Wed 16 Dec 14:00 IST)
1. Map with 3D buildings around the demo plot. Draw a polygon. Pick the road edge. Enter the width.
2. Rules engine: a pure function `rules(plot, road, type) -> {limits, envelope, designs, checks}`, in local metres.
3. Envelope = the plot minus a setback strip along each edge (road edge: D9; other edges: D11), cut off at the stepped height plane (D10) and the class caps (D7).
4. One design (tower on podium) with floor areas and a checklist.
5. Deployed to GitHub Pages.

## After M1, in order
1. A second and third design: a slab block along the road, and an L or courtyard block. Each fits the actual plot shape.
2. Every rule row on the page highlights its effect on the 3D envelope.
3. Open-space and parking accounting (D12, D14), shown as numbers that add up.
4. The traced Y.10 boundary, with a warning outside it (D17).
5. Polish for a client: layout, typography, loading state, smooth on a normal laptop.
6. Break-it tests: concave, thin and tiny plots, self-intersecting drawings, road width 0 or 100 m.

## Technical approach (verify each library with Context7 before writing code)
- **Stack:** a static site built with Vite. No backend, so it deploys to GitHub Pages.
- **Map and 3D:** MapLibre GL JS draws the map and the neighbouring buildings (OpenFreeMap tiles, extruded to `render_height`; offline OSM copy of the demo area, D24). three.js draws the envelope and the designs in a custom layer that shares MapLibre's depth buffer (`src/scene.ts`), so the D10 height limit shows as a true slope and each rule can be highlighted on its own (D18).
- **Drawing:** a MapLibre-compatible draw library (candidate: terra-draw). Check that it handles concave polygons and editing.
- **Geometry:** local metres on the WGS84 ellipsoid from the plot's first corner (`src/geo.ts`, the one conversion; T12). Setbacks cut a strip along each edge and subtract it from the plot, with `clipper-lib` at 1 mm precision. Each height step of the sloped plane becomes one extruded slice.
- **Site data:** basemap buildings for context. If coverage is thin in the chosen area, fall back to OSM buildings pre-fetched for the zone and shipped as static GeoJSON. No runtime calls to the Overpass API.
- **Speed:** the engine takes 60 ms typically and up to 0.4 s on odd plots, so it runs in a Web Worker (`src/engine.worker.ts`, done in b16af12). During a drag only the newest answer is drawn.

## Who does what
See TASKS.md. The rules engine is the part most likely to be wrong, so it gets its own owner, and Codex writes its tests from DECISIONS.md, not from the code.

## Write-up
Arka writes the one-pager. The brief requires that. Agents can supply facts from DECISIONS.md and git history.
