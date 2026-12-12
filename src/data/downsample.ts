import { ChartCardConfig } from '../types/types';

export const DOWNSAMPLE_THRESHOLD = 1000;

/*
  The `downsample` option: how many points a series needs before it's drawn with fewer of them, or undefined when it
  is off. Never on a timeline, whose bars would merge. The series above it get ECharts' `sampling`, which draws about
  one point per pixel of the chart, and samples the zoomed window again when you zoom in.
*/
export function downsampleThreshold(config: ChartCardConfig): number | undefined {
  if (!config.downsample || config.chart_type === 'timeline') return undefined;
  const options = typeof config.downsample === 'object' ? config.downsample : {};
  return options.threshold ?? DOWNSAMPLE_THRESHOLD;
}
