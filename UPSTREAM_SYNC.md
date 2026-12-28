# Upstream sync log

echarts-card is a fork of [apexcharts-card](https://github.com/RomRider/apexcharts-card) that draws its charts with
Apache ECharts instead of ApexCharts. Upstream changes are written against ApexCharts, so they are ported to ECharts
rather than merged as they are.

This file is the record of every sync with upstream: which upstream range each one covers, what was ported, what was
left out and why, and what was adapted. It must be kept up to date: **every sync with upstream updates this file, in
the same change as the sync.**

## Last synced

| Upstream branch | Release | Commit |
| --------------- | ------- | ------ |
| master | 3.2.0 | `42d0de7` |
| dev | 3.3.0-dev.6 | `7d966ab` |

The next sync starts after these commits:

```sh
git fetch --no-tags upstream
git log --oneline 7d966ab..upstream/dev
git log --oneline 42d0de7..upstream/master
```

Fetch without tags: upstream's release tags (`v3.0.0`) clash with the fork's own.

## How to sync and keep this log up to date

1. Port each upstream change to ECharts as its own fork commit, crediting the upstream PR (for example
   `Ported from upstream apexcharts-card (RomRider/apexcharts-card#1234)`).
2. Record the upstream release as merged with `git merge -s ours <upstream release commit>`, so the next sync starts
   from there. Its message lists what wasn't taken, and starts with `chore: merge upstream apexcharts-card`: the
   release leaves the commits it brings in out of the version and the release notes (`scripts/fork-commits.cjs`).
3. In this file, in the same change:
   - update **Last synced**;
   - add an entry at the top of **Syncs**, from the template below;
   - add what's left out for later to **Open items**, and remove the items the sync settles.
4. **Left out** is only for what the fork has no counterpart for: not ported, not adapted, not done by ECharts
   already (**Not needed with ECharts**) nor by the fork's own code (**Kept as the fork's own**). Every left-out item
   gets a reason: what the change does upstream, and why it isn't in the fork or can't be done yet. "ApexCharts-only"
   alone is not a reason: say what the fork or ECharts does instead.

Entry template:

```md
### YYYY-MM-DD: <upstream releases>

- Upstream range: `<from commit>` (<release>) to `<to commit>` (<release>), on upstream's <branch>.
- Fork: <commits, and the merge record>.

#### Ported

- <feature or fix> (#<upstream PR>).

#### Left out

- **<upstream change> (<commit or #PR>).** <What it does upstream.> <Why it isn't in the fork.>

#### Not needed with ECharts

- **<upstream change> (<commit or #PR>).** <What it does for ApexCharts upstream.> <What ECharts does already.>

#### Adapted

- **<feature>:** <how the fork does it differently, and why>.

#### Kept as the fork's own

- **<file>.** <Why the fork keeps its own version instead of upstream's.>

#### Fixed along the way

- <A fork bug found while porting> (`<commit>`).
```

The last two sections are optional: leave them out when they would be empty.

## Open items

Left out of earlier syncs, to pick up later:

- Nothing.

## Syncs

Newest first.

---

### 2026-12-28: 3.3.0-dev.6

- Upstream range: `7d951cd` to `7d966ab` (3.3.0-dev.6), on upstream's dev: its release commit alone. The release has
  #1428 and #1429, of the sync below. Nothing new on its master.
- Fork: the merge record.

#### Left out

- Nothing.

#### Kept as the fork's own

- **The changelog and the version of upstream's release commit (`7d966ab`).**

---

### 2026-12-27: after 3.3.0-dev.5

- Upstream range: `483b79f` (3.3.0-dev.5) to `7d951cd`, on upstream's dev: #1428 and #1429, not in a release of
  upstream yet. Nothing new on its master.
- Fork: `c1a9479` (#1428), `d23fdc0` (a test for #1429), and the merge record.

#### Ported

- A brush selection the user moved stays where it was left on every refresh, not on the first one only (#1428).

#### Left out

- Nothing.

#### Not needed with ECharts

- **The missing labels of `show.extremas` (#1429, fixing #1427).** ApexCharts rounds the ends of an axis to 7 digits and
  doesn't draw a point past them, so upstream moves such a point just inside. ECharts keeps the ends as given: no label
  was missing in 288 cards of random values, with every kind of bound. The fork only takes a browser test of it.

#### Adapted

- **The browser test of the brush (#1428):** the fork's brush is a slider in the chart, not a chart of its own.

---

### 2026-12-26: 3.3.0-dev.5

- Upstream range: `17d6956` (3.3.0-dev.4) to `483b79f` (3.3.0-dev.5), on upstream's dev: #1424 and #1425. Nothing new on
  its master.
- Fork: `98dfe53` (#1424), `5bb8d88` (#1425), and the merge record.

#### Ported

- The dots of the header always show in the modern layout, also when a series is left out of the header, and
  `show_dots: true` and `highlight_on_hover: true` work with every layout (#1424, fixing #1423).
- `compare_styles`: the color, opacity, line width and dashes of the compared periods (#1425, closing #1422).

#### Left out

- Nothing.

#### Not needed with ECharts

- **The opacity of the points of an xy chart (#1425).** ApexCharts multiplied that of the fill by that of the marker, so
  the points were too faint. ECharts applies the series' opacity once. The docs' advice for many points, `opacity: 0.1`,
  is taken.

#### Adapted

- **`compare_styles` over the ECharts options (#1425):** upstream changes the lists of `apex_config` in
  `compare-apex.ts`. The fork takes what a look sets out of the `echarts_config` that a compared period gets, the
  card's and its series' (`withoutStyled`).
- **The dashes of candles (#1425):** ApexCharts dashes any line. The fork sets the `borderType` of ECharts' candles, for
  the `stroke_dash` of a look or of a series.
- **The tests of the colors (`card-threshold-colors.test.ts`, #1425):** they read ApexCharts' colors. The fork's
  `compare-styles.test.ts` reads the options it gives ECharts.
- **The hover of the header (#1424):** upstream fades on every move of the pointer, the fork when it enters a state, as
  ECharts keeps the highlight.

#### Kept as the fork's own

- **The changelog and the version of upstream's release commit (`483b79f`).**

---

### 2026-12-25: 3.3.0-dev.4

- Upstream range: `327193d` (3.3.0-dev.3) to `17d6956` (3.3.0-dev.4), on upstream's dev: #1416 to #1421. Nothing new on
  its master.
- Fork: `94a6946` (#1416), `192f808` (#1417), `329365e` (#1418), `bd6978f` (#1419), `24e4e06` (#1420), `63de5ac`
  (#1421), and the merge record.

#### Ported

- `chart_type: bar`, `radar`, `polarArea`, `funnel` and `treemap`, with `entities` on a series, `categories`,
  `horizontal` and `show.points` (#1416).
- A `data_generator` names the slots of these charts with `[name, value]` pairs (#1417).
- `cycle`: a usual day, week, month or year (#1418).
- `chart_type: heatmap`, with `rows` (#1419).
- `chart_type: xy`, with `x`, `trend` and `compare` (#1420).
- In the modern layout, the header is the legend of polar areas and funnels too, and no chart shows another legend by
  itself (#1421).

#### Left out

- Nothing.

#### Not needed with ECharts

- **The build patches that close up the columns of a slot and size a radar (`scripts/slot-lanes.mjs`,
  `scripts/radar-fit.mjs`, #1416).** They change ApexCharts' code in the bundle, which has no option for either. The
  fork's `close-up.ts` moves the columns in a layout step registered with ECharts, and it gives the radar its radius
  and center in pixels.
- **The order of a radar with a `z_index` (`z-index.ts`, #1417).** ApexCharts drew the wrong shape on top. ECharts
  orders its series by their `z`.
- **The size of the points of a line with a single value (`barPoints`, #1417, #1418).** ApexCharts draws nothing for
  one value without markers. In the fork, the lines of a bar chart always have their points, unless `show.points: false`.
- **The same axis formatter on each update (#1418).** ApexCharts redraws everything when the function changes.
  ECharts merges the options.
- **The color ranges of a heatmap (#1419).** ApexCharts colors its cells by ranges, so upstream makes many small ones
  and a legend that looks like a scale. ECharts' `visualMap` is a continuous scale.
- **The place of the tooltip (`chart-listeners.ts`, #1420), and the slot names in ApexCharts' own tooltip (#1417,
  #1418).** The fork's tooltip is ECharts', placed by it and written by the card.
- **The redraw of the trend lines when their series is hidden (#1420).** See the trend line under Adapted.
- **The offset of the legend and the row left empty under it (#1419, #1421), and the ApexCharts parts of
  `compare-apex.ts` (#1420).** They work around the layout and the updates of ApexCharts.

#### Adapted

- **`chart_type: heatmap` (#1419):** the fork had a heatmap of its own in 4.5.0, removed in `9a2c8f7`. This is
  upstream's, with upstream's options: the fork's former `heatmap` option stays unsupported. Its cells are an ECharts
  custom series, and `echarts_config.visualMap` hides or changes its scale.
- **Funnel (#1416, #1421):** ECharts' own, with sides that slope from a stage to the next. Its stages can be hidden, by
  the header, the legend and buttons, where a tap opens the more-info dialog upstream.
- **Polar area (#1416):** bars in polar coordinates. A hidden slice leaves its place empty instead of giving it to the
  others, and the values are inside the slices.
- **Treemap (#1416):** ECharts' own. It places the tiles itself, and the names of the groups are in the tooltip.
- **The names under the axis (#1418):** upstream picks them in the options of the axis, the fork in the formatter of
  ECharts' axis labels, as many as fit.
- **xy (#1420):** series on two value axes. A trend line has the name of its series in ECharts, so that both hide,
  show and fade together. The bounds and names of the axes are those of `echarts_config` (`xAxis.min`, `xAxis.max`,
  `xAxis.interval`, `xAxis.name`), and long names are cut in `xy-options.ts` instead of `fit-titles.ts`.
- **The legend (#1421):** `echarts_config: {legend: {show: true}}` brings ECharts' in the modern layout, placed by the
  user. The classic and minimal layouts keep the card's own.
- **The rows asked in a section (#1420, #1421):** counted in pixels, as for the fork's other charts.
- **The pictures of the docs:** drawn again with the fork.

#### Kept as the fork's own

- **The tests of ApexCharts' options (`apex-layouts.test.ts`, `fit-titles.test.ts`).** The fork's read the options it
  gives ECharts, and its browser tests what ECharts draws.
- **The changelog and the version of upstream's release commit (`17d6956`).**

---

### 2026-12-22: 3.3.0-dev.3

- Upstream range: `8851141` to `327193d` (3.3.0-dev.3), on upstream's dev: the release of #1413 only.
- Fork: the merge record. #1413 was ported in the sync before, as `1949700`.

#### Ported

- Nothing: 3.3.0-dev.3 releases #1413, which the fork already has.

#### Left out

- Nothing.

#### Kept as the fork's own

- **The changelog and the version of upstream's release commit (`327193d`).**

---

### 2026-12-21: upstream dev after 3.3.0-dev.2

- Upstream range: `bdbfe66` (3.3.0-dev.2) to `8851141` (not released yet), on upstream's dev: #1413.
- Fork: `1949700` (#1413), and the merge record.

#### Ported

- `show.datalabels` no longer writes on the chart the values of the periods of `statistics` that only draw the line
  in and out of it, like the day before the chart drawn on its left edge with `align: end` (#1413, fixing #1412).
- With `extend_to: false`, a line from `statistics` in a chart that ends in the past ends at its last point in the
  chart (#1413).

#### Left out

- Nothing.

#### Not needed with ECharts

- **The labels of the points past the chart's edges (#1413).** ECharts clips a line's labels with the line, so only
  the points drawn on an edge showed theirs in the fork. The fix still applies to them.

#### Adapted

- **The data labels (#1413):** upstream wraps ApexCharts' `dataLabels.formatter`, the card's or `apex_config`'s. The
  fork wraps the label formatter of each ECharts series, the card's or the series' `echarts_config`'s, and the card
  hands the chart which points are outside it with the rest of the data it draws.
- **The test of the labels (#1413):** upstream's reads ApexCharts' formatter options. The fork's test reads the
  chart's options, and a browser test reads the labels drawn on a chart of daily statistics.

---

### 2026-12-21: 3.3.0-dev.2

- Upstream range: `29687bc` (3.3.0-dev.1) to `bdbfe66` (3.3.0-dev.2), on upstream's dev: #1410 and #1411.
- Fork: `e51e6af` (#1410), `c71d5a1` (#1411), and the merge record.

#### Ported

- `ha_label_contrast: true` writes the labels drawn on a colour in black or white as Home Assistant's history graph
  does: on the bars of a timeline, and the labels of `now`, `extremas` and `chart_stats` (#1410).
- The previous periods of a series fade from its opacity whatever its colour, theme colours included, and are a bit
  stronger. The sample of a line in the tooltip fades like the line (#1411).

#### Left out

- Nothing.

#### Not needed with ECharts

- **Fainter transparent colours for the previous periods (#1411).** ApexCharts drew a transparent colour without the
  opacity of its series, so upstream made the colour itself fainter. ECharts draws a line, an area and a column with
  their opacity, whatever the colour.
- **The gradient of `fill.type: gradient` in `apex_config` (#1411).** ApexCharts' gradients didn't follow the opacity
  of the previous periods. The fork's fills follow it.

#### Adapted

- **The labels (#1410):** in the fork's ECharts labels. The data labels of the series follow `ha_label_contrast` too:
  the card colours them itself, where ApexCharts did upstream.
- **The opacities of a series' own options (#1411):** upstream fades those of `apex_config`. The fork fades those of
  the `lineStyle`, `areaStyle` and `itemStyle` of the series' `echarts_config`, which its previous periods inherit.
- **The card's tests of #1410:** upstream reads ApexCharts' annotations. The fork tests the timeline through the card,
  and the other labels through the chart's options.

#### Kept as the fork's own

- **The changelog and the version of upstream's release commit (`bdbfe66`).**

---

### 2026-12-20: 3.3.0-dev.1

- Upstream range: `42d0de7` (3.2.0) to `29687bc` (3.3.0-dev.1), on upstream's dev: #1404, #1405 and #1407.
- Fork: `3a2e279` (#1404), `891e554` (#1405), `1d870d0` (#1407), and the merge record.

#### Ported

- A timeline row gets its states from a `data_generator`, also in the future, and `in_header: before_now`,
  `after_now` and `raw` work on every timeline (#1404).
- `data_action` performs a Home Assistant action that returns data, like `weather.get_forecasts`, and the
  `data_generator` reads its answer as `response`. A failed action shows Home Assistant's message above the chart, and
  a `data_generator` that calls Home Assistant logs its error's message (#1405).
- The numbers of a `data_generator` or a `transform` show as numbers, also when the entity is on or off, and
  `state_map` names numbers: `1: { label: Heating }` (#1407).

#### Left out

- Nothing.

#### Not needed with ECharts

- **The "no data" text after a failed `data_action` (#1405).** Upstream's chart showed ApexCharts' "Loading..." text
  while an action failed. The fork's chart has no such text: the message above the chart says why it is empty.

#### Adapted

- **The timeline docs (#1404):** the fork's `height` and `echarts_config.series.barWidth`, in place of upstream's
  `apex_config`. The picture of a timeline from a `data_generator` is the fork's own, drawn by the card.
- **The weather forecast recipe (#1405):** the fork's `echarts_config.splitNumber` on the rain axis, in place of
  upstream's `tickAmount` and `columnWidth`.
- **The names of numbers (#1407):** in the fork's ECharts tooltip, legend, data labels and y-axis labels. As upstream,
  a radialBar's legend shows its percentage, never a name. The fork's pie and donut show no state names, before and
  after this sync.

#### Kept as the fork's own

- **The changelog and the version of upstream's release commit (`29687bc`).**

---

### 2026-12-19: 3.2.0-dev.4 and 3.2.0

- Upstream range: `21c9a8f` (3.2.0-dev.3) to `42d0de7` (3.2.0), on upstream's dev and master: #1400 and #1401.
- Fork: `d155f00` (#1400), `ad3aa26` (#1401), the merge record, then `1d6fe51` (the brush of #1400).

#### Ported

- In a sections view, a chart with a height of its own makes the card as high as its content (#1400).
- The card counts the height of a higher brush in the rows it needs (#1400).
- The labels of a y-axis have the same decimals with the number format `none`, and none is a negative zero (#1401).

#### Left out

- Nothing.

#### Not needed with ECharts

- **The number format of the profile on the y-axis (#1401).** Upstream's labels came from ApexCharts, always with a
  decimal point. The card writes ECharts' labels itself, with the profile's format since before this sync.
- **The labels of the brush's y-axis (#1401).** The fork's brush shows none.

#### Adapted

- **The height (#1400):** the fork's `height`, in place of `apex_config.chart.height`. It takes any CSS length (`20vh`,
  `calc(...)`), so each of them works, not only pixels. Percentages still fill the cell, as upstream.
- **The height of the brush (#1400):** upstream takes it from the brush's `apex_config.chart.height`. The fork's brush
  always had 120px: it got an option of its own for it, `brush.height` (`1d6fe51`).
- **The docs on header states that wrap (#1400):** upstream counts one line of states. The fork counts more on a narrow
  card, so its note is about states that take more lines than that.

#### Kept as the fork's own

- **The changelog and the versions of upstream's release commits (`af62c92`, `42d0de7`).**

---

### 2026-12-18: 3.2.0-dev.3

- Upstream range: `e5b225b` to `21c9a8f` (3.2.0-dev.3), on upstream's dev: #1396 and #1397.
- Fork: `aec76d3` (#1396), `0674ff5` (#1397), and the merge record.

#### Ported

- A `stepline` band between two entities holds the values of its edges and steps with them, and the docs tell when to
  use the `id` of a line instead (#1396).
- With `group_by`, a series whose entity becomes unavailable stops there, also at the end of the chart, and `time_avg`
  leaves the unavailable time out (#1397).

#### Left out

- Nothing.

#### Not needed with ECharts

- **The low edge of a stepline band drawn one step late (#1396).** ApexCharts' own drawing of it. ECharts draws the two
  edges with the same steps: the fork only had the edges blended between their values.

#### Kept as the fork's own

- **The changelog and the version of upstream's release commit (`21c9a8f`).**

---

### 2026-12-18: the docs after 3.2.0-dev.2

- Upstream range: `a528b68` (3.2.0-dev.2) to `e5b225b`, on upstream's dev: #1392 and #1393. No release yet.
- Fork: `61fbc33` (#1392), `8cfb91e` (#1393), and the merge record.

#### Ported

- The "Min/max band" page is now "Range area", with the full `range` option (#1392).
- Corrections across the docs and the help texts of the visual editor (#1393).

#### Left out

- Nothing.

#### Adapted

- **The options of ApexCharts (#1393):** the pages keep the fork's own text on `echarts_config`, `height`, `locale`, the
  tooltip, `force_nice_scale`, the order of the series and the rows a card needs in a section.
- **Versions (#1392, #1393):** upstream's v2 to v3 is the fork's v3 to v4.
- **The bar thickness of a timeline (#1393):** upstream's docs set it with ApexCharts' `plotOptions.bar.barHeight`. The
  fork draws these bars itself, and takes ECharts' `barWidth` from `echarts_config.series` (`92d7ab1`).
- **The weeks in the migration page (#1393):** upstream's text names the `this_week` preset, but the fork's v3 had no
  range selector. The page says that a `week` of `span` always started on Sunday in v3.
- **The pictures of the basic examples (#1393):** drawn by the fork in the browser tests' page, from simulated data.

#### Kept as the fork's own

- **The axes of the `minimal` layout (#1393).** Upstream's show again with a `yaxis` option, so its docs say to set
  `show: false`. The fork's `minimal` layout always hides them.

#### Fixed along the way

- `hidden_by_default` said that a hidden series still counts for the bounds the card computes itself. It doesn't
  (`8cfb91e`).

---

### 2026-12-17: 3.1.1-dev.1 to 3.2.0-dev.2

- Upstream range: `1446b5b` (3.1.0) to `a528b68`, on upstream's dev: two docs commits (`bc683db`, `3ce89e5`, also on
  master), 3.1.1-dev.1 (`ed9af72`) with #1379 and #1380, 3.1.1-dev.2 (`b521b81`) with #1382, #1384 and #1385,
  3.2.0-dev.1 (`71d1d80`) with #1387, then 3.2.0-dev.2 (`a528b68`) with #1390.
- Fork: `aae4e3b` (`3ce89e5`), `990d6fd` (#1379), `351188e` (#1385), `d7f2661` (#1387), `764aaa2` (#1390), and the
  merge record.

#### Ported

- The install button and the docs point to the Home Assistant Marketplace, and to HACS before Home Assistant 2026.11
  (`3ce89e5`).
- `chart_type: line` works like leaving it out (#1379): the fork had the same bug, which turned areas, columns,
  candlesticks and bands back into lines and switched `compare` off.
- The card keeps the rows set in `grid_options` (#1385).
- On, off and other states without a `transform` (#1387): drawn at `1` and `0` or at their `state_map` `value`, and
  shown as their text in the header, the legend, the tooltip, the data labels, the stats that are values of the series,
  and on a y-axis whose series all draw states. The fade example of the layouts no longer needs its `transform`.
- A `rangeArea` band along the line of another series, or up to the top or down to the bottom of the chart, drawn only
  while its state is on when it has states (#1390).

#### Not needed with ECharts

- **The y-axis of stacked lines and areas (#1380, #1382).** ApexCharts stacks lines and areas as running totals, the
  areas apart from the lines, and its y-axis made room for values it never draws. ECharts stacks the positive values
  above zero and the negative ones below it, each type of series in a stack of its own (`stackName`), and the fork's
  y-axis already adds them up the same way.
- **The data loaded at once when `apex_config` code fails on the chart's first, empty draw (#1384).** The fork draws the
  chart once its data is there, and a draw that fails is logged without stopping the next updates.
- **The link to the installation guide in the README (`bc683db`).** The fork's was already right.

#### Adapted

- **The y-axis of states (#1387):** an ECharts label formatter names the states, and functions for the axis' `min` and
  `max` keep every state on it. An axis whose `echarts_config` has its own `axisLabel.formatter` keeps its numbers, as
  one with its own `labels.formatter` upstream. ApexCharts' `showDuplicates` has no counterpart: ECharts shows a label
  each time it is drawn. The tests of ApexCharts' y-axis options are written for the formatter.
- **The tests of the tooltip, the legend and the data labels (#1387, #1390):** in `src/layouts/labels.test.ts` and
  `src/layouts/tooltip-points.test.ts`, for the fork's options instead of ApexCharts' formatters.
- **Bands up to the top or the bottom (#1390):** without a `yaxis`, the card sets the range of the axis as with
  `force_nice_scale: true`, at the `min` and `max` of `echarts_config.yAxis` when they are numbers, instead of
  ApexCharts' `forceNiceScale`. `inverse: true` swaps the top and the bottom, like `reversed` upstream. A card with
  several y-axes in `echarts_config.yAxis` and no `yaxis` is refused, as one with several in `apex_config.yaxis`
  upstream. Hiding a series draws the chart again from its data, so that the bands follow the new range.
- **The tooltip of a band drawn while its state is on (#1390):** in the fork's tooltip, which writes the state with the
  series' value formatting.
- **The docs pictures (#1387, #1390):** `states.png`, `range_area_series.png` and `range_area_sides.png` are drawn by
  the fork in the browser tests' page, from data simulated like upstream's (a room, its setpoint, the heating and a
  window), in the size of the fork's other pictures.

#### Kept as the fork's own

- **The changelog and the version of upstream's release commits (`ed9af72`, `b521b81`, `71d1d80`, `a528b68`).**

---

### 2026-12-16: 3.1.0-dev.4 to 3.1.0

- Upstream range: `0815385` to `1446b5b`, on upstream's dev: 3.1.0-dev.4 (`104a596`), with #1341, #1343, #1345, #1346
  and #1347, then 3.1.0-dev.5 (`6864676`), with #1349 to #1352, then 3.1.0-dev.6 (`e159830`), with #1353, #1358 to
  #1371, #1373 and #1374, then 3.1.0 (`1446b5b`, also on master).
- Fork: `4efb8b1` (#1341), `62d8081` (#1343), `a6a02af` (#1345), `ce1892e` (#1347), `b6405c4` (#1346),
  `d5a5d60` (#1349), `64f49ed` (#1350), `9b5e86b` (#1351), `3e9de08` (#1352), `0814c7a` (#1353), `cf1fd6e` (#1358),
  `d90170f` (#1359), `653512a` (#1360), `bdb3364` (#1361), `f5fb122` (#1362), `62769e3` (#1363), `fad8dab` (#1366),
  `1a26e1b` (#1364), `b294a61` (#1365), `332e38c` (#1367), `6268229` (#1368), `248e1f6` (#1369), `a39b34e` (#1370),
  `e708f5a` (#1371), `3692a36` (#1373), `fc3d857` (#1374), and the merge record.

#### Ported

- Fixes of thresholds, stacked comparisons, variables, the history and failed loads (#1341), with the browser tests of
  what the card does once drawn (`e2e/behaviour.pw.ts`), run on every pull request.
- The compare control in a `sync` group without `follow` (#1343): no more freeze, and the other charts show the same
  comparison.
- The dates of the range selector, the bounds of the y axes, the label of a single point, a `data_generator` that
  returns nothing, and a statistic looked up again after a failure (#1345).
- Tests of time zones, time formats, data labels, the legend, units and templates (#1347).
- The arrows of the range selector stay in place from one period to the next (#1346).
- The browser's time zones instead of a list of the card's own (#1349): `dist/echarts-card.js` goes from 2.27 MB to
  1.52 MB.
- Weeks start on the first day of the week of the Home Assistant profile (#1350).
- Home Assistant's color names, and its color picker in the editor (#1351).
- The editor edits a threshold at 0, and shows a y-axis `min` or `max` of 0 (#1352).
- The release notes link the pull requests directly (#1353), and list the performance improvements and the chores
  (#1367).
- The first chart sooner (#1358), less memory (#1360), the browser cache cleaned up after the charts (#1362), the
  charts on the screen first (#1364), and those away from it updated once they are scrolled to (#1365).
- No blank chart when the screen is rotated or the sidebar opened (#1361), no jump of the cards below (#1363), and no
  chart that shrinks in a section (#1366).
- The home page picture with a timeline and a donut (#1368).
- The history from Home Assistant's live feed, and the statistics when Home Assistant has new ones (#1369).
  `update_delay` does nothing any more.
- Another period resets the zoom of the whole `sync` group (#1370).
- Columns stay wide when a comparison is added (#1371): the fork had the same bug.
- The last column of statistics is whole when the chart ends inside its day, week or month, and the chart starts at the
  first column with `align: start` or `end` (#1373).
- Charts that follow a range bar share their zoom (#1374).

#### Left out

- Nothing.

#### Not needed with ECharts

- **The warning about `chart.events` in the docs of `sync` (#1343, #1370).** Upstream warns that a user's own `zoomed`
  or `scrolled` handler in `apex_config` replaces the card's, which stops that card from sharing its zoom. ECharts takes
  its event handlers in code (`chart.on`), not in its options, so an `echarts_config` can't replace the card's.
- **The line that stays visible while its thresholds are unavailable, and the marker colors next to a column (#1341).**
  ApexCharts colors a line and its markers from lists by series, which these fixes complete. ECharts' `visualMap` and
  series colors belong to one series each.
- **The "No data" text and its translations (#1341).** Upstream replaces ApexCharts' "Loading...", which stayed on an
  empty chart. The fork writes no text in an empty chart.
- **`legendClusterGroupedSeries` (#1341).** An ApexCharts option for its own legend. The fork draws its legend itself.
- **A candlestick's colors with `color_threshold` (#1345).** Upstream's threshold fill replaced them. The fork's
  `visualMap` skips the candlesticks.
- **One draw per update (#1359).** ApexCharts drew columns, bands and candlesticks twice. The fork gives ECharts its
  option once: only the tests are ported, which count the calls of `setOption`.

#### Adapted

- **Every browser test:** reads the window, the plot, the columns and the hovered time from ECharts' model instead of
  ApexCharts' state and its SVG classes.
- **Stacked comparisons (#1341):** the compared lines and areas stay in a stacked chart, with a stack of their own.
  Upstream takes them out of the stack.
- **Range labels (#1345):** the tests accept the spaces that other versions of ICU put round a dash.
- **Color names (#1351):** the colors of an `echarts_config` go to ECharts as they are: the docs say so.
- **Links of the release notes (#1353):** a number at the end of a title links to upstream's pull request when the
  commit was ported from there.
- **Rotating the screen (#1361):** ECharts gets resolved colors, and the theme's can't be read while the card is out of
  the page: an update that ended there is drawn again once it is back (`_drawnAway`).
- **The reserved height (#1363):** `src/card/reserved-height.ts` computes it from the fork's `height` and layouts, and
  the legend has a hidden placeholder: it is an element of the card, not a part of the chart.
- **The height in a section (#1366):** the legend and the states are rendered first, then the chart is resized and drawn
  (`_fitChart`).
- **Statistics (#1369):** replaces the fork's own way to keep them for 5 minutes (`6827740`,
  `src/data/statistics-slot.ts`, removed), which would give the old rows right after Home Assistant tells of new ones.
  The fork's shared requests stay (`src/data/shared-request.ts`), for the statistics and for the history of the periods
  that ended. A chart up to now has a live feed per series, as upstream: the series of one entity don't share it.
- **The zoom of a `sync` group (#1370):** the card sends the reset from the same places as upstream, to the fork's
  `_zoomWindow`.
- **The axis of statistics columns (#1373):** `_chartAxis` starts from the fork's `timeAxisMin`, exactly `graph_span`
  before the end. The brush is a slider on the chart's own axis, so it has no axis of its own to compute. With a single
  column whose period started before the chart, ECharts draws a day on each side of it, as ApexCharts draws some days.
- **The zoom of the charts that follow a range bar (#1374):** the docs of `sync` as upstream's. Panning came later
  (tvcsantos/echarts-card#9): the card's pan button, <kbd>Shift</kbd> + the wheel, and ECharts' own zoom controls of
  `echarts_config`, all shared with the group as upstream shares ApexCharts' `scrolled`.
- **The home page picture (#1368):** drawn by the fork, in the size of its other pictures. In the test view, the columns
  have `z_index: 1`: ECharts draws an area in front of the columns. The heights are the fork's `height`.

#### Kept as the fork's own

- **The changelog, the version and the manual install of `installation.md` (`104a596`, `6864676`, `e159830`, `1446b5b`,
  and #1353's links in the changelog).** Upstream's release commits. 3.1.0's points the install at upstream's own file:
  the fork's release script sets its links to each stable release of the fork.

---

### 2026-12-15: 3.1.0-dev.2 and 3.1.0-dev.3

- Upstream range: `3961073` to `0815385`, on upstream's dev: 3.1.0-dev.2 (`ed41088`), with #1330, #1331, #1332,
  #1334, #1335 and #1336, then 3.1.0-dev.3 (`0815385`), with #1338.
- Fork: `425b70f` (#1331), `6b4b576` (#1332), `91a47d0` (#1334), `6fe7624` (#1335), `d4b537d` (#1336), `a441fc8`
  (#1338), and the merge record.

#### Ported

- `header.show_dots: false` hides the dots before the names of the modern header (#1331).
- `range_selector.layout` (#1332): the arrows, the presets and the compare control each in a place (`title`,
  `header`, `top`, `bottom`) and on a side of it (`start`, `center`, `end`). `header` puts them with the header
  states, wherever `header.position` takes them. `position`, `align` and `navigation.position` are deprecated and
  still work. In a section, states on a side go on top when the pieces in their column leave them too little height,
  and the card asks for the rows of each place, of pieces that wrap on a narrow card, and of the brush. The layout
  tests measure each place; the "Range layout" test views; the docs pictures `range_layout.png` and
  `range_layout_side.png`.
- The card picker's card shows hourly averages (#1334): a column for each reading of a sensor that updates every
  second froze the browser.
- The same space above the states under the chart in every mode (#1335): compact and table states were further from
  the chart. The layout tests run in Firefox and WebKit too (`--project=`, a job per browser in the `layout tests`
  workflow, the browsers in the devcontainer), and a test of the column under the pointer (`e2e/highlight.pw.ts`).
- Areas of the modern layout fade towards zero (#1336): upwards below it, and as strong at the same distance on both
  sides. The docs picture `area_fade_zero.png`, and the fade cards of the "Modern" test view.
- `curve: monotoneCubic` is the default (#1338): a curve through the points that never goes above or below them.
  `smooth` is the curve that flattens at each point. A test of the line with gaps and irregular points
  (`e2e/curve.pw.ts`).

#### Left out

- Nothing.

#### Not needed with ECharts

- **The hovered column in Safari (#1330).** Upstream brightened the column under the pointer with the CSS
  `filter: brightness()`, which WebKit doesn't draw on an SVG shape, and now with an SVG filter. The fork's column is
  brightened by ECharts' highlight, which changes its fill color: every browser draws it.
- **The patch of ApexCharts' `monotoneCubic` (#1338, `scripts/monotone-curve.mjs`).** Upstream fixes ApexCharts in
  its build: a series with gaps lost its line, and a line went back in time between irregular points. ECharts draws
  a line on both sides of a gap, and keeps the handles of each segment between its two points.
- **Redrawing the fade once the axes are drawn (#1336).** ApexCharts places a gradient over the whole plot: upstream
  computes its stops from the y axes, which ApexCharts may only pick while drawing, and draws again. An ECharts
  gradient spans the box of the area's fill, from its value furthest from zero to zero, or to the edge of the axis
  nearest to it: the series' values place the stops.

#### Adapted

- **`range_selector.layout` (#1332):** the CSS of the places without upstream's pull under the chart, as the fork's
  chart has no `parentHeightOffset`; a range selector at the bottom keeps the fork's room under its buttons. The
  brush counts its `BRUSH_HEIGHT`. On a narrow card, `contentMinRows` also counts the range pieces of the title that
  wrap, and the legend of the classic and minimal layouts at one name a line: the layout tests found plots under
  10px there. A test of `contentMinRows` adds stats to its states, where a line more is a row more with the fork's
  heights.
- **The space above the states under the chart (#1335):** measured on the fork's card: 0.25em less 1px for compact
  states, 0.57em plus 3px for stacked ones, 0.2em plus 4px for a table (upstream's 0.35em put the table over the
  chart), and nothing beside range pieces (`layout: header`), which have no leading to move into. Without upstream's
  pull. The layout tests measure drawn shapes without their outline (Firefox adds room for it) for
  the charts without axes.
- **The test of the column under the pointer (#1335):** finds the column from ECharts' layout of it, and waits for
  the tooltip. ECharts' highlight brightens the column by about 10%, upstream's filter by 25%: the test asks for 5%.
  A column at 0 isn't tested: a fork column has no outline (`stroke_width` is for lines), and one at 0 has no height.
- **The fade towards zero (#1336):** the stops from the series' values (`areaFadeStops`). A y axis with `inverse`
  (in an `echarts_config`, as upstream's `reversed`) turns the fade over, and a stacked area fades out towards the
  area under it. In the test views, the reversed axis card has `inverse`, the docs card's axis `interval: 4`, and the
  card of a gradient of `apex_config` is left out: the fork has no such option.
- **The curves (#1338):** `monotoneCubic` is ECharts' smooth curve, which was the fork's `smooth`: the default curve
  looks as before. `smooth` is ECharts' smooth curve with level handles (`smoothMonotone: 'x'`), which was the fork's
  `monotoneCubic`. The 11 docs pictures of cards that set a curve are drawn again, among them `Header.png`, `modern.png`
  and `aggregate_func.png`, which also lose the legend they had when drawn before the modern layout became the
  default.

#### Kept as the fork's own

- **The changelog and the version (`ed41088`, `0815385`).** Upstream's release commits of 3.1.0-dev.2 and
  3.1.0-dev.3.

---

### 2026-12-14: 3.1.0-dev.1, and #1327

- Upstream range: `14b7080` to `3961073`, on upstream's dev: 3.1.0-dev.1 (`364ab93`), with #1319 to #1326, then
  #1327, not released yet.
- Fork: `a00532a` (#1319), `2a6a045` (#1320), `5c6c892` (#1321), `bfcdc09` (#1322), `0da6d93` (#1324), `a63a350`
  (#1325) and `7c0a4a5` (#1326), and the merge record.

#### Ported

- The layout of the card (#1319):
  - states beside the chart that don't fit go on top of it (`src/header/side-states.ts`), and the card tries them
    beside it again when it gets wider;
  - in a section, the card asks for the rows of what it shows: the title, the states and their stats, a range
    selector, the legend and a brush;
  - the states under the chart are as far from it in every header mode, and so is the range selector under it;
  - in the minimal layout, the states beside the chart are as far from it as in the other layouts;
  - the Playwright tests of the layout (`npm run test:layout`, `e2e/`, the `layout tests` workflow), and the
    "Minimal layout" test view.
- `variables` and `this` in JavaScript code (#1320): `variables` in the card and its templates, given to every
  `[[[ ]]]` code, `transform`, `data_generator` and the tooltip's code, with the card as `this`.
- `brush.selection_position` (#1321): the selection starts at the start or end of the brush, or before, around or
  after now. Its docs example and picture (`brush_now.png`).
- Labels of the y-axis with the decimals they need (#1322): without `decimals`, `0.05`, `0.10`... when the step needs
  them, none for whole-number data, and more when two labels would be the same.
- `fade: false` (#1324): a flat area in the modern layout. Its docs picture (`area_fade.png`).
- `[[[ ]]]` code runs again when the card shows another period (#1325): a range_selector preset or its arrows, a
  followed synced card, or the energy date picker.
- `energy_date_selection: { today: graph_span }` (#1326): on today, the card's `graph_span` up to now.

#### Left out

- Nothing.

#### Not needed with ECharts

- **Areas next to a color_threshold (#1324).** ApexCharts takes one fill type for all the series of a chart: the
  gradient of a color_threshold series made the areas of the modern layout gradients without stops, drawn empty.
  Each ECharts series has its own fill: a color_threshold series is colored by its visualMap, the other areas fade out
  in their own color.
- **The space under the chart in a section, and the minimal layout's offset (#1319).** Upstream adds back the space
  ApexCharts leaves under a chart of a fixed height (`chartBottomSpace`, `wrapperStyle`), and moves the minimal
  layout's chart down by its `offsetY`, which drew it over the states under it. The fork's chart keeps the same space
  under its labels in and out of a section, and its minimal chart stays in its box.
- **The Living room chart of the home page picture (#1327).** Upstream spaces the humidity points like the columns,
  as the first column stuck out of the plot (apexcharts.js#5479). ECharts keeps the columns in the plot: the fork's
  `Header.png` and `docs-wide.yaml` card stay as they are.

#### Adapted

- **The layout tests (#1319):** the harness mounts `echarts-card` and waits for its ECharts chart. It measures the
  plot from ECharts' grids (the brush is the second grid of the same chart), and the chart from the top of its box,
  as ECharts draws no label on the top line of a short chart. The cards have `cache: false`: the test page has no
  storage, where reading the cache never ends.
- **The rows the card asks for (#1319):** `contentMinRows` with the fork's heights, measured at 8 rows: its title,
  states, range selector and chart. The fork's HTML legend of the classic and minimal layouts counts its lines.
- **The spacing under the chart (#1319):** with CSS on the states and the range selector under the chart, as the
  fork's chart has no `parentHeightOffset`. The minimal layout keeps the states under the chart where they are: its
  plot goes down to the bottom of its box.
- **`variables` (#1320):** `echarts_card_templates` merge them; `echarts_config` code, the custom tooltip and the
  tooltip's time formatter get them too.
- **`brush.selection_position` (#1321):** from the window of the brush's ECharts dataZoom, with the selection kept
  when the period doesn't change.
- **The y-axis decimals (#1322):** ECharts places the ticks: the label formatter reads them from the axis when it
  draws (`tickDecimals`), with its nice steps of 1, 2, 2.5, 3 and 5. An axis without `decimals` no longer keeps its
  steps at 0.1 or more (`minInterval`); one with `decimals` still does.

#### Kept as the fork's own

- **The changelog and the version (`364ab93`).** Upstream's release commit of 3.1.0-dev.1.

---

### 2026-12-14: 3.0.1-dev.1, and #1318

- Upstream range: `d90f800` to `14b7080`, on upstream's dev: 3.0.1-dev.1 (`9a7988c`), with #1312, then #1318, not
  released yet.
- Fork: one commit for #1318, and the merge record.

#### Ported

- Charts in a sections view (#1318):
  - a chart under Home Assistant's title (`header.standard_format`) fits its cell: the title pushed the bottom of the
    chart, the states and the range_selector under it out of the card (#1314). The header under that title has no
    space above it, like Home Assistant's own cards;
  - a range bar with a title asks for two rows: in one, the bar or the title was cut off;
  - with `grid_options.rows: auto`, the card is as high as its content, as with `section_mode: false` (#1313);
  - the range_selector at the bottom has room under its buttons, which touched the bottom of the card (in and out
    of a section).
- Its docs, and its test view `section-standard-title.yaml`: `layout: classic` for the card with a legend, and
  `height` for `apex_config.chart.height`.

#### Left out

- Nothing.

#### Not needed with ECharts

- **ApexCharts kept to itself (#1312).** Upstream's build step points ApexCharts' page-wide `window.Apex` and
  `window.SVG` at an object of the card's own, so that another copy of ApexCharts on the page (edata's card) no
  longer draws or styles the card's charts. ECharts keeps its state in its modules: the fork's bundle sets no
  page-wide global but `window.customCards`, so another copy of ECharts or ApexCharts doesn't touch its charts.
- **The space under a chart in a section, and above the states and the buttons under it (#1318).** ApexCharts
  leaves `chart.parentHeightOffset` (15px) under a chart of a fixed height but not under one of 100%, as in a
  section: upstream adds it back in a section (`sectionChartBottom`), and pulls the states and the buttons under a
  chart up by as much. The fork's chart leaves the same few pixels under its labels (the `bottom` of its ECharts
  grid) in and out of a section, and the states under it are as far from it in every header mode and size.

#### Kept as the fork's own

- **The changelog and the version (`9a7988c`).** Upstream's release commit of 3.0.1-dev.1.

---

### 2026-12-13: 3.0.0-dev.11 to 3.0.0, and #1310, #1311

- Upstream range: `9834ed0` (3.0.0-dev.10) to `d90f800`, on upstream's dev: 3.0.0 (`60032b8`, also on master),
  then #1310 and #1311, not released yet.
- Fork: one commit per upstream change, `a77042f` to `2a401c0`, then `c6adada` (the test views) and `985e6fb` (the
  pictures), and the merge record `2a57f40`. `716d698` (#1285) was ported in the 3.0.0-dev.10 sync, ahead.

#### Ported

- The modern layout has no legend: the header names the series (#1286).
- The range_selector's compare control (#1287), then a menu of periods to tick, several at once (#1306).
- `[[[ ]]]` JavaScript code in any option, like button-card; `EVAL:` is deprecated (#1288).
- The migration guide (#1289), then the Version section with What's new (#1304): see Adapted.
- The dev container clones a Claude memory repository when its variables are set (#1290).
- One file per test view, in `test/views` (#1291), and every view the later changes added: see Adapted.
- Compared copies come after the card's series, which keep their index and their place in `color_list` (#1293).
- A new config from JavaScript code keeps the chart: a header-only change leaves it, the same window keeps the
  loaded data, and other data keeps the old chart, with its spinner, until it's loaded (#1294).
- The calendar's dates and hours follow the profile's formats, in its own element, `echarts-card-calendar` (#1295).
- The config defaults and checks in `card-defaults.ts`, the points a series draws in `chart-points.ts` and the
  annotations in `annotations.ts`, with tests (#1296): see Adapted. With its one fix: the chart still updates when
  none of a series' points has a date in it (29 February, a year away), for lines with `extend_to` and bands.
- Charts that start before the history show the hourly statistics (#1297), and going back further than the 5-minute
  statistics shows the hourly ones (#1298). Lines with 5-minute statistics show the hourly ones where Home Assistant
  deleted them (#1307).
- The issue forms' help texts no longer show in the issue (#1028, #1299).
- Cards inside Tabbed Card and similar containers no longer go blank (#1301).
- Buttons of other cards hide, show or isolate series (`fire-dom-event`), `chart_id`, and a series `id` (#1302).
- Lines from statistics go from edge to edge of the chart (#1303).
- Series offsets in chart spans, `-1span`, following the range selector (#1305).
- `compare` with an offset or a list (`-1y`), the change in the tooltip (`show.tooltip_compare`), what the header
  shows (`show.header_compare`), and buckets compared to date (#1306).
- Charts take the whole main column of a sidebar view with an empty sidebar (#1310).
- The header compares a forecast's value with the same moment of the compared period; a table header shows the
  compare only in its column (#1311).
- The new pictures, drawn with echarts-card: range_compare, compare_tooltip, compare_yoy, examples/series-buttons;
  compare, energy_date and range_calendar_popup drawn again. Upstream's are ApexCharts screenshots.
- From 2.4.0-dev.1, first left out: `forceNiceScale`'s rounding (#1165), as the `yaxis` option `force_nice_scale`
  (see the 2.3.0 to 2.5.1 entry).
- From 2.4.0-dev.3, first left out: `color_threshold` on a rangeArea band (see the 2.3.0 to 2.5.1 entry).

#### Left out

- Nothing: every change is ported, adapted, not needed with ECharts or kept as the fork's own.

#### Not needed with ECharts

- **The update to ApexCharts 8.10.1 (#1292)**, but for its zoom fix: see Adapted. It fixes bugs of ApexCharts, which
  the fork doesn't use. ECharts leaves no wide margins around columns, which it sizes from their spacing, and draws
  the names of its legend as text, never as HTML. Its fix of 100% stacking with a `yaxis` is of a setting of
  ApexCharts, `apex_config: { chart: { stackType: '100%' } }`, not an option of the card: the fork never had it, as
  `echarts_config` replaced `apex_config` and ECharts has no such setting. Its test card is left out of the Y axis
  view, as it tests that fix.
- **`chart-listeners.ts` (#1296).** It follows the pointer and the fingers on ApexCharts' DOM, to show and place the
  tooltip, and makes up a pointer move to show the time hovered on another card of a `sync` group. ECharts has the
  events (`updateAxisPointer`, `globalout`), places its tooltip with the card's `placeTooltip` (its `position`), and
  shows a time with its `updateAxisPointer` action.
- **The y-axis ranges of `yaxis.ts` (#1296).** They set the `min`, `max` and `tickAmount` of ApexCharts' axes from
  what the series show. ECharts fits a plain `auto` bound and rounds it, and picks the ticks, itself. The bounds of
  the `yaxis` option are in the fork's `yaxis.ts`, as upstream's. Their rounding with `forceNiceScale` (`niceMinMax`)
  is #1165's, ported in this sync as `force_nice_scale` (see the 2.3.0 to 2.5.1 entry).

#### Adapted

- **The ApexCharts update's zoom fix (#1292):** ApexCharts stops zooming in before the chart is empty. In the fork,
  the brush, and the zoom with `downsample`, left out the points outside the window: a window between two points
  drew an empty chart, and the lines stopped at the points inside it instead of reaching the edges. Each point now
  also has the times of the points around it on the x axis (`edge-points.ts`), so ECharts' `weakFilter` keeps the
  point just outside each edge.
- **The compared copies after the card's series (#1293):** a copy's column beside its series' and its row under it
  in the tooltip come from `drawOrder` in `chart-options.ts`, instead of `drawColumnsInOrder` (`compare-apex.ts`)
  and the sort in `time-tooltip.ts`. `compare-apex.ts` spreads the lists of the card's `apex_config` that hold a
  value per series over the copies; here, `seriesConfigList` lays a `series` list of the card's `echarts_config` out
  over the chart's series: an item per series of the config, which its copies take too, so it stays on the same
  series with comparing on or off. A band counts once too. The copies kept their series' own `echarts_config` and
  `yaxis_id` already. Upstream's `apex_config` section of the docs is the With `echarts_config` section, and its
  test card of the Compare view uses `echarts_config.series`.
- **The points a series draws (`chart-points.ts`, #1296):** upstream's, but for its last step, `objectPoints`, which
  turns a data_generator's point into ApexCharts' object: the fork's keeps its options after its value, which
  `styledPoint` reads (`chart-options.ts`). The card calls it for lines, columns, bands and candles, in place of its
  own code for each.
- **The annotations (`annotations.ts`, #1296):** upstream's `extremaAnnotations` and `nowAnnotation`, out of the
  card, drawn with ECharts instead of ApexCharts' annotations: the min/max labels as items of their series'
  `markPoint`, the `now` marker as a series of its own with a `markLine`. The same labels: what `show.extremas` asks
  for, on the point as drawn (none for a 29 February the chart doesn't show), turned over with `invert`, the time on
  a shade of the card, and placed by `extremas.ts`. Upstream's tests check them on ECharts' items, but for the
  label's axis: a `markPoint` is on its series' axis already.
- **The height kept while drawing (#1294):** `hold-height.ts` holds the card's height around ApexCharts' draws,
  which empty the chart first. ECharts draws over the old chart: only a rebuild needs it, and `_rebuild` now holds
  the exact height, not rounded, like `hold-height.ts`.
- **The modern layout's legend (#1286):** `echarts_config: { legend: { show: true } }` gives the ECharts legend.
- **The docs' Version section (#1289, #1304):** upstream's 3.0.0 is the fork's 4.0.0, so it is Version 4.0, in
  `docs/source/v4`, and the guide is from v3 of this card. It leaves out the range_selector's `step` and `max`: v3
  of this card had no range_selector.
- **Buttons of other cards (#1302):** the event's part is `echarts_card`, and `series-command.ts` hides and shows
  series through ECharts' legend actions, behind a small interface, instead of ApexCharts' internals.
- **Statistics edge to edge (#1303):** the points outside the chart are left out of the tooltip by the fork's
  `hoveredPoints`, instead of `time-tooltip.ts`, and of the `color_threshold` range of the chart too.
- **The tooltip's change against compared periods (#1306):** in the fork's tooltip rows, which hold real values,
  instead of `time-tooltip.ts`, with its style inline instead of the tooltip CSS.
- **The test views (#1291 and after):** the fork's changes to each view carried over, ApexCharts options in
  `echarts_config` written as ECharts ones (`stroke`/`markers` as `series.lineStyle`, `step`, `showSymbol`;
  `tickAmount` as `splitNumber`). The fork's own Custom tooltip view is a file of its own. The old Main, Main2, Long
  Term Stats and Test 3 views go, as upstream's: their cards were translations of upstream's.

#### Kept as the fork's own

- **The changelog, the version and the manual install of `installation.md` (`bcaa70c` to `60032b8`).** Upstream's
  release commits. 3.0.0's points the `wget` link and the `?v=` of the resource line at upstream's
  `apexcharts-card.js` 3.0.0. The fork's point at its own `echarts-card.js`, and its release script
  (`scripts/update_readme.sh`) sets them to each stable release.

#### Fixed along the way

- The docs pictures with a range selector or an icon (`985e6fb`): the page that draws them put its icons' paths
  among the card's elements while Lit cloned the card's template, which moved the card's bindings. The text between
  the arrows was missing and the next arrow wasn't greyed out at now. Home Assistant's own icon draws in a shadow
  root, so dashboards weren't affected.

---

### 2026-12-12: 3.0.0-dev.10

- Upstream range: `d56ebe7` (3.0.0-dev.9) to `9834ed0` (3.0.0-dev.10), on upstream's dev.
- Fork: one commit per upstream change, the merge record `5ccf072`, then `52f4f1d` (the reorganisation) and
  `d5e1344` (the main picture). The merge record's message still lists those two as not taken: they were ported after
  it. The reorganisation is upstream's `716d698` (#1285), which came after this range, in 3.0.0-dev.11: it was taken
  ahead, so that the files line up with upstream's for the next sync. Later `0923d12`, which downsamples candlesticks
  and bands (#1274), first left out here, and `cca3b2b`, which fixed the fork's zoom (see Fixed along the way).

#### Ported

- Candlestick header stats: the change starts from the first open, min and max come from the lows and highs (#1273).
- `downsample` (#1274). Candlesticks and bands too, in `0923d12`: they were first left as they were.
- `show.background: false` (#1275).
- The `calendar` range_selector preset: a pop-up with dates, sampling and ranges, which synced cards follow (#1276).
- Range bar: a card with a `range_selector`, a `sync` group and no series drives its group (#1277).
- The changelog is left out of docs search (#1280).
- `energy_date_selection`, following Home Assistant's energy date picker, with compared periods (#1278). Also the fix
  that pads statistics columns in Home Assistant's calendar.
- Series `compare` (#1279).
- The card's own texts in 60 languages, and offsets written in the language (#1281). The `locale` row in the docs,
  which still said dates only, now says so too (`6d5e9be`).
- The header title styled like Home Assistant's Heading card title (#1282).
- CI: the docs build in its own workflow, and the card build skipped for docs-only changes (#1284).
- From 3.0.0-dev.11, ahead of the rest of it: the source grouped into folders by feature: `src/card`, `data`,
  `series`, `header`, `interaction`, `layouts`, `editor`, `i18n`, `types` and `utils` (#1285). Lint now covers the
  subfolders.
- The pictures of the new features, retaken with echarts-card: calendar, calendar pop-up, range bar, compare, energy
  date. Upstream's are ApexCharts screenshots.
- The main picture, `Header.png`, showing the new header title (#1283): upstream's two cards in a dark and a light
  theme, drawn with echarts-card. Upstream's is an ApexCharts screenshot.

#### Left out

- Nothing: every change is ported, adapted or kept as the fork's own.

#### Adapted

- **`downsample`:** line, area and column series use ECharts' `sampling: 'lttb'`, plus a zoom that leaves out the
  points outside the window, so zooming in samples again. ECharts' sampling has no setting for a point count and uses
  about one point per pixel of the chart's width, so `points` doesn't apply to them. ECharts samples only line and bar
  series, and a band is two stacked series that it would sample apart: the card merges candlesticks and bands itself,
  as ApexCharts' reducer does upstream, to `points` in the window shown. A zoom, or the brush's selection coming to
  rest, merges the new window again. Upstream's reducer reads a gap as `0`; the card leaves gaps out of the merge.
- **Compared periods in the tooltip:** written into the fork's own tooltip HTML, since upstream's change edits
  ApexCharts' tooltip markup.
- **Toggling, isolating and highlighting a series with its compared periods:** done with ECharts' legend selection and
  highlight action. Upstream works on ApexCharts' internals.
- **CI (#1284):** still runs on pushes to main and dev. Upstream runs CI on pull requests only, because every change
  there lands through one. Changes to this fork are also pushed straight to dev, and upstream's setting would leave
  those pushes untested. Pushes to other branches are built by their pull request, as upstream did before (#1154, see
  the 2.3.0 to 2.5.1 entry).
- **One test (`localize.test.ts`)** gets a reference to Vite's types, because the fork's tsconfig doesn't load them.
- **The folders (#1285):** the files the fork shares with upstream go where upstream puts them, so later merges line
  up. The fork's own files go next to their upstream counterparts: `chart-options.ts` and its option tests in
  `layouts` (where upstream has `apex-layouts.ts`), `echarts.ts` and `config-templates.ts` in `card`, `time-axis.ts` in
  `data`, `tooltip-date-format.ts` in `interaction`. `echarts-card.ts` stays in `src`, like upstream's
  `apexcharts-card.ts`.

#### Kept as the fork's own

- **The release commit (9834ed0).** It holds upstream's changelog and version. The fork releases on its own.

#### Fixed along the way

- A zoom lost when the chart is drawn again (`cca3b2b`). Hiding a series from the header or the legend, or an entity
  an `EVAL:` reads changing, draws the chart again from the last update, with that update's zoom: a chart zoomed in
  since then went back out, while the card still showed it as zoomed.

---

### 2026-12-12: the documentation website

- Upstream range: the docs of 3.0.0-dev.5 to 3.0.0-dev.9 (`docs/source`, Zensical), which those syncs had left out.
- Fork: `b6e41b5`. Then `c6436f2`, which ported the screenshot tooling and the "Docs screenshots" views first left
  out here, and `fe11877`, which retook the 13 older pictures. Later `5c0245b`, which ported the removal of
  NEXT_VERSION (#1265, dev.8), first missed here.

#### Ported

- Upstream's site and pages, with the fork's text where the card differs from ApexCharts. Plus the fork's own pages:
  ECharts options, migrating from apexcharts-card, `tooltip_date_format`, development.
- The CI build with `--strict`, and publishing with mike from the release workflow.
- Upstream's screenshot tooling, in `c6436f2`: `test/docs-data.py` and `test/docs-data.js` fill the dev container's
  Home Assistant with the data of the pictures. `test/docs-examples.py` builds the "Docs examples" view of the test
  dashboard from `docs/source/examples`.
- The "Docs screenshots", "Docs screenshots (wide)" and "Docs screenshots (sections)" views of the test dashboard, in
  `c6436f2`.
- Upstream's pictures, every one of them, retaken with echarts-card from the cards of upstream's "Docs screenshots"
  views (upstream's are ApexCharts screenshots). The new pages got theirs in `b6e41b5`. The 13 older ones carried over
  from the README (aggregate_func, candlestick, charts_type, color_threshold, minimal, modern, multi-graph,
  multi_y_axis, now-marker, range_area, range_selector, sections, timeline) in `fe11877`.
- No NEXT_VERSION in the docs (#1265), in `5c0245b`: the dev docs, published with each pre-release, showed it as is,
  because the release script fills in the version for stable releases only.

#### Left out

- Nothing.

#### Adapted

- **The "Docs screenshots" views:** `echarts_config: { splitNumber: 4 }` for ApexCharts' `tickAmount: 4`, and the
  card's `height` for the timeline's `apex_config` chart height. The "Docs examples" view is built from the fork's
  docs, which already have echarts-card options.
- **`test/docs-examples.py`** keeps the views that come after the generated one. Upstream's drops them, and its test
  dashboard already has views after it (Downsample, Range calendar and later).
- **The versions in the docs (#1265):** the fork's own. Every upstream feature since 2.3.0 first comes in the fork's
  4.0.0, so the notes say "since v4.0.0" where upstream's say v2.4.0, v2.5.0 or v2.5.1, and "before 4.0.0" where
  upstream's say "before 3.0.0". Like upstream, the features of its 3.0.0 have no note.

#### Fixed along the way

- A rangeArea band whose lower edge goes below 0 was filled from 0 (`e5de431`).

---

### 2026-12-11 to 12: 3.0.0-dev.1 to 3.0.0-dev.9

- Upstream range: `08a6eb0` (2.5.1) to `d56ebe7` (3.0.0-dev.9), on upstream's dev. Upstream's breaking defaults are
  taken (the modern layout and the header shown by default), so the fork's next release is a major one.
- Fork: `d0bcbfb` (dev.1), `4b3c3f8` (dev.2 to dev.4), `109b5f8` (dev.5 and dev.6), `f230843` (dev.7 to dev.9). Then
  `c6436f2`, which ported `scripts/test-worktree.sh`, first left out here. The documentation website of dev.5 to dev.9,
  also left out here at first, has its own entry above. Later `5fc8e56` (the tooltip's placement, #1270), `9b634d5`
  (Esc to reset the zoom), `aa13fba` (the tooltip's points, #1229) and `341004f` (fading the other series, #1230),
  also first left out here, and `9bfd5fe` (`dataPointIndex` for `modern_tooltip.custom`, #1254), first missed here.
  Then `9381f54` and `5542691` (the rest of #1229), `9ced1e5` (the y axes of #1230) and `ca110f9` (their docs), also
  first missed here. Also `f7f88fd` and `5b31907`, which fixed the fork's zoom and sync (see Fixed along the way).

#### Ported

- dev.1: the modern layout as the default, the header as the legend, `toggle-series`, `show.header_stats`, `z_index`,
  `header.icon`, `modern_tooltip`. color_threshold, brush and hidden_by_default leave experimental.
- dev.1: which points the tooltip lists, in `aa13fba` (#1229): a column or a candle only when the time is in its slot,
  not across a gap in its data, and every listed point marked on the chart. Then, in `9381f54` and `5542691`, the
  series' names without a colon after them, and `modern_tooltip.custom` not called when no series has a value. The
  docs of it all in `ca110f9`.
- dev.1: hovering a series in the header or the legend fades the others, in `341004f` (#1230). The docs already said
  so, but nothing faded. With several y axes, the axes the series isn't drawn on fade too, in `9ced1e5`.
- dev.2 to dev.4: the span starting exactly graph_span before its end, the history cache module, data_generator points
  with `fillColor`, the chart end from statistics buckets, and the card's height kept while a preset rebuilds the chart
  (#1240). Also `scripts/test-worktree.sh`, with its `--serve` option (#1247), in `c6436f2`: it makes the dev
  container's Home Assistant load the build of the main checkout or of any worktree (see the 2.3.0 to 2.5.1 entry).
- dev.5 and dev.6: `show.in_tooltip`, `show.chart_stats`, the new header stats, `modern_tooltip.custom`,
  `header.states_align`.
- dev.6: the point's index in its series (`dataPointIndex`) in each row `modern_tooltip.custom` gets (#1254), in
  `9bfd5fe`. The first port of `custom` left it out.
- dev.5 to dev.9: the documentation website, in `b6e41b5` (see the entry above). It was left out at first, to keep
  the README as the docs.
- dev.7 to dev.9: range_selector `step`, `skip` and `max` per preset (breaking), header `position`, `mode` and `size`,
  `diff_pct` and `header_stats_color`, `isolate-series`, `zoom`, `sync`.
- dev.7: Esc to reset the zoom, in `9b634d5`. Upstream gets it from ApexCharts' own zoom, so the port of `zoom` didn't
  bring it at first.
- dev.9: the tooltip beside the pointer, 12px from a mouse and 40px from a finger, so that a finger doesn't hide it on
  a phone (#1270), in `5fc8e56`.

#### Left out

- Nothing: every change is ported, adapted, not needed with ECharts or kept as the fork's own.

#### Not needed with ECharts

- **Hiding, fading and reordering series through ApexCharts' internals (dev.1).** ApexCharts has no API to hide a
  series from the header, fade the others on hover, or draw a series in front (`z_index`), so upstream edits the SVG
  that ApexCharts draws. ECharts has an API for each, which the ported features use: legend selection, the highlight
  action with each series' `emphasis.focus` (the fading, in `341004f`, and the y axes' opacity, in `9ced1e5`), and
  each series' `z`.
- **The brush fix for sections views (a778aec, #1223).** In upstream the brush is a second ApexCharts chart, in its
  own box under the main chart. In a sections view the main chart filled the whole card, which pushed that box out of
  it; the fix makes the main chart fill only the room the brush leaves. In the fork the brush is a slider
  (`dataZoom`) drawn inside the same ECharts chart, in a strip the chart keeps at its bottom. There's no second box to
  push out, so the fork never had the bug.
- **The tooltip following the finger (dev.3, #1240).** Upstream's marks of the tooltip's points followed pointer
  events, which stop once the page scrolls with the finger: they stayed on the point first touched. It adds a
  `touchmove` listener. ECharts moves its tooltip and its axis pointer, which the fork's marks follow, on touch events
  already. A sweep that starts sideways keeps the page from scrolling, and one that starts up or down scrolls it and
  hides the tooltip (the card's touch gestures, `touch-gesture.ts`). The other half of #1240, a pop-up's scroll
  position kept, is ported (see dev.2 to dev.4).

#### Adapted

- **`zoom` and `sync`:** built on ECharts' inside dataZoom, showTip and axis pointer, since upstream drives
  ApexCharts' zoom and tooltip.
- **The tooltip's placement (#1270):** done with ECharts' tooltip `position`, which keeps it inside the chart. Upstream
  moves ApexCharts' tooltip box itself and keeps it inside the card. The card tells a finger from a mouse by the
  pointer events on the chart, captured before ECharts shows the tooltip.
- **Esc to reset the zoom:** written for the fork's zoom. A drag leaves the focus on the chart, and Esc also drops the
  selection being drawn.
- **The tooltip's points (#1229):** the tooltip and the marks share one list of the points at the time in the
  tooltip's title, the time of the nearest point (upstream uses the time under the pointer). The marks are ECharts'
  highlight of each point, where upstream draws its own dots over ApexCharts' chart. A band gets no mark, since it is
  two stacked series.
- **Fading the other series (#1230):** each series fades the others when highlighted (`emphasis.focus`), and the
  card's marks of the tooltip's points don't (`notBlur`). Upstream fades them through ApexCharts' legend classes.
  ECharts' blur also fades a pie's other slices when hovering a slice itself. ECharts' blur leaves the axes, so the
  card fades the other y axes itself, to ApexCharts' 0.2, by merging their opacity into the chart's option.
- **`modern_tooltip.custom` (#1254):** gets no `w`, which upstream passes as ApexCharts' chart object: the fork has
  none to give, and the rows and points carry what a tooltip needs. The rest is upstream's: `title`, `time`, `rows`,
  `points`, `hass`, and in each row `seriesIndex`, `dataPointIndex`, `name`, `color`, `value`, `text`, `point` and
  `html`.

#### Kept as the fork's own

- **The tooltip's markup (dev.1 and dev.7).** Upstream fixes the HTML it injects into ApexCharts' tooltip box, and its
  CSS, such as the dot of a candle's row on the series name's line (#1257). The fork's tooltip is its own HTML, given
  to ECharts by its formatter (`tooltipRow` and `candleTooltipRow`, `chart-options.ts`), with that dot already on the
  name's line. The tooltip's features, the points it lists and marks, its placement and its look (the names without
  a colon) were ported (see Ported and Adapted).
- **The release commits.** They hold upstream's changelog and version. The fork releases on its own.

#### Fixed along the way

- Zoom on charts that can't zoom (`f7f88fd`). A drag on a timeline, or a zoom of the sync group on a timeline, a pie
  or a chart with a brush, left a zoom-out button that did nothing. Upstream doesn't zoom timelines either. A chart over
  time without `zoom` now follows its group's zoom, as upstream's docs say every chart does.
- `sync.tooltip: false` (`5b31907`). The card still showed its tooltip when another card of its group was hovered: it
  hid the tooltip, then moved its axis pointer, which shows it again.

---

### 2026-12-11: 2.3.0 to 2.5.1

- Upstream range: `83c226f` (2.2.4, where the fork last met upstream) to `08a6eb0` (2.5.1), on upstream's master.
- Fork: `834456a` (2.3.0), `09ea77e` (2.4.0-dev.1 and dev.2), `51f3e23` (dev.3), `c0b4852` (dev.4), `09c960e` (2.4.0),
  `e58faea` (2.5.0-dev.1), `8a46cdc` (2.5.0), `7737867` (2.5.1). Then `3498a45` (test dashboard) and `6fe57bc`
  (release workflow). Later `c6436f2`, which ported the development environment first left out here, and `cabb1ed`
  and `608af5e`, which ported upstream's CI fixes (#1154), first missed here. Also `forceNiceScale`'s rounding
  (#1165), as `force_nice_scale`, and `color_threshold` on a band, both first left out here, in the 2026-12-13 sync
  (see Adapted).

#### Ported

- 2.3.0: `show.unit`, `float_precision`, the server time zone across DST, the chart disposed on disconnect,
  color_threshold fixes, `ha-ripple`, stacking fixes, `align_to` with a negative max (#1139), `EVAL:` in
  `echarts_config` returning a copy and ignoring empty keys (#1144), the history cache without lz-string compression,
  faster handling of very large histories, the `1'234'567.89` number format, N/A instead of NaN in the header, the
  extra config keys Home Assistant and other cards add (`disabled`, `uix`, `ll_*`) accepted, and upstream's tooling
  (ESLint 10, Rollup 4, TypeScript 6, Vitest).
- 2.3.0: upstream's CI fixes (#1154): the stale bot's message says 60 days, as the bot waits (`cabb1ed`), and pushes
  are built on main and dev only, other branches by their pull request (`608af5e`, the docs build too). The release
  job already had the permissions #1154 gives it.
- 2.4.0: calendar durations, `group_by.align`, y-axis bounds from an entity or `EVAL:`, `EVAL:` reading hass,
  `chart_type: timeline`, `range_selector`, more `legend_value` options, thresholds from an entity or `EVAL:`,
  statistics without an entity, `type: rangeArea`, series names like Home Assistant's, `group_by` `increase` and
  `time_avg`, extrema labels, `type: candlestick`.
- 2.5.0: the visual editor, sections views, the card picker's suggestions, month and year offsets keeping each point's
  date, Home Assistant performing the header and title actions.
- 2.5.1: every missing statistics period is its own gap.
- Upstream's development environment, in `c6436f2` (#1134, #1138, #1247, fdc5a69):
  - the dev container on upstream's Home Assistant image, with `test/configuration.yaml` linked instead of mounted, and
    the GitHub CLI login and the Playwright browsers kept across rebuilds;
  - `scripts/test-worktree.sh` and `test/dev-loader.js`, which make Home Assistant load the build of the main checkout
    or of any worktree, and the "yaml (worktree)" dashboard (`/lovelace-worktree`) that shows its test dashboard;
  - VS Code's tasks and debug launch for them;
  - the test template sensors under the `template` key, which Home Assistant 2026.11 requires;
  - the Playwright MCP package (`@playwright/mcp`), and `.mcp.json`, which registers its headless browser for Claude
    Code. First left out to avoid clashing with a maintainer's own untracked `.mcp.json`; taken once that one was
    removed.
- Upstream's test dashboard (`test/ui-lovelace.yaml`), up to 2.5.1 in `3498a45`. The later syncs bring it up to
  3.0.0, one file per view since then. All of it but the #738 card of `apex_config.yaxis` (see Not needed with
  ECharts).

#### Left out

- Nothing: every change is ported, adapted, not needed with ECharts or kept as the fork's own.

#### Not needed with ECharts

- **The #738 test card of `apex_config.yaxis` (#1165).** Its axes come from `apex_config` alone, and ApexCharts rounds
  them itself. A y axis of the fork's `echarts_config` is rounded by ECharts, as a plain `auto` bound is.
- **ApexCharts' links between series and y axes (`generateYAxes`, `withSeriesNames`, #1160, 2.4.0-dev.1).**
  ApexCharts links a series to its axis by the series' name, and hides the axis once all of them are hidden:
  upstream writes the names of each axis's series into it, and again on every update, since the links break if the
  names change. In ECharts a series points at its axis by number (`yAxisIndex`), which the card works out once, and
  which can't go out of sync.
- **The timeline's axis rounding (`timelineAxisRange`, 2.4.0-dev.2, #1170).** ApexCharts rounds the end of a
  horizontal bar chart's time axis, leaving an empty space after now, which upstream works around. The fork's
  timeline is an ECharts custom series on a time axis that ends where the card says.
- **The border colours of threshold columns (#1159, 2.4.0-dev.1).** ApexCharts drew a grey border around the columns
  of a series with `color_threshold`, and upstream gives the border the threshold colours. ECharts' bars have no
  border. Upstream's helper (`thresholdStrokeColors`) came with the shared `color-threshold.ts`, unused.
- **The brush dash fix (#1172).** ApexCharts takes the dashes of the lines as one list for the whole chart, which
  upstream filled from the main chart's series for the brush too: with other series in the brush, the dashes went on
  the wrong line. In ECharts each series carries its own `lineStyle`, and each brush series is built from its own
  series (`buildTimeseriesSerie`).
- **The axes read through ApexCharts' `getState()` (#1183).** It changes how upstream reads the ranges ApexCharts drew
  its axes with, with no change in behaviour. The fork reads them from ECharts.
- **The redraw of the threshold area fills (#1190).** It redraws ApexCharts' gradients after each draw. The fork
  colours thresholds with ECharts' `visualMap`, which needs no redraw.

#### Adapted

- **The dev container** keeps the Node.js 22 feature, because the fork's CI builds with Node.js 22.
- **The test dashboard:** git kept the fork's file during the merges, because the two had drifted apart, and upstream's
  cards were added to it afterwards. They use `custom:echarts-card`, and each `apex_config` is replaced by its
  echarts-card counterpart (`echarts_config`, `height` and so on). The fork also has its own "Custom tooltip" view. The
  "Docs examples" view is at the end of the file: `test/docs-examples.py` builds it there from the fork's docs.
- **Release workflow (#1209), in `6fe57bc`.** It fast-forwards `main` to dev before a stable release, and dev to the
  release after. Upstream's does the same with `master`; the fork's release branch is `main`.
- **Candle colours:** set per series with `echarts_config`, where upstream sets them for the whole chart with
  `apex_config`.
- **`forceNiceScale`'s rounding (#1165, 2.4.0-dev.1), ported in the 2026-12-13 sync.** Upstream turns it on with
  `forceNiceScale: true` in a `yaxis`'s `apex_config`, which the fork doesn't have: it is the `yaxis` option
  `force_nice_scale`. `niceMinMax` and its tests are upstream's. Sharing the ticks of the first axis is
  `niceYAxisRanges` (`yaxis.ts`), tested with the #738 cards' values: ECharts' `interval` instead of ApexCharts'
  `tickAmount`, which an axis's `echarts_config.splitNumber` gives. With it, the card works out a plain `auto` bound
  too, as upstream. The #738 test cards are in the Y axis view, but for one (see Not needed with ECharts): the one
  without the option uses soft bounds the data goes past, since ECharts rounds a plain `auto` bound itself. The #728
  card and the forecast recipe use the option, as upstream's, and the recipe's picture is taken again.
- **`color_threshold` on a rangeArea band (2.4.0-dev.3), ported in the 2026-12-13 sync.** The band is two stacked
  ECharts series, its lower edge and its height on it, so its own values are heights. But ECharts lays the colours
  of a line's `visualMap` out along the y axis, by the value at each height, and redoes it on each draw, resize and
  zoom: the band and its edges are coloured by their values, given the band's own lowest and highest values
  (`bandMinMax`) for the range of the colours. Tested in `band-threshold.test.ts`, ECharts' layout of the colours
  included. The docs of rangeArea say again, as upstream's, that `color_threshold` works with a band.
- **Upstream's fixes to `apex_config`, the brush, the tooltip, the formatters and the extrema labels (2.3.0 and
  2.4.0).** Their code drives ApexCharts, but the fork already behaves as each one intends:
  - `apex_config` arrays replace the card's defaults instead of being appended (#1140): the fix is in the shared
    `mergeDeep`, and `echarts_config` merges an array item by item, never appending to it.
  - An empty key in `apex_config` no longer breaks the card (#1144): `echarts_config` ignores empty keys (see
    Ported).
  - Brush series keep their own colours (#1141): the fork's brush series take their series' colours
    (`_brushColors`).
  - The main chart stays on the brush selection across data refreshes (#1114): the fork keeps it (`_brushWindow`).
  - Tooltips readable again, with Home Assistant's theme colours (#1135): the fork's tooltip takes its colours from
    the theme.
  - Tooltips, legends and data labels follow name, unit and number format changes (#1151): upstream's formatters
    read the current hass instead of the one the chart was built with. The fork builds its options, formatters
    included, again at each update, from the current hass.
  - Extrema labels on their series' y axis (`seriesYAxisIndex`, #1189): the fork's labels are markPoints of the
    series, so they are always on its axis.

#### Kept as the fork's own

- **The lockfile.** Upstream's resolves upstream's dependencies, ApexCharts included. The fork's resolves ECharts and
  must stay installable by CI's Node 22 / npm 10.
- **The ApexCharts layouts, the hidden series and the legend's order (#1160, 2.4.0-dev.1).**
  - The layouts (`apex-layouts.ts`) are ApexCharts' default options for each `layout`. The fork's are ECharts options,
    in `chart-options.ts`.
  - `hiddenSeries` and `seriesUpdates` send which series are hidden again on every update, because ApexCharts forgets
    the series hidden from the legend when new data comes in, and goes back to `hidden_by_default`. The card keeps
    track of the hidden series itself (`_legendSelected`) and sets them on ECharts' legend when it rebuilds the chart.
  - Legend clustering: ApexCharts' legend groups series by stack group or y axis, which reorders them, so upstream
    turns that off unless stack groups are used. The fork draws its own legend in HTML, always in the config's order.
- **The ApexCharts card refactor (#1171).** No change in behaviour. Its parts in the files the fork shares with
  upstream came with them: `graphEntry.ts` (one place for the cache writes, the state reading and the number parsing,
  the statistics offsets in a table), the action handler and `utils.ts`. Its parts in `apexcharts-card.ts` and
  `apex-layouts.ts` restructure code the fork has its own of, in `echarts-card.ts` and `chart-options.ts`.
- **The timeline's tooltip markup (2.4.0-dev.2, #1170).** The fork's timeline has its own tooltip.
- **ApexCharts' locales (#1188, and 2.3.0).** ApexCharts' translation files for month and day names, and #1188's
  matching of Home Assistant's regional languages (pt-BR, zh-Hant) to them. The fork writes dates with the browser's
  `Intl`, which takes those languages as they are.
- **Upstream's changelog, version and README licence text.** The fork releases on its own, and its licence text also
  covers ECharts.
