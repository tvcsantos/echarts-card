import { describe, expect, it } from 'vitest';
import { HomeAssistant } from 'custom-card-helpers';
import { fillSeries, withCardDefaults } from '../card/card-defaults';
import { xySeries } from '../series/xy';
import { ChartCardExternalConfig } from '../types/types-config';
import { buildChartOption, ChartRenderData, getLegendItems, seriesConfigList } from './chart-options';
import { fittingTitle } from './xy-options';

describe('fittingTitle', () => {
  const within = (length: number) => (text: string) => text.length <= length;

  it('leaves a title that fits as it is', () => {
    expect(fittingTitle('Heat pump (kWh)', within(15))).toBe('Heat pump (kWh)');
  });

  it('cuts the name, not the unit', () => {
    expect(fittingTitle('Heat pump daily energy (kWh)', within(20))).toBe('Heat pump dai… (kWh)');
    expect(fittingTitle('Heat pump daily energy (kWh)', within(17))).toBe('Heat pump… (kWh)');
    expect(fittingTitle('Heat pump (house) daily', within(12))).toBe('Heat pump (…');
  });

  it('ends with the unit alone, or nothing, without room for more', () => {
    expect(fittingTitle('Heat pump (kWh)', within(5))).toBe('(kWh)');
    expect(fittingTitle('Heat pump', within(1))).toBe('');
  });
});

const hass = {
  language: 'en',
  states: {
    'sensor.energy': { entity_id: 'sensor.energy', state: '21', attributes: { unit_of_measurement: 'kWh', friendly_name: 'Heat pump' } },
    'sensor.outside': { entity_id: 'sensor.outside', state: '3', attributes: { unit_of_measurement: '°C', friendly_name: 'Outside' } },
    'sensor.bedroom': { entity_id: 'sensor.bedroom', state: '3', attributes: { unit_of_measurement: '°C', friendly_name: 'Bedroom' } },
  },
} as unknown as HomeAssistant;
const energy = { entity: 'sensor.energy', x: 'sensor.outside', group_by: { duration: '1d' } };
const own = { entity: 'sensor.energy', data_generator: 'return [];' };
const TIME = new Date(2026, 11, 12).getTime();

const built = (series: Record<string, unknown>[], card: Record<string, unknown> = {}, at: [number, number] = [7.32, 24.13]) => {
  const external = { type: 'custom:echarts-ha-card', chart_type: 'xy', series, ...card } as unknown as ChartCardExternalConfig;
  const config = withCardDefaults({ ...external, series: xySeries(external) });
  config.series.forEach((serie, index) => fillSeries(serie, index, config.chart_type, config.graph_span));
  config.series_in_graph = config.series.filter((serie) => serie.show.in_chart);
  config.series_in_brush = [];
  const points = config.series_in_graph.map(() => [at]);
  const data = {
    theme: { text: '#000', background: '#fff', fontFamily: 'Roboto' },
    colors: ['red', 'blue', 'green', 'grey', 'black', 'pink'],
    series: points,
    seriesYAxisIndex: config.series_in_graph.map(() => 0),
    xy: { points, times: config.series_in_graph.map((serie) => [serie.point_slot === undefined ? undefined : TIME]) },
  } as unknown as ChartRenderData;
  const option = buildChartOption(config, hass, undefined, data);
  const tooltip = (index = 0) =>
    String(option.tooltip.formatter({ seriesId: `main-${index}`, dataIndex: 0 })).replace(/<[^>]*>/g, '|').replace(/\|+/g, '|');
  return { option, tooltip, config, legend: () => getLegendItems(config, hass, data) };
};

describe('an xy chart', () => {
  it('draws points, lines and areas over an axis of values, and the trend lines without points', () => {
    const { option } = built([{ ...energy, trend: true }, { ...energy, type: 'line' }, { ...energy, type: 'area' }]);
    expect(option.xAxis[0]).toMatchObject({ type: 'value', splitLine: { show: true } });
    expect(option.series.map(({ type }: { type: string }) => type)).toEqual(['scatter', 'line', 'line', 'line']);
    expect(option.series[2].areaStyle).toBeDefined();
    // Lines have points that don't show, for the tooltip; a trend line has none
    expect(option.series[1]).toMatchObject({ showSymbol: true, itemStyle: { opacity: 0 } });
    expect(option.series[3]).toMatchObject({ showSymbol: false, silent: true, lineStyle: { width: 1 } });
    expect(option.dataZoom).toBeUndefined();
    // Its points show with an echarts_config of the series
    expect(built([{ ...energy, type: 'line', echarts_config: { itemStyle: { opacity: 1 } } }]).option.series[0].itemStyle.opacity).toBe(1);
  });

  it('names its axes after its entities, with their units', () => {
    const titles = (series: Record<string, unknown>[], card = {}) => {
      const { xAxis, yAxis } = built(series, card).option;
      return [xAxis[0].name, yAxis[0].name];
    };
    expect(titles([energy])).toEqual(['Outside (°C)', 'Heat pump (kWh)']);
    expect(titles([{ ...energy, name: 'Energy', x: { entity: 'sensor.outside', name: 'Temperature', unit: 'C' } }])).toEqual(['Temperature (C)', 'Energy (kWh)']);
    // Several entities: their unit, when it is the same
    expect(titles([energy, { entity: 'sensor.bedroom', x: 'sensor.bedroom' }])).toEqual(['°C', undefined]);
    expect(titles([own])).toEqual([undefined, 'Heat pump (kWh)']);
    expect(titles([{ ...own, x: { name: 'Charge', unit: '%' } }])[0]).toBe('Charge (%)');
    expect(titles([{ ...own, x: { name: 'Charge' } }])[0]).toBe('Charge');
    expect(titles([energy], { layout: 'minimal' })).toEqual([undefined, undefined]);
    expect(titles([energy], { echarts_config: { xAxis: { name: 'Mine' } } })[0]).toBe('Mine');
  });

  it('writes round numbers under its axis, with the decimals of their step', () => {
    const label = (xAxis: Record<string, number>, value: number) => built([energy], { echarts_config: { xAxis } }).option.xAxis[0].axisLabel.formatter(value);
    expect(label({ min: -7.5, max: 17.5, interval: 2.5 }, 5)).toBe('5.0');
    expect(label({ min: 0, max: 100, interval: 10 }, 10)).toBe('10');
    expect(label({ min: 33.3, max: 68.3, interval: 5 }, 38.3)).toBe('38.3');
  });

  it('shows both values of the point under the mouse, and its day', () => {
    expect(built([energy]).option.tooltip.trigger).toBe('item');
    expect(built([energy]).tooltip()).toBe('|Dec 12, 2026|Heat pump|24.1 kWh|Outside|7.3 °C|');
    expect(built([{ ...energy, group_by: { duration: '1month' } }]).tooltip()).toContain('|Dec 2026|');
    expect(built([{ ...energy, group_by: { duration: '1h' } }], { hours_12: false }).tooltip()).toContain('|Dec 12, 2026, 00:00|');
  });

  it('shows the pair of a data_generator without a time', () => {
    expect(built([own], { echarts_config: { xAxis: { name: 'Charge' } } }, [80, 4]).tooltip()).toBe('|Heat pump|4 kWh|Charge|80|');
  });

  it('names the x of the pairs of a curve as that of the points next to it, with its unit', () => {
    const curve = { ...own, name: 'Curve' };
    expect(built([energy, curve], {}, [80, 4]).tooltip(1)).toBe('|Curve|4 kWh|Outside|80 °C|');
    // Two of them: which one isn't known
    expect(built([energy, curve, { ...energy, x: 'sensor.bedroom' }], {}, [80, 4]).tooltip(1)).toBe('|Curve|4 kWh|x|80|');
  });

  it('gives its x to modern_tooltip.custom, which can have one of its own on another chart', () => {
    const custom = '[[[ return x.name + x.value + rows[0].text; ]]]';
    expect(built([energy], { modern_tooltip: { custom } }).tooltip()).toBe('Outside7.3224.1 kWh');
    expect(built([energy], { modern_tooltip: { enabled: false } }).option.tooltip.formatter).toBeUndefined();
  });

  it('has no trend line in its legend, nor in the list of echarts_config', () => {
    const { legend, config, option } = built([{ ...energy, trend: true }, energy], { layout: 'classic' });
    expect(legend().map(({ displayName, value }) => [displayName, value])).toEqual([['Heat pump', '24.1 kWh'], ['Heat pump', '24.1 kWh']]);
    expect(seriesConfigList([{ z: 1 }, { z: 2 }, { id: 'more' }], config, option.series)).toEqual([{ z: 1 }, { z: 2 }, undefined, { id: 'more' }]);
  });
});
