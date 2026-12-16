# Decisions

Every call made without an answer from General Machines. Format: what we assumed, why, source.
Status: **Arka** = Arka chose between options; **Lead** = lead session's call, open to override.

## Sources read (primary text, clause by clause)

| ID | Document | Copy read | Notes |
|---|---|---|---|
| S1 | Ministerial Regulation enforcing the Bangkok Comprehensive Plan B.E. 2556 (2013). Royal Gazette vol. 130, part 41 ก, 16 May 2013 | Gazette scan mirrored by the Association of Siamese Architects (ASA): https://download.asa.or.th/03media/04law/cpa/mr56-bma.pdf | Primary text. 46 pages. |
| S2 | Ministerial Regulation No. 55 (B.E. 2543, 2000) under the Building Control Act 1979, consolidated to amendment No. 68 (2020) | ASA consolidated copy: https://download.asa.or.th/03media/04law/cba/mr/mr43-55-upd68.pdf | Consolidation, with each amendment footnoted to its Gazette issue. |
| S3 | Ministerial Regulation No. 33 (B.E. 2535, 1992), consolidated to amendment No. 69 (2021) | ASA consolidated copy: https://download.asa.or.th/03media/04law/cba/mr/mr35-33-upd69.pdf | Same. |
| S4 | Bangkok Metropolitan Administration (BMA) Ordinance on Building Control B.E. 2544 (2001). Gazette vol. 118, special part 75 ง, 3 Aug 2001 | ASA copy: https://download.asa.or.th/03media/04law/cba/bb/bb44-03.pdf | The BMA's own copy (webportal.bangkok.go.th, Legis_Building_2544.pdf) served an HTML page, not the PDF. |
| S5 | Status of the 4th-revision draft Bangkok plan | https://plan4bangkok.com/process/ , https://www.thansettakij.com/real-estate/650682 | Secondary (project site and press). Used only for "is the 2013 plan still in force". |
| S7 | Building Control Act B.E. 2522 (1979), as amended to No. 5 (2015), ss.8–10 | Council of State consolidation mirrored by Mahidol University: https://www.si.mahidol.ac.th/Th/research-academics/research/division_3/biosafety/doc/law/63%20พระราชบัญญัติควบคุมอาคาร%20พ.ศ.2522.pdf | Consolidation. Used for which of a ministerial regulation and a local ordinance governs (D29). |
| S8 | Royal Gazette originals of MR 33 (1992), MR 50 (1997), MR 55 (2000), MR 68 (2020) and the BMA ordinance (2001), read by Codex for T9 | Links per clause in `research/gazette-check.md` | Primary text (D30). |
| S6 | EIA trigger for condominiums | ONEP (environment office) page: https://www.onep.go.th/eia/ | An official agency page, but not the Gazette notification. Informational row only. |

The ASA copies are not the Royal Gazette itself. ASA is the professional body for architects, and its consolidations are what Thai practitioners use. Codex spot-checked the numbers that drive the envelope against the Gazette originals (T9, done; D30).

## D1. Plan version: 2013 plan in force. Arka.
- The 2013 plan (S1) still governs. The 4th-revision draft finished its 90-day objection period on 9 Nov 2026. Press reports expect it to take effect in 2027 (S5).
- Why: a developer's feasibility check has to use the law in force today. The tool and the write-up will say that a new plan is pending and could change FAR.

## D2. Zone: ย.10 (Y.10), brown, high-density residential. Arka.
- S1 cl.7(3)(c): Y.10 serves housing in the inner city next to the central business district and mass transit. The plan maps 13 areas as Y.10-1 to Y.10-13.
- Why: a condo is the use this zone is meant for. FAR 8 is the highest residential FAR, so the high-rise rules (D6) actually bind.
- In S1 cl.17, Y.10 does not list condominiums or residential buildings among its restricted uses. So for a condo, the plan adds no road-width condition beyond the national rules.

## D3. Density rules for Y.10 (S1 cl.17, final paragraph)
| Rule | Value | Clause |
|---|---|---|
| FAR (floor area ratio: total floor area of all buildings ÷ plot area) | ≤ 8 : 1 | cl.17 (1) |
| OSR (open space, uncovered, ÷ total floor area of all buildings) | ≥ 4 % | cl.17 (2) |
| Permeable planted area | ≥ 50 % of the open space | cl.17 (2) |
| Definitions of FAR and OSR | as above | cl.4 |
- MR 33 cl.5 (S3) also caps FAR at 10 : 1 for high-rise and extra-large buildings. The plan's 8 : 1 is stricter, so 8 binds.

## D4. FAR bonus: left out of version 1. Lead.
- S1 cl.51–57 allow up to +20 % FAR in total. The routes are: affordable housing (cl.52), public open space (cl.53), public parking near rail (cl.54), water retention (cl.55: +5 % per 1 m³ of storage per 50 m² of land), and green-building certification (cl.56). The total cap is cl.57.
- Why: each bonus depends on a design commitment the tool can't verify. The tool will name the bonuses and their caps but will not apply them. The water-retention bonus is the easiest to add later, because it is pure arithmetic.

## D5. Parking floor area counts toward FAR. Lead.
- S1 cl.4 defines FAR over "total floor area of all floors of all buildings" and excludes nothing. Cl.54 exempts only parking added for the public, which implies ordinary parking counts.
- Why: this reading follows the text. It is also the conservative one: if it is wrong, the tool understates what can be built rather than overstating it.

## D6. Building classes (thresholds that switch rules on)
| Class | Threshold | Source |
|---|---|---|
| High-rise building (อาคารสูง) | height ≥ 23 m, measured from ground to roof deck | MR 33 cl.1 (S3) |
| Extra-large building (อาคารขนาดใหญ่พิเศษ) | ≥ 10,000 m² on one floor or in total | MR 33 cl.1; BMA Ord. cl.4(102) (S4) |
| Large building (อาคารขนาดใหญ่) | > 2,000 m² in total, or height ≥ 15 m with > 1,000 m² | MR 55 cl.1 (S2); BMA Ord. cl.4(101) |
| Condominium / residential building (อาคารอยู่อาศัยรวม) | residential building for several families, each in a separate unit | MR 55 cl.1 |

## D7. Road and frontage for high-rise or extra-large buildings (MR 33 cl.2, S3)
- Total floor area ≤ 30,000 m²: one plot side ≥ 12 m must face a public road with right-of-way ≥ 10 m, and that road must connect through to another road ≥ 10 m wide.
- Total floor area > 30,000 m²: the same, but the right-of-way must be ≥ 18 m.
- The frontage strip must be ≥ 12 m wide all the way to the building and kept clear for fire engines.
- Consequence for the tool: if the road's right-of-way is < 10 m, or the frontage is < 12 m, the design must stay below 23 m and below 10,000 m². This is a hard cap, and the tool will show the reason for it.
- An AI search summary claimed the ASA copy gives 10 m for buildings over 30,000 m². The primary text says 18 m. We use the primary text.
- **Checked on Arka's question: what is the 18 m?** It is the road's right-of-way. Clause 2, second paragraph, reads "ด้านหนึ่งด้านใดของที่ดินนั้นยาวไม่น้อยกว่า 12.00 เมตร ติดถนนสาธารณะที่มีเขตทางกว้างไม่น้อยกว่า 18.00 เมตร": one plot side at least 12 m long, facing a public road whose right-of-way (เขตทาง) is at least 18 m. So the frontage stays 12 m in both cases, and only the road's right-of-way changes, from 10 m to 18 m.
- Engine rule: let F be the length of the road edge the user picked, W the right-of-way and A the total floor area. High-rise or extra-large is allowed only if F ≥ 12 and W ≥ 10 (A ≤ 30,000), or F ≥ 12 and W ≥ 18 (A > 30,000). With 10 ≤ W < 18, total floor area is also capped at 30,000 m².
- Not modelled: the condition that the road connects through to another road of the same width. The user has to confirm it, and the checklist shows it as "assumed".
- **Reconciled with Codex's Gazette audit (D30).** The 1992 original of cl.2 set a different test above 30,000 m²: an 18 m right-of-way for at least half the road's length, or for at least 500 m from the building. MR 50 cl.5 (Gazette vol. 114, part 67 ก, 11 Nov 1997, p.58) replaced it with the text above: an 18 m right-of-way running continuously to another public road at least 18 m wide. MR 50 also added the clear 12 m fire-engine access strip from the frontage to the building. The half-length and 500 m tests are no longer law, so the engine keeps the amended rule and nothing changes. The road connection and the 12 m strip stay "assumed" on the checklist; neither is measured.

## D7a. The 2013 plan adds no road or size condition for condos in Y.10. Checked on Arka's question.
- We searched the whole plan text (S1) for อาคารอยู่อาศัยรวม (residential building), อาคารชุด (condominium), อาคารขนาดใหญ่ (large building) and อาคารสูง (high-rise). There are 21 hits, and none falls inside cl.15–17, the clauses for Y.8, Y.9 and Y.10.
- Other zones do restrict condos. Y.7, cl.14(11), bars condos over 10,000 m² unless they front a road of 30 m or more, or stand within 500 m of a mass-transit station. P.1 to P.3 bar condos over 5,000 m² on similar terms. The rule stops at Y.7, so the brown zones were deliberately left free of it.
- Cl.36 (frontage of 12–30 m, connection, distance from the road) applies only to the exceptions in each zone's list. In Y.10 no exception concerns condos, so cl.36 does not apply to them.
- What the plan does add, via cl.36 last paragraph and cl.44–45: where a planned road (ก or ข line) widens an existing road, the widening line counts as the road boundary. That is already covered in D8.
- Result: in Y.10 the envelope depends only on the building rules (D7, D9–D13) and FAR/OSR (D3).

## D8. Road width means right-of-way (เขตทาง). The user enters it. Lead.
- S1 and S3 measure roads by right-of-way. S2 and S4 say "road width". We read both as right-of-way, measured between the land boundaries on either side, not the paved carriageway. BMA cl.5(4) defines it so and counts footways, planting strips and ditches in it. (Corrected after Codex's audit: an earlier version said "kerb line to kerb line", which is wrong.)
- S1 cl.36 says that where the plan marks a road to be widened (lines ก and ข), the widening line counts as the road boundary for building setbacks. The tool takes the right-of-way as an input. OSM rarely records it, so the default is a guess from the road class, and the guess is labelled.
- The user picks which plot edge faces the road.
- **Class-to-width guesses (T18, Course).** When the road side changes, or a new plot gets its first side, the width resets to a guess from the class of the nearest mapped road within 60 m of that side's midpoint (tiles' `class`, the offline snapshot's `highway`; `_link` counts as its road). The input shows a "guess" tag and names the class until the user types a value. Picking the side already chosen keeps a typed width. The guesses are kept low, because a guess too wide would overstate what may be built:

  | OSM class | Guess |
  |---|---|
  | motorway, trunk | 40 m |
  | primary | 30 m |
  | secondary | 20 m |
  | tertiary | 12 m |
  | minor, residential, unclassified, living_street, road | 8 m |
  | service | 6 m |
  | no mapped road within 60 m | 8 m |

  - Below 10 m a high-rise is not allowed (D7), so on a soi the guess shows the 23 m cap until the user enters a wider right-of-way. The demo plot keeps its 12 m, labelled as the demo's guess.

## D9. Setback from the road (BMA Ord. cl.50, S4, and MR 55 cl.41, S2: the same bands, different coverage, see D29)
Applies to buildings over 2 storeys or over 8 m and to commercial buildings, offices included (MR 55 cl.41), and to large buildings (BMA cl.50 only; MR 55 cl.41 does not name them, corrected on Team's T16 note). Both apply, so the union binds:
| Road right-of-way W | Setback |
|---|---|
| W < 10 m | 6 m from the road centreline, so (6 − W/2) m from the plot's road edge |
| 10 m ≤ W ≤ 20 m | W/10 from the road edge |
| W > 20 m | 2 m from the road edge |
- Both apply inside Bangkok. The band values match, but the two clauses do not cover the same buildings: BMA cl.50 exempts small residential buildings, and MR 55 cl.41 does not. D29 settles which governs. (An earlier version said the choice made no difference. Codex's audit showed that was too broad.)
- **Checked on Arka's question: which line do we offset from?** The text names the line in each case:
  - W < 10 m: "ห่างจากกึ่งกลางถนนสาธารณะอย่างน้อย 6 เมตร", 6 m from the **road centreline**.
  - 10 m ≤ W ≤ 20 m: "ห่างจากเขตถนนสาธารณะอย่างน้อย 1 ใน 10 ของความกว้าง", W/10 from the **road boundary**.
  - W > 20 m: "ห่างจากเขตถนนสาธารณะอย่างน้อย 2 เมตร", 2 m from the **road boundary**.
  - Exactly 10 m and exactly 20 m both fall in the middle case: "ตั้งแต่ 10 เมตรขึ้นไป แต่ไม่เกิน 20 เมตร", from 10 m up to and including 20 m.
- Engine rule, offsetting from the plot's road edge, which we treat as the road boundary: s = max(0, 6 − W/2) if W < 10; s = W/10 if 10 ≤ W ≤ 20; s = 2 if W > 20. A 3 m floor from the centreline applies to every building when W < 6 m (cl.50 para 1), and the 6 m rule already covers it.
- Assumption: the centreline is W/2 from the plot's road edge, so the road is symmetric about its boundary lines. It holds when the user's W is the full right-of-way and the plot edge is the boundary. If a widening line applies (D8), the user should enter the widened W.
- The rule binds a condo once it exceeds 2 storeys or 8 m, or is a large building, or has a listed use such as a commercial building (MR 55 cl.41). BMA cl.50 para 2 exempts residential buildings of at most 3 storeys or 10 m with at most 1,000 m²; that exemption is not applied (D29).
- Interaction with D11: for a high-rise, MR 33 cl.4 needs 6 m from the public road. The engine applies max(cl.50 setback, 6 m) on the road edge.

## D10. Height limited by road width (BMA Ord. cl.49 para 1; MR 55 cl.44)
- Building height at any point ≤ 2 × the horizontal distance from that point to the far side of the nearest public road. With right-of-way W and a point d metres inside the plot's road edge, the height there is ≤ 2 × (W + d).
- This is a sloped plane rising away from the road, not a single number. The engine computes the envelope as a stack of slices, each under the plane, and the tool draws the plane itself as a slope (D18).
- Height is measured from the road or ground level to the highest part of the building (MR 55 cl.44 para 2). Rooftop structures that are themselves "buildings" are excluded (cl.44 para 3, added by MR 68).
- Not modelled: the 80 m road exception (BMA cl.49 para 2), the two-road rule (MR 55 cl.45) and the corner rule (cl.46). Version 1 assumes one frontage road. The tool will say so.

## D11. Distance to boundaries
| Rule | Value | Source |
|---|---|---|
| High-rise or extra-large: outermost part, above and below ground | ≥ 6 m from neighbours' land and from the public road | MR 33 cl.4 as replaced by MR 50 cl.7 (1997); the 1992 original said 5 m, to floors and walls |
| High-rise or extra-large: fire-access road round the building | carriageway ≥ 6 m, unroofed | MR 33 cl.3 as replaced by MR 50 cl.6 (it may lie inside the 6 m setback; the setback alone does not prove the road is usable) |
| Openings, doors, vents or balcony edges facing private land, storey 2 and below or up to 9 m | ≥ 2 m from the boundary | BMA Ord. cl.54 |
| The same, storey 3 and above or above 9 m | ≥ 3 m from the boundary | BMA Ord. cl.54 |
| Walls or balconies with openings, building up to 9 m | ≥ 2 m | MR 55 cl.50(1) |
| The same, building above 9 m and below 23 m | ≥ 3 m | MR 55 cl.50(2) |
| A wall closer than that | must be solid, ≥ 0.5 m from the boundary, with a solid wall at least 1.80 m high along that side of the roof deck; on the boundary only with the neighbour's written consent and building ≤ 15 m | MR 55 cl.50 para 2 (1.80 m added after Codex's audit, D30) |
| Clear space all round, building up to 15 m | ≥ 1 m | BMA Ord. cl.55 para 1 |
| Clear space all round, building above 15 m | ≥ 2 m | BMA Ord. cl.55 para 2 |

**Checked on Arka's question: are the window setbacks for buildings under 23 m in the table?** They are now. The earlier version listed only the 3 m and 2 m figures. The two sources differ on what triggers the 3 m: BMA cl.54 tests the *storey or height of the opening* ("ชั้น 3 ขึ้นไปหรือสูงเกิน 9 เมตร"), while MR 55 cl.50 tests the *height of the building*. The numbers agree.

**Correction, caught by Codex in review.** The first version of this rule stepped the setback: 2 m for the parts up to 9 m, 3 m above. That followed BMA cl.54, which tests the storey of each opening. MR 55 cl.50(2) reads "อาคารที่มีความสูงเกิน 9 เมตร แต่ไม่ถึง 23 เมตร ผนังหรือระเบียงต้องอยู่ห่างเขตที่ดินไม่น้อยกว่า 3 เมตร": for a *building* over 9 m and under 23 m, every wall with openings and every balcony stands at least 3 m from the boundary. That includes the ground floor. Nothing in the clause limits it to the upper parts. Both rules apply, so the stricter one binds, and the step goes away.

Engine rule for non-road edges, set by the design's total height H:
- H ≥ 23 m (high-rise) or total floor area ≥ 10,000 m² (extra-large): 6 m at every height (MR 33 cl.4).
- 9 m < H < 23 m: 3 m at every height (MR 55 cl.50(2), stricter than BMA cl.54).
- H ≤ 9 m: 2 m (MR 55 cl.50(1) and BMA cl.54 agree).
- So the setback is a function of the design's height class, not of the height of each slice. The engine must choose the class first, then cut the envelope. Where a class change moves the setback (9 m, 23 m), the checklist names the threshold.
- Our designs assume windows or balconies on every side, the normal case for condos. The solid-wall option (0.5 m, or on the boundary with consent) is not offered. The checklist names it as a way to gain floor area that an architect could pursue.
- The 1 m and 2 m clear-space rules (cl.55) are always smaller than the window setbacks above, so they never bind beside neighbours. On the road side they can bind, because the road bands can give less (Team, T16): the 1 m is in the engine for buildings no band covers, and the 2 m above 15 m is D34.

## D12. Open space: check all four rules, strictest binds. Arka.
| Rule | Requirement | Base |
|---|---|---|
| Plan, Y.10 (S1 cl.17) | ≥ 4 % of total floor area, half of it permeable | floor area |
| MR 33 cl.6 (high-rise or extra-large residential) | ≥ 30 % of the plot | plot |
| BMA Ord. cl.52(1) (residential) | ≥ 30 % of the plot | plot |
| MR 55 cl.33(1) (residential) | ≥ 30 % of the largest floor | floor plate |
- Why: the rules use different bases, and their legal precedence inside Bangkok is not clear from the texts. Taking the maximum is safe under every reading. At FAR 8 the plan's rule alone needs 32 % of the plot, so it usually binds.
- Every rule appears as its own row on the checklist.

## D13. 12 m front open space: check the cl.53 exemption. Arka.
- BMA Ord. cl.52(6): a building over 2 storeys or over 8 m needs a clear front space ≥ 6 m; over 3 storeys, ≥ 12 m. Residential buildings of up to 3 storeys that are not on a public road are exempt. *(The 6 m tier was missing until Codex's check, 2026-12-16.)* That space must run continuously for at least 1/6 of the building's perimeter and connect to a 6 m internal road.
- Cl.53 exempts a building on a public road if its road-facing side is longer than 1/8 of the building's perimeter and lies within 20 m of the road.
- The tool runs the cl.53 test on each design. If the design passes, it needs no front space. If it fails, the 6 m or 12 m space is required, by storeys. Engine: both tiers are in `zone.ts` (T16 b). Offices need the front space by use, at any size (D21, D31). The checklist shows which case applied, and lists the continuity, the 6 m internal road and the 5 m clear height as "Not checked" (T16 c).

## D14. Parking (BMA Ord. cl.83–85, S4). Checklist and floor area only.
- Condo with units ≥ 60 m²: 1 space per unit (cl.84(3)). Large building: 1 space per 120 m² of floor area (cl.84(16)). Use whichever gives more (cl.84(16), cl.85).
- The designs reserve parking floor area at an assumed 30 m² per space (bay plus aisle). That area counts toward FAR (D5).

## D15. EIA trigger: an information row, not a rule. Lead.
- A condominium with ≥ 80 units or ≥ 4,000 m² needs an Environmental Impact Assessment before it is approved (S6).
- It does not change the envelope, but almost every design will trigger it, so the checklist flags it. Source: an ONEP web page, not the Gazette notification.

## D16. Things outside version 1. Lead.
- Airport height-control zones and the BMA ordinances that prohibit some building types in specific areas: not checked. Version 1 assumes a plot lies outside them (T1, not doing; Arka, feature freeze).
- While drawing, the map stays tilted and the 3D buildings stay up (T20 item 3, not doing).
- Compare designs shows verdict, floor area, ratio, height, floors, parking and the limiting rule, not footprint or open space; those are in each design's own card (T20 item 5, not doing).
- Building-to-building distances on one plot (MR 55 cl.48): version 1 designs place one building per plot.
- Fire code, lifts and structure: out of scope for a pre-architect feasibility check.

## D17. Zone boundary data. Lead, pending T1; demo plot moved on Codex's check.
- The BMA city-planning GIS (cityplangis.bangkok.go.th) reset the connection when we tried to reach it from India. The BMA web portal served HTML in place of a PDF. Our reviewers, in Bangalore, may meet the same block.
- Plan: digitise one Y.10 area by hand from the official plan map, ship it as a static GeoJSON file, and label it "traced from the 2013 plan map". If the user draws a plot outside it, the tool warns. **Done for ย.10-4** (Codex, `public/zone-y10-4.geojson`, `research/zone-y10-4.md`); the page draws it and warns (D32).
- **The first demo plot was not in Y.10.** The default plot off Sukhumvit Soi 12 was placed before any zone map was read. Codex checked it against the BMA's 2013 district sheet 1033 (Khlong Toei): all five corners lie 111–164 m south of Sukhumvit, inside the 200 m strip that the plan's annex puts in **พ.5-4 (commercial)**, not ย.10 (`research/zone-check.md`).
- **Fix (2026-12-16):** the default is now a 1,736 m² plot in **ย.10-4**, Watthana, on sheet 1039 (`research/zone-check.md`), about 0.6 km north-east of the old one. Checks:
  - the พ.5-3 strip along Asok Montri ends 200 m east of Asok's eastern right-of-way (annex p.196); the plot's corners are 275–320 m from the Asok carriageway, so it clears the line by about 65 m, at least 35 m allowing for the uncertainty in Asok's edge (Codex);
  - about 348 m from Sukhumvit's northern right-of-way (Codex); the lead measured 357–412 m from the Sukhumvit centreline in OSM, so it is well outside the 200 m commercial strip along Sukhumvit;
  - north of Sukhumvit, south of Khlong Saen Saep, west of Soi 49, which bound ย.10-4.
- Side 1 faces a mapped soi; its right-of-way is still a user input (D8). The page says "Demo plot checked against BMA sheet 1039, ย.10-4." That covers the demo plot only; a plot the user draws elsewhere is not checked until T1.

## D18. Renderer: three.js for the envelope and the designs, MapLibre for the map and the neighbouring buildings. Arka.
- Why: the height limit is a sloped plane (D10), and each rule has to be highlighted on its own. MapLibre's extruded layers draw only flat tops, and their opacity is set per layer, not per object.
- This replaces the "fill-extrusion layers" line in PLAN.md and T6. Course's three.js layer shares MapLibre's depth buffer, so real buildings still hide the envelope where they stand in front of it.
- The engine does not change. It still returns the envelope as slices, each under the plane, and the floor areas come from those slices. three.js draws the plane itself as a slope above them.
- Cost: two renderers on one canvas. `src/scene.ts` multiplies the camera matrix in float64 in JavaScript. On the GPU, float32 map coordinates would make the meshes jitter by metres.

## D19. Office in Y.10: allowed, with a size condition (S1 cl.17(10), cl.36(2), cl.37)
- An office is allowed in Y.10. An office with an **operating area** (พื้นที่ประกอบการ) **over 10,000 m²** is allowed only if either:
  - (a) the plot fronts a public road with a right-of-way of at least 12 m, on the terms of cl.36(2): one plot side at least 12 m wide on that road, used as the access; the road runs continuously to another public road, at least 12 m at one end and at least 8 m at the other; and the plot lies within 200 m of that road's edge; or
  - (b) the plot lies within 500 m of a mass-transit station, measured from the platform edge (cl.37).
- The plan's "commercial use" caps (cl.17(9)) do not apply to offices, because cl.4 excludes offices from "การประกอบพาณิชยกรรม".
- FAR 8, OSR 4% and the 50% planted share (D3) apply to the zone, not to the use, so they are unchanged.
- Open questions, settled by Arka on 2026-12-16 (each was a proposed reading):
  - **What counts as operating area?** Cl.4 defines it as the area used for the business, including areas in continuous use for it, inside or outside the building. **Arka:** the office building's whole floor area, parking included. The page labels this count **an approximation of operating area** (Codex's check). For a building with no outdoor business area this reading is conservative: it trips the 10,000 m² condition too early, never too late. See the first known limit below.
  - **Must the road appear in the plan's road list?** Cl.36 opens "where located on a public road as listed with the land-use map". **Arka:** any public road that meets the widths qualifies, and the checklist adds a row saying "check the road is in the plan's road list". The list is in an annex we have not read.
  - **Where do station locations come from?** No station data exists in the tool yet. **Arka:** a user tick box for version 1, labelled "assumed". Later, BTS and MRT platform outlines from OSM (railway=platform), shipped as a static file (T1).
- **Known limits** (Codex's independent check, `research/codex-office-check.md`, 2026-12-16):
  - **Outdoor operating area is not counted.** Cl.4 counts areas used for the business outside the building too, such as an outdoor display or service yard. The tool counts building floor area plus parking only, so a plot with a large outdoor business area can pass the 10,000 m² condition when it should not. The page's "approximation" label covers this; the user must add outdoor areas themselves.
  - **A 12 m width is not the whole of cl.36(2).** The tool checks the right-of-way and the 12 m plot side only. It does not check that the road runs through to another public road, that the other end is at least 8 m, or the 200 m band; the October 2013 Gazette corrigendum also admits roads that meet cl.36(1)–(4) without being in the map's road list. All of these need a survey or the land office record.

## D20. Office open space (non-residential rules)
| Rule | Requirement | Source |
|---|---|---|
| Plan, Y.10 | ≥ 4 % of total floor area, half of it permeable | S1 cl.17(2) (unchanged) |
| BMA Ordinance | ≥ 10 % of the plot | S4 cl.52(2) |
| MR 33 (high-rise or extra-large, non-residential) | ≥ 10 % of the plot | S3 cl.6(2) |
| MR 55 | ≥ 10 % of the largest floor | S2 cl.33(2) |
- Every row binds, as in D12. At FAR 8 the plan's 4% of floor area equals 32% of the plot, so for a large office the plan's rule binds, as it does for condos. For a small office the 10% rules may bind.
- Why an office falls under these rules: MR 55 cl.1 and BMA cl.4(106) define a commercial building (อาคารพาณิชย์) as one used for commerce *or business services*, and MR 55 cl.33(2) also covers "other buildings not used as homes". So the 10% rules apply under either reading.

## D21. Office setbacks and front space: the same numbers as condos, with two differences
- **Is an office a commercial building? Re-read after Codex's check.** The BMA ordinance defines *office* (สำนักงาน, cl.4(91), "a building used as a place of work") and *commercial building* (อาคารพาณิชย์, cl.4(106), "used for commerce or business services") separately. The definitions overlap, and the ordinance's own parking clause settles which way. Cl.83(18) gives the commercial rate "except where already specified in this clause", and cl.83(6) is the office rate. An exception for offices is needed only if offices are commercial buildings. So: an office is a commercial building, and where the ordinance gives offices a rule of their own, that rule wins. MR 55 cl.1 uses the same wording.
- What depends on the classification, rule by rule:
  - Front space (cl.52(6)): commercial buildings are listed by use, so an office needs the 6 m or 12 m front space at any size, unless cl.53 exempts it (D13, D31).
  - Road setback (cl.50 para 2): it applies anyway to any building over 2 storeys or 8 m, or any large building. Every office design meets that. The classification would matter only for a 1–2 storey office, which the tool does not generate. The earlier line "any height" was right but beside the point, so it is withdrawn.
  - Open space 10 % (BMA cl.52(2), MR 55 cl.33(2)): both clauses end "and other buildings not used as homes", so an office is covered either way.
  - Rear walkway (cl.52(7)): this rule depends on the classification. It applies (see below).
  - Parking (cl.84(6)): offices have their own rate (D22).
- **Rear walkway:** BMA cl.52(7) requires commercial buildings to keep an uncovered walkway behind the building, at least 2 m wide and connected through. An office is a commercial building (above), so the walkway applies. It is a 2 m strip along the rear boundary, which in practice falls inside the 3 m or 6 m side setback (D11), so it binds only on paper. It goes on the checklist.
- Unchanged: the window and boundary setbacks (D11), the high-rise and extra-large rules (D6, D7), the height plane (D10), and the cl.53 exemption (D13).

## D22. Office parking (BMA cl.83(6), cl.84(6), cl.84(16), cl.85)
- **Trigger:** cl.83(6) requires office parking only when the office rooms total at least 300 m². Below that, the office rate does not apply. The large-building rate still applies if the building is large (D6). Above it: **1 space per 60 m²** (cl.84(6)). The area counts the office rooms and leaves out toilets, lifts, vaults and unoccupied document stores (cl.83, last paragraph).
- A large building needs 1 per 120 m² (cl.84(16)). The engine computes every count that applies and takes the largest (cl.84(16), cl.85). Above 300 m² of office, 1 per 60 m² always wins.
- **Arka:** apply 1 per 60 m² to the gross office floor area, excluding parking, at 30 m² per space (D14). We do not subtract toilets or lifts, so the count runs a little high. That is conservative.
- **Known limit** (Codex's check, `research/codex-office-check.md`): cl.84(16) compares 1 per 120 m² with the **sum** of the use-based counts for every use in the building (cl.85). The engine takes the largest single count. For an office-only building the two agree, since there is one use. A mixed-use building (office over shops, say) would need the sum, and version 1 does not model mixed use (D16).

## D23. Office EIA: an information row
- An office needs an Environmental Impact Assessment when the building is **high-rise (≥ 23 m) or extra-large (≥ 10,000 m²)** *and* the office use fills **the whole building, or at least 10,000 m²** of it.
- Source: Ministry of Natural Resources and Environment notification on projects requiring EIA, item 27 (high-rise or extra-large buildings), sub-item 27.3 (office). The wording "the whole building, or at least 10,000 m² combined" was added by amendment No. 2, B.E. 2568 (2025), Royal Gazette vol. 142, special part 260 ง, 31 July 2025, in force 1 Aug 2025. The same amendment added 27.4 (mixed use combining 27.2 and 27.3).
- Copy read: ASA's summary of the amendment (https://asa.or.th/laws/news20250801/). ASA's PDF of the Gazette text (https://download.asa.or.th/03media/04law/eqa/ma68(02)-10.pdf) has no usable text layer, so we have not read the Gazette wording ourselves. Add it to T9.
- Codex's check named it "the 2025 amendment, item 27.3: ≥ 23 m or ≥ 10,000 m²". Office has been item 27.3 since before 2025. The amendment changed item 27's opening words, and the use condition (whole building, or ≥ 10,000 m² of office) is part of the test.
- Like D15, this does not change the envelope. Almost every office tower the tool designs will trigger it, so the checklist flags it.

## D24. Site data: OpenFreeMap tiles, with an offline OSM copy of the demo area. Course; the offline copy on Arka's request.
- Neighbouring buildings and roads come from the OpenFreeMap vector tiles (OSM data, OpenMapTiles schema). Height is the tiles' `render_height`: the OSM `height` tag, else levels × 3.66 m, else 5 m.
- Live Overpass queries were dropped. On 16 Dec the main server answered 502 "at capacity", one mirror was broken and the third took 25 s.
- Fallback: `public/data/osm-demo.geojson`, 997 buildings and 440 roads in a 1.2 × 1.2 km box (13.7335–13.7440 N, 100.5590–100.5700 E) round the demo plot, which also takes in the Soi 31 office example. Re-centred by the lead on 2026-12-16 when the demo plot moved (D17); first built round the Soi 12 plot. Fetched from Overpass by `scripts/snapshot-osm.mjs` with the same height rule. 54 KB gzipped. If the style does not load within 10 s, or three tile requests fail, the map switches to it and says so in the panel.
- Limit: outside that box the fallback shows no buildings. 717 of the 997 buildings have no height or levels in OSM and stand at the 5 m default, in the tiles too.

## D25. Buildings on the plot are hidden: any building that overlaps it by more than a 0.5 m edge strip. Arka; the 0.5 m strip is Course's.
- The plot is assumed to be cleared. A building that reaches more than 0.5 m inside the plot line is hidden, wherever its centre is.
- Why 0.5 m: the tiles store positions on a grid of 0.58 m at Bangkok (zoom 14), so a neighbour's wall drawn on the plot line can land up to 0.3 m inside it. Without the strip, neighbours would vanish.

## D26. The road side starts as the side nearest a mapped road, and the user can change it. Course.
- For a new plot, the side whose midpoint is nearest a car road in the tiles (within 60 m) is preselected, and the panel says it is a guess. The user changes it in the list or by tapping the side on the map.
- When a corner is added or removed, the sides renumber. The road side then follows its position (the side nearest the old midpoint), not its number.
- The right-of-way stays a user input (D8). OSM almost never records it in Bangkok.
- The demo plot is the exception: it starts on side 1, checked on the map (D17), because the tiles and the offline copy disagree on its nearest mapped road (side 3 online, side 1 offline). A new drawing guesses again. Lead, 2026-12-16.

## D27. Each rule's part of the allowed space is shown on its own; open space as an even band. Course; the fifth rule and the low band are Arka's.
- The brief asks that "each rule visibly changes" the allowed space. The page lists up to five rules with what each takes away. Pointing at a rule, tapping it, or pointing at its row on a design's checklist or in the map key shows its part in 3D:
  - the road setback strip and the side setback strips, at every height of the space;
  - for the height limit (D10), the steps cut off above the height where the slope meets the road setback, with the true slope drawn over them;
  - when the road is too narrow, or the frontage too short, for a high-rise (D6, D7; MR 33 cl.2), the space a high-rise of the same floor area would have had above the cap. This row shows only when the road is what stops a high-rise; when 6 m high-rise setbacks leave no room on the plot, the plot's shape stops it and there is nothing to show;
  - for open space (D12), the ground the setbacks do not already leave open.
- Each part is what that rule removes by itself. A corner within both setbacks shows in both.
- Open space: the rules fix how much ground stays open, not where. When the setbacks leave too little, the rest is drawn as an even band just inside them, and the row says the band is one way to place it. The band is drawn as a 1 m strip on the ground: open space is ground, and on a large plot a full-height band read as a wall (Arka).
- Not shown as a part: the floor area ratio, which is an amount with no place.

## D28. Areas in whole square metres: each floor rounded up, the plot rounded down. Team.
- Every floor area is rounded up to the next whole m² (`floorArea` in `src/engine/concepts.ts`), and the plot area down (`plotArea` in `src/geo.ts`, shared by the page and the engine). Totals are sums of the rounded floors.
- Both directions are on the safe side: the building is never smaller than drawn and the plot never larger, so the floor area ratio is never understated.
- The largest footprint is rounded down and the least open space is the rest of the plot, so the two add up to the plot.
- Why: the floor table, the ratio, the open space and the checklist then agree to the last digit, so a client adding up the table gets the page's own number.

## D29. Small residential buildings and the road setback: MR 55 cl.41 governs, so the BMA exemption is not applied. Lead, on Codex's audit.
- **The conflict.** BMA cl.50 para 2 exempts residential buildings of at most 3 storeys or at most 10 m, with at most 1,000 m², from the road-setback bands (D9). MR 55 cl.41 applies the same bands to every building over 2 storeys or 8 m, and to listed uses, with no such exemption. So for a residential building of 3 storeys, or over 8 m up to 10 m, with at most 1,000 m², the BMA text exempts it and MR 55 does not.
- **Which governs, from the Building Control Act (S7).** S.9 para 1: once a ministerial regulation covers a matter under s.8, the local government must follow it, except as s.10 allows. S.10 allows a local ordinance on that matter in two cases: (1) to add detail **without conflicting with** the regulation; (2) to conflict with it, for a local need, **only with the Building Control Committee's approval and the Minister's**. The BMA ordinance's own closing note cites ss.9 and 10(1), not 10(2) (S4, last page). An exemption that removes a setback MR 55 requires conflicts with MR 55, and 10(1) does not allow that.
- **Decision.** In Bangkok both apply and the stricter binds: the bands apply to every building over 2 storeys or 8 m, or of a listed use, as MR 55 cl.41 says. The BMA exemption is not applied.
- **Uncertainty.** We have not found whether the Committee approved the BMA ordinance under s.10(2) for this clause; the ordinance does not say so. If it did, the exemption would hold. The strict reading can only make a small building's allowed space smaller, never larger.
- **What it changes.** Our designs are never that small, so no current design changes. The engine applies the bands to every condo and office, including buildings of 2 storeys or less and 8 m or less, which MR 55 does not reach. T16 fixes that trigger.

## D30. Royal Gazette audit of the envelope numbers (T9, done). Codex; the lead re-read the clauses where it found a conflict (D7, D29).
- Codex compared every envelope-driving clause with the Gazette originals and their amending regulations, at engine commit `c582c89` (`research/gazette-check.md`, S8).
- **Confirmed, as in the engine:**
  - MR 33 cl.1: high-rise from **23 m**, extra-large from **10,000 m²** in total or on one floor; both inclusive (D6).
  - MR 33 cl.2, as amended by MR 50 cl.5: **12 m** of frontage; right-of-way **≥ 10 m** up to **30,000 m²**, **≥ 18 m** above (D7).
  - MR 33 cl.4, as amended by MR 50 cl.7: **6 m** setback for high-rise and extra-large buildings. The 1992 original said **5 m**; the 6 m comes from MR 50 (1997) (D11).
  - MR 55 cl.41 and BMA cl.50: **3 m** from the centreline on roads under 6 m; the bands **6 m from the centreline** (W < 10 m), **W/10 from the boundary** (10–20 m inclusive), **2 m from the boundary** (W > 20 m) (D9).
  - MR 55 cl.44 and BMA cl.49: height **≤ 2 ×** the horizontal distance to the far boundary of the road, at every point (D10). MR 68 cl.3 leaves out a separate structure on the roof that is itself a building.
  - MR 55 cl.50: **2 m** for a building up to **9 m**, **3 m** over 9 m and under 23 m (D11).
  - BMA cl.52: open space **30 %** of the plot with homes, **10 %** for non-residential only; front space **6 m**, or **12 m** above 3 storeys; rear walkway **2 m**; cl.53 exemption at **more than 1/8** of the perimeter and **≤ 20 m** from the road (D12, D13, D21).
  - BMA cl.54: **2 m** up to the 2nd storey or 9 m, **3 m** from the 3rd storey or above 9 m (D11).
- **Corrected in this file:** D8 (right-of-way is land boundary to land boundary), D9 (the two clauses differ in coverage; D29), D11 (the 1.80 m roof-deck wall; MR 50 as the source of 6 m), D7 (the superseded 1992 test).
- **Engine gaps found, filed as T16 (Team):** the road-setback trigger; the cl.52(6) front-space trigger and its unmeasured conditions; the cl.54 storey trigger; unmeasured access strips.

## D31. Front space for small homes: exempt only when not beside a public way, and "beside" means within 20 m. Team; recorded by the lead.
- BMA cl.52(6) exempts residential buildings of up to 3 storeys from the front space only when they are "ที่ไม่อยู่ริมทางสาธารณะ", not beside a public way (S4, Thai text). A home of up to 3 storeys **beside** a public way gets no exemption from this clause; it needs the front space if it is over 2 storeys or 8 m, unless cl.53 exempts it.
- The ordinance does not say how near counts as "beside". Team takes the **20 m** of cl.53, the same ordinance's test for a building on a public road. A home within 20 m of the road counts as beside it.
- Condominiums count as residential buildings (อาคารอยู่อาศัย, BMA cl.4(112)), so the exemption can reach a small condo.
- Offices and other commercial buildings are listed in cl.52(6) by use, so they need the front space at any size (D21).
- Still stricter than the law: the 1/6-of-perimeter share counts only the space on the road side; cl.52(6) also lets connected side space count.

## D32. The ย.10-4 outline on the map, a warning for plots outside it, and amber verdicts. Lead and Team; Arka's wording.
- The page draws Codex's trace of ย.10-4 (D17) as a faint dashed line, with a row in the map key.
- For each plot it measures the part inside the zone (polygon intersection in metres, `zoneShare` in `src/geo.ts`, test in `src/geo.test.ts`). The whole plot must be inside: the zone is concave, so testing corners alone is not enough.
- Outside: "This plot is outside zone ย.10-4; the rules shown are for ย.10." Partly inside: "This plot is only partly inside zone ย.10-4; the rules shown are for ย.10." The rules shown do not change.
- **Verdicts (Team, `src/verdict.ts`, with a test).** A design that passes every check is green ("Passes every check") only when the whole plot is inside ย.10-4. Otherwise the verdict is amber:
  - outside: "Meets the ย.10 rules, but the plot is outside zone ย.10-4";
  - partly inside: "Meets the ย.10 rules, but the plot is only partly inside zone ย.10-4";
  - outline not loaded (or failed to load): "Meets the ย.10 rules, but the zone has not been checked". The warning beside the limits stays hidden then, since there is no result to show.
- A design that fails a check stays red and says how many failed, wherever the plot is. Points not checked are counted in the verdict in every case. The same verdict shows in the single-design card and in Compare designs (Course), so the two never disagree.
- Slivers under 1 m² are ignored either way. The trace is map-level accurate (road edges and canal banks are offsets from OSM centrelines), so a plot within a few metres of the line can be misjudged; `research/zone-y10-4.md` lists each offset.
- Other Y.10 areas are not traced, so a plot in another ย.10 area is reported as outside ย.10-4. That is true, and the rules shown would still be the right ones.

## D33. Editing the plot: four interaction calls. Course; recorded by the lead.
- **The plot is locked unless "Edit corners" is on.** With no mode on there are no handles, and a drag pans the map. A stray drag while looking around cannot move the plot or a corner.
- **A new plot opens in edit mode.** When the user closes a drawing, the corners are live at once ("Plot closed. Drag a corner…"), since adjusting just after drawing is the common case.
- **Picking the road side is not an undo step.** Undo (and Ctrl/Cmd+Z) steps back through plot changes only: a drawing, a corner drag, an added or removed corner, a move. A road side the user picked is kept through an undo, so undoing a corner drag does not also lose the road choice.
- **The first-visit guide shows once per browser.** It is remembered in `localStorage['gm-guide']`; "?" in the header opens it again. A reviewer on a fresh browser sees it; a returning user is not interrupted.

## D34. Over 15 m, keep 2 m of clear space inside the plot on the road side (BMA cl.55, strict reading). Arka, on Team's question.
- BMA cl.55 asks for clear space all round a building: at least 1 m, and at least 2 m when the building is over 15 m. The road-setback bands (D9) give only 1 to 2 m on a road 8 to 20 m wide, so a building of 15 to 23 m could stand closer than 2 m to the road boundary. Team found 7 of 385 passing designs on random plots that do.
- **Question:** may the road itself count as the clear space, or must the 2 m lie inside the plot? **Arka: strict reading.** A building over 15 m keeps at least 2 m of clear space inside the plot on the road side too. The road setback is then max(road band, 2 m) above 15 m, and max(road band, 1 m) otherwise.
- Lead's note: the clause speaks of space around the building on its own land, and the strict reading can only make the allowed space smaller. It costs at most 1 m on the road side for buildings of 15–23 m on 8–20 m roads.
- **Engine: in** (T17, Team). Above 15 m the road side keeps at least 2 m inside the plot. On Team's 385 random passing designs, the 7 that stood closer now keep 2 m. One expected figure in `src/engine/cuts.test.ts` moved from 35.2 m to 36 m for this.

## D35. Verdict badges: solid green only when every point was checked. Arka.
- **Solid green, "Passes every check":** every check passes and nothing is listed as not checked or assumed.
- **Outlined green, "Passes the checked rules · N points not checked":** every check that was made passes, and N points (Not checked, or Assumed, not measured) were not measured. Outlined, so it does not read as an approval.
- **Amber** stays for zone problems only (D32): outside, partly inside, or the zone not checked.
- **Red:** a check fails, with the count.
- Why: "Passes every check, 2 points not checked" in solid green read as overall approval (Codex's usability retest). Amber would mix this case with the zone warnings.
- Not yet built: T18 item 7 (Course). Until then the page shows the old solid-green line.

## D36. While a plot is being drawn, the other plot controls are disabled. Course; accepted by Arka.
- During drawing, Pick on map, the road-side list and Edit corners are disabled, and the road step says "Close the plot first, then pick the side that faces the road." The design switch and Compare designs wait for a result.
- The alternative was to keep the draft through a road pick. Disabling is simpler and cannot drop a draft without notice. Cancel and Esc still drop it, on purpose, and Undo removes the last corner.

## D37. A soi's width guess is 8 m, erring low; the demo stays at 12 m until the official widths land. Course; accepted by Arka.
- A side facing a mapped minor road (a soi) gets an 8 m right-of-way guess (table in D8). 8 m errs low on purpose. A narrower road means a lower height plane, deeper setbacks under 10 m, and no high-rise below 10 m (D7), so a wrong guess can understate what may be built, not overstate it. The guess stays labelled until the user types a value.
- The demo plot keeps 12 m, labelled as the demo's guess, because 8 m would rule out a high-rise and change every demo figure. Codex is looking up the official right-of-way of the demo street and of Soi 31 in the Watthana road-width inventory. Codex's lookup has landed (`research/road-widths.md`): Soi 31 takes its official 12.50 m (D38); the demo keeps 12 m, with the official figure for the named soi on the page (D39).

## D38. Soi 31's right-of-way is 12.50 m, from the Watthana district road inventory. Arka, on Codex's lookup.
- Source: Watthana District Office, road, soi and sidewalk inventory, secondary roads, row 2: "สุขุมวิท 31 (สวัสดี) 1,633 เมตร 12.50 เมตร" (https://webportal.bangkok.go.th/public/vadhana/page/sub/4014; `research/road-widths.md`). The office example used 11 m as a scenario until now.
- The Soi 31 fixture (`src/engine/fixtures/soi31.ts`) now carries `soi31OfficialWidth = 12.5` and a test case at that width. The 11 m and 12 m cases stay, as scenarios either side of the 12 m line.
- **Consequence:** at 12.5 m the office's cl.36(2) road exception holds in the tool (12 m of right-of-way, 12 m of plot side on that road), so the 10,000 m² cap on operating area does not bind: the office may reach 17,920 m² (FAR 8) and the tower on podium reaches 12,004 m² at 58 m. Below 12 m, with no station within 500 m, it is capped: 9,522 m² at 11 m.
- Limits: the inventory gives one width for the whole street and does not define its width column, so it does not certify the boundary-to-boundary width at this parcel. The other cl.36(2) conditions (the road runs through to another public road, at least 8 m at the other end, the 200 m band) are not checked (D19 known limits).

## D39. The demo plot keeps 12 m; the page cites the named soi's official width. Arka, on Codex's lookup.
- The demo fronts an unnamed branch (OSM way 24910685) off Soi Sukhumvit 23, which Watthana calls Soi Prasan Mit. The inventory lists Soi Prasan Mit at 12 m (main sois, row 4: "ซอยประสานมิตร 886 เมตร 12 เมตร"); the branch itself is not listed (`research/road-widths.md`).
- The demo keeps 12 m and its "guess" tag. The hint under the width reads "Soi Prasan Mit is 12 m officially; this branch is not listed", linked to the inventory. A width the user types, or a new road side, replaces it as before (D8).
- Why not 8 m from the soi table (D37): the nearest official figure for this street system is 12 m, and an unlisted branch has no better source.

## Errors caught

### By Codex, checking D19–D23 against the Thai text (relayed by Arka, 2026-12-16)
- D21 treated "office" and "commercial building" as one term. The BMA ordinance defines them separately (cl.4(91), cl.4(106)). Re-read: cl.83(18) shows an office is a commercial building with its own parking rate, so the rules stand. The reasoning is now in D21.
- D13 had only the 12 m front space. BMA cl.52(6) also has a 6 m tier for buildings over 2 storeys or 8 m, up to 3 storeys.
- D23 said the office EIA was not researched. The EIA notification's item 27.3 covers offices (D23). Codex's thresholds left out the use condition; recorded in D23.
- D19 did not say that counting the whole floor area as "operating area" is an approximation. The page now says so.
- D22 left out the 300 m² trigger in cl.83(6), and did not say that the largest applicable parking count wins.
- Earlier: D11 stepped the window setback at 9 m; MR 55 cl.50(2) applies 3 m to the whole building (D11).
- Note: the commit Arka cited (agent/codex 09aed07) holds Codex's condominium research, not these office checks. Each point above was re-read in the source by the lead before it was accepted.

### By Codex, checking the demo plots against the zone map (2026-12-16)
- The default demo plot off Sukhumvit Soi 12 was in พ.5-4 (commercial), not ย.10: every corner is within the 200 m strip south of Sukhumvit on BMA sheet 1033. The page showed Y.10 rules for it from the first deploy until this fix. Replaced by a plot in ย.10-4 on sheet 1039, with its distances from Sukhumvit and Asok Montri confirmed by Codex and measured again by the lead (D17, `research/zone-check.md`).
- The Soi 31 office example is in ย.10-4 on sheet 1039 (`research/zone-check.md`).

### By Codex, auditing the envelope numbers against the Royal Gazette (T9, 2026-12-16)
- D9 said BMA cl.50 and MR 55 cl.41 give the same result. They differ for small residential buildings; resolved in D29.
- D8 said right-of-way runs kerb line to kerb line. BMA cl.5(4) measures between land boundaries, footways and ditches included.
- D11 left out the 1.80 m solid roof-deck wall that goes with a solid wall closer than 2 or 3 m.
- The engine applies the road-setback bands and the front space by height alone, and checks the cl.54 setback by height, not storey (T16).
- Confirmed: every other number the envelope uses (D30). The 6 m in MR 33 cl.4 is MR 50's; the 1992 original had 5 m.

### In AI search summaries, caught by reading the primary text
- MR 33 cl.2: a search summary said 10 m of right-of-way for buildings > 30,000 m². The primary text says 18 m (D7).
- MR 55: a search summary called the clause numbers 44 and 45 "inconsistent". Cl.44 is the general rule and cl.45 is the two-road case (D10).
- The first summary attributed "FAR 7–8 for Y.9 and Y.10" to a property commentator. The plan text gives exactly 7 (Y.9, cl.16) and 8 (Y.10, cl.17).
