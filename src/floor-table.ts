import type { Design } from './engine/index.ts';
import type { BuildingType } from './rules/types.ts';

const whole = (n: number) => n.toLocaleString('en-US');
const USE: Record<BuildingType, string> = { condo: 'Homes', office: 'Offices', hotel: 'Hotel' };

/**
 * Every floor with its use, its parking and its area, and the total divided by the plot.
 * The engine counts in whole square metres, so nothing is rounded here and every column adds up.
 */
export function floorTable(d: Pick<Design, 'floorAreas' | 'gfa' | 'parking'>, plotArea: number, type: BuildingType): string {
  const row = (tag: 'td' | 'th', name: string, parking: number, area: number) =>
    `<tr><th scope="row">${name}</th>${[area - parking, parking, area].map((n) => `<${tag}>${whole(n)}</${tag}>`).join('')}</tr>`;
  return `
    <h3 id="floors-title">Floor areas, m²</h3>
    <div class="floors" tabindex="0" role="region" aria-labelledby="floors-title">
      <table>
        <thead><tr><th scope="col">Floor</th><th scope="col">${USE[type]}</th><th scope="col">Parking</th><th scope="col">Total</th></tr></thead>
        <tbody>${d.floorAreas.map((f) => row('td', String(f.floor), f.parking, f.area)).join('')}</tbody>
        <tfoot>${row('td', 'Total', d.parking.area, d.gfa)}</tfoot>
      </table>
    </div>
    <p class="hint">${whole(d.gfa)} m² ÷ ${whole(plotArea)} m² of plot = floor area ratio ${(d.gfa / plotArea).toFixed(2)}. Parking counts. Each floor is rounded up to a whole m².</p>`;
}
