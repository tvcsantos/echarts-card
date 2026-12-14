/*
  The brush, and the zoom with `downsample`, leave out the points outside the window (ECharts' `weakFilter`): the
  y axis fits the window, and `downsample` samples its points only. They would also leave out the points just outside
  it, which the lines go to: a line wouldn't reach the edges, and a window between two points would be empty.

  Here, each point also gets the times of the points before and after it, as more values on the x axis. `weakFilter`
  keeps a point with one of them in the window, or with some before it and some after it: the point just outside each
  edge, and the two around a window without points. The chart draws the points at their own time, the first value.
*/

// A point: [x, y, ...] or an object with such a `value` (see styledPoint)
type Item = unknown[] | { value: unknown[] } | null | undefined;

// What is read of a series of the ECharts option
interface Series {
  type?: string;
  xAxisIndex?: number;
  data?: unknown;
  encode?: { x?: number | number[]; y?: number | number[] };
}

function valueOf(item: Item): unknown[] | undefined {
  if (Array.isArray(item)) return item;
  return item && Array.isArray(item.value) ? item.value : undefined;
}

/**
 * The series of the chart, `series`, with the times around each point added to the points of those on `xAxisIndex`:
 * after all their values, so that the values data_generator adds stay where they are.
 */
export function keepEdgePoints(series: Series[], xAxisIndex = 0): void {
  series.forEach((s) => {
    if ((s.xAxisIndex ?? 0) !== xAxisIndex || !Array.isArray(s.data) || s.data.length < 2) return;
    if (!['line', 'bar', 'scatter', 'candlestick'].includes(s.type ?? '')) return;
    const values = (s.data as Item[]).map(valueOf);
    if (values.some((value) => !value)) return;
    const xs = values.map((value) => Number((value as unknown[])[0]));
    // After the longest point: the same place in every point
    const at = values.reduce((longest, value) => Math.max(longest, (value as unknown[]).length), 0);
    s.data = (s.data as Item[]).map((item, i) => {
      const value: unknown[] = [...(values[i] as unknown[])];
      while (value.length < at) value.push(undefined);
      // The first and last points have their own time instead: ECharts draws no column with an x value missing
      value[at] = i > 0 ? xs[i - 1] : xs[i];
      value[at + 1] = i < xs.length - 1 ? xs[i + 1] : xs[i];
      return Array.isArray(item) ? value : { ...(item as object), value };
    });
    const x = s.encode?.x ?? 0;
    s.encode = {
      ...s.encode,
      x: [...(Array.isArray(x) ? x : [x]), at, at + 1],
      y: s.encode?.y ?? 1,
    };
  });
}
