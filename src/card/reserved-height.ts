import { brushPixels, DEFAULT_ASPECT_RATIO, timelineHeight } from '../layouts/chart-options';
import { ChartCardConfig } from '../types/types';
import { heatmapHeight, heatmapRows } from '../series/heatmap';

type Config = Pick<
  ChartCardConfig,
  'brush' | 'chart_type' | 'heatmap' | 'height' | 'section_mode' | 'series_in_graph' | 'series_in_brush'
>;

const withBrush = (config: Config, height: string) =>
  config.series_in_brush.length ? `calc(${height} + ${brushPixels(config.brush)}px)` : height;

/**
 * The height of the chart, brush included, when it doesn't follow its width: the `height` option, or the rows of a
 * timeline or of a heatmap with a row per series
 */
export function fixedHeight(config: Config): string | undefined {
  if (config.height !== undefined) {
    const pixels = typeof config.height === 'number' || /^\d+(\.\d+)?$/.test(config.height);
    return withBrush(config, pixels ? `${config.height}px` : String(config.height));
  }
  if (config.chart_type === 'timeline') return `${timelineHeight(config)}px`;
  if (config.chart_type === 'heatmap' && heatmapRows(config) === 'series') {
    return `${heatmapHeight(config.series_in_graph.length)}px`;
  }
  return undefined;
}

/**
 * The room kept for the chart until it is drawn, so that what is under the card doesn't move. As a `padding`: its
 * percentages are of the width. `0px` when it isn't known: a `height` in percents, or a section, where the chart fills
 * its cell.
 */
export function reservedHeight(config: Config): string {
  if (config.section_mode) return '0px';
  const fixed = fixedHeight(config);
  if (fixed !== undefined) return fixed.includes('%') ? '0px' : fixed;
  return withBrush(config, `${(100 / DEFAULT_ASPECT_RATIO).toFixed(3)}%`);
}
