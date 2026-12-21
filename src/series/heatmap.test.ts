import { afterEach, describe, expect, it } from 'vitest';
import { ChartCardExternalConfig } from '../types/types-config';
import { ChartCardSeriesConfig, EntityCachePoints } from '../types/types';
import { parseDuration } from '../data/duration';
import { configError, fillSeries } from '../card/card-defaults';
import { fixedHeight } from '../card/reserved-height';
import {
  HEATMAP_AXIS_HEIGHT,
  HEATMAP_ROW_HEIGHT,
  heatmapConfigError,
  heatmapDays,
  heatmapScales,
  hourCells,
  scalePosition,
  seriesCells,
} from './heatmap';

const H = 3600e3;
const DAY = new Date(2026, 11, 7).getTime();

const config = (options: Partial<ChartCardExternalConfig> = {}, series: object[] = [{ entity: 'sensor.a' }]) =>
  ({ type: 'custom:echarts-ha-card', chart_type: 'heatmap', series, ...options }) as ChartCardExternalConfig;

describe('heatmapConfigError', () => {
  it('takes a heatmap of series, grouped as they like', () => {
    expect(heatmapConfigError(config())).toBeUndefined();
    expect(
      heatmapConfigError(
        config({}, [{ entity: 'sensor.a', group_by: { func: 'max', duration: '1d' } }, { entity: 'sensor.b' }]),
      ),
    ).toBeUndefined();
    expect(heatmapConfigError(config({ stacked: false }))).toBeUndefined();
  });

  it('leaves the other chart types alone, unless they have heatmap options', () => {
    expect(heatmapConfigError({ ...config(), chart_type: 'timeline' })).toBeUndefined();
    expect(heatmapConfigError({ ...config({ heatmap: { rows: 'hours' } }), chart_type: undefined })).toBe(
      'heatmap is only supported with chart_type: heatmap',
    );
  });

  it('refuses what a heatmap has no room for', () => {
    expect(heatmapConfigError(config({ stacked: true }))).toBe('stacked is not supported with chart_type: heatmap');
    expect(heatmapConfigError(config({ yaxis: [{}] }))).toBe('yaxis is not supported with chart_type: heatmap');
    const serie = (options: object) => heatmapConfigError(config({}, [{ entity: 'sensor.a', ...options }]));
    expect(serie({ type: 'column' })).toBe('series[0].type is not supported with chart_type: heatmap');
    expect(serie({ invert: true })).toBe('series[0].invert is not supported with chart_type: heatmap');
    expect(serie({ compare: true })).toBe('series[0].compare is not supported with chart_type: heatmap');
    expect(serie({ show: { in_brush: true } })).toBe(
      'series[0].show.in_brush is not supported with chart_type: heatmap',
    );
    expect(serie({ show: { extremas: true } })).toBe(
      'series[0].show.extremas is not supported with chart_type: heatmap',
    );
    expect(serie({ show: { chart_stats: ['avg'] } })).toBe(
      'series[0].show.chart_stats is not supported with chart_type: heatmap',
    );
    expect(serie({ show: { in_brush: false, extremas: false } })).toBeUndefined();
  });

  it('needs buckets that start at their time', () => {
    const serie = (group_by: object) => heatmapConfigError(config({}, [{ entity: 'sensor.a', group_by }]));
    expect(serie({ func: 'raw' })).toMatch(/^series\[0\]\.group_by\.func: 'raw' is not supported/);
    expect(serie({ func: 'avg', align: 'middle' })).toBe(
      'series[0].group_by.align: middle is not supported with chart_type: heatmap',
    );
    expect(serie({ func: 'avg', align: 'start' })).toBeUndefined();
  });

  it('draws one series with rows: hours, in buckets that divide a day', () => {
    const hours = (series: object[]) => heatmapConfigError(config({ heatmap: { rows: 'hours' } }, series));
    expect(hours([{ entity: 'sensor.a' }])).toBeUndefined();
    expect(hours([{ entity: 'sensor.a' }, { entity: 'sensor.b', show: { in_chart: false } }])).toBeUndefined();
    expect(hours([{ entity: 'sensor.a' }, { entity: 'sensor.b' }])).toMatch(/^heatmap\.rows: hours shows one series/);
    for (const duration of ['15min', '30min', '45min', '2h', '3h', '12h']) {
      expect(hours([{ entity: 'sensor.a', group_by: { duration } }])).toBeUndefined();
    }
    for (const duration of ['50min', '7h', '1d', '2d', '1month', '30s']) {
      expect(hours([{ entity: 'sensor.a', group_by: { duration } }])).toBe(
        'series[0].group_by.duration must divide a day (like 30min, 1h or 3h) with heatmap.rows: hours',
      );
    }
    // the cells of daily statistics last a day
    expect(hours([{ entity: 'sensor.a', statistics: { period: 'day' } }])).toMatch(/must divide a day/);
    expect(
      hours([{ entity: 'sensor.a', statistics: { period: 'day' }, group_by: { duration: '1h' } }]),
    ).toBeUndefined();
  });

  it('is one of the mistakes of a config', () => {
    expect(configError(config({ stacked: true }))).toBe('stacked is not supported with chart_type: heatmap');
  });
});

describe('fillSeries with chart_type: heatmap', () => {
  const filled = (serie: object) => {
    const copy = { entity: 'sensor.a', ...serie } as ChartCardSeriesConfig;
    fillSeries(copy, 0, 'heatmap');
    return copy;
  };

  it('averages hourly buckets, and draws no copy of the last one', () => {
    expect(filled({})).toMatchObject({ extend_to: false, type: undefined, group_by: { duration: '1h', func: 'avg' } });
    expect(filled({ extend_to: 'end' }).extend_to).toBe(false);
    expect(filled({ group_by: { func: 'sum', duration: '1d' } }).group_by).toMatchObject({
      func: 'sum',
      duration: '1d',
    });
  });

  it('makes a cell of each statistics period', () => {
    expect(filled({ statistics: {} }).group_by.duration).toBe('1h');
    expect(filled({ statistics: { period: 'day' } }).group_by.duration).toBe('1d');
    expect(filled({ statistics: { period: '5minute' } }).group_by.duration).toBe('5min');
  });
});

describe('seriesCells', () => {
  it('gives a cell per bucket with a value, cut to the chart', () => {
    const points: EntityCachePoints = [
      [DAY - H, 1],
      [DAY, 2],
      [DAY + H, null],
      [DAY + 2 * H, 4],
      [DAY + 3 * H, Number.NaN],
    ];
    expect(seriesCells(points, parseDuration('1h', ''), DAY - H / 2, DAY + 2.5 * H)).toEqual([
      { start: DAY - H / 2, end: DAY, value: 1 },
      { start: DAY, end: DAY + H, value: 2 },
      { start: DAY + 2 * H, end: DAY + 2.5 * H, value: 4 },
    ]);
  });

  it('ends a bucket of a calendar duration on the calendar', () => {
    const start = new Date(2026, 1, 1).getTime();
    const [cell] = seriesCells([[start, 1]], parseDuration('1month', ''), start, start + 100 * 24 * H);
    expect(cell.end).toBe(new Date(2026, 2, 1).getTime());
  });
});

describe('heatmapDays and hourCells', () => {
  const tz = process.env.TZ;
  afterEach(() => {
    process.env.TZ = tz;
  });

  it('lists the midnights of the days in the chart', () => {
    expect(heatmapDays(DAY + 5 * H, DAY + 3 * 24 * H)).toEqual(
      [0, 1, 2].map((d) => new Date(2026, 11, 7 + d).getTime()),
    );
    expect(heatmapDays(DAY, DAY)).toEqual([]);
  });

  it('puts a bucket in the column of its day and the row of its time', () => {
    const days = heatmapDays(DAY, DAY + 2 * 24 * H);
    const cells = hourCells(
      [
        [DAY - H, 9],
        [DAY + 13 * H, 1],
        [DAY + 24 * H + 30 * 60000, 2],
        [DAY + 25 * H, null],
        [DAY + 49 * H, 3],
      ],
      30 * 60000,
      days,
    );
    expect(cells).toEqual([
      { day: 0, slot: 26, value: 1, start: DAY + 13 * H, end: DAY + 13.5 * H },
      { day: 1, slot: 1, value: 2, start: DAY + 24.5 * H, end: DAY + 25 * H },
    ]);
  });

  it('reads the time of the day on the clock across a change of time', () => {
    process.env.TZ = 'Europe/Lisbon';
    // 29 March 2026: 01:00 is followed by 02:00, the day is 23h long
    const days = heatmapDays(new Date(2026, 2, 28).getTime(), new Date(2026, 2, 31).getTime());
    expect(days).toEqual([28, 29, 30].map((d) => new Date(2026, 2, d).getTime()));
    const cells = hourCells([[new Date(2026, 2, 29, 15).getTime(), 1]], H, days);
    expect(cells[0]).toMatchObject({ day: 1, slot: 15 });
  });
});

describe('heatmapScales', () => {
  const cells = [[{ start: 0, end: 1, value: 5 }], [{ start: 0, end: 1, value: 25 }]];

  it('shares the lowest and the highest values of the chart', () => {
    expect(heatmapScales([{}, {}], cells)).toEqual([
      { min: 5, max: 25 },
      { min: 5, max: 25 },
    ]);
  });

  it("takes a series' own min and max", () => {
    expect(heatmapScales([{ min: 0 }, { min: 10, max: 100 }], cells)).toEqual([
      { min: 0, max: 25 },
      { min: 10, max: 100 },
    ]);
  });

  it('is 0 without any value', () => {
    expect(heatmapScales([{}], [[]])).toEqual([{ min: 0, max: 0 }]);
  });

  it('places a value on its scale, from 0 to 1', () => {
    expect(scalePosition(15, { min: 10, max: 20 })).toBe(0.5);
    expect(scalePosition(0, { min: 10, max: 20 })).toBe(0);
    expect(scalePosition(30, { min: 10, max: 20 })).toBe(1);
    expect(scalePosition(10, { min: 10, max: 10 })).toBe(1);
  });
});

describe('the height of a heatmap', () => {
  const height = (heatmap: object | undefined, rows: number) =>
    fixedHeight({
      chart_type: 'heatmap',
      heatmap,
      series_in_graph: Array.from({ length: rows }, () => ({})),
      series_in_brush: [],
    } as unknown as Parameters<typeof fixedHeight>[0]);

  it('is a row per series with a row per series', () => {
    expect(height(undefined, 3)).toBe(`${3 * HEATMAP_ROW_HEIGHT + HEATMAP_AXIS_HEIGHT}px`);
  });

  it('follows the width with rows: hours', () => {
    expect(height({ rows: 'hours' }, 1)).toBeUndefined();
  });
});
