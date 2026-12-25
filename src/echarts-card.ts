import { LitElement, html, noChange, TemplateResult, PropertyValues, CSSResultGroup } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { live } from 'lit/directives/live.js';
import { ClassInfo, classMap } from 'lit/directives/class-map.js';
import {
  ChartCardConfig,
  ChartCardSeriesConfig,
  ChartCardYAxis,
  EntityCachePoints,
  minmax_type,
  RangePoint,
  CandlePoint,
  YAxisBound,
  ActionHandlerDetail,
} from './types/types';
import { forwardHaptic, HomeAssistant } from 'custom-card-helpers';
import { purgeLater } from './data/history-cache';
import { stateOnRight, statesAlignClass, statesPosition, tableStatColumns } from './header/header-states';
import {
  headerForStates,
  sideStatesFitAgain,
  sideStatesFitAgainInHeight,
  sideStatesOverflow,
  sideStatesTooHigh,
} from './header/side-states';
import * as pjson from '../package.json';
import { computeColor, computeColors, haColor } from './series/color';
import {
  computeName,
  computeUom,
  formatDate,
  getLang,
  getPercentFromValue,
  is12Hour,
  log,
  myFormatNumber,
  offsetData,
  prettyPrintTime,
  validateInterval,
  validateOffset,
  getLovelace,
  isUsingServerTimezone,
  serverTimeToChartTime,
} from './utils/utils';
import { deepEqual } from './utils/deep-equal';
import { CARD_ELEMENT, defineElement } from './card/define-element';
import echarts, { ECharts } from './card/echarts';
import { stylesCard } from './card/styles';
import { brushSelection, Span } from './interaction/brush-selection';
import { HassEntityState } from 'home-assistant-js-websocket';
import {
  brushPixels,
  buildChartOption,
  CategoryRenderData,
  chartNames,
  ChartRenderData,
  DEFAULT_ASPECT_RATIO,
  EMPTY_COLOR,
  evalConfig,
  fadedYAxes,
  getLegendItems,
  getSeriesNames,
  hoveredPoints,
  LegendItem,
  MinMax,
  stackName,
  TimelineRowData,
  zoomable,
} from './layouts/chart-options';
import {
  CodeScope,
  evalString,
  evalText,
  isCode,
  liveHass,
  TrackedHass,
  trackedEntityChanged,
  usesEval,
} from './data/eval-hass';
import { hasCode, resolveCode } from './data/code-config';
import { historyState, legendStates, rawState, timelineHeaderState } from './series/series-state';
import { missedUpdates, sameWindow } from './data/kept-data';
import { nextUpdate } from './data/next-update';
import { CardKey, formatOffset, localize } from './i18n/localize';
import { followStatistics } from './data/follow-statistics';
import { entityNameFormatterChanged } from './series/entity-name';
import { getEntitySuggestion } from './editor/entity-suggestion';
import { fireEvent } from './card/fire-event';
import { extremaPlot, ExtremaPlot } from './series/extremas';
import { extremaAnnotations, ExtremaMarkPoint } from './series/annotations';
import GraphEntry from './data/graphEntry';
import { bandPoints, chartPoints, ChartPoints } from './data/chart-points';
import {
  headerActions,
  LOOK_UP_RETRY,
  lookUpStatistics,
  refreshInterval,
  StatisticEntities,
  statisticIdsToLookUp,
  withStatisticEntities,
} from './data/statistic-entity';
import {
  findPreset,
  followedPreset,
  parseRangeSelector,
  presetConfig,
  compareChoices,
  comparePicked,
  tickCompare,
  RangePreset,
  rangeControls,
  rangeLabel,
  rangeLabelSamples,
  breakAfterDash,
  rangeNeedsYear,
  rangeNow,
  RangeSelector,
  rangeStep,
} from './interaction/range-selector';
import { placedLayout, RangeLayout, RangePiece, RangePlace, RangeZone } from './interaction/range-layout';
import {
  calendarFields,
  CalendarPeriod,
  CalendarPick,
  calendarPreset,
  syncedPeriod,
} from './interaction/range-calendar';
import './interaction/range-calendar-dialog';
import type { EChartsCardCalendar } from './interaction/range-calendar-dialog';
import { joinSync, syncSend, SyncMember, SyncWindow } from './interaction/sync';
import { headerIsLegend, namedInHeader, slicesInHeader, withNames } from './header/series-names';
import {
  applyYAxisBound,
  axisSeries,
  niceYAxisRanges,
  parseYAxisBound,
  stackedMinMax,
  stackedPoints,
  yAxisBound,
} from './series/yaxis';
import { chartBuckets, statisticsEnds } from './data/column-buckets';
import { groupedAxis } from './data/bucket-align';
import { addDuration, Duration, offsetPointTime, offsetWindow, parseDuration, parseOffset } from './data/duration';
import { cardRows, contentMinRows, sectionGridOptions, sectionMode } from './card/section-mode';
import { cycleLabels, cycleOf, leapDay, slotCount } from './data/cycle';
import { checkRangeBar, isRangeBar } from './series/range-bar';
import {
  chartSide,
  chartSideValue,
  curveBetween,
  edgeSeriesIndex,
  entityEdge,
  followedCurves,
  followsSeries,
  hasSideEdge,
  isChartEdge,
  sideYAxes,
} from './series/band-edges';
import { compareConfigError, compareSeries, spanOffsets } from './data/compare';
import { toDateKind } from './data/to-date';
import { compareParts, compareStat, comparedMoment, headerCompareFunc } from './header/header-compare';
import {
  barGroup,
  categoryRange,
  categoryRows,
  categorySlots,
  entrySeries,
  hasSlotAxis,
  headerName,
  headerOrder,
  hasSlots,
  hasTimeAxis,
  isCategoryChart,
  isOneRow,
  oneRow,
  treemapGroups,
  valueSeries,
} from './series/category';
import { heatmapRows, Scale, scaleColors, solidBackground } from './series/heatmap';
import { givesPairs, trendLine, XYPoint, xyPoints, xySeries } from './series/xy';
import { XYRenderData } from './layouts/xy-options';
import {
  checkEnergyDate,
  energyCollectionKey,
  energyConfig,
  EnergyState,
  energyToday,
  EnergyWindow,
  energyWindow,
} from './data/energy-date';
import './editor/editor';
import { stubConfig } from './card/stub-config';
import { applyAllSeriesConfig, configError, fillSeries, withCardDefaults } from './card/card-defaults';
import { onlyHeaderChanged } from './card/header-change';
import { headerShowsDots } from './layouts/modern';
import { gestureAction, HIDE_SERIES, ISOLATE_SERIES, SHOW_SERIES, TOGGLE_SERIES } from './series/series-toggle';
import { joinCommands, SeriesChart } from './interaction/series-command';
import { CHANGE_STATS, headerStats, statColor, statLines, statName, statSymbol } from './header/header-stats';
import { Drawn, rawLabel, statShowsState, stateFormatter, valueLabel, withStateRange } from './series/state-values';
import { firstWeekday } from './data/first-weekday';
import { spanDates } from './data/span';
import { NearScreen } from './card/near-screen';
import { fixedHeight, reservedHeight } from './card/reserved-height';
import { createCheckers } from 'ts-interface-checker';
import { validateTooltipDateFormat } from './interaction/tooltip-date-format';
import { timeAxisMin } from './data/time-axis';
import { downsampleRenderData, downsampleThreshold } from './data/downsample';
import { mergeConfigTemplates, removeNullTooltipDateFormat } from './card/config-templates';
import {
  ActionConfig,
  ActionsConfig,
  ChartCardExternalConfig,
  ChartCardSeriesExternalConfig,
  HeaderStat,
  StatisticsPeriod,
} from './types/types-config';
import exportedTypeSuite from './types/types-config-ti';
import {
  stateLabel,
  StateColors,
  timelineRowEnd,
  timelineSeries,
  TimelineRow,
  toSegments,
} from './series/timeline';
import { NO_VALUE, TIMESERIES_TYPES, UPDATE_SPACING, UPDATE_WAIT } from './card/const';
import { DEFAULT_COLORS, DEFAULT_GRAPH_SPAN, HOUR_24 } from './card/const';
import { TinyColor } from '@ctrl/tinycolor';
import { actionHandler, hideHoldIndicator, showHoldIndicator } from './card/action-handler-directive';
import { touchGesture } from './interaction/touch-gesture';
import { zoomOn } from './interaction/zoom';
import { timeTooltipOn, tooltipGap } from './interaction/time-tooltip';
import { headerThresholdColor, ParsedThreshold, parseThresholds, resolveThresholds } from './series/color-threshold';

/* eslint no-console: 0 */
// From a timer: a console call made while this file loads has Chromium parse all of it a second time, to know the line
// it comes from. Any other one at the top level of a module would cost the same.
setTimeout(() =>
  console.info(
    `%c ECHARTS-CARD %c v${pjson.version} `,
    'color: orange; font-weight: bold; background: black',
    'color: white; font-weight: bold; background: dimgray',
  ),
);

declare global {
  // Home Assistant performs the actions of the cards that fire it
  interface HASSDomEvents {
    'hass-action': { config: ActionsConfig; action: 'tap' | 'hold' | 'double_tap' };
  }
  interface Window {
    // Cards listed in the dashboard's card picker
    customCards?: {
      type: string;
      name: string;
      preview?: boolean;
      description?: string;
      getEntitySuggestion?: typeof getEntitySuggestion;
    }[];
  }
}

// Exposed so that functions in `echarts_config` can use the ECharts API (eg. echarts.graphic.LinearGradient)
if (!('echarts' in globalThis)) Object.assign(globalThis, { echarts });

// A slice of a polar area or a stage of a funnel: the value of a slot, of the series `source` (none: an empty slot)
type Slice = { name: string; value: number | null; color: string; slot: number; source: number | undefined };
// What the header shows: the state of a series, or one of its slices
type StateItem = { serie: ChartCardSeriesConfig; slice?: Slice };

// Whether a tap, hold or double tap does something
function hasAction(action: ActionConfig | undefined): boolean {
  return !!action?.action && action.action !== 'none';
}

// The lowest and highest value of the history of a series, without its gaps (empty without values). Of the points in the
// chart only (see historyInside)
function historyMinMax(graph: GraphEntry | undefined): MinMax {
  let min = Infinity;
  let max = -Infinity;
  // A loop, not Math.min(...array): spreading a large history overflows the call stack
  for (const [, value] of graph?.historyInside || []) {
    if (value === null) continue;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return min <= max ? { min, max } : {};
}


purgeLater();

// How long a card out of the page keeps its chart. Home Assistant takes its cards out and puts them back in when the
// number of columns changes (screen rotated, sidebar opened), over a few frames on a slow device
const MOVE_TIME = 100;

// What the legend shows before the first draw
const NO_DATA = { colors: [], series: [], values: [] } as unknown as ChartRenderData;

// `EVAL:` is deprecated: said once per page, not on each edit of the config
let evalWarned = false;

class ChartsCard extends LitElement {
  private _hass?: HomeAssistant;

  private _chart?: ECharts;

  private _resizeObserver?: ResizeObserver;

  private _resizeFrame?: number;

  private _loaded = false;

  @property({ type: Boolean }) private _updating = false;

  // The `hass` of the code of the card's own options (`[[[ ]]]` or `EVAL:`), and the entities it read
  private _evalHass?: TrackedHass;
  // The `echarts_config`s as written: their code runs each time the chart is built (see _runEChartsConfig)
  private _echartsSource: {
    main?: unknown;
    brush?: unknown;
    axes?: unknown[];
    series?: unknown[];
    now?: unknown;
  } = {};
  // The entities the `echarts_config` code read when it ran, and the hass of the functions it gave
  private _echartsRead = new Set<string>();
  private _echartsTracked: TrackedHass[] = [];

  // What one of those entities changing during an update left to do after it: draw the chart again, or update
  // it first when a y-axis `min` or `max` depends on the states (the update computes the range of the y-axes)
  private _evalPending?: 'redraw' | 'update';

  // The `color_threshold` of each series, by series index, as `parseThresholds` read it
  private _thresholds: (ParsedThreshold[] | undefined)[] = [];

  private _graphs: (GraphEntry | undefined)[] | undefined;

  @property({ attribute: false }) private _config?: ChartCardConfig;

  private _entities: HassEntityState[] = [];

  // The hass Home Assistant gave the card. `_hass` is the same, with the statistic entities added.
  private _sourceHass?: HomeAssistant;

  // Statistics read without an entity (see statistic-entity.ts), and those being looked up
  private _statisticEntities: StatisticEntities = {};

  private _statisticLookups = new Set<string>();

  // When the last look-up that failed was sent, undefined once one works
  private _statisticLookupFailed?: number;

  private _interval?: number;

  // While the card is out of the page, until it has really left: see MOVE_TIME
  private _leaving?: ReturnType<typeof setTimeout>;

  // An update ended while the card was out of the page
  private _drawnAway = false;

  private _intervalTimeout?: ReturnType<typeof setInterval>;
  private _intervalLength?: number;

  // The update that waits for its time (see _updateSoon): it goes on when the chart is built again
  private _delayTimeout?: ReturnType<typeof setTimeout>;

  // _updating is only the wait of _updateSoon: nothing loads yet
  private _waitsForDelay = false;

  // The chart was replaced while its data loaded: the new one takes that data once it is there
  private _loadRuns = false;

  // A series failed to load the last time
  private _loadFailed = false;

  // The states when the data was last loaded
  private _loadedStates?: HomeAssistant['states'];

  private _colors: string[] = [];

  private _brushColors: string[] = [];

  private _headerColors: string[] = [];

  private _graphSpan: number = HOUR_24;

  // graph_span, which can follow the calendar (`1month`); _graphSpan is its fixed length
  private _graphSpanDuration: Duration = { ms: HOUR_24 };

  private _offset: Duration | undefined = undefined;

  // header.position left/right: the states didn't fit beside the chart at a width of the card's content
  // (_sideStatesTried) and are on top, until it is wider and gives them the width they needed (_sideStatesNeed).
  // The same in height, with range_selector pieces above or under them, for the chart's row (_sideStatesHeight*)
  @property({ attribute: false }) private _statesOnTop = false;
  private _sideStatesNeed = 0;
  private _sideStatesTried = 0;
  private _sideStatesHeightNeed = 0;
  private _sideStatesHeightTried = 0;
  private _cardObserver?: ResizeObserver;
  private _observedCard?: Element;
  // Whether the card is near the screen: the first charts to draw are, and only those update
  private _nearScreen = new NearScreen(() => this._catchUp());
  // An update was due while the card was away from the screen
  private _missedUpdate = false;

  @property({ attribute: false }) private _headerState: (number | null)[] = [];

  // The value of each series just before or after now, for `legend_value: before_now|after_now`
  private _legendNow: (number | null | undefined)[] = [];

  // chart_type: timeline: the current state of each series shown in the header, with its color
  @property({ attribute: false }) private _headerText: ({ label: string; color: string } | null)[] = [];

  private _dataLoaded = false;

  // The chart being built is first drawn with the data the series already have
  private _drawLoaded = false;

  // Whether the chart was drawn with data
  private _drawn = false;

  // Set while the data of a new config loads: the card stays as it was until then (see _swapOnceLoaded)
  // `config`: the one the card still shows. `picked`: something picked in the range_selector, which shows it at once
  private _swap?: { config?: ChartCardConfig; picked: boolean; ownSpinner?: Element };

  // The last look-up of the statistics without an entity
  private _statisticLookup?: Promise<void>;

  // Series `offset`s from the config, and how far each one moves the current span, in ms (set by _getSpanDates)
  private _seriesOffsetDuration: (Duration | undefined)[] = [];

  private _seriesOffset: number[] = [];

  // Where each series with a calendar `offset` stops fetching (set by _getSpanDates), see offsetWindow
  private _seriesOffsetEnd: (number | undefined)[] = [];

  private _seriesTimeDelta: number[] = [];


  private _brushSelectionSpan = 0;

  // The selection the card set last: while the chart still shows it, the user hasn't moved it
  private _brushLastSelection?: Span;

  // full range displayed in the brush
  private _brushRange?: [number, number];

  // range selected in the brush
  private _brushWindow?: [number, number];

  private _yAxisConfig?: ChartCardYAxis[];

  // index of the yaxis for each serie, indexed like `series_in_graph`
  private _seriesYAxisIndex: number[] = [];

  // The series (positions in `series_in_graph`) that were hidden from the legend when the y-axes' automatic range
  // was last computed
  private _rangeHiddenSeries: number[] = [];

  // What the last update drew, and the span it covered: the chart is drawn again from them (see _redraw)
  private _lastRenderData?: ChartRenderData;
  // The data the chart was last drawn with: the last update's, with `downsample`'s merged candles and bands
  private _drawnData?: ChartRenderData;
  // `downsample`: merges the candles and bands again once the brush's selection stops moving (see _onBrushZoom)
  private _brushMergeTimer?: number;
  // Category charts: what the last update drew in their slots
  private _category?: CategoryRenderData;
  // Category charts: the series of each value of the chart, by series and slot (see _slotSerie)
  private _slotSources?: (number | undefined)[][];
  // The slices of a polar area, the stages of a funnel
  private _slices?: Slice[];
  // Whether the header reads as a legend (see _statesHeader)
  private _legendHeader = false;
  // The points of an xy chart's series
  private _xyPoints: XYPoint[][] = [];
  // The pointer in the chart, last seen over it: which axis of a radar it is by
  private _pointer?: [number, number];
  // A chart of one row of values: the color of each slot, none for one without a value (see _categoryData)
  private _slotColors?: (string | undefined)[];

  private _lastSpan?: { start: Date; end: Date };

  // Set when the user shows times in the server's time zone: see serverTimeToChartTime.
  private _toChartTime?: (ts: number) => number;

  @property({ attribute: false }) _lastUpdated: Date = new Date();

  @property({ type: Boolean }) private _warning = false;
  // `[[[ ]]]` code in the config (see code-config.ts): a config waiting for hass to run it, the entities it read,
  // and its mistake, shown in the card
  private _waitingConfig?: ChartCardExternalConfig;
  private _codeRead = new Set<string>();
  // Whether it has any, and while setConfig runs it again for a new window: the window shown before
  private _hasCode = false;
  private _picked?: { shown: ReturnType<ChartsCard['_shownData']>; moved: boolean };
  @property() private _codeError?: string;

  // The config last applied, its code run but before the card filled it in, as JSON
  private _appliedConfig?: string;

  @property({ attribute: false }) private _legendItems: LegendItem[] = [];

  // selection state of the series in the legend (name => visible)
  @property({ attribute: false }) private _legendSelected: Record<string, boolean> = {};

  // `zoom`: the time window zoomed into (undefined when not zoomed), and the selection being drawn, in px of #graph
  @property({ attribute: false }) private _zoomWindow?: [number, number];
  @property({ attribute: false }) private _zoomSelection?: { from: number; to: number };
  // The pan button is on: a drag over the plot moves the zoomed window instead of selecting one. Off once zoomed out
  @property({ attribute: false }) private _panning = false;
  // Where a pan goes next, and the frame that zooms there: the pointer moves more often than a chart can be drawn
  private _panPending?: [number, number];
  private _panFrame?: number;
  // The frame that shares the zoom of ECharts' own controls with the `sync` group: a slider moves at every mouse move
  private _ownZoomFrame?: number;
  // Whether the zoom button of ECharts' `toolbox` (`echarts_config`) is on: a drag over the plot is its own then
  private _toolboxZooms = false;
  private _zoomBound = new WeakSet<HTMLElement>();
  private _hoverBound = new WeakSet<HTMLElement>();

  // `sync`: what the other cards of the group tell this one (see sync.ts)
  private _leaveSync?: () => void;

  // Buttons of other cards that hide or show series (see series-command.ts)
  private _leaveCommands?: () => void;
  // `sync.follow`: what the group gave last, applied again to a new config
  private _followed?: { group: string; value: Parameters<SyncMember['range']>[0] };

  // energy_date_selection: the collection followed, and the period it shows
  private _energyKey?: string;
  private _energyUnsub?: () => void;
  private _energyWindow?: EnergyWindow;
  // The pointer is over this card's chart: only then does its hovered time go to the others
  private _pointerOver = false;
  // How far the tooltip stays from the pointer: further from a finger (see tooltipGap). A tooltip from the `sync` group
  // has no pointer here: as for a mouse
  private _tooltipGap = 12;
  private _tooltipGapBound = new WeakSet<HTMLElement>();
  // The points the tooltip lists, marked on the chart (see _markTooltipPoints)
  private _tooltipMarks: { seriesId: string; dataIndex: number }[] = [];
  // Stops following Home Assistant's new statistics
  private _statisticsUnsub?: () => void;
  private _syncMember: SyncMember = {
    hover: (time) => this._syncHover(time),
    range: (value) => {
      if (this._config?.sync?.follow) {
        this._followRange(value);
        return;
      }
      const { preset, shift, window } = value;
      if (preset !== undefined && this._rangeChanged(preset, window)) {
        const shown = this._shownData();
        const previousCompare = this._rangeCompare;
        // The group's compare, read by _applyPreset
        this._rangeCompare = window?.compare ?? [];
        if (!this._showRange(preset, syncedPeriod(window, this._timezone()), window?.sampling)) {
          this._rangeCompare = previousCompare;
          return;
        }
        this._showPicked(shown);
      }
      if (this._rangeSelector?.navigation && shift !== this._rangeShift) this._moveRange(shift - this._rangeShift);
    },
    zoom: (window) => {
      // Not the chart about to be replaced: the new one gets the group's zoom when it joins
      if (!this._swap) this._zoomTo(window ? [window.min, window.max] : undefined, false);
    },
  };

  // `show.header_stats` of each series, in the order it asks for them, computed at each update
  private _headerStats: (number | null)[][] = [];
  // `compare`: what each series' header value is compared with, see _comparedAt
  private _comparedValues: (number | null)[] = [];

  // `compare` of a series that adds up: its copies' bucket counted up to the same moment, by copy index (see
  // _refreshToDate), and the moment each was last asked for
  private _toDateValues: (number | null)[] = [];
  private _toDateAsked: number[] = [];

  // The config as setConfig got it, templates merged: a `range_selector` preset is applied to it
  private _rawConfig?: ChartCardExternalConfig;

  // The config as Home Assistant gave it, to apply again when the layout changes
  private _givenConfig?: ChartCardExternalConfig;

  private _layout?: string;

  private _rangeSelector?: RangeSelector;

  // The language the labels of _rangeSelector are in: it is parsed again in another one
  private _rangeSelectorLang?: string;

  // The name of the preset shown, and how many steps the arrows moved the chart from now (back when negative)
  @property({ attribute: false }) private _rangePreset?: string;

  @property({ attribute: false }) private _rangeShift = 0;

  // How far one step of the arrows moves the chart
  private _rangeStep?: Duration;

  // The texts the arrows can show (rangeLabelSamples), what they were made for, and whether those with a year are needed
  private _rangeLabels = { key: '', thisYear: '', all: '', withYear: false };
  // The preset's `skip`: its code, and the function it gives
  private _rangeSkipCode?: string;
  private _rangeSkip?: (start: Date, end: Date, hass: HomeAssistant) => unknown;
  // The period picked in the calendar's pop-up (not for presets nor ranges), and the sampling picked there
  private _rangePeriod?: CalendarPeriod;
  private _rangeSampling?: StatisticsPeriod;
  // How many previous periods the range_selector's compare control compares the series with
  // The periods the compare control has ticked, as series `compare` offsets
  @property({ attribute: false }) private _rangeCompare?: string[];

  // The chart must load its data again after the update that runs: the arrows moved it meanwhile
  private _rerunUpdate = false;

  // An entity changed state while an update ran: update again once it is over
  private _stateChanged = false;

  // The y axis of each series in the chart (by position in series_in_graph) and the plot area, as last drawn:
  // the extrema labels go below the line only where they fit above the x axis
  private _extremaPlots: (ExtremaPlot | undefined)[] = [];

  public connectedCallback() {
    super.connectedCallback();
    const moved = this._movedBack();
    if (!moved) this._leaveCommands = joinCommands(() => this._seriesChart());
    const ready = !!this._config && !!this._hass;
    if (ready && !this._loaded) this._initialLoad();
    if (this._sourceHass) {
      this._followEnergy(this._sourceHass);
      this._followStatistics(this._sourceHass);
    }
    if (!moved && (this._config?.update_interval || (ready && this._loaded && this._chart))) {
      window.requestAnimationFrame(() => this._updateOnInterval());
    }
    this._restartInterval(moved);
  }

  disconnectedCallback() {
    super.disconnectedCallback();
    this._leaving = setTimeout(() => this._leave(), MOVE_TIME);
  }

  // Whether the card is back in the page with its chart still there: it goes on as if it had not left
  private _movedBack(): boolean {
    if (!this._leaving) return false;
    clearTimeout(this._leaving);
    this._leaving = undefined;
    // The colors of the theme can't be read out of the page: an update that ended there is drawn again
    if (this._drawnAway && this._chart && !this._updating && !this._swap) {
      this._updating = true;
      this._updateData('loaded');
    }
    this._drawnAway = false;
    return true;
  }

  private _leave(): void {
    this._leaving = undefined;
    this._cardObserver?.disconnect();
    this._nearScreen.leave();
    this._observedCard = undefined;
    this._leaveCommands?.();
    this._stopInterval();
    this._energyUnsub?.();
    this._energyUnsub = undefined;
    this._energyKey = undefined;
    this._statisticsUnsub?.();
    this._statisticsUnsub = undefined;
    this._graphs?.forEach((graph) => {
      graph?.close();
      // New ones may come meanwhile
      graph?.newStatistics(true);
    });
    this._updating = false;
    this._drawnAway = false;
    // ECharts keeps every chart in a global registry until it is disposed, so a chart left alive here keeps the
    // whole card in memory after HA discards it (dashboard save or navigation). connectedCallback rebuilds it
    // through _initialLoad().
    this._destroyCharts();
  }

  private _stopInterval(): void {
    if (this._intervalTimeout) {
      clearInterval(this._intervalTimeout);
      this._intervalTimeout = undefined;
    }
  }

  // `keep`: leaves the timer running when it is still the right one
  private _restartInterval(keep = false): void {
    const hasStatisticEntity = !!this._config?.series.some((serie) => this._statisticEntities[serie.entity]);
    const interval = refreshInterval(this._config?.update_interval ? this._interval : undefined, hasStatisticEntity);
    if (keep && this._intervalTimeout && interval === this._intervalLength) return;
    this._stopInterval();
    this._intervalLength = interval;
    if (interval) {
      this._intervalTimeout = setInterval(() => this._updateOnInterval(), interval);
    }
  }

  private _updateOnInterval(): void {
    this._graphs?.forEach((graph) => graph?.newStatistics(true));
    if (this._swap || this._drawLoaded) {
      // Once the chart being built is drawn
      this._stateChanged = true;
    } else if (!this._updating && this._hass && !this._rangeEnded()) {
      if (this._nearScreen.away) {
        this._missedUpdate = true;
        return;
      }
      this._updating = true;
      this._updateData();
    }
  }

  // Back near the screen: what was due while the card was away
  private _catchUp(): void {
    if (this._missedUpdate) {
      // The update refreshes the data for the `EVAL:` code too: only the redraw is left
      if (this._evalPending) this._evalPending = 'redraw';
      this._updateNow();
    } else if (this._evalPending && !this._updating) {
      this._refreshForEval(this._evalPending);
    }
  }

  // During a swap, the header and the chart stay those of the previous config
  protected shouldUpdate(): boolean {
    return !this._swap || this._swap.picked;
  }

  protected willUpdate(changedProperties: PropertyValues) {
    super.willUpdate(changedProperties);
    // The pan button goes with the zoom, whatever zoomed out
    if (!this._zoomWindow) this._panning = false;
  }

  protected updated(changedProperties: PropertyValues) {
    super.updated(changedProperties);
    this.shadowRoot?.querySelector('#graph')?.classList.toggle('panning', this._panning);
    if (this._config && this._hass && this.isConnected && !this._loaded) {
      this._initialLoad();
    }
    this._observeCard();
    this._fitSideStates();
  }

  // The card's place, and its size: states on a side may no longer fit, or fit again. The card element itself is inline.
  private _observeCard() {
    const card = this.renderRoot.querySelector('ha-card');
    if (!card || card === this._observedCard) return;
    this._observedCard = card;
    this._nearScreen.watch(card);
    if (typeof ResizeObserver === 'undefined') return;
    this._cardObserver ??= new ResizeObserver(() => this._fitSideStates());
    this._cardObserver.disconnect();
    this._cardObserver.observe(card);
  }

  // States on a side that are wider than the room beside the chart go on top, until the card is wide enough
  private _fitSideStates() {
    const header = this._config?.header;
    const position = header?.show && header.show_states ? statesPosition(header) : 'top';
    if (position !== 'left' && position !== 'right') return;
    const wrapper = this.renderRoot.querySelector('.wrapper');
    if (!wrapper) return;
    const chartRow = this.renderRoot.querySelector('#graph-wrapper')?.clientHeight ?? 0;
    if (this._statesOnTop) {
      const table = header?.mode === 'table';
      if (
        sideStatesFitAgain(this._sideStatesNeed, this._sideStatesTried, wrapper.clientWidth, table) &&
        sideStatesFitAgainInHeight(this._sideStatesHeightNeed, this._sideStatesHeightTried, chartRow)
      ) {
        this._statesOnTop = false;
      }
      return;
    }
    const box = this.renderRoot.querySelector('#states-box');
    const states = box?.querySelector('#header__states');
    if (!box || !states) return;
    const marginRight = parseFloat(getComputedStyle(states).marginRight) || 0;
    const wide = sideStatesOverflow(box, { scrollWidth: states.scrollWidth, clientWidth: states.clientWidth, marginRight });
    // With range pieces in their column, in a section: outside one the row grows for them. Without, states higher than
    // the chart are cut (they scroll in a section)
    const high = !!this._config?.section_mode && !!box.querySelector('#range-header') && sideStatesTooHigh(states);
    if (!wide && !high) return;
    if (wide) {
      this._sideStatesNeed = Math.max(this._sideStatesNeed, box.scrollWidth);
      this._sideStatesTried = wrapper.clientWidth;
    }
    if (high) {
      this._sideStatesHeightNeed = Math.max(this._sideStatesHeightNeed, box.scrollHeight);
      this._sideStatesHeightTried = chartRow;
    }
    this._statesOnTop = true;
  }

  private _firstDataLoad() {
    if (this._updating || this._dataLoaded || !this._chart || !this._config || !this._hass) return;
    const data = this._drawLoaded ? 'loaded' : 'load';
    // A state may have changed while the chart was built
    if (this._drawLoaded && this._missed().changed) this._stateChanged = true;
    this._updating = true;
    this._updateData(data).then(() => {
      if (!this._config) return;
      const names = getSeriesNames(this._config, this._hass);
      this._config.series_in_graph.forEach((serie, index) => {
        if (serie.show.hidden_by_default) {
          this._chart?.dispatchAction({ type: 'legendUnSelect', name: names[index] });
        }
      });
    });
  }

  public set hass(hass: HomeAssistant | undefined) {
    // Some containers, like Tabbed Card, set it to undefined while they build their cards: keep the last one
    if (!hass) return;
    const previousStates = this._hass?.states;
    // A rename of an entity, device or area changes the names, not the states
    const namesChanged = entityNameFormatterChanged(this._sourceHass, hass);
    // The tints of a heatmap are of the card's background, light or dark
    const themeChanged = this._config?.chart_type === 'heatmap' && this._sourceHass?.themes !== hass.themes;
    this._sourceHass = hass;
    this._hass = hass;
    // A config whose `[[[ ]]]` code waited for the states, or read an entity that changed and now gives another
    // config: read it again. Its _rebuild sets this hass again.
    if (this._waitingConfig) {
      this._setConfigWithCode(this._waitingConfig);
      return;
    }
    if (this._givenConfig && trackedEntityChanged(this._codeRead, previousStates, hass.states)) {
      let changed = true;
      try {
        const resolved = resolveCode(this._prepareConfig(this._givenConfig), () => this._hass, this);
        this._codeRead = resolved.read;
        changed = JSON.stringify(resolved.config) !== this._appliedConfig;
      } catch {
        // setConfig shows the mistake
      }
      if (changed) {
        const graphs = this._graphs;
        this._setConfigWithCode(this._givenConfig);
        // Only the header changed when the series are still the same ones: the chart takes this hass as usual
        if (this._waitingConfig || this._graphs !== graphs) return;
      }
    }
    // The presets' labels follow the language, known once hass is (it isn't yet at setConfig)
    const rangeLang = getLang(this._config ?? (this._rawConfig as ChartCardConfig | undefined), hass);
    if (this._rawConfig?.range_selector && this._rangeSelector && rangeLang !== this._rangeSelectorLang) {
      this._rangeSelector = parseRangeSelector(this._rawConfig.range_selector, rangeLang);
      this._rangeSelectorLang = rangeLang;
    }
    this._followEnergy(hass);
    if (!this._config || !this._graphs) return;
    this._followStatistics(hass);
    this._lookUpStatistics(hass);
    hass = withStatisticEntities(hass, this._statisticEntities);
    this._hass = hass;

    this._graphs.map((graph) => {
      if (graph) graph.hass = hass;
    });

    let updated = namesChanged;
    let newStates = namesChanged;
    let rawHeaderStatesUpdated = false;
    const series = this._config.series;
    series.forEach((serie, index) => {
      // A series with entities has no entity of its own: its first entry's gives its unit
      const entityId = serie.entity ?? (serie.entities && series.find((entry) => entry.entry_of === index)?.entity);
      const entityState = hass.states[entityId as string] || undefined;
      if (!entityState) {
        this._entities[index] = entityState;
      } else if (
        this._entities[index] !== entityState ||
        // The band of a range follows the states of its edges
        [entityEdge(serie.range?.low)?.entity, entityEdge(serie.range?.high)?.entity].some(
          (edge) => edge && previousStates?.[edge] !== hass.states[edge],
        )
      ) {
        this._entities[index] = entityState;
        newStates = true;
        // A new state gives no new statistics: see _followStatistics. The legend may still show it
        // A trend line follows its series
        if (serie.trend_of === undefined && (!serie.statistics || serie.show.legend_value === 'raw' || !this._dataLoaded)) updated = true;
        if (serie.show.in_header === 'raw') {
          this._headerState[index] = rawState(entityState, serie.attribute, serie.float_precision, serie.state_map);
          rawHeaderStatesUpdated = true;
        }
      }
    });
    if (rawHeaderStatesUpdated) {
      this._headerState = [...this._headerState];
    }
    if (this._config.series.some((_, index) => this._entities[index] === undefined)) {
      this._warning = true;
      return;
    } else if (this._warning) {
      this._warning = false;
      // The swap builds the chart
      if (!this._swap) this._reset();
    }
    if (newStates) this._entities = [...this._entities];
    if (updated) this._dataChanged();
    const changed = (tracked?: TrackedHass) =>
      !!tracked && trackedEntityChanged(tracked.entities, previousStates, hass.states);
    if (this._swap) return;
    if (this._chart && trackedEntityChanged(this._echartsRead, previousStates, hass.states)) {
      // The `echarts_config` code read an entity that changed: it runs again, in a new chart
      this._rebuild(this._allLoaded() ? { zoom: this._zoomWindow, ...this._missed() } : undefined);
    } else if (changed(this._evalHass) || this._echartsTracked.some(changed)) {
      // A bound that is a function or reads an entity changes with the states
      const dynamic = (bound?: YAxisBound) => bound?.type === minmax_type.FUNCTION || !!bound?.read;
      const bounds = this._yAxisConfig?.some((yaxis) => dynamic(yaxis.min_bound) || dynamic(yaxis.max_bound));
      // So does a color_threshold value that reads an entity or is a function
      const thresholds = this._thresholds.some((parsed) => parsed?.some((thres) => thres.dynamic));
      // And the now marker, set by the update
      const now = [this._config?.now?.label, this._config?.now?.color].some(isCode);
      this._refreshForEval(bounds || thresholds || now || this._evalPending === 'update' ? 'update' : 'redraw');
    } else if (themeChanged) {
      this._refreshForEval('update');
    }
  }

  // Looks up the statistics that series read without an entity, then shows them like entities
  private _lookUpStatistics(hass: HomeAssistant): void {
    if (!this._config) return;
    const now = Date.now();
    const retry = this._statisticLookupFailed !== undefined && now - this._statisticLookupFailed >= LOOK_UP_RETRY;
    const ids = statisticIdsToLookUp(this._config.series, hass.states, retry ? {} : this._statisticEntities).filter(
      (id) => !this._statisticLookups.has(id),
    );
    if (ids.length === 0) return;
    // The card keeps its warning during another try
    if (retry) this._statisticLookupFailed = now;
    else ids.forEach((id) => this._statisticLookups.add(id));
    this._statisticLookup = lookUpStatistics(hass, ids).then((found) => {
      ids.forEach((id) => this._statisticLookups.delete(id));
      this._statisticLookupFailed = found ? undefined : now;
      // After a failure, shown as not available until the next try
      const missing = Object.fromEntries(ids.map((id) => [id, null]));
      this._statisticEntities = found ? { ...this._statisticEntities, ...found } : { ...missing, ...this._statisticEntities };
      if (this.isConnected) this._restartInterval();
      if (this._sourceHass) this.hass = this._sourceHass;
      this.requestUpdate();
    });
  }

  // The series have new data: update the chart
  private _dataChanged(): void {
    if (this._config?.update_interval) {
      // The interval updates the data
    } else if (this._updating) {
      // The update that runs may have read the data before this change. One that waits will have it
      if (!this._delayTimeout) this._stateChanged = true;
    } else if (!this._dataLoaded) {
      this._firstDataLoad();
    } else if (!this._rangeEnded()) {
      this._updateSoon();
    }
  }

  // Home Assistant computes statistics every 5 minutes, whatever the states do, and tells when there are new ones
  private _followStatistics(hass: HomeAssistant) {
    const wanted =
      this.isConnected &&
      !!this._config?.series.some((serie) => serie.statistics || entityEdge(serie.range?.low)?.statistics || entityEdge(serie.range?.high)?.statistics);
    if (wanted === !!this._statisticsUnsub) return;
    this._statisticsUnsub?.();
    this._statisticsUnsub = wanted ? followStatistics(hass.connection, (hourly) => this._newStatistics(hourly)) : undefined;
  }

  private _newStatistics(hourly: boolean) {
    this._graphs?.forEach((graph) => graph?.newStatistics(hourly));
    this._dataChanged();
  }

  // The `EVAL:` code read an entity that changed: draw the chart again, so that its formatters run again, after
  // an update of the data when a y-axis `min` or `max` depends on the states. Not during an update: after it.
  private _refreshForEval(refresh: 'redraw' | 'update') {
    if (!this._chart) return;
    if (this._updating || this._nearScreen.away) {
      this._evalPending = refresh;
      return;
    }
    this._evalPending = undefined;
    if (refresh === 'update') {
      this._updating = true;
      this._updateData();
      return;
    }
    this._redraw();
  }

  private _destroyCharts() {
    this._endSwap();
    this._drawn = false;
    this._drawLoaded = false;
    this._leaveSync?.();
    this._leaveSync = undefined;
    this._evalPending = undefined;
    this._rerunUpdate = false;
    this._stateChanged = false;
    this._extremaPlots = [];
    this._lastRenderData = undefined;
    this._lastSpan = undefined;
    this._rangeHiddenSeries = [];
    this._resizeObserver?.disconnect();
    this._resizeObserver = undefined;
    // Also without a chart: a range bar loads again to join its sync group again
    this._loaded = false;
    if (this._chart) {
      this._chart.dispose();
      this._chart = undefined;
      this._dataLoaded = false;
      this._brushRange = undefined;
      this._brushWindow = undefined;
      this._legendSelected = {};
    }
  }

  private _reset() {
    this._updating = false;
    this._destroyCharts();
    if (this._config && this._hass && !this._loaded) {
      this._initialLoad();
    }
  }

  // setConfig, outside of Home Assistant's call: a mistake shows in the card. Tried again on the next states.
  private _setConfigWithCode(config: ChartCardExternalConfig) {
    try {
      this.setConfig(config);
      this._codeError = undefined;
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      if (message !== this._codeError) log(e);
      this._codeError = message;
      this._waitingConfig = config;
    }
  }

  // A copy of the config with its templates merged
  private _prepareConfig(config: ChartCardExternalConfig): ChartCardExternalConfig {
    // `entities` is the old name of `series`
    let configDup: ChartCardExternalConfig & { entities?: ChartCardSeriesExternalConfig[] } = JSON.parse(
      JSON.stringify(config),
    );
    if (configDup.entities) {
      configDup.series = configDup.entities;
      delete configDup.entities;
    }
    if (configDup.config_templates) {
      configDup.config_templates =
        configDup.config_templates && Array.isArray(configDup.config_templates)
          ? configDup.config_templates
          : [configDup.config_templates];
      configDup = mergeConfigTemplates(getLovelace(), configDup);
    }
    return configDup;
  }

  public setConfig(config: ChartCardExternalConfig) {
    this._statesOnTop = false;
    this._sideStatesNeed = 0;
    this._sideStatesTried = 0;
    this._sideStatesHeightNeed = 0;
    this._sideStatesHeightTried = 0;
    this._waitingConfig = undefined;
    this._codeError = undefined;
    this._codeRead = new Set();
    const before = this._appliedConfig;
    this._appliedConfig = undefined;
    const picked = this._picked;
    const shown = picked?.shown ?? this._shownData();
    const pickedShift = this._rangeShift;
    let keepData = false;
    try {
      let configDup = this._prepareConfig(config);
      if (!evalWarned && usesEval(configDup)) {
        evalWarned = true;
        console.warn('echarts-card: `EVAL:` is deprecated, use `[[[ ]]]` like button-card instead');
      }
      const code = hasCode(configDup);
      this._hasCode = code;
      // Its `[[[ ]]]` code may read the states: the config waits for them
      if (code && !this._hass) {
        this._waitingConfig = config;
        return;
      }
      if (code) {
        const resolved = resolveCode(configDup, () => this._hass, this);
        configDup = resolved.config;
        this._codeRead = resolved.read;
      }
      const resolvedConfig = JSON.stringify(configDup);
      // Copies: the card fills in configDup
      const resolved: ChartCardExternalConfig = JSON.parse(resolvedConfig);
      const previous: ChartCardExternalConfig | undefined = before && JSON.parse(before);
      checkNoApexConfig(configDup);
      removeNullTooltipDateFormat(configDup);
      // A range bar may leave `series` out: it has none
      if (configDup.series === undefined && configDup.range_selector) configDup.series = [];
      const { ChartCardExternalConfig } = createCheckers(exportedTypeSuite);
      if (!configDup.experimental?.disable_config_validation) {
        ChartCardExternalConfig.strictCheck(configDup);
      }
      if (!picked && previous && this._config && onlyHeaderChanged(previous, resolved)) {
        this._rawConfig = { ...(this._rawConfig as ChartCardExternalConfig), header: configDup.header };
        this._config = { ...this._config, header: withCardDefaults(configDup).header };
        this._givenConfig = config;
        this._appliedConfig = resolvedConfig;
        return;
      }
      checkRangeBar(configDup);
      checkEnergyDate(configDup);
      this._rawConfig = configDup;
      this._rangeSelectorLang = getLang(configDup as ChartCardConfig, this._hass);
      this._rangeSelector = configDup.range_selector
        ? parseRangeSelector(configDup.range_selector, this._rangeSelectorLang)
        : undefined;
      this._rangeShift = 0;
      const selector = this._rangeSelector;
      // The compare picked stays when the config comes again, if it still can be picked
      const compare = selector?.compare;
      this._rangeCompare = !compare
        ? []
        : this._rangeCompare !== undefined && this._rangeCompare.every((choice) => compare.choices.includes(choice))
        ? this._rangeCompare
        : compare.default;
      if (selector) {
        // Every preset is applied once, so that a mistake in any of them shows now, not on a click
        selector.presets.forEach((preset) => {
          this._applyPreset(preset);
          preset.calendar?.ranges.forEach((range) => this._applyPreset(range));
        });
        // Keep what is shown when the config comes again (dashboard editor, card wrappers), if it still exists
        const current = findPreset(selector, this._rangePreset);
        const kept = current && (!current.calendar || this._rangePeriod) ? current : undefined;
        if (!kept) {
          this._rangePeriod = undefined;
          this._rangeSampling = undefined;
        }
        const shown = kept ?? findPreset(selector, selector.default);
        this._rangePreset = shown?.name;
        if (shown) {
          this._applyPreset(
            shown.calendar && this._rangePeriod ? calendarPreset(shown, this._rangePeriod, this._timezone()) : shown,
            this._rangeSampling,
          );
        }
      } else {
        this._rangePreset = undefined;
        const energy = configDup.energy_date_selection ? this._energyWindow : undefined;
        // _applyConfig fills in the defaults: the raw config keeps the buckets left to the energy picker unset
        if (configDup.energy_date_selection) this._applyConfig(energyConfig(configDup, energy, this._timezone()));
        else this._applyConfig(configDup);
        // On today with `today: graph_span`: no fixed period, the chart follows now
        this._rangePeriod = energy && !energyToday(configDup, energy.period, this._timezone()) ? energy.period : undefined;
      }
      this._givenConfig = config;
      this._appliedConfig = resolvedConfig;
      // What the main card of the group shows, which joinSync would give again only once the chart is built
      const followed = this._followed;
      if (followed && configDup.sync?.follow && configDup.sync.group === followed.group) {
        this._applyFollowed(followed.value);
      }
      // Stays where the arrows moved it, unless their steps changed
      const next = { period: this._rangePeriod, preset: this._rangePreset, shift: picked ? pickedShift : shown.shift };
      if (picked) this._rangeShift = pickedShift;
      if (
        !picked?.moved &&
        sameWindow(
          { ...shown, range_selector: previous?.range_selector },
          { ...next, range_selector: resolved.range_selector },
        )
      ) {
        this._rangeShift = next.shift;
        keepData = this._keepLoaded(shown);
      }
    } catch (e) {
      // Shows the mistake, not the card as it was
      if (this._swap) this._updating = false;
      this._endSwap();
      this._closeReplaced(shown.graphs);
      throw new Error(`echarts-card v${pjson.version}: ${e instanceof Error ? e.message : e}`);
    }
    // Statistics without an entity are looked up again: one may have been imported since. Not when they have data: the
    // card is empty during the look-up
    if (!keepData) {
      this._statisticEntities = {};
      this._statisticLookups.clear();
      this._statisticLookupFailed = undefined;
    }
    this._showNew(shown, keepData, !!picked);
  }

  // `[[[ ]]]` code runs again for each new window shown: setConfig, with the window shown before. False without code
  private _reconfigure(shown: ReturnType<ChartsCard['_shownData']>, moved = false): boolean {
    if (!this._hasCode || !this._givenConfig) return false;
    this._picked = { shown, moved };
    try {
      this._setConfigWithCode(this._givenConfig);
    } finally {
      this._picked = undefined;
    }
    return true;
  }

  // Another preset, period or comparison, picked here or in the sync group, or the energy dates
  private _showPicked(shown: ReturnType<ChartsCard['_shownData']>, keepZoom = false) {
    const same = sameWindow(shown, { period: this._rangePeriod, preset: this._rangePreset, shift: this._rangeShift });
    const spans = (config?: ChartCardConfig) => [config?.graph_span, config?.span];
    // As in _reloadWindow. A comparison keeps the window, and the zoom into it
    const moved = !same || !deepEqual(spans(shown.config), spans(this._config));
    if (moved && !keepZoom) this._syncSend('zoom', undefined);
    if (this._reconfigure(shown)) return;
    this._showNew(shown, same && this._keepLoaded(shown), true);
  }

  // The series that are no longer there stop following their history
  private _closeReplaced(graphs: typeof this._graphs) {
    graphs?.forEach((graph) => !this._graphs?.includes(graph) && graph?.close());
  }

  // Shows the new config: at once when the data is there, else the old chart stays until it is
  private _showNew(shown: ReturnType<ChartsCard['_shownData']>, keepData: boolean, picked: boolean) {
    this._closeReplaced(shown.graphs);
    // The chart left the page when a mistake or a warning is shown instead
    const inPage = this.isConnected && !!this._chart && !!this.shadowRoot?.querySelector('#graph svg');
    if (keepData) this._rebuild({ zoom: this._zoomWindow, ...this._missed() });
    else if (this._drawn && !this._warning && inPage) this._swapOnceLoaded(shown.config, picked);
    else this._rebuild();
  }

  // A new config that needs other data, on a card that shows a chart: that chart and its header stay until the data
  // is there, then everything changes at once. _updating holds back the updates of the chart meanwhile.
  private async _swapOnceLoaded(config: ChartCardConfig | undefined, picked: boolean) {
    this._endSwap();
    const swap: NonNullable<typeof this._swap> = { config, picked };
    this._swap = swap;
    const spinner = this.shadowRoot?.querySelector('#spinner');
    // After a pick, the card renders it
    if (!picked && this._config?.show?.loading && spinner && !spinner.classList.contains('lds-ring')) {
      spinner.classList.add('lds-ring');
      swap.ownSpinner = spinner;
    }
    // For the series that already have their data
    const missed = this._graphs?.some((graph) => graph?.loaded) ? this._missed() : undefined;
    this._updating = true;
    // Read the entities of the new config now instead of waiting for the next state change
    if (this._sourceHass) this.hass = this._sourceHass;
    this._stateChanged = !!missed?.changed;
    this._rerunUpdate = !!missed?.moved;
    try {
      if (this._statisticLookups.size > 0) await this._statisticLookup;
      // The sync group may move the arrows right after the preset: one load for both
      await Promise.resolve();
      let moved: boolean;
      let loaded: boolean;
      do {
        // Moved by the arrows, the series that have their data need the one of the new window too
        moved = this._rerunUpdate;
        this._rerunUpdate = false;
        const { start, end } = this._getSpanDates();
        loaded = await this._loadSeries(start, end, Date.now(), !moved);
      } while (this._swap === swap && this._rerunUpdate);
      if (!loaded && this._swap === swap) this._rerunUpdate = true;
    } catch {
      // Loaded again below, in the new chart
      this._rerunUpdate = true;
    }
    if (this._swap !== swap) return;
    const loaded = { moved: this._rerunUpdate, loadRuns: !!missed?.loadRuns, changed: this._stateChanged };
    this._rebuild(this._allLoaded() ? loaded : undefined);
  }

  // What the data already loaded misses, see missedUpdates
  private _missed(): ReturnType<typeof missedUpdates> {
    const entities = new Set(
      (this._config?.series ?? []).flatMap((serie) =>
        [serie.entity, entityEdge(serie.range?.low)?.entity, entityEdge(serie.range?.high)?.entity].filter((id): id is string => !!id),
      ),
    );
    return missedUpdates({
      moved: this._rerunUpdate,
      loadRuns: this._loadRuns,
      updating: this._updating,
      updateDue: !!this._delayTimeout,
      stateChanged: this._stateChanged,
      onInterval: !!this._config?.update_interval,
      entityChanged: trackedEntityChanged(entities, this._loadedStates, this._sourceHass?.states),
    });
  }

  private _endSwap() {
    if (!this._swap) return;
    this._swap.ownSpinner?.classList.remove('lds-ring');
    this._swap = undefined;
    this.requestUpdate();
  }

  // `once`: only the series that have no data yet. One that fails doesn't stop the others: it keeps the data it had.
  // Gives whether they all loaded.
  private async _loadSeries(start: Date, end: Date, now: number, once = false): Promise<boolean> {
    this._loadedStates = this._sourceHass?.states;
    // The cache only keeps the history up to now: not for a window the arrows moved
    const caching = getLovelace()?.editMode === true || this._viewNow(now) !== now ? false : !!this._config?.cache;
    const loaded = await Promise.all(
      (this._graphs ?? []).map(async (graph, index) => {
        if (!graph) return true;
        graph.cache = caching;
        const [from, to] = this._seriesWindow(index, start, end).map((ts) => new Date(ts));
        // `now` is read just after the window
        const live = from.getTime() <= now && to.getTime() >= now - 1000;
        try {
          await (once ? graph.loadOnce(from, to, live) : graph._updateHistory(from, to, live));
          return true;
        } catch (e) {
          log(e);
          return false;
        }
      }),
    );
    this._loadFailed = !loaded.every(Boolean);
    return !this._loadFailed;
  }

  // What setConfig resets and puts back when the new config shows the same data
  private _shownData() {
    return {
      // During a swap, the one before
      config: this._swap ? this._swap.config : this._config,
      graphs: this._graphs,
      preset: this._rangePreset,
      period: this._rangePeriod,
      shift: this._rangeShift,
      headerState: this._headerState,
      headerText: this._headerText,
      headerStats: this._headerStats,
      comparedValues: this._comparedValues,
      legendNow: this._legendNow,
    };
  }

  // After a new config that shows the same window: the series whose data options are the same as before keep their
  // data. Whether they all have it: the chart can be drawn at once.
  private _keepLoaded(shown: ReturnType<ChartsCard['_shownData']>): boolean {
    this._graphs = this._graphs?.map((graph, index) => {
      const previous = shown.graphs?.[index];
      // The names of the slots of a cycle are made with its data
      const sameNames = !this._config?.series[index].cycle || deepEqual(previous?.cycleFormat(), graph?.cycleFormat());
      return graph && previous?.dataKey === graph.dataKey && previous.namesSlots === graph.namesSlots && previous.givesRows === graph.givesRows && previous.givesPairs === graph.givesPairs && sameNames ? previous : graph;
    });
    this._linkBands();
    if (!this._allLoaded()) return false;
    this._headerState = shown.headerState;
    this._headerText = shown.headerText;
    this._headerStats = shown.headerStats;
    this._comparedValues = shown.comparedValues;
    this._legendNow = shown.legendNow;
    return true;
  }

  // The bands that follow other series span them (see GraphEntry.followed)
  private _linkBands() {
    const series = this._config?.series ?? [];
    this._graphs?.forEach((graph, index) => {
      const serie = series[index];
      if (!graph || !serie || !followsSeries(serie)) return;
      graph.followed = [serie.range?.low, serie.range?.high].map((edge) =>
        isChartEdge(edge) ? this._graphs?.[edgeSeriesIndex(series, edge)] : undefined,
      );
    });
  }

  // What a series draws on its y-axis (RomRider/apexcharts-card#1386): states, or numbers its state_map names. Nothing
  // for a band, drawn at the values of its edges
  private _drawnOf(index: number): Drawn | undefined {
    const graph = this._graphs?.[index];
    if (this._config?.series[index]?.type === 'rangeArea' || !graph) return undefined;
    return { hasStates: graph.hasStates, onlyNamed: graph.onlyNamed };
  }

  private _allLoaded(): boolean {
    return !!this._graphs?.length && this._graphs.every((graph) => !graph || graph.loaded);
  }

  // Applies a preset of the range_selector to the config
  private _applyPreset(preset: RangePreset, sampling?: StatisticsPeriod) {
    if (!this._rawConfig || !this._rangeSelector) return;
    const config = presetConfig(this._rawConfig, preset, this._rangeSelector.adapt_period, sampling, this._rangeCompare);
    try {
      this._applyConfig(config);
    } catch (e) {
      throw new Error(`range_selector preset '${preset.name}': ${e instanceof Error ? e.message : e}`);
    }
    this._rangeStep = preset.step ?? rangeStep(this._graphSpanDuration, this._config?.span);
    this._setRangeSkip(preset.skip);
  }

  private _setRangeSkip(code: string | undefined) {
    this._rangeSkipCode = code;
    this._rangeSkip = undefined;
    if (!code || !this._evalHass) return;
    try {
      this._rangeSkip = evalString(code, this._evalHass.hass, 'start, end') as typeof this._rangeSkip;
    } catch (e) {
      log(e);
    }
  }

  // How many steps the arrows of the preset shown can go past now
  private _rangeMax(): number {
    // A period picked in the calendar has no limit, future included
    if (this._rangePeriod) return Infinity;
    return findPreset(this._rangeSelector, this._rangePreset)?.max ?? 0;
  }

  // Reads a config whose templates are merged: throws on a mistake
  private _applyConfig(configDup: ChartCardExternalConfig) {
    // line is the default: written out, it must change nothing (RomRider/apexcharts-card#1378)
    if (configDup.chart_type === 'line') configDup = { ...configDup, chart_type: undefined };
    applyAllSeriesConfig(configDup);
    const compareError = compareConfigError(configDup);
    if (compareError) throw new Error(compareError);
    // A new object: the series of the card's own config stay without the copies
    configDup = { ...configDup, series: spanOffsets(configDup) };
    configDup = { ...configDup, series: compareSeries(configDup) };
    const error = configError(configDup);
    if (error) throw new Error(error);
    // After the checks, which name the entries by their series
    configDup = { ...configDup, series: entrySeries(configDup) };
    configDup = { ...configDup, series: xySeries(configDup) };
    // checked before the state of the card is reset. Only used by the timeseries charts, but checked for all, eg.
    // when it comes from a template
    validateTooltipDateFormat(configDup.tooltip_date_format);
    const timeseries = TIMESERIES_TYPES.includes(configDup.chart_type) || ['timeline', 'xy'].includes(configDup.chart_type ?? '');
    // writes the dates of the timeseries charts and of `show.last_updated` (an empty locale is the language of
    // Home-Assistant, see `getLang()`)
    if (configDup.locale && (timeseries || configDup.show?.last_updated)) {
      try {
        new Intl.DateTimeFormat(configDup.locale);
      } catch (e) {
        throw new Error(`locale: ${(e as Error).message}`);
      }
    }
    // the card can be configured several times (eg. in the editor): start from the defaults
    this._interval = undefined;
    this._graphSpanDuration = parseDuration(configDup.graph_span || DEFAULT_GRAPH_SPAN, 'graph_span');
    this._graphSpan = this._graphSpanDuration.ms;
    this._offset = configDup.span?.offset ? parseOffset(configDup.span.offset, 'span.offset') : undefined;
    this._brushSelectionSpan = 0;
    this._seriesOffsetDuration = [];
    this._seriesOffset = [];
    this._seriesOffsetEnd = [];
    this._seriesTimeDelta = [];
    this._headerColors = [];
    this._headerState = [];
    // A time chart has none: its tooltip and data labels would take the series of the slots for theirs
    this._slotSources = undefined;
    this._category = undefined;
    this._slotColors = undefined;
    this._xyPoints = [];
    this._toDateValues = [];
    this._toDateAsked = [];
    this._legendNow = [];
    this._headerText = [];
    this._entities = [];
    if (configDup.update_interval) {
      this._interval = validateInterval(configDup.update_interval, 'update_interval');
    }
    if (configDup.span?.end && configDup.span?.start) {
      throw new Error(`span: Only one of 'start' or 'end' is allowed.`);
    }
    if (configDup.brush?.selection_span) {
      this._brushSelectionSpan = validateInterval(configDup.brush.selection_span, 'brush.selection_span');
    }
    configDup.series.forEach((serie, index) => {
      if (serie.offset) {
        this._seriesOffsetDuration[index] = parseOffset(serie.offset, `series[${index}].offset`);
        this._seriesOffset[index] = this._seriesOffsetDuration[index]?.ms || 0;
      }
      if (serie.time_delta) {
        this._seriesTimeDelta[index] = validateOffset(serie.time_delta, `series[${index}].time_delta`);
      }
    });
    // The defaults of 4.0.0: the modern layout, and the header with the colored states (see card-defaults.ts)
    const config = withCardDefaults(configDup);
    // In a sections view, the card fills its cell unless `section_mode: false`, `grid_options.rows: auto` or a `height`
    config.section_mode = sectionMode(configDup.section_mode, this._layout, {
      rows: cardRows(configDup, isRangeBar(configDup)),
    });
    this._config = config;

    const defColors = this._config?.color_list || DEFAULT_COLORS;
    this._colors = [];
    this._brushColors = [];
    if (this._config) {
      this._graphs = this._config.series.map((serie, index) => {
        fillSeries(serie, index, config.chart_type, config.graph_span);
        // An entry is drawn in its series' colour, but in a chart of one row of values, where it is a slice or a stage
        const own =
          serie.entry_of === undefined ? index : isOneRow(config.chart_type) ? (serie.slot as number) : serie.entry_of;
        this._headerColors[index] = haColor(serie.color || defColors[own % defColors.length]);

        // A series with entities draws their values: it loads none of its own
        // A trend line and the x of pairs have none either
        if (serie.entity && !serie.entities && serie.trend_of === undefined && !serie.pairs) {
          const editMode = getLovelace()?.editMode;
          // disable caching for editor
          const caching = editMode === true ? false : config.cache;
          const graphEntry = new GraphEntry(
            index,
            this._graphSpan,
            caching,
            serie,
            this._config?.span,
            this._codeScope(config),
          );
          // Not an entry, which is one slot
          graphEntry.namesSlots = isCategoryChart(config.chart_type) && serie.entry_of === undefined;
          graphEntry.givesPairs = config.chart_type === 'xy' && givesPairs(serie) && serie.show.in_chart;
          graphEntry.givesRows = config.chart_type === 'heatmap' && serie.entry_of === undefined && serie.show.in_chart;
          graphEntry.cycleFormat = () => ({ lang: getLang(config, this._hass), hour12: is12Hour(config, this._hass) });
          graphEntry.onNewStates = () => this._dataChanged();
          if (this._hass) graphEntry.hass = this._hass;
          return graphEntry;
        }
        return undefined;
      });
      this._linkBands();
      followedCurves(config.series);
      // `top` and `bottom` edges of bands need the card to set the range of the y-axis
      config.yaxis = config.yaxis ?? (sideYAxes(config) as ChartCardConfig['yaxis']);
      this._config.series_in_graph = [];
      this._config.series_in_brush = [];
      this._config.series.forEach((serie, index) => {
        if (serie.show.in_chart) {
          this._colors.push(this._headerColors[index]);
          config.series_in_graph.push(serie);
        }
        if (serie.show.in_brush) {
          this._brushColors.push(this._headerColors[index]);
          config.series_in_brush.push(serie);
        }
      });
      if (this._config.yaxis && this._config.yaxis.length > 1) {
        if (
          this._config.series_in_graph.some((serie) => {
            return !serie.yaxis_id;
          })
        ) {
          throw new Error(`Multiple yaxis detected: Some series are missing the 'yaxis_id' configuration.`);
        }
        if (
          this._config.yaxis.some((yaxis) => {
            return !yaxis.id;
          })
        ) {
          throw new Error(`Multiple yaxis detected: Some yaxis are missing an 'id'.`);
        }
      }
      // Code (`[[[ ]]]` or `EVAL:`) reads the card's hass of the moment it runs, even if the card has none yet.
      const evalHass = liveHass(() => this._hass, this._codeScope(config));
      this._evalHass = evalHass;
      this._yAxisConfig = this._generateYAxisConfig(this._config);
      this._yAxisConfig?.forEach((yaxis) => {
        const min = parseYAxisBound(yaxis.min, evalHass.hass);
        const max = parseYAxisBound(yaxis.max, evalHass.hass);
        [yaxis.min, yaxis.min_type, yaxis.min_bound] = [min.value, min.type, min];
        [yaxis.max, yaxis.max_type, yaxis.max_bound] = [max.value, max.type, max];
      });
      // Thresholds get their values on each update of the data (see _resolveThresholds)
      this._thresholds = config.series.map((serie, index) =>
        serie.color_threshold?.length
          ? parseThresholds(serie.color_threshold, evalHass.hass, `series[${index}]`)
          : undefined,
      );
      this._echartsSource = {
        main: config.echarts_config,
        brush: config.brush?.echarts_config,
        axes: config.yaxis?.map((yaxis) => yaxis.echarts_config),
        series: config.series.map((serie) => serie.echarts_config),
        now: config.now?.echarts_config,
      };
      this._echartsRead = new Set();
      this._echartsTracked = [];
      // Its mistakes show as the card's error. Without hass, the code waits for the chart: it may read the states.
      if (this._hass) this._runEChartsConfig(config, true);
    }
  }

  // What the card gives its code besides hass: the card as `this`, and the `variables`
  private _codeScope(config: ChartCardConfig): CodeScope {
    return { card: this, variables: config.variables };
  }

  // Runs the code of the `echarts_config`s with the states of now: their results are reused on every update
  private _runEChartsConfig(config: ChartCardConfig, strict: boolean) {
    const scope = this._codeScope(config);
    const run = (options: unknown) => {
      const tracked = liveHass(() => this._hass, scope);
      const value = options === undefined ? undefined : evalConfig(options, tracked.hass);
      return { value, read: new Set(tracked.entities), tracked };
    };
    try {
      const main = run(this._echartsSource.main);
      const brush = run(this._echartsSource.brush);
      const axes = (this._echartsSource.axes ?? []).map(run);
      const series = (this._echartsSource.series ?? []).map(run);
      const now = run(this._echartsSource.now);
      if (main.value) config.echarts_config = main.value;
      if (brush.value && config.brush) config.brush.echarts_config = brush.value;
      axes.forEach((axis, index) => {
        const yaxis = config.yaxis?.[index];
        if (yaxis && axis.value) yaxis.echarts_config = axis.value;
      });
      series.forEach((serie, index) => {
        if (serie.value) config.series[index].echarts_config = serie.value;
      });
      if (now.value && config.now) config.now.echarts_config = now.value;
      const runs = [main, brush, ...axes, ...series, now];
      this._echartsRead = new Set(runs.flatMap((r) => [...r.read]));
      this._echartsTracked = runs.map((r) => r.tracked);
    } catch (e) {
      if (strict) throw e;
      log(e);
    }
  }

  // Builds the chart again after a new config, and loads its data. With `loaded`, the series already have it: the new
  // chart is drawn with it at once, at that zoom, then updated with what it misses (see _missed).
  private _rebuild(loaded?: { zoom?: [number, number] } & ReturnType<ChartsCard['_missed']>) {
    // Keeps the card's height meanwhile, else the cards below jump, and a scrolled pop-up or page goes back to the top
    const card = this.shadowRoot?.querySelector<HTMLElement>('ha-card');
    if (card) card.style.minHeight = getComputedStyle(card).height;
    this._reset();
    // A new window: the zoom into the old one is gone
    this._zoomWindow = loaded && this._config && zoomable(this._config) ? loaded.zoom : undefined;
    this._drawLoaded = !!loaded;
    this._loadRuns = !!loaded?.loadRuns;
    if (loaded) {
      this._rerunUpdate = loaded.moved;
      this._stateChanged = loaded.changed;
    }
    if (this.isConnected) this._restartInterval(!!loaded);
    // Read the entities of the new config now instead of waiting for the next state change
    if (this._sourceHass) this.hass = this._sourceHass;
  }

  // A preset of the range_selector was picked. Picking the one shown brings the chart back to now.
  private _selectRangePreset(name: string) {
    const preset = findPreset(this._rangeSelector, name);
    if (!preset) return;
    if (preset.calendar) {
      this._openCalendar();
      return;
    }
    if (name === this._rangePreset && !this._rangeSampling) {
      if (this._rangeShift !== 0) this._moveRange(-this._rangeShift);
      return;
    }
    this._pickRange(name);
  }

  // Shows a preset or range, or the calendar with a `period`: for this card and the others of its sync group
  private _pickRange(name: string, period?: CalendarPeriod, sampling?: StatisticsPeriod) {
    const shown = this._shownData();
    if (!this._showRange(name, period, sampling)) return;
    const range = this._syncRange();
    if (range) this._syncSend('range', range);
    this._showPicked(shown);
  }

  // Applies a preset or range, or the calendar preset with the `period` picked in its pop-up, with the sampling
  // picked there. False when there's nothing to show
  private _showRange(name: string, period?: CalendarPeriod, sampling?: StatisticsPeriod): boolean {
    const preset = findPreset(this._rangeSelector, name);
    if (!preset || (preset.calendar && !period)) return false;
    try {
      this._applyPreset(preset.calendar && period ? calendarPreset(preset, period, this._timezone()) : preset, sampling);
    } catch (e) {
      log(e);
      return false;
    }
    this._rangePreset = name;
    this._rangePeriod = preset.calendar ? period : undefined;
    this._rangeSampling = sampling;
    this._rangeShift = 0;
    return true;
  }

  // The compare control ticked these periods: for this card and the others of its sync group. The window shown stays,
  // arrows included
  private _pickCompare(picked: string[]) {
    const preset = findPreset(this._rangeSelector, this._rangePreset);
    if (!preset || picked.join() === (this._rangeCompare ?? []).join()) return;
    const previous = this._rangeCompare;
    const shown = this._shownData();
    this._rangeCompare = picked;
    try {
      this._applyPreset(
        preset.calendar && this._rangePeriod ? calendarPreset(preset, this._rangePeriod, this._timezone()) : preset,
        this._rangeSampling,
      );
    } catch (e) {
      log(e);
      this._rangeCompare = previous;
      return;
    }
    const range = this._syncRange();
    if (range) this._syncSend('range', range);
    this._showPicked(shown);
  }

  // energy_date_selection: follows the collection of Home Assistant's energy date picker, once it exists
  private _followEnergy(hass: HomeAssistant) {
    const option = this._rawConfig?.energy_date_selection;
    const key = option && this.isConnected ? energyCollectionKey(option, (hass as { panelUrl?: string }).panelUrl) : undefined;
    if (key === this._energyKey && (this._energyUnsub || !key)) return;
    this._energyUnsub?.();
    this._energyUnsub = undefined;
    this._energyKey = key;
    const collection = key
      ? (hass.connection as unknown as Record<string, { subscribe?: (cb: (state: EnergyState) => void) => () => void }>)[key]
      : undefined;
    // No picker on the dashboard yet: tried again with the next hass
    if (collection?.subscribe) this._energyUnsub = collection.subscribe((state) => this._energyChanged(state));
  }

  private _energyChanged(state: EnergyState) {
    const window = energyWindow(state);
    const shown = this._energyWindow;
    if (
      shown &&
      shown.period.start === window.period.start &&
      shown.period.end === window.period.end &&
      shown.compare === window.compare
    ) {
      return;
    }
    this._energyWindow = window;
    if (!this._rawConfig) return;
    const shownData = this._shownData();
    try {
      this._applyConfig(energyConfig(this._rawConfig, window, this._timezone()));
    } catch (e) {
      log(e);
      return;
    }
    this._rangePeriod = energyToday(this._rawConfig, window.period, this._timezone()) ? undefined : window.period;
    this._rangeShift = 0;
    // The first dates are not a pick: a card that comes later leaves the zoom of its sync group
    this._showPicked(shownData, !shown);
  }

  // The language of the card's texts (see localize)
  private _lang(): string {
    return getLang(this._config, this._hass);
  }

  private _t(key: CardKey, vars?: Record<string, string | number>): string {
    return localize(this._lang(), key, vars);
  }

  private _timezone(): string | undefined {
    return isUsingServerTimezone(this._hass) ? this._hass?.config.time_zone : undefined;
  }

  // The calendar's pop-up, on what the chart shows: the range shown if it's one of its list, else its dates
  private _openCalendar() {
    const calendar = this._rangeSelector?.presets.find((p) => p.calendar)?.calendar;
    if (!calendar) return;
    const { start, end } = this._getSpanDates();
    const inList = calendar.ranges.some((r) => r.name === this._rangePreset);
    this.shadowRoot?.querySelector<EChartsCardCalendar>('echarts-ha-card-calendar')?.open({
      fields: calendarFields({ start: start.getTime(), end: end.getTime() }, this._timezone()),
      range: inList && this._rangeShift === 0 ? this._rangePreset : undefined,
      sampling: inList || this._rangePeriod ? this._rangeSampling : undefined,
    });
  }

  // Whether the group's range differs from the one shown
  private _rangeChanged(preset: string, window?: SyncWindow): boolean {
    return (
      preset !== this._rangePreset ||
      window?.end !== this._rangePeriod?.end ||
      window?.sampling !== this._rangeSampling ||
      (window?.compare ?? []).join() !== (this._rangeCompare ?? []).join()
    );
  }

  // The arrows of the range_selector: moves the chart by `steps` steps (back when negative)
  private _moveRange(steps: number) {
    const shift = this._rangeShift + steps;
    if (!this._rangeSelector?.navigation || shift > this._rangeMax()) return;
    this._rangeShift = shift;
    const range = this._syncRange();
    if (range) this._syncSend('range', range);
    this._reloadWindow();
  }

  // The window moved: its data again
  private _reloadWindow() {
    // A zoom into the old window would stay there, without data: reset, on the other cards of the group too. Also from a
    // range bar, which has no zoom of its own
    this._syncSend('zoom', undefined);
    this._zoomWindow = undefined;
    // The brush selection starts again at the end of the new window
    this._brushRange = undefined;
    this._brushWindow = undefined;
    if (this._reconfigure(this._shownData(), true)) return;
    this._updateNow();
  }

  private _updateNow() {
    if (this._updating && this._waitsForDelay && !this._swap) {
      // This update doesn't wait: the state that changed is loaded after it
      clearTimeout(this._delayTimeout);
      this._delayTimeout = undefined;
      this._stateChanged = true;
      this._updateData();
    } else if (this._updating) {
      this._rerunUpdate = true;
    } else if (this._chart) {
      this._updating = true;
      this._updateData();
    }
  }

  // The "now" of the chart: the real now, moved by the arrows of the range_selector
  private _viewNow(now: number = Date.now()): number {
    const timezone = isUsingServerTimezone(this._hass) ? this._hass?.config.time_zone : undefined;
    const weekStart = firstWeekday(this._hass?.locale);
    const skipFn = this._rangeSkip;
    const skip =
      skipFn &&
      ((ts: number) => {
        const { start, end } = spanDates(ts, this._graphSpanDuration, this._config?.span, this._offset, timezone, weekStart);
        try {
          return !!skipFn(start, new Date(end.getTime() - 1), this._evalHass?.hass as HomeAssistant);
        } catch (e) {
          // A mistake in the `skip` code: nothing is skipped
          log(e);
          return false;
        }
      });
    // A period picked in the calendar moves from its own end, not from now
    const from = this._rangePeriod?.end ?? now;
    return rangeNow(from, this._rangeStep ?? this._graphSpanDuration, this._rangeShift, timezone, skip);
  }

  // The arrows moved the chart to a window that has ended: its data won't change any more, once it is all there
  private _rangeEnded(): boolean {
    return !this._loadFailed && (this._rangeShift < 0 || !!this._rangePeriod) && this._getSpanDates().end.getTime() <= Date.now();
  }

  /*
    Returns the yaxis configuration and fills `_seriesYAxisIndex`. The `series_id` of each yaxis lists the positions in
    `series_in_graph` of the series drawn against it (see `axisSeries()`).
  */
  private _generateYAxisConfig(config: ChartCardConfig): ChartCardYAxis[] | undefined {
    this._seriesYAxisIndex = [];
    if (!config.yaxis) return undefined;
    const yAxisConfig: ChartCardYAxis[] = config.yaxis.map((yaxis) => {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { echarts_config, ...rest } = yaxis;
      return JSON.parse(JSON.stringify(rest));
    });
    this._seriesYAxisIndex = config.series_in_graph.map((serie, serieIndex) => {
      let idx = -1;
      if (config.yaxis?.length !== 1) {
        // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
        idx = config.yaxis!.findIndex((yaxis) => {
          return yaxis.id === serie.yaxis_id;
        });
      } else {
        idx = 0;
      }
      if (idx < 0) {
        throw new Error(`yaxis_id: ${serie.yaxis_id} doesn't exist.`);
      }
      const yaxis = yAxisConfig[idx];
      yaxis.series_id = [...(yaxis.series_id || []), serieIndex];
      return idx;
    });
    return yAxisConfig;
  }

  static get styles(): CSSResultGroup {
    return stylesCard;
  }

  protected render(): TemplateResult {
    if (this._codeError) {
      // setConfig's message names the card and its version: the title does
      const message = this._codeError.replace(/^echarts-card v\S+: /, '');
      return html`<ha-card>
        <ha-alert alert-type="warning" .title=${`echarts-card v${pjson.version}`}>${message}</ha-alert>
      </ha-card>`;
    }
    if (!this._config || !this._hass) return html``;
    // After a pick, until its data is loaded: only the range_selector shows the new config, `noChange` leaves the rest
    // as it is
    const frozen = !!this._swap?.picked;
    const config = this._swap?.config ?? this._config;
    if (!this._swap) {
      // Until the recorder says whether the statistics without an entity exist
      if (this._statisticLookups.size > 0) return html``;
      if (this._warning || this._config.series.some((_, index) => this._entities[index] === undefined)) {
        return this._renderWarnings();
      }
    }

    const spinnerClass: ClassInfo = {
      'lds-ring': config.show?.loading && this._updating ? true : false,
    };
    const headerShown =
      !!config.header?.show && (!!config.header.show_states || !config.header.standard_format);
    // A range bar: its title (if any) and its range_selector, no states nor chart
    const rangeBar = !!this._rawConfig && isRangeBar(this._rawConfig);
    // A `sync.follow` card, or a single preset without arrows, shows no range_selector
    const range = this._placedRange(config.header, rangeBar, !!config.sync?.follow);
    const statesHeader = this._statesHeader(config);
    // header.position: the states leave the header for their own place around the chart
    const statesAt =
      config.header?.show && config.header.show_states
        ? statesPosition(statesHeader)
        : 'top';
    const wrapperClasses: ClassInfo = {
      wrapper: true,
      'with-header': config.header?.show || true,
      'range-bottom': !!range.bottom,
      [`states-${statesAt}`]: statesAt !== 'top',
      [`header-${config.header?.size}`]: !!config.header?.size,
      'header-table': statesHeader?.mode === 'table',
      'header-stacked': (statesHeader?.mode || 'stacked') === 'stacked',
      'header-slices': isOneRow(config.chart_type) && this._legendHeader,
    };
    const haCardClasses: ClassInfo = {
      section: config.section_mode || false,
      modern: config.layout === 'modern',
      minimal: config.layout === 'minimal',
      'no-background': config.show?.background === false,
      'range-bar': rangeBar,
    };
    // The minimal layout puts the legend at the top (the modern one has none)
    const legendOnTop = config.layout === 'minimal';

    const standardHeaderTitle = config.header?.standard_format ? config.header?.title : undefined;

    return html`
      <ha-card header=${ifDefined(standardHeaderTitle)} class=${classMap(haCardClasses)}>
        <div id="spinner-wrapper">
          <div id="spinner" class=${classMap(spinnerClass)}>
            <div></div>
            <div></div>
            <div></div>
            <div></div>
          </div>
        </div>
        ${this._dataErrors().map((error) => html`<ha-alert alert-type="warning">${error}</ha-alert>`)}
        <div class=${classMap(wrapperClasses)}>
          ${headerShown ? this._renderHeader(range, statesAt === 'top' && !rangeBar) : html``}
          ${this._renderRange(range, 'top')}
          ${rangeBar
            ? html``
            : html`<div id="graph-wrapper">
                  ${!legendOnTop ? html`` : frozen ? noChange : this._renderLegend()}
                  <div id="graph" style="--ac-height: ${reservedHeight(config)}"></div>
                  ${legendOnTop ? html`` : frozen ? noChange : this._renderLegend()} ${this._renderZoom()}
                </div>
                ${statesAt !== 'top'
                  ? html`<div id="states-box" class=${range.header ? 'with-range' : ''}>
                      ${this._renderRange(range, 'header', frozen ? noChange : this._renderStates())}
                    </div>`
                  : html``}`}
          ${this._renderRange(range, 'bottom')}
        </div>
        ${this._renderLastUpdated()} ${this._renderVersion()} ${this._renderCalendar()}
      </ha-card>
    `;
  }

  private _renderLegend(): TemplateResult {
    // The modern layout has no legend: the header names the series, the slices and the stages.
    // `echarts_config.legend.show: true` gives the ECharts legend instead, in any layout
    if (!this._config) return html``;
    if (this._config.layout === 'modern') return html``;
    // Before the first draw, hidden: the room it takes
    const items = this._drawn || this._legendItems.length ? this._legendItems : this._legendOf(NO_DATA);
    if (!items.length) return html``;
    const classes: ClassInfo = {
      top: this._config.layout === 'minimal',
      pending: !this._legendItems.length,
    };
    // The gestures of Home Assistant's chart legend, with differences made on purpose: a hold acts on release and with a
    // mouse too, as in the header (the same action handler), and the name hides or shows the series like its marker,
    // where Home Assistant opens more-info. See "Differences from Home Assistant" in docs/source/config/layouts.md
    return html`
      <div id="legend" class=${classMap(classes)}>
        ${items.map((item) => {
          const itemClasses: ClassInfo = {
            legend__item: true,
            hidden: this._legendSelected[item.name] === false,
          };
          return html`
            <div
              class=${classMap(itemClasses)}
              role="button"
              tabindex="0"
              @action=${(ev: CustomEvent<ActionHandlerDetail | undefined>) => {
                if (ev.detail?.action === 'hold' || ev.detail?.modifier) this._isolateSeries(item.name);
                else this._toggleSeries(item.name);
              }}
              .actionHandler=${actionHandler({ hasHold: true, ownKeys: true })}
              @keydown=${(ev: KeyboardEvent) => {
                if (ev.key === 'Enter' || ev.key === ' ') {
                  ev.preventDefault();
                  if (ev.ctrlKey || ev.metaKey) this._isolateSeries(item.name);
                  else this._toggleSeries(item.name);
                }
              }}
              @mouseenter=${() => this._highlightSeries(item.name, true)}
              @mouseleave=${() => this._highlightSeries(item.name, false)}
            >
              <span class="legend__marker" style="background-color: ${item.color};"></span>
              <span class="legend__name">${item.displayName}${item.value !== undefined ? ':' : ''}</span>
              ${item.value !== undefined ? html`<span class="legend__value">${item.value}</span>` : html``}
            </div>
          `;
        })}
      </div>
    `;
  }

  // Hides the series in the chart, or shows it again. `companions` (its compared periods) follow it: those in the
  // state it was in change with it
  private _toggleSeries(name: string, companions: string[] = []) {
    const shown = (n: string) => this._legendSelected[n] !== false;
    const was = shown(name);
    [name, ...companions.filter((n) => shown(n) === was)].forEach((n) =>
      this._chart?.dispatchAction({ type: 'legendToggleSelect', name: n }),
    );
  }

  // Shows only that series, or every series again when it already is the only one shown. Its `companions` (its
  // compared periods) are kept with it
  private _isolateSeries(name: string, companions: string[] = []) {
    const names = this._chartNames().filter((n) => n);
    const shown = (n: string) => this._legendSelected[n] !== false;
    const kept = [name, ...companions];
    const others = names.filter((n) => !kept.includes(n));
    const isolated = shown(name) && others.every((n) => !shown(n));
    if (!isolated) kept.filter((n) => !shown(n)).forEach((n) => this._chart?.dispatchAction({ type: 'legendSelect', name: n }));
    others
      .filter((n) => !shown(n) === isolated)
      .forEach((n) => this._chart?.dispatchAction({ type: isolated ? 'legendSelect' : 'legendUnSelect', name: n }));
  }

  // Hides the series named, or shows them again: only those that aren't already
  private _setSeriesHidden(names: string[], hidden: boolean) {
    names
      .filter((n) => n && (this._legendSelected[n] === false) !== hidden)
      .forEach((n) => this._chart?.dispatchAction({ type: hidden ? 'legendUnSelect' : 'legendSelect', name: n }));
  }

  // For the buttons of other cards. While a new config loads, the chart still has the series of the old one
  private _seriesChart(): SeriesChart | undefined {
    const config = this._swap?.config ?? this._config;
    if (!this._chart || !config) return undefined;
    const names = this._swap ? getSeriesNames(config, this._hass) : this._chartNames();
    // A category chart's series reached as the header reaches them (see _inChart), an entry with its series, whose
    // `id` and `index` reach its slices
    const places = names.map((): ChartCardSeriesConfig[] => []);
    if (isCategoryChart(config.chart_type) && !this._swap) {
      config.series.forEach((serie) =>
        places[this._inChart(serie)]?.push(serie, ...(serie.entry_of === undefined ? [] : [config.series[serie.entry_of]])),
      );
    }
    return {
      chartId: config.chart_id,
      // Without the trend lines, the last ones: each goes with its series
      series: isCategoryChart(config.chart_type) && !this._swap ? places : config.series_in_graph.filter((serie) => serie.trend_of === undefined),
      chart: {
        hidden: (index) => this._legendSelected[names[index]] === false,
        setHidden: (indices, hidden) => this._setSeriesHidden(indices.map((index) => names[index]), hidden),
      },
    };
  }

  // `companions`: the series' compared periods, highlighted with it
  private _highlightSeries(name: string, highlight: boolean, companions: string[] = []) {
    // A treemap has no series to fade: its groups are the branches of one
    if (this._config?.chart_type === 'treemap') return;
    // One series, whose data are the slices or the stages
    const pie = ['pie', 'donut', 'funnel'].includes(this._config?.chart_type ?? '');
    const shown = [name, ...companions].filter((n) => this._legendSelected[n] !== false);
    // The y axes change before the highlight and after the downplay, so that merging them leaves the series' state
    if (highlight) this._fadeYAxes(shown);
    shown.forEach((n) =>
      this._chart?.dispatchAction({
        type: highlight ? 'highlight' : 'downplay',
        ...(pie ? { name: n } : { seriesName: n }),
      }),
    );
    if (!highlight) this._fadeYAxes(undefined);
  }

  // Fades the y axes that none of the series named is drawn on (see fadedYAxes), or shows them all again (undefined)
  private _fadeYAxes(names: string[] | undefined) {
    const config = this._config;
    const data = this._lastRenderData;
    if (!this._chart || !config || !data) return;
    const kept = names?.length
      ? config.series_in_graph.flatMap((_, index) => (names.includes(this._chartSeriesName(index) as string) ? [index] : []))
      : undefined;
    const yAxis = fadedYAxes(config, data.seriesYAxisIndex, kept?.length ? kept : undefined);
    if (yAxis) this._chart.setOption({ yAxis });
  }

  // The chart names of the compared periods of the series at `index` in the config (see compareSeries)
  private _comparedInChart(index: number | undefined): string[] {
    if (index === undefined) return [];
    return (this._config?.series_in_graph ?? []).flatMap((s, i) =>
      s.compare_of === index ? [this._chartSeriesName(i) as string] : [],
    );
  }

  // Why the `data_action`s of the series failed, once for the series that share one, and why the slots a
  // data_generator names can't be drawn
  private _dataErrors(): string[] {
    const errors = (this._graphs ?? []).flatMap((graph) => [graph?.actionError, graph?.slotsError]);
    // As categoryConfigError for a series with entities: these slots are only known now
    const { chart_type: type, series_in_graph: drawn = [] } = this._config ?? {};
    if (isOneRow(type) && drawn.length > 1 && drawn.some((serie) => this._namesSlots(serie))) {
      errors.push(`chart_type: ${type} draws one series whose data_generator names slots, without other series`);
    }
    return [...new Set(errors.filter((error): error is string => !!error))];
  }

  private _renderWarnings(): TemplateResult {
    return html`
      <ha-card class="warning">
        <hui-warning>
          <div style="font-weight: bold;">echarts-card</div>
          ${
            // Once each: the lines the card adds to a series have its entity
            [...new Set(this._config?.series.filter((_, index) => !this._entities[index]).map((serie) => serie.entity))].map(
              (entity) => html` <div>Entity not available: ${entity}</div> `,
            )
          }
        </hui-warning>
      </ha-card>
    `;
  }

  // The places of the range_selector the card shows, with the pieces it shows: `header` goes with the states
  private _placedRange(header: ChartCardConfig['header'] | undefined, rangeBar: boolean, follow: boolean): RangeLayout {
    const controls = rangeControls(this._rangeSelector, follow);
    if (!controls || !this._rangeSelector) return {};
    const headerShown = !!header?.show && (!!header.show_states || !header.standard_format);
    return placedLayout(this._rangeSelector.layout, controls, {
      header: headerShown,
      states: headerShown && !!header?.show_states && !rangeBar,
    });
  }

  private _renderHeader(range: RangeLayout, withStates = true): TemplateResult {
    const frozen = !!this._swap?.picked;
    const header = (this._swap?.config ?? this._config)?.header;
    const classes: ClassInfo = {
      floating: header?.floating || false,
    };
    const hasTitle = !header?.standard_format && !!(header?.title || header?.icon);
    // The states went elsewhere (header.position): no empty header left above the chart
    if (!withStates && !hasTitle && !range.title) return html``;
    const title = !hasTitle ? html`` : frozen ? noChange : this._renderTitle();
    return html`
      <div id="header" class=${classMap(classes)}>
        ${range.title ? html`<div id="header__top">${title}${this._renderRange(range, 'title')}</div>` : title}
        ${!withStates || !header?.show_states
          ? html``
          : this._renderRange(range, 'header', frozen ? noChange : this._renderStates())}
      </div>
    `;
  }

  // A place of the range_selector: its pieces on its start, center and end. `header` holds the states between them
  private _renderRange(range: RangeLayout, place: RangePlace, states?: unknown): unknown {
    const zones = range[place];
    if (!zones) return states ?? html``;
    const zone = (name: RangeZone) =>
      html`<div class="range-zone range-${name}">${(zones[name] ?? []).map((piece) => this._renderRangePiece(piece))}</div>`;
    if (place === 'header') {
      return html`<div id="range-header" class="range">
        ${zones.start ? zone('start') : ''}${states}${zones.center ? zone('center') : ''}${zones.end ? zone('end') : ''}
      </div>`;
    }
    // An empty side only takes room to keep the center in the middle
    const side = (name: 'start' | 'end') => (zones[name]?.length || zones.center?.length ? zone(name) : '');
    return html`<div id="range-${place}" class="range">${side('start')}${zones.center?.length ? zone('center') : ''}${side('end')}</div>`;
  }

  // A piece of the range_selector: the presets as buttons or a dropdown, its arrows, or its compare control
  private _renderRangePiece(piece: RangePiece): TemplateResult {
    const selector = this._rangeSelector;
    if (!selector) return html``;
    if (piece === 'compare') return this._renderCompare();
    const navigation = selector.navigation;
    if (piece === 'navigation') {
      // A period picked in the calendar goes back to the default preset, the others to now
      const backToNow = () =>
        this._rangePeriod ? this._selectRangePreset(selector.default) : this._moveRange(-this._rangeShift);
      return !navigation
        ? html``
        : html`<div class="range-nav">
            <button
              class="range-arrow"
              aria-label=${this._t('range.previous')}
              title=${this._t('range.previous')}
              @click=${() => this._moveRange(-1)}
            >
              <ha-icon icon="mdi:chevron-left"></ha-icon>
            </button>
            ${navigation.show_range
              ? html`<button
                  class="range-label"
                  title=${this._t('range.back_to_now')}
                  ?disabled=${this._rangeShift === 0 && !this._rangePeriod}
                  data-widest=${this._widestRangeLabel()}
                  @click=${backToNow}
                >
                  ${breakAfterDash(this._rangeLabel())}
                </button>`
              : html``}
            <button
              class="range-arrow"
              aria-label=${this._t('range.next')}
              title=${this._t('range.next')}
              ?disabled=${this._rangeShift >= this._rangeMax()}
              @click=${() => this._moveRange(1)}
            >
              <ha-icon icon="mdi:chevron-right"></ha-icon>
            </button>
          </div>`;
    }
    // The calendar is the one shown for its periods and its ranges
    const shown = (preset: RangePreset) =>
      preset.name === this._rangePreset || !!preset.calendar?.ranges.some((r) => r.name === this._rangePreset);
    const shownName = selector.presets.find(shown)?.name;
    return selector.type === 'dropdown'
      ? html`<select
          class="range-select"
          aria-label=${this._t('range.chart_period')}
          @change=${(ev: Event) => {
            const select = ev.target as HTMLSelectElement;
            const name = select.value;
            // The calendar only opens its pop-up: what is shown stays selected until Apply
            if (shownName) select.value = shownName;
            this._selectRangePreset(name);
          }}
        >
          ${selector.presets.map(
            (preset) =>
              html`<option value=${preset.name} .selected=${shown(preset)}>
                ${preset.calendar ? `${preset.label}…` : preset.label}
              </option>`,
          )}
        </select>`
      : html`<div class="range-presets" role="group" aria-label=${this._t('range.chart_period')}>
          ${selector.presets.map((preset) => {
            const active = shown(preset);
            return html`<button
              class=${classMap({ 'range-preset': true, active })}
              aria-pressed=${active ? 'true' : 'false'}
              aria-label=${preset.label}
              title=${preset.label}
              @click=${() => this._selectRangePreset(preset.name)}
            >
              ${preset.icon ? html`<ha-icon .icon=${preset.icon}></ha-icon>` : preset.label}
            </button>`;
          })}
        </div>`;
  }

  // range_selector.compare: a toggle for a single choice, else a button that opens a menu where periods are ticked. Both
  // show the period compared beside their icon
  private _renderCompare(): TemplateResult {
    const compare = this._rangeSelector?.compare;
    if (!compare || !this._config) return html``;
    const lang = this._lang();
    const picked = this._rangeCompare ?? [];
    const summary = comparePicked(picked, this._config.graph_span, lang);
    const title = `${this._t('range.compare')}: ${summary.label}`;
    const active = picked.length > 0;
    const badge = summary.badge ? html`<span class="range-compare-count">${summary.badge}</span>` : '';
    if (compare.choices.length === 1) {
      const choice = compareChoices(compare.choices, this._config.graph_span, lang)[0];
      const toggleTitle = `${this._t('range.compare')}: ${choice.label}`;
      return html`<div class="range-presets range-compare">
        <button
          class=${classMap({ 'range-preset': true, active })}
          aria-pressed=${active ? 'true' : 'false'}
          aria-label=${toggleTitle}
          title=${toggleTitle}
          @click=${() => this._pickCompare(active ? [] : compare.choices)}
        >
          <ha-icon icon="mdi:compare-horizontal"></ha-icon>${badge}
        </button>
      </div>`;
    }
    const choices = compareChoices(compare.choices, this._config.graph_span, lang);
    return html`<div class="range-presets range-compare">
      <button
        class=${classMap({ 'range-preset': true, active })}
        aria-haspopup="dialog"
        aria-label=${title}
        title=${title}
        @click=${this._openCompareMenu}
      >
        <ha-icon icon="mdi:compare-horizontal"></ha-icon>${badge}
      </button>
      <dialog
        id="compare-menu"
        aria-label=${this._t('range.compare')}
        @click=${(ev: Event) => ev.target === ev.currentTarget && (ev.currentTarget as HTMLDialogElement).close()}
      >
        <div class="compare-menu">
          ${choices.map(
            (choice) => html`<label>
              <input
                type="checkbox"
                .checked=${live(picked.includes(choice.value))}
                @change=${(ev: Event) =>
                  this._pickCompare(
                    tickCompare(compare.choices, this._rangeCompare ?? [], choice.value, (ev.target as HTMLInputElement).checked),
                  )}
              />${choice.label}
            </label>`,
          )}
        </div>
      </dialog>
    </div>`;
  }

  // The compare menu, under its button (above it when there's no room below), kept inside the window. A modal dialog:
  // above everything, closed by Escape or a click outside
  private _openCompareMenu(ev: Event) {
    const button = ev.currentTarget as HTMLElement;
    const menu = button.parentElement?.querySelector('dialog');
    if (!menu || menu.open) return;
    menu.showModal();
    const box = button.getBoundingClientRect();
    const { offsetWidth: width, offsetHeight: height } = menu;
    const below = box.bottom + 4 + height <= window.innerHeight;
    menu.style.left = `${Math.max(8, Math.min(box.right - width, window.innerWidth - width - 8))}px`;
    menu.style.top = `${below ? box.bottom + 4 : Math.max(8, box.top - 4 - height)}px`;
  }

  private _renderCalendar(): TemplateResult {
    const calendar = this._rangeSelector?.presets.find((p) => p.calendar);
    if (!calendar || !this._rawConfig) return html``;
    return html`<echarts-ha-card-calendar
      .calendar=${calendar}
      .config=${this._rawConfig}
      .adapt=${!!this._rangeSelector?.adapt_period}
      .timezone=${this._timezone()}
      .lang=${this._lang()}
      .locale=${this._hass?.locale}
      .hours12=${is12Hour(this._config, this._hass)}
      @calendar-pick=${({ detail }: CustomEvent<CalendarPick>) =>
        this._pickRange(detail.range?.name ?? calendar.name, detail.period, detail.sampling)}
    ></echarts-ha-card-calendar>`;
  }

  // The text between the arrows: the window the chart shows
  private _rangeLabel(): string {
    if (!this._config) return '';
    const { start, end } = this._getSpanDates();
    const options = { ...this._rangeLabelOptions(), start: start.getTime(), end: end.getTime(), shift: this._rangeShift };
    try {
      return rangeLabel(options);
    } catch (e) {
      // A mistake in the `range_label` code: show the default text
      log(e);
      return rangeLabel({ ...options, rangeLabel: undefined });
    }
  }

  private _rangeLabelOptions() {
    return {
      now: Date.now(),
      graphSpan: this._graphSpanDuration,
      span: this._config?.span,
      lang: getLang(this._config, this._hass),
      timezone: isUsingServerTimezone(this._hass) ? this._hass?.config.time_zone : undefined,
      hour12: is12Hour(this._config, this._hass),
      rangeLabel: findPreset(this._rangeSelector, this._rangePreset)?.range_label,
      pinned: !!this._rangePeriod,
      hass: this._hass as HomeAssistant,
    };
  }

  // The texts the arrows can show, one a line: the CSS keeps the room of the widest. Those with a year only once the chart
  // went to another year, and then until another preset or day: the arrows move once, not on the way back
  private _widestRangeLabel(): string {
    if (!this._config) return '';
    const { hass, now, ...options } = this._rangeLabelOptions();
    const step = this._rangeStep ?? this._graphSpanDuration;
    const weekStart = firstWeekday(this._hass?.locale);
    const key = JSON.stringify([options, step, weekStart, this._offset, this._rangePeriod, new Date(now).toDateString()]);
    if (key !== this._rangeLabels.key) {
      const { thisYear, all } = rangeLabelSamples({ ...options, hass, now }, this._rangePeriod?.end ?? now, step, (ts) =>
        spanDates(ts, this._graphSpanDuration, this._config?.span, this._offset, options.timezone, weekStart),
      );
      const lines = (texts: string[]) => texts.map(breakAfterDash).join('\n');
      this._rangeLabels = { key, thisYear: lines(thisYear), all: lines(all), withYear: false };
    }
    const { start, end } = this._getSpanDates();
    this._rangeLabels.withYear ||= rangeNeedsYear(start.getTime(), end.getTime(), now, options.timezone);
    return this._rangeLabels.withYear ? this._rangeLabels.all : this._rangeLabels.thisYear;
  }

  private _renderTitle(): TemplateResult {
    const classes =
      this._config?.header?.disable_actions ||
      !this._config?.header?.title_actions ||
      (this._config?.header?.title_actions?.tap_action?.action === 'none' &&
        (!this._config?.header?.title_actions?.hold_action?.action ||
          this._config?.header?.title_actions?.hold_action?.action === 'none') &&
        (!this._config?.header?.title_actions?.double_tap_action?.action ||
          this._config?.header?.title_actions?.double_tap_action?.action === 'none'))
        ? 'disabled'
        : 'actions';

    return html`<div
      id="header__title"
      class="${classes}"
      @action=${(ev: CustomEvent<ActionHandlerDetail | undefined>) => {
        this._handleTitleAction(ev);
      }}
      .actionHandler=${actionHandler({
        hasDoubleClick: hasAction(this._config?.header?.title_actions?.double_tap_action),
        hasHold: hasAction(this._config?.header?.title_actions?.hold_action),
      })}
    >
      ${this._config?.header?.icon ? html`<ha-icon .icon=${this._config.header.icon}></ha-icon>` : ''}<span
        >${this._config?.header?.title ?? ''}</span
      >
      ${classes === 'actions' ? html`<ha-ripple></ha-ripple>` : ''}
    </div>`;
  }

  private _renderStates(): TemplateResult {
    const header = this._statesHeader();
    const items = this._stateItems();
    // Its margins would take room from the title
    if (!items.length) return html``;
    if (header?.mode === 'table') return this._renderStatesTable(items);
    return html`
      <div id="header__states" class="${statesAlignClass(header)} mode-${header?.mode || 'stacked'}">
        ${items.map(({ serie, slice }) => {
          const entry = this._stateEntry(serie, slice);
          return html`
            <div
              id="states__state"
              class="${entry.classes}"
              role=${ifDefined(entry.pressed && 'button')}
              tabindex=${ifDefined(entry.pressed && '0')}
              aria-pressed=${ifDefined(entry.pressed)}
              @action=${entry.onAction}
              @mouseenter=${entry.onEnter}
              @mouseleave=${entry.onLeave}
              .actionHandler=${entry.handler}
            >
              ${this._onlyName(serie)
                ? this._renderStateName(serie)
                : slice
                ? html`${this._renderStateValue(serie, false, slice)} ${this._renderStateName(serie, slice)}`
                : html`${this._renderStateValue(serie)} ${this._renderStateName(serie)} ${this._renderHeaderStats(serie, serie.index)}`}
              ${entry.disabled ? '' : html`<ha-ripple></ha-ripple>`}
            </div>
          `;
        })}
      </div>
    `;
  }

  // header.mode: table: a row per series, a column per stat
  private _renderStatesTable(items: StateItem[]): TemplateResult {
    const named = this._named();
    // Slices have no stats
    const values = items.flatMap(({ serie, slice }) => (slice || named.includes(serie) ? [] : [serie]));
    const columns = tableStatColumns(values.map((serie) => serie.show.header_stats));
    // Compared periods: a last column with show.header_compare against each series' first compared period, named in
    // the column's title when all the series share it, else in each cell
    const copyOf = (serie: ChartCardSeriesConfig) =>
      headerCompareFunc(serie.show.header_compare)
        ? this._config?.series.find((s) => s.compare_of === serie.index)
        : undefined;
    const offsets = values.map((serie) => copyOf(serie)?.offset).filter((offset): offset is string => !!offset);
    const compared = offsets[0];
    const shared = offsets.every((offset) => offset === compared);
    return html`
      <table id="header__states" class="mode-table">
        ${columns.length || compared
          ? html`<thead>
              <tr>
                <th></th>
                <th></th>
                ${columns.map((stat) => html`<th title="${statName(stat, this._lang())}">${statSymbol(stat)}</th>`)}
                ${compared
                  ? html`<th>${shared ? this._t('compare.vs', { offset: formatOffset(compared, this._lang()) }) : ''}</th>`
                  : ''}
              </tr>
            </thead>`
          : ''}
        <tbody>
          ${items.map(({ serie, slice }) => {
            const entry = this._stateEntry(serie, slice);
            const onlyName = named.includes(serie);
            const stats = (!onlyName && !slice && serie.show.header_stats) || [];
            const change = onlyName || slice ? undefined : this._renderCompared(serie);
            return html`<tr
              id="states__state"
              class="${entry.classes}"
              tabindex=${ifDefined(entry.pressed && '0')}
              @action=${entry.onAction}
              @mouseenter=${entry.onEnter}
              @mouseleave=${entry.onLeave}
              .actionHandler=${entry.handler}
            >
              <td>${this._renderStateName(serie, slice)}</td>
              <td>${onlyName ? '' : this._renderStateValue(serie, false, slice)}</td>
              ${columns.map((stat) => {
                const i = stats.indexOf(stat);
                return html`<td>
                  ${i < 0 ? '' : this._renderStatValue(serie, stat, this._headerStats[serie.index]?.[i])}
                </td>`;
              })}
              ${compared
                ? html`<td title=${change?.title ?? ''}>
                    ${change?.html ?? ''}${!onlyName && !shared && copyOf(serie)
                      ? html` <span class="compare__vs">${this._t('compare.vs', { offset: change?.offset ?? '' })}</span>`
                      : ''}
                  </td>`
                : ''}
            </tr>`;
          })}
        </tbody>
      </table>
    `;
  }

  // What the header shows: the states of the series, and the slices of a polar area or the stages of a funnel instead
  // of their series, as it shows entries
  private _stateItems(): StateItem[] {
    const items = headerOrder(this._config?.series || []).flatMap((serie): StateItem[] => {
      const slices = this._slicesOf(serie);
      if (slices) return slices.filter(({ value }) => this._valueShown(serie, value)).map((slice) => ({ serie, slice }));
      return this._stateShown(serie) ? [{ serie }] : [];
    });
    if (!isOneRow(this._config?.chart_type)) return items;
    // Those of a series in the order of the chart, which `categories` sets
    const owner = ({ serie }: StateItem) => serie.entry_of ?? serie.index;
    const slot = ({ serie, slice }: StateItem) => slice?.slot ?? this._slotSources?.[0]?.indexOf(serie.index) ?? 0;
    return items.sort((a, b) => owner(a) - owner(b) || slot(a) - slot(b));
  }

  // The slices of a series with a cycle, or whose data_generator names them, when the header lists them. With the empty
  // slots of `categories`, whose place the chart keeps: all a series with entities has here, its entries have their state
  private _slicesOf(serie: ChartCardSeriesConfig): Slice[] | undefined {
    const config = this._config;
    if (config?.layout !== 'modern' || !isOneRow(config.chart_type) || !serie.show.in_header || !serie.show.in_chart) return undefined;
    const cycle = cycleOf(serie);
    if (this._slices?.length && (cycle || serie.entities || this._namesSlots(serie)))
      return this._slices.filter(({ source }) => source === serie.index || source === undefined);
    if (!cycle) return undefined;
    // Before they load: their names, for the card not to grow then
    const names = cycleLabels(cycle, { lang: getLang(config, this._hass), hour12: is12Hour(config, this._hass), weekStart: firstWeekday(this._hass?.locale) });
    const palette = config.color_list || DEFAULT_COLORS;
    return names.map((name, slot) => ({ name, value: null, color: haColor(serie.color || palette[slot % palette.length]), slot, source: serie.index }));
  }

  private _valueShown(serie: ChartCardSeriesConfig, value: number | null): boolean {
    return (!!serie.show.null_in_header || value !== null) && (!!serie.show.zero_in_header || value !== 0);
  }

  // Whether the header shows the state of this series now
  private _stateShown(serie: ChartCardSeriesConfig): boolean {
    if (this._onlyName(serie)) return true;
    // Several slots: no value of its own
    if (!serie.show.in_header || hasSlots(serie, this._graphs)) return false;
    if (this._config?.chart_type === 'timeline') return !!serie.show.null_in_header || !!this._headerText[serie.index];
    return this._valueShown(serie, this._headerState?.[serie.index]);
  }

  // The chart's series a state of the header shows and hides: its series' (an entry's is drawn by its series), a polar
  // area's slice, a funnel's stage, a treemap's group of an entry. -1 when it has none of its own: the series of their own
  // share a treemap's group
  private _inChart(serie: ChartCardSeriesConfig): number {
    const type = this._config?.chart_type;
    // Several slices or stages of one series: a button can't hide them all. The header has each (see _stateEntry)
    if (isOneRow(type)) return this._namesSlots(serie) ? -1 : (this._slotSources?.[0]?.indexOf(serie.index) ?? -1);
    // The rows of a heatmap can't be hidden
    if (type === 'heatmap') return -1;
    if (type === 'treemap') {
      const group = serie.entry_of !== undefined || this._namesSlots(serie);
      return group ? (this._slotSources?.findIndex((sources) => sources.includes(serie.index)) ?? -1) : -1;
    }
    const drawn = serie.entry_of ?? serie.index;
    return this._config?.series_in_graph.findIndex((graphSerie) => graphSerie.index === drawn) ?? -1;
  }

  // What tapping and hovering the state of a series does, and its classes
  private _stateEntry(serie: ChartCardSeriesConfig, slice?: Slice) {
    // A statistic without an entity has no more-info to open on a tap. With layout: modern, the header is the
    // legend: a tap hides or shows the series
    const actions = headerActions(
      serie.header_actions,
      // A series with entities has no more-info of its own either
      !!serie.entities || !!this._statisticEntities[serie.entity],
      this._config?.layout === 'modern',
    );
    // An entry's value is drawn by its series
    const drawn = serie.entry_of ?? serie.index;
    const inChart = slice ? slice.slot : this._inChart(serie);
    const chartName = inChart >= 0 ? this._chartSeriesName(inChart) : undefined;
    const hidden = chartName !== undefined && this._legendSelected[chartName] === false;
    const disabled =
      !!this._config?.header?.disable_actions ||
      (actions?.tap_action?.action === 'none' &&
        (!actions?.hold_action?.action || actions?.hold_action?.action === 'none') &&
        (!actions?.double_tap_action?.action || actions?.double_tap_action?.action === 'none'));
    const right = stateOnRight(this._statesHeader(), this._config?.yaxis, serie);
    return {
      disabled,
      // Reached with the keyboard, as in the legend: a polar area's slices and a funnel's stages, which a tap hides
      pressed:
        isOneRow(this._config?.chart_type) && chartName !== undefined && gestureAction(actions, 'tap')?.action === TOGGLE_SERIES && !disabled
          ? (`${!hidden}` as const)
          : undefined,
      classes: `${disabled ? 'disabled' : 'actions'}${hidden ? ' hidden' : ''}${right ? ' right' : ''}`,
      onAction: (ev: CustomEvent<ActionHandlerDetail | undefined>) =>
        this._handleAction(ev, actions, serie.entity, chartName, drawn),
      onEnter: () =>
        chartName !== undefined &&
        !hidden &&
        serie.show.highlight_on_hover &&
        this._config?.layout === 'modern' &&
        this._highlightSeries(chartName, true, this._comparedInChart(drawn)),
      onLeave: () => chartName !== undefined && this._highlightSeries(chartName, false, this._comparedInChart(drawn)),
      handler: actionHandler({
        hasDoubleClick: hasAction(actions?.double_tap_action),
        hasHold: hasAction(actions?.hold_action),
      }),
    };
  }

  // `withCompare`: false in a table header, whose own column shows the compared period
  private _renderStateValue(serie: ChartCardSeriesConfig, withCompare = true, slice?: Slice): TemplateResult {
    const index = serie.index;
    const value = slice ? slice.value : this._headerState?.[index];
    if (this._config?.chart_type === 'timeline') {
      const text = this._headerText[index];
      return html`<div id="state__value">
        <span id="state" style="${text && this._config?.header?.colorize_states ? `color: ${text.color};` : ''}"
          >${text?.label ?? NO_VALUE}</span
        >
      </div>`;
    }
    // A state shows as its text, without the unit (RomRider/apexcharts-card#1386)
    const label =
      serie.show.in_header === 'raw' && !slice
        ? rawLabel(this._entities[index], serie, this._hass)
        : valueLabel(value, serie, this._graphs?.[index]?.hasStates, this._hass);
    // An empty slot of `categories` has neither a colour nor a unit
    const empty = !!slice && slice.source === undefined;
    const unit = label === undefined && !serie.show.as_duration && !empty;
    return html`<div id="state__value">
      ${unit && serie.show.unit === 'before_value'
        ? html`<span id="uom">${computeUom(index, this._config?.series, this._entities)}</span>`
        : ''}
      <span id="state" style="${this._computeHeaderStateColor(serie, value, empty ? '' : slice?.color)}"
        >${label !== undefined
          ? label
          : value === 0
          ? 0
          : serie.show.as_duration
          ? prettyPrintTime(value, serie.show.as_duration)
          : this._computeLastState(value, index) || NO_VALUE}</span
      >
      ${unit && serie.show.unit === true
        ? html`<span id="uom">${computeUom(index, this._config?.series, this._entities)}</span>`
        : ''}${withCompare ? this._renderCompareChange(serie) : ''}
    </div>`;
  }

  private _renderStateName(serie: ChartCardSeriesConfig, slice?: Slice): TemplateResult | string {
    if (!serie.show.name_in_header) return '';
    return html`<div id="state__name">
      ${this._headerDots()
        ? html`<span class="legend-dot" style="background: ${slice?.color ?? this._headerColors[serie.index]}"></span>`
        : ''}${slice?.name ?? this._headerName(serie)}
    </div>`;
  }

  private _headerName(serie: ChartCardSeriesConfig): string {
    const alone = isOneRow(this._config?.chart_type) && !!this._config?.series[serie.entry_of ?? serie.index].show.in_chart;
    return headerName(serie, (index) => computeName(index, this._config?.series, this._hass, this._entities[index]), alone);
  }

  // `compare`: the value of each series' first copy at the same moment of its period, by series index. For a series
  // that adds up while the chart shows now (`live`), the copy's bucket up to that moment, which comes later (see
  // _refreshToDate)
  private _comparedAt(at: number, live: boolean): (number | null)[] {
    const values: (number | null)[] = [];
    this._config?.series.forEach((copy, index) => {
      const offset = this._seriesOffsetDuration[index];
      const graph = this._graphs?.[index];
      if (copy.compare_of === undefined || copy.compare_of in values || !offset || !graph) return;
      const serie = this._config?.series[copy.compare_of] ?? copy;
      const shownAt = comparedMoment(serie.show.in_header, this._graphs?.[copy.compare_of]?.historyInside, at);
      const moment = addDuration(shownAt, offset, this._timezone());
      const kind = toDateKind(serie, graph.statisticsPeriod, live);
      values[copy.compare_of] = kind ? this._toDateValues[index] ?? null : graph.nowValue(moment, true);
      if (kind) {
        this._toDateAsked[index] = moment;
        this._refreshToDate(index, graph, moment, kind);
      }
    });
    return values;
  }

  // The bucket of copy `index` counted up to `moment`, then shown in the header. Kept by the graph for 5 minutes
  private async _refreshToDate(index: number, graph: GraphEntry, moment: number, kind: 'group_by' | 'statistics') {
    let value: number | null | undefined;
    try {
      value = await graph.valueToDate(moment, kind);
    } catch (e) {
      log(e);
      return;
    }
    // A config, graphs or moment changed meanwhile (answers come in any order): their own refresh comes
    const of = this._config?.series[index]?.compare_of;
    if (this._graphs?.[index] !== graph || this._toDateAsked[index] !== moment || of === undefined) return;
    // Not countable: the value at that moment, as for any series
    value ??= graph.nowValue(moment, true);
    if (this._toDateValues[index] === value && this._comparedValues[of] === value) return;
    this._toDateValues[index] = value;
    this._comparedValues = Object.assign([...this._comparedValues], { [of]: value });
    this.requestUpdate();
  }

  // `show.header_compare` of a compared series, as its header shows it: `▼ 2.3%`, `▲ 0.5 °C`, `20.8 °C`, coloured
  // like the header stats. undefined when it shows nothing
  private _renderCompared(
    serie: ChartCardSeriesConfig,
  ): { offset: string; html: TemplateResult; title: string } | undefined {
    const copy = this._config?.series.find((s) => s.compare_of === serie.index);
    const func = headerCompareFunc(serie.show.header_compare);
    if (!copy || !func) return undefined;
    const offset = formatOffset(copy.offset ?? '', this._lang());
    const title = `${statName(func, this._lang())} ${this._t('compare.vs', { offset })}`;
    const stat = compareStat(func, this._headerState[serie.index], this._comparedValues[serie.index]);
    if (stat === null) return { offset, title, html: html`<span class="stat__value">${NO_VALUE}</span>` };
    // Written like the value beside it: as a duration, with its unit after or before it, or without
    const duration = func !== 'diff_pct' && !!serie.show.as_duration;
    const uom = duration || !serie.show.unit ? '' : computeUom(serie.index, this._config?.series, this._entities);
    const format = (value: number) =>
      String(
        func === 'diff_pct' ? this._computeLastState(value, serie.index) : this._formatStat(serie, value, serie.index),
      );
    const parts = compareParts(func, stat, format, uom, serie.show.unit === 'before_value');
    const colored = serie.show.header_stats_color;
    const color = colored && func !== 'last' ? statColor(func, stat, colored === 'inverted') : undefined;
    return {
      offset,
      title,
      html: html`<span class="stat__value" style="color: ${color || 'inherit'}"
        >${parts.arrow ? html`<span class="compare__arrow">${parts.arrow}</span>` : ''}${parts.text}</span
      >`,
    };
  }

  // Beside the value (no line of its own: turning compare on and off doesn't resize the chart): `▼ 2.3% vs -1d`, or
  // `-1d: 20.8 °C`
  private _renderCompareChange(serie: ChartCardSeriesConfig): TemplateResult | string {
    const compared = this._renderCompared(serie);
    if (!compared) return '';
    const { offset, title } = compared;
    return html`<span id="state__compare" title="${title}"
      >${headerCompareFunc(serie.show.header_compare) === 'last'
        ? html`${offset}: ${compared.html}`
        : html`${compared.html} ${this._t('compare.vs', { offset })}`}</span
    >`;
  }

  // `show.header_stats`: a small line under the series' value, `↓ 31.2  ⌀ 48.7  ↑ 64`
  private _renderHeaderStats(serie: ChartCardSeriesConfig, index: number): TemplateResult | string {
    const stats = serie.show.header_stats;
    const values = this._headerStats[index];
    if (!stats?.length || !values?.length) return '';
    return html`<div id="state__stats">
      ${stats.map(
        (stat, i) =>
          html`<span title="${statName(stat, this._lang())}"
            ><span class="stat__symbol">${statSymbol(stat)}</span>${this._renderStatValue(serie, stat, values[i])}</span
          >`,
      )}
    </div>`;
  }

  // A value of header_stats, colored with header_stats_color: a `+` before a rise, `%` after diff_pct
  private _renderStatValue(serie: ChartCardSeriesConfig, stat: string, value: number | null | undefined): TemplateResult {
    const colored = serie.show.header_stats_color;
    const color = colored && value !== undefined ? statColor(stat, value, colored === 'inverted') : undefined;
    let text: string | number | null = NO_VALUE;
    if (value !== null && value !== undefined) {
      const sign = CHANGE_STATS.includes(stat) && value > 0 ? '+' : '';
      text =
        stat === 'diff_pct'
          ? `${sign}${this._computeLastState(value, serie.index)}%`
          : `${sign}${this._statText(serie, stat as HeaderStat, value)}`;
    }
    return html`<span class="stat__value" style="color: ${color || 'inherit'}">${text}</span>`;
  }

  // A stat of the series' values shows as a state when it is one (RomRider/apexcharts-card#1386)
  private _statText(serie: ChartCardSeriesConfig, stat: HeaderStat, value: number): string | number | null {
    const label = statShowsState(stat) ? valueLabel(value, serie, this._graphs?.[serie.index]?.hasStates, this._hass) : undefined;
    return label ?? this._formatStat(serie, value, serie.index);
  }

  private _formatStat(serie: ChartCardSeriesConfig, value: number, index: number): string | number | null {
    return serie.show.as_duration ? prettyPrintTime(value, serie.show.as_duration) : this._computeLastState(value, index);
  }

  // The stats of a series over the points the chart shows (see headerStats)
  private _seriesStats(serie: ChartCardSeriesConfig, stats: string[] | undefined, start: Date, end: Date) {
    const graph = this._graphs?.[serie.index];
    if (!graph || !stats?.length || this._config?.chart_type === 'timeline') return [];
    const [from, to] = this._seriesWindow(serie.index, start, end);
    return headerStats(graph.historyInside, from, to, stats, graph.carriesIn, graph.candles);
  }

  // The name of a series of the chart, by its position in `series_in_graph`, as the chart and its legend know it
  private _chartSeriesName(inChart: number): string | undefined {
    return this._chartNames()[inChart];
  }

  private _renderLastUpdated(): TemplateResult {
    if (this._config?.show?.last_updated) {
      return html` <div id="last_updated">${formatDate(this._config, this._hass, this._lastUpdated, true)}</div> `;
    }
    return html``;
  }

  private _renderVersion(): TemplateResult {
    if (this._config?.show?.version) {
      return html` <div id="version_info">echarts-card v${pjson.version}</div> `;
    }
    return html``;
  }

  private async _initialLoad() {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await this.updateComplete;
    // Disconnected while waiting: building the chart now would leak it. Or done by another call.
    if (!this.isConnected || this._loaded) return;
    // A range bar has no chart: its range_selector only drives its sync group
    if (this._rawConfig && isRangeBar(this._rawConfig)) {
      this._loaded = true;
      this.shadowRoot?.querySelector<HTMLElement>('ha-card')?.style.removeProperty('min-height');
      const sync = this._config?.sync;
      if (sync && !this._leaveSync) this._leaveSync = joinSync(sync.group, this._syncMember, false, this._syncRange(), true);
      return;
    }
    this._observeCard();
    // The first card of a sync group to load gives the others its range: they don't wait
    if (this._config?.sync) this._nearScreen.loads();
    else await this._nearScreen.turn();
    await this.updateComplete;
    if (!this.isConnected) return;
    const graph = this.shadowRoot?.querySelector('#graph') as HTMLElement | null;
    // A warning instead of the chart
    if (!graph) this._nearScreen.done();
    if (!this._chart && graph && this._config) {
      this._loaded = true;
      // The card back in the page keeps those the header lists
      if (!this._allLoaded()) this._slices = undefined;
      this._runEChartsConfig(this._config, false);
      this._applyHeight(graph);
      this._chart = echarts.init(graph, undefined, { renderer: 'svg' });
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this._chart.on('datazoom', (event: any) => {
        this._onBrushZoom();
        if (event?.dataZoomId !== 'zoom') this._onOwnZoom();
      });
      this._toolboxZooms = false;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this._chart.on('globalcursortaken', (event: any) => {
        this._toolboxZooms = event?.key === 'dataZoomSelect' && !!event.dataZoomSelectActive;
      });
      this._chart.on('restore', () => this._onRestore());
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const onSelection = (params: any) => {
        if (!params?.selected) return;
        this._legendSelected = { ...params.selected };
        this._onLegendSelection();
      };
      this._chart.on('legendselectchanged', onSelection);
      this._chart.on('legendselected', onSelection);
      this._chart.on('legendunselected', onSelection);
      this._observeResize();
      this._zoomGestures(graph);
      this._tooltipGapEvents(graph);
      this._tooltipMarks = [];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      this._chart.on('updateAxisPointer', (event: any) => this._markTooltipPoints(event));
      this._chart.on('globalout', () => this._markTooltipPoints(undefined));
      this._syncHoverEvents(this._chart, graph);
      const chart = this._chart;
      // The group may give it another range at once, which builds it again
      const sync = this._config.sync;
      if (sync) this._leaveSync = joinSync(sync.group, this._syncMember, !!sync.follow, this._syncRange());
      if (this._chart !== chart) return;
      this.shadowRoot?.querySelector<HTMLElement>('ha-card')?.style.removeProperty('min-height');
      this._firstDataLoad();
    }
  }

  // `zoom`: the selection being drawn, and the button that zooms back out
  private _renderZoom(): TemplateResult {
    const graph = this.shadowRoot?.querySelector<HTMLElement>('#graph');
    const selection = this._zoomSelection;
    return html`
      ${selection && graph
        ? html`<div
            id="zoom-selection"
            style="left: ${graph.offsetLeft + Math.min(selection.from, selection.to)}px; top: ${graph.offsetTop}px;
              width: ${Math.abs(selection.to - selection.from)}px; height: ${graph.offsetHeight}px"
          ></div>`
        : ''}
      ${this._zoomWindow && this._config && zoomOn(this._config)
        ? html`<button
            id="zoom-pan"
            class=${this._panning ? 'on' : ''}
            aria-label=${this._t('zoom.pan')}
            aria-pressed=${this._panning ? 'true' : 'false'}
            title=${this._t('zoom.pan')}
            @click=${() => (this._panning = !this._panning)}
          >
            <ha-icon icon="mdi:pan-horizontal"></ha-icon>
          </button>`
        : ''}
      ${this._zoomWindow
        ? html`<button
            id="zoom-reset"
            aria-label=${this._t('zoom.out')}
            title=${this._t('zoom.out')}
            @click=${() => this._zoomTo(undefined)}
          >
            <ha-icon icon="mdi:magnify-minus-outline"></ha-icon>
          </button>`
        : ''}
    `;
  }

  // `zoom`: the zoomed window `from`, moved by `px` pixels of the plot (later for more than 0), within the chart's window
  private _panBy(from: [number, number], px: number) {
    const data = this._lastRenderData;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const plot = (this._chart as any)?.getModel?.()?.getComponent('grid', 0)?.coordinateSystem?.getRect?.();
    if (data?.xMin === undefined || data.xMax === undefined || !plot?.width) return;
    const length = from[1] - from[0];
    const start = Math.max(data.xMin, Math.min(data.xMax - length, from[0] + (px / plot.width) * length));
    this._panPending = [start, start + length];
    // Shared with the group like a zoom, once per frame
    this._panFrame ??= requestAnimationFrame(() => {
      this._panFrame = undefined;
      const window = this._panPending;
      this._panPending = undefined;
      // Zoomed out meanwhile (Esc, another period)
      if (window && this._zoomWindow) this._zoomTo(window);
    });
  }

  // Zooms the chart into `window`, or back out with undefined. `share`: on the other cards of the `sync` group too
  private _zoomTo(window: [number, number] | undefined, share = true) {
    // A chart that can't zoom (a timeline, a pie, a chart with a brush) ignores the zoom of its sync group
    if (window && this._config && !zoomable(this._config)) return;
    this._zoomWindow = window;
    if (share) this._syncSend('zoom', window ? { min: window[0], max: window[1] } : undefined);
    // Not drawn yet: the first draw zooms it
    if (!this._lastRenderData) return;
    // `downsample` merges the candles and bands of the new window. The tooltip showed the points before: until the
    // pointer moves again, none
    if (this._mergesPoints()) {
      this._draw(this._lastRenderData);
      this._chart?.dispatchAction({ type: 'hideTip' });
      return;
    }
    this._chart?.dispatchAction(
      window
        ? { type: 'dataZoom', dataZoomId: 'zoom', startValue: window[0], endValue: window[1] }
        : { type: 'dataZoom', dataZoomId: 'zoom', start: 0, end: 100 },
    );
  }

  // The zoom of ECharts' own controls (a `dataZoom` or the `toolbox` of `echarts_config`), kept through the updates like
  // the card's, and shared with the `sync` group. The card's `zoom` dataZoom follows them: they zoom the same axis
  private _onOwnZoom() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const zoom = ((this._chart?.getOption() as any)?.dataZoom || []).find((zoom) => zoom?.id === 'zoom');
    if (!zoom) return;
    const whole = zoom.start <= 0 && zoom.end >= 100;
    this._zoomWindow = whole ? undefined : [zoom.startValue, zoom.endValue];
    // Once per frame: a slider being dragged changes it at every mouse move, and each card of the group draws it
    this._ownZoomFrame ??= requestAnimationFrame(() => {
      this._ownZoomFrame = undefined;
      const window = this._zoomWindow;
      this._syncSend('zoom', window ? { min: window[0], max: window[1] } : undefined);
    });
  }

  // The restore button of ECharts' `toolbox`
  private _onRestore() {
    // It puts back the window of the last update. The group zooms out too
    if (this._zoomWindow) this._zoomTo(undefined);
    if (!this._toolboxZooms) return;
    // shortcut: ECharts 6.1 shows the zoom button off but leaves its selection on, for good: a drag would zoom twice. A
    // new chart doesn't have it. Once ECharts is done with the click
    const chart = this._chart;
    setTimeout(() => {
      if (this._chart !== chart || this._swap) return;
      this._rebuild(this._allLoaded() ? this._missed() : undefined);
    });
  }

  /*
    `zoom`: a drag over the plot selects the time window to zoom into. On a phone, a sweep shows the tooltip: the finger
    is held still first (a circle and a vibration tell it started), then dragged. A sweep that first goes sideways
    doesn't scroll the page under the tooltip; one that goes up or down scrolls it and hides the tooltip.
    Zoomed in, with the pan button on, the same drag moves the window instead. Shift + the wheel, or a sideways swipe
    on a touchpad, moves it too: the wheel alone scrolls the page.
  */
  private _zoomGestures(graph: HTMLElement) {
    // The chart is built again in the same element (new config, range preset): its listeners are already there
    if (this._zoomBound.has(graph)) return;
    this._zoomBound.add(graph);
    const zoom = () => !!this._config && zoomable(this._config) && zoomOn(this._config);
    const local = (clientX: number) => clientX - graph.getBoundingClientRect().left;
    const inPlot = (clientX: number, clientY: number) => {
      const rect = graph.getBoundingClientRect();
      return !!this._chart?.containPixel({ gridIndex: 0 }, [clientX - rect.left, clientY - rect.top]);
    };
    let from: number | undefined;
    // A pan: where the drag started, and the window then
    let panFrom: { x: number; window: [number, number] } | undefined;
    const grabbing = (on: boolean) => graph.classList.toggle('grabbing', on);
    const start = (clientX: number) => {
      if (this._panning && this._zoomWindow) {
        panFrom = { x: clientX, window: this._zoomWindow };
        grabbing(true);
        return;
      }
      from = local(clientX);
    };
    const move = (clientX: number) => {
      // Dragged right, the window goes back in time
      if (panFrom) return this._panBy(panFrom.window, panFrom.x - clientX);
      if (from === undefined) return;
      const to = local(clientX);
      if (this._zoomSelection || Math.abs(to - from) > 5) this._zoomSelection = { from, to };
    };
    const end = () => {
      if (panFrom) {
        panFrom = undefined;
        grabbing(false);
        return;
      }
      const selection = this._zoomSelection;
      from = undefined;
      this._zoomSelection = undefined;
      if (!selection || !this._chart || Math.abs(selection.to - selection.from) <= 5) return;
      const [a, b] = [selection.from, selection.to].map(
        (x) => this._chart?.convertFromPixel({ xAxisIndex: 0 }, x) as unknown as number,
      );
      if (!isFinite(a) || !isFinite(b)) return;
      this._zoomTo([Math.min(a, b), Math.max(a, b)]);
    };
    const hideTooltip = () => requestAnimationFrame(() => this._chart?.dispatchAction({ type: 'hideTip' }));

    // The drag can leave the chart: followed on the page until the button is released
    const onMove = (ev: MouseEvent) => move(ev.clientX);
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      end();
    };
    graph.addEventListener('mousedown', (ev) => {
      if (ev.button === 0 && zoom() && inPlot(ev.clientX, ev.clientY) && !this._toolboxZooms) {
        start(ev.clientX);
        // No text selected on the page while dragging
        ev.preventDefault();
        // which keeps the focus where it was: on the chart instead, for Esc
        graph.focus({ preventScroll: true });
        window.addEventListener('mousemove', onMove);
        window.addEventListener('mouseup', onUp);
      }
    });

    const gesture = touchGesture((x, y) => {
      if (!zoom() || !inPlot(x, y) || this._toolboxZooms) return;
      start(x);
      showHoldIndicator(x, y);
      // The companion apps vibrate on HA's haptic event, Android browsers on vibrate (Safari has neither)
      forwardHaptic('selection');
      navigator.vibrate?.(50);
    });
    graph.addEventListener(
      'touchstart',
      (ev) => {
        const { touches } = ev;
        if (touches.length === 1) gesture.start(touches[0].clientX, touches[0].clientY);
        else gesture.end();
      },
      { passive: true },
    );
    graph.addEventListener(
      'touchmove',
      (ev) => {
        const touch = ev.touches[0];
        gesture.move(touch.clientX, touch.clientY);
        if (gesture.held) {
          // The selection is drawn from here, the circle would hide it
          hideHoldIndicator();
          move(touch.clientX);
        }
        if (gesture.locked && ev.cancelable) ev.preventDefault();
        if (gesture.scrolling) hideTooltip();
      },
      { passive: false },
    );
    ['touchend', 'touchcancel'].forEach((type) =>
      graph.addEventListener(type, () => {
        if (gesture.held) {
          hideHoldIndicator();
          end();
        }
        gesture.end();
        hideTooltip();
      }),
    );
    // Android's long-press menu
    graph.addEventListener('contextmenu', (ev) => {
      if (zoom() && (ev as PointerEvent).pointerType === 'touch') ev.preventDefault();
    });

    // Captured: ECharts stops the wheel events of its chart
    graph.addEventListener(
      'wheel',
      (ev) => {
        const shown = this._panPending ?? this._zoomWindow;
        if (!shown || !zoom() || this._toolboxZooms || !inPlot(ev.clientX, ev.clientY)) return;
        // Shift turns the wheel sideways on some systems (deltaX), not on others (deltaY)
        const sideways = Math.abs(ev.deltaX) > Math.abs(ev.deltaY);
        if (!sideways && !ev.shiftKey) return;
        // A wheel may count in lines or pages instead of pixels
        const unit = { [WheelEvent.DOM_DELTA_LINE]: 16, [WheelEvent.DOM_DELTA_PAGE]: graph.clientWidth }[ev.deltaMode] ?? 1;
        ev.preventDefault();
        this._panBy(shown, (sideways ? ev.deltaX : ev.deltaY) * unit);
      },
      { capture: true, passive: false },
    );

    // Esc drops the selection being drawn, or zooms back out, when the focus is on the chart (where a drag leaves it),
    // its legend or the zoom out button. Focused by the card only, not by Tab
    graph.tabIndex = -1;
    graph.parentElement?.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape' || !zoom()) return;
      // A pan stops where it is, and zooms out with the rest
      if (panFrom) {
        panFrom = undefined;
        grabbing(false);
      }
      if (from !== undefined || this._zoomSelection) {
        from = undefined;
        this._zoomSelection = undefined;
      } else if (this._zoomWindow) {
        this._zoomTo(undefined);
      } else return;
      ev.preventDefault();
      ev.stopPropagation();
    });
  }

  // The tooltip's gap from the pointer that moves over the chart. Captured, before the chart shows the tooltip there
  private _tooltipGapEvents(graph: HTMLElement) {
    // The chart is built again in the same element: its listeners are already there
    if (this._tooltipGapBound.has(graph)) return;
    this._tooltipGapBound.add(graph);
    const set = (ev: PointerEvent) => {
      this._tooltipGap = tooltipGap(ev);
      const { left, top } = graph.getBoundingClientRect();
      this._pointer = [ev.clientX - left, ev.clientY - top];
    };
    graph.addEventListener('pointerdown', set, { capture: true, passive: true });
    graph.addEventListener('pointermove', set, { capture: true, passive: true });
    graph.addEventListener('pointerleave', () => (this._tooltipGap = 12));
  }

  /*
    The points the tooltip lists at the hovered time, marked like ECharts marks its own: a dot on a line or an area, a
    brighter column or candle. ECharts marks only the series with a point at the very time in the tooltip's title.
    Not a band, which is two stacked series
  */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private _markTooltipPoints(event: any) {
    const chart = this._chart;
    const config = this._config;
    const data = this._drawnData ?? this._lastRenderData;
    if (!chart) return;
    const time = event?.axesInfo?.find((info: { axisDim: string }) => info.axisDim === 'x')?.value;
    let marks: { seriesId: string; dataIndex: number }[] = [];
    if (
      config &&
      data &&
      typeof time === 'number' &&
      timeTooltipOn(config) &&
      TIMESERIES_TYPES.includes(config.chart_type)
    ) {
      const names = getSeriesNames(config, this._hass);
      marks = hoveredPoints(config, data, names, time)
        .filter(({ index }) => {
          const serie = config.series_in_graph[index];
          return serie.show.in_tooltip !== false && serie.type !== 'rangeArea';
        })
        .map(({ index, j }) => ({ seriesId: `main-${index}`, dataIndex: j }));
    }
    // After ECharts' own highlight and downplay for this move, which it runs once this event is handled. `notBlur`:
    // the other series don't fade, as when hovering a series in the header
    queueMicrotask(() => {
      if (this._chart !== chart) return;
      const key = (mark: { seriesId: string; dataIndex: number }) => `${mark.seriesId}/${mark.dataIndex}`;
      const next = new Set(marks.map(key));
      this._tooltipMarks
        .filter((mark) => !next.has(key(mark)))
        .forEach((mark) => chart.dispatchAction({ type: 'downplay', notBlur: true, ...mark }));
      marks.forEach((mark) => chart.dispatchAction({ type: 'highlight', notBlur: true, ...mark }));
      this._tooltipMarks = marks;
    });
  }

  private _syncSend<K extends keyof SyncMember>(kind: K, value: Parameters<SyncMember[K]>[0]) {
    const group = this._config?.sync?.group;
    if (group) syncSend(group, this._syncMember, kind, value);
  }

  // The time hovered on another card of the group, undefined once it left: the crosshair and, unless
  // `sync.tooltip: false`, the tooltip at that time on this card
  private _syncHover(time: number | undefined) {
    const chart = this._chart;
    // The slots of a category chart have no time, nor the values under an xy chart
    if (!chart || this._pointerOver || !hasTimeAxis(this._config?.chart_type)) return;
    const x = time === undefined ? undefined : (chart.convertToPixel({ xAxisIndex: 0 }, time) as unknown as number);
    const graph = this.shadowRoot?.querySelector<HTMLElement>('#graph');
    if (x === undefined || !isFinite(x) || !graph) {
      chart.dispatchAction({ type: 'hideTip' });
      chart.dispatchAction({ type: 'updateAxisPointer', currTrigger: 'leave' });
      return;
    }
    const y = graph.clientHeight / 2;
    if (this._config?.sync?.tooltip === false) {
      // Moving the axis pointer shows the tooltip: hidden after it, the crosshair and the highlighted points stay
      chart.dispatchAction({ type: 'updateAxisPointer', currTrigger: 'mousemove', x, y });
      chart.dispatchAction({ type: 'hideTip' });
    } else {
      chart.dispatchAction({ type: 'showTip', x, y });
    }
  }

  // Tells the `sync` group the time under the pointer on this card, as the crosshair shows it
  private _syncHoverEvents(chart: echarts.ECharts, graph: HTMLElement) {
    if (!this._config?.sync || !hasTimeAxis(this._config.chart_type)) return;
    // The chart is built again in the same element: its listeners are already there
    if (!this._hoverBound.has(graph)) {
      this._hoverBound.add(graph);
      graph.addEventListener('pointerenter', () => (this._pointerOver = true));
      graph.addEventListener('pointerleave', () => {
        this._pointerOver = false;
        this._syncSend('hover', undefined);
      });
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    chart.on('updateAxisPointer', (event: any) => {
      if (!this._pointerOver) return;
      const value = event?.axesInfo?.find((info: { axisDim: string }) => info.axisDim === 'x')?.value;
      this._syncSend('hover', typeof value === 'number' ? value : undefined);
    });
  }

  // The range_selector preset shown and its arrows, for the `sync` group, with the window a follower needs
  private _syncRange(): Parameters<SyncMember['range']>[0] | undefined {
    const preset = findPreset(this._rangeSelector, this._rangePreset);
    if (!this._config || !this._rangeSelector || !preset) return undefined;
    return {
      preset: preset.name,
      shift: this._rangeShift,
      window: {
        graph_span: this._config.graph_span,
        span: this._config.span,
        step: this._rangeStep,
        skip: this._rangeSkipCode,
        adapt: (!!preset.builtIn || !!this._rangePeriod) && this._rangeSelector.adapt_period,
        end: this._rangePeriod?.end,
        sampling: this._rangeSampling,
        compare: this._rangeCompare,
      },
    };
  }

  // `sync.follow`: the main card's preset and arrows. Its own preset of that name, else the main card's window
  private _followRange(value: Parameters<SyncMember['range']>[0]) {
    const group = this._config?.sync?.group;
    if (group) this._followed = { group, value };
    const shown = this._shownData();
    const changed = this._applyFollowed(value);
    if (changed) this._showPicked(shown);
    else if (shown.shift !== this._rangeShift) this._reloadWindow();
  }

  // Whether it changed the config: another preset or period
  private _applyFollowed({ preset, shift, window }: Parameters<SyncMember['range']>[0]): boolean {
    if (!this._rawConfig || preset === undefined) return false;
    const own = findPreset(this._rangeSelector, preset);
    const period = syncedPeriod(window, this._timezone());
    const changed = this._rangeChanged(preset, window);
    if (changed) {
      const previousCompare = this._rangeCompare;
      // The main card's compare, read by _applyPreset
      this._rangeCompare = window?.compare ?? [];
      try {
        if (own && (!own.calendar || period)) {
          this._applyPreset(own.calendar && period ? calendarPreset(own, period, this._timezone()) : own, window?.sampling);
        } else if (window) {
          this._applyConfig(
            presetConfig(this._rawConfig, followedPreset(preset, window), window.adapt, window.sampling, window.compare),
          );
        } else {
          this._rangeCompare = previousCompare;
          return false;
        }
      } catch (e) {
        log(e);
        this._rangeCompare = previousCompare;
        return false;
      }
      this._rangePreset = preset;
      this._rangePeriod = period;
      this._rangeSampling = window?.sampling;
    }
    // The arrows move it by the main card's steps
    if (window?.step) this._rangeStep = window.step;
    if (window) this._setRangeSkip(window.skip);
    this._rangeShift = shift;
    return changed;
  }

  private _observeResize() {
    const graph = this.shadowRoot?.querySelector('#graph') as HTMLElement | null;
    if (!graph || typeof ResizeObserver === 'undefined') return;
    this._resizeObserver?.disconnect();
    this._resizeObserver = new ResizeObserver(() => {
      if (this._resizeFrame) cancelAnimationFrame(this._resizeFrame);
      this._resizeFrame = requestAnimationFrame(() => {
        this._resizeFrame = undefined;
        this._fitChart();
      });
    });
    this._resizeObserver.observe(graph);
  }

  // Gives the chart the size of its box
  private _fitChart() {
    const graph = this.shadowRoot?.querySelector<HTMLElement>('#graph');
    // Out of the page, it has no size
    if (!graph || !this._chart || !this.isConnected) return;
    this._applyHeight(graph);
    if (graph.clientWidth !== this._chart.getWidth() || graph.clientHeight !== this._chart.getHeight()) {
      this._chart.resize();
      // A radar fits its plot in px, an xy chart the numbers and the titles of its axes
      if (['radar', 'xy'].includes(this._config?.chart_type ?? '') && this._lastRenderData && this._drawn && !this._swap) this._draw(this._lastRenderData);
    }
  }

  /*
    The y-axes' automatic range only counts the series shown: compute it again when a series is hidden or shown from
    the legend (also when `hidden_by_default` hides one).
  */
  private _onLegendSelection() {
    const chart = this._chart;
    // A treemap's tiles take the room of the groups hidden, a radar's or a polar area's scale is the card's own
    const own = ['treemap', 'radar', 'polarArea'].includes(this._config?.chart_type ?? '');
    if (!chart || (!this._yAxisConfig && !own) || !this._lastRenderData) return;
    const hidden = this._hiddenSeries();
    if (
      hidden.length === this._rangeHiddenSeries.length &&
      hidden.every((index, i) => index === this._rangeHiddenSeries[i])
    ) {
      return;
    }
    // Not from within ECharts' own event: let it finish its action first
    setTimeout(() => {
      if (chart === this._chart) this._redraw();
    });
  }

  /* The positions in `series_in_graph` of the series hidden from the legend */
  private _hiddenSeries(): number[] {
    if (!this._config) return [];
    return this._chartNames().flatMap((name, index) =>
      this._legendSelected[name] === false ? [index] : [],
    );
  }

  /* Sets the height of the chart container (the width always follows the card) */
  private _applyHeight(graph: HTMLElement) {
    if (!this._config) return;
    if (this._config.section_mode) {
      graph.style.height = '';
      return;
    }
    let height = fixedHeight(this._config);
    if (height === undefined) {
      const brushHeight = this._config.series_in_brush.length ? brushPixels(this._config.brush) : 0;
      const width = graph.clientWidth;
      if (!width) return;
      height = `${Math.round(width / DEFAULT_ASPECT_RATIO) + brushHeight}px`;
    }
    if (graph.style.height !== height) graph.style.height = height;
  }

  /* Keeps track of the range selected in the brush */
  private _onBrushZoom() {
    if (!this._chart || !this._brushRange) return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const dataZoom = ((this._chart.getOption() as any)?.dataZoom || []).find((zoom) => zoom?.id === 'brush');
    if (!dataZoom) return;
    const [min, max] = this._brushRange;
    const startValue =
      typeof dataZoom.startValue === 'number' ? dataZoom.startValue : min + ((max - min) * (dataZoom.start ?? 0)) / 100;
    const endValue =
      typeof dataZoom.endValue === 'number' ? dataZoom.endValue : min + ((max - min) * (dataZoom.end ?? 100)) / 100;
    this._brushWindow = [startValue, endValue];
    if (this._mergesPoints()) {
      clearTimeout(this._brushMergeTimer);
      this._brushMergeTimer = window.setTimeout(() => {
        if (this._lastRenderData) this._draw(this._lastRenderData);
      }, 200);
    }
  }

  /* Theme colors are read from the card itself so that view themes and card-mod are honored */
  private _getTheme(): ChartRenderData['theme'] {
    const style = getComputedStyle(this);
    const resolve = (variable: string, fallback: string) => {
      const color = new TinyColor(style.getPropertyValue(variable).trim());
      return color.isValid ? color.toHexString() : fallback;
    };
    return {
      text: resolve('--primary-text-color', '#212121'),
      background: resolve('--card-background-color', '#ffffff'),
      fontFamily: style.fontFamily || 'Roboto, Noto, sans-serif',
    };
  }

  // Loads the data then draws it; `running`: once the load that runs is over; `loaded`: the data the series already have
  private async _updateData(data: 'load' | 'running' | 'loaded' = 'load') {
    this._waitsForDelay = false;
    if (!this._config || !this._chart || !this._graphs) {
      // nothing to update yet (eg. an `update_interval` tick before the chart is created)
      this._updating = false;
      return;
    }
    // The chart shown isn't the one of this config any more
    if (this._swap) return;
    // Any update of a new chart is its first one: the arrows or the sync group may ask for one before _firstDataLoad
    this._dataLoaded = true;
    this._drawLoaded = false;
    // If the chart is disposed or replaced while this update runs, whoever did it has already reset _updating, and a
    // new load may own it now: leave it alone then.
    const chart = this._chart;
    const current = () => this._chart === chart && !this._swap;
    // Set on every update, so that a change of the user's time zone setting is picked up.
    this._toChartTime = isUsingServerTimezone(this._hass)
      ? serverTimeToChartTime(this._hass?.config.time_zone)
      : undefined;

    try {
      const { start, end } = this._getSpanDates();
      const now = new Date();
      // Moved by the arrows of the range_selector, like the window: for the values "at now" of the header and legend
      const viewNow = this._viewNow(now.getTime());
      this._lastUpdated = now;
      if (data === 'load') this._missedUpdate = false;
      if (data === 'load') await this._loadSeries(start, end, now.getTime());
      else if (data === 'running') await Promise.all(this._graphs.map((graph) => graph?.settled()));
      // the card has been reset (eg. new configuration) while fetching the history: a newer update takes over
      if (!current()) return;
      const theme = this._getTheme();
      const renderData: ChartRenderData = {
        theme,
        hasStates: this._config.series.map((serie) => this._graphs?.[serie.index]?.hasStates),
        drawn: this._config.series.map((serie) => this._drawnOf(serie.index)),
        outsideChart: (index, time) => this._outsideChart(index, time),
        colors: computeColors(this._colors, this),
        brushColors: computeColors(this._brushColors, this),
        resolveColor: (color) => computeColor(color, this),
        tooltipGap: () => this._tooltipGap,
        pointer: () => this._pointer,
        size: () => (this._chart ? [this._chart.getWidth(), this._chart.getHeight()] : undefined),
        series: [],
        brushSeries: [],
        values: [],
        seriesMinMax: this._config.series_in_graph.map((serie) => historyMinMax(this._graphs?.[serie.index])),
        brushMinMax: this._config.series_in_brush.map((serie) => historyMinMax(this._graphs?.[serie.index])),
        markPoints: [],
        ranges: [],
        brushRanges: [],
        candles: [],
        brushCandles: [],
        seriesYAxisIndex: this._seriesYAxisIndex,
        isVisible: (name) => this._legendSelected[name] !== false,
      };
      this._resolveThresholds(start, end);
      if (this._config.chart_type === 'timeline') {
        renderData.timeline = this._timelineSeries(start, end, now, getSeriesNames(this._config, this._hass));
        renderData.now = this._computeNowAnnotation(start, end, new Date(this._chartTime(now.getTime())));
        renderData.xMin = timeAxisMin(this._chartTime(end.getTime()), this._graphSpanDuration);
        renderData.xMax = this._chartTime(end.getTime());
      } else if (TIMESERIES_TYPES.includes(this._config.chart_type)) {
        // Before the points: the `top` and `bottom` edges of bands are the ends of their y-axis
        if (this._yAxisConfig) renderData.yAxisMinMax = this._computeYAxisAutoMinMax(start, end);
        const pointsOf = this._pointsOf(start, end, now, renderData.yAxisMinMax);
        this._graphs.forEach((graph, index) => {
          const serie = this._config?.series[index];
          if (!graph || !serie) return;
          const seriesNow = viewNow + (this._seriesOffset[index] || 0);
          const headerState = historyState(serie.show.in_header, graph, seriesNow);
          if (headerState !== undefined) this._headerState[index] = headerState;
          this._legendNow[index] = historyState(serie.show.legend_value, graph, seriesNow);
          if (!serie.show.in_chart && !serie.show.in_brush) {
            return;
          }
          if (serie.type === 'rangeArea') {
            // A rangeArea series draws its band, its history is the value shown in the header and legend
            const band = pointsOf(index) as RangePoint[];
            if (serie.show.in_chart) {
              renderData.series.push([]);
              renderData.ranges?.push(band);
              renderData.candles?.push(undefined);
            }
            if (serie.show.in_brush) {
              renderData.brushSeries.push([]);
              renderData.brushRanges?.push(band);
              renderData.brushCandles?.push(undefined);
            }
            return;
          }
          if (serie.type === 'candlestick') {
            // A candlestick series draws its candles, its history is the value shown in the header and legend
            const candles = pointsOf(index) as CandlePoint[];
            if (serie.show.in_chart) {
              renderData.series.push([]);
              renderData.ranges?.push(undefined);
              renderData.candles?.push(candles);
            }
            if (serie.show.in_brush) {
              renderData.brushSeries.push([]);
              renderData.brushRanges?.push(undefined);
              renderData.brushCandles?.push(candles);
            }
            return;
          }
          if (serie.show.in_chart) {
            renderData.ranges?.push(undefined);
            renderData.candles?.push(undefined);
          }
          if (serie.show.in_brush) {
            renderData.brushRanges?.push(undefined);
            renderData.brushCandles?.push(undefined);
          }
          const result = pointsOf(index) as EntityCachePoints;
          if (this._config?.series[index].show.in_chart) renderData.series.push(result);
          if (this._config?.series[index].show.in_brush) renderData.brushSeries.push(result);
        });
        renderData.markPoints = this._computeMinMaxPointsAnnotations(start, end, theme);
        renderData.zoomWindow = this._zoomWindow;
        renderData.statLines = this._config.series_in_graph.map((serie) =>
          serie.show.chart_stats?.length
            ? statLines(
                serie.show.chart_stats,
                this._seriesStats(serie, serie.show.chart_stats, start, end),
                (value, stat) => this._statText(serie, stat, value),
                serie.invert,
              )
            : [],
        );
        renderData.now = this._computeNowAnnotation(start, end, new Date(this._chartTime(now.getTime())));
        // The brush is a slider on this axis: it starts and ends with it
        const { min, max } = this._chartAxis(start, end);
        renderData.xMin = min;
        renderData.xMax = max;
        if (this._config.series_in_brush.length) {
          renderData.brushWindow = this._computeBrushWindow(min, max, this._chartTime(now.getTime()));
        }
      } else if (isCategoryChart(this._config.chart_type)) {
        const { slots, groups, heatmap } = this._categoryData();
        const cycled = this._graphs?.find((graph) => graph?.ticks);
        this._category = {
          ...slots,
          sources: this._slotSources ?? [],
          groups,
          names: getSeriesNames(this._config, this._hass),
          colors: this._slotColors?.map((color) => (color === undefined ? undefined : computeColor(color, this))),
          generated: this._config.series_in_graph.map((serie) => this._graphs?.[serie.index]?.slots?.filter(([, value]) => value !== null).length),
          cycle: cycled?.slots && cycled.ticks && { slots: cycled.slots.slice(0, cycled.ticks[0].length).map(([name]) => name), ticks: cycled.ticks },
        };
        if (heatmap) {
          const { series } = this._config;
          this._category.heatmap = {
            // A series with several rows names them, and one of a single row is named after it
            rows: heatmap.map(({ name }, row) => ({ name, split: !!this._graphs?.[slots.sources[row]?.find((source) => source !== undefined) ?? -1]?.grid })),
            names: series.map((serie) => computeName(serie.index, series, this._hass, this._hass?.states[serie.entity])),
            scale: this._heatmapScale(slots.data.flat()),
          };
        }
        renderData.category = this._category;
        renderData.entryColors = computeColors(this._headerColors, this);
        // As points, for the axes and the totals of the stacks
        if (hasSlotAxis(this._config.chart_type)) {
          renderData.series = slots.data.map((row) => row.map((value, slot): EntityCachePoints[number] => [slot, value]));
          if (this._yAxisConfig) renderData.yAxisMinMax = this._computeYAxisAutoMinMax(start, end);
        }
        renderData.values = this._config.series_in_graph.map((serie) => this._graphs?.[serie.index]?.lastState as number);
      } else if (this._config.chart_type === 'xy') {
        renderData.xy = this._xyData();
        // As points, for the axes
        renderData.series = renderData.xy.points.map((points) => points.map(([x, y]) => [x, y]));
        this._xyPoints = renderData.xy.points;
        if (this._yAxisConfig) renderData.yAxisMinMax = this._computeYAxisAutoMinMax(start, end);
      } else {
        // No timeline charts
        renderData.values = this._graphs.flatMap((graph, index) => {
          if (!graph) return [];
          let data = 0;
          if (graph.history.length === 0) {
            if (this._config?.series[index].show.in_header !== 'raw') {
              this._headerState[index] = null;
            }
            data = 0;
          } else {
            const lastState = graph.lastState;
            data = lastState || 0;
            if (this._config?.series[index].show.in_header !== 'raw') {
              this._headerState[index] = lastState;
            }
          }
          if (!this._config?.series[index].show.in_chart) {
            return [];
          }
          if (this._config?.chart_type === 'radialBar') {
            return [getPercentFromValue(data, this._config.series[index].min, this._config.series[index].max)];
          } else {
            return [data];
          }
        });
      }
      this._headerStats = this._config.series.map((serie) => this._seriesStats(serie, serie.show.header_stats, start, end));
      // A category chart has no moment to compare at (see _categoryData), an xy chart compares its last points (_xyData)
      if (hasTimeAxis(this._config.chart_type)) {
        this._comparedValues = this._comparedAt(Math.min(viewNow, now.getTime()), viewNow >= now.getTime());
      }
      this._headerState = [...this._headerState];
      renderData.legendStates = legendStates(this._config.series, this._legendNow, this._hass?.states || {});
      // The states and the legend first: in a section, the chart takes the height they leave. False when this moves the
      // states to the top
      this._legendItems = this._legendOf(renderData);
      if (!(await this.updateComplete)) await this.updateComplete;
      if (!current()) return;
      this._lastRenderData = renderData;
      this._lastSpan = { start, end };
      this._fitChart();
      this._draw(renderData);
      this._drawn = true;
      if (!this.isConnected) this._drawnAway = true;
    } catch (err) {
      log(err);
    } finally {
      // Callers set _updating before calling: it must be cleared on every exit path, otherwise no later update
      // (update_interval, state change) will ever run again.
      if (current()) {
        this._updating = false;
        this._nearScreen.done();
        const next = nextUpdate({
          moved: this._rerunUpdate,
          loadRuns: this._loadRuns,
          stateChanged: this._stateChanged,
          rangeEnded: this._stateChanged && this._rangeEnded(),
          evalPending: this._evalPending,
        });
        if (next === 'now') {
          // The arrows moved the chart while this update ran
          this._rerunUpdate = false;
          this._loadRuns = false;
          this._updating = true;
          this._updateData();
        } else if (next === 'running') {
          // The chart before this one started a load that still runs: draw its data once it is there
          this._loadRuns = false;
          this._updating = true;
          this._updateData('running');
        } else if (next === 'delayed') {
          this._stateChanged = false;
          // That update refreshes the data for the `EVAL:` code too: only the redraw is left
          if (this._evalPending) this._evalPending = 'redraw';
          this._updateSoon();
        } else if (next) {
          this._refreshForEval(next);
        }
        // Else in a past period, _stateChanged stays: that state is loaded once back at now
      }
    }
  }

  // `legend.show` set in `echarts_config` hands the legend over to ECharts (true) or hides it (false)
  private _legendOf(data: ChartRenderData): LegendItem[] {
    if (!this._config || this._config.echarts_config?.legend?.show !== undefined) return [];
    return getLegendItems(this._config, this._hass, data);
  }

  private _draw(renderData: ChartRenderData) {
    if (!this._chart || !this._config) return;
    // The window shown now, which a zoom or the brush may have changed since the update
    renderData.zoomWindow = this._zoomWindow;
    if (this._config.series_in_brush.length) renderData.brushWindow = this._brushWindow;
    const option = this._buildOption(renderData);
    this._legendItems = this._legendOf(renderData);
    // Merged so that the state kept by ECharts (zoom, legend selection, ...) survives the updates. The slices of a
    // category chart may be fewer than before
    const replaceMerge = isCategoryChart(this._config.chart_type) ? ['visualMap', 'series'] : ['visualMap'];
    this._chart.setOption(option, { replaceMerge });
    this._placeExtremaLabels(renderData);
  }

  /*
    The extrema labels go below the line only if they fit above the x axis, which depends on the y axes ECharts
    picks while drawing: once drawn, place them again and draw them again if they moved.
  */
  private _placeExtremaLabels(renderData: ChartRenderData) {
    if (!this._chart || !this._config || !this._lastSpan) return;
    if (!this._config.series_in_graph.some((serie) => serie.show.extremas)) return;
    this._extremaPlots = this._drawnExtremaPlots();
    const markPoints = this._computeMinMaxPointsAnnotations(this._lastSpan.start, this._lastSpan.end, renderData.theme);
    if (JSON.stringify(markPoints) === JSON.stringify(renderData.markPoints)) return;
    renderData.markPoints = markPoints;
    const option = this._buildOption(renderData);
    this._chart.setOption(option, { replaceMerge: ['visualMap'] });
  }

  // The chart's option, from the data as drawn: with `downsample`, the candles and bands merged for the window shown
  private _buildOption(renderData: ChartRenderData) {
    const config = this._config as ChartCardConfig;
    renderData.yAxisTicks = (axis) => this._yAxisTicks(axis);
    this._drawnData = downsampleRenderData(config, renderData);
    return buildChartOption(config, this._hass, this._graphs, this._drawnData, this);
  }

  // The ticks of a y-axis as ECharts placed them: read when it draws their labels, so its new ones (see tickDecimals)
  private _yAxisTicks(axis: number): number[] | undefined {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const model = (this._chart as any)?.getModel?.();
    // The values of horizontal bars are along the bottom
    const scale = model?.getComponent(this._config?.horizontal ? 'xAxis' : 'yAxis', axis)?.axis?.scale;
    return scale?.getTicks?.()?.map((tick: { value: number }) => tick.value);
  }

  // `downsample` merges candles or bands of the main chart (see downsampleRenderData): the chart is drawn again when
  // the window shown changes
  private _mergesPoints(): boolean {
    const data = this._lastRenderData;
    if (!this._config || !data || downsampleThreshold(this._config) === undefined) return false;
    return [...(data.candles ?? []), ...(data.ranges ?? [])].some((points) => points !== undefined);
  }

  // The y axis each series of the chart is drawn on, with the plot area: undefined before the chart is drawn
  private _drawnExtremaPlots(): (ExtremaPlot | undefined)[] {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const model = (this._chart as any)?.getModel?.();
    const rect = model?.getComponent('grid', 0)?.coordinateSystem?.getRect?.();
    if (!model || !rect) return [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const axes = (this._config?.series_in_graph || []).map((_, index): any => {
      const axis = model.getComponent('yAxis', this._seriesYAxisIndex[index] || 0)?.axis;
      const extent = axis?.scale?.getExtent?.();
      return extent ? { min: extent[0], max: extent[1], reversed: !!axis.inverse } : undefined;
    });
    return axes.map((_, index) => extremaPlot(axes, index, rect.height, rect.y));
  }

  /*
    Draws the chart again from the data of the last update: the y-axes' automatic range is computed again for the
    series shown, and the formatters (the `EVAL:` ones too) run again.
  */
  private _redraw() {
    // The chart shown is the one before a new config, which waits for its data
    if (this._swap) return;
    const renderData = this._lastRenderData;
    if (!this._chart || !this._config || !renderData) return;
    // Bands at the top or the bottom of a y-axis follow its new range: the chart is drawn again from its data
    if (this._config.series.some(hasSideEdge)) {
      if (this._updating) return;
      this._updating = true;
      this._updateData('loaded');
      return;
    }
    try {
      this._rangeHiddenSeries = this._hiddenSeries();
      if (this._yAxisConfig && this._lastSpan && !isOneRow(this._config.chart_type)) {
        renderData.yAxisMinMax = this._computeYAxisAutoMinMax(this._lastSpan.start, this._lastSpan.end);
      }
      this._draw(renderData);
    } catch (err) {
      log(err);
    }
  }

  // The time range series `index` shows over the chart's `start`..`end`: moved by its offset (see offsetWindow)
  private _seriesWindow(index: number, start: Date, end: Date): [number, number] {
    const shift = this._seriesOffset[index] || 0;
    return [start.getTime() + shift, this._seriesOffsetEnd[index] ?? end.getTime() + shift];
  }

  /*
    Where a point of series `index` is drawn: moved by its time_delta (when `timeDelta`), its offset (see
    offsetPointTime) and to the chart's time zone (when `chartTime`). undefined for a point the chart has no date for.
  */
  private _drawnAt(index: number, chartTime = true, timeDelta = true): (ts: number) => number | undefined {
    const offset = this._seriesOffsetDuration[index];
    const delta = timeDelta ? this._seriesTimeDelta[index] || 0 : 0;
    const timezone = isUsingServerTimezone(this._hass) ? this._hass?.config.time_zone : undefined;
    return (ts) => {
      const moved = offset ? offsetPointTime(ts + delta, offset, timezone) : ts + delta;
      return moved === undefined || !chartTime ? moved : this._chartTime(moved);
    };
  }

  // Whether the point that series `index`, or a series its band follows, draws at `time` is outside the chart
  private _outsideChart(index: number, time: number): boolean {
    const graphs = this._graphs ?? [];
    const graph = graphs[index];
    if (!graph) return false;
    const drawnAt = this._drawnAt(index);
    return (
      graph.outsideTimes.some((ts) => drawnAt(ts) === time) ||
      !!graph.followed?.some((followed) => !!followed && this._outsideChart(graphs.indexOf(followed), time))
    );
  }

  // New data: the update takes what else changes in the next moment, and leaves some time after the one before
  private _updateSoon() {
    this._updating = true;
    this._waitsForDelay = true;
    if (this._delayTimeout) return;
    const sinceLast = Date.now() - this._lastUpdated.getTime();
    this._delayTimeout = setTimeout(() => {
      this._delayTimeout = undefined;
      if (this._swap || this._drawLoaded) {
        // Once the chart being built is drawn
        this._stateChanged = true;
        return;
      }
      if (this._nearScreen.away) {
        this._missedUpdate = true;
        this._waitsForDelay = false;
        this._updating = false;
        return;
      }
      this._updating = true;
      this._updateData();
      // A clock set back must not make it wait longer
    }, Math.min(Math.max(UPDATE_WAIT, UPDATE_SPACING - sinceLast), UPDATE_SPACING));
  }

  private _chartTime(ts: number): number {
    return this._toChartTime ? this._toChartTime(ts) : ts;
  }

  // The points series `serie` draws over the chart's `start`..`end` (see chartPoints)
  /*
    The points of each series as the chart draws them, made once: a band may follow the line of a series drawn before
    or after it, or not at all. `yAxes`, the ranges of the card's y-axes: the `top` and `bottom` edges of bands.
  */
  private _pointsOf(start: Date, end: Date, now: Date, yAxes: MinMax[] | undefined): (index: number) => ChartPoints {
    const series = this._config?.series ?? [];
    const options = {
      start: this._chartTime(start.getTime()),
      end: this._chartTime(end.getTime()),
      now: this._chartTime(now.getTime()),
      lastBucket: this._chartAxis(start, end, false).max,
      statisticsTimezone: isUsingServerTimezone(this._hass) ? undefined : this._hass?.config.time_zone,
    };
    const drawn = new Map<number, ChartPoints>();
    const pointsOf = (index: number): ChartPoints => {
      const serie = series[index];
      const graph = this._graphs?.[index];
      if (!serie || !graph) return [];
      const known = drawn.get(index);
      if (known) return known;
      const o = { ...options, drawnAt: this._drawnAt(index) };
      const data =
        serie.type === 'rangeArea'
          ? bandPoints(serie, graph, o, !serie.band_only && graph.ofStates, (id) => {
              const side = chartSide(id);
              if (side) return chartSideValue(this._bandYAxis(serie, yAxes), side);
              const followed = edgeSeriesIndex(series, id);
              if (followed < 0) return undefined;
              const points = pointsOf(followed) as EntityCachePoints;
              return { points, between: curveBetween(series[followed].curve) };
            })
          : chartPoints(serie, graph, o);
      drawn.set(index, data);
      return data;
    };
    return pointsOf;
  }

  // The range of a band's y-axis, as computed for this update, and whether an echarts_config turns it upside down
  private _bandYAxis(
    serie: ChartCardSeriesConfig,
    yAxes: MinMax[] | undefined,
  ): { min?: number; max?: number; reversed?: boolean } | undefined {
    const config = this._config;
    if (!config?.yaxis || !yAxes) return undefined;
    const index = config.yaxis.length === 1 ? 0 : config.yaxis.findIndex((yaxis) => yaxis.id === serie.yaxis_id);
    const own = config.echarts_config?.yAxis;
    const inverse = [config.yaxis[index]?.echarts_config?.inverse, (Array.isArray(own) ? own[index] : own)?.inverse];
    return { ...yAxes[index], reversed: inverse.some((value) => value === true) };
  }

  // Category charts: the values of their series slot by slot, and the header's states of their series and entries,
  // with the value of their first compared period (`compare`)
  private _categoryData() {
    const config = this._config as ChartCardConfig;
    const compared: (number | null)[] = [];
    this._graphs?.forEach((graph, index) => {
      const serie = config.series[index];
      if (!graph) return;
      if (serie.show.in_header !== 'raw') this._headerState[index] = graph.lastState;
      this._legendNow[index] = graph.lastState;
      if (serie.compare_of !== undefined && !(serie.compare_of in compared)) compared[serie.compare_of] = graph.lastState;
    });
    this._comparedValues = compared;
    // A previous period's value goes to the slot of its series or entry
    const label = (serie: ChartCardSeriesConfig) => {
      const index = serie.compare_of ?? serie.index;
      return computeName(index, config.series, this._hass, this._hass?.states[config.series[index].entity]);
    };
    const graphs = this._graphs;
    // A period its code returns nothing for, when it names slots for the compared one: no slots, rather than one of its own
    const original = (serie: ChartCardSeriesConfig) => serie.compare_of ?? serie.index;
    const naming = config.series.filter((serie) => graphs?.[serie.index]?.slots).map(original);
    graphs?.forEach((graph, index) => {
      if (graph && !graph.history.length && naming.includes(original(config.series[index]))) graph.slots ??= [];
    });
    // Those of a cycle that didn't load yet: none, rather than one of its own. Nor has a heatmap's series one
    const several = (serie: ChartCardSeriesConfig) => !!serie.cycle || (config.chart_type === 'heatmap' && !serie.entities);
    const slotsOf = (index: number) => graphs?.[index]?.slots ?? (several(config.series[index]) ? [] : undefined);
    const rows = categoryRows(config.series, (index) => graphs?.[index]?.lastState ?? null, label, slotsOf);
    // 29 February only with a value: a line would stop at it
    const leap = graphs?.map((graph) => leapDay(graph?.grid?.[0]?.slots ?? graph?.slots)).find((day) => day);
    // Those of a cycle in their order, also after a series that names some of them
    const cycled = rows.find((row) => config.series[row.indexes[0]]?.cycle)?.labels ?? [];
    const drawn = config.series_in_graph;
    // A heatmap's rows: its series', or several for one
    // Without a column, a series that didn't load has no row
    const heatmap =
      config.chart_type === 'heatmap'
        ? heatmapRows(drawn, rows, drawn.map(label), drawn.map((serie) => graphs?.[serie.index]?.grid)).filter((row) => row.labels.length)
        : undefined;
    const all = categorySlots([...(config.categories ?? []), ...cycled], heatmap ?? rows, leap);
    const slots = isOneRow(config.chart_type) ? oneRow(all) : all;
    // A treemap's series are groups of tiles, each a slot with a value
    const groups =
      config.chart_type === 'treemap'
        ? treemapGroups(config.categories, rows, getSeriesNames(config, this._hass), drawn.map((serie) => hasSlots(serie, this._graphs)))
        : undefined;
    this._slotSources = groups ? groups.map((group) => group.sources) : slots.sources;
    // A chart of one row of values: a colour per slot, its series' or entry's, or the palette's for the slots a
    // data_generator names, in their order as entries. An empty slot of the categories: no colour of the palette
    const palette = config.color_list || DEFAULT_COLORS;
    this._slotColors = isOneRow(config.chart_type)
      ? slots.labels.map((slot, k) => {
          const source = slots.sources[0][k];
          if (source === undefined) return undefined;
          const named = graphs?.[source]?.slots;
          if (!named) return this._headerColors[source];
          const own = named.findIndex(([name]) => name === slot);
          return haColor(config.series[source].color || palette[own % palette.length]);
        })
      : undefined;
    this._slices = this._slotColors?.map((color, slot) => {
      const [value, source] = [slots.data[0][slot], slots.sources[0][slot]];
      // Before `invert`, as the labels and the tooltip
      return { name: slots.labels[slot], value: value && source !== undefined && config.series[source].invert ? -value : value, color: color ?? EMPTY_COLOR, slot, source };
    });
    return { series: drawn, rows, slots, groups, heatmap };
  }

  // The scale of colors of a heatmap, from its `values`: none without any
  private _heatmapScale(values: (number | null)[]): Scale | undefined {
    const config = this._config as ChartCardConfig;
    const drawn = values.filter((value): value is number => value !== null);
    if (!drawn.length) return undefined;
    const [min, max] = [drawn.reduce((a, b) => Math.min(a, b)), drawn.reduce((a, b) => Math.max(a, b))];
    const [first] = config.series_in_graph;
    const parsed = this._thresholds[first.index];
    const color = computeColor(this._headerColors[first.index], this);
    const card = computeColor('var(--ha-card-background, var(--card-background-color))', this);
    const background = solidBackground(card, computeColor('var(--primary-text-color)', this));
    // Percentages are of all the values, on the one scale
    const thresholds = parsed && resolveThresholds(parsed, { min, max });
    return scaleColors(min, max, color, background, thresholds, this);
  }

  // The points of the series of an xy chart, `[x, y]` and their time, an inverted y drawn as its opposite, then those of
  // the trend lines; and the header's values: those of the last points
  private _xyData(): XYRenderData {
    const config = this._config as ChartCardConfig;
    const drawn = config.series_in_graph;
    const pointsOf = (serie: ChartCardSeriesConfig): XYPoint[] => {
      const history = this._graphs?.[serie.index]?.history ?? [];
      const x = config.series.findIndex((other) => other.x_of === serie.index && !other.pairs);
      return x < 0 ? (history as XYPoint[]) : xyPoints(history, this._graphs?.[x]?.history, serie.type !== 'scatter');
    };
    const values = drawn.map((serie) => (serie.trend_of === undefined ? pointsOf(serie) : []));
    const compared: (number | null)[] = [];
    this._graphs?.forEach((graph, index) => {
      const serie = config.series[index];
      if (!graph) return;
      const last = serie.show.in_chart ? (values[drawn.indexOf(serie)]?.slice(-1)[0]?.[1] ?? null) : graph.lastState;
      if (serie.show.in_header !== 'raw') this._headerState[index] = last;
      this._legendNow[index] = last;
      if (serie.compare_of !== undefined && !(serie.compare_of in compared)) compared[serie.compare_of] = last;
    });
    this._comparedValues = compared;
    const own = drawn.map((serie, i) =>
      serie.invert ? values[i].map(([x, y, ts]): XYPoint => [x, y === null ? null : -y, ts]) : values[i],
    );
    const points = drawn.map((serie, i) =>
      serie.trend_of === undefined ? own[i] : trendLine(own[drawn.findIndex(({ index }) => index === serie.trend_of)] ?? []),
    );
    // Days and months are Home Assistant's: the browser's date at their start may be the day before
    const serverTime = serverTimeToChartTime(this._hass?.config?.time_zone);
    const times = drawn.map((serie, i) => {
      const days = typeof serie.point_slot === 'string';
      return points[i].map(([, , ts]) => (ts === undefined ? undefined : ((days && serverTime?.(ts)) || this._chartTime(ts))));
    });
    return { points, times };
  }

  // A series whose data_generator names slots, on a category chart (see GraphEntry.slots)
  private _namesSlots(serie: ChartCardSeriesConfig): boolean {
    return !!this._graphs?.[serie.index]?.slots;
  }

  // The modern header's dots stand for a legend
  private _headerDots(): boolean {
    return !!this._config && headerShowsDots(this._config);
  }

  // The series the header shows by their name only, which has no value to show
  private _named(config = this._config): ChartCardSeriesConfig[] {
    return config ? namedInHeader(config, this._graphs) : [];
  }

  private _onlyName(serie: ChartCardSeriesConfig): boolean {
    return this._named().includes(serie);
  }

  // The header the states are drawn with. While a picked period loads, its series don't know their slots yet: as before
  private _statesHeader(config = this._config) {
    if (!this._swap?.picked) this._legendHeader = !!config && headerIsLegend(config, this._graphs);
    return headerForStates(withNames(config?.header, this._legendHeader), this._statesOnTop);
  }

  // The series whose value is drawn in slot `dataPointIndex` of the chart's series `seriesIndex`: an entry, or the
  // series itself
  private _slotSerie(seriesIndex: number, dataPointIndex: number): ChartCardSeriesConfig | undefined {
    const index = this._slotSources?.[seriesIndex]?.[dataPointIndex];
    return index === undefined ? undefined : this._config?.series[index];
  }

  // The names of what the chart hides and shows: its series, a polar area's slices, a treemap's groups (see _inChart)
  private _chartNames(): string[] {
    return this._config ? chartNames(this._config, this._hass, this._category) : [];
  }

  // The values of each series' color_threshold for this update: `80%` follows the series' range over the span,
  // entities and `EVAL:` functions the states of the moment
  private _resolveThresholds(start: Date, end: Date) {
    this._config?.series.forEach((serie, index) => {
      const parsed = this._thresholds[index];
      if (!parsed) return;
      // Over the points in the chart only, not those outside it the y axis fits too. A series with entities: over
      // the values of its entries
      const range = this._graphs?.[index]?.minMaxWithTimestamp(...this._seriesWindow(index, start, end), 0);
      const entries = serie.entities
        ? this._config?.series.flatMap((entry) => (entry.entry_of === index ? [this._graphs?.[entry.index]?.lastState] : []))
        : this._graphs?.[index]?.slots?.map(([, value]) => value);
      const values = entries?.filter((value): value is number => typeof value === 'number');
      const [min, max] = values?.length ? [Math.min(...values), Math.max(...values)] : [range?.min[1], range?.max[1]];
      serie.thresholds = resolveThresholds(
        parsed,
        typeof min === 'number' && typeof max === 'number' ? { min, max } : undefined,
      );
    });
  }

  /*
    Selected range of the brush: at `brush.selection_position`, which it follows while the user leaves it where the
    card put it, otherwise where the user put it (see brushSelection).
  */
  private _computeBrushWindow(min: number, max: number, now: number): [number, number] {
    const span = this._brushSelectionSpan ? this._brushSelectionSpan : this._graphSpan / 4;
    const previousRange = this._brushRange;
    const current = this._brushWindow;
    this._brushRange = [min, max];
    const selection = brushSelection(
      this._config?.brush?.selection_position,
      { min, max },
      now,
      span,
      previousRange && current
        ? {
            current: { min: current[0], max: current[1] },
            last: this._brushLastSelection,
            oldBrush: { min: previousRange[0], max: previousRange[1] },
          }
        : undefined,
    );
    this._brushLastSelection = selection;
    this._brushWindow = [selection.min, selection.max];
    return this._brushWindow;
  }

  private _computeMinMaxPointsAnnotations(start: Date, end: Date, theme: ChartRenderData['theme']): ExtremaMarkPoint[][] {
    const sameDay =
      start.getFullYear() === end.getFullYear() &&
      start.getMonth() === end.getMonth() &&
      start.getDate() === end.getDate();
    let timeOptions: Intl.DateTimeFormatOptions = { timeStyle: 'medium' };
    if (!sameDay) timeOptions.dateStyle = 'medium';
    timeOptions = { ...timeOptions, ...(is12Hour(this._config, this._hass) ? { hour12: true } : { hourCycle: 'h23' }) };
    const timeFormat = Intl.DateTimeFormat(getLang(this._config, this._hass), timeOptions);
    return (
      this._config?.series_in_graph.map((serie, index) => {
        if (!serie.show.extremas) return [];
        const { min, max } = this._graphs?.[serie.index]?.minMaxWithTimestamp(
          ...this._seriesWindow(serie.index, start, end),
          -(this._seriesTimeDelta[serie.index] || 0),
        ) || {
          min: [0, null],
          max: [0, null],
        };
        return extremaAnnotations(
          serie,
          { min, max },
          {
            color: computeColor(this._colors[index], this),
            cardBackground: theme.background,
            haContrast: this._config?.ha_label_contrast,
            plot: this._extremaPlots[index],
            drawnAt: this._drawnAt(serie.index, true, false),
            formatValue: (value) => myFormatNumber(value, this._hass?.locale, serie.float_precision) ?? undefined,
            formatTime: (ts) => timeFormat.format(this._chartTime(ts)),
          },
        );
      }) || []
    );
  }

  private _computeNowAnnotation(start: Date, end: Date, now: Date): ChartRenderData['now'] {
    // Once the arrows of the range_selector moved the chart, now shows only when it is in the window
    const real = Date.now();
    const atNow = this._rangeShift === 0 && !this._rangePeriod;
    const nowShown = atNow || (real >= start.getTime() && real <= end.getTime());
    if (this._config?.now?.show && nowShown && this._evalHass) {
      // `EVAL:` functions get the real time: `now` is in the chart's time zone
      const { label, color } = this._config.now;
      const hass = this._evalHass.hass;
      return {
        x: now.getTime(),
        color: computeColor(evalText(color, hass, 'now', new Date(real)) || 'var(--primary-color)', this),
        label: evalText(label, hass, 'now', new Date(real)),
      };
    }
    return undefined;
  }

  // `hidden`: the positions in `series_in_graph` of the series hidden from the legend, left out of the range
  private _computeYAxisAutoMinMax(start: Date, end: Date, hidden = this._hiddenSeries()): MinMax[] | undefined {
    if (!this._config || !this._yAxisConfig) return undefined;
    this._rangeHiddenSeries = hidden;
    const config = this._config;
    // A bar chart or a radar: the values in its slots. An xy chart: those of its points
    const slots = hasSlotAxis(config.chart_type)
      ? this._category
      : config.chart_type === 'xy'
        ? { data: this._xyPoints.map((points) => points.map(([, y]) => y)) }
        : undefined;
    const valuesOf = (id: number) => slots?.data[config.series_in_graph.findIndex((serie) => serie.index === id)] ?? [];
    const shown: boolean[] = [];
    const ranges = this._yAxisConfig.map((yaxis, yaxisIndex) => {
      const result: MinMax = {};
      if (yaxis.min_type === minmax_type.FIXED) result.min = yaxis.min as number;
      if (yaxis.max_type === minmax_type.FIXED) result.max = yaxis.max as number;
      const series = this._config ? axisSeries(this._config, yaxis, hidden) : [];
      shown[yaxisIndex] = series.length > 0;
      // a plain `auto` bound is left to ECharts, which rounds it to a nice value, unless the card rounds it itself
      const nice = !!yaxis.force_nice_scale;
      const computeMin =
        yaxis.min_type !== minmax_type.FIXED &&
        (yaxis.min_type !== minmax_type.AUTO || yaxis.align_to !== undefined || nice);
      const computeMax =
        yaxis.max_type !== minmax_type.FIXED &&
        (yaxis.max_type !== minmax_type.AUTO || yaxis.align_to !== undefined || nice);
      if (!computeMin && !computeMax) return result;
      const minMax = series.map(({ index: id }) => {
        // Each state has its label on the axis, also those the chart doesn't show (RomRider/apexcharts-card#1386)
        const lMinMax = slots
          ? valueSeries(config, [config.series[id]]).reduce(
              (all, value) => withStateRange(all, value.state_map, this._drawnOf(value.index)),
              categoryRange(valuesOf(id), config.series[id].invert, config.series[id].type === 'column'),
            )
          : withStateRange(
              this._graphs?.[id]?.minMaxWithTimestampForYAxis(...this._seriesWindow(id, start, end)),
              config.series[id].state_map,
              this._drawnOf(id),
            );
        if (!lMinMax) return undefined;
        if (this._config?.series[id].invert) {
          const cmin = lMinMax.min[1];
          const cmax = lMinMax.max[1];
          if (cmin !== null) {
            lMinMax.max[1] = -cmin;
          }
          if (cmax !== null) {
            lMinMax.min[1] = -cmax;
          }
        }
        return lMinMax;
      });
      let min: number | null = null;
      let max: number | null = null;
      minMax.forEach((elt) => {
        if (!elt) return;
        if (min === undefined || min === null) {
          min = elt.min[1];
        } else if (elt.min[1] !== null && min > elt.min[1]) {
          min = elt.min[1];
        }
        if (max === undefined || max === null) {
          max = elt.max[1];
        } else if (elt.max[1] !== null && max < elt.max[1]) {
          max = elt.max[1];
        }
      });
      if (this._config?.stacked) {
        // Stacked series are drawn on top of each other: make room for the whole stack
        const stacked = stackedMinMax(
          series.flatMap((serie) => {
            // The lines of a bar chart aren't stacked
            if (slots) {
              const data = valuesOf(serie.index).map((value, slot): EntityCachePoints[number] => [slot, value]);
              return serie.type === 'column' ? [{ data, group: barGroup(config, serie) }] : [];
            }
            const history = this._graphs?.[serie.index]?.history;
            if (!history) return [];
            const [from, to] = this._seriesWindow(serie.index, start, end);
            const points = stackedPoints(serie, history, from, to, 0, this._drawnAt(serie.index, false));
            return [{ ...points, group: stackName(serie, serie.type === 'column' ? 'bar' : 'line') }];
          }),
        );
        if (stacked) {
          min = min === null ? stacked.min : Math.min(min, stacked.min);
          max = max === null ? stacked.max : Math.max(max, stacked.max);
        }
      }
      if (yaxis.align_to !== undefined) {
        if (min !== null && yaxis.min_type !== minmax_type.FIXED) {
          if (min % yaxis.align_to !== 0) {
            min = min >= 0 ? min - (min % yaxis.align_to) : -(yaxis.align_to + (min % yaxis.align_to) - min);
          }
        }
        if (max !== null && yaxis.max_type !== minmax_type.FIXED) {
          if (max % yaxis.align_to !== 0) {
            max = max >= 0 ? yaxis.align_to - (max % yaxis.align_to) + max : max - (max % yaxis.align_to);
          }
        }
      }
      if (min !== null && computeMin) {
        result.min = applyYAxisBound(true, min, yAxisBound(yaxis, true));
      }
      if (max !== null && computeMax) {
        result.max = applyYAxisBound(false, max, yAxisBound(yaxis, false));
      }
      return result;
    });
    return niceYAxisRanges(this._yAxisConfig, ranges, shown);
  }

  /*
    chart_type: timeline: one row per series shown in the chart, one bar per state, and the
    current state of each series for the header.
  */
  private _timelineSeries(start: Date, end: Date, now: Date, names: string[]): TimelineRowData[] {
    const config = this._config;
    if (!config) return [];
    const colors = new StateColors(
      config.color_list || DEFAULT_COLORS,
      config.series.map((serie) => serie.state_map),
    );
    const chartStart = this._chartTime(start.getTime());
    const chartEnd = this._chartTime(end.getTime());
    const chartNow = this._chartTime(now.getTime());
    const viewNow = this._viewNow(now.getTime());
    const rows: TimelineRow[] = [];
    const headerText: ({ label: string; color: string } | null)[] = [];
    this._graphs?.forEach((graph, index) => {
      const serie = config.series[index];
      if (!graph) return;
      const states = offsetData(graph.states, this._drawnAt(index));
      const format = this._stateFormatter(serie);
      const row: TimelineRow = { name: '', segments: [], stateMap: serie.state_map, format };
      if (states.length > 0) {
        const rowEnd = timelineRowEnd(serie.extend_to, states[states.length - 1][0], chartNow, chartEnd);
        row.segments = toSegments(states, chartStart, rowEnd);
      }
      const source = serie.show.in_header;
      const entity = this._hass?.states[serie.entity];
      const current = timelineHeaderState(
        source,
        graph.states,
        viewNow + (this._seriesOffset[index] || 0),
        serie.attribute ? entity?.attributes[serie.attribute] : entity?.state,
      );
      // The entity's own state is not the transform's result
      const headerFormat = source === 'raw' ? this._stateFormatter({ ...serie, transform: undefined }) : format;
      // Colors are given in row order, so that a state gets the same color in the header and the chart
      const colorOf = (state: string) => computeColor(colors.color(state, serie.state_map), this);
      if (serie.show.in_chart) {
        row.name = names[rows.length] ?? '';
        rows.push(row);
      }
      headerText[index] =
        current === null ? null : { label: stateLabel(current, serie.state_map, headerFormat), color: colorOf(current) };
    });
    this._headerText = headerText;
    return timelineSeries(
      rows,
      colors,
      (color) => computeColor(color, this),
      computeColor('var(--primary-text-color)', this),
      config.ha_label_contrast,
    );
  }

  // Home Assistant's own text for a state of the series' entity or attribute ("Open" for a door's "on")
  private _stateFormatter(serie: ChartCardSeriesConfig): ((state: string) => string) | undefined {
    // With a transform, the states are the transform's results, not the entity's: shown as they are
    if (serie.transform) return undefined;
    return stateFormatter(this._hass, serie.entity, serie.attribute);
  }

  // `own`: that of a slice
  private _computeHeaderStateColor(
    serie: ChartCardSeriesConfig,
    value: number | null,
    own = this._headerColors[serie.index],
  ): string {
    let color = '';
    if (this._config?.header?.colorize_states) {
      if (
        serie.show.header_color_threshold &&
        serie.thresholds &&
        serie.thresholds.length > 0 &&
        value !== null
      ) {
        color = headerThresholdColor(serie, value, own, this) || '';
      } else {
        // The color is used as-is here: when it is a CSS variable, the browser resolves it itself, and computeColor()
        // reads those variables from this very element, so the chart and the header always match.
        return own ? `color: ${own};` : '';
      }
    }
    return color ? `color: ${color};` : '';
  }

  private _computeLastState(value: number | null, index: number): string | number | null {
    if (value === null) return value;
    return myFormatNumber(value, this._hass?.locale, this._config?.series[index].float_precision);
  }

  /*
    Where the x-axis starts and ends: at the first and last columns when every serie is grouped or from statistics (see
    groupedAxis). With `aligned: false`, the start of the last group_by bucket whatever its align, which is where column
    padding stops.
  */
  private _chartAxis(start: Date, end: Date, aligned = true): { min: number; max: number } {
    const loaded = (serie: ChartCardSeriesConfig) => this._graphs?.[serie.index]?.statisticsPeriod;
    const ends = (serie: ChartCardSeriesConfig): [number | undefined, number | undefined] => {
      const [from, to] = this._seriesWindow(serie.index, start, end);
      const drawnAt = this._drawnAt(serie.index);
      const [first, last] = statisticsEnds(from, to, loaded(serie), serie.statistics?.align, this._hass?.config.time_zone);
      return [drawnAt(first), drawnAt(last)];
    };
    // In chart time, which the browser's time zone shows: calendar durations are counted there.
    const max = this._chartTime(end.getTime());
    const min = timeAxisMin(max, this._graphSpanDuration);
    return groupedAxis(min, max, chartBuckets(this._config?.series_in_graph || [], aligned, loaded, ends));
  }

  /**
   * The time range the chart shows now. Also sets how far each series `offset` moves it (_seriesOffset) and
   * where that series stops (_seriesOffsetEnd): a calendar offset (`-1month`) moves it by the length of the
   * months before its start, and stops at the end of that month.
   */
  private _getSpanDates(): { start: Date; end: Date } {
    const timezone = isUsingServerTimezone(this._hass) ? this._hass?.config.time_zone : undefined;
    const { start, end } = spanDates(
      this._viewNow(),
      this._graphSpanDuration,
      this._config?.span,
      this._offset,
      timezone,
      firstWeekday(this._hass?.locale),
    );
    this._seriesOffsetDuration.forEach((offset, index) => {
      if (!offset) return;
      const window = offsetWindow(start.getTime(), end.getTime(), offset, timezone);
      this._seriesOffset[index] = window.shift;
      this._seriesOffsetEnd[index] = window.end;
    });
    return { start, end };
  }

  private _handleAction(
    ev: CustomEvent<ActionHandlerDetail | undefined>,
    actions: ActionsConfig | undefined,
    entity: string,
    chartName?: string,
    index?: number,
  ) {
    const action = ev.detail?.action;
    if (!this._hass || (action !== 'tap' && action !== 'hold' && action !== 'double_tap')) return;
    // The card's own actions: `toggle-series` hides the series in the chart, or shows it again; `isolate-series`
    // shows only that series, or every series again, and so does `toggle-series` with Ctrl or Cmd, as in the legend
    const set = gestureAction(actions, action)?.action;
    const own = set === TOGGLE_SERIES && ev.detail?.modifier ? ISOLATE_SERIES : set;
    if (own === TOGGLE_SERIES || own === ISOLATE_SERIES || own === SHOW_SERIES || own === HIDE_SERIES) {
      if (chartName !== undefined) {
        // The series' compared periods go with it
        const compared = this._comparedInChart(index);
        if (own === TOGGLE_SERIES) this._toggleSeries(chartName, compared);
        else if (own === ISOLATE_SERIES) this._isolateSeries(chartName, compared);
        else this._setSeriesHidden([chartName, ...compared], own === HIDE_SERIES);
      }
      return;
    }
    fireEvent(this, 'hass-action', { config: { ...actions, entity }, action });
  }

  private _handleTitleAction(ev: CustomEvent<ActionHandlerDetail | undefined>) {
    const action = ev.detail?.action;
    if (!this._hass || (action !== 'tap' && action !== 'hold' && action !== 'double_tap')) return;
    fireEvent(this, 'hass-action', { config: { ...this._config?.header?.title_actions }, action });
  }

  public getCardSize(): number {
    return 3;
  }

  public getGridOptions() {
    const raw = this._rawConfig;
    const config = raw && withCardDefaults(raw);
    // The entries of a series, in the header in its place, and the names of series
    const series = raw?.series ? xySeries({ ...raw, series: entrySeries(raw) }) : [];
    const shown = { ...config, series: series as ChartCardSeriesConfig[] } as ChartCardConfig;
    const named = config ? namedInHeader(shown) : [];
    const inHeader = series.filter(
      (serie) => serie.show?.in_header !== false && (!hasSlots(serie) || named.includes(serie as ChartCardSeriesConfig)),
    );
    // With the slices of a cycle, at most 12, the 6 rows a card has by default: a longer list scrolls. shortcut: those a
    // data_generator names, only known once it has run, count as one
    const cycles = series.flatMap((serie) => (serie.show?.in_header === false ? [] : (cycleOf(serie) ?? [])));
    const slices = () => Math.min(12, cycles.reduce((count, cycle) => count + slotCount(cycle), inHeader.length));
    const states = config && slicesInHeader(shown) ? slices() : inHeader.length;
    // The legend of the classic and minimal layouts: a timeline names its series beside their rows
    const inLegend =
      // Nor a treemap, whose tiles have their names, or a heatmap, whose rows do
      ['timeline', 'treemap', 'heatmap'].includes(raw?.chart_type ?? '')
        ? []
        : (raw?.series?.filter((serie) => serie.show?.in_chart !== false && serie.show?.in_legend !== false) ?? []);
    return sectionGridOptions(
      raw?.section_mode,
      !!raw && isRangeBar(raw),
      raw?.header,
      !!raw?.series?.some((serie) => serie.show?.in_brush),
      config &&
        contentMinRows(
          withNames(config.header, headerIsLegend(shown)),
          states,
          this._placedRange(config.header, isRangeBar(raw), !!raw.sync?.follow),
          {
            stats: inHeader.some((serie) => !hasSlots(serie) && serie.show?.header_stats?.length),
            narrow: ((raw?.grid_options as { columns?: unknown } | undefined)?.columns as number) <= 6,
            layout: config.layout,
            legend: inLegend.length,
            brush: raw.series?.some((serie) => serie.show?.in_brush) ? brushPixels(raw.brush) : 0,
            colors: config.chart_type === 'heatmap' && config.layout !== 'minimal' && [config.echarts_config?.visualMap].flat()[0]?.show !== false,
            title: config.chart_type === 'xy' && config.layout !== 'minimal',
          },
        ),
      raw && cardRows(raw, isRangeBar(raw)),
    );
  }

  // Home Assistant's layout for the card: `grid` in a section, given after the config
  public set layout(layout: string | undefined) {
    if (layout === this._layout) return;
    this._layout = layout;
    if (this._givenConfig && this._rawConfig?.section_mode === undefined) this.setConfig(this._givenConfig);
  }

  public get layout() {
    return this._layout;
  }

  // The card the card picker adds (stub-config.ts)
  static getStubConfig(hass: HomeAssistant, entities: string[], entitiesFallback: string[]) {
    return stubConfig(hass, entities, entitiesFallback);
  }

  // The visual editor (editor.ts)
  static getConfigElement() {
    return document.createElement(`${CARD_ELEMENT}-editor`);
  }
}

defineElement(CARD_ELEMENT, ChartsCard);

// Configure the preview in the Lovelace card picker
window.customCards = window.customCards || [];
window.customCards.push({
  type: CARD_ELEMENT,
  name: 'ECharts Card',
  preview: true,
  description: 'A graph card based on Apache ECharts',
  getEntitySuggestion,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function checkNoApexConfig(config: any) {
  const where: string[] = [];
  if (config?.apex_config !== undefined) where.push('apex_config');
  if (config?.brush?.apex_config !== undefined) where.push('brush.apex_config');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  config?.yaxis?.forEach?.((yaxis: any, index: number) => {
    if (yaxis?.apex_config !== undefined) where.push(`yaxis[${index}].apex_config`);
  });
  if (where.length) {
    throw new Error(
      `${where.join(
        ', ',
      )}: echarts-card uses Apache ECharts instead of ApexCharts and 'apex_config' is not supported. ` +
        `Use 'echarts_config' with ECharts options instead (https://echarts.apache.org/en/option.html).`,
    );
  }
}
