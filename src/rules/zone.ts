import type { When, ZoneRules } from './types.ts'

// Every legal number in the tool is in this file. Each comes from the decision named beside it;
// DECISIONS.md holds the reasoning and the link to each document.
const PLAN = 'Bangkok Comprehensive Plan 2013'
const MR33 = 'Ministerial Regulation 33 (1992)'
const MR55 = 'Ministerial Regulation 55 (2000)'
const BMA = 'BMA Building Control Ordinance 2001'

// D6. A building is in the strict class when it meets either one, so each rule is listed for both.
const HIGH_RISE: When = { heightFrom: 23 }
const EXTRA_LARGE: When = { gfaFrom: 10_000 }
const strictClass = <T>(rule: T, only: When = {}) =>
  [{ when: { ...HIGH_RISE, ...only }, ...rule }, { when: { ...EXTRA_LARGE, ...only }, ...rule }]
const CONDO: When = { types: ['condo'] }
const OFFICE: When = { types: ['office'] }

export const zone: ZoneRules = {
  id: 'Y.10',
  name: 'ย.10, high-density residential',
  // Hotels are not researched, so they are left out and the engine refuses them.
  uses: {
    condo: { allowed: true, source: `${PLAN}, cl.17` }, // D2
    office: { allowed: true, source: `${PLAN}, cl.17(10)` }, // D19
  },
  far: { max: 8, source: `${PLAN}, cl.17(1)` }, // D3. Stricter than the 10 in MR 33 cl.5.
  openSpace: [ // D12 for condos, D20 for offices
    { when: {}, min: 0.04, of: 'total floor area', source: `${PLAN}, cl.17(2)` },
    { when: CONDO, min: 0.3, of: 'plot', source: `${BMA}, cl.52(1)` },
    { when: OFFICE, min: 0.1, of: 'plot', source: `${BMA}, cl.52(2)` },
    ...strictClass({ min: 0.3, of: 'plot' as const, source: `${MR33}, cl.6` }, CONDO),
    ...strictClass({ min: 0.1, of: 'plot' as const, source: `${MR33}, cl.6(2)` }, OFFICE),
    { when: CONDO, min: 0.3, of: 'largest floor', source: `${MR55}, cl.33(1)` },
    { when: OFFICE, min: 0.1, of: 'largest floor', source: `${MR55}, cl.33(2)` },
  ],
  planted: { shareOfOpenSpace: 0.5, source: `${PLAN}, cl.17(2)` }, // D3
  // D9, D21 and D29. The regulation covers buildings over 2 storeys or 8 m and commercial buildings,
  // and an office is one. The ordinance adds large buildings. Its exemption for small homes
  // conflicts with the regulation, so it is not applied.
  frontSetback: [
    ...([
      [{ heightOver: 8 }, `${MR55}, cl.41`], [{ floorsFrom: 3 }, `${MR55}, cl.41`], [OFFICE, `${MR55}, cl.41`],
      [{ gfaOver: 2_000 }, `${BMA}, cl.50`], // A large building of 15 m or more is over 8 m already.
    ] satisfies [When, string][]).flatMap(([when, source]) => [
      { when, roadUnder: 10, fromCentre: 6, source },
      { when, roadFrom: 10, roadUnder: 20, widthFraction: 0.1, source },
      { when, roadFrom: 20, metres: 2, source }, // At exactly 20 m both give 2 m.
    ]),
    { when: {}, roadUnder: 6, fromCentre: 3, source: `${MR55}, cl.41` }, // Every building.
    // Clear space all round. The text does not say the road may count toward it, so we keep it
    // inside the plot (strict reading, Arka). Beside neighbours the window setback is always larger.
    { when: {}, metres: 1, source: `${BMA}, cl.55` },
    { when: { heightOver: 15 }, metres: 2, source: `${BMA}, cl.55` },
  ],
  sideSetback: [ // D11
    { when: {}, metres: 2, source: `${MR55}, cl.50(1)` },
    { when: { heightOver: 9 }, metres: 3, source: `${MR55}, cl.50(2)` },
    // The ordinance counts storeys where the regulation measures height, so both apply. It asks for
    // 3 m at the third storey only; we keep the whole building at 3 m.
    { when: { floorsFrom: 3 }, metres: 3, source: `${BMA}, cl.54` },
    ...strictClass({ metres: 6, alsoRoad: true, source: `${MR33}, cl.4` }),
    { when: OFFICE, metres: 2, ownRow: 'Open walkway behind the building', source: `${BMA}, cl.52(7)` }, // D21
  ],
  roadHeight: { ratio: 2, source: `${BMA}, cl.49` }, // D10
  roadAccess: [
    // D7
    ...strictClass({
      minRoadWidth: 10, minFrontage: 12, source: `${MR33}, cl.2`,
      confirm: 'Assumed: the road runs through to another public road at least 10 m wide.',
    }),
    {
      when: { gfaOver: 30_000 }, minRoadWidth: 18, minFrontage: 12, source: `${MR33}, cl.2`,
      confirm: 'Assumed: the road runs through to another public road at least 18 m wide.',
    },
    // D19. "Operating area" is read as the whole floor area, parking included.
    {
      when: { ...OFFICE, gfaOver: 10_000 }, minRoadWidth: 12, minFrontage: 12, source: `${PLAN}, cl.17(10) and cl.36(2)`,
      confirm: "Check that the road is in the plan's road list, and that it meets other public roads at least 12 m wide at one end and 8 m at the other.",
      orStationWithin: { metres: 500, source: `${PLAN}, cl.17(10) and cl.37` },
    },
  ],
  frontSpace: { // D13. Commercial buildings need it at any size, and an office is one (D21).
    tiers: [
      { when: OFFICE, depth: 6 },
      { when: { floorsFrom: 3 }, depth: 6 },
      { when: { heightOver: 8 }, depth: 6 },
      { when: { floorsFrom: 4 }, depth: 12 },
    ],
    // "Residential buildings of up to 3 storeys that are not beside a public way." The ordinance does
    // not say how near "beside" is, so we use the 20 m of cl.53.
    exemptAway: { types: ['condo'], maxFloors: 3 },
    notChecked: [
      'The front space is one unbroken strip, at least 1/6 of the building\'s outline long',
      'The front space connects to the public road by an internal road at least 6 m wide',
      'At least 5 m of clear height where that internal road passes under the building',
    ],
    shareOfPerimeter: 1 / 6, source: `${BMA}, cl.52(6)`,
    exemptShare: 1 / 8, exemptWithin: 20, exemptSource: `${BMA}, cl.53`,
  },
  parking: [ // D14. The per-home rule covers homes of 60 m² or more; the designs assume smaller ones.
    { when: { gfaOver: 2_000 }, floorAreaPerSpace: 120, source: `${BMA}, cl.84(16)` },
    { when: { heightFrom: 15, gfaOver: 1_000 }, floorAreaPerSpace: 120, source: `${BMA}, cl.84(16)` },
    // D22. The rate starts at 300 m² of office rooms. A building with no parking yet is all office,
    // so its whole floor area decides.
    { when: { ...OFFICE, gfaFrom: 300 }, floorAreaPerSpace: 60, excludesParking: true, source: `${BMA}, cl.84(6)` },
  ],
  assumed: [ // D7, D11 and D21
    ...strictClass({
      text: 'A clear strip at least 12 m wide for fire engines, unbroken from the road to the building',
      source: `${MR33}, cl.2`,
    }),
    ...strictClass({
      text: 'An open road at least 6 m wide all round the building for fire engines',
      source: `${MR33}, cl.3`,
    }),
    { when: OFFICE, text: 'The walkway behind the building is uncovered and connected from end to end', source: `${BMA}, cl.52(7)` },
  ],
  notices: [
    { // D15
      when: { ...CONDO, gfaFrom: 4_000 },
      text: 'Needs an Environmental Impact Assessment before approval (4,000 m² or 80 homes and above).',
      source: 'ONEP, EIA guidance page',
    },
    ...strictClass({ // D23. The designs are offices throughout, which meets the "whole building" condition.
      text: 'Needs an Environmental Impact Assessment before approval (an office building of 23 m or 10,000 m² and above).',
      source: 'EIA notification, item 27.3, as amended 2025',
    }, OFFICE),
    { // D19
      when: OFFICE,
      text: "The plan's 10,000 m² test is on operating area. We count the whole floor area, parking included, as an approximation.",
      source: `${PLAN}, cl.4 and cl.17(10)`,
    },
  ],
}
