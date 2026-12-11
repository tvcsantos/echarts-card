import { css, CSSResultGroup } from 'lit';

export const stylesCard: CSSResultGroup = css`
  ha-card {
    overflow: hidden;
    position: relative;
  }

  ha-card.section {
    height: 100%;
  }

  .wrapper {
    display: grid;
    grid-template-areas: 'header' 'graph';
    /* never wider than the card, even with long texts (title, states, legend) */
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: min-content 1fr;
  }
  ha-card.section .wrapper {
    height: 100%;
    min-width: 0;
    min-height: 0;
  }

  #graph-wrapper {
    height: 100%;
    grid-area: graph;
    display: flex;
    flex-direction: column;
  }
  ha-card.section #graph-wrapper {
    min-width: 0;
    min-height: 0;
  }

  #graph {
    width: 100%;
    position: relative;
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

  #header__title {
    color: var(--secondary-text-color);
    font-size: 16px;
    font-weight: 500;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    padding-bottom: 5px;
  }

  #header__states {
    display: flex;
    justify-content: space-between;
    flex-flow: row wrap;
    margin: -5px;
  }

  #header__states > * {
    margin: 5px;
  }

  #states__state {
    flex: 0 0 10%;
    max-width: 100%;
    position: relative;
  }

  #header__title {
    position: relative;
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
    font-size: 1.8em;
    font-weight: 500;
    white-space: nowrap;
  }

  #state__value > #uom {
    font-size: 1em;
    font-weight: 400;
    opacity: 0.8;
    white-space: nowrap;
  }

  #state__name {
    font-size: 0.8em;
    font-weight: 300;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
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
