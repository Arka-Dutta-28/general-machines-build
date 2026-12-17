# Status

The lead updates this after each merge. Five lines, plain words. Newest on top.

## 2026-12-17 (agent/course take 7 merged; deployed)
1. Course re-recorded both demo videos and the GIF on the liberty basemap (take 7): narrated 98.6 s, silent 87.4 s.
2. The site's copies (`demo-voice.mp4`, `demo.mp4`) are refreshed to match `docs/`; the header and README links are unchanged.
3. Only a one-line timing fix in `scripts/video/narrate.py`; no app code changed. Tests: 61 pass, 0 fail.
4. Checked live: both videos play at their new lengths; the page loads with no console errors.
5. Next: write-up (T11, Arka); transcripts and submission.

## 2026-12-17 (agent/team T23 coloured map merged; deployed)
1. Works (T23, Arka's request, an exception to the freeze): the basemap is OpenFreeMap "liberty" (coloured) instead of "positron"; buildings shaded by height in five warm tones; a light from the south-south-west and a sky when tilted; shop, food and service icons hidden, transit kept.
2. If liberty does not load, positron is tried once, then the offline copy, as before.
3. Checked by the lead on the production build: online, with liberty blocked (positron) and with the map server blocked (offline copy): demo 13,888 m², no console errors. Live: desktop and phone. Tests: 61 pass, 0 fail.
4. Slow 4G (Team's run, median of 5): first result 9.76 s against 9.34 s for the old basemap on the same setup.
5. Next: Course re-records the demo videos on the new map; write-up (T11, Arka).

## 2026-12-17 (agent/course T22 narrated demo merged; deployed)
1. Narrated demo by Course: `docs/demo-voice.mp4` (98.6 s, 1920 x 1080, AAC audio, 11.5 MB), voiced locally with Kokoro-82M (`af_heart`), each sentence timed to its on-screen action. The scripts to remake it are in `scripts/video/`.
2. It is now the main video: the page header reads "Watch the narrated demo (99 s)" and links to it; README.md links it first.
3. `docs/demo.mp4` stays as the silent version (87 s, captions only), linked from README.md. The site serves both (`demo-voice.mp4`, `demo.mp4`), since GitHub's file page does not play video.
4. No app code changed; the freeze holds. Tests: 61 pass, 0 fail.
5. Next: write-up (T11, Arka); transcripts and submission.

## 2026-12-16 (agent/course T21 demo video merged; deployed)
1. Demo video by Course: `docs/demo.mp4` (87 s, 1920 x 1080, 9.4 MB) and `docs/demo-hook.gif` (first 8 s), recorded from the live site. No app code changed; the freeze holds.
2. GitHub's file page does not play the video, so the site serves a copy at `demo.mp4` (same file; git stores it once).
3. The page header links to it: "Watch the 90-second demo". README.md (new) links to it and shows the GIF.
4. Tests: 61 pass, 0 fail.
5. Next: write-up (T11, Arka); transcripts and submission.

## 2026-12-16 (agent/course T20 items 4 and 6 merged; deployed; feature freeze)
1. Works: the headline figures grey out when the plot is outside or partly inside ย.10-4 (item 4); a design's assumed and not-checked points and its notices sit right under the verdict, folded to one line ("2 points assumed or not checked · Show") (item 6); the engine worker starts with the page.
2. Checked on the production build, online and with OpenFreeMap blocked: demo 13,888 m², tower 9,008 m², outlined green badge, the fold line, no console errors. Tests: 61 pass, 0 fail.
3. Not doing, listed as limits in D16: T20 item 3 (flatter map while drawing), item 5 (footprint and open space in Compare), and the rest of T1 (airport height zones, BMA no-build areas).
4. **Feature freeze (Arka): bug fixes only from now.**
5. Next: write-up (T11, Arka); transcripts and submission.

## 2026-12-16 (agent/course T20 merged; deployed)
1. Works (Course, T20 items 1, 2, 7, the three Arka briefed): a typed width stays with its side; Undo, Ctrl/Cmd+Z and Backspace each remove exactly the last draft corner; three.js and the clipping code load after the map, the snapshot and zone file are smaller, and the basemap style and fonts preload.
2. Slow 4G (Chrome preset, Course's run, median of 5): map 9.31 → 8.08 s, first result 10.18 → 9.16 s. Main script 512 → 345 kB gzipped.
3. Checked by the lead on the production build, online and with OpenFreeMap blocked: demo 13,888 m², tower 9,008 m² with the outlined green badge, offline copy and 3D draw, no console errors. Tests: 61 pass, 0 fail.
4. Not started: T20 items 3–6, which the lead added from Codex's review (flatter map while drawing, dim headline figures outside the zone, footprint and open space in Compare, assumptions next to the verdict). Unassigned until Arka says.
5. Next: write-up (T11, Arka); rest of T1 (airport height zones, no-build areas).

## 2026-12-16 (agent/codex road widths and T18 retest merged; T19 done; deployed)
1. Road widths (Watthana district inventory, `research/road-widths.md`): Soi 31 is 12.50 m officially (D38); the demo's branch is not listed, so the demo keeps 12 m and the page says "Soi Prasan Mit is 12 m officially; this branch is not listed", with a link (D39).
2. Soi 31 office example: at the official 12.5 m an office can pass 10,000 m²; below 12 m it is capped. In numbers: 12,004 m² tower (58 m) at 12.5 m; 9,522 m² at 11 m with no station.
3. Demo plot unchanged: 1,736 m², 12 m, max 13,888 m², tower 9,008 m², slab 7,840 m², outlined green badges.
4. Tests: 61 pass, 0 fail (the Soi 31 test now also runs at 12.5 m). Codex's T18 retest: most points fixed, 6 of 6 live checks pass; first result on Slow 4G at a median 10.6 s.
5. Next: T20 (Course: the points still open after the retest, and Slow 4G load time); rest of T1; write-up (T11, Arka).

## 2026-12-16 (agent/course T18 merged; deployed)
1. Works (Course, T18, all 12 items): side numbers on the map; the right-of-way resets to a guess from the OSM road class on a new side (D8, D37); drawing disables the other plot controls and Undo removes the last corner (D36); the allowed space reads as a limit; D35 badges (solid green only with nothing open, outlined green "Passes the checked rules · N points not checked", amber for zone problems, red for failures); the zone line is shaded inside; a failed zone load says so; designs show their heights; "parking included" on every floor-area figure.
2. Demo plot unchanged at 12 m (labelled the demo's guess): 13,888 m² max, 93.4 m, tower 9,008 m² and slab 7,840 m², both now an outlined green badge (2 and 5 points not checked).
3. Tests: 61 pass, 0 fail. Course ran Codex's 6 live tests on its branch: all pass.
4. Waiting: Codex's official right-of-way for the demo street and Soi 31 (`research/road-widths.md`, T19); the lead then sets both and cites the source on the page.
5. Next: T19; rest of T1 (airport height zones, no-build areas); write-up (T11, Arka).

## 2026-12-16 (agent/team T17 and zone verdict, agent/course Compare designs and phone sheet, agent/codex usability retest merged; deployed)
1. Works: a building over 15 m keeps 2 m clear inside the plot on the road side (Team, D34); the verdict is amber when the plot is outside or partly inside ย.10-4, or the zone has not been checked (Team, D32); both designs side by side with "Show in 3D" (Course); on a phone the cards are a sheet at the foot with Plot and Results tabs (Course).
2. Merge: Course's compare table had its own verdict; it now uses Team's, so both views give the same amber or green line.
3. Tests: 61 pass, 0 fail, including Team's verdict test and Course's test that the 3D draws with no three.js error.
4. Demo plot unchanged: 1,736 m², max 13,888 m², tower 9,008 m², slab 7,840 m², green verdict, no zone warning.
5. Next: T18 (Course: the usability points still open after Codex's retest); rest of T1 (airport height zones, no-build areas); write-up (T11, Arka).

## 2026-12-16 (agent/course onboarding, agent/team T16 a and e, agent/codex usability review merged; deployed)
1. Works: numbered steps, a banner for each map mode with Cancel, undo, and a first-visit guide (Course, D33); road-setback bands only for the buildings the law names, and "Assumed, not measured" rows for fire access and the rear walkway (Team, T16 done). Demo plot unchanged: 13,888 m² max, tower 9,008 m², slab 7,840 m², no zone warning.
2. Decided: D33 (plot locked unless Edit corners is on; a new plot opens in edit mode; picking the road side is not an undo step; the guide shows once per browser). D34 (Arka: over 15 m, 2 m of clear space inside the plot on the road side, BMA cl.55 strict); not in the engine yet, T17 (Team). D9 and D11 corrected on Team's note.
3. Tests: 55 pass, 0 fail. Codex's six live checks passed on 80c614e.
4. Codex's usability review (`research/usability-review.md`, on 80c614e, before the onboarding) still has open points: a partly-outside plot shows full-plot figures and a green verdict beside the warning; a green "Passes every check" also when points are not checked; the road width stays 12 m when the side changes; designs can only be compared one at a time; on a phone the results sit below the fold with no jump. Cancel, undo and the drawing hints are now covered by Course's onboarding.
5. Next: T17 (Team); the open usability points above; the rest of T1 (airport height zones, no-build areas); write-up (T11, Arka).

## 2026-12-16 (agent/course D27 update, agent/team T16 b–d, agent/codex ย.10-4 trace merged; zone warning wired; deployed)
1. Works: the ย.10-4 outline shows faintly on the map, and a drawn plot outside it, or only partly inside, gets a warning that the rules shown are for ย.10 (D32; checked online and offline on the production build). Course: a fifth rule row (a high-rise not allowed on this road) and open space drawn as a ground strip (D27). Team: window setback by storeys, front space by use, and its three unmeasured conditions listed as "Not checked" (T16 b–d, D31).
2. Demo plot (1,736 m², side 1, 12 m, condo): unchanged at max floor area 13,888 m², allowed space 93.4 m, tower on podium 9,008 m² (FAR 5.19), slab 7,840 m² (FAR 4.52), no zone warning.
3. Tests: 53 pass, 0 fail, including the new zone test (demo and Soi 31 inside, Soi 12 outside, a plot astride Sukhumvit partly inside).
4. Next: T16 (a) road-setback trigger and (e) "assumed" rows (Team); T1 rest (airport height zones, no-build areas); mobile pass (T10); write-up (T11, Arka).
5. Weak: the zone trace is map-level accurate, so plots within a few metres of the line can be misjudged; other Y.10 areas are not traced.

## 2026-12-16 (new demo plot in ย.10-4; agent/course T6, agent/team T7, agent/codex zone check merged; deployed)
1. Demo plot moved to ย.10-4 (BMA sheet 1039, Watthana); the Soi 12 plot was in พ.5-4 commercial (Codex, D17). New default: 1,736 m², 4 corners, side 1 on the soi, 12 m right-of-way (a guess), condo. Max floor area 13,888 m², allowed space up to 93.4 m, max footprint 1,180 m², min open space 556 m². Tower on podium 9,008 m² (FAR 5.19, 36.4 m), slab 7,840 m² (FAR 4.52, 64 m); both pass, both stop at the road-width height limit (cl.49).
2. Works: each rule's part of the allowed space lights in 3D on hover or tap, with the true slope (Course, T6, D27); a floor table whose totals match the ratio and checklist to the m² (Team, T7, D28); the page says "Demo plot checked against BMA sheet 1039, ย.10-4."
3. Offline copy re-centred on the new plot (997 buildings, 440 roads, 54 KB gzipped; also covers Soi 31). Checked on the production build with OpenFreeMap blocked: same numbers, neighbours drawn, no errors.
4. Tests: 48 pass, 0 fail, including Codex's Soi 31 fixture. Next: T1 (trace Y.10 so drawn plots are checked too), T9 (Gazette spot-check), mobile pass (T10), write-up (T11, Arka).
5. Weak: the zone check covers the two demo plots only; a plot drawn elsewhere still gets Y.10 rules without a check.

## 2026-12-16 (Soi 31 numbers after T5; Codex's office cautions recorded)
1. Soi 31 office demo (fixture `src/engine/fixtures/soi31.ts` on agent/codex), tower on podium: **9,521 m²** at 11 m with no station (stops under the 10,000 m² condition), **12,002 m²** with the station box ticked, **12,002 m²** on a 12 m road. Before T5 these were 8,753 / 10,450 / 10,450 m².
2. Cause, checked by swapping files: all of the change is in T5's `concepts.ts`; the T14 envelope changes alone give the old numbers. Not the lower-tower rule: the new search places a slimmer tower further from the road (11 floors of 640 m², 51 m, where it was 8 floors of 784 m², 39 m). The 3 % lower-tower rule then trims it from 9,649 m² at 63 m to 9,521 m² at 51 m. So the entry below that says T5 made towers "wider and lower" is not true on this plot.
3. Rules: Codex's three office cautions are now known limits in D19 (outdoor operating area; the rest of cl.36(2)) and D22 (the cl.84(16) sum, which only matters for mixed use).
4. Waiting: Codex found the Soi 12 default plot is in พ.5-4 (commercial), not ย.10 (`research/zone-check.md`, agent/codex, not merged). The ย.10-4 replacement becomes the default, with D17, the errors list and the "sheet 1039" line on the page, once Codex confirms its distance from Sukhumvit.
5. Weak: until then the default plot shows Y.10 rules on a plot that is not in Y.10.

## 2026-12-16 (agent/course T15 and T7, agent/team T14 and T5, agent/codex office check merged; deployed)
1. Works: the answer has its own card with a map key and a loading state (Course); the plot closes only on its first corner or Finish, and the map goes offline when OpenFreeMap's TileJSON fails (T15); the stated maximum is capped by road access, with the reason shown (T14); towers come out wider and lower (T5).
2. Tests: 42 pass, 0 fail, 0 to-do. The huge-plot test passes now that T14 is in. Codex's live tests 3 and 6 (T15) passed on Course's branch.
3. Rules: Codex's independent office check is in `research/codex-office-check.md`. It agrees with D19 to D23 and adds three cautions not yet in DECISIONS.md: operating area includes outdoor work areas; a 12 m width alone leaves the other cl.36 conditions unchecked; cl.84(16) takes the larger of 1 space per 120 m² and the summed use counts.
4. Next: Codex re-runs `tests/live-break-it.mjs` against the live site; T1 (trace Y.10), T5 (closer to FAR 8), T9 (Gazette spot-check), mobile check (T10), write-up (T11, Arka).
5. Weak: neither the demo plot nor the Soi 31 office example is checked against the Y.10 map; the station input is the user's word.

## 2026-12-16 (agent/team T12 and agent/codex break-it tests merged, T13 done; deployed)
1. Works: Office is on the menu with its own rules (D19 to D23); a "platform within 500 m (assumed)" tick box lifts the 10,000 m² office cap; heights never round up across a threshold (22.99 m reads 22.9 m); each design names the rule that stops it short of FAR 8; one lng/lat-to-metres conversion.
2. Tests: 38 pass, 1 known failure marked todo (T14, huge-plot maximum ignores the 30,000 m² cap). Codex's browser checks are opt-in in `tests/live-break-it.mjs`.
3. Assigned: T14 to Team (30,000 m² cap in the reported maximum; also, when the 10,000 m² office cap binds, "Stops at" should name it, not the height rule). T15 to Course (polygon closes early near the first corner; offline fallback misses a blocked `/planet` request).
4. Next: T14, T15, T5 (designs that use more of FAR 8), T1 (trace Y.10), T7 polish, mobile check (T10).
5. Weak: neither the demo plot nor the Soi 31 office example is checked against the Y.10 map; the station input is the user's word.

## 2026-12-16 (agent/course, agent/team and agent/codex merged; deployed)
1. Works: the map now falls back to an offline OSM copy of the demo area when the tile server is down (checked on the production build with the server blocked), the road side can be tapped on the map, plots edit on touch screens, the 3D follows a drag, and each design says which rule stops it short of FAR 8.
2. Tests: 34 pass, including Codex's nine hard-plot tests; the slim-plot bug Codex found (55 x 11 m plot, empty envelope) is fixed by Team.
3. Rules: Codex's checks of the office entries are in DECISIONS.md (office counts as a commercial building, a 6 m front space for 3-storey buildings, office EIA, 300 m² parking trigger). Course's decisions are renumbered D24 to D26.
4. Next: T12 (office in the engine, one lng/lat-to-metres conversion, the 6 m front-space tier), then T13 (show office and the binding rule's clause), T1 (trace Y.10), T5 (designs that use more of FAR 8).
5. Weak: office is still refused on the page; the demo plot and the office example plot are not yet checked against the Y.10 map.

## 2026-12-16 (agent/course and agent/team merged, engine wired, deployed)
1. Works: draw any plot on a 3D Bangkok map, mark the road side and width, and see the allowed space and two designs, each with a pass/fail checklist naming its clause. Updates live while dragging.
2. The engine runs in a background worker, so dragging stays smooth even on odd plots.
3. Weak: designs stop well short of the allowed floor area (FAR 4.6 and 3.8 of 8 on the demo plot). The demo plot is not yet checked against the real Y.10 map.
4. Next: T1 (trace Y.10, move the demo plot), T5 (designs that use the allowed floor area), T3 tests, then polish.
5. Open for Arka: three.js or map extrusions for the 3D (Course note in TASKS.md); office and hotel are refused until researched.

## 2026-12-16 (D11 corrected after Codex review)
1. Works: still research only; no code yet.
2. Fixed: window setback for a building over 9 m and under 23 m is 3 m on every floor, not 2 m below 9 m. Codex caught it (MR 55 cl.50(2)). D11 updated.
3. Effect: on a narrow-road plot the envelope no longer steps in at 9 m; the side setback depends on the design's height class (2 m, 3 m or 6 m).
4. Next: T2 rules engine and T4 map shell; T3 tests should include a 9–23 m case with a ground-floor opening at 2.5 m (must fail).
5. Risk unchanged: national rules read from consolidations; T9 checks the Gazette.

## 2026-12-16 (after the research merge, e778dcf and follow-up)
1. Works: nothing runs yet. The rules for a condo in zone Y.10 are researched from primary text and recorded with clauses in DECISIONS.md.
2. Checked on Arka's questions: MR 33's 18 m is the road's right-of-way (frontage stays 12 m), the road setback line is the centreline under 10 m and the road boundary from 10 m up, the plan adds no extra condo condition in Y.10, and the window setbacks (2 m / 3 m) are now in D11.
3. Open: no zone boundary data yet (BMA map server blocked from India). T1 traces it by hand.
4. Next: T2 (rules engine) and T4 (map shell) in parallel, then T3 tests from DECISIONS.md.
5. Risk: the national rules were read from the architects' association's consolidations, not the Gazette. T9 spot-checks them.
