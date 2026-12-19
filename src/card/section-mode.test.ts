import { describe, expect, it } from 'vitest';
import { RangeLayout, RangePlace } from '../interaction/range-layout';
import { cardRows, contentMinRows, sectionGridOptions, sectionMode } from './section-mode';

describe('sectionMode', () => {
  it('is on in a sections view, where Home Assistant gives the card the grid layout', () => {
    expect(sectionMode(undefined, 'grid')).toBe(true);
  });

  it('is off elsewhere: masonry, panel, inside a stack', () => {
    expect(sectionMode(undefined, undefined)).toBe(false);
    expect(sectionMode(undefined, 'panel')).toBe(false);
  });

  // rows: auto asks for a card as high as its content, which is what section_mode: false gives (#1313)
  it('is off when the card is as high as its content: grid_options.rows auto', () => {
    expect(sectionMode(undefined, 'grid', { rows: 'auto' })).toBe(false);
    expect(sectionMode(undefined, 'grid', { rows: 4, columns: 'full' })).toBe(true);
    expect(sectionMode(undefined, 'grid', { columns: 'full' })).toBe(true);
    expect(sectionMode(true, 'grid', { rows: 'auto' })).toBe(true);
  });

  it('follows section_mode when it is set', () => {
    expect(sectionMode(false, 'grid')).toBe(false);
    expect(sectionMode(true, undefined)).toBe(true);
  });
});

// RomRider/apexcharts-card#1383: a chart with a height of its own doesn't fill a cell: the card is as high as its
// content, as with rows: auto
describe('cardRows, the grid_options.rows the card follows', () => {
  it("is the user's grid_options.rows", () => {
    expect(cardRows({ grid_options: { rows: 4 } })).toBe(4);
    expect(cardRows({ grid_options: { rows: 'auto' } })).toBe('auto');
    expect(cardRows({})).toBeUndefined();
    expect(cardRows({ grid_options: { columns: 'full' } })).toBeUndefined();
  });

  it.each([360, '360', '250px', '20vh', '.5em', 'calc(100vh - 80px)'])('is auto with a height of %s', (height) => {
    expect(cardRows({ height })).toBe('auto');
    expect(cardRows({ height, grid_options: { columns: 'full' } })).toBe('auto');
  });

  it("keeps the user's rows over a height", () => {
    expect(cardRows({ height: 360, grid_options: { rows: 8 } })).toBe(8);
  });

  it('follows section_mode when it is set', () => {
    expect(cardRows({ height: 360, section_mode: true })).toBeUndefined();
    expect(cardRows({ height: 360, section_mode: false })).toBeUndefined();
  });

  it.each([undefined, '', 'auto', '100%', 'calc(100% - 20px)', '[[[ return 300 ]]]'])('fills the cell with a height of %s', (height) => {
    expect(cardRows({ height })).toBeUndefined();
  });

  it('ignores the height of a range bar, which has no chart', () => {
    expect(cardRows({ height: 360 }, true)).toBeUndefined();
  });
});

describe('sectionGridOptions, the size the card asks for in a section', () => {
  // Home Assistant asks before it gives the card its layout: only a grid asks
  it('is the full width and 6 rows, unless section_mode is false', () => {
    const size = { rows: 6, columns: 12, min_rows: 2, min_columns: 6 };
    expect(sectionGridOptions(undefined)).toEqual(size);
    expect(sectionGridOptions(true)).toEqual(size);
    expect(sectionGridOptions(false)).toEqual({});
  });

  it('is one row for a range bar, which has no chart', () => {
    expect(sectionGridOptions(undefined, true)).toEqual({ rows: 1, columns: 12, min_rows: 1, min_columns: 3 });
    expect(sectionGridOptions(false, true)).toEqual({});
  });

  // A title, the card's own or Home Assistant's (header.standard_format), is too high to share a row with the bar
  it('is two rows for a range bar with a title', () => {
    const twoRows = { rows: 2, columns: 12, min_rows: 2, min_columns: 3 };
    expect(sectionGridOptions(undefined, true, { title: 'Period', standard_format: true })).toEqual(twoRows);
    expect(sectionGridOptions(undefined, true, { title: 'Period' })).toEqual(twoRows);
    expect(sectionGridOptions(undefined, true, { title: 'Period', standard_format: false })).toEqual(twoRows);
    expect(sectionGridOptions(undefined, true, { icon: 'mdi:calendar' })).toEqual(twoRows);
    expect(sectionGridOptions(false, true, { title: 'Period' })).toEqual({});
  });

  it('is one row for a range bar that shows no title', () => {
    const oneRow = { rows: 1, columns: 12, min_rows: 1, min_columns: 3 };
    expect(sectionGridOptions(undefined, true, {})).toEqual(oneRow);
    expect(sectionGridOptions(undefined, true, { standard_format: true })).toEqual(oneRow);
    // HA's title has no icon
    expect(sectionGridOptions(undefined, true, { icon: 'mdi:calendar', standard_format: true })).toEqual(oneRow);
    expect(sectionGridOptions(undefined, true, { title: 'Period', show: false })).toEqual(oneRow);
  });

  // A title, states, a range selector, the chart and the brush: under 6 rows, no room is left for the chart
  it('is at least 6 rows with a brush', () => {
    expect(sectionGridOptions(undefined, false, {}, true)).toEqual({ rows: 6, columns: 12, min_rows: 6, min_columns: 6 });
    expect(sectionGridOptions(false, false, {}, true)).toEqual({});
  });

  it('is at least the rows its content needs', () => {
    expect(sectionGridOptions(undefined, false, {}, false, 5)).toEqual({ rows: 6, columns: 12, min_rows: 5, min_columns: 6 });
    expect(sectionGridOptions(undefined, false, {}, true, 7)).toMatchObject({ min_rows: 7 });
    expect(sectionGridOptions(undefined, false, {}, true, 3)).toMatchObject({ min_rows: 6 });
  });

  // RomRider/apexcharts-card#1383: Home Assistant raises the rows to min_rows, so the card's own minimum would
  // override the user's rows
  it('never asks for more rows than grid_options.rows gives it', () => {
    expect(sectionGridOptions(undefined, false, {}, false, 4, 3)).toMatchObject({ min_rows: 3 });
    expect(sectionGridOptions(undefined, false, {}, false, 4, 1)).toMatchObject({ min_rows: 1 });
    expect(sectionGridOptions(undefined, false, {}, true, 3, 4)).toMatchObject({ min_rows: 4 });
    expect(sectionGridOptions(undefined, false, {}, false, 4, 8)).toMatchObject({ min_rows: 4 });
    expect(sectionGridOptions(undefined, true, { title: 'Period' }, false, 2, 1)).toMatchObject({ min_rows: 1 });
    // auto, or no rows: the card's minimum
    expect(sectionGridOptions(undefined, false, {}, false, 4, 'auto')).toMatchObject({ min_rows: 4 });
    expect(sectionGridOptions(undefined, false, {}, false, 4, undefined)).toMatchObject({ min_rows: 4 });
  });

  it('asks for auto rows when the card follows rows: auto', () => {
    expect(sectionGridOptions(undefined, false, {}, false, 4, 'auto')).toEqual({ rows: 'auto', columns: 12, min_rows: 4, min_columns: 6 });
    // A range bar keeps its row: it has no chart
    expect(sectionGridOptions(undefined, true, {}, false, 2, 'auto')).toMatchObject({ rows: 1 });
  });

  it('keeps 6 rows for a chart under Home Assistant\'s own title', () => {
    expect(sectionGridOptions(undefined, false, { title: 'Power', standard_format: true })).toEqual({ rows: 6, columns: 12, min_rows: 2, min_columns: 6 });
  });
});


// What is shown around the chart, and the rows it takes with room left for the chart (heights with Home Assistant's
// font, from the layout tests)
// The presets alone in each place given
const at = (...places: RangePlace[]): RangeLayout => Object.fromEntries(places.map((place) => [place, { end: ['presets'] }]));

describe('contentMinRows', () => {
  const header = { show: true, show_states: true };

  it('is 2 rows for a chart alone, with a title or a line of compact states', () => {
    expect(contentMinRows({ show: false }, 1)).toBe(2);
    expect(contentMinRows({ show: true, show_states: false, title: 'Power' }, 1)).toBe(2);
    expect(contentMinRows({ ...header, mode: 'compact' }, 1)).toBe(2);
  });

  it('is 3 rows with stacked states', () => {
    expect(contentMinRows(header, 1)).toBe(3);
  });

  it("is 4 rows with Home Assistant's title and stacked states, and a range selector above the chart", () => {
    const std = { ...header, title: 'Power', standard_format: true };
    expect(contentMinRows(std, 1)).toBe(4);
    expect(contentMinRows(std, 1, at('title'))).toBe(4);
    expect(contentMinRows(std, 1, at('top'))).toBe(4);
  });

  it('is 5 rows with a range selector at the bottom, which has as much room under it as above it', () => {
    const std = { ...header, title: 'Power', standard_format: true };
    expect(contentMinRows({ ...std, position: 'bottom' }, 1, at('bottom'))).toBe(5);
  });

  it("counts a range selector in the header on the line of the card's title", () => {
    expect(contentMinRows({ ...header, title: 'Power' }, 1, at('title'))).toBe(contentMinRows({ ...header, title: 'Power' }, 1));
  });

  it('puts a range selector of the header above the chart when there is no header', () => {
    expect(contentMinRows({ show: false }, 1, at('title'))).toBe(contentMinRows({ show: false }, 1, at('top')));
  });

  it('counts a line for each of the top and bottom places', () => {
    const titled = { ...header, title: 'Power' };
    expect(contentMinRows(titled, 1, at('top', 'bottom'))).toBe(contentMinRows(titled, 1, at('top')) + 1);
  });

  it('counts nothing for the header place: it shares the line of the states', () => {
    expect(contentMinRows({ ...header, title: 'Power' }, 1, at('header'))).toBe(contentMinRows({ ...header, title: 'Power' }, 1));
  });

  it('on a narrow card, counts two lines for the arrows and another piece in a row: they wrap', () => {
    const titled = { ...header, title: 'Power' };
    const both: RangeLayout = { bottom: { start: ['navigation'], end: ['presets'] } };
    const alone: RangeLayout = { bottom: { center: ['navigation'] } };
    expect(contentMinRows(titled, 1, both, { narrow: true })).toBe(contentMinRows(titled, 1, alone, { narrow: true }) + 1);
    expect(contentMinRows(titled, 1, both)).toBe(contentMinRows(titled, 1, alone));
  });

  it('on a narrow card, counts a line for the arrows beside the states: they wrap above them', () => {
    // Without a title, with stats: a line more is a row more
    const opts = { narrow: true, stats: true };
    const arrows: RangeLayout = { header: { end: ['navigation'] } };
    // As much as a line above the chart
    expect(contentMinRows(header, 1, arrows, opts)).toBe(contentMinRows(header, 1, at('top'), opts));
    expect(contentMinRows(header, 1, arrows, opts)).toBeGreaterThan(contentMinRows(header, 1, {}, opts));
    expect(contentMinRows(header, 1, { header: { end: ['compare'] } }, opts)).toBe(contentMinRows(header, 1, {}, opts));
  });

  it('counts a line more of states for the arrows beside several stacked states: they wrap', () => {
    const arrows: RangeLayout = { header: { end: ['navigation'] } };
    const stats = { stats: true };
    expect(contentMinRows(header, 3, arrows, stats)).toBeGreaterThan(contentMinRows(header, 3, {}, stats));
    // One state, or a table, keep their line beside the arrows
    expect(contentMinRows(header, 1, arrows, stats)).toBe(contentMinRows(header, 1, {}, stats));
    expect(contentMinRows({ ...header, mode: 'table' }, 3, arrows, stats)).toBe(contentMinRows({ ...header, mode: 'table' }, 3, {}, stats));
  });

  it('counts states on a side with range pieces in their column on top: they go there when too high', () => {
    const side = { ...header, position: 'left' as const };
    const arrows: RangeLayout = { header: { end: ['navigation'] } };
    expect(contentMinRows(side, 3, arrows)).toBe(contentMinRows({ ...header, position: 'top' }, 3, arrows));
  });

  it('on a narrow card, counts a line per stacked state beside range pieces', () => {
    const pieces: RangeLayout = { header: { end: ['compare'] } };
    expect(contentMinRows(header, 3, pieces, { narrow: true })).toBeGreaterThan(contentMinRows(header, 3, {}, { narrow: true }));
  });

  it('counts the brush under the chart', () => {
    const titled = { ...header, title: 'Power' };
    // 120px: about 2 rows
    expect(contentMinRows(titled, 1, at('top'), { brush: 120 })).toBe(contentMinRows(titled, 1, at('top')) + 2);
    expect(contentMinRows(titled, 1, at('top'), { brush: 248 })).toBe(contentMinRows(titled, 1, at('top')) + 4);
  });

  it('counts a line per series in a table', () => {
    expect(contentMinRows({ ...header, mode: 'table', title: 'Power' }, 1, at('bottom'))).toBe(4);
    expect(contentMinRows({ ...header, mode: 'table', title: 'Power' }, 6, at('bottom'))).toBe(6);
  });

  it('counts nothing for states on a side: they scroll next to the chart', () => {
    expect(contentMinRows({ ...header, position: 'right', mode: 'table' }, 6)).toBe(2);
  });

  it('counts the line of stats under each state', () => {
    const stacked = { ...header, title: 'Power' };
    expect(contentMinRows(stacked, 3, undefined, { stats: true })).toBeGreaterThan(contentMinRows(stacked, 3));
    expect(contentMinRows({ ...header, title: 'Power', mode: 'table' }, 3, at('bottom'), { stats: true })).toBe(5);
  });

  it('on a narrow card (6 columns or less), counts states on a side on top, and stacked states on 2 per line', () => {
    const side = { ...header, title: 'Power', position: 'left' as const };
    expect(contentMinRows(side, 3, at('bottom'), { narrow: true })).toBe(contentMinRows({ ...side, position: 'top' }, 3, at('bottom'), { narrow: true }));
    expect(contentMinRows(header, 3, undefined, { narrow: true })).toBeGreaterThan(contentMinRows(header, 3));
  });

  it('grows with header.size', () => {
    const big = { ...header, mode: 'table' as const, title: 'Power' };
    expect(contentMinRows({ ...big, size: 'large' }, 4)).toBeGreaterThan(contentMinRows({ ...big, size: 'small' }, 4));
  });

  it('counts the legend of the classic and minimal layouts, two names a line, and no axis labels in the minimal one', () => {
    const std = { ...header, title: 'Power', standard_format: true };
    expect(contentMinRows(std, 1, undefined, { layout: 'modern', legend: 3 })).toBe(4);
    expect(contentMinRows(std, 1, undefined, { layout: 'classic', legend: 1 })).toBe(4);
    expect(contentMinRows(std, 1, undefined, { layout: 'classic', legend: 3 })).toBe(5);
    expect(contentMinRows(std, 1, undefined, { layout: 'minimal', legend: 3 })).toBe(4);
  });
});
