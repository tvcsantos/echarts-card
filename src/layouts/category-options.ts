/* eslint-disable @typescript-eslint/no-explicit-any */
import { TinyColor } from '@ctrl/tinycolor';
import { HomeAssistant } from 'custom-card-helpers';
import { NO_VALUE } from '../card/const';
import { computeTextColor, computeUom, getLang, myFormatNumber } from '../utils/utils';
import { barGroup, isOneRow, oneRowName, POLAR_OPACITY, TreemapGroup, valueSeries } from '../series/category';
import { LABEL_GAP, RADAR_MARKER_SIZE, RADAR_OPACITY, RADAR_STROKE_WIDTH, radarFit } from '../series/radar';
import { axisStateLabel, axisStateRange, valueLabel, withStateLabels } from '../series/state-values';
import { axisLabel } from '../series/yaxis-decimals';
import { timeTooltipOn } from '../interaction/time-tooltip';
import { ChartCardConfig, ChartCardSeriesConfig } from '../types/types';
import {
  alpha,
  axisLabelStyle,
  baseOption,
  buildTimeseriesSerie,
  buildYAxes,
  ChartRenderData,
  comparedSeries,
  computeStackTotals,
  customTooltip,
  drawOrder,
  escapeHtml,
  formatSerieValue,
  getSeriesNames,
  hiddenLegend,
  mergeEChartsConfig,
  strokeDash,
  textWidth,
  tooltipBase,
  tooltipHtml,
  TooltipRow,
  tooltipRow,
} from './chart-options';
import { CLOSE_UP } from './close-up';
import { MODERN_GRID_OPACITY } from './modern';
import { fittingTicks } from '../data/cycle';
import { cellGap, Scale, scaleStrip } from '../series/heatmap';

/** What a category chart draws (see `_categoryData` in the card) */
export interface CategoryRenderData {
  /** the names of the slots */
  labels: string[];
  /** the values drawn, by row and slot: a row per series in the chart, one for a polar area or a funnel */
  data: (number | null)[][];
  /** the series (its index in `config.series`) each value is of: an entry, or a series of its own */
  sources: (number | undefined)[][];
  /** the tiles of a treemap */
  groups?: TreemapGroup[];
  /** the names of the series in the chart */
  names: string[];
  /** a chart of one row of values: the color of each slot, none for one without a value */
  colors?: (string | undefined)[];
  /** the number of values in the slots the data_generator of each series in the chart names, or in those of its `cycle` */
  generated?: (number | undefined)[];
  /** a heatmap: its rows, `split` when they are several of one series, the names of the card's series, and its scale of colors */
  heatmap?: { rows: { name: string; split: boolean }[]; names: string[]; scale?: Scale };
  /** the slots of a `cycle`, and their names under the axis (see cycleTicks) */
  cycle?: { slots: string[]; ticks: string[][] };
}

// The color of a slot of `categories` that has no value
export const EMPTY_COLOR = 'rgba(128, 128, 128, 0.5)';
const LABEL_FONT_SIZE = 12;

/**
 * The names of what the chart hides and shows: a series, the slices of a polar area and the stages of a funnel, the
 * groups of a treemap (an empty name for the group of the series of their own)
 */
export function chartNames(
  config: ChartCardConfig,
  hass: HomeAssistant | undefined,
  category: CategoryRenderData | undefined,
): string[] {
  if (isOneRow(config.chart_type)) return category?.labels ?? [];
  if (config.chart_type === 'treemap') return category?.groups?.map((group) => group.name) ?? [];
  // Its rows can't be hidden
  if (config.chart_type === 'heatmap') return [];
  return getSeriesNames(config, hass);
}

// The series whose data_generator names slots, or with a cycle, by their index in the config (see hasSlots)
function slotsBySeries({ config, category }: Context): ({ slots?: [] } | undefined)[] {
  const graphs: ({ slots?: [] } | undefined)[] = [];
  config.series_in_graph.forEach((serie, row) => {
    if (category.generated?.[row] !== undefined) graphs[serie.index] = { slots: [] };
  });
  return graphs;
}

/** The option of a category chart: bar, radar, polarArea, funnel, treemap or heatmap */
export function buildCategoryOption(
  config: ChartCardConfig,
  hass: HomeAssistant | undefined,
  data: ChartRenderData,
  card?: unknown,
): any {
  const category = data.category ?? { labels: [], data: [], sources: [], names: [] };
  const context: Context = {
    config,
    hass,
    data,
    category,
    card,
    slotSerie: (row, slot) => {
      const index = category.sources[row]?.[slot];
      return index === undefined ? undefined : config.series[index];
    },
  };
  const option = baseOption(data, false);
  option.legend = hiddenLegend(chartNames(config, hass, category).filter((name) => name), data.theme);
  switch (config.chart_type) {
    case 'bar':
      return Object.assign(option, barOption(context));
    case 'radar':
      return Object.assign(option, radarOption(context));
    case 'polarArea':
      return Object.assign(option, polarAreaOption(context));
    case 'funnel':
      return Object.assign(option, funnelOption(context));
    case 'heatmap':
      return Object.assign(option, heatmapOption(context));
    default:
      return Object.assign(option, treemapOption(context));
  }
}

interface Context {
  config: ChartCardConfig;
  hass: HomeAssistant | undefined;
  data: ChartRenderData;
  category: CategoryRenderData;
  card: unknown;
  /** the series whose value is drawn in a slot of a row: an entry, or a series of its own */
  slotSerie: (row: number, slot: number) => ChartCardSeriesConfig | undefined;
}

/* ------------------------------------------------------------------------- */
/* Values                                                                    */
/* ------------------------------------------------------------------------- */

// The value of a slot as its series has it: `invert` draws its opposite
const ownValue = (serie: ChartCardSeriesConfig | undefined, value: number) => (serie?.invert && value ? -value : value);

// The value of a slot as its data label: its state, or its number without its unit
function labelText({ hass, data }: Context, serie: ChartCardSeriesConfig, drawn: number): string {
  const value = ownValue(serie, drawn);
  return (
    valueLabel(value, serie, data.hasStates?.[serie.index], hass) ??
    (myFormatNumber(value, hass?.locale, serie.float_precision) || '')
  );
}

// The value of a slot as the tooltip writes it: its state, or its number in the unit of its own entity
function tooltipText({ config, hass, data }: Context, serie: ChartCardSeriesConfig, drawn: number): string {
  const value = ownValue(serie, drawn);
  const state = valueLabel(value, serie, data.hasStates?.[serie.index], hass);
  return state ?? formatSerieValue(config, hass, serie, 0, value, uomOf(hass, serie));
}

const uomOf = (hass: HomeAssistant | undefined, serie: ChartCardSeriesConfig) =>
  computeUom(0, [serie], undefined, hass?.states[serie.entity]);

/** The color of a slot of a chart of one row of values */
export const slotColorOf = (category: CategoryRenderData, entryColors: string[] | undefined, slot: number): string => {
  const source = category.sources[0]?.[slot];
  return category.colors?.[slot] ?? (source === undefined ? undefined : entryColors?.[source]) ?? EMPTY_COLOR;
};

const colorOf = (data: ChartRenderData, index: number | undefined) =>
  (index === undefined ? undefined : data.entryColors?.[index]) ?? EMPTY_COLOR;

/* ------------------------------------------------------------------------- */
/* Tooltips                                                                  */
/* ------------------------------------------------------------------------- */

// The tooltip over the slot `slot` of a bar chart or a radar: every visible series with a value there
function slotTooltip(context: Context, slot: number): string {
  const { config, hass, data, category, card } = context;
  const label = category.labels[slot] ?? '';
  const order = drawOrder(config.series_in_graph);
  const points = order.flatMap((row): TooltipRow[] => {
    const value = category.data[row]?.[slot];
    if (value === null || value === undefined) return [];
    if (data.isVisible && !data.isVisible(category.names[row])) return [];
    const serie = context.slotSerie(row, slot) ?? config.series_in_graph[row];
    const name = category.names[row].replace(/\u200b/g, '');
    const color = data.colors[row];
    const text = tooltipText(context, serie, value);
    return [
      {
        seriesIndex: row,
        dataPointIndex: slot,
        name,
        color,
        value: ownValue(serie, value),
        text,
        point: [slot, value],
        html: tooltipRow(color, name, text),
      },
    ];
  });
  return tooltipHtml(
    config,
    hass,
    points,
    { title: escapeHtml(label.replace(/\u200b/g, '')), category: label },
    customTooltip(config, hass, card),
    comparedSeries(config, data.colors, getLang(config, hass)),
    (row) => context.slotSerie(row, slot) ?? config.series_in_graph[row],
  );
}

// The tooltip of a slice, a stage or a tile: its value in its own color, under its label
function oneSlotTooltip(
  context: Context,
  slot: { label: string; name: string; value: number | null; color: string; serie: ChartCardSeriesConfig | undefined },
  dataPointIndex: number,
): string {
  const { config, hass, card } = context;
  if (slot.value === null || !slot.serie) return '';
  const text = tooltipText(context, slot.serie, slot.value);
  const name = slot.name.replace(/\u200b/g, '');
  const row: TooltipRow = {
    seriesIndex: 0,
    dataPointIndex,
    name,
    color: slot.color,
    value: ownValue(slot.serie, slot.value),
    text,
    point: slot.value,
    html: tooltipRow(slot.color, name, text),
  };
  const title = escapeHtml(slot.label.replace(/\u200b/g, ''));
  return tooltipHtml(config, hass, [row], { title, category: slot.label }, customTooltip(config, hass, card));
}

/* ------------------------------------------------------------------------- */
/* Bar                                                                       */
/* ------------------------------------------------------------------------- */

// A series of a bar chart drawn as points: a scatter, a line or an area of a single value, which has no line to draw
// `named`: the number of values in the slots its data_generator names, or in those of its cycle
const pointed = (serie: ChartCardSeriesConfig, named: number | undefined) => {
  if (serie.type === 'scatter' || serie.type === 'column' || serie.entities) return serie.type === 'scatter';
  return named === undefined ? !serie.cycle : named < 2;
};

// The y-axis' labels beside the plot, and the margin on its other side
const BESIDE_PLOT = 50;

/**
 * The name under the axis of each slot of a cycle, '' where it doesn't fit, for the width of each draw. undefined without
 * a cycle, or when echarts_config says which are shown
 */
function cycleNames({ config, data, category }: Context, beside = BESIDE_PLOT): ((slot: number) => string | undefined) | undefined {
  const { cycle } = category;
  const own = [config.echarts_config?.xAxis].flat()[0]?.axisLabel?.interval;
  if (!cycle || config.horizontal || own !== undefined) return undefined;
  // Other series can add slots, and 29 February is left out without a value
  const slots = new Map(cycle.slots.map((name, index) => [name, index]));
  let last: { width?: number; names: string[] } = { names: [] };
  return (slot) => {
    const width = data.size?.()?.[0] ?? 0;
    if (last.width !== width) last = { width, names: fittingTicks(cycle.ticks, Math.max(0, width - beside)) };
    const index = slots.get(category.labels[slot]);
    return index === undefined ? undefined : last.names[index];
  };
}

// The points of a bar chart, larger than those of a chart over time: a target among the columns
const POINT_SIZE = 12;

function barOption(context: Context): any {
  const { config, hass, data, category } = context;
  const { theme } = data;
  const minimal = config.layout === 'minimal';
  const modern = config.layout === 'modern';
  const horizontal = !!config.horizontal;
  const axisLineColor = alpha(theme.text, 0.3);
  const splitLineColor = alpha(theme.text, modern ? MODERN_GRID_OPACITY : 0.12);
  const hasColumn = config.series_in_graph.some((serie) => serie.type === 'column');
  const valueAxes = buildYAxes(config, hass, data, minimal, hasColumn, axisLineColor, splitLineColor);
  if (horizontal) {
    valueAxes.forEach((axis) => {
      axis.position = 'bottom';
      axis.offset = 0;
    });
  }
  const shown = cycleNames(context);
  const slotAxis: any = {
    type: 'category',
    gridIndex: 0,
    data: category.labels,
    // The first slot at the top, as the others read from the left
    ...(horizontal ? { inverse: true } : {}),
    axisLabel: {
      show: !minimal,
      ...axisLabelStyle(config, theme),
      // Every name that fits: ECharts would leave out one in two sooner
      interval: 0,
      hideOverlap: true,
      formatter: (label: string, slot: number) => shown?.(slot) ?? label.replace(/\u200b/g, ''),
    },
    // At the bottom of the chart, also with values below zero
    axisLine: { show: !minimal && !modern, onZero: false, lineStyle: { color: axisLineColor } },
    axisTick: { show: !minimal && !modern, alignWithLabel: true, ...(shown ? { interval: (slot: number) => shown(slot) !== '' } : {}), lineStyle: { color: axisLineColor } },
    splitLine: { show: false },
  };
  const totals = computeStackTotals(config, data, context.slotSerie);
  const headroom = config.series_in_graph.some((serie) => serie.show.datalabels && serie.type !== 'column') ? 16 : 0;
  const series = drawOrder(config.series_in_graph).flatMap((row) => {
    const serie = config.series_in_graph[row];
    const named = category.generated?.[row];
    const points = pointed(serie, named);
    const drawn = points && serie.type !== 'scatter' ? { ...serie, type: 'scatter' as const } : serie;
    const group = barGroup(config, serie, !!serie.entities || !!serie.cycle || named !== undefined);
    return buildTimeseriesSerie(config, hass, drawn, {
      id: `main-${row}`,
      name: category.names[row],
      points: data.series[row] || [],
      color: data.colors[row],
      xAxisIndex: 0,
      yAxisIndex: horizontal ? 0 : data.seriesYAxisIndex[row] || 0,
      brush: false,
      totals: totals[row],
      hasStates: data.hasStates?.[serie.index],
      theme,
      resolveColor: data.resolveColor,
      haContrast: config.ha_label_contrast,
      slots: {
        horizontal,
        serie: (slot) => context.slotSerie(row, slot) ?? serie,
        hasStates: (slot) => data.hasStates?.[(context.slotSerie(row, slot) ?? serie).index],
        stack: group === undefined ? undefined : `bar-${group}`,
        closeUp: CLOSE_UP,
        symbolSize: serie.show.points === false ? 0 : POINT_SIZE,
      },
    });
  });
  return {
    grid: [
      {
        left: minimal ? 0 : 8,
        right: minimal ? 0 : 12,
        top: (minimal ? 4 : 12) + headroom,
        bottom: minimal ? 0 : 4,
        outerBoundsMode: 'same',
        outerBoundsContain: 'all',
      },
    ],
    xAxis: horizontal ? valueAxes : [slotAxis],
    yAxis: horizontal ? [slotAxis] : valueAxes,
    series,
    tooltip: {
      ...tooltipBase(data),
      trigger: 'axis',
      axisPointer: { type: 'shadow', shadowStyle: { color: alpha(theme.text, 0.06) } },
      // `modern_tooltip.enabled: false`: ECharts' own
      formatter: !timeTooltipOn(config)
        ? undefined
        : (params: any) => {
            const slot = (Array.isArray(params) ? params[0] : params)?.dataIndex;
            return typeof slot === 'number' ? slotTooltip(context, slot) : '';
          },
    },
  };
}

/* ------------------------------------------------------------------------- */
/* Radar                                                                     */
/* ------------------------------------------------------------------------- */

/** A round step that cuts `range` in about `count` parts: 1, 2, 2.5 or 5 times a power of 10 */
function niceStep(range: number, count: number): number {
  const rough = range / count;
  const power = Math.pow(10, Math.floor(Math.log10(rough)));
  return ([1, 2, 2.5, 5, 10].find((nice) => rough <= nice * power * 1.0001) ?? 10) * power;
}

/** The scale of a radar or a polar area, one for all its axes, from its center: 0, or the lowest value under it */
export function roundScale(
  values: (number | null)[],
  bounds: { min?: number; max?: number } = {},
): { min: number; max: number; splitNumber: number; step: number } {
  const drawn = values.filter((value): value is number => value !== null);
  let min = bounds.min ?? Math.min(0, ...drawn);
  let max = bounds.max ?? Math.max(0, ...drawn);
  if (!(max > min)) max = min + 1;
  const step = niceStep(max - min, 4);
  if (bounds.min === undefined) min = Math.floor(min / step + 1e-9) * step;
  if (bounds.max === undefined) max = Math.ceil(max / step - 1e-9) * step;
  return { min, max, splitNumber: Math.max(1, Math.round((max - min) / step)), step };
}

// The numbers of the scale of a radar or a polar area: over its points or slices, so hidden in the modern layout
function scaleLabel(context: Context, step: number): any {
  const { config, hass, data } = context;
  const own = config.yaxis?.[0];
  const decimals = own?.decimals ?? Math.max(0, -Math.floor(Math.log10(step) + 1e-9), Number.isInteger(step) ? 0 : 1);
  const number = (value: number) => axisLabel(value, hass?.locale, decimals);
  const series = valueSeries(config, config.series_in_graph);
  const drawnOf = (serie: { index: number }) => data.drawn?.[serie.index];
  return {
    show: config.layout !== 'minimal' && (own?.show ?? config.layout !== 'modern'),
    ...axisLabelStyle(config, data.theme),
    formatter: withStateLabels(number, (value) => axisStateLabel(series, value, drawnOf, hass)),
  };
}

// The grid of a radar or a polar area
function roundGrid(config: ChartCardConfig, data: ChartRenderData): { lineStyle: { color: string } } {
  return { lineStyle: { color: alpha(data.theme.text, config.layout === 'modern' ? MODERN_GRID_OPACITY * 1.5 : 0.2) } };
}

function radarOption(context: Context): any {
  const { config, data, category } = context;
  const { theme } = data;
  const count = category.labels.length;
  const visible = category.data.filter((_, row) => !data.isVisible || data.isVisible(category.names[row]));
  const states = axisStateRange(valueSeries(config, config.series_in_graph), (serie) => data.drawn?.[serie.index]);
  const scale = roundScale([...visible.flat(), ...(states ?? [])], data.yAxisMinMax?.[0]);
  const labelled = config.layout !== 'minimal';
  const names = category.labels.map((label) => label.replace(/\u200b/g, ''));
  const fontSize = axisLabelStyle(config, theme).fontSize ?? LABEL_FONT_SIZE;
  const [width, height] = data.size?.() ?? [0, 0];
  const fit = radarFit(
    count,
    width - 8,
    height - 8,
    labelled
      ? { height: fontSize, width: Math.max(0, ...names.map((name) => textWidth(name, fontSize, theme.fontFamily))) }
      : { height: 4, width: 4 },
  );
  const numbers = scaleLabel(context, scale.step);
  const grid = roundGrid(config, data);
  const series = drawOrder(config.series_in_graph).map((row) => {
    const serie = config.series_in_graph[row];
    const opacity = serie.opacity ?? RADAR_OPACITY;
    const copy = serie.compare_of !== undefined;
    const s: any = {
      id: `main-${row}`,
      name: category.names[row],
      type: 'radar',
      color: data.colors[row],
      z: 2 + (serie.z_index ?? 0),
      // Its previous periods without points, over the series' own
      symbol: copy || serie.show.points === false ? 'none' : 'circle',
      symbolSize: RADAR_MARKER_SIZE,
      lineStyle: { width: serie.stroke_width ?? RADAR_STROKE_WIDTH, type: strokeDash(serie.stroke_dash) },
      areaStyle: { opacity },
      emphasis: { focus: 'series' },
      label: {
        show: !!serie.show.datalabels,
        color: computeTextColor(data.colors[row], config.ha_label_contrast),
        backgroundColor: data.colors[row],
        padding: [2, 4],
        borderRadius: 2,
        fontSize: 11,
        formatter: (params: any) => {
          const slot = params.dimensionIndex;
          const value = category.data[row]?.[slot];
          return typeof value === 'number' ? labelText(context, context.slotSerie(row, slot) ?? serie, value) : '';
        },
      },
      // A slot without a value is drawn at the center
      data: [{ name: category.names[row], value: (category.data[row] ?? []).map((value) => value ?? '-') }],
    };
    return serie.echarts_config ? mergeEChartsConfig(s, serie.echarts_config) : s;
  });
  return {
    radar: {
      shape: 'polygon',
      clockwise: true,
      center: [width / 2, height / 2 + fit.offsetY],
      radius: fit.size,
      axisNameGap: LABEL_GAP,
      splitNumber: scale.splitNumber,
      axisName: { show: labelled, ...axisLabelStyle(config, theme) },
      axisLine: grid,
      splitLine: grid,
      splitArea: { show: false },
      // The numbers along the first axis only
      indicator: names.map((name, slot) => ({
        name,
        min: scale.min,
        max: scale.max,
        axisLabel: slot === 0 ? numbers : { show: false },
      })),
    },
    series: count ? series : [],
    tooltip: {
      ...tooltipBase(data),
      trigger: 'item',
      formatter: !timeTooltipOn(config)
        ? undefined
        : () => {
            const [x, y] = data.pointer?.() ?? [0, 0];
            return slotTooltip(context, radarSlot(count, x - width / 2, y - (height / 2 + fit.offsetY)));
          },
    },
  };
}

/** The axis of a radar of `count` axes nearest to a point, from its center: the first one goes up, the next to its right */
export function radarSlot(count: number, x: number, y: number): number {
  const turn = Math.atan2(x, -y) / (2 * Math.PI);
  return count ? (((Math.round(turn * count) % count) + count) % count) : 0;
}

/* ------------------------------------------------------------------------- */
/* Polar area                                                                */
/* ------------------------------------------------------------------------- */

// The color of a slot of a chart of one row of values
function slotColor({ data, category }: Context, slot: number): string {
  return slotColorOf(category, data.entryColors, slot);
}

function oneRowTooltip(context: Context, slot: number): string {
  const { config, category } = context;
  return oneSlotTooltip(
    context,
    {
      label: category.labels[slot] ?? '',
      name: oneRowName(config.series_in_graph, category.names, slotsBySeries(context)),
      value: category.data[0]?.[slot] ?? null,
      color: slotColor(context, slot),
      serie: context.slotSerie(0, slot),
    },
    slot,
  );
}

/*
  A slice per slot, all of the same angle, as far from the center as its value: the bars of a polar chart. A pie with a
  `roseType` has no rings, and gives the place of a hidden slice to the others.
*/
function polarAreaOption(context: Context): any {
  const { config, hass, data, category } = context;
  const values = (category.data[0] ?? []).map((value) => (value === null ? null : Math.abs(value)));
  const shown = values.map((value, slot) => (!data.isVisible || data.isVisible(category.labels[slot]) ? value : null));
  const total = shown.reduce<number>((all, value) => all + (value ?? 0), 0);
  const scale = roundScale(shown);
  const grid = roundGrid(config, data);
  return {
    polar: { radius: config.layout === 'minimal' ? '96%' : '90%', center: ['50%', '50%'] },
    angleAxis: {
      type: 'category',
      data: category.labels,
      startAngle: 90,
      clockwise: true,
      axisLabel: { show: false },
      axisTick: { show: false },
      axisLine: grid,
      splitLine: { show: category.labels.length > 1, ...grid },
    },
    radiusAxis: {
      type: 'value',
      min: 0,
      max: scale.max,
      interval: scale.step,
      axisLabel: scaleLabel(context, scale.step),
      axisLine: { show: false },
      axisTick: { show: false },
      splitLine: { show: true, ...grid },
      // The numbers over the slices
      z: 3,
    },
    series: category.labels.map((label, slot) => {
      const serie = context.slotSerie(0, slot);
      const s: any = {
        id: `main-${slot}`,
        name: label,
        type: 'bar',
        coordinateSystem: 'polar',
        stack: 'slices',
        barCategoryGap: '0%',
        color: slotColor(context, slot),
        itemStyle: {
          opacity: serie?.opacity ?? POLAR_OPACITY,
          borderColor: data.theme.background,
          borderWidth: 2,
        },
        // Hovering a slice, or its state in the header, fades the others (see _highlightSeries)
        emphasis: { focus: 'series' },
        label: {
          show: !!serie && serie.show.datalabels !== false && !!values[slot],
          position: 'middle',
          rotate: 0,
          color: computeTextColor(slotColor(context, slot), config.ha_label_contrast),
          fontSize: LABEL_FONT_SIZE,
          formatter: () => {
            const value = category.data[0]?.[slot];
            if (!serie || typeof value !== 'number') return '';
            if (serie.show.datalabels !== 'percent') return labelText(context, serie, value);
            return `${myFormatNumber(total ? (Math.abs(value) / total) * 100 : 0, hass?.locale, serie.float_precision)}%`;
          },
        },
        data: category.labels.map((_, at) => (at === slot ? (values[slot] ?? '-') : '-')),
      };
      return serie?.echarts_config ? mergeEChartsConfig(s, serie.echarts_config) : s;
    }),
    tooltip: {
      ...tooltipBase(data),
      trigger: 'item',
      formatter: !timeTooltipOn(config) ? undefined : (params: any) => oneRowTooltip(context, params.dataIndex),
    },
  };
}

/* ------------------------------------------------------------------------- */
/* Funnel                                                                    */
/* ------------------------------------------------------------------------- */

function funnelOption(context: Context): any {
  const { config, data, category } = context;
  const values = (category.data[0] ?? []).map((value) => (value === null ? null : Math.abs(value)));
  const minimal = config.layout === 'minimal';
  return {
    series: [
      {
        id: 'funnel',
        type: 'funnel',
        // In the order of the slots, each as wide as its value
        sort: 'none',
        min: 0,
        max: Math.max(...values.map((value) => value ?? 0), 0) || 1,
        minSize: '0%',
        maxSize: '100%',
        left: minimal ? 0 : 16,
        right: minimal ? 0 : 16,
        top: 8,
        bottom: 8,
        gap: 2,
        itemStyle: { borderWidth: 0 },
        emphasis: { focus: 'self' },
        labelLine: { show: false },
        label: { show: true, position: 'inside', padding: [2, 6], borderRadius: 2, fontSize: LABEL_FONT_SIZE },
        data: category.labels.map((label, slot) => {
          const serie = context.slotSerie(0, slot);
          const color = slotColor(context, slot);
          const value = category.data[0]?.[slot];
          const item: any = {
            name: label,
            value: values[slot] ?? 0,
            itemStyle: { color, opacity: serie?.opacity ?? 1 },
            label: {
              show: !!serie && serie.show.datalabels !== false,
              // In a box of the stage's color: readable past the end of a narrow stage
              color: computeTextColor(color, config.ha_label_contrast),
              backgroundColor: color,
              formatter: () =>
                `${label.replace(/\u200b/g, '')}: ${serie && typeof value === 'number' ? labelText(context, serie, value) : NO_VALUE}`,
            },
          };
          return serie?.echarts_config ? mergeEChartsConfig(item, serie.echarts_config) : item;
        }),
      },
    ],
    tooltip: {
      ...tooltipBase(data),
      trigger: 'item',
      formatter: !timeTooltipOn(config) ? undefined : (params: any) => oneRowTooltip(context, params.dataIndex),
    },
  };
}

/* ------------------------------------------------------------------------- */
/* Treemap                                                                   */
/* ------------------------------------------------------------------------- */

// How much of a group's color its smallest tiles lose to white
const TREEMAP_SHADE = 0.45;

/** The color of an entry's tile: its series', lighter for the smaller values of its group */
export function tileColor(color: string, value: number, values: number[]): string {
  const highest = Math.max(...values.map(Math.abs));
  const share = highest ? Math.abs(value) / highest : 1;
  return new TinyColor(color).mix('#ffffff', (1 - share) * TREEMAP_SHADE * 100).toRgbString();
}

function treemapOption(context: Context): any {
  const { config, data, category } = context;
  const groups = category.groups ?? [];
  const minimal = config.layout === 'minimal';
  const colors = groups.map((group) =>
    group.sources.map((source, k) =>
      group.name === ''
        ? colorOf(data, source)
        : tileColor(colorOf(data, source), group.values[k], group.values),
    ),
  );
  const nodes = groups.map((group, g) => {
    const first = config.series[group.sources[0]];
    const drawn = group.name === '' ? undefined : (config.series[first?.entry_of ?? -1] ?? first);
    const node: any = {
      name: group.name.replace(/\u200b/g, ''),
      children: group.labels.map((label, k) => {
        const serie = config.series[group.sources[k]];
        const color = colors[g][k];
        const tile: any = {
          name: label.replace(/\u200b/g, ''),
          value: Math.abs(group.values[k]),
          // Which tile it is, for the tooltip
          tile: [g, k],
          itemStyle: { color, opacity: serie.opacity ?? 1 },
          label: {
            color: computeTextColor(color, config.ha_label_contrast),
            formatter: () => {
              const name = label.replace(/\u200b/g, '');
              return serie.show.datalabels === false ? name : `${name}\n${labelText(context, serie, group.values[k])}`;
            },
          },
        };
        // A series of its own has its tile, one with entities its group
        return group.name === '' && serie.echarts_config
          ? mergeEChartsConfig(tile, serie.echarts_config)
          : tile;
      }),
    };
    return drawn?.echarts_config ? mergeEChartsConfig(node, drawn.echarts_config) : node;
  });
  return {
    series: [
      {
        id: 'treemap',
        type: 'treemap',
        left: minimal ? 0 : 16,
        right: minimal ? 0 : 16,
        top: minimal ? 0 : 8,
        bottom: minimal ? 0 : 8,
        roam: false,
        nodeClick: false,
        breadcrumb: { show: false },
        // On by default in a treemap, whatever the chart's
        animation: config.echarts_config?.animation !== false,
        animationDurationUpdate: 500,
        itemStyle: { borderWidth: 0, gapWidth: 2, borderColor: 'transparent' },
        levels: [{ itemStyle: { gapWidth: 4 } }, { itemStyle: { gapWidth: 2 } }],
        label: { show: true, position: 'inside', align: 'center', verticalAlign: 'middle', fontSize: LABEL_FONT_SIZE },
        data: nodes.filter((_, g) => groups[g].name === '' || !data.isVisible || data.isVisible(groups[g].name)),
      },
      // A treemap is one series: these, which draw nothing, give its groups their names, for the header and the buttons
      // of other cards to hide them (see chartNames)
      ...groups
        .filter((group) => group.name !== '')
        .map((group, g) => ({ id: `group-${g}`, name: group.name, type: 'pie', silent: true, showEmptyCircle: false, data: [] })),
    ],
    tooltip: {
      ...tooltipBase(data),
      trigger: 'item',
      formatter: !timeTooltipOn(config)
        ? undefined
        : (params: any) => {
            const [g, k] = params.data?.tile ?? [];
            const group = groups[g];
            if (!group) return '';
            const serie = config.series[group.sources[k]];
            return oneSlotTooltip(
              context,
              { label: group.labels[k], name: group.name, value: group.values[k], color: colors[g][k], serie },
              k,
            );
          },
    },
  };
}

/* ------------------------------------------------------------------------- */
/* Heatmap                                                                   */
/* ------------------------------------------------------------------------- */

// The most room the names of the rows take, the rest cut
const ROW_NAME_WIDTH = 160;
// The scale of colors under the chart
const SCALE_WIDTH = 120;
const SCALE_THICKNESS = 8;
const SCALE_HEIGHT = 32;

/** A value at the end of a heatmap's scale, with the unit of its first series, or its first entry */
function heatmapScaleLabel(value: number, config: ChartCardConfig, hass: HomeAssistant | undefined): string {
  const [first] = config.series_in_graph;
  const serie = config.series.find((entry) => entry.entry_of === first.index) ?? first;
  return formatSerieValue(config, hass, serie, 0, value, uomOf(hass, serie));
}

/*
  A cell per slot of each row, its color on the scale under the chart. ECharts' own heatmap has no room between its cells:
  they are drawn here. The strip of the scale is a visualMap, which an `echarts_config.visualMap` changes: with its own
  colors, the cells take them.
*/
function heatmapOption(context: Context): any {
  const { config, hass, data, category } = context;
  const { theme } = data;
  const minimal = config.layout === 'minimal';
  const { rows = [], names = [], scale } = category.heatmap ?? {};
  const labelStyle = axisLabelStyle(config, theme);
  const fontSize = labelStyle.fontSize ?? LABEL_FONT_SIZE;
  const widest = Math.max(0, ...rows.map(({ name }) => textWidth(name, fontSize, theme.fontFamily)));
  const shown = cycleNames(context, minimal ? 0 : Math.min(ROW_NAME_WIDTH, widest) + 30);
  const ownScale = [config.echarts_config?.visualMap].flat()[0];
  const ownColors = !!(ownScale?.inRange || ownScale?.pieces || ownScale?.type === 'piecewise');
  const strip = !minimal && ownScale?.show !== false;
  const plain = (label: string) => label.replace(/\u200b/g, '');
  const noLines = { axisLine: { show: false }, axisTick: { show: false }, splitLine: { show: false } };
  const cells = rows.flatMap((_, row) =>
    (category.data[row] ?? []).flatMap((value, slot) => (value === null || value === undefined ? [] : [{ row, slot, value }])),
  );
  return {
    grid: [
      {
        left: minimal ? 0 : 8,
        right: minimal ? 0 : 12,
        top: minimal ? 0 : 8,
        bottom: minimal ? 0 : 4 + (strip ? SCALE_HEIGHT : 0),
        outerBoundsMode: 'same',
        outerBoundsContain: 'all',
      },
    ],
    xAxis: [
      {
        type: 'category',
        gridIndex: 0,
        data: category.labels,
        ...noLines,
        axisLabel: {
          show: !minimal,
          ...labelStyle,
          interval: 0,
          hideOverlap: true,
          formatter: (label: string, slot: number) => shown?.(slot) ?? plain(label),
        },
      },
    ],
    yAxis: [
      {
        type: 'category',
        gridIndex: 0,
        // The first row at the top
        inverse: true,
        data: rows.map(({ name }) => name),
        ...noLines,
        axisLabel: { show: !minimal, ...labelStyle, width: ROW_NAME_WIDTH, overflow: 'truncate', formatter: plain },
      },
    ],
    visualMap: scale
      ? [
          {
            type: 'continuous',
            show: strip,
            seriesIndex: 0,
            dimension: 2,
            min: scale.min,
            // ECharts greys a scale of a single value
            max: scale.max > scale.min ? scale.max : scale.min + 1,
            orient: 'horizontal',
            right: 16,
            bottom: 4,
            itemWidth: SCALE_THICKNESS,
            itemHeight: SCALE_WIDTH,
            text: [heatmapScaleLabel(scale.max, config, hass), heatmapScaleLabel(scale.min, config, hass)],
            textGap: 6,
            textStyle: { ...labelStyle },
            calculable: false,
            hoverLink: false,
            // Not under other colors, which it would be merged with
            ...(ownScale?.inRange ? {} : { inRange: { color: scaleStrip(scale) } }),
          },
        ]
      : [],
    series: [
      {
        id: 'heatmap',
        type: 'custom',
        // Its cells are where they are: an update draws at once
        animation: false,
        encode: { x: 0, y: 1, value: 2 },
        data: cells.map(({ row, slot, value }) => [slot, row, value]),
        renderItem: (params: any, api: any) => {
          const cell = cells[params.dataIndex];
          if (!cell) return null;
          const [x, y] = api.coord([cell.slot, cell.row]);
          const [width, height] = api.size([1, 1]);
          const gap = cellGap(Math.min(width, height));
          // On whole pixels: no seam between cells that touch
          const [left, right] = [x - width / 2 + gap / 2, x + width / 2 - gap / 2].map(Math.round);
          const [top, bottom] = [y - height / 2 + gap / 2, y + height / 2 - gap / 2].map(Math.round);
          const color = ownColors || !scale ? api.visual('color') : scale.colorOf(cell.value);
          const serie = context.slotSerie(cell.row, cell.slot);
          return {
            type: 'rect',
            shape: { x: left, y: top, width: right - left, height: bottom - top, r: gap },
            style: { fill: color, opacity: serie?.opacity ?? 1 },
            ...(serie?.show.datalabels
              ? {
                  textContent: {
                    style: {
                      text: labelText(context, serie, cell.value),
                      fill: computeTextColor(color, config.ha_label_contrast),
                      fontFamily: theme.fontFamily,
                      fontSize: 11,
                    },
                  },
                  textConfig: { position: 'inside' },
                }
              : {}),
          };
        },
      },
    ],
    tooltip: {
      ...tooltipBase(data),
      trigger: 'item',
      formatter: !timeTooltipOn(config)
        ? undefined
        : (params: any) => {
            const cell = cells[params.dataIndex];
            const row = cell && rows[cell.row];
            if (!row) return '';
            const serie = context.slotSerie(cell.row, cell.slot);
            const column = category.labels[cell.slot] ?? '';
            // A series is a row, named beside the value; one of several rows is named there, and its row with the column
            return oneSlotTooltip(
              context,
              {
                label: row.split ? `${plain(row.name)} · ${column}` : column,
                name: row.split && serie ? names[serie.index] : row.name,
                value: cell.value,
                color: ownColors ? params.color : (scale?.colorOf(cell.value) ?? ''),
                serie,
              },
              cell.slot,
            );
          },
    },
  };
}
