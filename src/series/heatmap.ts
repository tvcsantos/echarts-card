import { ChartCardExternalConfig } from '../types/types-config';
import { ChartCardSeriesConfig, EntityCachePoints } from '../types/types';
import { addDuration, Duration, parseDuration } from '../data/duration';
import { DEFAULT_DURATION, DEFAULT_STATISTICS_PERIOD, HOUR_24 } from '../card/const';
import { STATISTICS_PERIOD_DURATION } from '../data/column-buckets';

/** A cell of a heatmap: the bucket of a series, from `start` to `end`, and its value */
export interface HeatmapCell {
  start: number;
  end: number;
  value: number;
}

/** A cell of a heatmap with `rows: hours`: its day (a column) and its time of the day (a row) */
export interface HourCell extends HeatmapCell {
  day: number;
  slot: number;
}

// The bounds of the colors of a row: its lowest and highest values
export interface HeatmapScale {
  min: number;
  max: number;
}

// Default height of a heatmap with a row per series: like a timeline, a row per series and room for the time axis
export const HEATMAP_ROW_HEIGHT = 32;
export const HEATMAP_AXIS_HEIGHT = 50;
// The faintest color of a row without color_threshold, at its lowest value: its color at this opacity
export const HEATMAP_MIN_OPACITY = 0.12;

const UNSUPPORTED_OPTIONS = ['stacked', 'yaxis'] as const;
const UNSUPPORTED_SERIES_OPTIONS = ['type', 'invert', 'range', 'compare', 'stack_group'] as const;
const UNSUPPORTED_SHOW_OPTIONS = ['in_brush', 'extremas', 'chart_stats'] as const;

/** The rows of a heatmap: a row per series (the default), or a row per time of the day */
export function heatmapRows(config: Pick<ChartCardExternalConfig, 'heatmap'>): 'series' | 'hours' {
  return config.heatmap?.rows === 'hours' ? 'hours' : 'series';
}

/** Why a `chart_type: heatmap` config can't be drawn, or undefined when it can. */
export function heatmapConfigError(config: ChartCardExternalConfig): string | undefined {
  if (config.chart_type !== 'heatmap') {
    return config.heatmap !== undefined ? 'heatmap is only supported with chart_type: heatmap' : undefined;
  }
  const notSupported = (name: string) => `${name} is not supported with chart_type: heatmap`;
  const option = UNSUPPORTED_OPTIONS.find((name) => config[name] !== undefined && config[name] !== false);
  if (option) return notSupported(option);
  const series = config.series || [];
  for (const [index, serie] of series.entries()) {
    const own = UNSUPPORTED_SERIES_OPTIONS.find((name) => serie[name] !== undefined);
    if (own) return notSupported(`series[${index}].${own}`);
    const show = UNSUPPORTED_SHOW_OPTIONS.find(
      (name) => serie.show?.[name] !== undefined && serie.show?.[name] !== false,
    );
    if (show) return notSupported(`series[${index}].show.${show}`);
    if (serie.group_by?.func === 'raw') {
      return `series[${index}].group_by.func: 'raw' is not supported with chart_type: heatmap, its cells are buckets`;
    }
    if (serie.group_by?.align && serie.group_by.align !== 'start') {
      return notSupported(`series[${index}].group_by.align: ${serie.group_by.align}`);
    }
  }
  if (heatmapRows(config) === 'hours') {
    const inChart = series.filter((serie) => serie.show?.in_chart !== false);
    if (inChart.length > 1) return 'heatmap.rows: hours shows one series, set show.in_chart: false on the others';
    for (const [index, serie] of series.entries()) {
      const name = `series[${index}].group_by.duration`;
      const error = hourSlotError(parseDuration(heatmapBucket(serie), name), index);
      if (error) return error;
    }
  }
  return undefined;
}

/** How long a cell of a series lasts: its `group_by.duration`, else the period of its statistics, else 1h */
export function heatmapBucket(
  serie: Pick<ChartCardSeriesConfig, 'statistics'> & { group_by?: { duration?: string } },
): string {
  return (
    serie.group_by?.duration ||
    (serie.statistics
      ? STATISTICS_PERIOD_DURATION[serie.statistics.period || DEFAULT_STATISTICS_PERIOD]
      : DEFAULT_DURATION)
  );
}

/**
 * Why the `group_by.duration` of a series can't cut the days of a heatmap with `rows: hours` into rows: it must be
 * shorter than a day and fit a whole number of times in one, like 15min, 1h or 3h
 */
export function hourSlotError(duration: Duration, index: number): string | undefined {
  if (duration.calendar || !(duration.ms >= 60000) || duration.ms >= HOUR_24 || HOUR_24 % duration.ms !== 0) {
    return `series[${index}].group_by.duration must divide a day (like 30min, 1h or 3h) with heatmap.rows: hours`;
  }
  return undefined;
}

/**
 * The cells of a row: one per bucket of its series with a value (none for a gap). A bucket starts at its point and
 * lasts its `group_by` duration (calendar durations in the browser's time zone, where the chart draws), cut to the
 * chart
 */
export function seriesCells(points: EntityCachePoints, bucket: Duration, min: number, max: number): HeatmapCell[] {
  const cells: HeatmapCell[] = [];
  for (const [time, value] of points) {
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    const start = Math.max(time, min);
    const end = Math.min(addDuration(time, bucket), max);
    if (end > start) cells.push({ start, end, value });
  }
  return cells;
}

/** The midnights (in the browser's time zone) of the days the chart covers, from `min` to `max` */
export function heatmapDays(min: number, max: number): number[] {
  const days: number[] = [];
  if (!(max > min)) return days;
  const day = new Date(min);
  day.setHours(0, 0, 0, 0);
  // a day at a time, not 24h: the days of a change of time are 23h or 25h long
  while (day.getTime() < max) {
    days.push(day.getTime());
    day.setDate(day.getDate() + 1);
  }
  return days;
}

/**
 * The cells of a heatmap with `rows: hours`: a bucket's day is its column, its time of the day its row (`slot` lasts
 * `slotMs`), read on the clock: the hour a change of time repeats lands on the same row, and its last bucket is kept
 */
export function hourCells(points: EntityCachePoints, slotMs: number, days: number[]): HourCell[] {
  const cells = new Map<string, HourCell>();
  if (!days.length || !(slotMs > 0)) return [];
  const first = days[0];
  const dayIndex = new Map(days.map((day, index) => [day, index]));
  for (const [time, value] of points) {
    if (typeof value !== 'number' || !Number.isFinite(value) || time < first) continue;
    const date = new Date(time);
    const minutes = date.getHours() * 60 + date.getMinutes();
    date.setHours(0, 0, 0, 0);
    const day = dayIndex.get(date.getTime());
    if (day === undefined) continue;
    const slot = Math.floor((minutes * 60000) / slotMs);
    cells.set(`${day}/${slot}`, { day, slot, value, start: time, end: time + slotMs });
  }
  return [...cells.values()];
}

/**
 * The bounds of the colors of each row: its series' `min` and `max` when set, otherwise the lowest and highest values
 * of all the rows, so that the same color is the same value everywhere in the chart
 */
export function heatmapScales(
  series: Pick<ChartCardSeriesConfig, 'min' | 'max'>[],
  cells: HeatmapCell[][],
): HeatmapScale[] {
  let lowest = Infinity;
  let highest = -Infinity;
  cells.forEach((row) =>
    row.forEach(({ value }) => {
      if (value < lowest) lowest = value;
      if (value > highest) highest = value;
    }),
  );
  return series.map((serie) => {
    const min = typeof serie.min === 'number' ? serie.min : lowest;
    const max = typeof serie.max === 'number' ? serie.max : highest;
    return { min: Number.isFinite(min) ? min : 0, max: Number.isFinite(max) ? max : 0 };
  });
}

/** Where a value sits on the scale of its row, from 0 (its min, or under) to 1 (its max, or over) */
export function scalePosition(value: number, { min, max }: HeatmapScale): number {
  if (!(max > min)) return 1;
  return Math.min(Math.max((value - min) / (max - min), 0), 1);
}

/** Default height of a heatmap with a row per series, in px */
export function heatmapHeight(rows: number): number {
  return Math.max(rows, 1) * HEATMAP_ROW_HEIGHT + HEATMAP_AXIS_HEIGHT;
}
