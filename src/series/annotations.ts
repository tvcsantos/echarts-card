import { TinyColor } from '@ctrl/tinycolor';
import { ChartCardSeriesConfig, HistoryPoint } from '../types/types';
import { computeTextColor } from '../utils/utils';
import { extremaLabelOffsets, extremaOnLowSide, ExtremaPlot } from './extremas';

/*
  The labels of `show.extremas` and the `now` marker, as upstream's annotations.ts decides them, drawn with ECharts
  instead of ApexCharts' annotations: the labels as the `markPoint` of their series, the marker as a series of its own
  with a `markLine`.
*/

// A label of `show.extremas`: an item of the series' `markPoint`
export interface ExtremaMarkPoint {
  coord: [number, number | null];
  symbol: string;
  symbolSize: number;
  itemStyle?: Record<string, unknown>;
  label: Record<string, unknown> & { formatter: string };
}

/** The labels of `show.extremas` on the min and max points of a series. The colors are plain ones (see computeColor) */
export function extremaAnnotations(
  serie: ChartCardSeriesConfig,
  { min, max }: { min: HistoryPoint; max: HistoryPoint },
  o: {
    color: string;
    cardBackground: string;
    haContrast?: boolean;
    plot?: ExtremaPlot;
    // Where a point is drawn, undefined for one the chart has no date for (see offsetPointTime)
    drawnAt: (ts: number) => number | undefined;
    formatValue: (value: number | null) => string | undefined;
    formatTime: (ts: number) => string;
  },
): ExtremaMarkPoint[] {
  const extremas = serie.show.extremas;
  const samePoint = min[0] === max[0] && min[1] === max[1];
  return (
    [
      ['min', min],
      ['max', max],
    ] as const
  ).flatMap(([which, [ts, value]]) => {
    if (!ts || ![which, `${which}+time`, true, 'time'].includes(extremas as string | boolean)) return [];
    // The label of the max says it already
    if (samePoint && which === 'min' && (extremas === true || extremas === 'time')) return [];
    const x = o.drawnAt(ts);
    // A 29 February the chart doesn't show
    if (x === undefined) return [];
    const withTime = extremas === 'time' || extremas === `${which}+time`;
    const coord: [number, number | null] = [x, serie.invert && value ? -value : value];
    // Under the lowest point of a line and over its highest one, so that the labels don't cover the line around it,
    // unless they don't fit there. The time label is past the value label.
    const below = extremaLabelOffsets(coord[1], extremaOnLowSide(which, serie, coord[1]), withTime, o.plot).value > 0;
    const position = below ? 'bottom' : 'top';
    const points: ExtremaMarkPoint[] = [
      {
        coord,
        symbol: 'circle',
        symbolSize: 8,
        itemStyle: { color: o.cardBackground, borderColor: o.color, borderWidth: 2 },
        label: {
          show: true,
          position,
          distance: 6,
          formatter: o.formatValue(value) || '',
          color: computeTextColor(o.color, o.haContrast),
          backgroundColor: o.color,
          borderColor: o.cardBackground,
          borderWidth: 2,
          borderRadius: 3,
          padding: [2, 4],
          fontSize: 11,
        },
      },
    ];
    if (withTime) {
      const card = new TinyColor(o.cardBackground);
      const background = (card.isValid && card.getLuminance() > 0.5 ? card.darken(20) : card.lighten(20)).toHexString();
      points.push({
        coord,
        symbol: 'circle',
        symbolSize: 0,
        label: {
          show: true,
          position,
          distance: 26,
          formatter: o.formatTime(ts),
          color: computeTextColor(background, o.haContrast),
          backgroundColor: background,
          borderRadius: 2,
          padding: [2, 4],
          fontSize: 8,
          fontWeight: 200,
        },
      });
    }
    return points;
  });
}

/** The line of `now`, with its label: a series of its own. `color` is a plain one (see computeColor) */
export function nowAnnotation(
  x: number,
  text: string | undefined,
  color: string,
  cardBackground: string,
  haContrast?: boolean,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): any {
  return {
    id: 'annotations',
    name: 'annotations',
    type: 'line',
    data: [],
    xAxisIndex: 0,
    yAxisIndex: 0,
    silent: true,
    tooltip: { show: false },
    markLine: {
      silent: true,
      animation: false,
      symbol: ['none', 'none'],
      lineStyle: { color, type: 'dashed', width: 1 },
      label: {
        show: !!text,
        // a function so that the label is displayed as it is written (no `{a}` templates)
        formatter: () => text || '',
        position: 'insideEndTop',
        color: computeTextColor(color, haContrast),
        backgroundColor: color,
        borderColor: cardBackground,
        borderWidth: 2,
        padding: [2, 4],
        borderRadius: 2,
        fontSize: 11,
      },
      data: [{ xAxis: x }],
    },
  };
}
