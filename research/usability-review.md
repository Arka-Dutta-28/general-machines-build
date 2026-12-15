# First-time-user review

I started with a fresh Chrome session on the [live tool](https://arka-dutta-28.github.io/general-machines-build/?ux=80c614e), verified the deployed bundle against main commit `80c614e`, and followed the visible controls at 1440 × 950. I drew a four-corner plot, redrew it, used the map to select a road side, and compared **Tower on podium** and **Slab** without changing the default 12 m road width or condominium use. I also repeated the drawing and navigation on an emulated 390 × 844 touchscreen.

## Draw and redraw

| What I tried | Where a first-time user can get stuck or misread the result | Screenshot |
| --- | --- | --- |
| Find how to start | The tool opens on a completed example in a tilted 3D view, with guidance for editing that polygon. **Redraw plot** is the way to create a first plot. The demo label is in the separate results panel. The initial blue mass resembles a proposed building even though the selected view is the allowed space. | [01 · First load](usability-review-images/01-arrival.png) |
| Place corners and finish | Draw mode keeps the tilted view and neighboring 3D buildings. Early clicks leave a thin line, and **Corners** stays at a dash even when enough points are on the map to finish. **Finish plot** is active before three points and only reveals the minimum when clicked. The road picker and design tabs look usable while there is no completed plot. | [02 · Four corners with no count](usability-review-images/04-ready-to-close.png) · [03 · Finish after two corners](usability-review-images/14-too-few.png) |
| Try the visible road picker during drawing | Clicking **Pick on map** with two corners in progress replaced the drawing instructions with “Drag a corner, or the inside to move the plot” even though the draft still had no completed plot or road-side options. **Finish plot** remained visible. The help and controls now describe different states. | [04 · Road picker during a draft](usability-review-images/15-pick-while-drawing.png) |
| Start over or cancel a redraw | **Redraw plot** immediately clears the finished plot and results. There is no visible **Cancel**, **Undo**, or **Restore demo** action. Pressing Escape after two new clicks cleared those points and stayed in draw mode. The previous finished plot did not return, and the help did not say what had happened. | [05 · After pressing Escape](usability-review-images/07-escape.png) |
| Read the result for a plot crossing the zone line | The card correctly warned that a west-side plot was only partly inside ย.10-4. The same card still showed a **5,408 m²** maximum for the full **676 m²** plot and a design that “Passes every check.” The warning says which rules were used, but the adjacent figures and verdict can still read as a buildability result for the full outline. The thin dashed line marks the zone boundary without showing which side of it is inside. | [06 · Partial-zone warning and design verdict](usability-review-images/24-zone-design.png) |

## Pick the road side

| What I tried | Where a first-time user can get stuck or misread the result | Screenshot |
| --- | --- | --- |
| Identify the assumed side | After the redraw, the picker had already chosen **Side 3** by mapped road proximity. The drop-down lists side numbers and lengths, while the map marks only the current side in orange. The other edges have no number labels or named road association. The same first-time user must decide whether the nearest mapped road is actually the plot frontage. | [07 · Picker active, with Side 3 preselected](usability-review-images/09-pick-road.png) |
| Click the road, then the correct plot edge | Clicking away from the outline did produce a retry message, but it appeared in the **Plot** help above the **Road and building** controls, with the map itself unchanged. The four outline edges remain thin and the 3D mass stays up during selection. Clicking the actual edge changed the drop-down from **Side 3** to **Side 2** and the tallest allowed space from **123.9 m** to **106.9 m**, while **Max floor area** stayed fixed. The orange line is the clearest confirmation of what changed. | [08 · Miss message](usability-review-images/10-missed-road.png) · [09 · Side 2 selected](usability-review-images/11-road-selected.png) |
| Check what the road width means | Choosing the new road side kept the same 12 m entry. The helper calls it a Bangkok soi guess and defines right-of-way, but the field still reads as a concrete value next to the new frontage. A new user could assume the new side came with a measured road width. | [09 · Side changed, width still 12 m](usability-review-images/11-road-selected.png) |

## Compare the two designs

| What I tried | Where a first-time user can get stuck or misread the result | Screenshot |
| --- | --- | --- |
| Find and switch the designs | **Show** reads like a map-layer control. Selecting a design reveals its figures immediately, but both views retain the cyan allowed-space outline around a muted model. On the map alone, it is easy to compare the unchanged cyan outline instead of the two design masses. | [10 · Immediately after selecting the tower](usability-review-images/12-tower-open.png) |
| Compare the trade-offs | The results panel shows one design at a time. The tower showed **14,112 m²** and **39.6 m** with a **1,480 m²** footprint. The slab showed **13,608 m²** and **67.2 m** with a **648 m²** footprint. Even the name **Tower on podium** can suggest the taller design. The shared headline **Max floor area** was **20,424 m²**, while the separate design floor areas include parking. The user has to switch back and forth and keep the values and units in mind. | [11 · Tower figures](usability-review-images/16-tower-details.png) · [12 · Slab figures](usability-review-images/17-slab-details.png) |
| Interpret “Passes every check” | The tower says “Passes every check” and the slab says “Passes every check, 3 points not checked.” Both verdicts are green. The slab’s unchecked items and the road-connection and environmental assessment notes sit below the floor table and checklist. Comparing only the first screen can make the designs look equally verified and ready for approval. | [11 · Pass headline](usability-review-images/16-tower-details.png) · [13 · Assumption and assessment notice](usability-review-images/20-checklist-footer.png) |

## On a phone-sized screen

| What I tried | Where a first-time user can get stuck or misread the result | Screenshot |
| --- | --- | --- |
| Find results after tapping **Finish plot** | The four-corner plot finished successfully. The top card cuts off just after the side selector and map picker, so the road width and the results are outside the visible part of the card. Swiping on the open map moved the map and left the card at scroll position zero. Swiping inside the card exposed the design switcher. There is no visible jump to results, and the movable map and independently scrolling card make the next gesture easy to get wrong. | [14 · Completed mobile plot](usability-review-images/21-phone-drawn.png) · [15 · Design controls after scrolling the card](usability-review-images/22-phone-panel-scroll.png) |

## Browser regression checks

All six passed on the same deployment after the walkthrough. The checks covered road-width recovery from 0 to 100 m, display of heights below 23 m, narrow four-corner drawing, the floor-area cap on a huge plot, switching building types mid-drag, and the offline TileJSON fallback.
