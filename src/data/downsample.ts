import { CandlePoint, ChartCardConfig, RangePoint } from '../types/types';
import type { ChartRenderData } from '../layouts/chart-options';

export const DOWNSAMPLE_THRESHOLD = 1000;
export const DOWNSAMPLE_POINTS = 500;

/*
  The `downsample` option: how many points a series needs before it's drawn with fewer of them, or undefined when it
  is off. Never on a timeline, whose bars would merge. The line, area and column series above it get ECharts'
  `sampling`, which draws about one point per pixel of the chart, and samples the zoomed window again when you zoom
  in. The candlestick and rangeArea series, which ECharts doesn't sample, are merged by the card (see
  downsampleRenderData).
*/
export function downsampleThreshold(config: ChartCardConfig): number | undefined {
  if (!config.downsample || config.chart_type === 'timeline') return undefined;
  const options = typeof config.downsample === 'object' ? config.downsample : {};
  return options.threshold ?? DOWNSAMPLE_THRESHOLD;
}

/** `downsample.points`: how many candles or band points a merged series keeps in the window shown */
export function downsamplePoints(config: ChartCardConfig): number {
  const options = typeof config.downsample === 'object' ? config.downsample : {};
  return Math.max(1, options.points ?? DOWNSAMPLE_POINTS);
}

/**
 * How many neighbouring points to merge into one: 1 (none) unless the series has more than `threshold` points in
 * `window` (all of them without one), else enough to keep about `target` there
 */
export function mergeSize(
  points: [number, unknown][],
  window: [number, number] | undefined,
  threshold: number,
  target: number,
): number {
  const shown = window ? points.filter(([x]) => x >= window[0] && x <= window[1]).length : points.length;
  return shown > threshold ? Math.ceil(shown / target) : 1;
}

// Merges each run of `size` points into one, at the time of the first: `merge` gets the values of those that have one
function mergeRuns<V extends (number | null)[]>(
  points: [number, V][],
  size: number,
  merge: (values: { [K in keyof V]: number }[]) => V | undefined,
  empty: V,
): [number, V][] {
  if (size <= 1) return points;
  const merged: [number, V][] = [];
  for (let i = 0; i < points.length; i += size) {
    const run = points.slice(i, i + size);
    const values = run
      .map(([, value]) => value)
      .filter((value): value is { [K in keyof V]: number } & V => value.every((v) => v !== null));
    merged.push([run[0][0], (values.length && merge(values)) || empty]);
  }
  return merged;
}

/** Neighbouring candles merged into one: the first open, the highest high, the lowest low, the last close */
export function mergeCandles(candles: CandlePoint[], size: number): CandlePoint[] {
  return mergeRuns(
    candles,
    size,
    (values) => [
      values[0][0],
      Math.max(...values.map(([, h]) => h)),
      Math.min(...values.map(([, , l]) => l)),
      values[values.length - 1][3],
    ],
    [null, null, null, null],
  );
}

/** Neighbouring points of a band merged into one: the lowest low, the highest high */
export function mergeBands(points: RangePoint[], size: number): RangePoint[] {
  return mergeRuns(
    points,
    size,
    (values) => [Math.min(...values.map(([low]) => low)), Math.max(...values.map(([, high]) => high))],
    [null, null],
  );
}

/**
 * The data as drawn with `downsample`: the candles and the bands with more than its `threshold` in the window shown
 * (the zoom, else the brush's selection, else the whole chart) merged to about its `points` there. Line, area and
 * column series are left to ECharts' `sampling`. The brush merges over the whole chart. Unchanged without
 * `downsample`
 */
export function downsampleRenderData(config: ChartCardConfig, data: ChartRenderData): ChartRenderData {
  const threshold = downsampleThreshold(config);
  if (threshold === undefined) return data;
  const target = downsamplePoints(config);
  const window = data.zoomWindow ?? data.brushWindow;
  const merge = <P extends [number, unknown]>(
    list: (P[] | undefined)[] | undefined,
    fn: (points: P[], size: number) => P[],
    shown: [number, number] | undefined,
  ) => list?.map((points) => points && fn(points, mergeSize(points, shown, threshold, target)));
  return {
    ...data,
    candles: merge(data.candles, mergeCandles, window),
    ranges: merge(data.ranges, mergeBands, window),
    brushCandles: merge(data.brushCandles, mergeCandles, undefined),
    brushRanges: merge(data.brushRanges, mergeBands, undefined),
  };
}
