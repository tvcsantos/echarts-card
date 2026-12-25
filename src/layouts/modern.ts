import { ChartCardConfig } from '../types/types';
import { hasSlotAxis, hasSlots } from '../series/category';

// `layout: modern`: the look of Home Assistant's own charts. Thin lines, areas that fade out towards the bottom,
// rounded columns, faint solid horizontal grid lines, axes without lines or ticks and small, muted labels. The card
// applies them in chart-options.ts; a series' own `stroke_width` and `opacity` still apply.

export const MODERN_STROKE_WIDTH = 2;
// The opacity an area fades from, at its top
export const MODERN_AREA_OPACITY = 0.5;
// The corners of the end of a column. Not for a timeline: its bars would look like separate pills
export const MODERN_BAR_RADIUS = 4;
// The labels of the axes, and their opacity against the text color
export const MODERN_LABEL_FONT_SIZE = 11;
export const MODERN_LABEL_OPACITY = 0.7;
// The grid lines, against the text color
export const MODERN_GRID_OPACITY = 0.1;

// The width of a line or an area's line without stroke_width, see getStrokeWidth
export function defaultLineWidth(layout: string | undefined): number {
  return layout === 'modern' ? MODERN_STROKE_WIDTH : 5;
}

// The header shows every series of the chart, each with a dot of its color: the legend would repeat it. On a bar chart, a
// radar or an xy chart, it shows the name of those without a value (see namedInHeader)
export function headerShowsDots(config: ChartCardConfig): boolean {
  return (
    config.layout === 'modern' &&
    !!config.header?.show &&
    !!config.header.show_states &&
    config.header.show_dots !== false &&
    (hasSlotAxis(config.chart_type) || config.chart_type === 'xy' ||
      // The copies `compare` draws over the previous periods go with their series
      config.series_in_graph.every((serie) => (serie.show.in_header && !hasSlots(serie)) || serie.compare_of !== undefined))
  );
}
