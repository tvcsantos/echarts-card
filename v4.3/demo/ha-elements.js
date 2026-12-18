// The few Home Assistant elements the card uses: `ha-card` (styles copied from HA 2026.12) and `ha-icon`, drawn with
// the Material Design Icons font.

export const MDI_CSS = 'https://cdn.jsdelivr.net/npm/@mdi/font@7.4.47/css/materialdesignicons.min.css';

class HaCard extends HTMLElement {
  static observedAttributes = ['header'];

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    const style = new CSSStyleSheet();
    style.replaceSync(`
      :host {
        background: var(--ha-card-background, var(--card-background-color, white));
        box-shadow: var(--ha-card-box-shadow, none);
        box-sizing: border-box;
        border-radius: var(--ha-card-border-radius, var(--ha-border-radius-lg));
        border-width: var(--ha-card-border-width, 1px);
        border-style: solid;
        border-color: var(--ha-card-border-color, var(--divider-color, #e0e0e0));
        color: var(--primary-text-color);
        display: block;
        position: relative;
        transition: all 0.3s ease-out;
      }
      .card-header {
        color: var(--ha-card-header-color, var(--primary-text-color));
        font-family: var(--ha-card-header-font-family, inherit);
        font-size: var(--ha-card-header-font-size, var(--ha-font-size-2xl));
        letter-spacing: -0.012em;
        line-height: var(--ha-line-height-condensed);
        padding: var(--ha-space-5) var(--ha-space-4) var(--ha-space-6);
        font-weight: var(--ha-font-weight-normal);
        margin-block: 0px;
        display: block;
      }`);
    root.adoptedStyleSheets = [style];
    this.render();
  }

  attributeChangedCallback() {
    this.render();
  }

  get header() {
    return this.getAttribute('header');
  }

  set header(value) {
    if (value === null || value === undefined) this.removeAttribute('header');
    else this.setAttribute('header', value);
  }

  render() {
    const root = this.shadowRoot;
    root.replaceChildren();
    const title = this.getAttribute('header');
    if (title) {
      const h1 = document.createElement('h1');
      h1.className = 'card-header';
      h1.textContent = title;
      root.append(h1);
    }
    root.append(document.createElement('slot'));
  }
}

class HaIcon extends HTMLElement {
  static observedAttributes = ['icon'];

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<link rel="stylesheet" href="${MDI_CSS}">
      <style>
        :host { display: inline-flex; align-items: center; justify-content: center; vertical-align: middle;
          width: var(--mdc-icon-size, 24px); height: var(--mdc-icon-size, 24px); fill: currentColor; }
        i { font-size: var(--mdc-icon-size, 24px); line-height: 1; }
      </style><i></i>`;
  }

  attributeChangedCallback() {
    this.render();
  }

  get icon() {
    return this._icon ?? this.getAttribute('icon');
  }

  set icon(value) {
    this._icon = value;
    this.render();
  }

  connectedCallback() {
    this.render();
  }

  render() {
    const name = (this.icon ?? '').replace(/^mdi:/, '');
    this.shadowRoot.querySelector('i').className = name ? `mdi mdi-${name}` : '';
  }
}

if (!customElements.get('ha-card')) customElements.define('ha-card', HaCard);
if (!customElements.get('ha-icon')) customElements.define('ha-icon', HaIcon);
