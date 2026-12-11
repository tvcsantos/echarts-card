/// <reference types="node" />
import { describe, it } from 'vitest';
import assert from 'node:assert/strict';
import * as echarts from 'echarts';
import { spanBounds, timeAxisMin } from './time-axis';

const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
const NOW = new Date(2026, 11, 7, 14, 23, 45, 678).getTime();
const START_OF_DAY = new Date(2026, 11, 7, 0, 0, 0, 0).getTime();
const END_OF_DAY = new Date(2026, 11, 7, 23, 59, 59, 999).getTime();
const GRAPH_SPAN = 8 * DAY;

// The timestamps of the buckets of `group_by`, as `GraphEntry._updateHistory` and `GraphEntry._dataBucketer` place
// them: at their start, counted back from the end of the span, without the first and the last of the range
function bucketTimestamps(start: number, end: number, duration: number): number[] {
  const range = end - start;
  const count = Math.floor(range / duration) + (range % duration > 0 ? 1 : 0);
  return Array.from({ length: count }, (_, index) => end - (count - index) * duration);
}

// Number of bars drawn by ECharts for each serie (keyed by the index of the serie)
function drawnBars(option: { xMin: number; xMax: number; series: [number, number][][]; extra: object }): number[] {
  const chart = echarts.init(null, null, { renderer: 'svg', ssr: true, width: 800, height: 300 });
  try {
    chart.setOption({
      animation: false,
      xAxis: { type: 'time', min: option.xMin, max: option.xMax },
      yAxis: { type: 'value' },
      series: option.series.map((data) => ({ type: 'bar', data })),
      ...option.extra,
    });
    const drawn = option.series.map(() => 0);
    const svg = chart.renderToSVGString();
    const seriesIndex = /ecmeta_series_index="(\d+)"/g;
    for (let match = seriesIndex.exec(svg); match; match = seriesIndex.exec(svg)) {
      drawn[Number(match[1])] += 1;
    }
    return drawn;
  } finally {
    chart.dispose();
  }
}

// Daily columns of 4 series over `graph_span: 8d` with `span.end: day`, like in issue #5
function dailyColumns(xMin: number, extra: object): { buckets: number; drawn: number[] } {
  const { start, end } = spanBounds(GRAPH_SPAN, NOW, { endOf: END_OF_DAY });
  const buckets = bucketTimestamps(start, end, DAY);
  const series = [0, 1, 2, 3].map((serie) =>
    buckets.map((timestamp, index): [number, number] => [timestamp, 10 * (serie + 1) + index]),
  );
  // `_findEndOfChart`: with only group_by series, the chart ends at the last bucket
  return { buckets: buckets.length, drawn: drawnBars({ xMin, xMax: end - DAY, series, extra }) };
}

describe('spanBounds', () => {
  it('ends now without span', () => {
    assert.deepEqual(spanBounds(GRAPH_SPAN, NOW), { start: NOW - GRAPH_SPAN + 1, end: NOW });
  });

  it('starts at the start of the period with span.start', () => {
    assert.deepEqual(spanBounds(GRAPH_SPAN, NOW, { startOf: START_OF_DAY }), {
      start: START_OF_DAY,
      end: START_OF_DAY + GRAPH_SPAN,
    });
  });

  it('ends after the end of the period with span.end', () => {
    const end = new Date(2026, 11, 8, 0, 0, 0, 0).getTime();
    assert.deepEqual(spanBounds(GRAPH_SPAN, NOW, { endOf: END_OF_DAY }), { start: end - GRAPH_SPAN + 1, end });
  });

  it('prefers span.start to span.end', () => {
    assert.deepEqual(
      spanBounds(GRAPH_SPAN, NOW, { startOf: START_OF_DAY, endOf: END_OF_DAY }),
      spanBounds(GRAPH_SPAN, NOW, { startOf: START_OF_DAY }),
    );
  });

  it('moves the start and the end with span.offset', () => {
    for (const options of [{}, { startOf: START_OF_DAY }, { endOf: END_OF_DAY }]) {
      const { start, end } = spanBounds(GRAPH_SPAN, NOW, options);
      assert.deepEqual(spanBounds(GRAPH_SPAN, NOW, { ...options, offset: -DAY }), {
        start: start - DAY,
        end: end - DAY,
      });
    }
  });
});

describe('timeAxisMin', () => {
  const MODES = {
    'without span': {},
    'with span.start': { startOf: START_OF_DAY },
    'with span.end': { endOf: END_OF_DAY },
    'with span.end and span.offset': { endOf: END_OF_DAY, offset: -2 * DAY },
  };

  it('is graph_span before the end of the chart', () => {
    assert.equal(timeAxisMin(NOW, GRAPH_SPAN), NOW - GRAPH_SPAN);
  });

  for (const [mode, options] of Object.entries(MODES)) {
    it(`moves the axis by at most 1 ms before the start of the span ${mode}`, () => {
      const { start, end } = spanBounds(GRAPH_SPAN, NOW, options);
      const shift = start - timeAxisMin(end, GRAPH_SPAN);
      assert.equal(shift, 'startOf' in options ? 0 : 1);
    });

    it(`includes the first bucket of group_by ${mode}`, () => {
      const { start, end } = spanBounds(GRAPH_SPAN, NOW, options);
      for (const duration of [5 * 60 * 1000, HOUR, 6 * HOUR, DAY, 2 * DAY, GRAPH_SPAN]) {
        const [first] = bucketTimestamps(start, end, duration);
        assert.equal(first, timeAxisMin(end, GRAPH_SPAN), `group_by.duration: ${duration / HOUR}h`);
      }
    });
  }

  it('places the first daily bucket at midnight with span.end: day', () => {
    const { start, end } = spanBounds(GRAPH_SPAN, NOW, { endOf: END_OF_DAY });
    const [first] = bucketTimestamps(start, end, DAY);
    assert.equal(first, new Date(2026, 10, 30, 0, 0, 0, 0).getTime());
    // the start of the span is 1 ms after it: this is the column which was dropped in issue #5
    assert.equal(start - first, 1);
  });

  describe('first column with a dataZoom on the time axis (issue #5)', () => {
    const { start, end } = spanBounds(GRAPH_SPAN, NOW, { endOf: END_OF_DAY });
    const ZOOMS = {
      'toolbox.feature.dataZoom': { toolbox: { feature: { dataZoom: {}, restore: {} } } },
      'the brush (slider dataZoom with weakFilter)': { dataZoom: [{ type: 'slider', filterMode: 'weakFilter' }] },
      'an inside dataZoom': { dataZoom: [{ type: 'inside' }] },
    };

    for (const [zoom, extra] of Object.entries(ZOOMS)) {
      it(`is drawn for every serie with ${zoom}`, () => {
        const { buckets, drawn } = dailyColumns(timeAxisMin(end, GRAPH_SPAN), extra);
        assert.deepEqual(drawn, [buckets, buckets, buckets, buckets]);
      });

      it(`was dropped for every serie with ${zoom} when the axis started at the span`, () => {
        const { buckets, drawn } = dailyColumns(start, extra);
        assert.deepEqual(drawn, [buckets - 1, buckets - 1, buckets - 1, buckets - 1]);
      });
    }

    it('is drawn without a dataZoom', () => {
      const { buckets, drawn } = dailyColumns(timeAxisMin(end, GRAPH_SPAN), {});
      assert.deepEqual(drawn, [buckets, buckets, buckets, buckets]);
    });
  });
});
