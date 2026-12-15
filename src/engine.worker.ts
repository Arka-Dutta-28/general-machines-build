// The engine takes up to ~0.4 s on odd plots (TASKS.md, T2 note), so it runs off the main thread.
import { analyse, type Site } from './engine/index.ts';
import type { BuildingType } from './rules/types.ts';
import { zone } from './rules/zone.ts';

export interface Request { id: number; site: Site; type: BuildingType }

self.onmessage = ({ data }: MessageEvent<Request>) => {
  let result;
  try {
    result = analyse(data.site, data.type, zone);
  } catch (e) {
    result = { errors: [`The engine failed on this plot: ${(e as Error).message}`] };
  }
  self.postMessage({ id: data.id, result });
};
