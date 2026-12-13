import { LitElement, html, noChange, TemplateResult, PropertyValues, CSSResultGroup } from 'lit';
import { property, customElement } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { ClassInfo, classMap } from 'lit/directives/class-map.js';
import {
  ChartCardConfig,
  ChartCardSeriesConfig,
  ChartCardYAxis,
  EntityCachePoints,
  HistoryPoint,
  minmax_type,
  RangePoint,
  CandlePoint,
  YAxisBound,
  ActionHandlerDetail,
} from './types/types';
import { forwardHaptic, HomeAssistant } from 'custom-card-helpers';
import { historyCache } from './data/history-cache';
import { stateOnRight, statesAlignClass, statesPosition, tableStatColumns } from './header/header-states';
import * as pjson from '../package.json';
import { computeColor, computeColors } from './series/color';
import {
  computeName,
  computeTextColor,
  computeUom,
  formatDate,
  getLang,
  getPercentFromValue,
  is12Hour,
  log,
  myFormatNumber,
  offsetData,
  invertData,
  prettyPrintTime,
  validateInterval,
  validateOffset,
  getLovelace,
  isUsingServerTimezone,
  serverTimeToChartTime,
  seriesShowWithDefaults,
} from './utils/utils';
import echarts, { ECharts } from './card/echarts';
import { stylesCard } from './card/styles';
import { HassEntityState } from 'home-assistant-js-websocket';
import {
  BRUSH_HEIGHT,
  buildChartOption,
  ChartRenderData,
  DEFAULT_ASPECT_RATIO,
  evalConfig,
  fadedYAxes,
  getLegendItems,
  getSeriesNames,
  hoveredPoints,
  LegendItem,
  MinMax,
  stackName,
  timelineHeight,
  TimelineRowData,
  zoomable,
} from './layouts/chart-options';
import { evalString, evalText, isCode, liveHass, TrackedHass, trackedEntityChanged, usesEval } from './data/eval-hass';
import { hasCode, resolveCode } from './data/code-config';
import { historyState, legendStates, rawState } from './series/series-state';
import { missedUpdates, sameWindow } from './data/kept-data';
import { nextUpdate } from './data/next-update';
import { CardKey, formatOffset, localize } from './i18n/localize';
import { entityNameFormatterChanged, withSeriesName } from './series/entity-name';
import { getEntitySuggestion } from './editor/entity-suggestion';
import { fireEvent } from './card/fire-event';
import { extremaLabelOffsets, extremaOnLowSide, extremaPlot, ExtremaPlot } from './series/extremas';
import GraphEntry from './data/graphEntry';
import {
  headerActions,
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
  RangePreset,
  rangeControls,
  rangeLabel,
  rangeNow,
  RangeSelector,
  rangeStep,
} from './interaction/range-selector';
import {
  autoSampling,
  CalendarFields,
  calendarFields,
  CalendarPeriod,
  calendarPeriod,
  calendarPreset,
  presetWindow,
  samplingOptions,
  syncedPeriod,
} from './interaction/range-calendar';
import { joinSync, syncSend, SyncMember, SyncWindow } from './interaction/sync';
import { invertRange, rangeAreaConfigError } from './series/range-area';
import { candlestickConfigError, invertCandles } from './series/candlestick';
import { applyYAxisBound, axisSeries, parseYAxisBound, stackedMinMax, stackedPoints, yAxisBound } from './series/yaxis';
import { chartBuckets, columnBucketDuration, padColumnBuckets } from './data/column-buckets';
import { alignBuckets, groupedChartEnd } from './data/bucket-align';
import { addDuration, Duration, offsetPointTime, offsetWindow, parseDuration, parseOffset } from './data/duration';
import { sectionGridOptions, sectionMode } from './card/section-mode';
import { checkRangeBar, isRangeBar } from './series/range-bar';
import { compareChange, compareConfigError, compareSeries } from './data/compare';
import { checkEnergyDate, energyCollectionKey, energyConfig, EnergyState, EnergyWindow, energyWindow } from './data/energy-date';
import './editor/editor';
import { stubConfig } from './card/stub-config';
import { withCardDefaults } from './card/card-defaults';
import { onlyHeaderChanged } from './card/header-change';
import { headerIsLegend } from './layouts/modern';
import { gestureAction, ISOLATE_SERIES, TOGGLE_SERIES } from './series/series-toggle';
import { CHANGE_STATS, headerStats, statColor, statLines, statName, statsConfigError, statSymbol } from './header/header-stats';
import { spanDates } from './data/span';
import { createCheckers } from 'ts-interface-checker';
import { validateTooltipDateFormat } from './interaction/tooltip-date-format';
import { timeAxisMin } from './data/time-axis';
import { downsampleRenderData, downsampleThreshold } from './data/downsample';
import { mergeConfigTemplates, mergeDeepConfig, removeNullTooltipDateFormat } from './card/config-templates';
import {
  ActionConfig,
  ActionsConfig,
  ChartCardExternalConfig,
  ChartCardSeriesExternalConfig,
  ChartCardSeriesShowConfigExt,
  StatisticsPeriod,
} from './types/types-config';
import exportedTypeSuite from './types/types-config-ti';
import {
  stateLabel,
  StateColors,
  timelineConfigError,
  timelineRowEnd,
  timelineSeries,
  TimelineRow,
  toSegments,
} from './series/timeline';
import { DEFAULT_FILL_RAW, DEFAULT_UPDATE_DELAY, NO_VALUE, TIMESERIES_TYPES } from './card/const';
import {
  DEFAULT_COLORS,
  DEFAULT_DURATION,
  DEFAULT_FUNC,
  DEFAULT_GROUP_BY_FILL,
  DEFAULT_GRAPH_SPAN,
  DEFAULT_SERIE_TYPE,
  HOUR_24,
} from './card/const';
import { TinyColor } from '@ctrl/tinycolor';
import { actionHandler, hideHoldIndicator, showHoldIndicator } from './card/action-handler-directive';
import { touchGesture } from './interaction/touch-gesture';
import { zoomConfigError, zoomOn } from './interaction/zoom';
import { timeTooltipOn, tooltipGap } from './interaction/time-tooltip';
import { headerThresholdColor, ParsedThreshold, parseThresholds, resolveThresholds } from './series/color-threshold';

/* eslint no-console: 0 */
console.info(
  `%c ECHARTS-CARD %c v${pjson.version} `,
  'color: orange; font-weight: bold; background: black',
  'color: white; font-weight: bold; background: dimgray',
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

// Whether a tap, hold or double tap does something
function hasAction(action: ActionConfig | undefined): boolean {
  return !!action?.action && action.action !== 'none';
}

// The lowest and highest value of the history of a series, without its gaps (empty without values)
function historyMinMax(graph: GraphEntry | undefined): MinMax {
  let min = Infinity;
  let max = -Infinity;
  // A loop, not Math.min(...array): spreading a large history overflows the call stack
  for (const [, value] of graph?.history || []) {
    if (value === null) continue;
    if (value < min) min = value;
    if (value > max) max = value;
  }
  return min <= max ? { min, max } : {};
}


// Purges the history cache as the card loads; the series wait for it before reading the cache
historyCache();

// `EVAL:` is deprecated: said once per page, not on each edit of the config
let evalWarned = false;

@customElement('echarts-card')
// eslint-disable-next-line @typescript-eslint/no-unused-vars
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

  private _interval?: number;

  private _intervalTimeout?: ReturnType<typeof setInterval>;
  private _intervalLength?: number;

  // The update waiting for update_delay: it goes on when the chart is built again
  private _delayTimeout?: ReturnType<typeof setTimeout>;

  // The chart was replaced while its data loaded: the new one takes that data once it is there
  private _loadRuns = false;

  // The states when the data was last loaded
  private _loadedStates?: HomeAssistant['states'];

  private _colors: string[] = [];

  private _brushColors: string[] = [];

  private _headerColors: string[] = [];

  private _graphSpan: number = HOUR_24;

  // graph_span, which can follow the calendar (`1month`); _graphSpan is its fixed length
  private _graphSpanDuration: Duration = { ms: HOUR_24 };

  private _offset: Duration | undefined = undefined;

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

  private _updateDelay: number = DEFAULT_UPDATE_DELAY;

  private _brushSelectionSpan = 0;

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

  private _lastSpan?: { start: Date; end: Date };

  // Set when the user shows times in the server's time zone: see serverTimeToChartTime.
  private _toChartTime?: (ts: number) => number;

  @property({ attribute: false }) _lastUpdated: Date = new Date();

  @property({ type: Boolean }) private _warning = false;
  // `[[[ ]]]` code in the config (see code-config.ts): a config waiting for hass to run it, the entities it read,
  // and its mistake, shown in the card
  private _waitingConfig?: ChartCardExternalConfig;
  private _codeRead = new Set<string>();
  @property() private _codeError?: string;

  // The config last applied, its code run but before the card filled it in, as JSON
  private _appliedConfig?: string;

  @property({ attribute: false }) private _legendItems: LegendItem[] = [];

  // selection state of the series in the legend (name => visible)
  @property({ attribute: false }) private _legendSelected: Record<string, boolean> = {};

  // `zoom`: the time window zoomed into (undefined when not zoomed), and the selection being drawn, in px of #graph
  @property({ attribute: false }) private _zoomWindow?: [number, number];
  @property({ attribute: false }) private _zoomSelection?: { from: number; to: number };
  private _zoomBound = new WeakSet<HTMLElement>();
  private _hoverBound = new WeakSet<HTMLElement>();

  // `sync`: what the other cards of the group tell this one (see sync.ts)
  private _leaveSync?: () => void;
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
        if (!this._showRange(preset, syncedPeriod(window), window?.sampling)) return;
        this._showPicked(shown);
      }
      if (this._rangeSelector?.navigation && shift !== this._rangeShift) this._moveRange(shift - this._rangeShift);
    },
    zoom: (window) => this._zoomTo(window ? [window.min, window.max] : undefined, false),
  };

  // `show.header_stats` of each series, in the order it asks for them, computed at each update
  private _headerStats: (number | null)[][] = [];
  // `compare`: the change of each series' header value, see _compareChangesAt
  private _compareChanges: (number | null)[] = [];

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
  // The preset's `skip`: its code, and the function it gives
  private _rangeSkipCode?: string;
  private _rangeSkip?: (start: Date, end: Date, hass: HomeAssistant) => unknown;
  // The period picked in the calendar's pop-up (not for presets nor ranges), and the sampling picked there
  private _rangePeriod?: CalendarPeriod;
  private _rangeSampling?: StatisticsPeriod;
  // How many previous periods the range_selector's compare control compares the series with
  @property({ attribute: false }) private _rangeCompare?: number;
  // The calendar's pop-up while it is open: its fields, the range picked in its list, and the sampling picked
  @property({ attribute: false }) private _calendarDraft?: {
    fields: CalendarFields;
    range?: string;
    sampling?: StatisticsPeriod;
  };

  // The chart must load its data again after the update that runs: the arrows moved it meanwhile
  private _rerunUpdate = false;

  // An entity changed state while an update ran: update again once it is over
  private _stateChanged = false;

  // The y axis of each series in the chart (by position in series_in_graph) and the plot area, as last drawn:
  // the extrema labels go below the line only where they fit above the x axis
  private _extremaPlots: (ExtremaPlot | undefined)[] = [];

  public connectedCallback() {
    super.connectedCallback();
    if (this._config && this._hass && !this._loaded) {
      this._initialLoad();
    } else if (this._config && this._hass && this._chart && !this._config.update_interval) {
      window.requestAnimationFrame(() => {
        this._updateOnInterval();
      });
    }
    if (this._chart) {
      this._observeResize();
    }
    if (this._sourceHass) this._followEnergy(this._sourceHass);
    if (this._config?.update_interval) {
      window.requestAnimationFrame(() => {
        this._updateOnInterval();
      });
    }
    this._restartInterval();
  }

  disconnectedCallback() {
    this._stopInterval();
    this._energyUnsub?.();
    this._energyUnsub = undefined;
    this._energyKey = undefined;
    this._updating = false;
    // ECharts keeps every chart in a global registry until it is disposed, so a chart left alive here keeps the
    // whole card in memory after HA discards it (dashboard save or navigation). connectedCallback rebuilds it
    // through _initialLoad().
    this._destroyCharts();
    super.disconnectedCallback();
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
    if (this._swap || this._drawLoaded) {
      // Once the chart being built is drawn
      this._stateChanged = true;
    } else if (!this._updating && this._hass && !this._rangeEnded()) {
      this._updating = true;
      this._updateData();
    }
  }

  // During a swap, the header and the chart stay those of the previous config. Not while the calendar's pop-up is open:
  // it would be empty
  protected shouldUpdate(): boolean {
    return !this._swap || this._swap.picked || !!this._calendarDraft;
  }

  protected updated(changedProperties: PropertyValues) {
    super.updated(changedProperties);
    if (this._config && this._hass && this.isConnected && !this._loaded) {
      this._initialLoad();
    }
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

  public set hass(hass: HomeAssistant) {
    const previousStates = this._hass?.states;
    // A rename of an entity, device or area changes the names, not the states
    const namesChanged = entityNameFormatterChanged(this._sourceHass, hass);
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
        const resolved = resolveCode(this._prepareConfig(this._givenConfig), () => this._hass);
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
    if (hass) this._followEnergy(hass);
    if (!this._config || !this._graphs || !hass) return;
    this._lookUpStatistics(hass);
    hass = withStatisticEntities(hass, this._statisticEntities);
    this._hass = hass;

    this._graphs.map((graph) => {
      if (graph) graph.hass = hass;
    });

    let updated = namesChanged;
    let rawHeaderStatesUpdated = false;
    this._config.series.forEach((serie, index) => {
      const entityState = (hass && hass.states[serie.entity]) || undefined;
      if (!entityState) {
        this._entities[index] = entityState;
      } else if (
        this._entities[index] !== entityState ||
        // The band of a range follows the states of its edges
        [serie.range?.low?.entity, serie.range?.high?.entity].some(
          (edge) => edge && previousStates?.[edge] !== hass.states[edge],
        )
      ) {
        this._entities[index] = entityState;
        updated = true;
        if (serie.show.in_header === 'raw') {
          this._headerState[index] = rawState(entityState, serie.attribute, serie.float_precision);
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
    if (updated) {
      this._entities = [...this._entities];
      if (this._config.update_interval) {
        // The interval updates the data
      } else if (this._updating) {
        // The update that runs may have fetched the history before this change
        this._stateChanged = true;
      } else if (!this._dataLoaded) {
        this._firstDataLoad();
      } else if (!this._rangeEnded()) {
        this._updateAfterDelay();
      }
    }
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
    }
  }

  // Looks up the statistics that series read without an entity, then shows them like entities
  private _lookUpStatistics(hass: HomeAssistant): void {
    if (!this._config) return;
    const ids = statisticIdsToLookUp(this._config.series, hass.states, this._statisticEntities).filter(
      (id) => !this._statisticLookups.has(id),
    );
    if (ids.length === 0) return;
    ids.forEach((id) => this._statisticLookups.add(id));
    this._statisticLookup = lookUpStatistics(hass, ids).then((found) => {
      ids.forEach((id) => this._statisticLookups.delete(id));
      this._statisticEntities = { ...this._statisticEntities, ...found };
      if (this.isConnected) this._restartInterval();
      if (this._sourceHass) this.hass = this._sourceHass;
      this.requestUpdate();
    });
  }

  // The `EVAL:` code read an entity that changed: draw the chart again, so that its formatters run again, after
  // an update of the data when a y-axis `min` or `max` depends on the states. Not during an update: after it.
  private _refreshForEval(refresh: 'redraw' | 'update') {
    if (!this._chart) return;
    if (this._updating) {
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
    this._waitingConfig = undefined;
    this._codeError = undefined;
    this._codeRead = new Set();
    const before = this._appliedConfig;
    this._appliedConfig = undefined;
    const shown = this._shownData();
    let keepData = false;
    try {
      let configDup = this._prepareConfig(config);
      if (!evalWarned && usesEval(configDup)) {
        evalWarned = true;
        console.warn('echarts-card: `EVAL:` is deprecated, use `[[[ ]]]` like button-card instead');
      }
      const code = hasCode(configDup);
      // Its `[[[ ]]]` code may read the states: the config waits for them
      if (code && !this._hass) {
        this._waitingConfig = config;
        return;
      }
      if (code) {
        const resolved = resolveCode(configDup, () => this._hass);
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
      if (previous && this._config && onlyHeaderChanged(previous, resolved)) {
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
        ? 0
        : this._rangeCompare !== undefined && this._rangeCompare <= compare.max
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
            shown.calendar && this._rangePeriod ? calendarPreset(shown, this._rangePeriod) : shown,
            this._rangeSampling,
          );
        }
      } else {
        this._rangePreset = undefined;
        const energy = configDup.energy_date_selection ? this._energyWindow : undefined;
        // _applyConfig fills in the defaults: the raw config keeps the buckets left to the energy picker unset
        if (configDup.energy_date_selection) this._applyConfig(energyConfig(configDup, energy, this._timezone()));
        else this._applyConfig(configDup);
        this._rangePeriod = energy?.period;
      }
      this._givenConfig = config;
      this._appliedConfig = resolvedConfig;
      // What the main card of the group shows, which joinSync would give again only once the chart is built
      const followed = this._followed;
      if (followed && configDup.sync?.follow && configDup.sync.group === followed.group) {
        this._applyFollowed(followed.value);
      }
      // Stays where the arrows moved it, unless their steps changed
      const next = { period: this._rangePeriod, preset: this._rangePreset, shift: shown.shift };
      if (
        sameWindow(
          { ...shown, range_selector: previous?.range_selector },
          { ...next, range_selector: resolved.range_selector },
        )
      ) {
        this._rangeShift = shown.shift;
        keepData = this._keepLoaded(shown);
      }
    } catch (e) {
      // Shows the mistake, not the card as it was
      if (this._swap) this._updating = false;
      this._endSwap();
      throw new Error(`echarts-card v${pjson.version}: ${e instanceof Error ? e.message : e}`);
    }
    // Statistics without an entity are looked up again: one may have been imported since. Not when they have data: the
    // card is empty during the look-up
    if (!keepData) {
      this._statisticEntities = {};
      this._statisticLookups.clear();
    }
    this._showNew(shown, keepData, false);
  }

  // Another preset, period or comparison, picked here or in the sync group, or the energy dates
  private _showPicked(shown: ReturnType<ChartsCard['_shownData']>) {
    const next = { period: this._rangePeriod, preset: this._rangePreset, shift: this._rangeShift };
    this._showNew(shown, sameWindow(shown, next) && this._keepLoaded(shown), true);
  }

  // Shows the new config: at once when the data is there, else the old chart stays until it is
  private _showNew(shown: ReturnType<ChartsCard['_shownData']>, keepData: boolean, picked: boolean) {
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
      do {
        // Moved by the arrows, the series that have their data need the one of the new window too
        moved = this._rerunUpdate;
        this._rerunUpdate = false;
        const { start, end } = this._getSpanDates();
        await this._loadSeries(start, end, Date.now(), !moved);
      } while (this._swap === swap && this._rerunUpdate);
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
        [serie.entity, serie.range?.low?.entity, serie.range?.high?.entity].filter((id): id is string => !!id),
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

  // `once`: only the series that have no data yet
  private _loadSeries(start: Date, end: Date, now: number, once = false) {
    this._loadedStates = this._sourceHass?.states;
    // The cache only keeps the history up to now: not for a window the arrows moved
    const caching = getLovelace()?.editMode === true || this._viewNow(now) !== now ? false : !!this._config?.cache;
    return Promise.all(
      (this._graphs ?? []).map((graph, index) => {
        if (!graph) return undefined;
        graph.cache = caching;
        const [from, to] = this._seriesWindow(index, start, end).map((ts) => new Date(ts));
        return once ? graph.loadOnce(from, to) : graph._updateHistory(from, to);
      }),
    );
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
      compareChanges: this._compareChanges,
      legendNow: this._legendNow,
    };
  }

  // After a new config that shows the same window: the series whose data options are the same as before keep their
  // data. Whether they all have it: the chart can be drawn at once.
  private _keepLoaded(shown: ReturnType<ChartsCard['_shownData']>): boolean {
    this._graphs = this._graphs?.map((graph, index) => {
      const previous = shown.graphs?.[index];
      return graph && previous?.dataKey === graph.dataKey ? previous : graph;
    });
    if (!this._allLoaded()) return false;
    this._headerState = shown.headerState;
    this._headerText = shown.headerText;
    this._headerStats = shown.headerStats;
    this._compareChanges = shown.compareChanges;
    this._legendNow = shown.legendNow;
    return true;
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
    if (configDup.all_series_config) {
      configDup.series.forEach((serie, index) => {
        const allDup = JSON.parse(JSON.stringify(configDup.all_series_config));
        configDup.series[index] = withSeriesName(
          mergeDeepConfig(allDup, serie) as ChartCardSeriesExternalConfig,
          serie,
        );
      });
    }
    const compareError = compareConfigError(configDup);
    if (compareError) throw new Error(compareError);
    // A new object: the series of the card's own config stay without the copies
    configDup = { ...configDup, series: compareSeries(configDup) };
    const timelineError = timelineConfigError(configDup);
    if (timelineError) throw new Error(timelineError);
    const rangeAreaError = rangeAreaConfigError(configDup);
    if (rangeAreaError) throw new Error(rangeAreaError);
    const candlestickError = candlestickConfigError(configDup);
    if (candlestickError) throw new Error(candlestickError);
    const statsError = statsConfigError(configDup);
    if (statsError) throw new Error(statsError);
    const zoomError = zoomConfigError(configDup);
    if (zoomError) throw new Error(zoomError);
    // checked before the state of the card is reset. Only used by the timeseries charts, but checked for all, eg.
    // when it comes from a template
    validateTooltipDateFormat(configDup.tooltip_date_format);
    const timeseries = TIMESERIES_TYPES.includes(configDup.chart_type) || configDup.chart_type === 'timeline';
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
    this._updateDelay = DEFAULT_UPDATE_DELAY;
    this._headerColors = [];
    this._headerState = [];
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
    if (configDup.update_delay) {
      this._updateDelay = validateInterval(configDup.update_delay, `update_delay`);
    }

    // The defaults of 4.0.0: the modern layout, and the header with the colored states (see card-defaults.ts)
    const config = withCardDefaults(configDup);
    // In a sections view, the card fills its cell unless `section_mode: false`
    config.section_mode = sectionMode(configDup.section_mode, this._layout);
    this._config = config;

    const defColors = this._config?.color_list || DEFAULT_COLORS;
    this._colors = [];
    this._brushColors = [];
    if (this._config) {
      this._graphs = this._config.series.map((serie, index) => {
        serie.index = index;
        serie.ignore_history = !!(
          this._config?.chart_type &&
          ['donut', 'pie', 'radialBar'].includes(this._config?.chart_type) &&
          (!serie.group_by || serie.group_by?.func === 'raw') &&
          !serie.data_generator &&
          !serie.statistics &&
          !serie.offset
        );
        this._headerColors[index] = serie.color || defColors[index % defColors.length];
        serie.fill_raw = serie.fill_raw || DEFAULT_FILL_RAW;
        serie.timeline = this._config?.chart_type === 'timeline';
        // A timeline shows the current state until now, like Home Assistant's history graph
        serie.extend_to = serie.extend_to !== undefined ? serie.extend_to : serie.timeline ? 'now' : 'end';
        serie.type = this._config?.chart_type ? undefined : serie.type || DEFAULT_SERIE_TYPE;
        if (!serie.group_by) {
          serie.group_by = { duration: DEFAULT_DURATION, func: DEFAULT_FUNC, fill: DEFAULT_GROUP_BY_FILL };
        } else {
          // The close of a candle is the last value of its bucket
          const candleFunc = serie.type === 'candlestick' && serie.group_by.duration ? 'last' : DEFAULT_FUNC;
          serie.group_by.duration = serie.group_by.duration || DEFAULT_DURATION;
          serie.group_by.func = serie.group_by.func || candleFunc;
          serie.group_by.fill = serie.group_by.fill || DEFAULT_GROUP_BY_FILL;
        }
        if (!serie.entity && serie.range?.low?.entity) {
          // No value of its own: the low edge's entity gives its name, unit and actions
          serie.entity = serie.range.low.entity;
          serie.band_only = true;
        }
        serie.show = seriesShowWithDefaults(
          serie.band_only
            ? { in_header: false, legend_value: false, ...(serie.show as ChartCardSeriesShowConfigExt) }
            : serie.show,
        );
        validateInterval(serie.group_by.duration, `series[${index}].group_by.duration`);

        if (serie.entity) {
          const editMode = getLovelace()?.editMode;
          // disable caching for editor
          const caching = editMode === true ? false : config.cache;
          const graphEntry = new GraphEntry(index, this._graphSpan, caching, serie, this._config?.span);
          if (this._hass) graphEntry.hass = this._hass;
          return graphEntry;
        }
        return undefined;
      });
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
      const evalHass = liveHass(() => this._hass);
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
      };
      this._echartsRead = new Set();
      this._echartsTracked = [];
      // Its mistakes show as the card's error. Without hass, the code waits for the chart: it may read the states.
      if (this._hass) this._runEChartsConfig(config, true);
    }
  }

  // Runs the code of the `echarts_config`s with the states of now: their results are reused on every update
  private _runEChartsConfig(config: ChartCardConfig, strict: boolean) {
    const run = (options: unknown) => {
      const tracked = liveHass(() => this._hass);
      const value = options === undefined ? undefined : evalConfig(options, tracked.hass);
      return { value, read: new Set(tracked.entities), tracked };
    };
    try {
      const main = run(this._echartsSource.main);
      const brush = run(this._echartsSource.brush);
      const axes = (this._echartsSource.axes ?? []).map(run);
      const series = (this._echartsSource.series ?? []).map(run);
      if (main.value) config.echarts_config = main.value;
      if (brush.value && config.brush) config.brush.echarts_config = brush.value;
      axes.forEach((axis, index) => {
        const yaxis = config.yaxis?.[index];
        if (yaxis && axis.value) yaxis.echarts_config = axis.value;
      });
      series.forEach((serie, index) => {
        if (serie.value) config.series[index].echarts_config = serie.value;
      });
      const runs = [main, brush, ...axes, ...series];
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
    // A zoom into the old window is gone, on the other cards of the group too
    if (this._zoomWindow) this._syncSend('zoom', undefined);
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
      this._applyPreset(preset.calendar && period ? calendarPreset(preset, period) : preset, sampling);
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

  // The compare control picked a number of previous periods: for this card and the others of its sync group. The
  // window shown stays, arrows included
  private _pickCompare(count: number) {
    const preset = findPreset(this._rangeSelector, this._rangePreset);
    if (!preset || count === this._rangeCompare) return;
    const previous = this._rangeCompare;
    const shown = this._shownData();
    this._rangeCompare = count;
    try {
      this._applyPreset(
        preset.calendar && this._rangePeriod ? calendarPreset(preset, this._rangePeriod) : preset,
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
    this._rangePeriod = window.period;
    this._rangeShift = 0;
    this._showPicked(shownData);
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
  private async _openCalendar() {
    const calendar = this._rangeSelector?.presets.find((p) => p.calendar)?.calendar;
    if (!calendar) return;
    const { start, end } = this._getSpanDates();
    const inList = calendar.ranges.some((r) => r.name === this._rangePreset);
    this._calendarDraft = {
      fields: calendarFields({ start: start.getTime(), end: end.getTime() }, this._timezone()),
      range: inList && this._rangeShift === 0 ? this._rangePreset : undefined,
      sampling: inList || this._rangePeriod ? this._rangeSampling : undefined,
    };
    await this.updateComplete;
    this.shadowRoot?.querySelector<HTMLDialogElement>('#calendar')?.showModal();
  }

  // Whether the group's range differs from the one shown
  private _rangeChanged(preset: string, window?: SyncWindow): boolean {
    return (
      preset !== this._rangePreset ||
      window?.end !== this._rangePeriod?.end ||
      window?.sampling !== this._rangeSampling ||
      (window?.compare ?? 0) !== (this._rangeCompare ?? 0)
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
    // A zoom into the old window would stay there, without data: reset, on the other cards of the group too
    if (this._zoomWindow) this._syncSend('zoom', undefined);
    this._zoomWindow = undefined;
    // The brush selection starts again at the end of the new window
    this._brushRange = undefined;
    this._brushWindow = undefined;
    if (this._updating) {
      this._rerunUpdate = true;
    } else if (this._chart) {
      this._updating = true;
      this._updateData();
    }
  }

  // The "now" of the chart: the real now, moved by the arrows of the range_selector
  private _viewNow(now: number = Date.now()): number {
    const timezone = isUsingServerTimezone(this._hass) ? this._hass?.config.time_zone : undefined;
    const skipFn = this._rangeSkip;
    const skip =
      skipFn &&
      ((ts: number) => {
        const { start, end } = spanDates(ts, this._graphSpanDuration, this._config?.span, this._offset, timezone);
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

  // The arrows moved the chart to a window that has ended: its data won't change any more
  private _rangeEnded(): boolean {
    return (this._rangeShift < 0 || !!this._rangePeriod) && this._getSpanDates().end.getTime() <= Date.now();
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
    // In the header, next to the title: above the chart when there is no header
    // A `sync.follow` card, or a single preset without arrows, shows no range_selector
    const range = rangeControls(this._rangeSelector, !!config.sync?.follow) && this._rangeSelector;
    // A range bar: its title (if any) and its range_selector, no states nor chart
    const rangeBar = !!this._rawConfig && isRangeBar(this._rawConfig);
    const rangeInHeader = !!range && range.position === 'header' && headerShown;
    // header.position: the states leave the header for their own place around the chart
    const statesAt =
      config.header?.show && config.header.show_states ? statesPosition(config.header) : 'top';
    const wrapperClasses: ClassInfo = {
      wrapper: true,
      'with-header': config.header?.show || true,
      'range-bottom': !!range && range.position === 'bottom',
      [`states-${statesAt}`]: statesAt !== 'top',
      [`header-${config.header?.size}`]: !!config.header?.size,
      'header-table': config.header?.mode === 'table',
    };
    const haCardClasses: ClassInfo = {
      section: config.section_mode || false,
      modern: config.layout === 'modern',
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
        <div class=${classMap(wrapperClasses)}>
          ${headerShown ? this._renderHeader(rangeInHeader, statesAt === 'top' && !rangeBar) : html``}
          ${range && !rangeInHeader ? this._renderRangeSelector() : html``}
          ${rangeBar
            ? html``
            : html`<div id="graph-wrapper">
                  ${!legendOnTop ? html`` : frozen ? noChange : this._renderLegend()}
                  <div id="graph"></div>
                  ${legendOnTop ? html`` : frozen ? noChange : this._renderLegend()} ${this._renderZoom()}
                </div>
                ${statesAt !== 'top'
                  ? html`<div id="states-box">${frozen ? noChange : this._renderStates()}</div>`
                  : html``}`}
        </div>
        ${this._renderLastUpdated()} ${this._renderVersion()} ${this._renderCalendar()}
      </ha-card>
    `;
  }

  private _renderLegend(): TemplateResult {
    // The modern layout has no legend: the header names the series. `echarts_config.legend.show: true` gives the
    // ECharts legend instead, in any layout
    if (!this._legendItems.length || this._config?.layout === 'modern') return html``;
    const classes: ClassInfo = {
      top: this._config?.layout === 'minimal',
    };
    return html`
      <div id="legend" class=${classMap(classes)}>
        ${this._legendItems.map((item) => {
          const itemClasses: ClassInfo = {
            legend__item: true,
            hidden: this._legendSelected[item.name] === false,
          };
          return html`
            <div
              class=${classMap(itemClasses)}
              role="button"
              tabindex="0"
              @click=${() => this._toggleSeries(item.name)}
              @keydown=${(ev: KeyboardEvent) => {
                if (ev.key === 'Enter' || ev.key === ' ') {
                  ev.preventDefault();
                  this._toggleSeries(item.name);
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
    const names = (this._config?.series_in_graph || []).map((_, i) => this._chartSeriesName(i) as string);
    const shown = (n: string) => this._legendSelected[n] !== false;
    const kept = [name, ...companions];
    const others = names.filter((n) => !kept.includes(n));
    const isolated = shown(name) && others.every((n) => !shown(n));
    if (!isolated) kept.filter((n) => !shown(n)).forEach((n) => this._chart?.dispatchAction({ type: 'legendSelect', name: n }));
    others
      .filter((n) => !shown(n) === isolated)
      .forEach((n) => this._chart?.dispatchAction({ type: isolated ? 'legendSelect' : 'legendUnSelect', name: n }));
  }

  // `companions`: the series' compared periods, highlighted with it
  private _highlightSeries(name: string, highlight: boolean, companions: string[] = []) {
    const pie = this._config?.chart_type === 'pie' || this._config?.chart_type === 'donut';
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

  private _renderWarnings(): TemplateResult {
    return html`
      <ha-card class="warning">
        <hui-warning>
          <div style="font-weight: bold;">echarts-card</div>
          ${this._config?.series.map((_, index) =>
            !this._entities[index]
              ? html` <div>Entity not available: ${this._config?.series[index].entity}</div> `
              : html``,
          )}
        </hui-warning>
      </ha-card>
    `;
  }

  private _renderHeader(withRange = false, withStates = true): TemplateResult {
    const frozen = !!this._swap?.picked;
    const header = (this._swap?.config ?? this._config)?.header;
    const classes: ClassInfo = {
      floating: header?.floating || false,
    };
    const hasTitle = !header?.standard_format && !!(header?.title || header?.icon);
    // The states went elsewhere (header.position): no empty header left above the chart
    if (!withStates && !hasTitle && !withRange) return html``;
    const title = !hasTitle ? html`` : frozen ? noChange : this._renderTitle();
    return html`
      <div id="header" class=${classMap(classes)}>
        ${withRange ? html`<div id="header__top">${title}${this._renderRangeSelector()}</div>` : title}
        ${!withStates || !header?.show_states ? html`` : frozen ? noChange : this._renderStates()}
      </div>
    `;
  }

  // The presets of the range_selector, as buttons or a dropdown, and its arrows
  private _renderRangeSelector(): TemplateResult {
    const selector = this._rangeSelector;
    const controls = rangeControls(selector, !!this._config?.sync?.follow);
    if (!selector || !controls) return html``;
    const navigation = selector.navigation;
    // A period picked in the calendar goes back to the default preset, the others to now
    const backToNow = () =>
      this._rangePeriod ? this._selectRangePreset(selector.default) : this._moveRange(-this._rangeShift);
    // The calendar is the one shown for its periods and its ranges
    const shown = (preset: RangePreset) =>
      preset.name === this._rangePreset || !!preset.calendar?.ranges.some((r) => r.name === this._rangePreset);
    const shownName = selector.presets.find(shown)?.name;
    const classes: ClassInfo = { [`align-${selector.align}`]: true, 'nav-end': navigation?.position === 'end' };
    return html`
      <div id="range" class=${classMap(classes)}>
        ${navigation
          ? html`<div class="range-nav">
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
                    @click=${backToNow}
                  >
                    ${this._rangeLabel()}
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
            </div>`
          : html``}
        ${!controls.presets
          ? html``
          : selector.type === 'dropdown'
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
            </div>`}
        ${controls.compare ? this._renderCompare() : html``}
      </div>
    `;
  }

  // range_selector.compare: a toggle for one previous period, a dropdown for more
  private _renderCompare(): TemplateResult {
    const compare = this._rangeSelector?.compare;
    if (!compare || !this._config) return html``;
    const choices = compareChoices(compare.max, this._config.graph_span, this._lang());
    const count = this._rangeCompare ?? 0;
    if (compare.max === 1) {
      const active = count === 1;
      const title = `${this._t('range.compare')}: ${choices[1].label}`;
      return html`<div class="range-presets range-compare">
        <button
          class=${classMap({ 'range-preset': true, active })}
          aria-pressed=${active ? 'true' : 'false'}
          aria-label=${title}
          title=${title}
          @click=${() => this._pickCompare(active ? 0 : 1)}
        >
          <ha-icon icon="mdi:compare-horizontal"></ha-icon>
        </button>
      </div>`;
    }
    // Looks like the toggle (icon and count); a transparent native select over it opens the full choices. Chrome
    // keeps a select :focus-visible after a mouse pick: its ring only shows once a key was pressed
    const pointerFocus = (pointer: boolean) => (ev: Event) =>
      (ev.currentTarget as HTMLElement).parentElement?.classList.toggle('pointer', pointer);
    const label = `${this._t('range.compare')}: ${choices[count].label}`;
    return html`<div class="range-presets range-compare">
      <select
        aria-label=${label}
        title=${label}
        @change=${(ev: Event) => this._pickCompare(Number((ev.target as HTMLSelectElement).value))}
        @pointerdown=${pointerFocus(true)}
        @keydown=${pointerFocus(false)}
      >
        ${choices.map(
          (choice) => html`<option value=${choice.count} .selected=${choice.count === count}>${choice.label}</option>`,
        )}
      </select>
      <span class=${classMap({ 'range-preset': true, active: count > 0 })} aria-hidden="true">
        <ha-icon icon="mdi:compare-horizontal"></ha-icon>${count
          ? html`<span class="range-compare-count">${count}</span>`
          : ''}
      </span>
    </div>`;
  }

  // The calendar's pop-up: a period, or a range of its list, with the sampling. Apply shows what it holds
  private _renderCalendar(): TemplateResult {
    const calendar = this._rangeSelector?.presets.find((p) => p.calendar);
    if (!calendar?.calendar || !this._rawConfig || !this._rangeSelector) return html``;
    const draft = this._calendarDraft;
    const close = () => this.shadowRoot?.querySelector<HTMLDialogElement>('#calendar')?.close();
    return html`<dialog id="calendar" aria-labelledby="calendar-title" @close=${() => (this._calendarDraft = undefined)}>
      ${draft ? this._renderCalendarForm(calendar, draft, close) : ''}
    </dialog>`;
  }

  private _renderCalendarForm(
    calendar: RangePreset,
    draft: NonNullable<typeof this._calendarDraft>,
    close: () => void,
  ): TemplateResult {
    const raw = this._rawConfig as ChartCardExternalConfig;
    const adapt = !!this._rangeSelector?.adapt_period;
    const timezone = this._timezone();
    const ranges = calendar.calendar?.ranges ?? [];
    const range = ranges.find((r) => r.name === draft.range);
    const period = range ? undefined : calendarPeriod(draft.fields, timezone);
    const picked = range ?? (period ? calendarPreset(calendar, period) : undefined);
    let config: ChartCardExternalConfig | undefined;
    try {
      config = picked && presetConfig(raw, picked, adapt);
    } catch (e) {
      log(e);
    }
    const window = range && config ? presetWindow(config, Date.now(), timezone) : period;
    // Sampling only shows when a series groups its data, it would change nothing else; on a range bar, always: it
    // is for the series of the cards it drives
    const auto = config && autoSampling(config);
    const rangeBar = isRangeBar(raw);
    const options = window ? samplingOptions(window.end - window.start) : [];
    const sampling = options.some((o) => o.id === draft.sampling && !o.tooMany) ? draft.sampling : undefined;
    // Editing a field leaves the range picked in the list: Apply then shows those dates
    const edit = (key: keyof CalendarFields) => (ev: Event) =>
      (this._calendarDraft = {
        ...draft,
        range: undefined,
        fields: { ...draft.fields, [key]: (ev.target as HTMLInputElement).value },
      });
    const pickRange = (r: RangePreset) => {
      try {
        const window = presetWindow(presetConfig(raw, r, adapt), Date.now(), timezone);
        this._calendarDraft = { ...draft, range: r.name, fields: calendarFields(window, timezone) };
      } catch (e) {
        log(e);
      }
    };
    const apply = () => {
      if (!picked) return;
      close();
      this._pickRange(range ? range.name : calendar.name, period, sampling);
    };
    const f = draft.fields;
    return html`
      <div id="calendar-title" class="calendar-title">${this._t('calendar.title')}</div>
      <div class="calendar-body">
        ${ranges.length
          ? html`<div class="calendar-ranges" role="group" aria-label=${this._t('calendar.ranges')}>
              ${ranges.map(
                (r) =>
                  html`<button
                    type="button"
                    class="calendar-range"
                    aria-pressed=${r.name === draft.range ? 'true' : 'false'}
                    @click=${() => pickRange(r)}
                  >
                    ${r.label}
                  </button>`,
              )}
            </div>`
          : ''}
        <div class="calendar-fields">
          <div>
            <span class="calendar-label">${this._t('calendar.from')}</span>
            <div class="calendar-inputs">
              <input type="date" aria-label=${this._t('calendar.from_date')} .value=${f.from} @change=${edit('from')} />
              <input type="time" aria-label=${this._t('calendar.from_time')} .value=${f.fromTime ?? ''} @change=${edit('fromTime')} />
            </div>
          </div>
          <div>
            <span class="calendar-label">${this._t('calendar.to')}</span>
            <div class="calendar-inputs">
              <input type="date" aria-label=${this._t('calendar.to_date')} .value=${f.to} @change=${edit('to')} />
              <input type="time" aria-label=${this._t('calendar.to_time')} .value=${f.toTime ?? ''} @change=${edit('toTime')} />
            </div>
          </div>
          <p class="calendar-hint">${this._t('calendar.hint')}</p>
          ${calendar.calendar?.sampling && (auto || rangeBar)
            ? html`<label>
                <span class="calendar-label">${this._t('calendar.sampling')}</span>
                <select
                  @change=${(ev: Event) =>
                    (this._calendarDraft = {
                      ...draft,
                      sampling: ((ev.target as HTMLSelectElement).value || undefined) as StatisticsPeriod | undefined,
                    })}
                >
                  <option value="" ?selected=${!sampling}>${auto
                      ? this._t('calendar.auto_with', { sampling: auto })
                      : this._t('calendar.auto')}</option>
                  ${options.map(
                    (o) =>
                      html`<option value=${o.id} ?disabled=${o.tooMany} ?selected=${o.id === sampling}>
                        ${this._t(`sampling.${o.id}` as CardKey)}
                      </option>`,
                  )}
                </select>
              </label>`
            : ''}
          ${!picked && f.from && f.to ? html`<p class="calendar-error" role="alert">${this._t('calendar.error')}</p>` : ''}
        </div>
      </div>
      <div class="calendar-actions">
        <button type="button" @click=${close}>${this._t('calendar.cancel')}</button>
        <button type="button" class="apply" ?disabled=${!picked} @click=${apply}>${this._t('calendar.apply')}</button>
      </div>
    `;
  }

  // The text between the arrows: the window the chart shows
  private _rangeLabel(): string {
    if (!this._config) return '';
    const { start, end } = this._getSpanDates();
    const preset = findPreset(this._rangeSelector, this._rangePreset);
    const options = {
      start: start.getTime(),
      end: end.getTime(),
      now: Date.now(),
      shift: this._rangeShift,
      graphSpan: this._graphSpanDuration,
      span: this._config.span,
      lang: getLang(this._config, this._hass),
      timezone: isUsingServerTimezone(this._hass) ? this._hass?.config.time_zone : undefined,
      hour12: is12Hour(this._config, this._hass),
      rangeLabel: preset?.range_label,
      pinned: !!this._rangePeriod,
      hass: this._hass as HomeAssistant,
    };
    try {
      return rangeLabel(options);
    } catch (e) {
      // A mistake in the `range_label` code: show the default text
      log(e);
      return rangeLabel({ ...options, rangeLabel: undefined });
    }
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
    const header = this._config?.header;
    const series = (this._config?.series || []).filter((serie) => this._stateShown(serie));
    if (header?.mode === 'table') return this._renderStatesTable(series);
    return html`
      <div id="header__states" class="${statesAlignClass(header)} mode-${header?.mode || 'stacked'}">
        ${series.map((serie) => {
          const entry = this._stateEntry(serie);
          return html`
            <div
              id="states__state"
              class="${entry.classes}"
              @action=${entry.onAction}
              @mouseenter=${entry.onEnter}
              @mouseleave=${entry.onLeave}
              .actionHandler=${entry.handler}
            >
              ${this._renderStateValue(serie)} ${this._renderStateName(serie)} ${this._renderHeaderStats(serie, serie.index)}
              ${entry.disabled ? '' : html`<ha-ripple></ha-ripple>`}
            </div>
          `;
        })}
      </div>
    `;
  }

  // header.mode: table: a row per series, a column per stat
  private _renderStatesTable(series: ChartCardSeriesConfig[]): TemplateResult {
    const columns = tableStatColumns(series.map((serie) => serie.show.header_stats));
    // Compared periods: a last column with the change against the previous period, which all the series share
    const copyOf = (serie: ChartCardSeriesConfig) => this._config?.series.find((s) => s.compare_of === serie.index);
    const compared = series.map(copyOf).find((copy) => copy)?.offset;
    return html`
      <table id="header__states" class="mode-table">
        ${columns.length || compared
          ? html`<thead>
              <tr>
                <th></th>
                <th></th>
                ${columns.map((stat) => html`<th title="${statName(stat, this._lang())}">${statSymbol(stat)}</th>`)}
                ${compared ? html`<th title="${statName('diff_pct', this._lang())}">${this._t('compare.vs', { offset: formatOffset(compared, this._lang()) })}</th>` : ''}
              </tr>
            </thead>`
          : ''}
        <tbody>
          ${series.map((serie) => {
            const entry = this._stateEntry(serie);
            const stats = serie.show.header_stats || [];
            return html`<tr
              id="states__state"
              class="${entry.classes}"
              @action=${entry.onAction}
              @mouseenter=${entry.onEnter}
              @mouseleave=${entry.onLeave}
              .actionHandler=${entry.handler}
            >
              <td>${this._renderStateName(serie)}</td>
              <td>${this._renderStateValue(serie)}</td>
              ${columns.map((stat) => {
                const i = stats.indexOf(stat);
                return html`<td>
                  ${i < 0 ? '' : this._renderStatValue(serie, stat, this._headerStats[serie.index]?.[i])}
                </td>`;
              })}
              ${compared
                ? html`<td>
                    ${copyOf(serie) ? this._renderStatValue(serie, 'diff_pct', this._compareChanges[serie.index]) : ''}
                  </td>`
                : ''}
            </tr>`;
          })}
        </tbody>
      </table>
    `;
  }

  // Whether the header shows the state of this series now
  private _stateShown(serie: ChartCardSeriesConfig): boolean {
    if (!serie.show.in_header) return false;
    if (this._config?.chart_type === 'timeline') return !!serie.show.null_in_header || !!this._headerText[serie.index];
    const state = this._headerState?.[serie.index];
    return (!!serie.show.null_in_header || state !== null) && (!!serie.show.zero_in_header || state !== 0);
  }

  // What tapping and hovering the state of a series does, and its classes
  private _stateEntry(serie: ChartCardSeriesConfig) {
    // A statistic without an entity has no more-info to open on a tap. With layout: modern, the header is the
    // legend: a tap hides or shows the series
    const actions = headerActions(
      serie.header_actions,
      !!this._statisticEntities[serie.entity],
      this._config?.layout === 'modern',
    );
    const inChart = this._config?.series_in_graph.findIndex((graphSerie) => graphSerie.index === serie.index) ?? -1;
    const chartName = inChart >= 0 ? this._chartSeriesName(inChart) : undefined;
    const hidden = chartName !== undefined && this._legendSelected[chartName] === false;
    const disabled =
      !!this._config?.header?.disable_actions ||
      (actions?.tap_action?.action === 'none' &&
        (!actions?.hold_action?.action || actions?.hold_action?.action === 'none') &&
        (!actions?.double_tap_action?.action || actions?.double_tap_action?.action === 'none'));
    const right = stateOnRight(this._config?.header, this._config?.yaxis, serie);
    return {
      disabled,
      classes: `${disabled ? 'disabled' : 'actions'}${hidden ? ' hidden' : ''}${right ? ' right' : ''}`,
      onAction: (ev: CustomEvent<ActionHandlerDetail | undefined>) =>
        this._handleAction(ev, actions, serie.entity, chartName, serie.index),
      onEnter: () =>
        chartName !== undefined &&
        !hidden &&
        serie.show.highlight_on_hover &&
        this._config?.layout === 'modern' &&
        this._highlightSeries(chartName, true, this._comparedInChart(serie.index)),
      onLeave: () => chartName !== undefined && this._highlightSeries(chartName, false, this._comparedInChart(serie.index)),
      handler: actionHandler({
        hasDoubleClick: hasAction(actions?.double_tap_action),
        hasHold: hasAction(actions?.hold_action),
      }),
    };
  }

  private _renderStateValue(serie: ChartCardSeriesConfig): TemplateResult {
    const index = serie.index;
    if (this._config?.chart_type === 'timeline') {
      const text = this._headerText[index];
      return html`<div id="state__value">
        <span id="state" style="${text && this._config?.header?.colorize_states ? `color: ${text.color};` : ''}"
          >${text?.label ?? NO_VALUE}</span
        >
      </div>`;
    }
    return html`<div id="state__value">
      ${!serie.show.as_duration && serie.show.unit === 'before_value'
        ? html`<span id="uom">${computeUom(index, this._config?.series, this._entities)}</span>`
        : ''}
      <span id="state" style="${this._computeHeaderStateColor(serie, this._headerState?.[index])}"
        >${this._headerState?.[index] === 0
          ? 0
          : serie.show.as_duration
          ? prettyPrintTime(this._headerState?.[index], serie.show.as_duration)
          : this._computeLastState(this._headerState?.[index], index) || NO_VALUE}</span
      >
      ${!serie.show.as_duration && serie.show.unit === true
        ? html`<span id="uom">${computeUom(index, this._config?.series, this._entities)}</span>`
        : ''}${this._renderCompareChange(serie)}
    </div>`;
  }

  private _renderStateName(serie: ChartCardSeriesConfig): TemplateResult | string {
    if (!serie.show.name_in_header) return '';
    return html`<div id="state__name">
      ${this._config && headerIsLegend(this._config)
        ? html`<span class="legend-dot" style="background: ${this._headerColors[serie.index]}"></span>`
        : ''}${computeName(serie.index, this._config?.series, this._hass, this._entities[serie.index])}
    </div>`;
  }

  // `compare`: each series' header value against its copy's, at the same moment of the previous period, by
  // series index
  private _compareChangesAt(at: number): (number | null)[] {
    const changes: (number | null)[] = [];
    this._config?.series.forEach((copy, index) => {
      const offset = this._seriesOffsetDuration[index];
      const graph = this._graphs?.[index];
      // The previous period: the first copy of the series
      if (copy.compare_of === undefined || copy.compare_of in changes || !offset || !graph) return;
      const compared = graph.nowValue(addDuration(at, offset, this._timezone()), true);
      changes[copy.compare_of] = compareChange(this._headerState[copy.compare_of], compared);
    });
    return changes;
  }

  // `compare`: the change against the previous period, beside the value (no line of its own: turning compare on
  // and off doesn't resize the chart), what it's against in its title: `-12.5%`, "Change % vs -1w"
  private _renderCompareChange(serie: ChartCardSeriesConfig): TemplateResult | string {
    const copy = this._config?.series.find((s) => s.compare_of === serie.index);
    if (!copy) return '';
    const vs = this._t('compare.vs', { offset: formatOffset(copy.offset ?? '', this._lang()) });
    return html`<span id="state__compare" title="${statName('diff_pct', this._lang())} ${vs}"
      >${this._renderStatValue(serie, 'diff_pct', this._compareChanges[serie.index])}</span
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
          : `${sign}${this._formatStat(serie, value, serie.index)}`;
    }
    return html`<span class="stat__value" style="color: ${color || 'inherit'}">${text}</span>`;
  }

  private _formatStat(serie: ChartCardSeriesConfig, value: number, index: number): string | number | null {
    return serie.show.as_duration ? prettyPrintTime(value, serie.show.as_duration) : this._computeLastState(value, index);
  }

  // The stats of a series over the points the chart shows (see headerStats)
  private _seriesStats(serie: ChartCardSeriesConfig, stats: string[] | undefined, start: Date, end: Date) {
    const graph = this._graphs?.[serie.index];
    if (!graph || !stats?.length || this._config?.chart_type === 'timeline') return [];
    const [from, to] = this._seriesWindow(serie.index, start, end);
    return headerStats(graph.history, from, to, stats, serie.group_by.func === 'raw', graph.candles);
  }

  // The name of a series of the chart, by its position in `series_in_graph`, as the chart and its legend know it
  private _chartSeriesName(inChart: number): string | undefined {
    if (!this._config) return undefined;
    return getSeriesNames(this._config, this._hass)[inChart];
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
    // Disconnected while waiting: building the chart now would leak it.
    if (!this.isConnected) return;
    // A range bar has no chart: its range_selector only drives its sync group
    if (this._rawConfig && isRangeBar(this._rawConfig)) {
      this._loaded = true;
      this.shadowRoot?.querySelector<HTMLElement>('ha-card')?.style.removeProperty('min-height');
      const sync = this._config?.sync;
      if (sync && !this._leaveSync) this._leaveSync = joinSync(sync.group, this._syncMember, false, this._syncRange());
      return;
    }
    const graph = this.shadowRoot?.querySelector('#graph') as HTMLElement | null;
    if (!this._chart && graph && this._config) {
      this._loaded = true;
      this._runEChartsConfig(this._config, false);
      this._applyHeight(graph);
      this._chart = echarts.init(graph, undefined, { renderer: 'svg' });
      this._chart.on('datazoom', () => this._onBrushZoom());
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
      ${this._zoomWindow
        ? html`<button id="zoom-reset" aria-label="Zoom out" title="Zoom out" @click=${() => this._zoomTo(undefined)}>
            <ha-icon icon="mdi:magnify-minus-outline"></ha-icon>
          </button>`
        : ''}
    `;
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

  /*
    `zoom`: a drag over the plot selects the time window to zoom into. On a phone, a sweep shows the tooltip: the finger
    is held still first (a circle and a vibration tell it started), then dragged. A sweep that first goes sideways
    doesn't scroll the page under the tooltip; one that goes up or down scrolls it and hides the tooltip.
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
    const start = (clientX: number) => {
      from = local(clientX);
    };
    const move = (clientX: number) => {
      if (from === undefined) return;
      const to = local(clientX);
      if (this._zoomSelection || Math.abs(to - from) > 5) this._zoomSelection = { from, to };
    };
    const end = () => {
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
      if (ev.button === 0 && zoom() && inPlot(ev.clientX, ev.clientY)) {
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
      if (!zoom() || !inPlot(x, y)) return;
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

    // Esc drops the selection being drawn, or zooms back out, when the focus is on the chart (where a drag leaves it),
    // its legend or the zoom out button. Focused by the card only, not by Tab
    graph.tabIndex = -1;
    graph.parentElement?.addEventListener('keydown', (ev) => {
      if (ev.key !== 'Escape' || !zoom()) return;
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
    const set = (ev: Event) => (this._tooltipGap = tooltipGap(ev));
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
    if (!chart || this._pointerOver) return;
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
    if (!this._config?.sync) return;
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
    const period = syncedPeriod(window);
    const changed = this._rangeChanged(preset, window);
    if (changed) {
      const previousCompare = this._rangeCompare;
      // The main card's compare, read by _applyPreset
      this._rangeCompare = window?.compare ?? 0;
      try {
        if (own && (!own.calendar || period)) {
          this._applyPreset(own.calendar && period ? calendarPreset(own, period) : own, window?.sampling);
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
        this._applyHeight(graph);
        this._chart?.resize();
      });
    });
    this._resizeObserver.observe(graph);
  }

  /*
    The y-axes' automatic range only counts the series shown: compute it again when a series is hidden or shown from
    the legend (also when `hidden_by_default` hides one).
  */
  private _onLegendSelection() {
    const chart = this._chart;
    if (!chart || !this._yAxisConfig || !this._lastRenderData) return;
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
    return getSeriesNames(this._config, this._hass).flatMap((name, index) =>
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
    const brushHeight = this._config.series_in_brush.length ? BRUSH_HEIGHT : 0;
    let height: string;
    if (this._config.height !== undefined) {
      const configured =
        typeof this._config.height === 'number' || /^\d+(\.\d+)?$/.test(this._config.height)
          ? `${this._config.height}px`
          : this._config.height;
      height = brushHeight ? `calc(${configured} + ${brushHeight}px)` : configured;
    } else if (this._config.chart_type === 'timeline') {
      height = `${timelineHeight(this._config)}px`;
    } else {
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
      if (data === 'load') await this._loadSeries(start, end, now.getTime());
      else if (data === 'running') await Promise.all(this._graphs.map((graph) => graph?.settled()));
      // the card has been reset (eg. new configuration) while fetching the history: a newer update takes over
      if (!current()) return;
      const theme = this._getTheme();
      const renderData: ChartRenderData = {
        theme,
        colors: computeColors(this._colors, this),
        brushColors: computeColors(this._brushColors, this),
        resolveColor: (color) => computeColor(color, this),
        tooltipGap: () => this._tooltipGap,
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
            const band = this._rangeAreaData(serie, graph.range, end, now);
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
            const candles = this._candleData(serie, graph.candles);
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
          if (graph.history.length === 0) {
            if (serie.show.in_chart) renderData.series.push([]);
            if (serie.show.in_brush) renderData.brushSeries.push([]);
            return;
          }
          let data: EntityCachePoints = offsetData(graph.history, this._drawnAt(index));
          if (this._config?.series[index].type !== 'column' && this._config?.series[index].extend_to) {
            const lastPoint = data[data.length - 1];
            if (
              this._config?.series[index].extend_to === 'end' &&
              lastPoint[0] < this._chartTime(end.getTime())
            ) {
              data.push([this._chartTime(end.getTime()), lastPoint[1]]);
            } else if (
              this._config?.series[index].extend_to === 'now' &&
              lastPoint[0] < this._chartTime(now.getTime())
            ) {
              data.push([this._chartTime(now.getTime()), lastPoint[1]]);
            }
          }
          if (this._config?.series[index].type === 'column') {
            const bucket = columnBucketDuration(this._config.series[index]);
            if (bucket) {
              // Statistics are cut in Home Assistant's calendar, which isn't the browser's unless the card moved them there
              const serie = this._config.series[index];
              const timezone = serie.statistics && !isUsingServerTimezone(this._hass) ? this._hass?.config.time_zone : undefined;
              data = padColumnBuckets(
                data,
                bucket,
                this._chartTime(start.getTime()),
                this._findEndOfChart(new Date(this._chartTime(end.getTime())), false, false),
                timezone,
              );
            }
          }
          const groupBy = this._config?.series[index].group_by;
          if (groupBy && groupBy.func !== 'raw' && groupBy.align && groupBy.align !== 'start') {
            const bucket = parseDuration(groupBy.duration, `series[${index}].group_by.duration`);
            data = alignBuckets(data, bucket, groupBy.align);
          }
          const result = this._config?.series[index].invert ? invertData(data) : data;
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
                (value) => this._formatStat(serie, value, serie.index),
                serie.invert,
              )
            : [],
        );
        renderData.now = this._computeNowAnnotation(start, end, new Date(this._chartTime(now.getTime())));
        if (this._yAxisConfig) {
          renderData.yAxisMinMax = this._computeYAxisAutoMinMax(start, end);
        }
        const xMin = timeAxisMin(this._chartTime(end.getTime()), this._graphSpanDuration);
        const xMax = this._findEndOfChart(new Date(this._chartTime(end.getTime())), false);
        renderData.xMin = xMin;
        renderData.xMax = xMax;
        if (this._config.series_in_brush.length) {
          renderData.brushWindow = this._computeBrushWindow(xMin, xMax);
        }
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
      this._compareChanges = this._compareChangesAt(Math.min(viewNow, now.getTime()));
      this._headerState = [...this._headerState];
      renderData.legendStates = legendStates(this._config.series, this._legendNow, this._hass?.states || {});
      this._lastRenderData = renderData;
      this._lastSpan = { start, end };
      this._draw(renderData);
      this._drawn = true;
    } catch (err) {
      log(err);
    } finally {
      // Callers set _updating before calling: it must be cleared on every exit path, otherwise no later update
      // (update_interval, state change) will ever run again.
      if (current()) {
        this._updating = false;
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
          this._updateAfterDelay();
        } else {
          this._stateChanged = false;
          if (next) this._refreshForEval(next);
        }
      }
    }
  }

  private _draw(renderData: ChartRenderData) {
    if (!this._chart || !this._config) return;
    // The window shown now, which a zoom or the brush may have changed since the update
    renderData.zoomWindow = this._zoomWindow;
    if (this._config.series_in_brush.length) renderData.brushWindow = this._brushWindow;
    const option = this._buildOption(renderData);
    // `legend.show` set in `echarts_config` hands the legend over to ECharts (true) or hides it (false)
    this._legendItems =
      this._config.echarts_config?.legend?.show !== undefined
        ? []
        : getLegendItems(this._config, this._hass, renderData);
    // Merged so that the state kept by ECharts (zoom, legend selection, ...) survives the updates
    this._chart.setOption(option, { replaceMerge: ['visualMap'] });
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
    this._drawnData = downsampleRenderData(config, renderData);
    return buildChartOption(config, this._hass, this._graphs, this._drawnData);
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
    try {
      if (this._yAxisConfig && this._lastSpan) {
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

  // An entity changed state: update the data once Home Assistant's recorder has written it in the history
  private _updateAfterDelay() {
    this._updating = true;
    if (this._delayTimeout) {
      // Too soon for this change: another update after that one
      this._stateChanged = true;
      return;
    }
    this._delayTimeout = setTimeout(() => {
      this._delayTimeout = undefined;
      if (this._swap || this._drawLoaded) {
        // Once the chart being built is drawn
        this._stateChanged = true;
        return;
      }
      this._updating = true;
      this._updateData();
    }, this._updateDelay);
  }

  private _chartTime(ts: number): number {
    return this._toChartTime ? this._toChartTime(ts) : ts;
  }

  /* The band of a rangeArea series as the chart draws it: moved like its history, extended, aligned and inverted */
  private _rangeAreaData(
    serie: ChartCardSeriesConfig,
    points: RangePoint[],
    end: Date,
    now: Date,
  ): RangePoint[] {
    if (points.length === 0) return [];
    let data: RangePoint[] = offsetData(points, this._drawnAt(serie.index));
    const lastPoint = data[data.length - 1];
    const extendTo =
      serie.extend_to === 'end'
        ? this._chartTime(end.getTime())
        : serie.extend_to === 'now'
        ? this._chartTime(now.getTime())
        : undefined;
    if (extendTo !== undefined && lastPoint[0] < extendTo) data.push([extendTo, lastPoint[1]]);
    const groupBy = serie.group_by;
    if (groupBy.func !== 'raw' && groupBy.align && groupBy.align !== 'start') {
      data = alignBuckets(data, parseDuration(groupBy.duration, `series[${serie.index}].group_by.duration`), groupBy.align);
    }
    return serie.invert ? invertRange(data) : data;
  }

  /*
    The candles of a candlestick series as the chart draws them: moved like its history, aligned and inverted. Not
    extended (`extend_to`): a copy of the last candle would be a candle that never was.
  */
  private _candleData(serie: ChartCardSeriesConfig, points: CandlePoint[]): CandlePoint[] {
    if (points.length === 0) return [];
    let data: CandlePoint[] = offsetData(points, this._drawnAt(serie.index));
    const groupBy = serie.group_by;
    if (groupBy.func !== 'raw' && groupBy.align && groupBy.align !== 'start') {
      data = alignBuckets(data, parseDuration(groupBy.duration, `series[${serie.index}].group_by.duration`), groupBy.align);
    }
    return serie.invert ? invertCandles(data) : data;
  }

  // The values of each series' color_threshold for this update: `80%` follows the series' range over the span,
  // entities and `EVAL:` functions the states of the moment
  private _resolveThresholds(start: Date, end: Date) {
    this._config?.series.forEach((serie, index) => {
      const parsed = this._thresholds[index];
      if (!parsed) return;
      const range = this._graphs?.[index]?.minMaxWithTimestampForYAxis(...this._seriesWindow(index, start, end));
      const [min, max] = [range?.min[1], range?.max[1]];
      serie.thresholds = resolveThresholds(
        parsed,
        typeof min === 'number' && typeof max === 'number' ? { min, max } : undefined,
      );
    });
  }

  /*
    Selected range of the brush: follows the end of the chart when the selection is at the end,
    otherwise keeps the selection where the user put it.
  */
  private _computeBrushWindow(min: number, max: number): [number, number] {
    const span = this._brushSelectionSpan ? this._brushSelectionSpan : this._graphSpan / 4;
    const previousRange = this._brushRange;
    const previousWindow = this._brushWindow;
    this._brushRange = [min, max];
    const atEnd =
      previousRange &&
      previousWindow &&
      Math.abs(previousWindow[1] - previousRange[1]) <= Math.max(1000, (previousRange[1] - previousRange[0]) / 1000);
    if (!previousWindow || atEnd) {
      this._brushWindow = [Math.max(min, max - span), max];
    } else {
      const [currentMin, currentMax] = previousWindow;
      this._brushWindow =
        currentMin < min ? [min, Math.min(max, min + (currentMax - currentMin))] : [currentMin, currentMax];
    }
    return this._brushWindow;
  }

  private _computeMinMaxPointsAnnotations(
    start: Date,
    end: Date,
    theme: ChartRenderData['theme'],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): any[][] {
    const sameDay =
      start.getFullYear() === end.getFullYear() &&
      start.getMonth() === end.getMonth() &&
      start.getDate() === end.getDate();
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
        const bgColor = computeColor(this._colors[index], this);
        const txtColor = computeTextColor(bgColor);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const extremas: any[] = [];
        if (min[0] && ['min', 'min+time', true, 'time'].includes(serie.show.extremas)) {
          const withTime = serie.show.extremas === 'time' || serie.show.extremas === 'min+time';
          extremas.push(
            ...this._getPointAnnotationStyle(
              min,
              this._drawnAt(serie.index, true, false),
              bgColor,
              txtColor,
              theme,
              serie,
              serie.invert,
              sameDay,
              withTime,
              'min',
              this._extremaPlots[index],
            ),
          );
        }
        if (max[0] && ['max', 'max+time', true, 'time'].includes(serie.show.extremas)) {
          const withTime = serie.show.extremas === 'time' || serie.show.extremas === 'max+time';
          extremas.push(
            ...this._getPointAnnotationStyle(
              max,
              this._drawnAt(serie.index, true, false),
              bgColor,
              txtColor,
              theme,
              serie,
              serie.invert,
              sameDay,
              withTime,
              'max',
              this._extremaPlots[index],
            ),
          );
        }
        return extremas;
      }) || []
    );
  }

  private _getPointAnnotationStyle(
    value: HistoryPoint,
    // Where the point is drawn (see _drawnAt): undefined for a 29 February the chart doesn't show
    drawnAt: (ts: number) => number | undefined,
    bgColor: string,
    txtColor: string,
    theme: ChartRenderData['theme'],
    serie: ChartCardSeriesConfig,
    invert = false,
    sameDay: boolean,
    withTime: boolean,
    which: 'min' | 'max',
    plot?: ExtremaPlot,
  ) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const points: any[] = [];
    const x = drawnAt(value[0]);
    if (x === undefined) return points;
    const coord = [x, invert && value[1] ? -value[1] : value[1]];
    // Under the lowest point of a line and over its highest one, so that the labels don't cover the line around it,
    // unless they don't fit there. The time label is past the value label.
    const below = extremaLabelOffsets(coord[1], extremaOnLowSide(which, serie, coord[1]), withTime, plot).value > 0;
    const position = below ? 'bottom' : 'top';
    points.push({
      coord,
      symbol: 'circle',
      symbolSize: 8,
      itemStyle: { color: theme.background, borderColor: bgColor, borderWidth: 2 },
      label: {
        show: true,
        position,
        distance: 6,
        formatter: myFormatNumber(value[1], this._hass?.locale, serie.float_precision) || '',
        color: txtColor,
        backgroundColor: bgColor,
        borderColor: theme.background,
        borderWidth: 2,
        borderRadius: 3,
        padding: [2, 4],
        fontSize: 11,
      },
    });
    if (withTime) {
      let bgColorTime = new TinyColor(theme.background);
      bgColorTime =
        bgColorTime.isValid && bgColorTime.getLuminance() > 0.5 ? bgColorTime.darken(20) : bgColorTime.lighten(20);
      const txtColorTime = computeTextColor(bgColorTime.toHexString());
      let options: Intl.DateTimeFormatOptions = { timeStyle: 'medium' };
      if (!sameDay) {
        options.dateStyle = 'medium';
      }
      const hours12: Intl.DateTimeFormatOptions = is12Hour(this._config, this._hass)
        ? { hour12: true }
        : { hourCycle: 'h23' };
      options = { ...options, ...hours12 };
      const lang = getLang(this._config, this._hass);
      points.push({
        coord,
        symbol: 'circle',
        symbolSize: 0,
        label: {
          show: true,
          position,
          distance: 26,
          formatter: `${Intl.DateTimeFormat(lang, options).format(this._chartTime(value[0]))}`,
          color: txtColorTime,
          backgroundColor: bgColorTime.toHexString(),
          borderRadius: 2,
          padding: [2, 4],
          fontSize: 8,
          fontWeight: 200,
        },
      });
    }
    return points;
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
    return this._yAxisConfig.map((yaxis) => {
      const result: MinMax = {};
      if (yaxis.min_type === minmax_type.FIXED) result.min = yaxis.min as number;
      if (yaxis.max_type === minmax_type.FIXED) result.max = yaxis.max as number;
      // a plain `auto` bound is left to ECharts, which rounds it to a nice value
      const computeMin =
        yaxis.min_type !== minmax_type.FIXED && (yaxis.min_type !== minmax_type.AUTO || yaxis.align_to !== undefined);
      const computeMax =
        yaxis.max_type !== minmax_type.FIXED && (yaxis.max_type !== minmax_type.AUTO || yaxis.align_to !== undefined);
      if (!computeMin && !computeMax) return result;
      const series = this._config ? axisSeries(this._config, yaxis, hidden) : [];
      const minMax = series.map(({ index: id }) => {
        const lMinMax = this._graphs?.[id]?.minMaxWithTimestampForYAxis(...this._seriesWindow(id, start, end));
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
      const current = graph.lastStateText;
      // Colors are given in row order, so that a state gets the same color in the header and the chart
      const colorOf = (state: string) => computeColor(colors.color(state, serie.state_map), this);
      if (serie.show.in_chart) {
        row.name = names[rows.length] ?? '';
        rows.push(row);
      }
      headerText[index] =
        current === null ? null : { label: stateLabel(current, serie.state_map, format), color: colorOf(current) };
    });
    this._headerText = headerText;
    return timelineSeries(
      rows,
      colors,
      (color) => computeColor(color, this),
      computeColor('var(--primary-text-color)', this),
    );
  }

  // Home Assistant's own text for a state of the series' entity or attribute ("Open" for a door's "on")
  private _stateFormatter(serie: ChartCardSeriesConfig): ((state: string) => string) | undefined {
    const hass = this._hass as
      | (HomeAssistant & {
          formatEntityState?: (stateObj: HassEntityState, state?: string) => string;
          formatEntityAttributeValue?: (stateObj: HassEntityState, attribute: string, value?: unknown) => string;
        })
      | undefined;
    const stateObj = hass?.states[serie.entity];
    // With a transform, the states are the transform's results, not the entity's: shown as they are
    if (!hass || !stateObj || serie.transform) return undefined;
    const attribute = serie.attribute;
    if (attribute) {
      if (!hass.formatEntityAttributeValue) return undefined;
      return (state) => hass.formatEntityAttributeValue?.(stateObj, attribute, state) ?? state;
    }
    if (!hass.formatEntityState) return undefined;
    return (state) => hass.formatEntityState?.(stateObj, state) ?? state;
  }

  private _computeHeaderStateColor(serie: ChartCardSeriesConfig, value: number | null): string {
    let color = '';
    if (this._config?.header?.colorize_states) {
      if (
        serie.show.header_color_threshold &&
        serie.thresholds &&
        serie.thresholds.length > 0 &&
        value !== null
      ) {
        color = headerThresholdColor(serie, value, this._headerColors[serie.index], this) || '';
      } else {
        // The color is used as-is here: when it is a CSS variable, the browser resolves it itself, and computeColor()
        // reads those variables from this very element, so the chart and the header always match.
        return this._headerColors && this._headerColors.length > 0 ? `color: ${this._headerColors[serie.index]};` : '';
      }
    }
    return color ? `color: ${color};` : '';
  }

  private _computeLastState(value: number | null, index: number): string | number | null {
    if (value === null) return value;
    return myFormatNumber(value, this._hass?.locale, this._config?.series[index].float_precision);
  }

  /*
    Makes the chart end at the last timestamp of the data when everything displayed is a
    column and group_by is enabled for every serie, unless a serie is drawn at the middle or
    the end of its buckets (group_by.align). With `aligned: false`, the start of the last
    bucket whatever the align, which is where column padding stops.
  */
  private _findEndOfChart(end: Date, brush: boolean, aligned = true): number {
    const series = (brush ? this._config?.series_in_brush : this._config?.series_in_graph) || [];
    // `end` is in chart time, which the browser's time zone shows: calendar durations are counted there.
    return groupedChartEnd(end.getTime(), chartBuckets(series, aligned));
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
    // shows only that series, or every series again
    const own = gestureAction(actions, action)?.action;
    if (own === TOGGLE_SERIES || own === ISOLATE_SERIES) {
      if (chartName !== undefined) {
        // The series' compared periods go with it
        const compared = this._comparedInChart(index);
        if (own === TOGGLE_SERIES) this._toggleSeries(chartName, compared);
        else this._isolateSeries(chartName, compared);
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
    return sectionGridOptions(this._rawConfig?.section_mode, !!this._rawConfig && isRangeBar(this._rawConfig));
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
    return document.createElement('echarts-card-editor');
  }
}

// Configure the preview in the Lovelace card picker
window.customCards = window.customCards || [];
window.customCards.push({
  type: 'echarts-card',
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
