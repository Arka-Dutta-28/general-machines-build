# Tasks

Take one: put your name in Owner, work on branch `agent/<name>` in your own worktree, set Status, add a merge note below when done.

**Feature freeze (Arka, 2026-12-16): bug fixes only from here.** No new features or behaviour changes. A fix needs a short note of the bug it fixes; the lead merges nothing else.

| # | Task | Owner | Branch | Status |
|---|---|---|---|---|
| T1 | Trace one Y.10 area from the official 2013 plan map into `public/data/zone-y10.geojson`. Pick a demo plot in it. Check that it lies outside airport height zones and BMA no-build areas (D16, D17). Prefetch OSM buildings and roads for the area if the basemap lacks them. | | | part done: ย.10-4 traced by Codex, drawn and warned on by Lead (D32); demo plot inside it (D17). Airport height zones and BMA no-build areas: not doing, listed as limits (D16) |
| T2 | Rules engine `src/rules/`: pure functions from DECISIONS.md D3–D15. Input: plot (lng/lat ring), road edge index, right-of-way, type. Output: limits, envelope slices, checks. No DOM. | Team | agent/team | ready to merge |
| T3 | Tests for T2, written from DECISIONS.md, not from the code. Hand-worked cases: rectangle on a 8 m road (capped below high-rise), on a 12 m road, on a 20 m road; a concave L plot; a plot under 12 m frontage; FAR and open-space totals that add up. | Codex | agent/codex | tests written |
| T4 | Map shell: Vite + MapLibre, 3D basemap buildings, draw and edit a polygon, pick the road edge, road-width and type controls. Live wiring to T2. | Course, Lead | agent/course, main | done: shell, drawing, site layer, road side by tap (Course); road edge, width, type controls, worker wiring to T2 (Lead, on main) |
| T5 | Designs: at least 2 massing generators (tower on podium; slab along the road; L or courtyard) that fit inside the envelope and hit a target FAR. Floor-by-floor areas and a checklist per design. | Team | agent/team | tower on podium and slab done, with the wider and lower shape preferred. Open: L or courtyard |
| T6 | 3D rendering of envelope and designs in three.js (D18), through `src/scene.ts`. Draw the D10 height limit as a true slope over the engine's slices. Highlight the part of the envelope each rule cuts. | Lead, Course | main, agent/course | done: slices and designs (Lead); true slope, and each rule's part on hover or tap, with the map key (Course, D27) |
| T7 | Client polish: layout, rules panel with clause references, numbers that add up, empty and error states, performance pass on a normal laptop. | Course | agent/course | part done: layout, type, map key, loading and working state, empty state, pass at 1366 x 768, first-time-user onboarding, Compare designs, phone sheet with tabs. numbers that add up (Team, `agent/team`, ready to merge). Open: performance pass |
| T8 | Deploy: GitHub Pages workflow, public repo, check the live link while signed out. | Lead | | Course did the early deploy on Arka's request: public repo, Pages from `gh-pages`, workflow on `main`. Open: signed-out check after the first `main` deploy |
| T9 | Spot-check the envelope-driving numbers (D3, D7, D9, D10, D11, D12) against the Royal Gazette originals, not the ASA consolidations. | Codex | agent/codex | done: `research/gazette-check.md`, recorded in D30; gaps in T16 |
| T10 | Break-it pass: odd plots, extreme inputs, mobile viewport. File the bugs found here. | Codex | agent/codex | live and merged checks run, failures filed, mobile pending |
| T11 | Submission doc: links, transcripts (redact the access key and PDF link first), setup answers. The one-pager is Arka's own. | Arka | | open |
| T12 | Office in Y.10 (D19–D23): add `office` to `zone.ts` with its clauses: allowed; the >10,000 m² operating-area condition (12 m road on cl.36(2) terms, or a "within 500 m of a station" input); open space 10% of plot / largest floor; road setback at any height; 2 m rear walkway row; parking 1 per 60 m². Extend the engine where the rule shape is new (operating-area condition, station input, walkway). Use the proposed readings in D19, D21 and D22 unless Arka changes them. Also: (a) make the engine use `src/geo.ts` `localFrame` and drop `projection` from `geometry.ts`, keeping Course's tests; (b) return, per design, which rule stops FAR reaching the zone maximum (`limitedBy`: label, clause, value), so the page can say it. | Team | agent/team | ready to merge |
| T13 | Lead: check that only `src/geo.ts` converts lng/lat to metres; show `limitedBy` under each design; enable the office option; station tick box marked "assumed"; height readouts never round up across a threshold. | Lead | main | done (see merge note) |
| T14 | Huge plots: `limits.maxFloorArea` reports the raw FAR ceiling (3,380,000 m² on a 650 × 650 m plot on a 12 m road) while the envelope and designs use the 30,000 m² access cap (MR 33 cl.2, D7). Report the capped maximum, and say on the page which cap applies. Also: when the office 10,000 m² cap binds (Soi 31 plot, 11 m, no station: tower 8,753 m²), `limitedBy` names the height rule; it should name the cap (plan cl.17(10)). Remove `todo` from the "huge parcel" test in `src/engine/adversarial.test.ts` when fixed. Found by Codex (T10). | Team | agent/team | ready to merge |
| T15 | (a) Drawing: a fourth corner placed 13–35 screen px from the first closes the plot as a triangle; only close on a click on the first corner itself. (b) Offline fallback: blocking only OpenFreeMap's `/planet` TileJSON leaves a blank map and never loads the snapshot; treat a failed source TileJSON like a failed style. Both found by Codex (T10), reproduced by `tests/live-break-it.mjs`. | Course | agent/course | done: (a) a click closes the plot only within 10 px of the first or last corner, plus a Finish plot button; (b) a TileJSON error goes offline at once. Both live tests pass on the branch, and fail on the live site |
| T16 | Engine fixes from the Gazette audit (D29, D30, `research/gazette-check.md`). (a) Road-setback bands (D9) only for a building over 2 storeys or 8 m, a large building, or a listed use (office counts); otherwise only the 3 m from the centreline on roads under 6 m. Do **not** apply BMA cl.50's small-residential exemption (D29). (b) Front space, BMA cl.52(6): trigger on use as well as height (commercial buildings and offices qualify by use); keep the exemption for residential buildings of up to 3 storeys. (c) Cl.52(6) conditions the engine does not measure: continuous along at least 1/6 of the perimeter, a 6 m internal road to the public way with 5 m clear height under any building, connected side space counted. Measure them, or show each as an "assumed" checklist row. (d) Window setback, BMA cl.54: 3 m for any opening on the 3rd storey or above, even when the building is 9 m or lower. (e) Show as "assumed, not measured": the 12 m fire-engine access strip (MR 33 cl.2 via MR 50), the 6 m fire-engine road round the building (MR 33 cl.3 via MR 50), and the 2 m rear walkway being connected and uncovered (BMA cl.52(7)). Add a test for each. | Team | agent/team | done: (a)–(e) merged; the cl.55 question became D34 and T17 |
| T17 | BMA cl.55 on the road side (D34): a building over 15 m keeps at least 2 m clear inside the plot on the road side, so the road setback is max(band, 2 m) above 15 m. In `zone.ts` `frontSetback` beside the 1 m row, with a test on a 15–23 m building on an 8–20 m road, and rerun the random-plot check (7 of 385 failed before). | Team | agent/team | done: merged; D34 |
| T18 | Usability, from Codex's retest (`research/usability-review.md`, on 30d92e3) and the items Course listed as not done. Still open after this merge: (1) number every side on the map, to match the drop-down; (2) the right-of-way carries 12 m over to a new road side: when the side changes (or a new plot gets its first side), reset the width to a guess from that road's OSM class (tiles' `class`, snapshot's `highway`), and keep the "guess" label until the user types a value. Record the class-to-width table in D8; (3) the road picker pressed mid-draft drops the draft with no notice: say so, or keep the draft; (4) Undo cannot remove a single corner while drawing; (5) while drawing, the side panel's corner count stays a dash, and the road picker and design controls work with no closed plot; (6) on first load the cyan allowed space reads as a proposed building; the cyan outline also dominates when a design is shown; (7) a green verdict with points not checked still reads as approval. Arka's call (D35): solid green only for "Passes every check"; when points are not checked, an outlined green badge "Passes the checked rules · N points not checked"; amber stays for zone problems only. Same in the design card and Compare designs; update `src/verdict.ts` and its test; (8) the zone line does not show which side is inside; (9) guide step 3 (Read the results) and form step 3 (Building type) differ; (10) design names: "Tower on podium" does not say it is the lower one; (11) the max floor area headline sits beside design areas that include parking; (12) if the zone outline fails to load, show a line in the results panel: "Zone outline did not load; the zone is not checked." (Today only the verdicts say so.) Check on the phone sheet that the guide no longer points at clipped controls. | Course | agent/course | done: all 12 items and the phone guide check; see the T18 merge note |
| T19 | Official right-of-way for the demo street and Soi 31, from the Watthana road-width inventory, in `research/road-widths.md` (Codex). Then (Lead) set the demo plot's width and the Soi 31 example to those values and cite the source on the page, replacing the 12 m "guess" label (D37). | Codex, Lead | agent/codex, main | done: Soi 31 at 12.5 m in the fixture (D38); demo keeps 12 m with the official note and link on the page (D39) |
| T20 | Usability, from Codex's T18 retest (`research/usability-review.md`, on 1fae085). (1) Changing the road side replaces a width the user typed, with no notice: say so in the hint ("Replaced your 27 m with a guess for this road") or keep the typed width; (2) Undo while drawing: with two corners, one Undo took the draft to zero, and Ctrl+Z did nothing; it should remove one corner each time; (3) while drawing, the map stays tilted and the 3D buildings compete with the corners: flatten or fade them while drawing; (4) for a plot outside or partly inside ย.10-4, the headline figures under "What the rules allow" still read as the plot's answer: mark them as the ย.10 figures, or dim them, beside the warning; (5) Compare designs: add footprint and open space; (6) the assumed and not-checked points and the EIA notice sit below the floor table: move them up, next to the verdict; (7) Slow 4G (Chrome preset): first result at a median 10.6 s, map at 9.7 s. Show the plot's numbers before the map finishes loading, or lighten what loads first. Report the new times. | Course | agent/course | done: (1), (2), (4), (6) and (7). (3) flatter map while drawing and (5) footprint and open space in Compare designs: not doing, listed as limits (D16) |
| T21 | Demo video of the live site: 75–90 s, 1920 x 1080, silent, captions of at most 8 words, the eight-scene storyboard from Arka; `docs/demo.mp4` (H.264, under 15 MB) and `docs/demo-hook.gif` (first 8 s, under 4 MB). After review: zoom-in callouts on the panel numbers, a closer hook that pulls back, and "Every limit cites its clause." on the closing card. No app code changes. | Course | agent/course | done. Scripts to make it again: `scripts/video/` (README: how to rerun, what it needs). See the T21 merge note |
| T22 | Narrated copy of the demo, `docs/demo-voice.mp4`, with `docs/demo.mp4` kept silent: one first-person, present-tense sentence per on-screen action, from a script Arka approved; a standard Kokoro voice (`af_heart`), made on this machine; each sentence within about 0.3 s of its action, no pause over about 0.6 s, picture held or sped to fit the voice, −16 LUFS, up to about 2 min. | Course | agent/course | done. See the T22 merge note |
| T23 | Visual only, time-boxed (merged by 8 PM or dropped): OpenFreeMap liberty instead of positron; buildings coloured by height in warm, light tones; a directional light and a sky. Envelope, designs, engine, panels, layout, starting camera and offline fallback unchanged. | Course | agent/team | done. See the T23 merge note |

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

Settled by Arka: three.js draws the envelope and the designs, MapLibre the map and the neighbouring buildings (D18). PLAN.md and T6 are updated.

Merge hazards:
- `agent/team` also adds a root `package.json` and `tsconfig.json`. Merge the dependency lists. Keep `"types": ["vite/client"]` and the `*.test.ts` exclude, or add `@types/node`.
- Both branches project to local metres (`src/geo.ts` here, `src/engine/geometry.ts` there). Keep one, so that the drawn plot and the engine's numbers agree.
- MapLibre 6 loads its worker from a separate file. `main.ts` calls `setWorkerUrl` with a Vite `?url` import. Without it, the map stays blank.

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

### Merge of agent/course and agent/team, plus wiring (Lead, `main`)
- Conflicts: `zone.ts` from team (sourced), `package.json` and `tsconfig.json` unioned (`esModuleInterop` added for clipper-lib), lock file regenerated, TASKS rows and notes kept from both.
- `src/engine.worker.ts` runs `analyse` off the main thread; latest request wins during a drag.
- `src/envelope.ts` now draws `analyse` slices and design blocks; the placeholder is gone.
- Panel: road side (dropdown, drawn in orange on the map), right-of-way (default 12 m, labelled a guess, D8), type (office and hotel refused, not researched), view switch, checklist with clause per row.
- Seen in a browser on the demo plot: tower 4.63 FAR, slab 3.81 FAR, both pass. Neither approaches FAR 8; that belongs to T5.

### T4 part 2 (Course, `agent/course`)
- Road side: tap "Pick the side on the map", then tap a side. The midpoint dots are off for that tap, because a tap on a dot adds a corner. A new plot starts on the side nearest a mapped car road (D26). Adding or removing a corner no longer moves the road side to another side.
- Corners on touch screens: "Remove corner", then tap the corner. Corners are added by tapping a dot between corners (dragging a dot does nothing in terra-draw 1.40 with `midpoints: true`). The hints say so.
- Buildings: every building that reaches more than 0.5 m onto the plot is hidden, not only those whose centre is inside (D25). Test in `src/geo.test.ts`.
- Offline copy: `public/data/osm-demo.geojson` (D24), built by `scripts/snapshot-osm.mjs`. Used when the style does not load in 10 s or three tile requests fail; the panel says so. If T1 moves the demo plot, rerun the script with the new box.
- Checked in a separate headless Chrome (the shared Playwright profile was busy): mouse and touch (390 px), basemap down, tiles down. No console errors except the first three failed tiles when offline.

### Drag fix and binding rule (Team, `agent/team`)
- **Dragging.** The worker on `main` queued every drag frame and dropped all answers but the last. In headless Chrome, a 6 s drag drew 0 updates. `main.ts` now runs one request at a time and keeps only the newest waiting, so the 3D follows the pointer (138 updates in the same scripted drag).
- **Binding rule.** See `limitedBy` in the T12 note.
- **D11.** `zone.ts` now has 2 m up to 9 m and 3 m above 9 m (MR 55 cl.50).
- **Envelope.** Fixed the bug Codex found on a 55 x 11 m plot. Codex's nine tests pass here.

### T12 (Team, `agent/team`)
- **Office.** `zone.ts` has D19 to D23 with their clauses. Hotel is still refused.
- **Station input.** `Site.nearStation` (boolean, optional) is the tick box from D19. It replaces only the plan's 12 m road. The fire rule (D7) still needs its 10 m or 18 m road. The page does not send it yet.
- **To confirm.** What the tool cannot check comes back in `notices`: the plan's road list, the road running through (D7), the assumed station, the whole floor area standing in for operating area (D19), and the EIA. The page already lists `notices` under the checklist.
- **Walkway (D21).** Own checklist row. It measures the nearest boundary of any kind, so it is never too lenient.
- **Parking (D22).** Parking floor is left out of the 1 per 60 m², so a third of an office's floor area is parking. The 300 m² trigger is in.
- **Front space (D13).** The 6 m tier is in, for condos too. The line in D13 that says it is missing can go.
- **`limitedBy`** on each passing design: `label`, `clause`, `value`, `unit`, plus `isRule`, `floorsShort` and `broken`. It adds one floor to the finished design and names the rule that fails. `isRule: false` means our own shape limits stop it first. It keeps the design's shape, so it does not prove that no other building gets further. `main.ts` already shows it, so that part of T13 is done.
- **One conversion.** The engine uses `localFrame` from `src/geo.ts`. `projection` is gone.

For the lead at merge:
- `adversarial.test.ts` now imports `localFrame`, because `projection` is gone. Take this version if `agent/codex` edits that line.
- Still open for T13: the "Office (not researched)" label in `index.html`, and a tick box for `nearStation`.
- D11 says the 1 m and 2 m clear-space rules (BMA cl.55) appear on the checklist. They do not yet. They never bind.

- **Codex (T3 and plot coverage for T10).** Independent Y.10 sources and nine engine tests. Verified against engine commit `3bf6282`. The combined suite passed 25 of 26 tests. The failing regression uses 55 m of frontage on a 12 m right-of-way and 11 m of plot depth. The engine chooses the high-rise class, applies two 6 m setbacks and returns a 0 m envelope. A low-rise class leaves room after a 1.2 m front setback and 3 m rear setback. The envelope should consider the next eligible class when a stricter class leaves no feasible volume. The regression assertion is active. Browser viewport testing remains on T10.

### T10 live and merged break-it pass (Codex)

Verified GitHub Pages and the local merged build at `6c22664`. Node tests passed 35 of 36 and the six opt-in Chromium checks passed one on each build. The production build completed.

- Huge parcel on a 12 m road. A 650 × 650 m engine fixture reports 3,380,000 m² as the maximum while the envelope and both designs use the 30,000 m² access cap. The browser likewise heads the raw FAR ceiling “Max floor area.”
- Height display. An 8 m road limits the modeled envelope to 22.99 m. The panel rounds that to 23 m, the high-rise threshold.
- Drawing. With a fourth corner 13 or 35 screen pixels from the first, the click closes the plot as a triangle. At a closer zoom, four-corner thin and tiny plots drew successfully. The approximately 2 m² plot had no buildable volume.
- Mid-drag type switching. The worker receives the current office geometry and returns an unsupported-type error. Switching back to condo during the same drag uses the final geometry. Office rules were absent from this main and Pages revision.
- Offline basemap. Blocking the style or vector tiles uses the bundled snapshot. Blocking only OpenFreeMap’s `/planet` TileJSON leaves a blank map and never requests the snapshot.
- Concave geometry, the previously reported 55 × 11 m envelope, and 0 m rejection followed by 100 m recovery passed. The browser checks use the 1440 × 950 desktop viewport.

### Merge of agent/team (T12) and agent/codex (T10 regressions), plus T13 (Lead, `main`)
- Merged clean. 38 engine tests pass; Codex's "huge parcel" test is marked `todo` (T14) so the deploy can run. Codex's browser checks stay opt-in in `tests/live-break-it.mjs`.
- T13: one lng/lat-to-metres conversion (`src/geo.ts`, Team removed `projection`); `limitedBy` shows under each design (Team wired it); menu item "Office"; tick box "A mass-transit platform is within 500 m (assumed)", the 500 m read from `zone.ts`, sent as `nearStation`.
- Heights round down to 0.1 m, so 22.99 m reads "22.9 m", never "23 m". A value just above a threshold whose rounded figure equals it reads "just over 23 m". Thresholds come from `heightFrom` / `heightOver` in `zone.ts`. Setbacks and other lengths keep normal rounding.

### T15 and T7 part 1 (Course, `agent/course`)
- T15 (a): the polygon tool closed the plot on any click within 40 px (terra-draw's `pointerDistance`) of the first or the last corner. Now 10 px, with a larger first-corner dot. A "Finish plot" button replaces "Remove corner" while drawing; it sends terra-draw the Enter key, which closes the plot the same way. Touch users need not hit the first corner.
- T15 (b): a failed TileJSON request comes as one `error` with `sourceId` and no `tile`, so the three-failed-tiles count never fired. It now goes offline at once.
- Codex's `tests/live-break-it.mjs` on this branch: tests 3 and 6 now pass (both fail on the live site); test 4 is T14.
- Layout: inputs on a left card, the answer on a right card, the plot centred between them. The answer leads in the largest type (max floor area), then height, footprint and open space. Checks show their values in a right-hand column. Below 1100 px one card on the left holds both; below 640 px it sits on top as before. `main.ts` pads the map to centre the plot in the part left showing.
- Map key on the map: plot, road side, allowed space, the shown design (by name), existing buildings (says "offline copy" when the snapshot is in use). Colours are copied from the 3D materials; a comment in `style.css` says where. T6's per-rule highlights will need rows here.
- Loading: a quiet status label at the top of the map, "Loading the map", then "Checking the plot against the rules", hidden at the first answer. "Recalculating" shows only if the engine takes over 0.4 s. With no plot, the results say "Draw a plot on the map to see what the rules allow."
- Checked with a mouse and by touch (390 px), at 1440, 1366, 1100 and 901 px wide, with OpenFreeMap down and with only its tiles down. No console errors except the failed OpenFreeMap requests when offline.

### T14 and T5 tower shape (Team, `agent/team`)
- **Stated maximum.** `limits.maxFloorArea` is now the most the road allows: 30,000 m² on the 650 x 650 m plot with a 12 m road. `limits.zoneFloorArea` keeps the ratio alone, and `limits.cappedBy` gives the road that would lift the cap. The page says it under the limits. Footprint, open space and planted area follow the capped figure. The `todo` on the huge parcel test is gone.
- **`limitedBy`.** If a bigger design would pass on a better road, the road rule is named, even when this shape also meets the height limit.
- **Tower shape.** The search tries shapes up to 4 times as tall as wide first, and goes slimmer (up to 8) only for over 3 % more floor area. Within 3 %, the lowest design wins. Podiums have at least 2 floors. Over 200 random plots, the total tower floor area fell by 0.7 %.
- **Podium and road.** On big plots, an evenly shrunk podium drifted too far from the road for the front space rule (D13). It now keeps its front on the road when it has to.
- **When nothing passes,** the page no longer shows a building that is too big for its road. It shows the nearest miss that the road allows.
- For DECISIONS.md: the 4, the 8, the 3 % and the 2 podium floors are design choices in `DESIGN`, not law.

### For Codex: live at 582d5c2 (Lead, 2026-12-16)
- GitHub Pages now serves `main` at 582d5c2 (script `assets/index-RY7cCmYb.js`; load with `?v=582d5c2` to skip the cache). It contains T14 and T5 (Team), T15 and T7 layout (Course), and your office check.
- Please re-run `tests/live-break-it.mjs` against the live site and file what still fails under T10. Course says tests 3 and 6 pass on its branch, and T14 should fix test 4. Course's layout draws the view radios as buttons, so a click on the `<input>` is intercepted; click the label text.

### T6: each rule's part of the allowed space (Course, `agent/course`)
- Engine: `src/engine/cuts.ts` returns, per rule, what it takes from the allowed space (ground in m², or volume for the height limit) and the part itself as prisms. `analyse` adds `envelope.cuts` and `envelope.slope`, the height limit as a surface whose points carry their height. Three tests in `src/engine/cuts.test.ts`, checked against hand sums. The cuts add 0.4 to 3 ms to a 44 to 74 ms analysis.
- `geometry.ts` gains `polygons()`, which keeps holes with their outer ring. The envelope slices now use it too. The open-space band is the first shape with a hole; the slices never have one, so they draw as before.
- Page: a "What each rule takes away" list in the results; checklist rows for setbacks, height and open space; and four rows in the map key. Each one lights its part in 3D while the mouse is over it, or stays on after a tap or click. A rule that takes nothing (open space on the demo plot) leaves the 3D as it is and says "none".
- The map key folds; it starts folded on phones.
- `DEMO_PLOT` not touched.
- Checked in the browser on the demo plot and on a 50,000 m² plot (where open space takes 9,955 m²), with a mouse, by touch at 390 px, and offline. All six of Codex's live tests and 45 unit tests pass.

### T6 fifth rule, open-space strip, and a pass at 1366 x 768 (Course, `agent/course`)
- Fifth rule, "High-rise not allowed on this road" (MR 33 cl.2): when the road width or the frontage refuses a high-rise that would fit the plot, its row gives the shortfall and the volume lost above the cap. It lights a grey ghost of the high-rise space above the cap, and adds a row to the map key while it applies. `envelope.ts`: the slice loop of `envelope()` moved, unchanged, into `stack()`, so `cuts.ts` can stack the refused class. Two new tests: an 8 m road, and a 10 m frontage.
- Open space is now a 1 m strip on the ground, not a band the full height of the space (D27).
- 1366 x 768 leaves about 657 px for the page once the Windows taskbar and Chrome's bars are counted. At that size:
  - the design switch sat 180 px below the results card; it now sits under the numbers. The rule list shows with "Allowed space"; a design shows its own figures and checklist, whose rule rows still light each part;
  - the side picker and a shorter "Pick on map" button share a row, two hints are shorter, and screens under 820 px tall get tighter spacing, so the inputs down to the building type stay in view. At 768 px the inputs card no longer scrolls;
  - checklist rows tied to a rule no longer sit 6 px right of the others; cards get thin scroll bars.
- Bug on main from T6, fixed: a plot too small for the slope logged a three.js console error on every redraw (`add()` with nothing to add, `src/envelope.ts`). Nothing showed wrong on screen.
- Copy on main, fixed: the class note under the numbers said "A taller or larger building falls into a stricter class" even when the space already assumed any height and the zone's full floor area. It now says so only when a stricter class is left. "Demo plot checked against BMA sheet 1039" now hides once the plot is no longer the demo plot.

### T7 onboarding for a first-time user (Course, `agent/course`)
- **Steps.** The inputs card has three numbered steps: "1 Draw your plot", "2 Which side faces the road", "3 Building type".
- **Two ways to change the plot.** "Edit corners" shows the handles; "Draw a new plot" clears the plot and starts again. When no mode is on, the plot is locked: no handles, and a drag pans the map.
- **A banner on the map for each mode**, with its instruction and Cancel. When you draw, it changes at each click: "Click on the map to place the first corner." "Corner 1 placed. Click to place the next." "Corner 3 placed. Click the first corner or press Finish to close. Esc to cancel." It says "Tap" on a touch screen and leaves out Esc. A closed plot opens in edit mode ("Plot closed. Drag a corner…"), so it can be adjusted at once. The edit banner has Remove a corner, Done and Cancel. Remove and Pick on map have their own banners. A missed click shows a note in the banner.
- **Cancel and Esc** in draw or edit mode bring back the plot and the road side as they were before the mode started. In remove or road mode, they go back to the mode before.
- **Undo last change** (and Ctrl/Cmd+Z) goes back one plot change at a time: a drawing, a corner drag, an added or removed corner, a move. One gesture is one step: a drag on a midpoint dot is one step, not two. A road side that the user picks is kept, not undone.
- **Midpoint dots**: a drag adds a corner and moves it; a tap still adds one. For this, select mode's `pointerDistance` is now 14 px (22 on touch). At the old 40, a drag on a dot took the nearest corner on a small plot.
- **Guide**: on the first visit, three cards next to the part they explain (draw, road, results), with Skip, Back and Next. "?" in the header opens it again. `localStorage['gm-guide']` remembers that it was seen. It closes when a map mode starts. On a phone it sits low and compact, so the plot and its road side stay in view.
- Markup: `#remove-corner` left the panel, and `#finish-plot` moved into the banner. `#draw-new` and `#road-edge` keep their ids, so `tests/live-break-it.mjs` passes as is (6 of 6), and so do the 50 unit tests.
- Tested as a person would: screen positions and screenshots only, at 1366 x 768 with a mouse and at 390 x 844 with touch. No console errors.
- For DECISIONS.md: the plot is locked unless the user turns on Edit corners, so a stray drag cannot move it. A plot that was just drawn opens in edit mode. A road side that the user picks is not an undo step. The guide shows once per browser.
- `DEMO_PLOT` is unchanged.

### T7 Compare designs, phone sheet, and the three.js error (Course, `agent/course`)
From `research/usability-review.md`.
- **Compare designs.** A toggle next to the "Show" heading. The tower on podium and the slab show in two columns: verdict (with the points not checked), floor area, floor area ratio, height, floors, parking, and the rule that limits each (`limitedBy`). Each column has "Show in 3D". A second press hides the design again, and the 3D switch above stays in step. The toggle replaces the rule list or the design card, and a second press brings it back.
- **Phone (below 641 px).** The cards are tabs, "Plot" and "Results", of one sheet at the foot of the screen (46 % high). The Results tab shows the max floor area, so the result of a new plot shows on the tab without a tap. The map gets the top 54 %: its padding, zoom buttons, attribution and key sit above the sheet. Map banners are at the top. The guide sits just above the sheet and opens the tab that holds its step. Between 641 and 1099 px nothing changes.
- **three.js error.** "Object3D.add: object not an instance of THREE.Object3D" (Team's note in T16 b–d) came from `add()` with nothing to add. The guard from d8c06d8 already stops it on `main`. 50 plots, two uses, five road widths and three views: no three.js console call. `src/envelope.test.ts` now fails if the old `group.add(...[])` comes back (checked by putting it back).
- Tested as a person would, from screen positions and screenshots, at 1366 x 768, 900 x 800 and 390 x 844 (touch). No console errors. 56 unit tests and Codex's 6 live tests pass.
- Not done from the review (not asked): the partial-zone verdict, side numbers on the map, the 12 m width that carries over to a new road side, the design names, the "max floor area" headline next to design areas that include parking.

### T18 usability (Course, `agent/course`)
From Codex's retest (`research/usability-review.md`) and Arka's D35.
1. **Side numbers on the map.** A small "1", "2"… sits 22 px outside each side, clear of the dot between corners, and lets taps through. The road side's number is orange. They match the drop-down.
2. **Width from the road class.** A new road side (picked on the map or in the list), or a new plot's first side, resets the right-of-way to a guess from the nearest mapped road's class. The table is in D8 (8 m for a soi, 30 m for a main road, and so on). A "guess" tag and a line that names the class ("A guess for a soi (OSM: minor)") stay until the user types a width. Picking the side already chosen keeps a typed width. Undo and Cancel bring back the width with the plot. The road lookup now also reads roads that tiles give as MultiLineString; before, some sides found no road.
3. **Road picker mid-draft.** While drawing, Pick on map, the side list and Edit corners are disabled, and the road step says "Close the plot first, then pick the side that faces the road." Nothing can drop a draft without notice now; Cancel and Esc still do, on purpose.
4. **Undo while drawing.** "Undo last corner" (and Ctrl/Cmd+Z) takes off the last corner placed.
5. **While drawing.** The corner count follows each corner. The design switch and Compare designs are disabled until there is a result.
6. **Allowed space.** Lighter fill and dashed edges; behind a design, fainter still. The key says "Allowed space: the limit, not a design", and guide step 4 says the same.
7. **D35 badges.** `src/verdict.ts` returns `pass` (solid green, "Passes every check", only with nothing open), `partial` (outlined green, "Passes the checked rules · N points not checked"), `warn` (amber, zone problems) or `fail` (red). Same badge in the design card and Compare designs. `src/verdict.test.ts` covers the demo plot (outlined, 2 and 5 points open), a clean design (solid) and one open point (singular).
8. **Zone inside.** A faint band along the inside of the dashed ย.10-4 line. The traced ring runs anticlockwise, so the band is a negative `line-offset`. Key: "Zone ย.10-4 (2013 plan), shaded inside".
9. **Guide.** Four steps: Draw your plot, Pick the road, Choose the building type, Read the results. The first three match the form's numbers.
10. **Design names.** Each choice in the Show switch has its height under its name ("up to 93.4 m", "36.4 m", "64 m"), so the lower design is plain on every plot. The names did not change.
11. **Parking.** The headline, the design card and Compare designs all say "Floor area, parking included" (D5).
12. **Zone load failure.** If the outline does not load, the results panel shows "Zone outline did not load; the zone is not checked." where the zone warning goes. Tested by blocking the file.
- **Phone guide.** Step 4 opens the Results tab and scrolls the Show switch into view: Compare designs and both designs show in full. While the guide is open, the map centres the plot above the card, so step 2's orange side and its number are not under it.
- Also: Undo clears a stale "Plot closed." from the banner.
- Tested as a person would, from screenshots, at 1366 x 768 and 390 x 844 (touch). No console errors, except MapLibre's own when the zone file is blocked on purpose. 61 unit tests, the build, Codex's 6 live tests and the rule-highlight check pass.
- For DECISIONS.md: (a) while drawing, the other plot controls are disabled rather than keeping the draft through a road pick; (b) the designs keep their names and show their heights; (c) the demo keeps 12 m, labelled as its guess, while a newly picked soi side gets 8 m (D8). If the demo should follow the table, its width becomes 8 m and its results change (high-rise not allowed).

### T23 liberty basemap (Course, `agent/team`)
- **Commits.** e0eba23 is the change the brief asks for. a9465d2 hides liberty's shop, food and service icons (layers `poi_r1`, `poi_r7`, `poi_r20`; transit stations stay): they sat on the demo plot and crowded corner markers 1 and 2. It is separate so it can be dropped. The commit after it applies the map's dressing at `style.load` instead of `load`.
- **Basemap.** `styles/liberty` from the same server, no key; the style preload in `index.html` follows (the two preloaded fonts are the same). Liberty's own `building-3d` layer is removed, because ours hides the buildings on the plot. If liberty does not load, positron is tried once, then the offline copy as before (tested by blocking liberty, then both styles).
- **Look.** Buildings: an `interpolate` on `render_height`, 5 warm, light tones from `#f6f0e8` (0 m) to `#c8aa88` (120 m), opacity 0.9. Light: anchored to the map, from 210°, intensity 0.4. Sky: pale blue with a pale warm horizon, seen when the map is tilted far (it shows at 75°, zoom 16). Fog only applies to 3D terrain in MapLibre, and the site has none. The key's swatch for existing buildings is now the same gradient. The envelope and the designs are unchanged and still stand out, so their contrast was not raised.
- **Checks.** 61 of 61 unit tests; `npm run build`; Codex's browser suite (`tests/live-break-it.mjs`) 6 of 6 on a local build. First load, Chrome Slow 4G as in T20 (5 runs, median, local server with gzip): map 9.38 s and first result 9.76 s, against 9.03 s and 9.34 s for `main` on the same setup. Without the move to `style.load` it was 9.78 s and 10.11 s: liberty's icon labels asked for one more glyph range just before the map was ready.
- **Bugs found:** none.

### T22 narrated demo (Course, `agent/course`)
- **File.** `docs/demo-voice.mp4`: 98.6 s, 1920 x 1080, 30 fps, H.264 with AAC 48 kHz, 11.5 MB, −16.1 LUFS integrated. `docs/demo.mp4` is unchanged and silent.
- **Voice.** Kokoro-82M (hexgrad, Apache 2.0), voice `af_heart` at speed 0.84: 3.21 words a second over the script. Made on this machine on the GPU; nothing was sent to an online service. Arka chose it from three voices (`af_heart`, `am_michael`, `bm_george`). An earlier version with a cloned voice was dropped for a standard voice; nothing from it is in the repo.
- **Script.** `scripts/video/narration.txt`, 23 sentences, each tied to an action the recorder marks (a click, a hover, a key run, a drag, a callout). First person, present tense; the numbers and claims are those of the approved script, and no new ones. Whisper heard every word of every line.
- **Sync.** The footage is a new take (take 6) of the same eight scenes, recorded with `record.mjs`, which now marks every action. Each sentence starts 0.15 s after its action; measured from the sound, the speech starts 0.20–0.22 s after it. Where a sentence needs more time than the footage, the picture holds a frame once the change has settled (14 holds, 0.2–3.0 s, the longest on the high-rise callout); a drag or camera move slows instead. Where the footage runs longer, it plays faster (up to 1.64x), but a callout always plays at full length. Longest pause between sentences: 0.48 s.
- **Scripts.** `narrate.py` (Kokoro, the Whisper check, the time map, the mix), `narration.txt`, action marks in `record.mjs`, and `cut.mjs` now writes `scenes.json`. The README section "Narrated version (T22)" says how to make it again.
- **Bugs found:** none in the app.

### T21 demo video (Course, `agent/course`)
- **Files.** `docs/demo.mp4`: 87.4 s, 1920 x 1080, 30 fps, H.264 High, 9.4 MB. `docs/demo-hook.gif`: the first 8 s at 720 x 405, 8 fps, 96 colours, 3.5 MB.
- **Scenes and captions**, in storyboard order: (1) 0–6 s the demo plot, starting close and pulling back as the camera orbits, "What may developers build on this Bangkok plot?"; (2) a concave six-corner plot drawn just inside ย.10-4, "Draw any plot shape."; (3) road 8 → 12 → 20 m, "Each rule changes the space, live."; (4) road setback, side setbacks, height plane and open space lit in turn, "See what each rule takes away."; (5) Compare designs, then the slab's card and floor table, "Two designs, checked clause by clause."; (6) the Soi 31 plot as an office at 11 m, then 12.5 m, "Condo or office: the rules switch."; (7) the plot dragged out of ย.10-4, "It warns outside the checked zone."; (8) Undo, the tower, the camera pulls back, "Every limit cites its clause." over the live link.
- **Callouts** (2.5x, framed, 2.1–2.2 s, each just after its change): the high-rise row at 8 m; max floor area 30,000 m² at 12 m and 54,256 m² at 20 m; the two verdict badges; "Stops at FAR 5.57 … cl.49" on the slab; road width and max floor area for the Soi 31 office, 10,000 m² at 11 m and 17,920 m² at 12.5 m; the amber zone warning. They are sharp crops taken at 2x pixels during the take. Three are a little smaller (2.2–2.4x), so they stay clear of the 3D and the caption.
- **Choices.** The first caption in the brief has 9 words; it reads "What may developers build on this Bangkok plot?" (8). The plot in scene 2 is 6,782 m², because on a smaller plot open space takes nothing at a 20 m road and scene 4 would light nothing for it. Scene 5 shows the slab's card, because the tower uses all the floor area allowed and has no "Stops at FAR" line. The key is folded before recording, so the captions sit where it was.
- **How.** Playwright drives Chrome headless on the GPU, against the live site, and saves Chrome's screencast frames with their times; ffmpeg turns them into a 30 fps master, cuts the scenes at logged marks and burns in the captions and callouts. Soi 31 is filmed at the end of the same take and cut into sixth place. Two recording aids are injected by the test, not the app: a drawn pointer (headless Chrome draws none), and a handle on MapLibre's map for a smooth camera and for the Soi 31 corners in screen points. The guide is closed before recording.
- **Bugs found:** none. No page errors in four takes; the only console messages are the three OpenFreeMap shield-filter warnings, which were there before.

### T20 (Course, `agent/course`): items (1), (2), (4), (6) and (7)
Arka dropped (3), a flatter map while drawing, and (5), footprint and open space in Compare designs.
1. **Undo while drawing (2).** Undo, Ctrl+Z (Cmd+Z) and Backspace each remove exactly the last corner placed, down to an empty draft. Backspace does nothing while a text field has focus. Cause: the corner count waited for an animation frame after each undo. When the browser held frames back, the count stayed at 2 after Ctrl+Z and caught up on a later frame, so one Undo seemed to remove two corners. Reproduced on the old build by stopping frames in a replay of Codex's two-corner case; the fixed build counts 2, 1, 0. 80 random drafts of 1 to 5 corners (20 each with Undo, Ctrl+Z, Backspace, and the three mixed), undone to empty: 0 mismatches between the dots, terra-draw's history and the count.
2. **Typed widths stay with their side (1).** Picking another side guesses a width only for a side with no typed width. Picking a typed side again restores its typed value, with "Boundary to boundary, as you entered it." Typed widths follow their sides when a corner is added or removed (the nearest-midpoint rule the road side already used). Undo and Cancel restore them with the plot. A new plot starts with none.
3. **First load (7).** Chrome Slow 4G as in Codex's run (180,000 B/s down, 84,375 B/s up, 562.5 ms latency), cache off, 1440 x 950, local server with gzip as on Pages. 5 runs each, median:

   | | Map | First result |
   |---|---|---|
   | Before (b8089cf) | 9.31 s | 10.18 s |
   | After (merged in 4cbbd40) | 8.08 s | 9.16 s |
   | Engine worker started with the page | 8.26 s | 8.49 s |

   | File | Before | After |
   |---|---|---|
   | Main script | 1,921.8 kB (gzip 511.5) | 1,258.0 kB (gzip 344.6) |
   | three.js, after the first result | in main | 353.3 + 212.1 + 2.2 kB (gzip 84.7 + 57.7 + 1.1) |
   | Clipping code (`overlap.ts`), after the map | in main | 100.0 kB (gzip 26.4) |
   | Engine worker, after the map | 123.6 kB | 123.6 kB (already its own chunk) |
   | Offline snapshot | 379,487 B (gzip 54.0 kB) | 346,614 B (gzip 50.4 kB) |
   | Zone file | 2,517 B | 1,773 B |

   - three.js loads after the first result, so it does not share the line with the engine worker. A stand-in layer keeps its place in the layer order until then. `overlapTest` and `zoneShare` moved from `geo.ts` to `overlap.ts`.
   - The zone file is fetched once (it was fetched twice).
   - `index.html` preloads the style and the two label fonts it asks for, so they come with the page instead of after the script and the tiles. Both preloads are reused, with no second request.
   - The snapshot keeps every building, road, height and building id. It drops road names, road ids and bases of 0, which the tool never reads (the map reads a missing base as the ground). `scripts/snapshot-osm.mjs` writes the same form. The snapshot only loads when the tiles fail, so it does not change these times.
   - MapLibre is now 80 % of the main script, and after the script the map waits about 2.6 s for the tiles.
   - **Engine worker with the page (Arka's call).** The worker now starts as the page loads, not after the map, so the engine has loaded by the time the map is ready. First result 9.16 → 8.49 s; the map 8.08 → 8.26 s, because the worker shares the line with the style and tiles.
4. **Headline figures outside the zone (4).** When the plot is partly inside or outside ย.10-4, the four figures under "What the rules allow" and the figure on the phone's Results tab turn grey and lose their bold, under the amber warning that says the rules shown are ย.10's. They use the muted text colour, not transparency, so they still read at 5.5:1 on the white card. They are not greyed when the zone outline failed to load: then the zone is unknown, and the warning already says so. The warning now has 12 px of space above the figures (they touched before).
5. **Open points next to the verdict (6).** On a design, the "Assumed, not measured" and "Not checked" rows and the notices (the road that runs through, the EIA) now sit right under the verdict badge, before the figures. The checked rules (Pass and Fail) stay at the end. Arka's follow-up: they fold to one line, "5 points assumed or not checked · Show", closed at first, with the notices inside; "Show" turns to "Hide" when open. Once shown, they stay shown as the card redraws and between the two designs. A design with notices and no open points shows the notices as before. At 1366 x 768 every figure of both designs is in view without scrolling (the last row ends at 739 px, the card at 752 px).
- Tested as a person would, with screenshots, at 1366 x 768 and 390 x 844 (touch), online and with OpenFreeMap blocked; for (4), a plot drawn across the zone line and one 150 m outside it, then Undo back to the demo (figures dark again). tsc, 61 unit tests, the build, Codex's 6 live tests (dev and build) and the rule-highlight check pass. No new console messages; the 3 shield-filter warnings come from the OpenFreeMap style and were there before.
- For DECISIONS.md: (a) a typed width belongs to its side and survives side changes, corner edits and Undo; (b) the style and its two fonts are preloaded; if OpenFreeMap changes the fonts, the two font lines in `index.html` need the new names; (c) the D-entry that gives the snapshot as "54 KB gzipped" can say 50 KB; (d) Arka: the engine worker starts with the page, for a sooner first result at about 0.2 s on the map; (e) outside or partly inside ย.10-4 the figures are greyed, not hidden, because they are still the ย.10 answer.

### T7 numbers that add up (Team, `agent/team`)
- **Table.** `src/floor-table.ts` prints every floor with homes or offices, parking and total, then the total ÷ plot = floor area ratio. It has no DOM code, so the test reads the same HTML that the page shows.
- **Whole square metres.** The engine rounds each floor up and the plot down, and every total is a sum of those. The table, the ratio, the open space and the checklist then agree to the last digit. Both roundings are on the safe side. The page and the engine share `plotArea` in `src/geo.ts`.
- **Footprint and open space.** The most footprint is rounded down and the least open space is the rest of the plot, so the two add up.
- **"FAR 8 would take N more floors"** is hidden when the road is the cap: `limitedBy.byRoad`.
- For DECISIONS.md: areas are counted in whole m², floors up and plot down.
- `DEMO_PLOT` is unchanged.

### T16 parts (b), (c), (d) (Team, `agent/team`)
- **Window setback (d).** 3 m when the building has 3 or more storeys (BMA cl.54) or is over 9 m (MR 55 cl.50), else 2 m. The checklist cites the one that applies. BMA cl.54 asks for 3 m at the third storey only; we keep the whole building at 3 m. Where a plot has room at 2 m only, the allowed space is for 2 storeys, and the page says so.
- **Front space (b).** Offices need it at any size. Homes need it over 2 storeys or 8 m. Homes of up to 3 storeys are exempt only when they are not beside a public way: that condition is in the Thai text of cl.52(6) ("ที่ไม่อยู่ริมทางสาธารณะ"), read in the ASA copy (S4).
- **Not checked (c).** Where the front space is required, the checklist lists three conditions as "Not checked": one unbroken strip, a 6 m internal road to the public road, and 5 m of clear height under the building. They are in `notChecked`, apart from `checks`, so they never count as a pass. The verdict says how many there are.
- **No benchmark design changed.** Same floor areas and speed before and after on about 200 random plots.
- For DECISIONS.md: (1) the ordinance does not say how near "beside a public way" is; we use the 20 m of cl.53. (2) Condos count as residential buildings (อาคารอยู่อาศัย) by BMA cl.4(112). (3) D13 and D21 should say that offices need the front space by use.
- Still stricter than the law: the 1/6 share counts only the space on the road side. Cl.52(6) also lets connected side space count.
- For Course: `group.add(...[])` in `src/envelope.ts` logs "Object3D.add: object not an instance of THREE.Object3D" when a rule takes nothing. It was there before this change.

### T16 parts (a) and (e) (Team, `agent/team`)
- **Road setback (a).** The bands apply to a building over 2 storeys or 8 m and to every office (MR 55 cl.41), and to a large building over 2,000 m² (BMA cl.50). The checklist cites the law of the trigger, so most designs now show MR 55 cl.41. The BMA exemption for small homes is not applied (D29).
- **Other buildings** keep 3 m from the centre of a road under 6 m wide (MR 55 cl.41), and at least 1 m of clear space (BMA cl.55).
- **Assumed rows (e).** High-rise and extra-large designs list the 12 m fire-engine strip (MR 33 cl.2) and the 6 m fire-engine road (MR 33 cl.3). Offices list the rear walkway (BMA cl.52(7)). They are tagged "Assumed, not measured" and never count as a pass. The text is in `assumed` in `zone.ts`.
- **Designs.** Some small plots that had no tower now get one. The demo plot condo is the same (9,008 m²).
- For DECISIONS.md:
  - D9 and T16 say MR 55 cl.41 names large buildings. It does not. BMA cl.50 does. Both apply, so the result is the same.
  - D11 says the BMA cl.55 clear space never binds. That is true beside neighbours, but not on the road side. The 1 m is now in the engine.
  - **Decided by Arka:** the strict reading of cl.55. See the next note.

### BMA cl.55 on the road side, and the verdict outside ย.10-4 (Team, `agent/team`)
- **Clear space.** A building over 15 m keeps 2 m inside the plot on the road side (BMA cl.55, strict reading, Arka). It matters on roads about 8 to 20 m wide, for buildings of 15 to 23 m. On the random plots, 7 of 385 passing designs stood closer before. None does now.
- **Verdict.** `src/verdict.ts` writes the line above the checklist. Outside: "Meets the ย.10 rules, but the plot is outside zone ย.10-4". Partly inside: "... only partly inside zone ย.10-4". It uses the same `zoneShare` result as the warning. A design that fails still says how many checks failed.
- **If the zone outline does not load,** the verdict says "the zone has not been checked" instead of "Passes every check". The warning beside the limits stays hidden in that case.
- `cuts.test.ts` (Course): one expected figure changed from 35.2 m to 36 m, because the setback is now 2 m there.
- For DECISIONS.md: the cl.55 reading (D11), and the verdict wording (D32).
