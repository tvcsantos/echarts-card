import { describe, expect, it } from 'vitest';
import { CandlePoint, ChartCardConfig, RangePoint } from '../types/types';
import type { ChartRenderData } from '../layouts/chart-options';
import { downsamplePoints, downsampleRenderData, mergeBands, mergeCandles, mergeSize } from './downsample';

const config = (downsample: ChartCardConfig['downsample'], chart_type?: string) =>
  ({ downsample, chart_type }) as unknown as ChartCardConfig;

// `count` candles a minute apart, rising
const candles = (count: number): CandlePoint[] =>
  Array.from({ length: count }, (_, i) => [i * 60e3, [i, i + 2, i - 1, i + 1]]);
const bands = (count: number): RangePoint[] => Array.from({ length: count }, (_, i) => [i * 60e3, [i, i + 5]]);

describe('mergeCandles', () => {
  it('merges neighbouring candles into one: the first open, the highest high, the lowest low, the last close', () => {
    const merged = mergeCandles(
      [
        [0, [10, 14, 9, 12]],
        [1, [12, 18, 11, 13]],
        [2, [13, 15, 7, 8]],
        [3, [8, 9, 6, 7]],
      ],
      3,
    );
    expect(merged).toEqual([
      [0, [10, 18, 7, 8]],
      [3, [8, 9, 6, 7]],
    ]);
  });

  it('leaves out the gaps, and keeps a gap where every candle is one', () => {
    const merged = mergeCandles(
      [
        [0, [null, null, null, null]],
        [1, [12, 18, 11, 13]],
        [2, [null, null, null, null]],
        [3, [null, null, null, null]],
      ],
      2,
    );
    expect(merged).toEqual([
      [0, [12, 18, 11, 13]],
      [2, [null, null, null, null]],
    ]);
  });

  it('keeps the candles as they are for a size of 1', () => {
    const all = candles(5);
    expect(mergeCandles(all, 1)).toBe(all);
  });
});

describe('mergeBands', () => {
  it('merges neighbouring points into one: the lowest low, the highest high', () => {
    expect(
      mergeBands(
        [
          [0, [3, 8]],
          [1, [1, 6]],
          [2, [null, null]],
          [3, [4, 9]],
        ],
        2,
      ),
    ).toEqual([
      [0, [1, 8]],
      [2, [4, 9]],
    ]);
  });
});

describe('mergeSize', () => {
  it('is 1 up to the threshold, else enough to keep about the target', () => {
    expect(mergeSize(candles(1000), undefined, 1000, 500)).toBe(1);
    expect(mergeSize(candles(1001), undefined, 1000, 500)).toBe(3);
    expect(mergeSize(candles(5000), undefined, 1000, 500)).toBe(10);
  });

  it('counts the points in the window only', () => {
    // 5000 points, 1201 of them in the window
    expect(mergeSize(candles(5000), [0, 1200 * 60e3], 1000, 500)).toBe(3);
    expect(mergeSize(candles(5000), [0, 999 * 60e3], 1000, 500)).toBe(1);
  });
});

describe('downsamplePoints', () => {
  it('is 500 by default, else downsample.points', () => {
    expect(downsamplePoints(config(true))).toBe(500);
    expect(downsamplePoints(config({ points: 300 }))).toBe(300);
  });
});

describe('downsampleRenderData', () => {
  const data = (zoomWindow?: [number, number]) =>
    ({
      candles: [candles(5000), undefined],
      ranges: [undefined, bands(5000)],
      brushCandles: [candles(5000)],
      brushRanges: [],
      zoomWindow,
    }) as unknown as ChartRenderData;

  it('merges the candles and the bands of more than threshold points to about points', () => {
    const drawn = downsampleRenderData(config(true), data());
    expect(drawn.candles?.[0]).toHaveLength(500);
    expect(drawn.candles?.[1]).toBeUndefined();
    expect(drawn.ranges?.[1]).toHaveLength(500);
    expect(drawn.brushCandles?.[0]).toHaveLength(500);
    expect(downsampleRenderData(config({ points: 250 }), data()).candles?.[0]).toHaveLength(250);
  });

  it('merges the zoomed window again, with fewer points in it: the brush keeps the whole chart', () => {
    const drawn = downsampleRenderData(config(true), data([0, 1200 * 60e3]));
    // 1201 candles in the window: 3 merged into one
    expect(drawn.candles?.[0]).toHaveLength(Math.ceil(5000 / 3));
    expect(drawn.brushCandles?.[0]).toHaveLength(500);
    // fewer than threshold in the window: as they are
    expect(downsampleRenderData(config(true), data([0, 600 * 60e3])).candles?.[0]).toHaveLength(5000);
  });

  it('merges within the brush selection without a zoom', () => {
    const drawn = downsampleRenderData(config(true), { ...data(), brushWindow: [0, 1200 * 60e3] });
    expect(drawn.candles?.[0]).toHaveLength(Math.ceil(5000 / 3));
  });

  it('changes nothing without downsample, nor on a timeline', () => {
    const plain = data();
    expect(downsampleRenderData(config(undefined), plain)).toBe(plain);
    expect(downsampleRenderData(config(true, 'timeline'), plain)).toBe(plain);
  });
});
