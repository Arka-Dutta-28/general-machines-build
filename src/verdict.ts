import type { Design } from './engine/index.ts';
import type { zoneShare } from './geo.ts';

/**
 * The line above a design's checklist. The checks use the ย.10 rules wherever the plot is, so a
 * clean checklist is a pass only for a plot inside the zone. `share` is missing until the zone
 * outline has loaded, or when it fails to load.
 */
export function verdict(
  d: Pick<Design, 'pass' | 'checks' | 'notChecked'>, share: ReturnType<typeof zoneShare> | undefined,
): { text: string; tone: 'pass' | 'fail' | 'warn' } {
  const failed = d.checks.filter((c) => !c.pass).length;
  const open = d.notChecked.length ? `${d.notChecked.length} points not checked` : '';
  const line = (text: string) => (open ? `${text}, ${open}` : text);
  if (!d.pass) return { text: line(`${failed} check${failed > 1 ? 's' : ''} failed`), tone: 'fail' };
  if (share === 'inside') return { text: line('Passes every check'), tone: 'pass' };
  const but = share === 'outside' ? 'the plot is outside zone ย.10-4'
    : share === 'partly' ? 'the plot is only partly inside zone ย.10-4'
    : 'the zone has not been checked';
  return { text: `Meets the ย.10 rules, but ${but}${open ? `. ${open}` : ''}`, tone: 'warn' };
}
