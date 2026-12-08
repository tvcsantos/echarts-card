export interface SpanBoundsOptions {
  /** `span.start`: the start of the current period (eg. the start of the day) */
  startOf?: number;
  /** `span.end`: the end of the current period (eg. the last millisecond of the day) */
  endOf?: number;
  /** `span.offset` */
  offset?: number;
}

/**
 * Start and end of the span displayed by the chart.
 *
 * Without `span`, it ends now. With `span.start`, it starts at the start of the period. With `span.end`, it ends at
 * the end of the period. In both last cases, it lasts `graph_span`.
 */
export function spanBounds(
  graphSpan: number,
  now: number,
  { startOf, endOf, offset }: SpanBoundsOptions = {},
): { start: number; end: number } {
  let end = now;
  let start = end - graphSpan + 1;
  if (startOf !== undefined) {
    start = startOf;
    end = start + graphSpan;
  } else if (endOf !== undefined) {
    end = endOf + 1;
    start = end - graphSpan + 1;
  }
  if (offset) {
    start += offset;
    end += offset;
  }
  return { start, end };
}

/**
 * Lower bound of the time axis: exactly `graph_span` before the end of the chart.
 *
 * The span ending at `end` starts 1 ms after that point (`end - graph_span + 1`), but `group_by` places each bucket at
 * its start, counted back from the end: with a span that is a multiple of `group_by.duration`, the first bucket is at
 * `end - graph_span`. Starting the axis at the start of the span would leave that bucket 1 ms outside of it, and a
 * `dataZoom` (the brush, or `toolbox.feature.dataZoom` in `echarts_config`) filters out the data outside the axis.
 */
export function timeAxisMin(end: number, graphSpan: number): number {
  return end - graphSpan;
}
