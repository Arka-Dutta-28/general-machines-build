// Rule values for the one zone this tool covers. Every other file reads rules from here, never a literal.
// PLACEHOLDERS: none of these numbers is sourced yet. Replace each with the researched value and cite
// the document (regulation, clause) on the same line.
export const zone = {
  name: 'Placeholder zone',
  far: 5, // floor area ratio: total floor area / plot area
  osrPercent: 10, // open space ratio: open space as % of total floor area
  maxHeightM: 23, // height limit in metres
  setbacksM: { front: 6, side: 2, rear: 2 },
};
