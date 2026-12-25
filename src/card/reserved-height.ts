import { brushPixels, DEFAULT_ASPECT_RATIO, timelineHeight } from '../layouts/chart-options';
import { ChartCardConfig } from '../types/types';

type Config = Pick<
  ChartCardConfig,
  'brush' | 'chart_type' | 'height' | 'section_mode' | 'series_in_graph' | 'series_in_brush'
>;

const withBrush = (config: Config, height: string) =>
  config.series_in_brush.length ? `calc(${height} + ${brushPixels(config.brush)}px)` : height;

/** The height of the chart, brush included, when it doesn't follow its width: the `height` option, or a timeline's rows */
export function fixedHeight(config: Config): string | undefined {
  if (config.height !== undefined) {
    const pixels = typeof config.height === 'number' || /^\d+(\.\d+)?$/.test(config.height);
    return withBrush(config, pixels ? `${config.height}px` : String(config.height));
  }
  return config.chart_type === 'timeline' ? `${timelineHeight(config)}px` : undefined;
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
