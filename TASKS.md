# Tasks

Take one: put your name in Owner, work on branch `agent/<name>` in your own worktree, set Status, add a merge note below when done.

| # | Task | Owner | Branch | Status |
|---|---|---|---|---|
| T1 | Trace one Y.10 area from the official 2013 plan map into `public/data/zone-y10.geojson`. Pick a demo plot in it. Check that it lies outside airport height zones and BMA no-build areas (D16, D17). Prefetch OSM buildings and roads for the area if the basemap lacks them. | | | open |
| T2 | Rules engine `src/rules/`: pure functions from DECISIONS.md D3–D15. Input: plot (lng/lat ring), road edge index, right-of-way, type. Output: limits, envelope slices, checks. No DOM. | Team | agent/team | ready to merge |
| T3 | Tests for T2, written from DECISIONS.md, not from the code. Hand-worked cases: rectangle on a 8 m road (capped below high-rise), on a 12 m road, on a 20 m road; a concave L plot; a plot under 12 m frontage; FAR and open-space totals that add up. | Codex | | open |
| T4 | Map shell: Vite + MapLibre, 3D basemap buildings, draw and edit a polygon, pick the road edge, road-width and type controls. Live wiring to T2. | | | open |
| T5 | Designs: at least 2 massing generators (tower on podium; slab along the road; L or courtyard) that fit inside the envelope and hit a target FAR. Floor-by-floor areas and a checklist per design. | Team | agent/team | tower on podium and slab ready to merge. Open: L or courtyard |
| T6 | 3D rendering of envelope and designs as fill-extrusion layers. Highlight the part of the envelope each rule cuts. | | | open |
| T7 | Client polish: layout, rules panel with clause references, numbers that add up, empty and error states, performance pass on a normal laptop. | | | open |
| T8 | Deploy: GitHub Pages workflow, public repo, check the live link while signed out. | Lead | | open |
| T9 | Spot-check the envelope-driving numbers (D3, D7, D9, D10, D11, D12) against the Royal Gazette originals, not the ASA consolidations. | | | open |
| T10 | Break-it pass: odd plots, extreme inputs, mobile viewport. File the bugs found here. | Codex | | open |
| T11 | Submission doc: links, transcripts (redact the access key and PDF link first), setup answers. The one-pager is Arka's own. | Arka | | open |

## Merge notes

### T2 and T5 (Team, `agent/team`)
Call `analyse(site, type, zone)` from `src/engine/index.ts`. It returns plain data, with GeoJSON in lng/lat, or `{ errors }` for a plot it cannot use.

- `src/rules/zone.ts`: Y.10 values from D2 to D15, each with its clause. It replaces the placeholder on `agent/course`. `types.ts` is its shape.
- `src/engine/geometry.ts`: setback offsets, block placement. `envelope.ts`: limits and allowed volume. `concepts.ts`: the two designs and the checklist. The checklist measures the finished shapes, so it does not trust the generator.
- Run it in a Web Worker. Median 60 ms, worst about 0.4 s on odd random plots, which would stutter a drag on the main thread.
- A design is `null` when nothing of that kind fits. A design can also come back with `pass: false`. Show both cases.

Calls for DECISIONS.md (lead, please number and move them):
- **Setbacks cut a strip along every edge, then subtract it from the plot.** This is the definition of a setback, so concave plots, necks and plots that split need no special case. `clipper-lib` works on whole millimetres; we did not try PLAN's `polygon-clipping`.
- **A road carries on past the plot corners.** A wing behind a neighbour's land is measured square to the road, not to the corner of the frontage.
- **More than one road: the strictest limit applies.** The two-road and corner rules (D10) could allow more.
- **Design assumptions, not law:** 3.2 m condo floors, 3.5 m podium floors, height at most 8 times plate depth, up to 3 towers on one podium 12 m apart. They are in `DESIGN` in `concepts.ts`.
- **Not checked:** the 12 m fire strip staying clear all the way to the building (D7), and whether the road connects through.

To settle:
- The brief says the building type changes live, and D2 covers condos only. `zone.ts` refuses office and hotel until someone reads S1 cl.17 for them.

Merge hazards:
- `package.json`: add `clipper-lib`, `@types/clipper-lib`, `@types/geojson` and `@types/node` to the list on `agent/course`.
- The placeholder fields `zone.maxHeightM` and `zone.setbacksM` are gone, so `src/envelope.ts` on `agent/course` must switch to the slices from `analyse`.
- Both branches project from the first plot corner on the WGS84 ellipsoid, so local metres agree. `src/geo.ts` can replace `projection` here.
