/**
 * The contract between the rules and the engine. `zone.ts` exports one `ZoneRules`
 * object; the engine holds no legal numbers of its own.
 * Lengths are metres, areas square metres. `source` is the clause shown to the user.
 */
export type BuildingType = 'condo' | 'office' | 'hotel'

/** A rule applies when every condition given here is true. An empty object always applies. */
export interface When {
  types?: BuildingType[]
  /** Total building height >= this. Use for "23 m and above". */
  heightFrom?: number
  /** Total building height > this. Use for "more than 9 m". */
  heightOver?: number
  /** Total floor area >= this. */
  gfaFrom?: number
  /** Total floor area > this. */
  gfaOver?: number
  /** This many storeys or more. Use 3 for "the third storey up" and for "more than 2 storeys". */
  floorsFrom?: number
}

export interface ZoneRules {
  id: string
  name: string
  /** Leave a type out when its rules have not been researched. The engine then refuses it. */
  uses: Partial<Record<BuildingType, { allowed: boolean; source: string }>>
  /** Total floor area / plot area. */
  far: { max: number; source: string }
  /** Uncovered ground as a fraction of `of`. Every rule that applies gets its own checklist row. */
  openSpace: { when: When; min: number; of: 'plot' | 'largest floor' | 'total floor area'; source: string }[]
  /** Planted ground that lets water through, as a fraction of the open space `total floor area` asks for. */
  planted: { shareOfOpenSpace: number; source: string }
  /** Distance from the plot's road edge. The largest result among the rules that apply wins. */
  frontSetback: {
    when: When
    /** Road width >= this. */
    roadFrom?: number
    /** Road width < this. */
    roadUnder?: number
    /** Measured from the road's centre line. */
    fromCentre?: number
    /** Fraction of the road width, measured from the road edge. */
    widthFraction?: number
    /** Plain distance from the road edge. */
    metres?: number
    source: string
  }[]
  /**
   * Distance from the other boundaries. The largest one that applies wins. A rule with an
   * `ownRow` label also gets a checklist row of its own, even when a larger one binds.
   */
  sideSetback: { when: When; metres: number; alsoRoad?: boolean; ownRow?: string; source: string }[]
  /** Height at any point <= ratio x horizontal distance to the far side of the road. */
  roadHeight: { ratio: number; source: string }
  /**
   * The road a building needs before it may be this large or this tall. A site near a station
   * meets a rule that has `orStationWithin` (metres) without that road. `confirm` names what
   * the tool cannot check and the user must.
   */
  roadAccess: {
    when: When; minRoadWidth: number; minFrontage: number; source: string
    confirm?: string
    orStationWithin?: { metres: number; source: string }
  }[]
  /**
   * A clear space in front, along `shareOfPerimeter` of the building. The deepest tier that applies
   * wins. Not needed when more than `exemptShare` of the perimeter faces the road within
   * `exemptWithin`, nor for a building in `exemptAway` that stands farther than that from every road.
   * `notChecked` lists conditions on the space that the tool cannot measure.
   */
  frontSpace: {
    tiers: { when: When; depth: number }[]
    shareOfPerimeter: number; exemptShare: number; exemptWithin: number; source: string; exemptSource: string
    exemptAway: { types: BuildingType[]; maxFloors: number }
    notChecked: string[]
  }
  /** The rule that asks for the most spaces wins. `excludesParking`: cars' own floor area does not count. */
  parking: { when: When; floorAreaPerSpace: number; excludesParking?: boolean; source: string }[]
  /** Conditions the designs take as met and the tool does not measure. Shown on the checklist, never as a pass. */
  assumed: { when: When; text: string; source: string }[]
  /** Facts the user must know that are not a pass or a fail. */
  notices: { when: When; text: string; source: string }[]
}
