import { describe, expect, it } from 'vitest';
import { ChartCardSeriesConfig, HistoryPoint } from '../types/types';
import { extremaAnnotations, nowAnnotation } from './annotations';

const serie = (extremas: unknown, options: Record<string, unknown> = {}) =>
  ({ index: 0, type: 'line', show: { extremas }, ...options }) as unknown as ChartCardSeriesConfig;
const annotations = (
  config: ChartCardSeriesConfig,
  { min = [100, 2], max = [200, 9] }: { min?: HistoryPoint; max?: HistoryPoint } = {},
  drawnAt: (ts: number) => number | undefined = (ts) => ts + 1,
) =>
  extremaAnnotations(
    config,
    { min, max },
    {
      color: '#112233',
      cardBackground: '#ffffff',
      drawnAt,
      formatValue: (value) => `${value} W`,
      formatTime: (ts) => `t${ts}`,
    },
  );
const texts = (...args: Parameters<typeof annotations>) => annotations(...args).map((point) => point.label.formatter);

describe('extremaAnnotations', () => {
  it('shows what show.extremas asks for', () => {
    expect(texts(serie(true))).toEqual(['2 W', '9 W']);
    expect(texts(serie('time'))).toEqual(['2 W', 't100', '9 W', 't200']);
    expect(texts(serie('min'))).toEqual(['2 W']);
    expect(texts(serie('max'))).toEqual(['9 W']);
    expect(texts(serie('min+time'))).toEqual(['2 W', 't100']);
    expect(texts(serie('max+time'))).toEqual(['9 W', 't200']);
    expect(texts(serie(false))).toEqual([]);
  });

  it('follows ha_label_contrast, on the value and on the time', () => {
    const colors = (haContrast?: boolean) =>
      extremaAnnotations(
        serie('max+time'),
        { min: [100, 2], max: [200, 9] },
        {
          color: '#9e9e9e',
          // The time is written on a darker shade of it, #a8a8a8
          cardBackground: '#dbdbdb',
          haContrast,
          drawnAt: (ts) => ts,
          formatValue: String,
          formatTime: String,
        },
      ).map((point) => point.label.color);
    expect(colors()).toEqual(['#000', '#000']);
    expect(colors(false)).toEqual(['#000', '#000']);
    expect(colors(true)).toEqual(['#fff', '#fff']);
  });

  it('shows one label when both are the same point', () => {
    const point: { min: HistoryPoint; max: HistoryPoint } = { min: [100, 5], max: [100, 5] };
    expect(texts(serie(true), point)).toEqual(['5 W']);
    expect(texts(serie('time'), point)).toEqual(['5 W', 't100']);
    expect(texts(serie('min'), point)).toEqual(['5 W']);
  });

  // Upstream's are also on the axis of their series: a markPoint is on its series already
  it('is on the point as drawn', () => {
    expect(annotations(serie('max'))[0]).toMatchObject({
      coord: [201, 9],
      itemStyle: { borderColor: '#112233' },
      label: { backgroundColor: '#112233', color: '#fff' },
    });
    expect(annotations(serie('max', { invert: true }))[0].coord[1]).toBe(-9);
    expect(texts(serie('max', { invert: true }))).toEqual(['9 W']);
  });

  it('leaves out a point without a time, or without a date in the chart', () => {
    expect(texts(serie(true), { min: [0, null] })).toEqual(['9 W']);
    expect(texts(serie('time'), {}, (ts) => (ts === 100 ? undefined : ts))).toEqual(['9 W', 't200']);
  });

  it('puts the time on a shade of the card', () => {
    expect(annotations(serie('min+time'))[1].label).toMatchObject({ backgroundColor: '#cccccc', color: '#000' });
  });
});

describe('nowAnnotation', () => {
  it('is a labelled line at now', () => {
    const now = nowAnnotation(1000, 'Now', '#ffffff', '#000000').markLine;
    expect(now).toMatchObject({
      data: [{ xAxis: 1000 }],
      lineStyle: { color: '#ffffff' },
      label: { show: true, backgroundColor: '#ffffff', color: '#000' },
    });
    expect(now.label.formatter()).toBe('Now');
  });

  it('follows ha_label_contrast', () => {
    expect(nowAnnotation(1000, 'Now', '#9e9e9e', '#ffffff').markLine.label.color).toBe('#000');
    expect(nowAnnotation(1000, 'Now', '#9e9e9e', '#ffffff', true).markLine.label.color).toBe('#fff');
  });
});
