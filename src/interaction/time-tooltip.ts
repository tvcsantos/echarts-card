import { HomeAssistant } from 'custom-card-helpers';
import { moment } from '../card/const';
import { evalString, isCode, liveHass } from '../data/eval-hass';
import { ChartCardConfig } from '../types/types';
import { momentLocale } from '../utils/moment-names';
import { getLang } from '../utils/utils';

// Where `time` is on the page over the plot, the reverse of hoverTime. undefined when the plot doesn't show it
export function timeClientX(time: number, plotLeft: number, width: number, minX: number, maxX: number) {
  if (time < minX || time > maxX) return undefined;
  return plotLeft + ((time - minX) / (maxX - minX)) * width;
}

// Whether a chart from `minX` to `maxX` covers more than one day of the browser's calendar. The end is left out, so a
// whole day ending at the next midnight is one day
export function spansDays(minX: number, maxX: number): boolean {
  return new Date(minX).toDateString() !== new Date(Math.max(minX, maxX - 1)).toDateString();
}

// `modern_tooltip.enabled`: the card's tooltip, with every series at the time under the mouse, unless set to false.
// Then ECharts' own tooltip shows, for the series having a point at that time
export function timeTooltipOn(config: ChartCardConfig): boolean {
  return config.modern_tooltip?.enabled !== false;
}

// `modern_tooltip.time_format`: the time in the tooltip's title, a moment format (its day and month names in the card's
// language), or code (`[[[ ]]]` or `EVAL:`) giving a function of the time (a Date) and hass. undefined without one: the
// card's own format then. `card` is `this` in the code
export function tooltipTimeFormatter(
  config: ChartCardConfig,
  hass: HomeAssistant | undefined,
  card?: unknown,
): ((time: number) => string) | undefined {
  const format = config.modern_tooltip?.time_format;
  if (!format) return undefined;
  if (!isCode(format)) {
    const locale = momentLocale(getLang(config, hass));
    return (time) => moment(time).locale(locale).format(format);
  }
  const codeHass = liveHass(() => hass, { card, variables: config.variables }).hass;
  const fn = evalString(format, codeHass, 'time') as (time: Date, hass: HomeAssistant | undefined) => unknown;
  return (time) => String(fn(new Date(time), codeHass));
}

// How far the tooltip stays from the pointer: a finger covers more than a mouse's tip, and the tooltip went under it
export function tooltipGap(ev: Event): number {
  return 'touches' in ev || (ev as PointerEvent).pointerType === 'touch' ? 40 : 12;
}

// Where the tooltip of `size` goes, `gap` px from the pointer and inside `box` (the chart): beside the pointer,
// vertically centered on it, on its right in the left half of the chart and on its left in the right half; above or
// below it, centered on it, when it fits on neither side
export function placeTooltip(
  size: { width: number; height: number },
  box: { left: number; right: number; top: number; bottom: number },
  pointer: { x: number; y: number },
  gap: number,
): { left: number; top: number } {
  const clampTop = (top: number) => Math.max(box.top, Math.min(top, box.bottom - size.height));
  const side = pointer.x < (box.left + box.right) / 2 ? pointer.x + gap : pointer.x - gap - size.width;
  if (side >= box.left && side + size.width <= box.right) {
    return { left: side, top: clampTop(pointer.y - size.height / 2) };
  }
  const centered = Math.max(box.left, Math.min(pointer.x - size.width / 2, box.right - size.width));
  const above = pointer.y - gap - size.height;
  return { left: centered, top: above >= box.top ? above : clampTop(pointer.y + gap) };
}
