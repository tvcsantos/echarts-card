import { describe, expect, it } from 'vitest';
import { ChartRenderData, hoveredPoints, tooltipReach } from './chart-options';
import { ChartCardConfig, ChartCardSeriesConfig } from '../types/types';

const H = 3600e3;

// The series and the position of each point listed
const listed = (...args: Parameters<typeof hoveredPoints>) =>
  hoveredPoints(...args).map(({ index, j }) => ({ index, j }));

function makeConfig(types: ChartCardSeriesConfig['type'][]): ChartCardConfig {
  const series = types.map((type, index) => ({ entity: `sensor.s${index}`, type, index }));
  return { series, series_in_graph: series } as unknown as ChartCardConfig;
}

function makeData(extra: Partial<ChartRenderData>): ChartRenderData {
  return { series: [], ranges: [], candles: [], ...extra } as unknown as ChartRenderData;
}

describe('tooltipReach', () => {
  it('is half the smallest spacing of the points of a column or a candle', () => {
    const points: [number, unknown][] = [
      [0, 1],
      [H, 1],
      [3 * H, 1],
    ];
    expect(tooltipReach('column', points)).toBe(H / 2);
    expect(tooltipReach('candlestick', points)).toBe(H / 2);
  });

  it('is endless for a line, an area or a band, drawn across the holes', () => {
    expect(tooltipReach('line', [[0, 1]])).toBe(Infinity);
    expect(tooltipReach(undefined, [[0, 1]])).toBe(Infinity);
    expect(tooltipReach('area', [[0, 1]])).toBe(Infinity);
    expect(tooltipReach('rangeArea', [[0, [1, 2]]])).toBe(Infinity);
  });
});

describe('hoveredPoints', () => {
  // A line at every hour, and columns at 0h, 1h, then 4h and 5h: none at 2h and 3h
  const config = makeConfig(['line', 'column']);
  const line: [number, number | null][] = [0, 1, 2, 3, 4, 5].map((i) => [i * H, i]);
  const columns: [number, number | null][] = [0, 1, 4, 5].map((i) => [i * H, 10 * i]);
  const names = ['Line', 'Columns'];

  it('lists the nearest point of each series', () => {
    expect(listed(config, makeData({ series: [line, columns] }), names, H)).toEqual([
      { index: 0, j: 1 },
      { index: 1, j: 1 },
    ]);
  });

  it('leaves out a column across a hole in its data, but not a line', () => {
    expect(listed(config, makeData({ series: [line, columns] }), names, 2.5 * H)).toEqual([{ index: 0, j: 2 }]);
  });

  it('lists a column within its slot', () => {
    expect(listed(config, makeData({ series: [line, columns] }), names, 4.4 * H)).toEqual([
      { index: 0, j: 4 },
      { index: 1, j: 2 },
    ]);
  });

  it('leaves out a point without a value and a hidden series', () => {
    const gap: [number, number | null][] = line.map(([x, y]) => [x, x === H ? null : y]);
    expect(listed(config, makeData({ series: [gap, columns] }), names, H)).toEqual([{ index: 1, j: 1 }]);
    const hidden = makeData({ series: [line, columns], isVisible: (name) => name !== 'Columns' });
    expect(listed(config, hidden, names, H)).toEqual([{ index: 0, j: 1 }]);
  });

  it('reads the bands and the candles, and leaves out an empty one', () => {
    const both = makeConfig(['rangeArea', 'candlestick']);
    const data = makeData({
      series: [[], []],
      ranges: [
        [
          [0, [1, 2]],
          [H, [null, null]],
        ],
        undefined,
      ],
      candles: [
        undefined,
        [
          [0, [1, 2, 0, 1]],
          [H, [1, 3, 0, 2]],
        ],
      ],
    });
    expect(listed(both, data, names, 0)).toEqual([
      { index: 0, j: 0 },
      { index: 1, j: 0 },
    ]);
    expect(listed(both, data, names, H)).toEqual([{ index: 1, j: 1 }]);
  });

  // A band drawn only while its series is on carries the value of its series (RomRider/apexcharts-card#1390)
  it('lists a band where it is not drawn but its series has a value, not before its first state', () => {
    const band = makeConfig(['rangeArea']);
    const data = makeData({
      series: [[]],
      ranges: [
        [
          [0, [null, null], null],
          [H, [1, 2], 1],
          [2 * H, [null, null], 0],
        ] as never,
      ],
    });
    expect(listed(band, data, ['Band'], 0)).toEqual([]);
    expect(listed(band, data, ['Band'], H)).toEqual([{ index: 0, j: 1 }]);
    expect(listed(band, data, ['Band'], 2 * H)).toEqual([{ index: 0, j: 2 }]);
  });
});
