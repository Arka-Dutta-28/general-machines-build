# Tasks

Take one: put your name in Owner, work on branch `agent/<name>` in your own worktree, set Status, add a merge note below when done.

| # | Task | Owner | Branch | Status |
|---|---|---|---|---|
| T1 | Trace one Y.10 area from the official 2013 plan map into `public/data/zone-y10.geojson`. Pick a demo plot in it. Check that it lies outside airport height zones and BMA no-build areas (D16, D17). Prefetch OSM buildings and roads for the area if the basemap lacks them. | | | open |
| T2 | Rules engine `src/rules/`: pure functions from DECISIONS.md D3–D15. Input: plot (lng/lat ring), road edge index, right-of-way, type. Output: limits, envelope slices, checks. No DOM. | | | open |
| T3 | Tests for T2, written from DECISIONS.md, not from the code. Hand-worked cases: rectangle on a 8 m road (capped below high-rise), on a 12 m road, on a 20 m road; a concave L plot; a plot under 12 m frontage; FAR and open-space totals that add up. | Codex | | open |
| T4 | Map shell: Vite + MapLibre, 3D basemap buildings, draw and edit a polygon, pick the road edge, road-width and type controls. Live wiring to T2. | Course | agent/course | part done: shell, drawing, site layer. Open: road edge, width, type controls, wiring to T2 |
| T5 | Designs: at least 2 massing generators (tower on podium; slab along the road; L or courtyard) that fit inside the envelope and hit a target FAR. Floor-by-floor areas and a checklist per design. | | | open |
| T6 | 3D rendering of envelope and designs as fill-extrusion layers. Highlight the part of the envelope each rule cuts. | | | open |
| T7 | Client polish: layout, rules panel with clause references, numbers that add up, empty and error states, performance pass on a normal laptop. | | | open |
| T8 | Deploy: GitHub Pages workflow, public repo, check the live link while signed out. | Lead | | Course did the early deploy on Arka's request: public repo, Pages from `gh-pages`, workflow on `main`. Open: signed-out check after the first `main` deploy |
| T9 | Spot-check the envelope-driving numbers (D3, D7, D9, D10, D11, D12) against the Royal Gazette originals, not the ASA consolidations. | | | open |
| T10 | Break-it pass: odd plots, extreme inputs, mobile viewport. File the bugs found here. | Codex | | open |
| T11 | Submission doc: links, transcripts (redact the access key and PDF link first), setup answers. The one-pager is Arka's own. | Arka | | open |

## Merge notes

### T4 part 1 (Course, `agent/course`)
Live: https://arka-dutta-28.github.io/general-machines-build/ (early deploy from this branch).

What is in it:
- `src/main.ts`: MapLibre map (OpenFreeMap positron), terra-draw plot tool (draw any shape, drag corners, add or remove corners, move the plot, self-crossing rejected), plot area and corners in the panel. A demo plot off Sukhumvit Soi 12 loads first.
- `src/site.ts`: OSM buildings from the basemap tiles, extruded to `render_height`. Buildings on the plot are hidden.
- `src/scene.ts`: a three.js scene inside MapLibre that shares its depth buffer, in local metres (x east, y north, z up). Call `setOrigin(lngLat)`, then add meshes to `scene`.
- `src/envelope.ts`: placeholder that extrudes the plot to `zone.maxHeightM`. T6 replaces it.
- `src/geo.ts` + test: local metres on the WGS84 ellipsoid, area, point in polygon.
- `src/rules/zone.ts`: placeholder rule values. The T2 owner replaces it.
- `.github/workflows/deploy.yml`: on push to `main`, test, build, force-push `dist` to `gh-pages`.

Calls for DECISIONS.md (lead, please number and move them):
- **Site data from the basemap tiles, no Overpass at runtime.** On 16 Dec, overpass-api.de answered 502 "at capacity", one mirror was broken and the third took 25 s. Every one of 285 tile buildings sampled near Asok has `render_height`.
- **Measure on the ellipsoid, not in Web Mercator.** Mercator metres overstate area by about 0.4 % at Bangkok (13.7° N), and FAR multiplies plot area. The local tangent plane is off by under 0.01 % within 1 km.
- **Hide buildings standing on the plot.** The plot is assumed to be cleared. A building counts as on the plot if its centre is inside the plot or the plot's centre is inside it. Buildings that only clip an edge stay.
- **Pages from a `gh-pages` branch, not the Pages Actions deployment.** The `github-pages` environment only lets the default branch deploy, and the early deploy had to come from this branch.

To settle (Arka): PLAN.md and T6 say the envelope and designs draw as fill-extrusion layers. Arka asked this session for three.js, so the shell has a three.js layer. three.js gives per-object transparency, edge lines, a true sloped D10 plane and per-rule highlights. Fill-extrusion keeps one renderer, but its opacity is per layer and it only draws flat-topped prisms.

Merge hazards:
- `agent/team` also adds a root `package.json` and `tsconfig.json`. Merge the dependency lists. Keep `"types": ["vite/client"]` and the `*.test.ts` exclude, or add `@types/node`.
- Both branches project to local metres (`src/geo.ts` here, `src/engine/geometry.ts` there). Keep one, so that the drawn plot and the engine's numbers agree.
- MapLibre 6 loads its worker from a separate file. `main.ts` calls `setWorkerUrl` with a Vite `?url` import. Without it, the map stays blank.
