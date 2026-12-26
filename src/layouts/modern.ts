import { ChartCardConfig, ChartCardSeriesConfig } from '../types/types';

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

// Whether each name in the header has a dot of its series' color: by default with the modern layout, whose header
// replaces the legend
export function headerShowsDots(config: ChartCardConfig): boolean {
  return config.header?.show_dots ?? config.layout === 'modern';
}

// Whether hovering a series in the header fades the others, like a hover on the legend: by default with the modern layout
export function headerHighlights(config: ChartCardConfig | undefined, serie: ChartCardSeriesConfig): boolean {
  return serie.show.highlight_on_hover ?? config?.layout === 'modern';
}
