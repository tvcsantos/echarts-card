import { Duration, subtractDuration } from './duration';

/**
 * Lower bound of the time axis: exactly `graph_span` before the end of the chart. A calendar `graph_span` (`1month`)
 * is counted in the browser's time zone, the one the chart shows its times in (see `serverTimeToChartTime()`).
 *
 * The span ending at `end` starts 1 ms after that point (`end - graph_span + 1`), but `group_by` places each bucket at
 * its start, counted back from the end: with a span that is a multiple of `group_by.duration`, the first bucket is at
 * `end - graph_span`. Starting the axis at the start of the span would leave that bucket 1 ms outside of it, and a
 * `dataZoom` (the brush, or `toolbox.feature.dataZoom` in `echarts_config`) filters out the data outside the axis.
 */
export function timeAxisMin(end: number, graphSpan: Duration): number {
  return subtractDuration(end, graphSpan, 1);
}
