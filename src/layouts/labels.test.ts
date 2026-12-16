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
    type: 'custom:echarts-card',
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
