import { HomeAssistant } from 'custom-card-helpers';
import { moment } from '../card/const';
import { evalString } from '../data/eval-hass';
import { ChartCardConfig } from '../types/types';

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

// `modern_tooltip.time_format`: the time in the tooltip's title, a moment format, or `EVAL:` code giving a function of
// the time (a Date) and hass. undefined without one: the card's own format then
export function tooltipTimeFormatter(
  config: ChartCardConfig,
  hass: HomeAssistant | undefined,
): ((time: number) => string) | undefined {
  const format = config.modern_tooltip?.time_format;
  if (!format) return undefined;
  if (!format.trim().startsWith('EVAL:')) return (time) => moment(time).format(format);
  const fn = evalString(format, hass as HomeAssistant) as (time: Date, hass: HomeAssistant | undefined) => unknown;
  return (time) => String(fn(new Date(time), hass));
}
