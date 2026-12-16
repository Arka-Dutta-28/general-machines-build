# First-time-user review

Retested Course’s T18 on the [live 1fae085 deployment](https://arka-dutta-28.github.io/general-machines-build/?ux=1fae085), using fresh Chrome sessions at 1440 × 950 and an emulated 390 × 844 touchscreen. The requested `a4196e6` was already superseded when I checked Pages. The first release labelled `8a3e5c3` also lacked the T18 width indicator in its served HTML. I repeated the walkthrough, six checks and timing on the corrected `1fae085` bundle, `index-DfcqlruU.js`. [Previous review in Git](https://github.com/Arka-Dutta-28/general-machines-build/blob/52d7644/research/usability-review.md)

## Earlier findings

| Earlier friction point | Status | Live observation |
| --- | --- | --- |
| Starting a first plot and identifying the blue mass | **Fixed** | The demo is identified, the guide points to **Draw a new plot**, and its results step and the map key identify the dashed allowed-space limit. [Guide](usability-review-t18-images/01-guide-start.png) · [Map key](usability-review-t18-images/13-tower.png) |
| Placing corners and knowing when to finish | **Fixed** for the count, Finish and premature controls. **Still present** for the tilted drawing view. | Both the panel and banner count draft points. Finish stays hidden before three, and the road picker and design tabs are unavailable during the draft. Neighboring 3D buildings still compete with the drawing marks. [Draft](usability-review-t18-images/05-draft.png) |
| Road picker silently discards a draft | **Fixed** | At two points, the picker is disabled and the instruction says to close the plot first. [Draft controls](usability-review-t18-images/05-draft.png) |
| Cancel and Undo after redraw | **Fixed** | Cancel and Escape restored the preceding 3,459 m² plot. After completing a 2,553 m² redraw, Undo restored the 3,459 m² outline. [Cancel](usability-review-t18-images/09-cancel-restores.png) · [Undo](usability-review-t18-images/10-undo-restores.png) |
| Undo an individual draft corner | **Still present** in the two-corner case. | The button is now enabled. Ctrl+Z left the count at two in this replay, and one click on Undo took the draft from two corners to zero. [Before](usability-review-t18-images/05-draft.png) · [After Undo](usability-review-t18-images/06-draft-undo.png) |
| Read the zone verdict for partial and outside plots | **Fixed** for the verdict and map legend. **Still present** for the headline figures. | Both cases show an amber zone verdict, including in the comparison table, and the map key identifies the shaded inside. Headline maxima of **5,408 m²** and **8,040 m²** still sit under **What the rules allow**, alongside their warnings. [Partial](usability-review-t18-images/16-zone-partly.png) · [Outside](usability-review-t18-images/17-zone-outside.png) · [Compare verdicts](usability-review-t18-images/28-compare-zone.png) |
| Identify the guessed road side and recover from a miss | **Fixed** for matching side numbers and finding the retry. | Map chips match the drop-down, the banner reports a miss, and the selected edge and chip turn orange. The side still begins as a proximity guess. [Miss](usability-review-t18-images/11-road-miss.png) · [Pick](usability-review-t18-images/12-road-picked.png) |
| Know whether the road width was measured | **Fixed** | Picking a different side replaced my typed **27 m** with an **8 m** guess. The field shows a **guess** badge and explains its source. [After changing sides](usability-review-t18-images/26-width-reset.png) |
| Find and switch designs and compare trade-offs | **Fixed** for finding the comparison and reading the main metrics. **Still present** for footprint and open space. | **Compare designs** shows the two verdicts, floor areas, heights, floor counts and parking together. View labels include heights and the allowed-space outline is visually subdued in design views. Footprint and open space require switching into each design. [Comparison](usability-review-t18-images/27-compare.png) · [Design details](usability-review-t18-images/13-tower.png) |
| Interpret a green pass | **Fixed** for the badge wording and styling. **Still present** for the placement of approval notes. | A complete computed pass is solid green. Incomplete checks get an outlined badge that says which rules passed and counts unchecked points. Assumptions and any assessment notice still sit below the floor table. [Badge example](usability-review-t18-images/13-tower.png) · [Checklist](usability-review-t18-images/15-checklist.png) |
| Guide and form have different step 3s | **Fixed** | The guide now includes **Building type** and ends with **Read the results**, as step 4 of 4. It stayed closed after reload and reopened from **?**. [Guide](usability-review-t18-images/03-guide-results.png) |
| Reach results on a phone and see controls during the guide | **Fixed** | The bottom sheet has **Plot** and **Results** tabs. After drawing, the Results tab showed **10,000 m²** and a tap opened the results. The guide’s final step exposed the design controls in the sheet. [After drawing](usability-review-t18-images/32-mobile-finished.png) · [Results tab](usability-review-t18-images/33-mobile-result.png) · [Phone guide](usability-review-t18-images/29-mobile-guide.png) |

## New friction

- **Selecting a different side replaces a manually entered width.** The new value is identified as a guess, but there is no explicit notice that the previous input was replaced. A user with a measured width needs to enter it again for the new frontage. [Width after changing sides](usability-review-t18-images/26-width-reset.png)

## Chrome Slow 4G

Three sequential fresh, cache-disabled visits in Chrome 159 at 1440 × 950, with the DevTools Slow 4G network preset applied through CDP. The emulation used **180,000 B/s download**, **84,375 B/s upload** and **562.5 ms added request latency**. Times are from navigation start. “Map” is the app’s MapLibre load signal, when the loading message switches to checking the plot. “First result” is the first numeric **Max floor area** in the page. Live tiles loaded on all runs. [Chrome DevTools preset](https://chromium.googlesource.com/devtools/devtools-frontend/+/HEAD/front_end/core/sdk/NetworkManager.ts) · [First result screenshot](usability-review-t18-images/25-slow4g.png)

| Run | Map | First result |
| --- | ---: | ---: |
| 1 | 9.93 s | 10.82 s |
| 2 | 9.67 s | 10.56 s |
| 3 | 9.74 s | 10.64 s |
| **Median** | **9.74 s** | **10.64 s** |

## Browser regression checks

**6 of 6 passed** on the same live bundle. The suite covered 0-to-100 m road-width recovery, display below 23 m, narrow four-corner drawing, the floor-area cap on a huge plot, changing building type during a drag, and the offline TileJSON fallback.
