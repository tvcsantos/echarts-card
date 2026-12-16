import { HomeAssistant } from 'custom-card-helpers';
import {
  ChartCardConfig,
  ChartCardSeriesConfig,
  ChartCardYAxis,
  EntityCachePoints,
  minmax_type,
  YAxisBound,
} from '../types/types';
import { evalString, isCode } from '../data/eval-hass';

// The series drawn against `axis`, leaving out those `hidden` in the chart (from the legend or with
// `hidden_by_default`). `series_id` lists the positions in `series_in_graph` of the series drawn against the axis. Their `index` is their position in `series`, which the card's per-series arrays (graphs,
// offsets...) use; `series_id` and `hidden` count the series in the chart only.
export function axisSeries(
  config: ChartCardConfig,
  axis: ChartCardYAxis,
  hidden: number[] = [],
): ChartCardSeriesConfig[] {
  return (axis.series_id || []).flatMap((id) => (hidden.includes(id) ? [] : config.series_in_graph[id] || []));
}

// The points of a series as they are stacked: between `start` and `end`, at the time they are drawn at, and
// with the stack group they belong to (see `stackName()` in chart-options).
export function stackedPoints(
  serie: ChartCardSeriesConfig,
  history: EntityCachePoints,
  start: number,
  end: number,
  offset = 0,
  // Where a point is drawn, undefined for one the chart has no date for (see offsetPointTime)
  drawnAt: (ts: number) => number | undefined = (ts) => ts - offset,
): { group?: string; data: EntityCachePoints } {
  const data: EntityCachePoints = history
    .filter(([ts]) => ts >= start + offset && ts <= end + offset)
    .flatMap(([ts, value]) => {
      const x = drawnAt(ts);
      return x === undefined ? [] : [[x, serie.invert && value !== null ? -value : value] as EntityCachePoints[number]];
    });
  return { group: serie.type === 'column' ? serie.stack_group : undefined, data };
}

// The range a stacked y-axis needs. At each timestamp, the positive values of a stack add up above zero and the
// negative ones below it. Series only stack with the series of the same `group`.
export function stackedMinMax(
  series: { group?: string; data: EntityCachePoints }[],
): { min: number; max: number } | undefined {
  const sums = new Map<string, { pos: number; neg: number }>();
  series.forEach((serie) => {
    serie.data.forEach(([ts, value]) => {
      if (value === null) return;
      const key = `${serie.group ?? ''}|${ts}`;
      const sum = sums.get(key) || { pos: 0, neg: 0 };
      if (value >= 0) sum.pos += value;
      else sum.neg += value;
      sums.set(key, sum);
    });
  });
  if (sums.size === 0) return undefined;
  let min = 0;
  let max = 0;
  sums.forEach(({ pos, neg }) => {
    min = Math.min(min, neg);
    max = Math.max(max, pos);
  });
  return { min, max };
}

// ECharts rounds the ends of an axis it computes itself, but not the `min`/`max` the card gives it. So with a
// `yaxis`'s `force_nice_scale` (upstream's `forceNiceScale`), the card rounds them out to a multiple of a nice step (1,
// 2, 5 or 10 times a power of 10) for about `ticks` ticks, the way ApexCharts does. An end that must not move (`keepMin`,
// `keepMax`: a fixed `min`/`max`) stays, and the other one is rounded with the same step.
// `ticks` in the result is the number of steps between `min` and `max`.
// With several axes, all of them get the ticks of the first one (see _computeYAxisAutoMinMax): `exactTicks` then fits exactly
// `ticks` nice steps (2.5 is allowed too), starting from zero when it can, or else centred on the data.
const NICE_MSD = [1, 1, 2, 5, 5, 5, 10, 10, 10, 10, 10];
const EXACT_STEPS = [1, 2, 2.5, 5, 10];

// toPrecision drops the float noise of the multiplications (0.1 * 3 = 0.30000000000000004)
const clean = (value: number) => Number(value.toPrecision(12));

export function niceMinMax(
  min: number,
  max: number,
  {
    keepMin = false,
    keepMax = false,
    ticks = 6,
    exactTicks = false,
  }: { keepMin?: boolean; keepMax?: boolean; ticks?: number; exactTicks?: boolean } = {},
): { min: number; max: number; ticks?: number } {
  if (!(max > min) || (keepMin && keepMax)) return { min, max, ticks: exactTicks ? ticks : undefined };
  // Like ApexCharts, start from zero when the range almost reaches it
  if (!keepMin && min > 0 && min / (max - min) < 0.15) min = 0;
  if (!keepMax && max < 0 && -max / (max - min) < 0.15) max = 0;
  const rough = (max - min) / ticks;
  const magPow = Math.pow(10, Math.floor(Math.log10(rough)));
  if (!exactTicks) {
    const step = NICE_MSD[Math.ceil(clean(rough / magPow))] * magPow;
    const nice = {
      min: keepMin ? min : clean(step * Math.floor(clean(min / step))),
      max: keepMax ? max : clean(step * Math.ceil(clean(max / step))),
    };
    return { ...nice, ticks: Math.round((nice.max - nice.min) / step) };
  }
  for (let pow = magPow; ; pow *= 10) {
    for (const msd of EXACT_STEPS) {
      const step = clean(msd * pow);
      const span = step * ticks;
      if (span < max - min) continue;
      if (keepMin) return { min, max: clean(min + span), ticks };
      if (keepMax) return { min: clean(max - span), max, ticks };
      // The multiples of `step` the axis can start from and still reach `max`
      const lowest = Math.ceil(clean((max - span) / step));
      const highest = Math.floor(clean(min / step));
      if (lowest > highest) continue;
      let start = Math.round(((min + max) / 2 - span / 2) / step);
      if (lowest <= 0 && highest >= 0) start = 0;
      start = Math.min(Math.max(start, lowest), highest);
      return { min: clean(start * step), max: clean(start * step + span), ticks };
    }
  }
}

/**
 * The bounds of the y-axes with `force_nice_scale` rounded out to nice values (see niceMinMax), the others' as they
 * are. `ranges` holds the bounds the card worked out for each axis, `shown` whether an axis has visible series. A fixed
 * bound, or one set by an entity, stays as it is. With several axes, those with `force_nice_scale` get the ticks of the
 * first axis that has visible series, so that its grid lines match them: `interval` is then the gap between two ticks.
 * The ticks asked for with `echarts_config.splitNumber`, upstream's `tickAmount`, are kept.
 */
export function niceYAxisRanges(
  axes: ChartCardYAxis[],
  ranges: { min?: number; max?: number }[],
  shown: boolean[],
): { min?: number; max?: number; interval?: number }[] {
  const multiple = axes.length > 1;
  // `undefined`: the first axis with visible series wasn't reached yet, `null`: its ticks are left to ECharts
  let sharedTicks: number | null | undefined;
  return axes.map((yaxis, index) => {
    const range = ranges[index] ?? {};
    const userTicks = (yaxis.echarts_config as { splitNumber?: unknown } | undefined)?.splitNumber;
    const ownTicks = typeof userTicks === 'number' ? userTicks : undefined;
    const first = multiple && sharedTicks === undefined && !!shown[index];
    if (first) sharedTicks = ownTicks ?? null;
    if (!yaxis.force_nice_scale || range.min === undefined || range.max === undefined) return range;
    const kept = (type: minmax_type | undefined) => type === minmax_type.FIXED || type === minmax_type.ENTITY;
    const ticks = ownTicks ?? (first ? undefined : (sharedTicks ?? undefined));
    const nice = niceMinMax(range.min, range.max, {
      keepMin: kept(yaxis.min_type),
      keepMax: kept(yaxis.max_type),
      ticks,
      exactTicks: ticks !== undefined,
    });
    if (!multiple || nice.ticks === undefined || !(nice.max > nice.min)) return { min: nice.min, max: nice.max };
    if (first) sharedTicks = nice.ticks;
    return { min: nice.min, max: nice.max, interval: clean((nice.max - nice.min) / nice.ticks) };
  });
}

// A y-axis `min` or `max` as the card's config gives it:
// - not set or `auto`: the bound of the data,
// - a number: that number,
// - `~90`: at least down to (`min`) or up to (`max`) 90, further if the data goes further,
// - `|+10|`: the bound of the data, plus 10,
// - an entity id: the state of the entity, read from `hass` each time. `~` and `| |` take one too, with or
//   without a sign: `~input_number.min`, `|-input_number.margin|`.
// - `[[[ ... ]]]` or `EVAL:function (value) {...}`: what the code returns for the bound of the data (`value`).
//   It can use `hass` (see `liveHass`). An `EVAL:` that gives a number is a fixed bound.
const ENTITY = '[a-z_][a-z0-9_]*\\.[a-z0-9_]+';
const NUMBER = '([+-]?)\\s*(\\d+\\.?\\d*|\\.\\d+)';

export function parseYAxisBound(value: 'auto' | number | string | undefined, hass: HomeAssistant): YAxisBound {
  if (typeof value === 'number') return { value, type: minmax_type.FIXED };
  if (value === undefined || value === 'auto') return { type: minmax_type.AUTO };
  if (typeof value === 'string') {
    const text = value.trim();
    if (isCode(text)) {
      const result = evalString(value, hass, 'value');
      if (typeof result === 'function') return { type: minmax_type.FUNCTION, function: result as YAxisBound['function'] };
      if (typeof result === 'number' && Number.isFinite(result)) return { value: result, type: minmax_type.FIXED };
      throw new Error(`Bad yaxis min/max format: ${value}`);
    }
    const read = (sign: string, entity: string) => () => {
      const state = toNumber(hass.states?.[entity]?.state);
      return state === undefined ? undefined : sign === '-' ? -state : state;
    };
    if (new RegExp(`^${ENTITY}$`).test(text)) return { type: minmax_type.ENTITY, read: read('', text) };
    const soft = text.match(new RegExp(`^~([+-]?)(${ENTITY})$`));
    if (soft) return { type: minmax_type.SOFT, read: read(soft[1], soft[2]) };
    const relative = text.match(new RegExp(`^\\|([+-]?)(${ENTITY})\\|$`));
    if (relative) return { type: minmax_type.ABSOLUTE, read: read(relative[1], relative[2]) };
    const number = ([, sign, digits]: RegExpMatchArray) => Number(sign + digits);
    const softNumber = text.match(new RegExp(`^~\\s*${NUMBER}$`));
    if (softNumber) return { type: minmax_type.SOFT, value: number(softNumber) };
    const relativeNumber = text.match(new RegExp(`^\\|\\s*${NUMBER}\\s*\\|$`));
    if (relativeNumber) return { type: minmax_type.ABSOLUTE, value: number(relativeNumber) };
  }
  throw new Error(`Bad yaxis min/max format: ${value}`);
}

// A number, from a number or a string of one. `Number()` alone would make 0 of `null` and `''`.
function toNumber(value: unknown): number | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? number : undefined;
}

// The bound of the axis, from `value`, the bound of the data. Not called for a fixed bound.
// An entity whose state isn't a number, or a function that throws or gives no number, leaves the bound of the data.
export function applyYAxisBound(isMin: boolean, value: number, bound: YAxisBound): number {
  if (bound.type === minmax_type.FUNCTION) {
    try {
      return toNumber(bound.function?.(value)) ?? value;
    } catch (e) {
      console.error(`echarts-card: yaxis ${isMin ? 'min' : 'max'}:`, e);
      return value;
    }
  }
  const config = bound.read ? bound.read() : bound.value;
  if (config === undefined) return value;
  switch (bound.type) {
    case minmax_type.SOFT:
      return (isMin && value > config) || (!isMin && value < config) ? config : value;
    case minmax_type.ABSOLUTE:
      return value + config;
    case minmax_type.ENTITY:
      return config;
    default:
      return value;
  }
}

// The `min` (`isMin`) or `max` of a card y-axis, as `parseYAxisBound` gave it
export function yAxisBound(yaxis: ChartCardYAxis, isMin: boolean): YAxisBound {
  return (isMin ? yaxis.min_bound : yaxis.max_bound) ?? { type: minmax_type.AUTO };
}

