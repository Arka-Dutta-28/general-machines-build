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
| S6 | EIA trigger for condominiums | ONEP (environment office) page: https://www.onep.go.th/eia/ | An official agency page, but not the Gazette notification. Informational row only. |

The ASA copies are not the Royal Gazette itself. ASA is the professional body for architects, and its consolidations are what Thai practitioners use. Before the submission, spot-check the numbers that drive the envelope against the Gazette (task T9).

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

## D8. Road width means right-of-way (เขตทาง). The user enters it. Lead.
- S1 and S3 measure roads by right-of-way. S2 and S4 say "road width". We read both as right-of-way, kerb line to kerb line of the public land, not the paved carriageway.
- S1 cl.36 says that where the plan marks a road to be widened (lines ก and ข), the widening line counts as the road boundary for building setbacks. The tool takes the right-of-way as an input. OSM rarely records it, so the default is a guess from the road class, and the guess is labelled.
- The user picks which plot edge faces the road.

## D9. Setback from the road (BMA Ord. cl.50, S4; the same numbers as MR 55 cl.41, S2)
Applies to buildings over 2 storeys or over 8 m, and to large buildings:
| Road right-of-way W | Setback |
|---|---|
| W < 10 m | 6 m from the road centreline, so (6 − W/2) m from the plot's road edge |
| 10 m ≤ W ≤ 20 m | W/10 from the road edge |
| W > 20 m | 2 m from the road edge |
- The BMA ordinance governs inside Bangkok (its cl.3 replaces earlier Bangkok rules). The values match MR 55, so the choice makes no difference to the result.

## D10. Height limited by road width (BMA Ord. cl.49 para 1; MR 55 cl.44)
- Building height at any point ≤ 2 × the horizontal distance from that point to the far side of the nearest public road. With right-of-way W and a point d metres inside the plot's road edge, the height there is ≤ 2 × (W + d).
- This is a sloped plane rising away from the road, not a single number. The tool draws it as a stepped envelope.
- Height is measured from the road or ground level to the highest part of the building (MR 55 cl.44 para 2). Rooftop structures that are themselves "buildings" are excluded (cl.44 para 3, added by MR 68).
- Not modelled: the 80 m road exception (BMA cl.49 para 2), the two-road rule (MR 55 cl.45) and the corner rule (cl.46). Version 1 assumes one frontage road. The tool will say so.

## D11. Distance to boundaries
| Rule | Value | Source |
|---|---|---|
| High-rise or extra-large: outermost part, above and below ground | ≥ 6 m from neighbours' land and from the public road | MR 33 cl.4 |
| High-rise or extra-large: fire-access road round the building | carriageway ≥ 6 m, unroofed | MR 33 cl.3 (it may lie inside the 6 m setback) |
| Openings or balconies, floors above 9 m | ≥ 3 m from the boundary (≥ 2 m up to 9 m) | BMA Ord. cl.54 |
| Building over 15 m: clear space all round | ≥ 2 m | BMA Ord. cl.55 |
- The tool applies the largest that holds for the design's class: 6 m for high-rise, otherwise 3 m.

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
- BMA Ord. cl.52(6): a building over 3 storeys needs a clear front space ≥ 12 m. That space must run continuously for at least 1/6 of the building's perimeter and connect to a 6 m internal road.
- Cl.53 exempts a building on a public road if its road-facing side is longer than 1/8 of the building's perimeter and lies within 20 m of the road.
- The tool runs the cl.53 test on each design. If the design passes, it needs no 12 m space. If it fails, the 12 m space is required. The checklist shows which case applied.

## D14. Parking (BMA Ord. cl.83–85, S4). Checklist and floor area only.
- Condo with units ≥ 60 m²: 1 space per unit (cl.84(3)). Large building: 1 space per 120 m² of floor area (cl.84(16)). Use whichever gives more (cl.84(16), cl.85).
- The designs reserve parking floor area at an assumed 30 m² per space (bay plus aisle). That area counts toward FAR (D5).

## D15. EIA trigger: an information row, not a rule. Lead.
- A condominium with ≥ 80 units or ≥ 4,000 m² needs an Environmental Impact Assessment before it is approved (S6).
- It does not change the envelope, but almost every design will trigger it, so the checklist flags it. Source: an ONEP web page, not the Gazette notification.

## D16. Things outside version 1. Lead.
- Airport height-control zones and the BMA ordinances that prohibit some building types in specific areas: version 1 assumes the demo plot lies outside them (to be checked in T1).
- Building-to-building distances on one plot (MR 55 cl.48): version 1 designs place one building per plot.
- Fire code, lifts and structure: out of scope for a pre-architect feasibility check.

## D17. Zone boundary data. Lead, pending T1.
- The BMA city-planning GIS (cityplangis.bangkok.go.th) reset the connection when we tried to reach it from India. The BMA web portal served HTML in place of a PDF. Our reviewers, in Bangalore, may meet the same block.
- Plan: digitise one Y.10 area by hand from the official plan map, ship it as a static GeoJSON file, and label it "traced from the 2013 plan map". If the user draws a plot outside it, the tool warns.

## Errors in AI summaries, caught by reading the primary text
- MR 33 cl.2: a search summary said 10 m of right-of-way for buildings > 30,000 m². The primary text says 18 m (D7).
- MR 55: a search summary called the clause numbers 44 and 45 "inconsistent". Cl.44 is the general rule and cl.45 is the two-road case (D10).
- The first summary attributed "FAR 7–8 for Y.9 and Y.10" to a property commentator. The plan text gives exactly 7 (Y.9, cl.16) and 8 (Y.10, cl.17).
