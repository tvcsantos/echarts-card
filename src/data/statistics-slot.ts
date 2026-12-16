const SLOT = 5 * 60 * 1000;
// Home Assistant compiles its statistics 10 seconds after every 5 minutes: time for a slow one to write them
const COMPILED_AFTER = 60 * 1000;

/**
 * The same for two requests of statistics that get the same rows: Home Assistant compiles new ones every 5 minutes at
 * most, and every period starts on a multiple of 5 minutes, so between two of them a window that moves with now still
 * holds the same periods. A window right on one is apart: it takes in, or leaves out, the period starting there.
 */
export function statisticsSlot(start: number, end: number, now: number): string {
  const between = (ts: number) => `${Math.floor(ts / SLOT)}-${Math.ceil(ts / SLOT)}`;
  return `${between(start)}:${between(end)}:${Math.floor((now - COMPILED_AFTER) / SLOT)}`;
}
