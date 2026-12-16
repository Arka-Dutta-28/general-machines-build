import type { Design } from './engine/index.ts';
import type { zoneShare } from './overlap.ts';

/**
 * The badge above a design's checklist (D35). Solid green only when every point was checked; outlined
 * green when some were not; amber for zone problems (D32); red when a check fails. The checks use the
 * ย.10 rules wherever the plot is, so a clean checklist is a pass only for a plot inside the zone.
 * `share` is missing until the zone outline has loaded, or when it fails to load.
 */
export function verdict(
  d: Pick<Design, 'pass' | 'checks' | 'notChecked'>, share: ReturnType<typeof zoneShare> | undefined,
): { text: string; tone: 'pass' | 'partial' | 'fail' | 'warn' } {
  const failed = d.checks.filter((c) => !c.pass).length;
  const n = d.notChecked.length;
  const open = n ? `${n} point${n > 1 ? 's' : ''} not checked` : '';
  if (!d.pass) return { text: `${failed} check${failed > 1 ? 's' : ''} failed${open ? `, ${open}` : ''}`, tone: 'fail' };
  if (share === 'inside') return open ? { text: `Passes the checked rules · ${open}`, tone: 'partial' } : { text: 'Passes every check', tone: 'pass' };
  const but = share === 'outside' ? 'the plot is outside zone ย.10-4'
    : share === 'partly' ? 'the plot is only partly inside zone ย.10-4'
    : 'the zone has not been checked';
  return { text: `Meets the ย.10 rules, but ${but}${open ? `. ${open}` : ''}`, tone: 'warn' };
}
