import { describe, expect, it } from 'vitest';
import { ChartCardConfig } from '../types/types';
import { spansDays, timeTooltipOn, tooltipTimeFormatter } from './time-tooltip';

describe('spansDays', () => {
  const at = (day: number, hour: number) => new Date(2026, 11, day, hour).getTime();

  it('is false when the chart starts and ends on the same local day', () => {
    expect(spansDays(at(10, 8), at(10, 20))).toBe(false);
  });

  it('is true when the chart crosses midnight', () => {
    expect(spansDays(at(9, 22), at(10, 2))).toBe(true);
  });

  it('is false for a whole day ending at the next midnight', () => {
    expect(spansDays(at(10, 0), at(11, 0))).toBe(false);
  });
});

describe('timeTooltipOn', () => {
  it('is on unless modern_tooltip.enabled is false', () => {
    expect(timeTooltipOn({} as ChartCardConfig)).toBe(true);
    expect(timeTooltipOn({ modern_tooltip: { enabled: true } } as ChartCardConfig)).toBe(true);
    expect(timeTooltipOn({ modern_tooltip: { enabled: false } } as ChartCardConfig)).toBe(false);
  });
});

describe('tooltipTimeFormatter', () => {
  const time = new Date(2026, 11, 10, 14, 5).getTime();

  it('is undefined without a time_format', () => {
    expect(tooltipTimeFormatter({} as ChartCardConfig, undefined)).toBeUndefined();
  });

  it('formats the time with a moment format', () => {
    const format = tooltipTimeFormatter({ modern_tooltip: { time_format: 'D/M HH:mm' } } as ChartCardConfig, undefined);
    expect(format?.(time)).toBe('10/12 14:05');
  });

  it('calls the function an EVAL: gives with the time and hass', () => {
    const config = { modern_tooltip: { time_format: 'EVAL:(t, hass) => t.getHours() + hass.x' } } as ChartCardConfig;
    const hass = { x: 'h' } as unknown as Parameters<typeof tooltipTimeFormatter>[1];
    expect(tooltipTimeFormatter(config, hass)?.(time)).toBe('14h');
  });
});
