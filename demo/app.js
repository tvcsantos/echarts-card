// The demo dashboard: a sections view of Home Assistant, the views in views/*.yaml, the data from fake-hass.js.
import { dump, load } from 'https://cdn.jsdelivr.net/npm/js-yaml@4.1.0/dist/js-yaml.mjs';
import { FakeHass } from './fake-hass.js';
import './ha-elements.js';

const VIEWS = ['home', 'chart-types', 'features', 'layouts'];
// How often the simulated sensors report to the cards
const TICK = 30 * 1000;

const fake = new FakeHass();
let darkMode = matchMedia('(prefers-color-scheme: dark)').matches;
let hass = fake.hass({ darkMode });
const cards = new Set();

// The card: the build published with the demo in the documentation, else the one of the checkout (`npm run build`)
async function loadCard() {
  try {
    await import('./echarts-card.js');
    // In the documentation (docs/source/demo): back to the documentation of the same version
    document.getElementById('docs-link').href = '../';
  } catch {
    await import('../dist/echarts-card.js');
  }
  await customElements.whenDefined('echarts-ha-card');
}

// ---- Cards

const el = (tag, className, children = []) => {
  const e = document.createElement(tag);
  if (className) e.className = className;
  e.append(...children);
  return e;
};
const icon = (name) => el('i', `mdi mdi-${String(name).replace(/^mdi:/, '')}`);

/** A card of the dashboard, as Home Assistant creates it; `grid`: in a section's grid, else in a stack */
function createCard(config, grid) {
  switch (config.type) {
    case 'heading': {
      const heading = el('div', 'heading', config.icon ? [icon(config.icon)] : []);
      heading.append(el('h2', '', [config.heading ?? '']));
      if (config.subtitle) heading.append(el('span', 'subtitle', [config.subtitle]));
      return heading;
    }
    case 'markdown': {
      const card = document.createElement('ha-card');
      if (config.title) card.header = config.title;
      const body = el('div', 'markdown');
      body.innerHTML = markdown(config.content ?? '');
      card.append(body);
      return card;
    }
    case 'button': {
      const card = document.createElement('ha-card');
      const body = el('div', 'button-card', [icon(config.icon ?? 'gesture-tap'), el('span', '', [config.name ?? ''])]);
      body.addEventListener('click', () => runAction(card, config.tap_action));
      card.append(body);
      return card;
    }
    case 'grid': {
      const buttons = el('div', 'buttons');
      buttons.style.gridTemplateColumns = `repeat(${config.columns ?? 3}, minmax(0, 1fr))`;
      buttons.append(...config.cards.map((c) => createCard(c, false)));
      return buttons;
    }
    case 'vertical-stack': {
      const stack = el('div', 'stack');
      stack.append(...config.cards.map((c) => createCard(c, false)));
      return stack;
    }
    case 'custom:echarts-ha-card': {
      const card = document.createElement('echarts-ha-card');
      try {
        // No cache: the history is made in the page, and the browser would keep it after the simulation changed
        card.setConfig({ cache: false, ...config });
      } catch (e) {
        return errorCard(e, config);
      }
      if (grid) card.layout = 'grid';
      card.hass = hass;
      cards.add(card);
      return card;
    }
    default:
      return errorCard(new Error(`The demo has no ${config.type} card`), config);
  }
}

function errorCard(error, config) {
  const card = document.createElement('ha-card');
  const body = el('div', 'markdown');
  body.innerHTML = `<p style="color: var(--error-color)"><b>${escape(error.message)}</b></p><pre>${escape(dump(config))}</pre>`;
  card.append(body);
  return card;
}

/**
 * A cell of a section's grid: its columns and rows, as Home Assistant's sections view sizes it. `saved` keeps a
 * configuration changed in the dialog.
 */
function createCell(config, saved) {
  const cell = el('div', 'cell');
  const fill = () => {
    cards.forEach((card) => !card.isConnected && cards.delete(card));
    const card = createCard(config, true);
    const options = card.getGridOptions?.() ?? {};
    const given = config.grid_options ?? {};
    const columns = config.type === 'heading' ? 12 : (given.columns ?? options.columns ?? 12);
    let rows = config.type === 'heading' ? 'auto' : (given.rows ?? options.rows ?? 'auto');
    if (typeof rows === 'number') rows = Math.max(rows, options.min_rows ?? 1);
    cell.style.gridColumn = `span ${columns === 'full' ? 12 : columns}`;
    cell.classList.toggle('fixed', typeof rows === 'number');
    cell.style.height =
      typeof rows === 'number' ? `calc(${rows} * var(--row-height) + ${rows - 1} * var(--row-gap))` : '';
    cell.style.gridRow = typeof rows === 'number' ? `span ${rows}` : '';
    cell.replaceChildren(card);
    if (!['heading', 'markdown', 'grid', 'button'].includes(config.type)) {
      const edit = el('button', 'edit', [icon('code-braces')]);
      edit.type = 'button';
      edit.title = 'Show the configuration';
      edit.addEventListener('click', () =>
        openEditor(config, (changed) => {
          config = changed;
          saved(changed);
          fill();
        }),
      );
      cell.append(edit);
    }
  };
  fill();
  return cell;
}

// ---- Views

async function loadViews() {
  return Promise.all(
    VIEWS.map(async (name) => {
      const res = await fetch(`views/${name}.yaml`);
      return { ...load(await res.text()), path: name };
    }),
  );
}

function showView(views, { keepScroll = false } = {}) {
  const path = location.hash.slice(1) || views[0].path;
  const view = views.find((v) => v.path === path) ?? views[0];
  document.querySelectorAll('#tabs a').forEach((a) => a.classList.toggle('active', a.dataset.path === view.path));
  document.title = `${view.title} – echarts-card demo`;
  cards.clear();
  const sections = el('div', 'sections');
  sections.dataset.maxColumns = view.max_columns ?? 3;
  for (const section of view.sections) {
    const s = el('div', 'section');
    s.dataset.span = section.column_span ?? 1;
    s.append(...section.cards.map((card, i) => createCell(card, (changed) => (section.cards[i] = changed))));
    sections.append(s);
  }
  document.getElementById('view').replaceChildren(sections);
  layoutColumns();
  if (!keepScroll) scrollTo(0, 0);
}

/** As many columns as fit, from 1 to the view's max_columns; a section spans at most all of them */
function layoutColumns() {
  const sections = document.querySelector('.sections');
  if (!sections) return;
  const width = document.getElementById('view').clientWidth - 32;
  const count = Math.max(1, Math.min(Number(sections.dataset.maxColumns), Math.floor((width + 32) / (340 + 32))));
  sections.style.setProperty('--column-count', count);
  sections
    .querySelectorAll('.section')
    .forEach((s) => (s.style.gridColumn = `span ${Math.min(count, Number(s.dataset.span))}`));
}

// ---- The configuration dialog

function openEditor(config, apply) {
  const dialog = document.getElementById('editor');
  const textarea = document.getElementById('yaml');
  const error = document.getElementById('yaml-error');
  const original = dump(config, { lineWidth: -1, noRefs: true });
  textarea.value = original;
  error.hidden = true;
  document.getElementById('save').onclick = () => {
    try {
      const changed = load(textarea.value);
      if (!changed || typeof changed !== 'object' || !changed.type)
        throw new Error('A card needs a type: custom:echarts-ha-card');
      apply(changed);
      dialog.close();
    } catch (e) {
      error.textContent = e.message;
      error.hidden = false;
    }
  };
  document.getElementById('reset').onclick = () => {
    textarea.value = original;
    error.hidden = true;
  };
  document.getElementById('copy').onclick = async () => {
    await navigator.clipboard.writeText(textarea.value);
    toast('Copied: paste it in a card of your dashboard (Edit → Add card → Manual)');
  };
  dialog.showModal();
  textarea.focus();
  textarea.setSelectionRange(0, 0);
  textarea.scrollTop = 0;
}

// ---- Actions: what Home Assistant would do

function runAction(source, action) {
  if (!action) return;
  if (action.action === 'fire-dom-event') {
    source.dispatchEvent(new CustomEvent('ll-custom', { detail: action, bubbles: true, composed: true }));
  } else if (action.action === 'url' && action.url_path) {
    window.open(action.url_path, '_blank', 'noopener');
  } else {
    toast(`Home Assistant would run: ${action.action}`);
  }
}

document.addEventListener('hass-action', (ev) => {
  const { config, action } = ev.detail;
  const run = config?.[`${action}_action`] ?? (action === 'tap' ? { action: 'more-info' } : undefined);
  if (!run || run.action === 'none') return;
  if (run.action === 'more-info') {
    const entity = run.entity ?? config.entity;
    const state = hass.states[entity];
    toast(
      entity
        ? `More info: ${state?.attributes.friendly_name ?? entity} is ${hass.formatEntityState(state)}`
        : 'More info',
    );
  } else runAction(ev.composedPath()[0], run);
});

let toastTimer;
function toast(text) {
  const t = document.getElementById('toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.hidden = true), 3500);
}

// ---- Small helpers

const escape = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Enough Markdown for the text cards: paragraphs, ### titles, lists, **bold**, `code` and [links](url) */
function markdown(text) {
  const inline = (s) =>
    escape(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  return text
    .trim()
    .split(/\n\s*\n/)
    .map((block) => {
      if (block.startsWith('### ')) return `<h3>${inline(block.slice(4))}</h3>`;
      if (/^- /.test(block))
        return `<ul>${block
          .split(/\n- /)
          .map((li) => `<li>${inline(li.replace(/^- /, ''))}</li>`)
          .join('')}</ul>`;
      return `<p>${inline(block)}</p>`;
    })
    .join('');
}

function applyTheme() {
  document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
}

// ---- Start

async function main() {
  applyTheme();
  const [views] = await Promise.all([loadViews(), loadCard()]);
  const tabs = document.getElementById('tabs');
  for (const view of views) {
    const a = el('a', '', [icon(view.icon ?? 'view-dashboard'), el('span', '', [view.title])]);
    a.href = `#${view.path}`;
    a.dataset.path = view.path;
    tabs.append(a);
  }
  showView(views);
  addEventListener('hashchange', () => showView(views));
  addEventListener('resize', layoutColumns);
  document.getElementById('theme').addEventListener('click', () => {
    darkMode = !darkMode;
    applyTheme();
    hass = fake.hass({ darkMode });
    // The cards read the theme's colors when they draw: draw them again
    showView(views, { keepScroll: true });
  });
  // The sensors report: new states and history for the cards
  setInterval(() => {
    fake.advance(Date.now());
    hass = fake.hass({ darkMode });
    cards.forEach((card) => (card.hass = hass));
  }, TICK);
}

main().catch((e) => {
  document.getElementById('view').innerHTML =
    `<p style="padding: 24px; color: var(--error-color)">${escape(e.message)}</p>`;
  console.error(e);
});
