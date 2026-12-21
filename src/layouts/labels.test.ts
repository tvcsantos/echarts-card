import { describe, expect, it } from 'vitest';
import { HomeAssistant } from 'custom-card-helpers';
import { buildChartOption, ChartRenderData, getLegendItems } from './chart-options';
import { ChartCardConfig, ChartCardSeriesConfig, EntityCachePoints } from '../types/types';
import { seriesShowWithDefaults } from '../utils/utils';

const H = 3600e3;
const START = new Date(2024, 0, 5, 12).getTime();
const hassWith = (
  attributes: object,
  locale: object = { language: 'en', number_format: 'language', time_format: '24' },
) =>
  ({
    locale,
    states: { 'sensor.s0': { entity_id: 'sensor.s0', state: '1', attributes } },
  }) as unknown as HomeAssistant;
const hass = hassWith({ friendly_name: 'Energy', unit_of_measurement: 'kWh' });

type Serie = { show?: object } & Omit<Partial<ChartCardSeriesConfig>, 'show'>;
function makeConfig(series: Serie[], extra: object = {}): ChartCardConfig {
  const all = series.map((serie, index) => ({
    entity: 'sensor.s0',
    index,
    ...serie,
    show: seriesShowWithDefaults(serie.show as ChartCardSeriesConfig['show']),
  }));
  return {
    type: 'custom:echarts-ha-card',
    graph_span: '4h',
    series: all,
    series_in_graph: all,
    series_in_brush: [],
    ...extra,
  } as unknown as ChartCardConfig;
}

const renderData = (points: EntityCachePoints[], values: number[] = []) =>
  ({
    theme: { text: '#212121', background: '#ffffff', fontFamily: 'sans-serif' },
    colors: (points.length ? points : values).map(() => '#ff0000'),
    brushColors: [],
    series: points,
    brushSeries: [],
    values,
    seriesMinMax: [],
    brushMinMax: [],
    markPoints: [],
    seriesYAxisIndex: [],
    xMin: START,
    xMax: START + 3 * H,
  }) as unknown as ChartRenderData;

describe('time axis', () => {
  it.each([undefined, 'timeline'])('is labelled with 12 or 24 hours (chart_type: %s)', (chart_type) => {
    const label = (hours_12: boolean) => {
      const data = { ...renderData([[[START, 1]]]), timeline: [] };
      const { xAxis } = buildChartOption(makeConfig([{}], { hours_12, chart_type }), hass, undefined, data);
      const formatter = (Array.isArray(xAxis) ? xAxis[0] : xAxis).axisLabel.formatter;
      return formatter(START + 3.5 * H).replace(/\s/g, ' ');
    };
    expect(label(false)).toBe('15:30');
    expect(label(true)).toBe('3:30 PM');
  });
});

describe('data labels', () => {
  const labels = (series: Serie[], points: EntityCachePoints[], extra: object = {}) =>
    buildChartOption(makeConfig(series, extra), hass, undefined, renderData(points)).series.map(
      (serie: any) => serie.label,
    );

  it('are on only for the series asking for them on a time chart', () => {
    const points: EntityCachePoints = [[START, 1]];
    const shown = labels(
      [{}, { show: { datalabels: true } }, { show: { datalabels: false } }, { show: { datalabels: 'total' } }],
      [points, points, points, points],
    );
    expect(shown.map((label: any) => !!label?.show)).toEqual([false, true, false, true]);
  });

  it('show the value with its precision, with its own sign for an inverted series', () => {
    const show = { datalabels: true };
    const [plain, inverted] = labels(
      [
        { show, float_precision: 1 },
        { show, float_precision: 1, invert: true },
      ],
      [[[START, 12.34]], [[START, -12.34]]],
    );
    expect(plain.formatter({ value: [START, 12.34] })).toBe('12.3');
    expect(inverted.formatter({ value: [START, -12.34] })).toBe('12.3');
    expect(inverted.formatter({ value: [START, 0] })).toBe('0.0');
    expect(plain.formatter({ value: [START, null] })).toBe('');
  });

  it('show the total of the stack with total', () => {
    const show = { datalabels: 'total' };
    const [label] = labels(
      [
        { type: 'column', show, float_precision: 2 },
        { type: 'column', show, float_precision: 2 },
      ],
      [[[START, 100.4]], [[START, 100.056]]],
      { stacked: true },
    );
    expect(label.formatter({ value: [START, 100.4] })).toBe('200.46');
  });

  // RomRider/apexcharts-card#1412: the points of statistics that only draw the line in and out of the chart
  it('are not written on the points outside the chart, also with the formatter of echarts_config', () => {
    const times = [START, START + H, START + 2 * H];
    const shown = (echarts_config?: object) => {
      const config = makeConfig([{ show: { datalabels: true }, echarts_config }]);
      // The series' place in the config, not in the chart
      config.series_in_graph[0].index = 3;
      const outsideChart = (index: number, time: number) => index === 3 && time === times[2];
      const data = { ...renderData([times.map((t, i) => [t, i + 1])]), outsideChart };
      const [main] = buildChartOption(config, hass, undefined, data).series;
      return times.map((time, i) => main.label.formatter({ value: [time, i + 1] }));
    };
    expect(shown()).toEqual(['1', '2', '']);
    const label = { formatter: (params: any) => `${params.value[1]} €` };
    expect(shown({ label })).toEqual(['1 €', '2 €', '']);
  });

  it("show the series' value in a pie, its share with percent, nothing with false", () => {
    const series = [{}, { show: { datalabels: 'percent' } }, { show: { datalabels: false } }];
    const graphs = [7, 8, 9].map((lastState) => ({ lastState })) as any;
    for (const chart_type of ['pie', 'donut']) {
      const { formatter } = buildChartOption(
        makeConfig(series, { chart_type }),
        hass,
        graphs,
        renderData([], [7, 8, 9]),
      ).series[0].label;
      const label = (dataIndex: number) => formatter({ dataIndex, percent: 40 });
      expect([0, 1, 2].map(label)).toEqual(['7', '40%', '']);
    }
  });

  it("read the state of a pie's series by its place in the config, not in the chart", () => {
    const config = makeConfig([{ index: 1 }], { chart_type: 'pie' });
    const graphs = [7, 8].map((lastState) => ({ lastState })) as any;
    const { formatter } = buildChartOption(config, hass, graphs, renderData([], [8])).series[0].label;
    expect(formatter({ dataIndex: 0, percent: 100 })).toBe('8');
  });
});

describe('legend value', () => {
  const legend = (serie: Serie, extra: object = {}, states = hass, data = renderData([[[START, 30]]])) =>
    getLegendItems(makeConfig([serie], extra), states, data).map(({ displayName, value }) => [displayName, value]);
  const show = { legend_value: true };

  it('has nothing for a series left out of the legend', () => {
    expect(legend({ show: { ...show, in_legend: false } })).toEqual([]);
  });

  it('puts the unit where the series shows it', () => {
    expect(legend({ show })).toEqual([['Energy', '30 kWh']]);
    expect(legend({ show: { ...show, unit: 'before_value' } })).toEqual([['Energy', 'kWh 30']]);
    expect(legend({ show: { ...show, unit: false } })).toEqual([['Energy', '30']]);
    expect(legend({ show, unit: 'Wh' })).toEqual([['Energy', '30 Wh']]);
  });

  it('shows a duration without a unit', () => {
    expect(legend({ show: { ...show, as_duration: 'minute' } })).toEqual([['Energy', '30m']]);
  });

  it("follows the entity's name, unit and number format of the moment", () => {
    const german = hassWith(
      { friendly_name: 'Energie', unit_of_measurement: 'Wh' },
      { language: 'de', number_format: 'decimal_comma' },
    );
    expect(legend({ show, float_precision: 1 }, {}, german)).toEqual([['Energie', '30,0 Wh']]);
  });

  it('shows a percentage in a radial bar, in the legend and in the bar', () => {
    const data = renderData([], [42.25]);
    const extra = { chart_type: 'radialBar' };
    expect(legend({ show, float_precision: 1 }, extra, hass, data)).toEqual([['Energy', '42.3 %']]);
    const { series } = buildChartOption(makeConfig([{ show, float_precision: 1 }], extra), hass, undefined, data);
    expect(series.find((serie: any) => serie.id === 'center-label').detail.formatter()).toBe('42.3%');
  });
});

// The values of a series that has states show as these states (RomRider/apexcharts-card#1386)
describe('values of a series with states', () => {
  const show = { in_legend: true, legend_value: true, datalabels: true };
  const boiler: Serie = { show, state_map: { on: { label: 'Burning' } } };
  const points: EntityCachePoints = [
    [START, 0],
    [START + H, 1],
  ];
  const withStates = (hasStates = true, at = points) => ({ ...renderData([at]), hasStates: [hasStates] });
  // The tooltip reads the value of the series at the hovered time: off at START, on an hour later
  const tooltip = (x: number, hasStates = true) =>
    buildChartOption(makeConfig([boiler]), hass, undefined, withStates(hasStates)).tooltip.formatter([
      { seriesId: 'main-0', value: [x, null] },
    ]);

  it('show their state in the tooltip, without the unit', () => {
    expect(tooltip(START + H)).toContain('>Burning</strong>');
    // No Home Assistant formatter in this hass: the state as it is
    expect(tooltip(START)).toContain('>off</strong>');
    expect(tooltip(START + H)).not.toContain('kWh');
    expect(tooltip(START + H, false)).toContain('>1 kWh</strong>');
  });

  it('show their state in the legend', () => {
    const legend = (data: ChartRenderData) =>
      getLegendItems(makeConfig([boiler]), hass, data).map(({ displayName, value }) => [displayName, value]);
    expect(legend(withStates())).toEqual([['Energy', 'Burning']]);
    expect(legend(withStates(false))).toEqual([['Energy', '1 kWh']]);
  });

  it('show their state in the data labels', () => {
    const label = (hasStates: boolean) =>
      buildChartOption(makeConfig([boiler]), hass, undefined, withStates(hasStates)).series[0].label;
    expect(label(true).formatter({ value: [START + H, 1] })).toBe('Burning');
    expect(label(true).formatter({ value: [START, 0] })).toBe('off');
    expect(label(false).formatter({ value: [START + H, 1] })).toBe('1');
  });

  // RomRider/apexcharts-card#1407
  it("show the entity's state with legend_value: raw, the numbers of a data_generator otherwise", () => {
    const legend = (legend_value: 'raw' | 'before_now', hasStates: boolean, state: string) => {
      const withState = { ...hass, states: { 'sensor.s0': { ...hass.states['sensor.s0'], state } } } as HomeAssistant;
      const config = makeConfig([{ show: { in_legend: true, legend_value } }]);
      const data = { ...withStates(hasStates), legendStates: [1] };
      return getLegendItems(config, withState, data)[0].value;
    };
    expect(legend('raw', false, 'on')).toBe('on');
    expect(legend('before_now', false, 'on')).toBe('1 kWh');
    // Words from the data_generator, on an entity of numbers
    expect(legend('raw', true, '1')).toBe('1 kWh');
    expect(legend('before_now', true, '1')).toBe('on');
  });

  it('show the name the state_map gives to a number, not to a percentage', () => {
    const heating: Serie = { show, state_map: { 1: { label: 'Heating' } } };
    const shown = (value: number) => {
      const option = buildChartOption(makeConfig([heating]), hass, undefined, withStates(false, [[START, value]]));
      return [
        option.tooltip.formatter([{ seriesId: 'main-0', value: [START, null] }]).match(/>([^<>]*)<\/strong>/)?.[1],
        getLegendItems(makeConfig([heating]), hass, withStates(false, [[START, value]]))[0].value,
        option.series[0].label.formatter({ value: [START, value] }),
      ];
    };
    expect(shown(1)).toEqual(['Heating', 'Heating', 'Heating']);
    expect(shown(2)).toEqual(['2 kWh', '2 kWh', '2']);
    const radial = getLegendItems(makeConfig([heating], { chart_type: 'radialBar' }), hass, renderData([], [1]));
    expect(radial[0].value).toBe('1 %');
  });

  // A heater drawn up to the temperature while it is on: its state, not the temperature (RomRider/apexcharts-card#1390)
  it("show the state of a band's series in the tooltip, also where the band isn't drawn", () => {
    const heater: Serie = { type: 'rangeArea', state_map: { on: { label: 'Heating' }, off: { label: 'Idle' } } };
    const tooltipAt = (ranges: unknown[], x: number) =>
      buildChartOption(makeConfig([heater]), hass, undefined, {
        ...renderData([[]]),
        ranges: [ranges],
        hasStates: [true],
      } as ChartRenderData).tooltip.formatter([{ seriesId: 'main-0', value: [x, null] }]);
    const on = [
      [START, [18, 21], 1],
      [START + H, [null, null], 0],
    ];
    expect(tooltipAt(on, START)).toContain('>Heating</strong>');
    expect(tooltipAt(on, START)).not.toContain('–');
    expect(tooltipAt(on, START + H)).toContain('>Idle</strong>');
    // Before its first state: nothing to show
    const unknown = [
      [START, [null, null], null],
      [START + H, [18, 21], 1],
    ];
    expect(tooltipAt(unknown, START)).toBe('');
  });
});

// The labels drawn on a color, in black or white (RomRider/apexcharts-card#1410)
describe('ha_label_contrast', () => {
  // A grey where both rules differ
  const GREY = '#9e9e9e';
  const colors = (ha_label_contrast?: boolean) => {
    const config = makeConfig([{ show: { datalabels: true } }], { ha_label_contrast, now: { show: true } });
    const data = {
      ...renderData([[[START, 1]]]),
      colors: [GREY],
      statLines: [[{ y: 1, text: '⌀ 1' }]],
      now: { x: START + H, color: GREY, label: 'Now' },
    } as ChartRenderData;
    const { series } = buildChartOption(config, hass, undefined, data);
    const main = series.find((serie: any) => serie.id === 'main-0');
    const now = series.find((serie: any) => serie.id === 'annotations');
    return { datalabels: main.label.color, chart_stats: main.markLine.label.color, now: now.markLine.label.color };
  };

  it('picks the text color of the data labels, chart_stats and now', () => {
    const black = { datalabels: '#000', chart_stats: '#000', now: '#000' };
    expect(colors()).toEqual(black);
    expect(colors(false)).toEqual(black);
    expect(colors(true)).toEqual({ datalabels: '#fff', chart_stats: '#fff', now: '#fff' });
  });
});
