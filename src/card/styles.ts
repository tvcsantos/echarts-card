import { css, CSSResultGroup } from 'lit';

export const stylesCard: CSSResultGroup = css`
  ha-card {
    overflow: hidden;
    position: relative;
  }

  ha-card.section {
    height: 100%;
  }

  /* A range bar: its range_selector alone, centred in its cell of a section */
  ha-card.range-bar .wrapper {
    height: 100%;
    align-content: center;
    /* No row for a chart: in a section it would keep its minimum height under the bar */
    grid-template-areas: 'header' 'range';
    grid-template-rows: auto auto;
  }
  ha-card.range-bar #range {
    padding-bottom: 4px;
  }

  /* show.background: false */
  ha-card.no-background {
    background: none;
    border: none;
    box-shadow: none;
  }

  .wrapper {
    display: grid;
    grid-template-areas: 'header' 'range' 'graph';
    /* minmax(0, …): a plain 1fr can't get narrower than its widest item, so a range selector, title or legend wider than
       the card would make the column, and the chart in it, wider than the card */
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: min-content min-content 1fr;
  }
  .wrapper.range-bottom {
    grid-template-areas: 'header' 'graph' 'range';
    grid-template-rows: min-content 1fr min-content;
  }
  /* header.position: the states in their own area, around the chart */
  .wrapper.states-bottom {
    grid-template-areas: 'header' 'range' 'graph' 'states';
    grid-template-rows: min-content min-content 1fr min-content;
  }
  .wrapper.states-bottom.range-bottom {
    grid-template-areas: 'header' 'graph' 'states' 'range';
    grid-template-rows: min-content 1fr min-content min-content;
  }
  /* On a side, the states are as wide as their content, up to 40% of the card */
  .wrapper.states-left {
    grid-template-areas: 'header header' 'range range' 'states graph';
    grid-template-columns: fit-content(40%) minmax(0, 1fr);
  }
  .wrapper.states-right {
    grid-template-areas: 'header header' 'range range' 'graph states';
    grid-template-columns: minmax(0, 1fr) fit-content(40%);
  }
  /* A table beside the chart takes half the card: its names are cut first, then its last columns */
  .wrapper.states-left.header-table,
  .wrapper.states-right.header-table {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  }
  .wrapper.states-left.range-bottom {
    grid-template-areas: 'header header' 'states graph' 'range range';
  }
  .wrapper.states-right.range-bottom {
    grid-template-areas: 'header header' 'graph states' 'range range';
  }
  #states-box {
    grid-area: states;
    min-width: 0;
    min-height: 0;
    overflow: hidden;
    padding: 4px 16px 8px;
  }
  .states-left #states-box {
    padding: 8px 0px 8px 16px;
  }
  .states-right #states-box {
    padding: 8px 16px 8px 0px;
  }
  ha-card.section #states-box {
    overflow-y: auto;
  }
  /* Stacked in a column: states_align is vertical */
  .states-left div#header__states,
  .states-right div#header__states {
    flex-flow: column nowrap;
    height: calc(100% + 10px);
  }
  #header__states.valign-start {
    justify-content: flex-start;
  }
  #header__states.valign-center {
    justify-content: center;
  }
  #header__states.valign-end {
    justify-content: flex-end;
  }

  /* header.size, and the CSS variables a theme or card-mod can set, which win over the preset */
  .wrapper.header-small {
    --ac-header-scale: 0.8;
  }
  .wrapper.header-large {
    --ac-header-scale: 1.25;
  }

  ha-card.section .wrapper {
    height: 100%;
    min-width: 0;
    min-height: 0;
  }

  #graph-wrapper {
    position: relative;
    height: 100%;
    grid-area: graph;
    display: flex;
    flex-direction: column;
    /* A grid item doesn't shrink below its content by default: without this, a chart drawn wider once
       keeps that width and the card cuts off its right side */
    min-width: 0;
    /* The chart's width must not count in the width of a column sized by its content (sidebar view): the chart
       would make that column wider, and keep it so after the card gets narrower */
    contain: inline-size;
  }
  ha-card.section #graph-wrapper {
    min-height: 0;
  }

  #graph {
    width: 100%;
    position: relative;
  }
  /* focused by a zoom's drag, for Esc (see _zoomGestures): no ring around the chart */
  #graph:focus {
    outline: none;
  }

  /* zoom: the time window being selected, and the button that zooms back out */
  #zoom-selection {
    position: absolute;
    background: rgba(127, 127, 127, 0.2);
    border-left: 1px solid rgba(127, 127, 127, 0.6);
    border-right: 1px solid rgba(127, 127, 127, 0.6);
    pointer-events: none;
    box-sizing: border-box;
  }
  #zoom-reset {
    position: absolute;
    z-index: 1;
    top: 4px;
    right: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: var(--card-background-color, #fff);
    color: var(--secondary-text-color);
    cursor: pointer;
    --mdc-icon-size: 20px;
  }
  #zoom-reset:hover {
    color: var(--primary-text-color);
  }
  ha-card.section #graph {
    flex: 1 1 auto;
    min-height: 0;
  }

  #legend {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 2px 14px;
    padding: 0px 12px 8px;
    font-size: 12px;
    line-height: 20px;
  }
  #legend.top {
    padding: 4px 12px 0px;
  }
  .legend__item {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
    user-select: none;
    white-space: nowrap;
    max-width: 100%;
    /* lets a long name shrink (ellipsis) instead of overflowing the card */
    min-width: 0;
    outline: none;
  }
  .legend__item:focus-visible {
    text-decoration: underline;
  }
  .legend__item.hidden {
    opacity: 0.4;
  }
  .legend__marker {
    flex: none;
    width: 10px;
    height: 10px;
    border-radius: 50%;
  }
  .legend__name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .legend__value {
    font-weight: bold;
  }

  #header {
    padding: 8px 16px 0px;
    grid-area: header;
    overflow: hidden;
  }
  ha-card.section #header {
    min-width: 0;
  }
  #header.floating {
    position: absolute;
    top: 0px;
    left: 0px;
    right: 0px;
  }

  /* Like the title of HA's Heading card */
  #header__title {
    color: var(--ha-heading-card-title-color, var(--primary-text-color));
    font-size: var(
      --echarts-card-header-title-font-size,
      calc(var(--ac-header-scale, 1) * var(--ha-heading-card-title-font-size, var(--ha-font-size-l, 16px)))
    );
    font-weight: var(--ha-heading-card-title-font-weight, var(--ha-font-weight-normal, 400));
    letter-spacing: 0.1px;
    line-height: var(--ha-heading-card-title-line-height, var(--ha-line-height-normal, 1.6));
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    padding-bottom: 5px;
  }

  #header__states {
    font-size: var(--echarts-card-header-font-size, calc(var(--ac-header-scale, 1) * 1em));
    display: flex;
    justify-content: space-between;
    flex-flow: row wrap;
    margin: -5px;
  }

  #header__states > * {
    margin: 5px;
  }

  /* As wide as its content, so the last state ends on the right edge instead of running past it (#1248) */
  #states__state {
    flex: 0 1 auto;
    min-width: 10%;
    position: relative;
  }

  /* header.states_align */
  #header__states.align-start,
  #header__states.align-axis {
    justify-content: flex-start;
  }
  #header__states.align-center {
    justify-content: center;
  }
  #header__states.align-end {
    justify-content: flex-end;
  }
  #header__states.align-center #states__state {
    text-align: center;
  }
  #header__states.align-end #states__state,
  #header__states.align-axis #states__state.right {
    text-align: right;
    order: 2;
  }
  /* axis: an empty item between the two groups takes the free space, whatever the order of the series */
  #header__states.align-axis::before {
    content: '';
    order: 1;
    flex: 1 1 0;
  }
  #header__states.align-center #state__value {
    margin: 0 auto;
  }
  #header__states.align-end #state__value,
  #header__states.align-axis .right #state__value {
    margin-left: auto;
  }
  #header__states.align-center #state__stats {
    justify-content: center;
  }
  #header__states.align-end #state__stats,
  #header__states.align-axis .right #state__stats {
    justify-content: flex-end;
  }

  #header__title {
    position: relative;
  }
  #header__title > ha-icon {
    --mdc-icon-size: 1.125em;
    margin-right: 8px;
    vertical-align: top;
    /* centres the icon on the capitals rather than on the line box */
    position: relative;
    top: -1px;
  }

  /* range_selector: no flex gap, which older browsers lack (margins instead) */
  #range {
    grid-area: range;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    padding: 4px 12px 0px;
  }
  #range > * {
    margin: 2px 4px;
  }
  #range.align-start {
    justify-content: flex-start;
  }
  #range.align-center {
    justify-content: center;
  }
  #range.align-end {
    justify-content: flex-end;
  }
  #range.align-end:not(.nav-end) > .range-nav {
    margin-right: auto;
  }
  /* navigation.position: end, the arrows after the presets */
  #range.nav-end > .range-nav {
    order: 1;
  }
  #range.align-start.nav-end > .range-nav {
    margin-left: auto;
  }
  #header__top {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
  }
  #header__top > #header__title {
    flex: 1 1 auto;
    min-width: 0;
  }
  #header__top > #range {
    padding: 0px 16px 5px 0px;
    margin-left: auto;
  }
  .range-nav {
    display: flex;
    align-items: center;
  }
  .range-arrow {
    width: 32px;
    height: 32px;
    padding: 0px;
    border: 0px;
    border-radius: 50%;
    background: transparent;
    color: var(--primary-text-color);
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .range-arrow:disabled {
    opacity: 0.35;
    cursor: default;
  }
  .range-label {
    min-width: 7em;
    height: 32px;
    padding: 0px 4px;
    border: 0px;
    border-radius: 16px;
    background: transparent;
    font-family: inherit;
    cursor: pointer;
    text-align: center;
    white-space: nowrap;
    font-size: 13px;
    font-weight: 500;
    color: var(--primary-text-color);
  }
  .range-presets {
    display: inline-flex;
    border: 1px solid var(--divider-color);
    border-radius: 16px;
    overflow: hidden;
  }
  .range-preset {
    height: 30px;
    min-width: 36px;
    padding: 0px 10px;
    border: 0px;
    background: transparent;
    color: var(--primary-text-color);
    font-family: inherit;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }
  .range-preset + .range-preset {
    border-left: 1px solid var(--divider-color);
  }
  .range-preset.active {
    background: var(--primary-color);
    color: var(--text-primary-color, #fff);
  }
  .range-preset ha-icon {
    --mdc-icon-size: 18px;
  }
  .range-label:disabled {
    cursor: default;
  }
  .range-label:hover:not(:disabled),
  .range-arrow:hover:not(:disabled),
  .range-preset:hover:not(.active) {
    background: rgba(127, 127, 127, 0.15);
  }
  /* range_selector.compare with several periods: the select is invisible over the icon and count */
  .range-compare {
    position: relative;
  }
  .range-compare select {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    opacity: 0;
    cursor: pointer;
    font-size: 16px;
    z-index: 1;
  }
  .range-compare-count {
    margin-left: 4px;
  }
  .range-compare:not(.pointer) select:focus-visible + .range-preset {
    box-shadow: inset 0 0 0 2px var(--primary-color);
  }
  .range-select {
    height: 32px;
    padding: 0px 8px;
    border: 1px solid var(--divider-color);
    border-radius: 8px;
    background: var(--card-background-color);
    color: var(--primary-text-color);
    font-family: inherit;
    font-size: 13px;
  }
  /* The calendar's pop-up: a modal <dialog>, above everything. Margins, not flex gap (older browsers) */
  #calendar {
    width: calc(100% - 32px);
    max-width: 560px;
    box-sizing: border-box;
    padding: 20px;
    border: none;
    border-radius: var(--ha-card-border-radius, 12px);
    background: var(--card-background-color, #fff);
    color: var(--primary-text-color);
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.35);
  }
  #calendar::backdrop {
    background: rgba(0, 0, 0, 0.45);
  }
  .calendar-title {
    font-size: 18px;
    font-weight: 500;
    margin-bottom: 14px;
  }
  .calendar-body {
    display: flex;
  }
  .calendar-ranges {
    flex: 0 0 auto;
    display: flex;
    flex-direction: column;
    padding-right: 12px;
    margin-right: 16px;
    border-right: 1px solid var(--divider-color);
  }
  .calendar-range {
    height: 32px;
    padding: 0px 10px;
    margin-bottom: 2px;
    border: 0px;
    border-radius: 8px;
    background: transparent;
    color: var(--primary-text-color);
    font-family: inherit;
    font-size: 14px;
    text-align: left;
    white-space: nowrap;
    cursor: pointer;
  }
  .calendar-range[aria-pressed='true'] {
    background: var(--primary-color);
    color: var(--text-primary-color, #fff);
  }
  .calendar-range:hover:not([aria-pressed='true']) {
    background: rgba(127, 127, 127, 0.15);
  }
  .calendar-fields {
    flex: 1 1 auto;
    min-width: 0px;
  }
  .calendar-fields > * + * {
    margin-top: 12px;
  }
  .calendar-label {
    display: block;
    margin-bottom: 6px;
    font-size: 13px;
    color: var(--secondary-text-color);
  }
  .calendar-inputs {
    display: flex;
  }
  .calendar-inputs > input:first-child {
    flex: 1 1 auto;
    min-width: 0px;
    margin-right: 8px;
  }
  .calendar-inputs > input:last-child {
    flex: 0 0 110px;
  }
  #calendar input,
  #calendar select {
    height: 38px;
    box-sizing: border-box;
    padding: 0px 8px;
    border: 1px solid var(--divider-color);
    border-radius: 8px;
    background: var(--card-background-color, #fff);
    color: var(--primary-text-color);
    font-family: inherit;
    font-size: 14px;
  }
  #calendar select {
    width: 100%;
  }
  .calendar-hint,
  .calendar-error {
    margin: 0px;
    font-size: 12px;
    color: var(--secondary-text-color);
  }
  .calendar-error {
    font-size: 13px;
    color: var(--error-color, #db4437);
  }
  .calendar-actions {
    display: flex;
    justify-content: flex-end;
    margin-top: 16px;
  }
  .calendar-actions button {
    height: 36px;
    padding: 0px 16px;
    margin-left: 8px;
    border: 0px;
    border-radius: 18px;
    background: transparent;
    color: var(--primary-color);
    font-family: inherit;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
  }
  .calendar-actions button.apply {
    background: var(--primary-color);
    color: var(--text-primary-color, #fff);
  }
  .calendar-actions button:disabled {
    opacity: 0.4;
    cursor: default;
  }
  /* On a phone, the ranges become chips above the fields */
  @media (max-width: 600px) {
    .calendar-body {
      flex-direction: column;
    }
    .calendar-ranges {
      flex-direction: row;
      flex-wrap: wrap;
      padding: 0px;
      margin: 0px 0px 12px;
      border: 0px;
    }
    .calendar-range {
      height: 30px;
      margin: 0px 6px 6px 0px;
      border: 1px solid var(--divider-color);
      border-radius: 16px;
      font-size: 13px;
    }
  }
  .calendar-range:focus-visible,
  .calendar-actions button:focus-visible,
  #calendar input:focus-visible,
  #calendar select:focus-visible,
  .range-label:focus-visible,
  .range-arrow:focus-visible,
  .range-preset:focus-visible,
  .range-select:focus-visible {
    outline: 2px solid var(--primary-color);
    outline-offset: 1px;
  }

  /* The hover/press ripple fills its element: grow it by a few pixels around the content (padding),
     and take them back with a negative margin so the layout doesn't move */
  #header__title.actions,
  #states__state.actions {
    cursor: pointer;
    border-radius: 8px;
    padding: 4px;
  }
  #header__title.actions {
    margin: -4px -4px 1px;
  }
  #states__state.actions {
    margin: 1px;
  }

  #header__title.disabled,
  #states__state.disabled {
    pointer-events: none;
  }

  #state__value {
    display: table;
    white-space: nowrap;
  }

  #state__value > #state {
    font-size: var(--echarts-card-header-state-font-size, 1.8em);
    font-weight: 500;
    white-space: nowrap;
  }

  #state__value > #uom {
    font-size: 1em;
    font-weight: 400;
    opacity: 0.8;
    white-space: nowrap;
  }

  /* compare: the change against the previous period, beside the value */
  #state__value > #state__compare {
    margin-left: 6px;
    font-size: var(--echarts-card-header-stats-font-size, 0.75em);
    color: var(--secondary-text-color);
    white-space: nowrap;
  }
  #state__compare .stat__value {
    font-weight: 500;
  }

  #state__name {
    font-size: var(--echarts-card-header-name-font-size, 0.8em);
    font-weight: 300;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  /* A line under a row, for modern_tooltip.custom: lined up with the name, smaller and dimmer */
  .tooltip-sub {
    padding: 0 0 2px 16px;
    font-size: 0.9em;
    opacity: 0.75;
  }

  /* show.header_stats: a small line under the name */
  #state__stats {
    display: flex;
    column-gap: 8px;
    font-size: var(--echarts-card-header-stats-font-size, 0.75em);
    color: var(--secondary-text-color);
    white-space: nowrap;
  }
  /* The value stands out of its symbol, which keeps close to it: the gap is between the stats */
  /* Arrows and math signs are drawn small in most fonts */
  #state__stats .stat__symbol {
    font-size: 1.25em;
    line-height: 1;
  }
  #state__stats .stat__value {
    margin-left: 2px;
    font-weight: 500;
  }

  /* header.mode: compact: the name, value and stats of a series on one line */
  #header__states.mode-compact #states__state {
    display: flex;
    align-items: baseline;
    column-gap: 6px;
    /* Lines close together: no margin above and below, less room for the ripple */
    margin-top: 0px;
    margin-bottom: 0px;
    padding-top: 2px;
    padding-bottom: 2px;
    line-height: 1.4;
  }
  #header__states.mode-compact #state__name {
    order: -1;
    font-size: var(--echarts-card-header-name-font-size, 1em);
    min-width: 0;
  }
  #header__states.mode-compact #state__value > #state {
    font-size: var(--echarts-card-header-state-font-size, 1.15em);
  }

  /* header.mode: table: a row per series, a column per stat */
  table#header__states {
    display: table;
    width: 100%;
    margin: 0px;
    border-collapse: collapse;
  }
  table#header__states th,
  table#header__states td {
    padding: 2px 6px;
    text-align: right;
    white-space: nowrap;
  }
  table#header__states th {
    font-weight: 400;
    color: var(--secondary-text-color);
  }
  table#header__states th:first-child,
  table#header__states td:first-child {
    text-align: left;
    padding-left: 0px;
  }
  /* The name takes the room the values and stats leave, and is cut rather than widening the card */
  table#header__states td:first-child {
    width: 100%;
    max-width: 0px;
    /* min-width wins over max-width: a few letters of the name always show */
    min-width: 4em;
  }
  table#header__states td:first-child #state__name {
    font-size: var(--echarts-card-header-name-font-size, 1em);
  }
  table#header__states #state__value {
    display: block;
  }
  table#header__states #state__value > #state {
    font-size: var(--echarts-card-header-state-font-size, 1em);
  }
  table#header__states .stat__value {
    margin-left: 0px;
    font-size: var(--echarts-card-header-stats-font-size, 0.9em);
  }
  table#header__states tr.actions {
    cursor: pointer;
  }
  table#header__states tbody tr.actions:hover {
    background: rgba(127, 127, 127, 0.1);
  }

  /* layout: modern, when the header is the legend: a dot of the series' color before its name */
  .legend-dot {
    display: inline-block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    margin-right: 4px;
    vertical-align: middle;
  }
  /* A series hidden in the chart */
  #states__state.hidden {
    opacity: 0.4;
  }

  #last_updated {
    font-size: 0.63em;
    font-weight: 300;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    position: absolute;
    bottom: 0px;
    right: 4px;
    opacity: 0.5;
  }

  #version_info {
    font-size: 0.63em;
    font-weight: 300;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    position: absolute;
    bottom: 0px;
    left: 4px;
    opacity: 0.5;
  }

  /* spinner */
  #spinner-wrapper {
    position: absolute;
    top: 5px;
    right: 5px;
    height: 20px;
    width: 20px;
    opacity: 0.5;
    z-index: 1;
  }

  #spinner {
    position: relative;
  }

  .lds-ring,
  .lds-ring div {
    box-sizing: border-box;
  }
  .lds-ring {
    display: inline-block;
    position: relative;
    width: 20px;
    height: 20px;
  }
  .lds-ring div {
    box-sizing: border-box;
    display: block;
    position: absolute;
    width: 16px;
    height: 16px;
    margin: 2px;
    border: 2px solid var(--primary-text-color);
    border-radius: 50%;
    animation: lds-ring 1.2s cubic-bezier(0.5, 0, 0.5, 1) infinite;
    border-color: var(--primary-text-color) transparent transparent transparent;
  }
  .lds-ring div:nth-child(1) {
    animation-delay: -0.45s;
  }
  .lds-ring div:nth-child(2) {
    animation-delay: -0.3s;
  }
  .lds-ring div:nth-child(3) {
    animation-delay: -0.15s;
  }
  @keyframes lds-ring {
    0% {
      transform: rotate(0deg);
    }
    100% {
      transform: rotate(360deg);
    }
  }
`;
