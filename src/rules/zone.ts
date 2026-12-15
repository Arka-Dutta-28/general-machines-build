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
const strictClass = <T>(rule: T) => [{ when: HIGH_RISE, ...rule }, { when: EXTRA_LARGE, ...rule }]

export const zone: ZoneRules = {
  id: 'Y.10',
  name: 'ย.10, high-density residential',
  // D2. Only condos are researched. Add the others when someone has read cl.17 for them.
  uses: { condo: { allowed: true, source: `${PLAN}, cl.17` } },
  far: { max: 8, source: `${PLAN}, cl.17(1)` }, // D3. Stricter than the 10 in MR 33 cl.5.
  openSpace: [ // D12
    { when: {}, min: 0.04, of: 'total floor area', source: `${PLAN}, cl.17(2)` },
    { when: { types: ['condo'] }, min: 0.3, of: 'plot', source: `${BMA}, cl.52(1)` },
    ...strictClass({ min: 0.3, of: 'plot' as const, source: `${MR33}, cl.6` }),
    { when: { types: ['condo'] }, min: 0.3, of: 'largest floor', source: `${MR55}, cl.33(1)` },
  ],
  planted: { shareOfOpenSpace: 0.5, source: `${PLAN}, cl.17(2)` }, // D3
  // D9. The text covers buildings over 2 storeys or 8 m. We apply it to all, which is never too lenient.
  frontSetback: [
    { when: {}, roadUnder: 10, fromCentre: 6, source: `${BMA}, cl.50` },
    { when: {}, roadFrom: 10, roadUnder: 20, widthFraction: 0.1, source: `${BMA}, cl.50` },
    { when: {}, roadFrom: 20, metres: 2, source: `${BMA}, cl.50` }, // At exactly 20 m both give 2 m.
  ],
  sideSetback: [ // D11
    { when: {}, metres: 2, source: `${MR55}, cl.50(1)` },
    { when: { heightOver: 9 }, metres: 3, source: `${MR55}, cl.50(2)` },
    ...strictClass({ metres: 6, alsoRoad: true, source: `${MR33}, cl.4` }),
  ],
  roadHeight: { ratio: 2, source: `${BMA}, cl.49` }, // D10
  roadAccess: [ // D7
    ...strictClass({ minRoadWidth: 10, minFrontage: 12, source: `${MR33}, cl.2` }),
    { when: { gfaOver: 30_000 }, minRoadWidth: 18, minFrontage: 12, source: `${MR33}, cl.2` },
  ],
  frontSpace: { // D13
    floorsOver: 3, depth: 12, shareOfPerimeter: 1 / 6, source: `${BMA}, cl.52(6)`,
    exemptShare: 1 / 8, exemptWithin: 20, exemptSource: `${BMA}, cl.53`,
  },
  parking: [ // D14. The per-home rule covers homes of 60 m² or more; the designs assume smaller ones.
    { when: { gfaOver: 2_000 }, floorAreaPerSpace: 120, source: `${BMA}, cl.84(16)` },
    { when: { heightFrom: 15, gfaOver: 1_000 }, floorAreaPerSpace: 120, source: `${BMA}, cl.84(16)` },
  ],
  notices: [ // D15
    {
      when: { types: ['condo'], gfaFrom: 4_000 },
      text: 'Needs an Environmental Impact Assessment before approval (4,000 m² or 80 homes and above).',
      source: 'ONEP, EIA guidance page',
    },
  ],
}
