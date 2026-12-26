import { css, CSSResultGroup } from 'lit';

export const stylesCard: CSSResultGroup = css`
  ha-card {
    overflow: hidden;
    position: relative;
  }

  /* A column: the content takes the room HA's own title (header.standard_format) leaves, not the whole card,
     which pushed the bottom of the chart out of the card (#1314) */
  ha-card.section {
    height: 100%;
    display: flex;
    flex-direction: column;
  }

  /* A range bar: its range_selector alone, centred in its cell of a section */
  ha-card.range-bar .wrapper {
    height: 100%;
    align-content: center;
    /* No row for a chart: in a section it would keep its minimum height under the bar */
    grid-template-areas: 'header' 'range' 'range-bottom';
    grid-template-rows: auto auto auto;
  }
  ha-card.range-bar .range {
    padding-bottom: 4px;
  }

  /* show.background: false */
  ha-card.no-background {
    background: none;
    border: none;
    box-shadow: none;
  }

  .wrapper {
    /* A floating header is placed on the card's content: under Home Assistant's title (standard_format) */
    position: relative;
    display: grid;
    /* range / range-bottom: the range_selector's top and bottom places, no height when empty */
    grid-template-areas: 'header' 'range' 'graph' 'range-bottom';
    /* minmax(0, …): a plain 1fr can't get narrower than its widest item, so a range selector, title or legend wider than
       the card would make the column, and the chart in it, wider than the card */
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: min-content min-content 1fr min-content;
  }
  /* header.position: the states in their own area, around the chart */
  .wrapper.states-bottom {
    grid-template-areas: 'header' 'range' 'graph' 'states' 'range-bottom';
    grid-template-rows: min-content min-content 1fr min-content min-content;
  }
  /* On a side, the states are as wide as their content, up to 40% of the card */
  .wrapper.states-left {
    grid-template-areas: 'header header' 'range range' 'states graph' 'range-bottom range-bottom';
    grid-template-columns: fit-content(40%) minmax(0, 1fr);
  }
  .wrapper.states-right {
    grid-template-areas: 'header header' 'range range' 'graph states' 'range-bottom range-bottom';
    grid-template-columns: minmax(0, 1fr) fit-content(40%);
  }
  /* A table beside the chart takes half the card: its names are cut first, then its last columns */
  .wrapper.states-left.header-table,
  .wrapper.states-right.header-table {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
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
  /* At the bottom, right under the chart: the same space above the states in every mode. A stacked state has the
     leading of its large value above it, a table the padding of its cells and the leading of its first row, a compact
     state the leading of its line (in em: they follow header.size). The box moves, not the states in it: it hides
     what goes past its edges */
  .wrapper.states-bottom #states-box {
    margin-top: calc(1px - 0.25em * var(--ac-header-scale, 1));
  }
  .wrapper.states-bottom.header-stacked #states-box {
    margin-top: calc(-3px - 0.57em * var(--ac-header-scale, 1));
  }
  .wrapper.states-bottom.header-table #states-box {
    margin-top: calc(-4px - 0.2em * var(--ac-header-scale, 1));
  }
  /* With range_selector pieces (layout: header): they have no leading to move into, and wrap above the states on a
     narrow card */
  .wrapper.states-bottom #states-box.with-range {
    margin-top: 0;
  }
  /* The minimal layout's plot goes down to the bottom of its box: no room under it to move into */
  ha-card.minimal .wrapper.states-bottom #states-box {
    margin-top: 0;
  }
  /* The minimal layout's chart has no padding: room between it and the states */
  ha-card.minimal .states-left #states-box {
    padding-right: 8px;
  }
  ha-card.minimal .states-right #states-box {
    padding-left: 8px;
  }
  ha-card.section #states-box {
    overflow-y: auto;
  }
  /* Stacked in a column: states_align is vertical */
  .states-left div#header__states,
  .states-right div#header__states {
    flex-flow: column nowrap;
    align-items: stretch;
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

  /* The slices of a polar area or a funnel, as a legend: at most half of the card with the title, they scroll */
  ha-card.section .wrapper.header-slices {
    grid-template-rows: fit-content(50%) min-content 1fr min-content;
  }
  ha-card.section .wrapper.header-slices.states-bottom {
    grid-template-rows: min-content min-content 1fr fit-content(40%) min-content;
  }
  ha-card.section .wrapper.header-slices #header:not(.floating) {
    overflow-y: auto;
  }
  /* A negative margin would leave some pixels to scroll: a scrollbar on every card */
  ha-card.section .wrapper.header-slices #header #header__states {
    margin-bottom: 0;
  }

  /* header.size, and the CSS variables a theme or card-mod can set, which win over the preset */
  .wrapper.header-small {
    --ac-header-scale: 0.8;
  }
  .wrapper.header-large {
    --ac-header-scale: 1.25;
  }

  ha-card.section .wrapper {
    flex: 1 1 0;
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
    /* ...but such a column must still take all the room it's given, or an empty sidebar takes part of it.
       min-width: 0 keeps the min-content at 0, so this never overflows */
    contain-intrinsic-inline-size: 100000px;
  }
  ha-card.section #graph-wrapper {
    min-height: 0;
  }

  #graph {
    width: 100%;
    position: relative;
  }
  /* The room of a chart not drawn yet (reserved-height.ts) */
  #graph:empty::before {
    content: '';
    display: block;
    padding-top: var(--ac-height);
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
  #zoom-reset,
  #zoom-pan {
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
  #zoom-reset:hover,
  #zoom-pan:hover {
    color: var(--primary-text-color);
  }
  #zoom-pan {
    right: 40px;
  }
  #zoom-pan.on {
    color: var(--primary-color);
  }
  /* The pan button is on. ECharts sets its own cursor on the chart's elements */
  #graph.panning,
  #graph.panning * {
    cursor: grab !important;
  }
  #graph.panning.grabbing,
  #graph.panning.grabbing * {
    cursor: grabbing !important;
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
  #legend.pending {
    visibility: hidden;
  }
  #legend.top {
    padding: 4px 12px 0px;
  }
  .legend__item {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    cursor: pointer;
    -webkit-user-select: none;
    user-select: none;
    /* a long press shows only that series: no callout on iOS */
    -webkit-touch-callout: none;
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
  /* Under HA's own title, which already leaves room below it, like HA's cards (#1314) */
  ha-card[header] #header {
    padding-top: 0;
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

  /* Reached with the keyboard: the ring inside, or the header cuts it */
  #states__state:focus-visible {
    outline-offset: -2px;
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
  /* A place of range_selector.layout: its start, center and end, which wrap on lines of their own when they don't fit */
  .range {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
  }
  .range-zone {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
  }
  .range-zone > * {
    margin: 2px 4px;
  }
  /* Not wider than the card: the text between the arrows is cut instead */
  .range-zone {
    max-width: 100%;
  }
  #header__top > #range-title {
    min-width: 0;
    max-width: 100%;
  }
  /* Beside the presets as long as the text fits on two lines (flex-basis), up to the room of the text on one */
  .range-zone > .range-nav {
    flex: 1 1 auto;
    flex-basis: min-content;
    min-width: 0;
    max-width: max-content;
  }
  /* Beside the chart, what is too wide has to overflow: the states then go on top */
  .states-left #range-header > .range-zone,
  .states-right #range-header > .range-zone {
    max-width: none;
  }
  .states-left #range-header .range-nav,
  .states-right #range-header .range-nav {
    min-width: auto;
  }
  /* Grow from 0 on both sides: the center stays in the middle of the line */
  .range-start,
  .range-end {
    flex: 1 1 0px;
  }
  .range-end {
    justify-content: flex-end;
  }
  .range-center {
    justify-content: center;
  }
  #range-top {
    grid-area: range;
    padding: 4px 12px 0px;
  }
  #range-bottom {
    grid-area: range-bottom;
    padding: 4px 12px 0px;
  }
  /* At the bottom: room under the buttons, as much as above them, so that they don't touch the bottom of the card */
  ha-card:not(.range-bar) #range-bottom {
    padding-bottom: 6px;
  }
  /* With the states: they take the room left, the pieces keep their size */
  #range-header > .range-zone {
    flex: 0 1 auto;
  }
  /* On a line of its own when the card is narrow: still at the end */
  #range-header > .range-end {
    margin-left: auto;
  }
  /* No negative margin: the states would go under the pieces (a stacked state's margin is 1px, a table's 0) */
  #range-header > #header__states {
    flex: 1 1 0px;
    margin: 0px;
  }
  /* On a line: they share it with the pieces (a table cuts its names), the pieces wrap under them past 60% of it */
  .wrapper:not(.states-left):not(.states-right) #range-header > #header__states {
    min-width: 40%;
  }
  /* In a column beside the chart: start above the states, end at the bottom */
  .states-left #range-header,
  .states-right #range-header {
    flex-direction: column;
    align-items: stretch;
    height: 100%;
  }
  .states-left #range-header > #header__states,
  .states-right #range-header > #header__states {
    height: auto;
    min-height: 0;
  }
  /* Outside a section the card is as high as its content: the states keep their height, the row grows for them */
  ha-card:not(.section) .states-left #range-header > #header__states,
  ha-card:not(.section) .states-right #range-header > #header__states {
    flex: 1 0 auto;
  }
  /* Aligned as the states, and what is too wide goes past the right edge, where it is seen (the states then go on top) */
  .states-left #range-header > .range-zone,
  .states-right #range-header > .range-zone {
    justify-content: flex-start;
    margin-left: 0px;
  }
  /* In a section the states scroll, not the pieces around them */
  ha-card.section #states-box.with-range {
    overflow: hidden;
  }
  ha-card.section #range-header > #header__states {
    overflow-y: auto;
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
  /* As wide as its pieces, which then don't grow: a width from a flex-basis of 0 would wrap them */
  #range-title > .range-zone {
    flex: 0 1 auto;
  }
  #header__top > #range-title {
    padding: 0px 16px 5px 0px;
    margin-left: auto;
  }
  .range-nav {
    display: flex;
    align-items: center;
  }
  .range-arrow {
    flex: none;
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
    /* On two lines after the dash of a range when it doesn't fit on one (breakAfterDash) */
    line-height: 15px;
    word-break: keep-all;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 13px;
    font-weight: 500;
    color: var(--primary-text-color);
  }
  /* The room of the widest text the arrows can show, on no height: they don't move from a period to the next */
  .range-label::after {
    content: attr(data-widest);
    display: block;
    height: 0px;
    overflow: hidden;
    visibility: hidden;
    white-space: pre-line;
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
  /* range_selector.compare with several periods: a menu of checkboxes under its button */
  .range-compare-count {
    margin-left: 4px;
  }
  #compare-menu {
    position: fixed;
    /* Placed by top and left only: the browser's inset would win over left in right-to-left languages */
    right: auto;
    bottom: auto;
    margin: 0;
    padding: 0;
    border: none;
    border-radius: 12px;
    background: var(--card-background-color, white);
    color: var(--primary-text-color);
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
  }
  #compare-menu::backdrop {
    background: transparent;
  }
  .compare-menu {
    display: flex;
    flex-direction: column;
    padding: 6px 0;
  }
  .compare-menu label {
    display: flex;
    align-items: center;
    padding: 6px 16px 6px 12px;
    cursor: pointer;
    font-size: 14px;
    white-space: nowrap;
  }
  .compare-menu label:hover {
    background: rgba(127, 127, 127, 0.15);
  }
  .compare-menu input {
    margin: 0 10px 0 0;
    width: 18px;
    height: 18px;
    accent-color: var(--primary-color);
    cursor: pointer;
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
  .compare__vs {
    color: var(--secondary-text-color);
    white-space: nowrap;
  }
  /* Arrows are drawn small in most fonts */
  .compare__arrow {
    margin-right: 2px;
    font-size: 0.9em;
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

  /* header.mode: compact: the name, value and stats of a series on one line. A name alone on the line of the others */
  #header__states.mode-compact {
    align-items: baseline;
  }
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
  /* The states' box only takes back the padding under them, or the header cuts the tails of their letters */
  #header #header__states.mode-compact {
    margin-bottom: -2px;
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

  /* header.show_dots, on by default with layout: modern: a dot of the series' color before its name */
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
