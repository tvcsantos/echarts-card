/* eslint-disable @typescript-eslint/no-explicit-any */
import { HomeAssistant } from 'custom-card-helpers';
import { timeTooltipOn } from '../interaction/time-tooltip';
import { valueLabel } from '../series/state-values';
import { niceAxis, XYPoint } from '../series/xy';
import { axisLabel, tickDecimals } from '../series/yaxis-decimals';
import { ChartCardConfig, ChartCardSeriesConfig } from '../types/types';
import { computeName, computeUom, getLang, is12Hour, myFormatNumber } from '../utils/utils';
import {
  alpha,
  axisLabelStyle,
  baseOption,
  buildTimeseriesSerie,
  buildYAxes,
  ChartRenderData,
  ChartTheme,
  customTooltip,
  escapeHtml,
  formatSerieValue,
  getSeriesNames,
  hiddenLegend,
  mergeEChartsConfig,
  textWidth,
  tooltipBase,
  tooltipHtml,
  TooltipRow,
  tooltipRow,
} from './chart-options';
import { MODERN_GRID_OPACITY } from './modern';

/** What an xy chart draws, indexed like `config.series_in_graph` */
export interface XYRenderData {
  /** the points, those of a trend line from its first x to its last */
  points: XYPoint[][];
  /** the time each point is of, as the chart shows times: undefined for the pairs of a data_generator */
  times: (number | undefined)[][];
}

const TITLE_SIZE = 11;
// The numbers and the margins beside and under the plot, which its titles may run over a little
const BESIDE_PLOT = 40;
const UNDER_PLOT = 40;
// Half a point where the plot ends at the card's edges
const HALF_POINT = 5;
// As far as the pointer finds a point of a line
const HOVERED_SIZE = 10;

const titled = (config: ChartCardConfig) => config.layout !== 'minimal';

// The series an xy chart draws the points of `serie` against, undefined for the pairs of a data_generator
const xSerieOf = (config: ChartCardConfig, serie: ChartCardSeriesConfig | undefined) =>
  config.series.find((x) => serie && x.x_of === serie.index);

// The series of the card's config that an xy chart draws
const ownSeries = (config: ChartCardConfig) =>
  config.series_in_graph.filter((serie) => serie.compare_of === undefined && serie.trend_of === undefined);

// The title of an axis along which the values of `series` are: the name and the unit of its only one, or the unit that
// several share
function titleOf(series: ChartCardSeriesConfig[], hass: HomeAssistant | undefined): string | undefined {
  const texts = series.map((serie) => {
    const entity = hass?.states[serie.entity];
    const unit = serie.show.unit === false ? '' : computeUom(0, [serie], undefined, entity).trim();
    return { name: computeName(0, [serie], hass, entity), unit };
  });
  const [units, names] = [new Set(texts.map(({ unit }) => unit)), new Set(texts.map(({ name }) => name))];
  if (!texts.length || units.size > 1) return undefined;
  const [{ name, unit }] = texts;
  if (names.size > 1) return unit || undefined;
  return unit ? `${name} (${unit})` : name;
}

/** `text` if it `fits`, else its start and its end in parentheses, the unit: `Heat pump daily en… (kWh)` */
export function fittingTitle(text: string, fits: (text: string) => boolean): string {
  if (fits(text)) return text;
  const [, name, unit = ''] = text.match(/^(.*?)( \([^()]*\))?$/) ?? [undefined, text];
  for (let length = name.length - 1; length > 0; length--) {
    const shorter = `${name.slice(0, length).trimEnd()}…${unit}`;
    if (fits(shorter)) return shorter;
  }
  return unit.trim();
}

// The name of an axis as its title: in its middle, cut when longer than `room`
function axisTitle(text: string | undefined, room: number, config: ChartCardConfig, theme: ChartTheme): any {
  return {
    name: text && fittingTitle(text, (shown) => textWidth(shown, TITLE_SIZE, theme.fontFamily) <= room),
    nameLocation: 'middle',
    nameTextStyle: { color: axisLabelStyle(config, theme).color, fontSize: TITLE_SIZE, fontFamily: theme.fontFamily },
  };
}

// The bottom axis, with round numbers around the points: those of the hidden series too, so that it stays. The bounds
// of an `echarts_config.xAxis` are kept, the others around them
function xAxisRange(config: ChartCardConfig, points: XYPoint[][], width: number) {
  const own = [config.echarts_config?.xAxis].flat()[0] ?? {};
  const xs = points.flatMap((series) => series.map(([x]) => x));
  const number = (bound: unknown, value: number) => (typeof bound === 'number' ? bound : value);
  const [low, high] = [xs.reduce((a, b) => Math.min(a, b), Infinity), xs.reduce((a, b) => Math.max(a, b), -Infinity)];
  // shortcut: a name every 60px, not after their width
  const count = Math.min(10, Math.max(3, Math.floor(width / 60)));
  const axis = xs.length ? niceAxis(number(own.min, low), number(own.max, high), count) : undefined;
  if (!axis) return undefined;
  return { min: number(own.min, axis.min), max: number(own.max, axis.max), interval: number(own.interval, axis.step) };
}

// The x of a point as the tooltip shows it: named after its entity, with its unit. For pairs without one, that of the
// series next to them if they share it, else the name of the axis in echarts_config
function xValue(
  value: number,
  config: ChartCardConfig,
  serie: ChartCardSeriesConfig,
  hass: HomeAssistant | undefined,
): { name: string; text: string } {
  const xs = ownSeries(config).flatMap((other) => xSerieOf(config, other) ?? []);
  const shared = new Set(xs.map((x) => titleOf([x], hass))).size === 1 ? xs[0] : undefined;
  const x = xSerieOf(config, serie) ?? shared;
  if (x) {
    const entity = hass?.states[x.entity];
    const uom = x.show.unit === false ? '' : computeUom(0, [x], undefined, entity);
    return { name: computeName(0, [x], hass, entity), text: formatSerieValue(config, hass, x, 0, value, uom) };
  }
  const title = [config.echarts_config?.xAxis].flat()[0]?.name;
  return { name: String(title || 'x'), text: String(myFormatNumber(value, hass?.locale, serie.float_precision)) };
}

// The hour, the day or the month a point is of
function pointDate(time: number, serie: ChartCardSeriesConfig, config: ChartCardConfig, hass: HomeAssistant | undefined): string {
  const slot = serie.point_slot;
  const date: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'short', ...(slot === 'month' ? {} : { day: 'numeric' }) };
  const hours: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: 'numeric', ...(is12Hour(config, hass) ? { hour12: true } : { hourCycle: 'h23' }) };
  return new Intl.DateTimeFormat(getLang(config, hass), typeof slot === 'string' ? date : { ...date, ...hours }).format(time);
}

/** The option of `chart_type: xy`: points, lines and areas over a bottom axis of values, the titles on both axes */
export function buildXYOption(
  config: ChartCardConfig,
  hass: HomeAssistant | undefined,
  data: ChartRenderData,
  card?: unknown,
): any {
  const { theme } = data;
  const { points, times } = data.xy ?? { points: [], times: [] };
  const minimal = config.layout === 'minimal';
  const modern = config.layout === 'modern';
  const [width, height] = data.size?.() ?? [500, 250];
  const names = getSeriesNames(config, hass);
  const own = ownSeries(config);
  const axisLineColor = alpha(theme.text, 0.3);
  const splitLineColor = alpha(theme.text, modern ? MODERN_GRID_OPACITY : 0.12);
  const splitLine = { show: !minimal, lineStyle: { type: modern ? 'solid' : 'dashed', color: splitLineColor } };
  const range = xAxisRange(config, points, width - BESIDE_PLOT);
  const decimals = range
    ? tickDecimals([range.min, range.min + range.interval], [range.min, range.interval].every(Number.isInteger) ? 0 : 1)
    : 0;

  const option = baseOption(data, true);
  option.grid = [
    {
      left: minimal ? HALF_POINT : 8,
      right: minimal ? HALF_POINT : 20,
      top: minimal ? 4 : 12,
      bottom: minimal ? HALF_POINT : 4,
      outerBoundsMode: 'same',
      outerBoundsContain: 'all',
    },
  ];
  option.xAxis = [
    {
      type: 'value',
      gridIndex: 0,
      scale: true,
      // null: without points any more, the range before is cleared
      ...(range ?? { min: null, max: null, interval: null }),
      axisLabel: {
        show: !minimal,
        ...axisLabelStyle(config, theme),
        hideOverlap: true,
        // Without points, ECharts makes numbers up
        formatter: (value: number) => (range ? axisLabel(value, hass?.locale, decimals) : ''),
      },
      axisLine: { show: !minimal && !modern, onZero: false, lineStyle: { color: axisLineColor } },
      axisTick: { show: false },
      splitLine,
      ...(titled(config) ? axisTitle(titleOf(own.flatMap((serie) => xSerieOf(config, serie) ?? []), hass), width - BESIDE_PLOT, config, theme) : {}),
    },
  ];
  option.yAxis = buildYAxes(config, hass, data, minimal, false, axisLineColor, splitLineColor).map((built, index) => {
    // ECharts gives an axis beside one of values ticks of its own
    const axis = mergeEChartsConfig({ axisTick: { show: false } }, built);
    if (!titled(config)) return axis;
    const along = config.series_in_graph.filter((serie, i) => own.includes(serie) && (data.seriesYAxisIndex[i] || 0) === index);
    return mergeEChartsConfig(axisTitle(titleOf(along, hass), height - UNDER_PLOT, config, theme), axis);
  });
  option.series = config.series_in_graph.flatMap((serie, index) => {
    const built = buildTimeseriesSerie(config, hass, serie, {
      id: `main-${index}`,
      name: names[index],
      points: (points[index] ?? []).map(([x, y]) => [x, y]),
      color: data.colors[index],
      xAxisIndex: 0,
      yAxisIndex: data.seriesYAxisIndex[index] || 0,
      brush: false,
      hasStates: data.hasStates?.[serie.index],
      theme,
      resolveColor: data.resolveColor,
      haContrast: config.ha_label_contrast,
    });
    return built.map((s) => {
      if (serie.trend_of !== undefined) return { ...s, silent: true };
      // A point under the pointer doesn't fade the others and their trend line, as a series hovered in the header does
      s.data = s.data.map((value: unknown) => ({ value, emphasis: { focus: 'none' } }));
      if (s.type !== 'line') return s;
      // A line shows its tooltip on its points, which don't show but under the pointer
      const points = {
        showSymbol: true,
        showAllSymbol: true,
        symbolSize: HOVERED_SIZE,
        itemStyle: { opacity: 0 },
        emphasis: { ...s.emphasis, itemStyle: { opacity: 1 } },
      };
      return mergeEChartsConfig({ ...s, ...points }, serie.echarts_config ?? {});
    });
  });
  // A trend line has the name of its series
  option.legend = hiddenLegend([...new Set(names)], theme);
  const custom = customTooltip(config, hass, card);
  option.tooltip = {
    ...tooltipBase(data),
    // The point under the pointer, one of many
    trigger: 'item',
    formatter: !timeTooltipOn(config)
      ? undefined
      : (params: any) => {
          const index = Number(/^main-(\d+)$/.exec(String(params.seriesId))?.[1]);
          const serie = config.series_in_graph[index];
          const point = points[index]?.[params.dataIndex];
          if (!serie || !point || point[1] === null) return '';
          const [x, y] = point;
          const value = serie.invert && y ? -y : y;
          const name = names[index].replace(/\u200b/g, '');
          const color = data.colors[index];
          const text = valueLabel(value, serie, data.hasStates?.[serie.index], hass) ?? formatSerieValue(config, hass, serie, index, value);
          const row: TooltipRow = {
            seriesIndex: index,
            dataPointIndex: params.dataIndex,
            name,
            color,
            value,
            text,
            point: [x, y],
            html: tooltipRow(color, name, text),
          };
          const against = xValue(x, config, serie, hass);
          const html = tooltipRow('transparent', against.name, against.text);
          const time = times[index]?.[params.dataIndex];
          const title = time === undefined ? '' : escapeHtml(pointDate(time, serie, config, hass));
          return tooltipHtml(
            config,
            hass,
            [row],
            { title, time: time === undefined ? undefined : new Date(time), x: { ...against, value: x, html } },
            custom,
          );
        },
  };
  return option;
}
