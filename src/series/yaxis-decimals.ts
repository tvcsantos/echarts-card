import { FrontendLocaleData } from 'custom-card-helpers';
import { myFormatNumber } from '../utils/utils';

// The y-axis labels without `decimals`: the card kept the steps of the axis at 0.1 or more and wrote its labels with
// one decimal. A small range got few labels, whole-number data got a needless ".0", and a min or max from the data
// close to a tick showed the same label twice (18.26 and 18.3 both "18.3"). Each axis now gets the decimals its
// labels need.

const MAX_DECIMALS = 6;

// The steps ECharts rounds the scale to (1, 2, 3, 5) and `force_nice_scale` (2.5 too), times a power of ten
const ROUND_STEPS = [1, 2, 2.5, 3, 5];

// The decimals of the labels of `ticks`, at least `base`. A round step (0.05, 0.25...) is shown exactly. Then, more
// while two labels would be the same: ECharts adds the min and max of the axis as ticks, between its round ones.
export function tickDecimals(ticks: number[], base: number): number {
  // The step: the largest gap, as the min and max of the axis are closer to the ticks next to them
  const step = Math.max(0, ...ticks.slice(1).map((tick, index) => Math.abs(tick - ticks[index])));
  let decimals = base;
  if (step) {
    const exponent = Math.floor(Math.log10(step));
    const msd = Number((step / 10 ** exponent).toPrecision(6));
    if (ROUND_STEPS.includes(msd)) decimals = Math.max(base, (msd === 2.5 ? 1 : 0) - exponent);
  }
  for (decimals = Math.min(decimals, MAX_DECIMALS); decimals < MAX_DECIMALS; decimals++) {
    const labels = ticks.map((tick) => tick.toFixed(decimals));
    if (new Set(labels).size === labels.length) return decimals;
  }
  return MAX_DECIMALS;
}

// Whether the values drawn on an axis are all whole numbers: its labels then have no decimals, unless its step does
export function wholeNumbers(values: unknown[]): boolean {
  return values.every((value) => typeof value !== 'number' || Number.isInteger(value));
}

// The label of `value`, with as many decimals on every tick, in the number format of the user's profile
// (RomRider/apexcharts-card#1398)
export function axisLabel(value: number, locale: FrontendLocaleData | undefined, decimals: number): string {
  // A category axis (`echarts_config`) gives text
  if (typeof value !== 'number' || !Number.isFinite(value)) return myFormatNumber(value, locale, decimals) || '';
  // Rounded first: no "-0.0" from -0 or a tick a hair below zero
  const rounded = Number(value.toFixed(decimals)) || 0;
  // Home Assistant's `none` format drops the ending zeros, and the labels no longer line up: 0.5 under 0.25
  if ((locale?.number_format as string | undefined) === 'none') return rounded.toFixed(decimals);
  return myFormatNumber(rounded, locale, decimals) || '';
}
