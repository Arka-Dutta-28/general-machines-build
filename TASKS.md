# Tasks

Take one: put your name in Owner, work on branch `agent/<name>` in your own worktree, set Status, add a merge note below when done.

| # | Task | Owner | Branch | Status |
|---|---|---|---|---|
| T1 | Trace one Y.10 area from the official 2013 plan map into `public/data/zone-y10.geojson`. Pick a demo plot in it. Check that it lies outside airport height zones and BMA no-build areas (D16, D17). Prefetch OSM buildings and roads for the area if the basemap lacks them. | | | open |
| T2 | Rules engine `src/rules/`: pure functions from DECISIONS.md D3–D15. Input: plot (lng/lat ring), road edge index, right-of-way, type. Output: limits, envelope slices, checks. No DOM. | | | open |
| T3 | Tests for T2, written from DECISIONS.md, not from the code. Hand-worked cases: rectangle on a 8 m road (capped below high-rise), on a 12 m road, on a 20 m road; a concave L plot; a plot under 12 m frontage; FAR and open-space totals that add up. | Codex | agent/codex | tests written |
| T4 | Map shell: Vite + MapLibre, 3D basemap buildings, draw and edit a polygon, pick the road edge, road-width and type controls. Live wiring to T2. | | | open |
| T5 | Designs: at least 2 massing generators (tower on podium; slab along the road; L or courtyard) that fit inside the envelope and hit a target FAR. Floor-by-floor areas and a checklist per design. | | | open |
| T6 | 3D rendering of envelope and designs as fill-extrusion layers. Highlight the part of the envelope each rule cuts. | | | open |
| T7 | Client polish: layout, rules panel with clause references, numbers that add up, empty and error states, performance pass on a normal laptop. | | | open |
| T8 | Deploy: GitHub Pages workflow, public repo, check the live link while signed out. | Lead | | open |
| T9 | Spot-check the envelope-driving numbers (D3, D7, D9, D10, D11, D12) against the Royal Gazette originals, not the ASA consolidations. | | | open |
| T10 | Break-it pass: odd plots, extreme inputs, mobile viewport. File the bugs found here. | Codex | agent/codex | plot checks run, mobile pending |
| T11 | Submission doc: links, transcripts (redact the access key and PDF link first), setup answers. The one-pager is Arka's own. | Arka | | open |

## Merge notes

- **Codex (T3 and plot coverage for T10).** Independent Y.10 sources and nine engine tests. Verified against engine commit `3bf6282`. The combined suite passed 25 of 26 tests. The failing regression uses 55 m of frontage on a 12 m right-of-way and 11 m of plot depth. The engine chooses the high-rise class, applies two 6 m setbacks and returns a 0 m envelope. A low-rise class leaves room after a 1.2 m front setback and 3 m rear setback. The envelope should consider the next eligible class when a stricter class leaves no feasible volume. The regression assertion is active. Browser viewport testing remains on T10.
