## [6.0.0-dev.3](https://github.com/tvcsantos/echarts-card/compare/v6.0.0-dev.2...v6.0.0-dev.3) (2026-12-27)

### Bug Fixes

* **brush:** a moved selection stays where the user left it on every refresh ([c1a9479](https://github.com/tvcsantos/echarts-card/commit/c1a947950d2b4fa763919e1c4ce00cae01423fc8)), closes [RomRider/apexcharts-card#1428](https://github.com/RomRider/apexcharts-card/issues/1428)

  A brush selection you moved or resized went back to its default place and width on the second refresh. It now stays where you left it. One you haven't moved still follows its position.


### Chores

* merge upstream apexcharts-card up to 7d951cd, ported to ECharts ([38f8da9](https://github.com/tvcsantos/echarts-card/commit/38f8da99911e34dd88b79620862f63f3d7a4d895)), closes [RomRider/apexcharts-card#1428](https://github.com/RomRider/apexcharts-card/issues/1428) [RomRider/apexcharts-card#1429](https://github.com/RomRider/apexcharts-card/issues/1429)

## [6.0.0-dev.2](https://github.com/tvcsantos/echarts-card/compare/v6.0.0-dev.1...v6.0.0-dev.2) (2026-12-26)

### Features

* **compare:** `compare_styles` sets the color, opacity and line of the compared periods ([5bb8d88](https://github.com/tvcsantos/echarts-card/commit/5bb8d88049d910a759b6fa4b53a230f05ee16541)), closes [RomRider/apexcharts-card#1425](https://github.com/RomRider/apexcharts-card/issues/1425)

  `compare_styles` on a series sets how its compared periods are drawn: a color, an opacity, and the width and dashes of the line, for each period or for all of them. For example yesterday as a solid grey line and last week as a dotted purple one. See [Look of the compared periods](https://tvcsantos.github.io/echarts-card/stable/config/series/#look-of-the-compared-periods).

* **header:** `show_dots` and `highlight_on_hover` work with every layout, and the dots always show with `modern` ([98dfe53](https://github.com/tvcsantos/echarts-card/commit/98dfe53ae163ae65a72b7f4cfb6b304efcc1f6f2)), closes [RomRider/apexcharts-card#1424](https://github.com/RomRider/apexcharts-card/issues/1424) [RomRider/apexcharts-card#1423](https://github.com/RomRider/apexcharts-card/issues/1423)

### Chores

* merge upstream apexcharts-card 3.3.0-dev.5, ported to ECharts ([63d0387](https://github.com/tvcsantos/echarts-card/commit/63d0387c1672214c2ac036cf3f934f6f31b9a116)), closes [RomRider/apexcharts-card#1424](https://github.com/RomRider/apexcharts-card/issues/1424) [RomRider/apexcharts-card#1425](https://github.com/RomRider/apexcharts-card/issues/1425)

## [6.0.0-dev.1](https://github.com/tvcsantos/echarts-card/compare/v5.0.0...v6.0.0-dev.1) (2026-12-25)

### ⚠ BREAKING CHANGES

* **heatmap:** a `chart_type: heatmap` card made for 4.5.0 to 5.0.0 shows an error until you change it: the `heatmap` option is gone, and each series needs a `cycle` for its columns. In place of `heatmap: {rows: hours}`, set `cycle: day` and `rows: day` on the series. See [how to change a card](https://tvcsantos.github.io/echarts-card/stable/charts/heatmap/#from-the-heatmap-of-450-to-500).

### Features

* **charts:** `cycle` shows a usual day, week, month or year ([329365e](https://github.com/tvcsantos/echarts-card/commit/329365e391687d63d7b57ee127f98b1a55334c34)), closes [RomRider/apexcharts-card#1418](https://github.com/RomRider/apexcharts-card/issues/1418)

  The series option `cycle` shows a usual day, week, month or year on a bar, radar or polar area chart: the average power at each hour of the day over the last 30 days, the energy of each day of the week, or today's solar power over a usual day. See [A usual day, week or year](https://tvcsantos.github.io/echarts-card/stable/charts/cycle/).

* **charts:** a data_generator can name the slots of a bar, radar, polar area, funnel or treemap chart ([192f808](https://github.com/tvcsantos/echarts-card/commit/192f80824107c34be15ca91d51d483b7b45ce42e)), closes [RomRider/apexcharts-card#1417](https://github.com/RomRider/apexcharts-card/issues/1417)

  A `data_generator` can name the slots of a bar, radar, polar area, funnel or treemap chart: a series whose code returns `[name, value]` pairs gets a slot for each pair. For example a slot per to-do list with its number of items from `todo.get_items`, a slot per day of a forecast, or a slot per key of an attribute. See [Slots from a data_generator](https://tvcsantos.github.io/echarts-card/stable/charts/category/#slots-from-a-data_generator).

* **charts:** bar, radar, polar area, funnel and treemap charts ([94a6946](https://github.com/tvcsantos/echarts-card/commit/94a69469634da16db90929684f6df793bcf553d3)), closes [RomRider/apexcharts-card#1416](https://github.com/RomRider/apexcharts-card/issues/1416)

  Bar, radar, polar area, funnel and treemap charts put rooms, devices or sensors side by side instead of over time. A series' `entities` gives each of them its slot, with its current state or a value over the period: the max of the day, the energy of the week from statistics, next to the week before with `compare`. See [Bar, radar and more](https://tvcsantos.github.io/echarts-card/stable/charts/category/).

* **charts:** heatmap charts ([bd6978f](https://github.com/tvcsantos/echarts-card/commit/bd6978faf01901ee2faf633a611b1d2ba10d1634)), closes [RomRider/apexcharts-card#1419](https://github.com/RomRider/apexcharts-card/issues/1419)

  New chart type `heatmap`: a table of cells colored by their value. It shows at a glance the hours of the week when the house uses the most power, the energy of each day of the year, or the temperature of each room day by day. See [Heatmap](https://tvcsantos.github.io/echarts-card/stable/charts/heatmap/).

* **charts:** xy charts, a sensor against another ([24e4e06](https://github.com/tvcsantos/echarts-card/commit/24e4e06cf34a3352efd3790936f8758f9b4fcf04)), closes [RomRider/apexcharts-card#1420](https://github.com/RomRider/apexcharts-card/issues/1420)

  New chart type `xy`: a sensor against another instead of over time. It shows how the energy of the heating follows the outdoor temperature, whether this winter uses less than the last one at the same temperatures, or the way of the sun across the sky. `trend: true` draws the line through the points. A `data_generator` can also return its own `[x, y]` points, eg. from an attribute. See [A sensor against another](https://tvcsantos.github.io/echarts-card/stable/charts/xy/).

* **header:** the header is the legend of polar areas and funnels too ([63de5ac](https://github.com/tvcsantos/echarts-card/commit/63de5ac964e569b0bb2bb336b42151869cc4b473)), closes [RomRider/apexcharts-card#1421](https://github.com/RomRider/apexcharts-card/issues/1421)
* **heatmap:** a new heatmap takes the place of the one of 4.5.0 ([9a2c8f7](https://github.com/tvcsantos/echarts-card/commit/9a2c8f737da936c81bcc32fd52292f1c0b86e149))

  The heatmap has new options, and its cards need a change: see [From the heatmap of 4.5.0 to 5.0.0](https://tvcsantos.github.io/echarts-card/stable/charts/heatmap/#from-the-heatmap-of-450-to-500). The other chart types don't change.


### Documentation

* **changelog:** remove the Co-Authored-By lines in the breaking changes of 3.0.0 and 5.0.0 ([c9cc529](https://github.com/tvcsantos/echarts-card/commit/c9cc5294d9658a790efc837ca79824ce6518bd1f))
* **heatmap:** how to move from the heatmap of 4.5.0 to 5.0.0 ([058209b](https://github.com/tvcsantos/echarts-card/commit/058209b02d0d34296ce83941b906b869d18460b5))

### Chores

* merge upstream apexcharts-card 3.3.0-dev.3, ported to ECharts ([5871d75](https://github.com/tvcsantos/echarts-card/commit/5871d758e82bd5058e9637b2b30b6bb850036d8d)), closes [RomRider/apexcharts-card#1413](https://github.com/RomRider/apexcharts-card/issues/1413)
* merge upstream apexcharts-card 3.3.0-dev.4, ported to ECharts ([1fd88a6](https://github.com/tvcsantos/echarts-card/commit/1fd88a6e6fb5bf206969ff6f9c25d9813388481f)), closes [RomRider/apexcharts-card#1416](https://github.com/RomRider/apexcharts-card/issues/1416) [RomRider/apexcharts-card#1421](https://github.com/RomRider/apexcharts-card/issues/1421)
* **sync:** the sync log names the fork's commits by their new ids, after the history rewrite ([fbf5369](https://github.com/tvcsantos/echarts-card/commit/fbf5369002986cba3db65f7bc20e0ac691843152))

## [5.0.0](https://github.com/tvcsantos/echarts-card/compare/v4.6.0...v5.0.0) (2026-12-21)

### ⚠ BREAKING CHANGES

* **card:** `type: custom:echarts-card` no longer works: a card that still uses it shows an error, or another card that has the same name. Use `type: custom:echarts-ha-card`, the card's type since 4.6.0.

### Features

* **card:** remove `custom:echarts-card`, the card is `custom:echarts-ha-card` ([551116d](https://github.com/tvcsantos/echarts-card/commit/551116df8fe4ea9749590ccd5ef0259a328c9ce2))

  Replace `type: custom:echarts-card` by `type: custom:echarts-ha-card` in your dashboards: nothing else changes. See [Renamed from custom:echarts-card](https://tvcsantos.github.io/echarts-card/stable/installation/#renamed-from-customecharts-card).

## [4.6.0](https://github.com/tvcsantos/echarts-card/compare/v4.5.0...v4.6.0) (2026-12-21)

### Features

* **card:** `custom:echarts-ha-card`, a name no other card uses ([4576f73](https://github.com/tvcsantos/echarts-card/commit/4576f73be00143b18bcf3624a8b17e544e975c94))

### Bug Fixes

* **card:** release the warning to move to `custom:echarts-ha-card` ([475a5e1](https://github.com/tvcsantos/echarts-card/commit/475a5e1a064f38f771468d71406a1a224e84180c))

### Documentation

* **card:** warn to move to `custom:echarts-ha-card` before `custom:echarts-card` is removed ([32c092f](https://github.com/tvcsantos/echarts-card/commit/32c092ff923e5a8b03b13579bf9aa41b1a13fb8f))

  ⚠️ The card's type is now `custom:echarts-ha-card`. `type: custom:echarts-card` still works but is deprecated and will be removed in a future major version: replace it in your dashboards now. Nothing else changes. See [Renamed from `custom:echarts-card`](https://tvcsantos.github.io/echarts-card/stable/installation/#renamed-from-customecharts-card).

## [4.6.0-dev.2](https://github.com/tvcsantos/echarts-card/compare/v4.6.0-dev.1...v4.6.0-dev.2) (2026-12-21)

### Bug Fixes

* **card:** release the warning to move to `custom:echarts-ha-card` ([475a5e1](https://github.com/tvcsantos/echarts-card/commit/475a5e1a064f38f771468d71406a1a224e84180c))

### Documentation

* **card:** warn to move to `custom:echarts-ha-card` before `custom:echarts-card` is removed ([32c092f](https://github.com/tvcsantos/echarts-card/commit/32c092ff923e5a8b03b13579bf9aa41b1a13fb8f))

  ⚠️ The card's type is now `custom:echarts-ha-card`. `type: custom:echarts-card` still works but is deprecated and will be removed in a future major version: replace it in your dashboards now. Nothing else changes. See [Renamed from `custom:echarts-card`](https://tvcsantos.github.io/echarts-card/stable/installation/#renamed-from-customecharts-card).

## [4.6.0-dev.1](https://github.com/tvcsantos/echarts-card/compare/v4.5.0...v4.6.0-dev.1) (2026-12-21)

### Features

* **card:** `custom:echarts-ha-card`, a name no other card uses ([4576f73](https://github.com/tvcsantos/echarts-card/commit/4576f73be00143b18bcf3624a8b17e544e975c94))

## [4.5.0](https://github.com/tvcsantos/echarts-card/compare/v4.4.0...v4.5.0) (2026-12-21)

### Features

* **data_generator:** `data_action` charts weather forecasts, calendars... without a template sensor ([891e554](https://github.com/tvcsantos/echarts-card/commit/891e554c068e5ea1c73f88a1a9d663f09c51c693)), closes [RomRider/apexcharts-card#1405](https://github.com/RomRider/apexcharts-card/issues/1405)

  Chart a weather forecast or a calendar without a template sensor: `data_action` performs a Home Assistant action, like `weather.get_forecasts`, and your `data_generator` reads its answer as `response`. See [Data from a Home Assistant action](https://tiago.santos.com.pt/echarts-card/stable/advanced/data-generator/#data-from-a-home-assistant-action).

* **heatmap:** `chart_type: heatmap`, a row per series or the hours of each day ([3a1698a](https://github.com/tvcsantos/echarts-card/commit/3a1698ad688494ee1d1ae6ab77fcd8e813476fd0))

  A new chart type: `chart_type: heatmap` colors each `group_by` bucket by its value. Compare rooms or devices with a row per series, or see the hours of each day with `heatmap: { rows: hours }`, for example the energy used each hour of the last weeks. See [Heatmap](https://tiago.santos.com.pt/echarts-card/stable/charts/heatmap/).

* **i18n:** the zoom out and pan buttons in the card's language ([80d1c9b](https://github.com/tvcsantos/echarts-card/commit/80d1c9b436c0f7634ef6ab6a9f82e01df29d6eba))
* **labels:** `ha_label_contrast` writes labels in black or white like Home Assistant's history graph ([e51e6af](https://github.com/tvcsantos/echarts-card/commit/e51e6af1d82f3a6fa755522f3a6e7c670e0575cc)), closes [RomRider/apexcharts-card#1410](https://github.com/RomRider/apexcharts-card/issues/1410)
* **now:** `echarts_config` for the now marker ([8c96042](https://github.com/tvcsantos/echarts-card/commit/8c96042f62aedaadb70d9e571d056556b6d8084d)), closes [#7](https://github.com/tvcsantos/echarts-card/issues/7)

  The now marker takes an `echarts_config` of its own: put its label on the other side of the line with `markLine: { label: { position: insideEndBottom } }`, or change its line. See [With `echarts_config`](https://tiago.santos.com.pt/echarts-card/stable/config/now/#with-echarts_config).

* **series:** numbers show as numbers instead of On/Off, and `state_map` can name them ([1d870d0](https://github.com/tvcsantos/echarts-card/commit/1d870d0872f3fc60c70c717429a09b14236b8ee2)), closes [RomRider/apexcharts-card#1407](https://github.com/RomRider/apexcharts-card/issues/1407)

  A `state_map` gives names to numbers: a sensor that reports `0`, `1` and `2` can show "Idle", "Heating" and "Boost" in the header, the tooltip and on the y-axis. A number without a name shows as a number, also from a `transform` or a `data_generator` on an entity that is on or off: remove a `transform` like `x === 'on' ? 1 : 0` to see "On" and "Off".

* **timeline:** rows from a `data_generator`, with future states, and `in_header` picks the state shown ([3a2e279](https://github.com/tvcsantos/echarts-card/commit/3a2e2799f3f0da096152bdd18467c263e206bf32)), closes [RomRider/apexcharts-card#1404](https://github.com/RomRider/apexcharts-card/issues/1404)

  A timeline row can now show a schedule: return `[timestamp, state]` points from a `data_generator`, with `null` where a run ends. `in_header: before_now` shows the state in effect now in the header.

* **zoom:** pan a zoomed chart, shared with the sync group ([38d1870](https://github.com/tvcsantos/echarts-card/commit/38d18707c2882516a8c9f04aa3449af34dfe2edf)), closes [#9](https://github.com/tvcsantos/echarts-card/issues/9)

### Bug Fixes

* **compare:** previous periods fade with any colour, theme colours included ([c71d5a1](https://github.com/tvcsantos/echarts-card/commit/c71d5a1568b0fd8ca7a10ad0f20e1de64f137e6f)), closes [RomRider/apexcharts-card#1411](https://github.com/RomRider/apexcharts-card/issues/1411)
* **i18n:** day and month names of `time_format` and `range_label` in the card's language ([3266ca0](https://github.com/tvcsantos/echarts-card/commit/3266ca0d9d1bc52e0410850cc33e9e0a68e86704))
* **statistics:** data labels no longer show values from outside the chart ([1949700](https://github.com/tvcsantos/echarts-card/commit/19497002ae18551993265c1e248c95b42e41a5c0)), closes [RomRider/apexcharts-card#1413](https://github.com/RomRider/apexcharts-card/issues/1413) [RomRider/apexcharts-card#1412](https://github.com/RomRider/apexcharts-card/issues/1412)

### Chores

* **deps:** bump actions/setup-python from 6 to 7 ([#10](https://github.com/tvcsantos/echarts-card/pull/10)) ([a2151ec](https://github.com/tvcsantos/echarts-card/commit/a2151ec732910d2ff2b9ecc6ef7128d41b4996ef))
* merge upstream apexcharts-card 3.3.0-dev.1, ported to ECharts ([c7bed37](https://github.com/tvcsantos/echarts-card/commit/c7bed373c66d7c8ce8a811187d34a6b6b423fe2a)), closes [RomRider/apexcharts-card#1404](https://github.com/RomRider/apexcharts-card/issues/1404) [RomRider/apexcharts-card#1405](https://github.com/RomRider/apexcharts-card/issues/1405) [RomRider/apexcharts-card#1407](https://github.com/RomRider/apexcharts-card/issues/1407) [RomRider/apexcharts-card#1405](https://github.com/RomRider/apexcharts-card/issues/1405)
* merge upstream apexcharts-card 3.3.0-dev.2, ported to ECharts ([1c222e4](https://github.com/tvcsantos/echarts-card/commit/1c222e4e2bba3cc455acf9ffc03df758031c8ecb)), closes [RomRider/apexcharts-card#1410](https://github.com/RomRider/apexcharts-card/issues/1410) [RomRider/apexcharts-card#1411](https://github.com/RomRider/apexcharts-card/issues/1411) [RomRider/apexcharts-card#1411](https://github.com/RomRider/apexcharts-card/issues/1411)
* merge upstream apexcharts-card dev after 3.3.0-dev.2, ported to ECharts ([8a6e6ce](https://github.com/tvcsantos/echarts-card/commit/8a6e6ce28f07361caa9322ba96d3bc5f3c2796d3)), closes [RomRider/apexcharts-card#1413](https://github.com/RomRider/apexcharts-card/issues/1413)

## [4.5.0-dev.6](https://github.com/tvcsantos/echarts-card/compare/v4.5.0-dev.5...v4.5.0-dev.6) (2026-12-21)

### Bug Fixes

* **statistics:** data labels no longer show values from outside the chart ([1949700](https://github.com/tvcsantos/echarts-card/commit/19497002ae18551993265c1e248c95b42e41a5c0)), closes [RomRider/apexcharts-card#1413](https://github.com/RomRider/apexcharts-card/issues/1413) [RomRider/apexcharts-card#1412](https://github.com/RomRider/apexcharts-card/issues/1412)

### Chores

* merge upstream apexcharts-card dev after 3.3.0-dev.2, ported to ECharts ([8a6e6ce](https://github.com/tvcsantos/echarts-card/commit/8a6e6ce28f07361caa9322ba96d3bc5f3c2796d3)), closes [RomRider/apexcharts-card#1413](https://github.com/RomRider/apexcharts-card/issues/1413)

## [4.5.0-dev.5](https://github.com/tvcsantos/echarts-card/compare/v4.5.0-dev.4...v4.5.0-dev.5) (2026-12-21)

### Features

* **heatmap:** `chart_type: heatmap`, a row per series or the hours of each day ([3a1698a](https://github.com/tvcsantos/echarts-card/commit/3a1698ad688494ee1d1ae6ab77fcd8e813476fd0))

  A new chart type: `chart_type: heatmap` colors each `group_by` bucket by its value. Compare rooms or devices with a row per series, or see the hours of each day with `heatmap: { rows: hours }`, for example the energy used each hour of the last weeks. See [Heatmap](https://tiago.santos.com.pt/echarts-card/stable/charts/heatmap/).

## [4.5.0-dev.4](https://github.com/tvcsantos/echarts-card/compare/v4.5.0-dev.3...v4.5.0-dev.4) (2026-12-21)

### Features

* **labels:** `ha_label_contrast` writes labels in black or white like Home Assistant's history graph ([e51e6af](https://github.com/tvcsantos/echarts-card/commit/e51e6af1d82f3a6fa755522f3a6e7c670e0575cc)), closes [RomRider/apexcharts-card#1410](https://github.com/RomRider/apexcharts-card/issues/1410)

### Bug Fixes

* **compare:** previous periods fade with any colour, theme colours included ([c71d5a1](https://github.com/tvcsantos/echarts-card/commit/c71d5a1568b0fd8ca7a10ad0f20e1de64f137e6f)), closes [RomRider/apexcharts-card#1411](https://github.com/RomRider/apexcharts-card/issues/1411)

### Chores

* merge upstream apexcharts-card 3.3.0-dev.2, ported to ECharts ([1c222e4](https://github.com/tvcsantos/echarts-card/commit/1c222e4e2bba3cc455acf9ffc03df758031c8ecb)), closes [RomRider/apexcharts-card#1410](https://github.com/RomRider/apexcharts-card/issues/1410) [RomRider/apexcharts-card#1411](https://github.com/RomRider/apexcharts-card/issues/1411) [RomRider/apexcharts-card#1411](https://github.com/RomRider/apexcharts-card/issues/1411)

## [4.5.0-dev.3](https://github.com/tvcsantos/echarts-card/compare/v4.5.0-dev.2...v4.5.0-dev.3) (2026-12-21)

### Features

* **i18n:** the zoom out and pan buttons in the card's language ([80d1c9b](https://github.com/tvcsantos/echarts-card/commit/80d1c9b436c0f7634ef6ab6a9f82e01df29d6eba))
* **zoom:** pan a zoomed chart, shared with the sync group ([38d1870](https://github.com/tvcsantos/echarts-card/commit/38d18707c2882516a8c9f04aa3449af34dfe2edf)), closes [#9](https://github.com/tvcsantos/echarts-card/issues/9)

## [4.5.0-dev.2](https://github.com/tvcsantos/echarts-card/compare/v4.5.0-dev.1...v4.5.0-dev.2) (2026-12-21)

### Features

* **now:** `echarts_config` for the now marker ([8c96042](https://github.com/tvcsantos/echarts-card/commit/8c96042f62aedaadb70d9e571d056556b6d8084d)), closes [#7](https://github.com/tvcsantos/echarts-card/issues/7)

  The now marker takes an `echarts_config` of its own: put its label on the other side of the line with `markLine: { label: { position: insideEndBottom } }`, or change its line. See [With `echarts_config`](https://tiago.santos.com.pt/echarts-card/stable/config/now/#with-echarts_config).


### Chores

* **deps:** bump actions/setup-python from 6 to 7 ([#10](https://github.com/tvcsantos/echarts-card/pull/10)) ([a2151ec](https://github.com/tvcsantos/echarts-card/commit/a2151ec732910d2ff2b9ecc6ef7128d41b4996ef))

## [4.5.0-dev.1](https://github.com/tvcsantos/echarts-card/compare/v4.4.0...v4.5.0-dev.1) (2026-12-20)

### Features

* **data_generator:** `data_action` charts weather forecasts, calendars... without a template sensor ([891e554](https://github.com/tvcsantos/echarts-card/commit/891e554c068e5ea1c73f88a1a9d663f09c51c693)), closes [RomRider/apexcharts-card#1405](https://github.com/RomRider/apexcharts-card/issues/1405)

  Chart a weather forecast or a calendar without a template sensor: `data_action` performs a Home Assistant action, like `weather.get_forecasts`, and your `data_generator` reads its answer as `response`. See [Data from a Home Assistant action](https://tiago.santos.com.pt/echarts-card/stable/advanced/data-generator/#data-from-a-home-assistant-action).

* **series:** numbers show as numbers instead of On/Off, and `state_map` can name them ([1d870d0](https://github.com/tvcsantos/echarts-card/commit/1d870d0872f3fc60c70c717429a09b14236b8ee2)), closes [RomRider/apexcharts-card#1407](https://github.com/RomRider/apexcharts-card/issues/1407)

  A `state_map` gives names to numbers: a sensor that reports `0`, `1` and `2` can show "Idle", "Heating" and "Boost" in the header, the tooltip and on the y-axis. A number without a name shows as a number, also from a `transform` or a `data_generator` on an entity that is on or off: remove a `transform` like `x === 'on' ? 1 : 0` to see "On" and "Off".

* **timeline:** rows from a `data_generator`, with future states, and `in_header` picks the state shown ([3a2e279](https://github.com/tvcsantos/echarts-card/commit/3a2e2799f3f0da096152bdd18467c263e206bf32)), closes [RomRider/apexcharts-card#1404](https://github.com/RomRider/apexcharts-card/issues/1404)

  A timeline row can now show a schedule: return `[timestamp, state]` points from a `data_generator`, with `null` where a run ends. `in_header: before_now` shows the state in effect now in the header.


### Bug Fixes

* **i18n:** day and month names of `time_format` and `range_label` in the card's language ([3266ca0](https://github.com/tvcsantos/echarts-card/commit/3266ca0d9d1bc52e0410850cc33e9e0a68e86704))

### Chores

* merge upstream apexcharts-card 3.3.0-dev.1, ported to ECharts ([c7bed37](https://github.com/tvcsantos/echarts-card/commit/c7bed373c66d7c8ce8a811187d34a6b6b423fe2a)), closes [RomRider/apexcharts-card#1404](https://github.com/RomRider/apexcharts-card/issues/1404) [RomRider/apexcharts-card#1405](https://github.com/RomRider/apexcharts-card/issues/1405) [RomRider/apexcharts-card#1407](https://github.com/RomRider/apexcharts-card/issues/1407) [RomRider/apexcharts-card#1405](https://github.com/RomRider/apexcharts-card/issues/1405)

## [4.4.0](https://github.com/tvcsantos/echarts-card/compare/v4.3.0...v4.4.0) (2026-12-19)

### Features

* **brush:** set the height of the brush with `height` ([1d6fe51](https://github.com/tvcsantos/echarts-card/commit/1d6fe51784143183ff75b0fa154c86c277162225)), closes [RomRider/apexcharts-card#1400](https://github.com/RomRider/apexcharts-card/issues/1400)
* **legend:** Ctrl/Cmd+click or a long press shows only one series ([2786a6a](https://github.com/tvcsantos/echarts-card/commit/2786a6ad937c9a177892317de4e5948fddb0fe55)), closes [#3](https://github.com/tvcsantos/echarts-card/issues/3)

  Ctrl+click (Cmd+click on a Mac) or a long press on a series in the legend shows only that series, and the same again
  shows them all, like in Home Assistant's own charts. In the header of the modern layout, Ctrl or Cmd+click does it too.


### Bug Fixes

* **color_threshold:** a line or an area whose values are all the same is drawn ([875802e](https://github.com/tvcsantos/echarts-card/commit/875802e86878ab95b486efa8656fac5649a1cffd)), closes [#4](https://github.com/tvcsantos/echarts-card/issues/4)

  A line or an area with `color_threshold` whose values are all the same, or with a single point, shows again instead of
  leaving the chart empty.

* **sections:** a chart with a `height` is as high as its content ([d155f00](https://github.com/tvcsantos/echarts-card/commit/d155f00b3de709db1e7badee0609f6fe4432a681)), closes [RomRider/apexcharts-card#1400](https://github.com/RomRider/apexcharts-card/issues/1400)

  In a sections view, a chart with a `height` now has that height, and the card is as high as its content. Until now,
  `height` was ignored there. To keep the chart filling its rows, remove `height` or set `grid_options.rows`.

* **yaxis:** labels with the same decimals in every number format, and no negative zero ([ad3aa26](https://github.com/tvcsantos/echarts-card/commit/ad3aa2649b57784d71b77f2c6916be45a17d2d3d)), closes [RomRider/apexcharts-card#1401](https://github.com/RomRider/apexcharts-card/issues/1401)

### Documentation

* **sync-log:** the height of the brush is ported ([e1b9a05](https://github.com/tvcsantos/echarts-card/commit/e1b9a05a0232fb1ff340c219753ca34898960334))

### Chores

* merge upstream apexcharts-card 3.2.0, ported to ECharts ([69561dd](https://github.com/tvcsantos/echarts-card/commit/69561dd6e8478f5130eaaf6b49c29e60c40a4e26)), closes [RomRider/apexcharts-card#1400](https://github.com/RomRider/apexcharts-card/issues/1400) [RomRider/apexcharts-card#1401](https://github.com/RomRider/apexcharts-card/issues/1401)

## [4.4.0-dev.2](https://github.com/tvcsantos/echarts-card/compare/v4.4.0-dev.1...v4.4.0-dev.2) (2026-12-18)

### Bug Fixes

* **color_threshold:** a line or an area whose values are all the same is drawn ([875802e](https://github.com/tvcsantos/echarts-card/commit/875802e86878ab95b486efa8656fac5649a1cffd)), closes [#4](https://github.com/tvcsantos/echarts-card/issues/4)

  A line or an area with `color_threshold` whose values are all the same, or with a single point, shows again instead of
  leaving the chart empty.

## [4.4.0-dev.1](https://github.com/tvcsantos/echarts-card/compare/v4.3.0...v4.4.0-dev.1) (2026-12-18)

### Features

* **legend:** Ctrl/Cmd+click or a long press shows only one series ([2786a6a](https://github.com/tvcsantos/echarts-card/commit/2786a6ad937c9a177892317de4e5948fddb0fe55)), closes [#3](https://github.com/tvcsantos/echarts-card/issues/3)

  Ctrl+click (Cmd+click on a Mac) or a long press on a series in the legend shows only that series, and the same again
  shows them all, like in Home Assistant's own charts. In the header of the modern layout, Ctrl or Cmd+click does it too.

## [4.3.0](https://github.com/tvcsantos/echarts-card/compare/v4.2.0...v4.3.0) (2026-12-18)

### Features

* **series:** a rangeArea band can follow other series, or reach the top or bottom of the chart ([764aaa2](https://github.com/tvcsantos/echarts-card/commit/764aaa2507c6accb4e895759bcd35af280f978a3)), closes [RomRider/apexcharts-card#1390](https://github.com/RomRider/apexcharts-card/issues/1390)

  A rangeArea band can follow the line of another series, or go up to the top or down to the bottom of the chart: for
  example the heating drawn up to the room temperature while it runs, or the gap between the room and its setpoint.

* **series:** on, off and other states draw without a transform ([d7f2661](https://github.com/tvcsantos/echarts-card/commit/d7f2661fddbf517bb03309f82b527ccfd0aaa2ae)), closes [RomRider/apexcharts-card#1387](https://github.com/RomRider/apexcharts-card/issues/1387)

  A binary_sensor, an input_boolean or any series of on/off states draws without a transform, and shows "On" and
  "Off" in the header, the tooltip and on its y-axis. `state_map` draws other states and names them.

* **timeline:** set the thickness of the bars with `barWidth` ([92d7ab1](https://github.com/tvcsantos/echarts-card/commit/92d7ab1102cc98056ed486a91e7fd8c1cee03f69)), closes [RomRider/apexcharts-card#1393](https://github.com/RomRider/apexcharts-card/issues/1393)

### Bug Fixes

* chart_type: line works like leaving it out ([990d6fd](https://github.com/tvcsantos/echarts-card/commit/990d6fd7081c7ee0effc1efb8ad0df658a4f816a)), closes [RomRider/apexcharts-card#1379](https://github.com/RomRider/apexcharts-card/issues/1379)
* **group_by:** a series whose entity becomes unavailable stops there, also at the end of the chart ([0674ff5](https://github.com/tvcsantos/echarts-card/commit/0674ff590bb96d79fb2dba9a57cdc528d3f73bdf)), closes [RomRider/apexcharts-card#1397](https://github.com/RomRider/apexcharts-card/issues/1397) [RomRider/apexcharts-card#1395](https://github.com/RomRider/apexcharts-card/issues/1395)
* **range-area:** steps of a stepline band between two entities ([aec76d3](https://github.com/tvcsantos/echarts-card/commit/aec76d3844071441529f077431486826562d5074)), closes [RomRider/apexcharts-card#1396](https://github.com/RomRider/apexcharts-card/issues/1396)
* **sections:** the card keeps the rows set in grid_options ([351188e](https://github.com/tvcsantos/echarts-card/commit/351188e6fa3c726e92d1edcbb73227c080cf41ea)), closes [RomRider/apexcharts-card#1385](https://github.com/RomRider/apexcharts-card/issues/1385)
* **zoom:** a drag with the toolbox's zoom button zooms once, and stays ([7737f69](https://github.com/tvcsantos/echarts-card/commit/7737f69257692967d2b7fefc0986806002570d38))

### Documentation

* **demo:** the charts have data again ([aab7e5b](https://github.com/tvcsantos/echarts-card/commit/aab7e5b2e321d1e08b677a8e088030db86698deb))
* fix errors and fill gaps across the documentation ([8cfb91e](https://github.com/tvcsantos/echarts-card/commit/8cfb91e776437db07f8b407204294fe7334305f9)), closes [RomRider/apexcharts-card#1393](https://github.com/RomRider/apexcharts-card/issues/1393)
* fix what was out of date ([1b70c01](https://github.com/tvcsantos/echarts-card/commit/1b70c01c730368967fc999c767db54fc4d1281db)), closes [#6](https://github.com/tvcsantos/echarts-card/issues/6)
* install from the Home Assistant Marketplace ([aae4e3b](https://github.com/tvcsantos/echarts-card/commit/aae4e3b17c4d37b49a882456c2385f3871e8f670))
* **range-area:** rename the page and document the full range option ([61fbc33](https://github.com/tvcsantos/echarts-card/commit/61fbc33831de7b15aa762dade5ea3ce1b2f53aa1)), closes [RomRider/apexcharts-card#1392](https://github.com/RomRider/apexcharts-card/issues/1392)
* **sync-log:** file three entries under their right sections ([237e538](https://github.com/tvcsantos/echarts-card/commit/237e53866493d633e271986502b04e1ba2e3df5e)), closes [RomRider/apexcharts-card#1343](https://github.com/RomRider/apexcharts-card/issues/1343) [RomRider/apexcharts-card#1370](https://github.com/RomRider/apexcharts-card/issues/1370) [RomRider/apexcharts-card#1393](https://github.com/RomRider/apexcharts-card/issues/1393) [RomRider/apexcharts-card#1393](https://github.com/RomRider/apexcharts-card/issues/1393)
* **sync-log:** the bar thickness of a timeline is adapted ([64e5206](https://github.com/tvcsantos/echarts-card/commit/64e5206fc59f0cda2ffa6cc298e752f345374d8c))
* **sync:** zoom controls of echarts_config aren't shared ([fcd73e4](https://github.com/tvcsantos/echarts-card/commit/fcd73e489e3c7a7a77e73478c4d01b7fadbd0e75))

### Chores

* merge upstream apexcharts-card 3.1.1-dev.1 to 3.2.0-dev.2, ported to ECharts ([b14e1f5](https://github.com/tvcsantos/echarts-card/commit/b14e1f5bb414c9f12b7a58ba69ec1198dada2a09)), closes [RomRider/apexcharts-card#1380](https://github.com/RomRider/apexcharts-card/issues/1380) [RomRider/apexcharts-card#1382](https://github.com/RomRider/apexcharts-card/issues/1382) [RomRider/apexcharts-card#1384](https://github.com/RomRider/apexcharts-card/issues/1384)
* merge upstream apexcharts-card 3.2.0-dev.3, ported to ECharts ([ad6ae61](https://github.com/tvcsantos/echarts-card/commit/ad6ae611bddf1dec380e4367f64d31470b4e7f74)), closes [RomRider/apexcharts-card#1396](https://github.com/RomRider/apexcharts-card/issues/1396) [RomRider/apexcharts-card#1397](https://github.com/RomRider/apexcharts-card/issues/1397)
* merge upstream apexcharts-card docs after 3.2.0-dev.2, ported to ECharts ([166917b](https://github.com/tvcsantos/echarts-card/commit/166917bbcc857a91810edbaa519a96d95206f841)), closes [RomRider/apexcharts-card#1392](https://github.com/RomRider/apexcharts-card/issues/1392) [RomRider/apexcharts-card#1393](https://github.com/RomRider/apexcharts-card/issues/1393)

## [4.2.0](https://github.com/tvcsantos/echarts-card/compare/v4.1.0...v4.2.0) (2026-12-16)

### Features

* **header:** `show_dots: false` hides the dots before the names ([425b70f](https://github.com/tvcsantos/echarts-card/commit/425b70ffa397a4e7a97dbb9f7f3bb1ea8ada0b4b)), closes [RomRider/apexcharts-card#1331](https://github.com/RomRider/apexcharts-card/issues/1331)
* Home Assistant's color names, like `light-green`, and its color picker in the editor ([9b5e86b](https://github.com/tvcsantos/echarts-card/commit/9b5e86bff48a42e9f4ffb601d0dbe5d96708b5c6)), closes [RomRider/apexcharts-card#1351](https://github.com/RomRider/apexcharts-card/issues/1351)

  The card's colors take the names of Home Assistant's own cards: `light-green`, `deep-orange`, `primary`... They follow
  your theme. The editor has Home Assistant's color picker (from Home Assistant 2026.1).

  Names that are also CSS colors, like `red`, `green` or `blue`, are now the ones of your theme: their shade changes a
  little. To keep the previous one, write it another way: `color: rgb(255, 0, 0)` for `red`. Colors in `echarts_config` don't change.

* **range_selector:** `layout` places the arrows, presets and compare each where you want them ([6b4b576](https://github.com/tvcsantos/echarts-card/commit/6b4b576bdcb6ca97b8a07d985c5a68f1cc2eef46)), closes [RomRider/apexcharts-card#1332](https://github.com/RomRider/apexcharts-card/issues/1332)
* **series:** `curve: monotoneCubic` is the new default ([a441fc8](https://github.com/tvcsantos/echarts-card/commit/a441fc88eb6e1c880b0f616ff3243eb4a56d3b7c)), closes [RomRider/apexcharts-card#1338](https://github.com/RomRider/apexcharts-card/issues/1338)
* **span:** weeks start on the first day of the week of your Home Assistant profile ([64f49ed](https://github.com/tvcsantos/echarts-card/commit/64f49edfa6ec5b0ee2748d147cf2e8052fd8f7ac)), closes [RomRider/apexcharts-card#1350](https://github.com/RomRider/apexcharts-card/issues/1350)

  `span: { start: week }` (or `end: week`) and the `this_week` and `last_week` ranges use the first day of the week of
  your Home Assistant profile. Until now, `week` always started on Sunday, and the ranges always on Monday.

  **Your charts may move by a day.** To always start on Monday, use `isoWeek` instead of `week`, or
  `{ name: this_week, config: { span: { start: isoWeek } } }` for a range. Home Assistant's weekly statistics always run
  from Monday to Sunday: use `isoWeek` with them, or `period: day`.


### Bug Fixes

* **card picker:** adding a card no longer freezes the browser when a sensor updates very often ([91a47d0](https://github.com/tvcsantos/echarts-card/commit/91a47d063ac4b38a27fcb7f2ae939a33356c0974)), closes [RomRider/apexcharts-card#1334](https://github.com/RomRider/apexcharts-card/issues/1334)
* charts no longer go blank and load again when the screen is rotated or the sidebar opened ([bdb3364](https://github.com/tvcsantos/echarts-card/commit/bdb33641c8c9731ef61c9f8c3c4ebb064c42412b)), closes [RomRider/apexcharts-card#1361](https://github.com/RomRider/apexcharts-card/issues/1361)
* charts with thresholds, stacked comparisons, variables and failed loads ([4efb8b1](https://github.com/tvcsantos/echarts-card/commit/4efb8b1c3037217bdc631cd7907f4830bf1bd9c5)), closes [RomRider/apexcharts-card#1341](https://github.com/RomRider/apexcharts-card/issues/1341)
* **compare:** columns no longer turn thin when you add a comparison ([e708f5a](https://github.com/tvcsantos/echarts-card/commit/e708f5aca3abbbcfedd675d0532991a85bca5a6e)), closes [RomRider/apexcharts-card#1371](https://github.com/RomRider/apexcharts-card/issues/1371)
* **editor:** a threshold at 0 can be edited, and a y-axis `min` or `max` of 0 is shown ([3e9de08](https://github.com/tvcsantos/echarts-card/commit/3e9de0828e871602087c1627f484939c2ce377fa)), closes [RomRider/apexcharts-card#1352](https://github.com/RomRider/apexcharts-card/issues/1352)
* in a section, the chart no longer shrinks just after it is drawn ([fad8dab](https://github.com/tvcsantos/echarts-card/commit/fad8dabb09d898210e93228a915739acc4e077ad)), closes [RomRider/apexcharts-card#1366](https://github.com/RomRider/apexcharts-card/issues/1366)
* **layout:** the same space above the states under the chart in every mode ([6fe7624](https://github.com/tvcsantos/echarts-card/commit/6fe7624176832df80ca45b07c1d5c85cc44b1b46)), closes [RomRider/apexcharts-card#1335](https://github.com/RomRider/apexcharts-card/issues/1335)
* **modern:** areas fade towards zero, also below it ([d4b537d](https://github.com/tvcsantos/echarts-card/commit/d4b537d4bd7dabf25e784ee79846282e5abf4b26)), closes [RomRider/apexcharts-card#1336](https://github.com/RomRider/apexcharts-card/issues/1336)
* range selector dates, axis bounds and single-point labels ([a6a02af](https://github.com/tvcsantos/echarts-card/commit/a6a02af8186bfc125c85f9315e533ddbef341bb1)), closes [RomRider/apexcharts-card#1345](https://github.com/RomRider/apexcharts-card/issues/1345)
* **range_selector:** the arrows stay in place from one period to the next ([b6405c4](https://github.com/tvcsantos/echarts-card/commit/b6405c4b7a85748478f764f9e2abf671db44a8e1)), closes [RomRider/apexcharts-card#1346](https://github.com/RomRider/apexcharts-card/issues/1346)
* **statistics:** the last column is no longer cut or missing when the chart ends inside a period ([3692a36](https://github.com/tvcsantos/echarts-card/commit/3692a36f9c1670adba933b634b60b69870767cfa)), closes [RomRider/apexcharts-card#1373](https://github.com/RomRider/apexcharts-card/issues/1373)
* **sync:** charts that follow a range bar share their zoom ([fc3d857](https://github.com/tvcsantos/echarts-card/commit/fc3d857a3ee2ed71adc1375d213e8da8bf6ff412)), closes [RomRider/apexcharts-card#1374](https://github.com/RomRider/apexcharts-card/issues/1374)
* **sync:** comparing with the previous period no longer freezes the page in a group without `follow` ([62d8081](https://github.com/tvcsantos/echarts-card/commit/62d80814753cd1b755e7f550fa47ed8c746c3526)), closes [RomRider/apexcharts-card#1343](https://github.com/RomRider/apexcharts-card/issues/1343)
* **sync:** showing another period resets the zoom of the whole group ([a39b34e](https://github.com/tvcsantos/echarts-card/commit/a39b34e85252cad23bbae89453f324a782f4f37f)), closes [RomRider/apexcharts-card#1370](https://github.com/RomRider/apexcharts-card/issues/1370)
* the cards below no longer jump down when a chart is drawn ([62769e3](https://github.com/tvcsantos/echarts-card/commit/62769e359761cc65e6dcb70d9e154bfad1b22531)), closes [RomRider/apexcharts-card#1363](https://github.com/RomRider/apexcharts-card/issues/1363)
* the chart shows the last state right after it changes ([248e1f6](https://github.com/tvcsantos/echarts-card/commit/248e1f6ebe015f80b5d221915993da89fd25ea48)), closes [RomRider/apexcharts-card#1369](https://github.com/RomRider/apexcharts-card/issues/1369)

  A new state shows up about a second after it changed. Statistics load when Home Assistant has computed them: every 5
  minutes for `period: 5minute`, every hour for the others. `update_delay` does nothing any more: you can remove it.


### Performance

* **cache:** charts load sooner: old browser cache entries are cleaned up after them, not before ([f5fb122](https://github.com/tvcsantos/echarts-card/commit/f5fb1222941e2256f4bf1ffdc6764203676ec125)), closes [RomRider/apexcharts-card#1362](https://github.com/RomRider/apexcharts-card/issues/1362)
* charts that aren't on the screen update once you scroll to them ([b294a61](https://github.com/tvcsantos/echarts-card/commit/b294a6142af161bf157e6f9d014ccb420d3fcff9)), closes [RomRider/apexcharts-card#1365](https://github.com/RomRider/apexcharts-card/issues/1365)
* charts with a lot of points use less memory ([653512a](https://github.com/tvcsantos/echarts-card/commit/653512a2286c0d2fb9c003c678b6a4e1f6f6dabc)), closes [RomRider/apexcharts-card#1360](https://github.com/RomRider/apexcharts-card/issues/1360)
* **data:** fewer requests for statistics, and for several series of the same entity ([6827740](https://github.com/tvcsantos/echarts-card/commit/68277400d0bdf641e61e8349184d11b9dbab8c66))
* the card is 33% smaller and loads faster ([d5a5d60](https://github.com/tvcsantos/echarts-card/commit/d5a5d60ba70937d023f8bd7bdb2017e2e8fbb9de)), closes [RomRider/apexcharts-card#1349](https://github.com/RomRider/apexcharts-card/issues/1349)
* the charts on the screen are drawn first, the others right after ([1a26e1b](https://github.com/tvcsantos/echarts-card/commit/1a26e1b018c11f258580d2de63bd952d823ac221)), closes [RomRider/apexcharts-card#1364](https://github.com/RomRider/apexcharts-card/issues/1364)
* the first chart shows sooner in Chrome and Edge, on a first visit and after an update of the card ([cf1fd6e](https://github.com/tvcsantos/echarts-card/commit/cf1fd6ea759d0e6be81bb131cd68769faa5f6959)), closes [RomRider/apexcharts-card#1358](https://github.com/RomRider/apexcharts-card/issues/1358)

### Documentation

* home page picture with more chart types and the new line curve ([6268229](https://github.com/tvcsantos/echarts-card/commit/62682294fa8d27dfb0c44cbfbc8490d74ae0d80a)), closes [RomRider/apexcharts-card#1368](https://github.com/RomRider/apexcharts-card/issues/1368)
* **readme:** highlight the live demo ([50dacec](https://github.com/tvcsantos/echarts-card/commit/50daceca1d53c4d74476fc018897d4ebad6ec78b))
* **readme:** links to the stable docs that work ([b1a3bb0](https://github.com/tvcsantos/echarts-card/commit/b1a3bb05fd194ee508a54c326eb9f75be48b6572))

### Chores

* list performance improvements and chores in the release notes ([332e38c](https://github.com/tvcsantos/echarts-card/commit/332e38c40789feb57ce0fde41e5a1c2d2b9089f3)), closes [RomRider/apexcharts-card#1367](https://github.com/RomRider/apexcharts-card/issues/1367)
* merge upstream apexcharts-card 3.1.0-dev.2 and 3.1.0-dev.3, ported to ECharts ([6ca6f95](https://github.com/tvcsantos/echarts-card/commit/6ca6f951e4127cd95d42f90677933a0927ac97ef)), closes [RomRider/apexcharts-card#1331](https://github.com/RomRider/apexcharts-card/issues/1331) [RomRider/apexcharts-card#1332](https://github.com/RomRider/apexcharts-card/issues/1332) [RomRider/apexcharts-card#1334](https://github.com/RomRider/apexcharts-card/issues/1334) [RomRider/apexcharts-card#1335](https://github.com/RomRider/apexcharts-card/issues/1335) [RomRider/apexcharts-card#1336](https://github.com/RomRider/apexcharts-card/issues/1336) [RomRider/apexcharts-card#1338](https://github.com/RomRider/apexcharts-card/issues/1338) [RomRider/apexcharts-card#1330](https://github.com/RomRider/apexcharts-card/issues/1330) [RomRider/apexcharts-card#1338](https://github.com/RomRider/apexcharts-card/issues/1338) [RomRider/apexcharts-card#1336](https://github.com/RomRider/apexcharts-card/issues/1336)
* merge upstream apexcharts-card 3.1.0-dev.4 to 3.1.0, ported to ECharts ([40a5827](https://github.com/tvcsantos/echarts-card/commit/40a582765b56f301906f78a491e9f7afef42cd84)), closes [RomRider/apexcharts-card#1345](https://github.com/RomRider/apexcharts-card/issues/1345) [RomRider/apexcharts-card#1343](https://github.com/RomRider/apexcharts-card/issues/1343) [RomRider/apexcharts-card#1370](https://github.com/RomRider/apexcharts-card/issues/1370)

## [4.2.0-dev.2](https://github.com/tvcsantos/echarts-card/compare/v4.2.0-dev.1...v4.2.0-dev.2) (2026-12-16)

### Features

* Home Assistant's color names, like `light-green`, and its color picker in the editor ([9b5e86b](https://github.com/tvcsantos/echarts-card/commit/9b5e86bff48a42e9f4ffb601d0dbe5d96708b5c6)), closes [RomRider/apexcharts-card#1351](https://github.com/RomRider/apexcharts-card/issues/1351)

  The card's colors take the names of Home Assistant's own cards: `light-green`, `deep-orange`, `primary`... They follow
  your theme. The editor has Home Assistant's color picker (from Home Assistant 2026.1).

  Names that are also CSS colors, like `red`, `green` or `blue`, are now the ones of your theme: their shade changes a
  little. To keep the previous one, write it another way: `color: rgb(255, 0, 0)` for `red`. Colors in `echarts_config` don't change.

* **span:** weeks start on the first day of the week of your Home Assistant profile ([64f49ed](https://github.com/tvcsantos/echarts-card/commit/64f49edfa6ec5b0ee2748d147cf2e8052fd8f7ac)), closes [RomRider/apexcharts-card#1350](https://github.com/RomRider/apexcharts-card/issues/1350)

  `span: { start: week }` (or `end: week`) and the `this_week` and `last_week` ranges use the first day of the week of
  your Home Assistant profile. Until now, `week` always started on Sunday, and the ranges always on Monday.

  **Your charts may move by a day.** To always start on Monday, use `isoWeek` instead of `week`, or
  `{ name: this_week, config: { span: { start: isoWeek } } }` for a range. Home Assistant's weekly statistics always run
  from Monday to Sunday: use `isoWeek` with them, or `period: day`.


### Bug Fixes

* charts no longer go blank and load again when the screen is rotated or the sidebar opened ([bdb3364](https://github.com/tvcsantos/echarts-card/commit/bdb33641c8c9731ef61c9f8c3c4ebb064c42412b)), closes [RomRider/apexcharts-card#1361](https://github.com/RomRider/apexcharts-card/issues/1361)
* charts with thresholds, stacked comparisons, variables and failed loads ([4efb8b1](https://github.com/tvcsantos/echarts-card/commit/4efb8b1c3037217bdc631cd7907f4830bf1bd9c5)), closes [RomRider/apexcharts-card#1341](https://github.com/RomRider/apexcharts-card/issues/1341)
* **compare:** columns no longer turn thin when you add a comparison ([e708f5a](https://github.com/tvcsantos/echarts-card/commit/e708f5aca3abbbcfedd675d0532991a85bca5a6e)), closes [RomRider/apexcharts-card#1371](https://github.com/RomRider/apexcharts-card/issues/1371)
* **editor:** a threshold at 0 can be edited, and a y-axis `min` or `max` of 0 is shown ([3e9de08](https://github.com/tvcsantos/echarts-card/commit/3e9de0828e871602087c1627f484939c2ce377fa)), closes [RomRider/apexcharts-card#1352](https://github.com/RomRider/apexcharts-card/issues/1352)
* in a section, the chart no longer shrinks just after it is drawn ([fad8dab](https://github.com/tvcsantos/echarts-card/commit/fad8dabb09d898210e93228a915739acc4e077ad)), closes [RomRider/apexcharts-card#1366](https://github.com/RomRider/apexcharts-card/issues/1366)
* range selector dates, axis bounds and single-point labels ([a6a02af](https://github.com/tvcsantos/echarts-card/commit/a6a02af8186bfc125c85f9315e533ddbef341bb1)), closes [RomRider/apexcharts-card#1345](https://github.com/RomRider/apexcharts-card/issues/1345)
* **range_selector:** the arrows stay in place from one period to the next ([b6405c4](https://github.com/tvcsantos/echarts-card/commit/b6405c4b7a85748478f764f9e2abf671db44a8e1)), closes [RomRider/apexcharts-card#1346](https://github.com/RomRider/apexcharts-card/issues/1346)
* **statistics:** the last column is no longer cut or missing when the chart ends inside a period ([3692a36](https://github.com/tvcsantos/echarts-card/commit/3692a36f9c1670adba933b634b60b69870767cfa)), closes [RomRider/apexcharts-card#1373](https://github.com/RomRider/apexcharts-card/issues/1373)
* **sync:** charts that follow a range bar share their zoom ([fc3d857](https://github.com/tvcsantos/echarts-card/commit/fc3d857a3ee2ed71adc1375d213e8da8bf6ff412)), closes [RomRider/apexcharts-card#1374](https://github.com/RomRider/apexcharts-card/issues/1374)
* **sync:** comparing with the previous period no longer freezes the page in a group without `follow` ([62d8081](https://github.com/tvcsantos/echarts-card/commit/62d80814753cd1b755e7f550fa47ed8c746c3526)), closes [RomRider/apexcharts-card#1343](https://github.com/RomRider/apexcharts-card/issues/1343)
* **sync:** showing another period resets the zoom of the whole group ([a39b34e](https://github.com/tvcsantos/echarts-card/commit/a39b34e85252cad23bbae89453f324a782f4f37f)), closes [RomRider/apexcharts-card#1370](https://github.com/RomRider/apexcharts-card/issues/1370)
* the cards below no longer jump down when a chart is drawn ([62769e3](https://github.com/tvcsantos/echarts-card/commit/62769e359761cc65e6dcb70d9e154bfad1b22531)), closes [RomRider/apexcharts-card#1363](https://github.com/RomRider/apexcharts-card/issues/1363)
* the chart shows the last state right after it changes ([248e1f6](https://github.com/tvcsantos/echarts-card/commit/248e1f6ebe015f80b5d221915993da89fd25ea48)), closes [RomRider/apexcharts-card#1369](https://github.com/RomRider/apexcharts-card/issues/1369)

  A new state shows up about a second after it changed. Statistics load when Home Assistant has computed them: every 5
  minutes for `period: 5minute`, every hour for the others. `update_delay` does nothing any more: you can remove it.


### Performance

* **cache:** charts load sooner: old browser cache entries are cleaned up after them, not before ([f5fb122](https://github.com/tvcsantos/echarts-card/commit/f5fb1222941e2256f4bf1ffdc6764203676ec125)), closes [RomRider/apexcharts-card#1362](https://github.com/RomRider/apexcharts-card/issues/1362)
* charts that aren't on the screen update once you scroll to them ([b294a61](https://github.com/tvcsantos/echarts-card/commit/b294a6142af161bf157e6f9d014ccb420d3fcff9)), closes [RomRider/apexcharts-card#1365](https://github.com/RomRider/apexcharts-card/issues/1365)
* charts with a lot of points use less memory ([653512a](https://github.com/tvcsantos/echarts-card/commit/653512a2286c0d2fb9c003c678b6a4e1f6f6dabc)), closes [RomRider/apexcharts-card#1360](https://github.com/RomRider/apexcharts-card/issues/1360)
* **data:** fewer requests for statistics, and for several series of the same entity ([6827740](https://github.com/tvcsantos/echarts-card/commit/68277400d0bdf641e61e8349184d11b9dbab8c66))
* the card is 33% smaller and loads faster ([d5a5d60](https://github.com/tvcsantos/echarts-card/commit/d5a5d60ba70937d023f8bd7bdb2017e2e8fbb9de)), closes [RomRider/apexcharts-card#1349](https://github.com/RomRider/apexcharts-card/issues/1349)
* the charts on the screen are drawn first, the others right after ([1a26e1b](https://github.com/tvcsantos/echarts-card/commit/1a26e1b018c11f258580d2de63bd952d823ac221)), closes [RomRider/apexcharts-card#1364](https://github.com/RomRider/apexcharts-card/issues/1364)
* the first chart shows sooner in Chrome and Edge, on a first visit and after an update of the card ([cf1fd6e](https://github.com/tvcsantos/echarts-card/commit/cf1fd6ea759d0e6be81bb131cd68769faa5f6959)), closes [RomRider/apexcharts-card#1358](https://github.com/RomRider/apexcharts-card/issues/1358)

### Documentation

* home page picture with more chart types and the new line curve ([6268229](https://github.com/tvcsantos/echarts-card/commit/62682294fa8d27dfb0c44cbfbc8490d74ae0d80a)), closes [RomRider/apexcharts-card#1368](https://github.com/RomRider/apexcharts-card/issues/1368)

### Chores

* list performance improvements and chores in the release notes ([332e38c](https://github.com/tvcsantos/echarts-card/commit/332e38c40789feb57ce0fde41e5a1c2d2b9089f3)), closes [RomRider/apexcharts-card#1367](https://github.com/RomRider/apexcharts-card/issues/1367)
* merge upstream apexcharts-card 3.1.0-dev.4 to 3.1.0, ported to ECharts ([40a5827](https://github.com/tvcsantos/echarts-card/commit/40a582765b56f301906f78a491e9f7afef42cd84)), closes [RomRider/apexcharts-card#1345](https://github.com/RomRider/apexcharts-card/issues/1345) [RomRider/apexcharts-card#1343](https://github.com/RomRider/apexcharts-card/issues/1343) [RomRider/apexcharts-card#1370](https://github.com/RomRider/apexcharts-card/issues/1370)

## [4.2.0-dev.1](https://github.com/tvcsantos/echarts-card/compare/v4.1.0...v4.2.0-dev.1) (2026-12-15)

### Features

* **header:** `show_dots: false` hides the dots before the names ([425b70f](https://github.com/tvcsantos/echarts-card/commit/425b70ffa397a4e7a97dbb9f7f3bb1ea8ada0b4b)), closes [RomRider/apexcharts-card#1331](https://github.com/RomRider/apexcharts-card/issues/1331)
* **range_selector:** `layout` places the arrows, presets and compare each where you want them ([6b4b576](https://github.com/tvcsantos/echarts-card/commit/6b4b576bdcb6ca97b8a07d985c5a68f1cc2eef46)), closes [RomRider/apexcharts-card#1332](https://github.com/RomRider/apexcharts-card/issues/1332)
* **series:** `curve: monotoneCubic` is the new default ([a441fc8](https://github.com/tvcsantos/echarts-card/commit/a441fc88eb6e1c880b0f616ff3243eb4a56d3b7c)), closes [RomRider/apexcharts-card#1338](https://github.com/RomRider/apexcharts-card/issues/1338)

### Bug Fixes

* **card picker:** adding a card no longer freezes the browser when a sensor updates very often ([91a47d0](https://github.com/tvcsantos/echarts-card/commit/91a47d063ac4b38a27fcb7f2ae939a33356c0974)), closes [RomRider/apexcharts-card#1334](https://github.com/RomRider/apexcharts-card/issues/1334)
* **layout:** the same space above the states under the chart in every mode ([6fe7624](https://github.com/tvcsantos/echarts-card/commit/6fe7624176832df80ca45b07c1d5c85cc44b1b46)), closes [RomRider/apexcharts-card#1335](https://github.com/RomRider/apexcharts-card/issues/1335)
* **modern:** areas fade towards zero, also below it ([d4b537d](https://github.com/tvcsantos/echarts-card/commit/d4b537d4bd7dabf25e784ee79846282e5abf4b26)), closes [RomRider/apexcharts-card#1336](https://github.com/RomRider/apexcharts-card/issues/1336)

### Documentation

* **readme:** highlight the live demo ([50dacec](https://github.com/tvcsantos/echarts-card/commit/50daceca1d53c4d74476fc018897d4ebad6ec78b))
* **readme:** links to the stable docs that work ([b1a3bb0](https://github.com/tvcsantos/echarts-card/commit/b1a3bb05fd194ee508a54c326eb9f75be48b6572))

## [4.1.0](https://github.com/tvcsantos/echarts-card/compare/v4.0.0...v4.1.0) (2026-12-14)

### Features

* **brush:** `selection_position` to start the selection at the start of the brush or at the current time ([5c6c892](https://github.com/tvcsantos/echarts-card/commit/5c6c8926d1d5a20bac4b035293981e1a85910b31)), closes [RomRider/apexcharts-card#1321](https://github.com/RomRider/apexcharts-card/issues/1321)
* **energy:** `today: graph_span` to show the card's own graph_span when the energy picker is on today ([7c0a4a5](https://github.com/tvcsantos/echarts-card/commit/7c0a4a5662ad13fc2d59e5ce3afd7027aecd2f25)), closes [RomRider/apexcharts-card#1326](https://github.com/RomRider/apexcharts-card/issues/1326)
* **modern:** `fade: false` for flat areas ([0da6d93](https://github.com/tvcsantos/echarts-card/commit/0da6d93440f6ff06059c968f95b2a94361506b71)), closes [RomRider/apexcharts-card#1324](https://github.com/RomRider/apexcharts-card/issues/1324)
* **templates:** `variables` and `this` in JavaScript code ([2a6a045](https://github.com/tvcsantos/echarts-card/commit/2a6a045912ad1bd4a344fec66049795480639406)), closes [RomRider/apexcharts-card#1320](https://github.com/RomRider/apexcharts-card/issues/1320)

### Bug Fixes

* **layout:** even spacing under the chart, side states that don't fit, rows for what the card shows ([a00532a](https://github.com/tvcsantos/echarts-card/commit/a00532a1cd515a2952a04a7afbd4086522d58bd4)), closes [RomRider/apexcharts-card#1319](https://github.com/RomRider/apexcharts-card/issues/1319)
* **templates:** code runs again when the card shows another period ([a63a350](https://github.com/tvcsantos/echarts-card/commit/a63a3503b87e7399d73b694a6566abd26e2709f7)), closes [RomRider/apexcharts-card#1325](https://github.com/RomRider/apexcharts-card/issues/1325)
* **yaxis:** labels with the decimals they need, no more missing or repeated values ([bfcdc09](https://github.com/tvcsantos/echarts-card/commit/bfcdc093ddd653a2d9161c1d813dafa1cb79a2a6)), closes [RomRider/apexcharts-card#1322](https://github.com/RomRider/apexcharts-card/issues/1322)

### Documentation

* **changelog:** complete the cut-off note on range_selector.navigation ([77b30e9](https://github.com/tvcsantos/echarts-card/commit/77b30e922cc2aac4cfbaf5280a1de98a4060efdc))
* **demo:** a demo dashboard of every chart, in the documentation's Demo tab ([09098ec](https://github.com/tvcsantos/echarts-card/commit/09098ec1423d4fe9bd70c2dc8ec418f0d509dd7f))

## [4.1.0-dev.1](https://github.com/tvcsantos/echarts-card/compare/v4.0.0...v4.1.0-dev.1) (2026-12-14)

### Features

* **brush:** `selection_position` to start the selection at the start of the brush or at the current time ([5c6c892](https://github.com/tvcsantos/echarts-card/commit/5c6c8926d1d5a20bac4b035293981e1a85910b31)), closes [RomRider/apexcharts-card#1321](https://github.com/RomRider/apexcharts-card/issues/1321)
* **energy:** `today: graph_span` to show the card's own graph_span when the energy picker is on today ([7c0a4a5](https://github.com/tvcsantos/echarts-card/commit/7c0a4a5662ad13fc2d59e5ce3afd7027aecd2f25)), closes [RomRider/apexcharts-card#1326](https://github.com/RomRider/apexcharts-card/issues/1326)
* **modern:** `fade: false` for flat areas ([0da6d93](https://github.com/tvcsantos/echarts-card/commit/0da6d93440f6ff06059c968f95b2a94361506b71)), closes [RomRider/apexcharts-card#1324](https://github.com/RomRider/apexcharts-card/issues/1324)
* **templates:** `variables` and `this` in JavaScript code ([2a6a045](https://github.com/tvcsantos/echarts-card/commit/2a6a045912ad1bd4a344fec66049795480639406)), closes [RomRider/apexcharts-card#1320](https://github.com/RomRider/apexcharts-card/issues/1320)

### Bug Fixes

* **layout:** even spacing under the chart, side states that don't fit, rows for what the card shows ([a00532a](https://github.com/tvcsantos/echarts-card/commit/a00532a1cd515a2952a04a7afbd4086522d58bd4)), closes [RomRider/apexcharts-card#1319](https://github.com/RomRider/apexcharts-card/issues/1319)
* **templates:** code runs again when the card shows another period ([a63a350](https://github.com/tvcsantos/echarts-card/commit/a63a3503b87e7399d73b694a6566abd26e2709f7)), closes [RomRider/apexcharts-card#1325](https://github.com/RomRider/apexcharts-card/issues/1325)
* **yaxis:** labels with the decimals they need, no more missing or repeated values ([bfcdc09](https://github.com/tvcsantos/echarts-card/commit/bfcdc093ddd653a2d9161c1d813dafa1cb79a2a6)), closes [RomRider/apexcharts-card#1322](https://github.com/RomRider/apexcharts-card/issues/1322)

### Documentation

* **changelog:** complete the cut-off note on range_selector.navigation ([77b30e9](https://github.com/tvcsantos/echarts-card/commit/77b30e922cc2aac4cfbaf5280a1de98a4060efdc))

## [4.0.0](https://github.com/tvcsantos/echarts-card/compare/v3.1.0...v4.0.0) (2026-12-14)

### ⚠ BREAKING CHANGES

* version 4.0, with the look of Home Assistant's own charts by default
* range_selector.navigation.step and navigation.max are removed: set `step` and `max` on the presets instead ([RomRider/apexcharts-card#1269](https://github.com/RomRider/apexcharts-card/issues/1269))

### Features

* [[[ ]]] JavaScript code in any option, like button-card ([e75a476](https://github.com/tvcsantos/echarts-card/commit/e75a4768c2b6845745f2e7b2af71bfb5558ca8fe)), closes [RomRider/apexcharts-card#1288](https://github.com/RomRider/apexcharts-card/issues/1288)
* **actions:** buttons of other cards can hide, show or isolate series in the charts ([106145a](https://github.com/tvcsantos/echarts-card/commit/106145a18ef6d3dfc76fea41390353099a52669d)), closes [RomRider/apexcharts-card#1302](https://github.com/RomRider/apexcharts-card/issues/1302)
* charts that start before the history show the hourly statistics of the entity ([06b7212](https://github.com/tvcsantos/echarts-card/commit/06b7212ecdc83dc5cd16c10674b553f0e3a498bc)), closes [RomRider/apexcharts-card#1297](https://github.com/RomRider/apexcharts-card/issues/1297)
* **compare:** `compare` draws a series again over its previous periods ([29d2ca0](https://github.com/tvcsantos/echarts-card/commit/29d2ca0f9332da1c3fe4a4e841394c8859a1f3ce)), closes [RomRider/apexcharts-card#1279](https://github.com/RomRider/apexcharts-card/issues/1279)
* **compare:** compare with last year, and tick several periods in the range selector ([dd3946f](https://github.com/tvcsantos/echarts-card/commit/dd3946fe8e53600125a1e18b1e438d7d580882f8)), closes [RomRider/apexcharts-card#1306](https://github.com/RomRider/apexcharts-card/issues/1306)
* **downsample:** candlesticks and bands merge neighbouring points ([0923d12](https://github.com/tvcsantos/echarts-card/commit/0923d121d151c2a3b9f5bcbf8bd238e6b51af8d1)), closes [RomRider/apexcharts-card#1274](https://github.com/RomRider/apexcharts-card/issues/1274)
* **downsample:** draw fewer points for long series, with the detail back on zoom ([b93126d](https://github.com/tvcsantos/echarts-card/commit/b93126d60b57175098ada303f876a5d2bb8a934a)), closes [RomRider/apexcharts-card#1274](https://github.com/RomRider/apexcharts-card/issues/1274)
* **echarts_config:** a list in series follows the card's series, with compare and bands ([059f3b5](https://github.com/tvcsantos/echarts-card/commit/059f3b5bc42fc54cf3d36a7922c14eaab5927a0a))
* **energy_date_selection:** charts follow Home Assistant's energy date picker ([ca99a16](https://github.com/tvcsantos/echarts-card/commit/ca99a162c9199768cc61040373af12d354c1df57)), closes [RomRider/apexcharts-card#1278](https://github.com/RomRider/apexcharts-card/issues/1278)
* **header:** the title looks like Home Assistant's Heading card title ([ac2cf72](https://github.com/tvcsantos/echarts-card/commit/ac2cf72de3cf45fdb5e708200cb10b1836957a2d)), closes [RomRider/apexcharts-card#1282](https://github.com/RomRider/apexcharts-card/issues/1282)
* **layout:** no legend in the modern layout ([a77042f](https://github.com/tvcsantos/echarts-card/commit/a77042fb2ce58f43a4a79353a383dcb06c851ca2)), closes [RomRider/apexcharts-card#1286](https://github.com/RomRider/apexcharts-card/issues/1286)
* **range_selector:** a `calendar` preset to pick any period, its sampling, or one of a list of ranges ([4b5378b](https://github.com/tvcsantos/echarts-card/commit/4b5378beed24a6757bed748f34bb8105d44ca0a6)), closes [RomRider/apexcharts-card#1276](https://github.com/RomRider/apexcharts-card/issues/1276)
* **range_selector:** a card without series is a range bar driving its sync group ([17fe767](https://github.com/tvcsantos/echarts-card/commit/17fe7676319f8aaa5fb9785ee35e444a82e848ec)), closes [RomRider/apexcharts-card#1277](https://github.com/RomRider/apexcharts-card/issues/1277)
* **range_selector:** compare control for previous periods ([a4cd227](https://github.com/tvcsantos/echarts-card/commit/a4cd22792062896474f09b5dd6d663441c95d7a3)), closes [RomRider/apexcharts-card#1287](https://github.com/RomRider/apexcharts-card/issues/1287)
* **range-area:** color_threshold colors a band ([f00438d](https://github.com/tvcsantos/echarts-card/commit/f00438d5505a11f91273ca6a8b4fd46c0b4d5abf))
* **series:** offset in chart spans (-1span) that follows the range selector ([41c0c7f](https://github.com/tvcsantos/echarts-card/commit/41c0c7fe498ea08ad9c17949491557adc71ef8a9)), closes [RomRider/apexcharts-card#1305](https://github.com/RomRider/apexcharts-card/issues/1305)
* **show:** `show.background: false` takes the card's background, border and shadow away ([bd81a4f](https://github.com/tvcsantos/echarts-card/commit/bd81a4fa7c3e605b2b39970cadb782e1206ef4a2)), closes [RomRider/apexcharts-card#1275](https://github.com/RomRider/apexcharts-card/issues/1275)
* **statistics:** lines with 5-minute statistics show the hourly ones where Home Assistant deleted them ([133e1f3](https://github.com/tvcsantos/echarts-card/commit/133e1f3178a8b8448e451f7ee79aa597b4654d2c)), closes [RomRider/apexcharts-card#1307](https://github.com/RomRider/apexcharts-card/issues/1307)
* the card keeps its chart when JavaScript code changes its options ([d43acc0](https://github.com/tvcsantos/echarts-card/commit/d43acc073b2622915c49e47446f593cd48ab7458)), closes [RomRider/apexcharts-card#1294](https://github.com/RomRider/apexcharts-card/issues/1294)
* the card's own texts are translated into Home Assistant's languages ([1b5fd0d](https://github.com/tvcsantos/echarts-card/commit/1b5fd0d9f495627d729950df7ce2c3ae7261665b)), closes [RomRider/apexcharts-card#1281](https://github.com/RomRider/apexcharts-card/issues/1281)
* version 4.0, with the look of Home Assistant's own charts by default ([b120297](https://github.com/tvcsantos/echarts-card/commit/b1202976f8514590aa9a75213771bd5f47ba0a08))

  Cards that don't set their own look change. See the migration guide, with
  how to get the v3 look back:
  https://tvcsantos.github.io/echarts-card/dev/v4/migration/

  - The modern layout, the header with the colored states of the series and
    the new tooltip are the defaults. `layout: classic`,
    `header: { show: false }` and `modern_tooltip: { enabled: false }` give
    the previous ones back.
  - `color_threshold`, `brush` and `hidden_by_default` no longer need their
    `experimental` flag, and apply without it.
  - A chart that starts before the history shows the hourly statistics
    there.
  - `range_selector.navigation.step` and `navigation.max` are removed, for
    `step` and `max` on each preset.
  - `EVAL:` is deprecated: write JavaScript code between `[[[` and `]]]`.

* **yaxis:** force_nice_scale rounds the bounds the card computes, and lines up the ticks of the axes ([4db6938](https://github.com/tvcsantos/echarts-card/commit/4db69387573ba04bc984b2628e423592910635b0)), closes [RomRider/apexcharts-card#1165](https://github.com/RomRider/apexcharts-card/issues/1165)
* **zoom:** Esc zooms back out, or drops the selection being drawn ([9b634d5](https://github.com/tvcsantos/echarts-card/commit/9b634d56e843a8c3b5058dc000fc96239f2886d4))

### Bug Fixes

* **candlestick:** header stats change from the first open, min and max from the lows and highs ([a9c2562](https://github.com/tvcsantos/echarts-card/commit/a9c25627683d34422dc28d54467efe14a4abc49e)), closes [RomRider/apexcharts-card#1273](https://github.com/RomRider/apexcharts-card/issues/1273)
* cards inside Tabbed Card and similar containers no longer go blank ([38001f8](https://github.com/tvcsantos/echarts-card/commit/38001f8e767d82f9eab0b3e57107d21811d6a6c5)), closes [RomRider/apexcharts-card#1301](https://github.com/RomRider/apexcharts-card/issues/1301)
* **compare:** series keep their index when comparing periods ([030f126](https://github.com/tvcsantos/echarts-card/commit/030f1265a4f6a5dbf1792ff4495670922d8e9432)), closes [RomRider/apexcharts-card#1293](https://github.com/RomRider/apexcharts-card/issues/1293)
* **compare:** the header compares a forecast's value with the same moment of the compared period ([2a401c0](https://github.com/tvcsantos/echarts-card/commit/2a401c0c89b25670aff0bfc6d8d61b7f8d7db356)), closes [RomRider/apexcharts-card#1311](https://github.com/RomRider/apexcharts-card/issues/1311)
* draw the first group_by column when a dataZoom is on the time axis ([2ae3153](https://github.com/tvcsantos/echarts-card/commit/2ae3153e995f3d6b9509c27afe04c9207c4e0670)), closes [#5](https://github.com/tvcsantos/echarts-card/issues/5)
* **layout:** charts take the whole main column again in a sidebar view with an empty sidebar ([692dd3d](https://github.com/tvcsantos/echarts-card/commit/692dd3de771b48154d58c3ab3924918dfe5fba8e)), closes [RomRider/apexcharts-card#1310](https://github.com/RomRider/apexcharts-card/issues/1310)
* **layout:** hovering a series in the header fades the y axes of the other series too ([9ced1e5](https://github.com/tvcsantos/echarts-card/commit/9ced1e5a671fe61450ed471e10955e50bacd63bb)), closes [RomRider/apexcharts-card#1230](https://github.com/RomRider/apexcharts-card/issues/1230)
* **layout:** hovering a series in the header or the legend fades the others ([341004f](https://github.com/tvcsantos/echarts-card/commit/341004f703384b0965b3f40db01d202ab2f18be0)), closes [RomRider/apexcharts-card#1230](https://github.com/RomRider/apexcharts-card/issues/1230)
* **range_selector:** going back further than the history shows hourly statistics instead of an empty chart ([7fc7726](https://github.com/tvcsantos/echarts-card/commit/7fc7726945e69c9bf3b4caf57f8aec2d82c99199)), closes [RomRider/apexcharts-card#1298](https://github.com/RomRider/apexcharts-card/issues/1298)
* **range_selector:** the calendar's dates and hours follow the formats of the Home Assistant profile ([0718b3f](https://github.com/tvcsantos/echarts-card/commit/0718b3f7a45c15e5b67b24de9ecbaf79109decc1)), closes [RomRider/apexcharts-card#1295](https://github.com/RomRider/apexcharts-card/issues/1295)
* **range-area:** fill a band whose lower edge goes below 0 ([e5de431](https://github.com/tvcsantos/echarts-card/commit/e5de431902fcf6c3ad483f5a3a12046e179610b7))
* **sections:** charts fit their cell under Home Assistant's title, and with grid_options.rows: auto ([3cee249](https://github.com/tvcsantos/echarts-card/commit/3cee24970d69dac2665e2e652c2b671f6c4df878)), closes [RomRider/apexcharts-card#1318](https://github.com/RomRider/apexcharts-card/issues/1318)
* **series:** a line with extend_to or a band no longer stops the chart when none of its points has a date in it ([2c89544](https://github.com/tvcsantos/echarts-card/commit/2c895447899abbb5e7a2922a5c7bccea1a3ae5e7)), closes [RomRider/apexcharts-card#1296](https://github.com/RomRider/apexcharts-card/issues/1296)
* **statistics:** lines from statistics go from edge to edge of the chart ([5944c0b](https://github.com/tvcsantos/echarts-card/commit/5944c0b4593a5f2c12d64ab638c847cf73cebb3c)), closes [RomRider/apexcharts-card#1303](https://github.com/RomRider/apexcharts-card/issues/1303)
* **sync:** sync.tooltip: false hides the card's tooltip when another card is hovered ([5b31907](https://github.com/tvcsantos/echarts-card/commit/5b31907c0597e842f59a699d7502fd050962f020))
* **tooltip:** a custom tooltip's rows carry dataPointIndex, the point's index in its series ([9bfd5fe](https://github.com/tvcsantos/echarts-card/commit/9bfd5fec4db9a88786cd71748a0e888535290680)), closes [RomRider/apexcharts-card#1254](https://github.com/RomRider/apexcharts-card/issues/1254)
* **tooltip:** every point the tooltip lists is marked, and a column across a gap isn't listed ([aa13fba](https://github.com/tvcsantos/echarts-card/commit/aa13fba61251a37815d477c2d47466dc1d981aa7)), closes [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229)
* **tooltip:** modern_tooltip.custom isn't called when no series has a value ([5542691](https://github.com/tvcsantos/echarts-card/commit/5542691454745203d8ca80cf7089008b656d09eb)), closes [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229)
* **tooltip:** no colon after the series' names, their values aligned on the right ([9381f54](https://github.com/tvcsantos/echarts-card/commit/9381f547e29b9d3e8c57c9211557a570a73695e5)), closes [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229)
* **tooltip:** the tooltip stays beside the pointer, and further from a finger on phones ([5fc8e56](https://github.com/tvcsantos/echarts-card/commit/5fc8e5676b9e89380045806bb1ae8c2b920f817c)), closes [RomRider/apexcharts-card#1270](https://github.com/RomRider/apexcharts-card/issues/1270)
* **zoom:** drawing the chart again keeps its zoom ([cca3b2b](https://github.com/tvcsantos/echarts-card/commit/cca3b2b939b99a7ed8a30c290ae61c27ada0e188))
* **zoom:** lines reach the edges of a zoomed window and of the brush's selection ([8b672d5](https://github.com/tvcsantos/echarts-card/commit/8b672d5ea3c9f132e691f94e0fe86bfd70bf53f6))
* **zoom:** timelines don't zoom, and a chart without zoom follows its sync group's ([f7f88fd](https://github.com/tvcsantos/echarts-card/commit/f7f88fd22462a8f00f8799ebc24868bdb84ec473))

### Documentation

* a documentation website, ported from upstream apexcharts-card 3.0.0-dev ([b6e41b5](https://github.com/tvcsantos/echarts-card/commit/b6e41b59edd13715c6d2b43d219cdd8e3c4ed92f))
* a log of the syncs with upstream apexcharts-card ([0c99189](https://github.com/tvcsantos/echarts-card/commit/0c991892e589f25dfb676232e1a1aa7348e3e1ad))
* a Version 4.0 section with what's new and the migration guide ([d207211](https://github.com/tvcsantos/echarts-card/commit/d2072113125bc999324e8397afc326fa6c2da5a5)), closes [RomRider/apexcharts-card#1304](https://github.com/RomRider/apexcharts-card/issues/1304)
* apexcharts-card is maintained again, and a link to the community forum topic ([6916b19](https://github.com/tvcsantos/echarts-card/commit/6916b19a9a157d1d342f273e54e6f07cf1fde580)), closes [RomRider/apexcharts-card#1129](https://github.com/RomRider/apexcharts-card/issues/1129)
* keep the changelog out of the search results ([606a021](https://github.com/tvcsantos/echarts-card/commit/606a02160a5e9087b33ff266e28c583568b79760)), closes [RomRider/apexcharts-card#1280](https://github.com/RomRider/apexcharts-card/issues/1280)
* **main:** locale also sets the language of the card's own texts ([6d5e9be](https://github.com/tvcsantos/echarts-card/commit/6d5e9be41a637925c9aefadfef16717039d10034)), closes [RomRider/apexcharts-card#1281](https://github.com/RomRider/apexcharts-card/issues/1281)
* migration guide from v3 to v4 ([5894c34](https://github.com/tvcsantos/echarts-card/commit/5894c340c02adba939e66163daf3b911934bb5ec)), closes [RomRider/apexcharts-card#1289](https://github.com/RomRider/apexcharts-card/issues/1289)
* no NEXT_VERSION in the docs ([5c0245b](https://github.com/tvcsantos/echarts-card/commit/5c0245bef837e2b7aa50a653d01a22edc9bf6634)), closes [RomRider/apexcharts-card#1265](https://github.com/RomRider/apexcharts-card/issues/1265)
* pictures of compare, the compare menu and buttons of other cards, drawn with ECharts ([985e6fb](https://github.com/tvcsantos/echarts-card/commit/985e6fb28fa37b165413200d7f73c05c26e527d0)), closes [RomRider/apexcharts-card#1306](https://github.com/RomRider/apexcharts-card/issues/1306)
* pictures of the calendar, the range bar, compare and the energy date picker, drawn with ECharts ([9f8bbfc](https://github.com/tvcsantos/echarts-card/commit/9f8bbfccf3a10e5b38dced5d11e15d51588ff110))
* **sync:** downsampled candlesticks and bands, and the zoom kept on a redraw, in the log ([b9f759f](https://github.com/tvcsantos/echarts-card/commit/b9f759fd3b874deee833c9142bca208a4c0e3a67))
* **sync:** log the locale row fix under 3.0.0-dev.10 ([d8d4949](https://github.com/tvcsantos/echarts-card/commit/d8d494915d2a3f9df17a1b8eae370605487c1a18))
* **sync:** the CI fixes of [RomRider/apexcharts-card#1154](https://github.com/RomRider/apexcharts-card/issues/1154), [RomRider/apexcharts-card#1151](https://github.com/RomRider/apexcharts-card/issues/1151) and [RomRider/apexcharts-card#1159](https://github.com/RomRider/apexcharts-card/issues/1159) in the log, and the right releases and PRs of four left-out items ([51ebfbd](https://github.com/tvcsantos/echarts-card/commit/51ebfbd2c4db57800d460e8eb88db260630d172b))
* **sync:** the folders came in 3.0.0-dev.11, taken ahead, and the custom tooltip's dataPointIndex and w in the log ([facd3db](https://github.com/tvcsantos/echarts-card/commit/facd3dbf58fae320d0610aa0ba4720023734d8b3))
* **sync:** the left out items sorted again, and what they became, in the log ([05a8c4e](https://github.com/tvcsantos/echarts-card/commit/05a8c4ee59a5dde8f9c747997a4816cc382a0885))
* **sync:** the rest of [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229) and [RomRider/apexcharts-card#1230](https://github.com/RomRider/apexcharts-card/issues/1230), and the sync.tooltip fix, in the log ([7ab91cd](https://github.com/tvcsantos/echarts-card/commit/7ab91cd2552a45de0954d49d72d22944d7293134))
* **sync:** the zoom fix in the log ([fe7921c](https://github.com/tvcsantos/echarts-card/commit/fe7921cafc6196e03a87c6a41aba6c4a01eeafbc))
* **sync:** upstream 3.0.0, [RomRider/apexcharts-card#1310](https://github.com/RomRider/apexcharts-card/issues/1310) and [RomRider/apexcharts-card#1311](https://github.com/RomRider/apexcharts-card/issues/1311) in the log ([6d4cefd](https://github.com/tvcsantos/echarts-card/commit/6d4cefdfc3c6c8cfae43f96b1cecf9eb82a7b628))
* the 13 older pictures, drawn with ECharts ([fe11877](https://github.com/tvcsantos/echarts-card/commit/fe11877acb8929a4a54f594c8c716e72d05addff))
* the main picture shows the new header title, drawn with ECharts ([d5e1344](https://github.com/tvcsantos/echarts-card/commit/d5e1344f9b6a8f3574a83546686a83d45fe3e8d5)), closes [RomRider/apexcharts-card#1283](https://github.com/RomRider/apexcharts-card/issues/1283)
* **tooltip:** the highlighted points, which series show, and where the tooltip stands ([ca110f9](https://github.com/tvcsantos/echarts-card/commit/ca110f92a32d3c98a93a4db63b785c6e644aa5d2))
* **upstream-sync:** say plainly what upstream's ApexCharts axis and series helpers do, and what the fork does instead ([a7c0eaa](https://github.com/tvcsantos/echarts-card/commit/a7c0eaaf36fcd04cd3c4dfea028cf69d4ac155df))
* **upstream-sync:** say plainly what was ported of the series hiding, fading and reordering ([d542ca8](https://github.com/tvcsantos/echarts-card/commit/d542ca81ef6db2f16a008a5058c80b5944384123))
* **upstream-sync:** say plainly why the brush fix for sections views isn't needed ([2cf81d1](https://github.com/tvcsantos/echarts-card/commit/2cf81d1e32f045436e9d01c9f804513cf9085ee1))
* **upstream-sync:** scripts/test-worktree.sh is ported ([efc1f71](https://github.com/tvcsantos/echarts-card/commit/efc1f71f9ea172bda16e3604e926e1adc5007f7a))
* **upstream-sync:** the development environment and the docs tooling are ported ([3aec197](https://github.com/tvcsantos/echarts-card/commit/3aec197a4573b72f27e0e915c2b5513642fcc70f))
* **upstream-sync:** the documentation website of dev.5 to dev.9 is listed as ported ([8fabddb](https://github.com/tvcsantos/echarts-card/commit/8fabddb36b132c7dd2d9d5626a8b8035a2570097))
* **upstream-sync:** the tooltip's placement and Esc are ported, and the log is corrected ([70862ce](https://github.com/tvcsantos/echarts-card/commit/70862ce9239bf1562de01d9a004a49f77be91e22)), closes [RomRider/apexcharts-card#1270](https://github.com/RomRider/apexcharts-card/issues/1270)
* **upstream-sync:** the tooltip's points, the fading and NEXT_VERSION are ported, and Left out is corrected ([504d076](https://github.com/tvcsantos/echarts-card/commit/504d0767ba026840e0058ca580958ea0d1cf51d6)), closes [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229) [RomRider/apexcharts-card#1230](https://github.com/RomRider/apexcharts-card/issues/1230) [RomRider/apexcharts-card#1265](https://github.com/RomRider/apexcharts-card/issues/1265) [RomRider/apexcharts-card#1265](https://github.com/RomRider/apexcharts-card/issues/1265) [RomRider/apexcharts-card#1240](https://github.com/RomRider/apexcharts-card/issues/1240)
* **upstream-sync:** upstream's pictures are ported, as echarts-card screenshots ([59759d6](https://github.com/tvcsantos/echarts-card/commit/59759d69718fc9f11ddca274171523c009a3d021))
* **upstream-sync:** upstream's test dashboard is ported ([d679ad0](https://github.com/tvcsantos/echarts-card/commit/d679ad095caced59cbcedd97ebaf4aedfe0eb0b5))

### Chores

* merge upstream apexcharts-card 3.0.0-dev.7 to dev.9, ported to ECharts ([f230843](https://github.com/tvcsantos/echarts-card/commit/f230843383d07a3b28010d60bb4a9574b697d776)), closes [RomRider/apexcharts-card#1269](https://github.com/RomRider/apexcharts-card/issues/1269)

## [4.0.0-dev.1](https://github.com/tvcsantos/echarts-card/compare/v3.1.1-dev.1...v4.0.0-dev.1) (2026-12-14)

### ⚠ BREAKING CHANGES

* version 4.0, with the look of Home Assistant's own charts by default
* range_selector.navigation.step and navigation.max are removed: set `step` and `max` on the presets instead ([RomRider/apexcharts-card#1269](https://github.com/RomRider/apexcharts-card/issues/1269))

### Features

* [[[ ]]] JavaScript code in any option, like button-card ([e75a476](https://github.com/tvcsantos/echarts-card/commit/e75a4768c2b6845745f2e7b2af71bfb5558ca8fe)), closes [RomRider/apexcharts-card#1288](https://github.com/RomRider/apexcharts-card/issues/1288)
* **actions:** buttons of other cards can hide, show or isolate series in the charts ([106145a](https://github.com/tvcsantos/echarts-card/commit/106145a18ef6d3dfc76fea41390353099a52669d)), closes [RomRider/apexcharts-card#1302](https://github.com/RomRider/apexcharts-card/issues/1302)
* charts that start before the history show the hourly statistics of the entity ([06b7212](https://github.com/tvcsantos/echarts-card/commit/06b7212ecdc83dc5cd16c10674b553f0e3a498bc)), closes [RomRider/apexcharts-card#1297](https://github.com/RomRider/apexcharts-card/issues/1297)
* **compare:** `compare` draws a series again over its previous periods ([29d2ca0](https://github.com/tvcsantos/echarts-card/commit/29d2ca0f9332da1c3fe4a4e841394c8859a1f3ce)), closes [RomRider/apexcharts-card#1279](https://github.com/RomRider/apexcharts-card/issues/1279)
* **compare:** compare with last year, and tick several periods in the range selector ([dd3946f](https://github.com/tvcsantos/echarts-card/commit/dd3946fe8e53600125a1e18b1e438d7d580882f8)), closes [RomRider/apexcharts-card#1306](https://github.com/RomRider/apexcharts-card/issues/1306)
* **downsample:** candlesticks and bands merge neighbouring points ([0923d12](https://github.com/tvcsantos/echarts-card/commit/0923d121d151c2a3b9f5bcbf8bd238e6b51af8d1)), closes [RomRider/apexcharts-card#1274](https://github.com/RomRider/apexcharts-card/issues/1274)
* **downsample:** draw fewer points for long series, with the detail back on zoom ([b93126d](https://github.com/tvcsantos/echarts-card/commit/b93126d60b57175098ada303f876a5d2bb8a934a)), closes [RomRider/apexcharts-card#1274](https://github.com/RomRider/apexcharts-card/issues/1274)
* **echarts_config:** a list in series follows the card's series, with compare and bands ([059f3b5](https://github.com/tvcsantos/echarts-card/commit/059f3b5bc42fc54cf3d36a7922c14eaab5927a0a))
* **energy_date_selection:** charts follow Home Assistant's energy date picker ([ca99a16](https://github.com/tvcsantos/echarts-card/commit/ca99a162c9199768cc61040373af12d354c1df57)), closes [RomRider/apexcharts-card#1278](https://github.com/RomRider/apexcharts-card/issues/1278)
* **header:** the title looks like Home Assistant's Heading card title ([ac2cf72](https://github.com/tvcsantos/echarts-card/commit/ac2cf72de3cf45fdb5e708200cb10b1836957a2d)), closes [RomRider/apexcharts-card#1282](https://github.com/RomRider/apexcharts-card/issues/1282)
* **layout:** no legend in the modern layout ([a77042f](https://github.com/tvcsantos/echarts-card/commit/a77042fb2ce58f43a4a79353a383dcb06c851ca2)), closes [RomRider/apexcharts-card#1286](https://github.com/RomRider/apexcharts-card/issues/1286)
* **range_selector:** a `calendar` preset to pick any period, its sampling, or one of a list of ranges ([4b5378b](https://github.com/tvcsantos/echarts-card/commit/4b5378beed24a6757bed748f34bb8105d44ca0a6)), closes [RomRider/apexcharts-card#1276](https://github.com/RomRider/apexcharts-card/issues/1276)
* **range_selector:** a card without series is a range bar driving its sync group ([17fe767](https://github.com/tvcsantos/echarts-card/commit/17fe7676319f8aaa5fb9785ee35e444a82e848ec)), closes [RomRider/apexcharts-card#1277](https://github.com/RomRider/apexcharts-card/issues/1277)
* **range_selector:** compare control for previous periods ([a4cd227](https://github.com/tvcsantos/echarts-card/commit/a4cd22792062896474f09b5dd6d663441c95d7a3)), closes [RomRider/apexcharts-card#1287](https://github.com/RomRider/apexcharts-card/issues/1287)
* **range-area:** color_threshold colors a band ([f00438d](https://github.com/tvcsantos/echarts-card/commit/f00438d5505a11f91273ca6a8b4fd46c0b4d5abf))
* **series:** offset in chart spans (-1span) that follows the range selector ([41c0c7f](https://github.com/tvcsantos/echarts-card/commit/41c0c7fe498ea08ad9c17949491557adc71ef8a9)), closes [RomRider/apexcharts-card#1305](https://github.com/RomRider/apexcharts-card/issues/1305)
* **show:** `show.background: false` takes the card's background, border and shadow away ([bd81a4f](https://github.com/tvcsantos/echarts-card/commit/bd81a4fa7c3e605b2b39970cadb782e1206ef4a2)), closes [RomRider/apexcharts-card#1275](https://github.com/RomRider/apexcharts-card/issues/1275)
* **statistics:** lines with 5-minute statistics show the hourly ones where Home Assistant deleted them ([133e1f3](https://github.com/tvcsantos/echarts-card/commit/133e1f3178a8b8448e451f7ee79aa597b4654d2c)), closes [RomRider/apexcharts-card#1307](https://github.com/RomRider/apexcharts-card/issues/1307)
* the card keeps its chart when JavaScript code changes its options ([d43acc0](https://github.com/tvcsantos/echarts-card/commit/d43acc073b2622915c49e47446f593cd48ab7458)), closes [RomRider/apexcharts-card#1294](https://github.com/RomRider/apexcharts-card/issues/1294)
* the card's own texts are translated into Home Assistant's languages ([1b5fd0d](https://github.com/tvcsantos/echarts-card/commit/1b5fd0d9f495627d729950df7ce2c3ae7261665b)), closes [RomRider/apexcharts-card#1281](https://github.com/RomRider/apexcharts-card/issues/1281)
* version 4.0, with the look of Home Assistant's own charts by default ([b120297](https://github.com/tvcsantos/echarts-card/commit/b1202976f8514590aa9a75213771bd5f47ba0a08))

  Cards that don't set their own look change. See the migration guide, with
  how to get the v3 look back:
  https://tvcsantos.github.io/echarts-card/dev/v4/migration/

  - The modern layout, the header with the colored states of the series and
    the new tooltip are the defaults. `layout: classic`,
    `header: { show: false }` and `modern_tooltip: { enabled: false }` give
    the previous ones back.
  - `color_threshold`, `brush` and `hidden_by_default` no longer need their
    `experimental` flag, and apply without it.
  - A chart that starts before the history shows the hourly statistics
    there.
  - `range_selector.navigation.step` and `navigation.max` are removed, for
    `step` and `max` on each preset.
  - `EVAL:` is deprecated: write JavaScript code between `[[[` and `]]]`.

* **yaxis:** force_nice_scale rounds the bounds the card computes, and lines up the ticks of the axes ([4db6938](https://github.com/tvcsantos/echarts-card/commit/4db69387573ba04bc984b2628e423592910635b0)), closes [RomRider/apexcharts-card#1165](https://github.com/RomRider/apexcharts-card/issues/1165)
* **zoom:** Esc zooms back out, or drops the selection being drawn ([9b634d5](https://github.com/tvcsantos/echarts-card/commit/9b634d56e843a8c3b5058dc000fc96239f2886d4))

### Bug Fixes

* **candlestick:** header stats change from the first open, min and max from the lows and highs ([a9c2562](https://github.com/tvcsantos/echarts-card/commit/a9c25627683d34422dc28d54467efe14a4abc49e)), closes [RomRider/apexcharts-card#1273](https://github.com/RomRider/apexcharts-card/issues/1273)
* cards inside Tabbed Card and similar containers no longer go blank ([38001f8](https://github.com/tvcsantos/echarts-card/commit/38001f8e767d82f9eab0b3e57107d21811d6a6c5)), closes [RomRider/apexcharts-card#1301](https://github.com/RomRider/apexcharts-card/issues/1301)
* **compare:** series keep their index when comparing periods ([030f126](https://github.com/tvcsantos/echarts-card/commit/030f1265a4f6a5dbf1792ff4495670922d8e9432)), closes [RomRider/apexcharts-card#1293](https://github.com/RomRider/apexcharts-card/issues/1293)
* **compare:** the header compares a forecast's value with the same moment of the compared period ([2a401c0](https://github.com/tvcsantos/echarts-card/commit/2a401c0c89b25670aff0bfc6d8d61b7f8d7db356)), closes [RomRider/apexcharts-card#1311](https://github.com/RomRider/apexcharts-card/issues/1311)
* **layout:** charts take the whole main column again in a sidebar view with an empty sidebar ([692dd3d](https://github.com/tvcsantos/echarts-card/commit/692dd3de771b48154d58c3ab3924918dfe5fba8e)), closes [RomRider/apexcharts-card#1310](https://github.com/RomRider/apexcharts-card/issues/1310)
* **layout:** hovering a series in the header fades the y axes of the other series too ([9ced1e5](https://github.com/tvcsantos/echarts-card/commit/9ced1e5a671fe61450ed471e10955e50bacd63bb)), closes [RomRider/apexcharts-card#1230](https://github.com/RomRider/apexcharts-card/issues/1230)
* **layout:** hovering a series in the header or the legend fades the others ([341004f](https://github.com/tvcsantos/echarts-card/commit/341004f703384b0965b3f40db01d202ab2f18be0)), closes [RomRider/apexcharts-card#1230](https://github.com/RomRider/apexcharts-card/issues/1230)
* **range_selector:** going back further than the history shows hourly statistics instead of an empty chart ([7fc7726](https://github.com/tvcsantos/echarts-card/commit/7fc7726945e69c9bf3b4caf57f8aec2d82c99199)), closes [RomRider/apexcharts-card#1298](https://github.com/RomRider/apexcharts-card/issues/1298)
* **range_selector:** the calendar's dates and hours follow the formats of the Home Assistant profile ([0718b3f](https://github.com/tvcsantos/echarts-card/commit/0718b3f7a45c15e5b67b24de9ecbaf79109decc1)), closes [RomRider/apexcharts-card#1295](https://github.com/RomRider/apexcharts-card/issues/1295)
* **range-area:** fill a band whose lower edge goes below 0 ([e5de431](https://github.com/tvcsantos/echarts-card/commit/e5de431902fcf6c3ad483f5a3a12046e179610b7))
* **sections:** charts fit their cell under Home Assistant's title, and with grid_options.rows: auto ([3cee249](https://github.com/tvcsantos/echarts-card/commit/3cee24970d69dac2665e2e652c2b671f6c4df878)), closes [RomRider/apexcharts-card#1318](https://github.com/RomRider/apexcharts-card/issues/1318)
* **series:** a line with extend_to or a band no longer stops the chart when none of its points has a date in it ([2c89544](https://github.com/tvcsantos/echarts-card/commit/2c895447899abbb5e7a2922a5c7bccea1a3ae5e7)), closes [RomRider/apexcharts-card#1296](https://github.com/RomRider/apexcharts-card/issues/1296)
* **statistics:** lines from statistics go from edge to edge of the chart ([5944c0b](https://github.com/tvcsantos/echarts-card/commit/5944c0b4593a5f2c12d64ab638c847cf73cebb3c)), closes [RomRider/apexcharts-card#1303](https://github.com/RomRider/apexcharts-card/issues/1303)
* **sync:** sync.tooltip: false hides the card's tooltip when another card is hovered ([5b31907](https://github.com/tvcsantos/echarts-card/commit/5b31907c0597e842f59a699d7502fd050962f020))
* **tooltip:** a custom tooltip's rows carry dataPointIndex, the point's index in its series ([9bfd5fe](https://github.com/tvcsantos/echarts-card/commit/9bfd5fec4db9a88786cd71748a0e888535290680)), closes [RomRider/apexcharts-card#1254](https://github.com/RomRider/apexcharts-card/issues/1254)
* **tooltip:** every point the tooltip lists is marked, and a column across a gap isn't listed ([aa13fba](https://github.com/tvcsantos/echarts-card/commit/aa13fba61251a37815d477c2d47466dc1d981aa7)), closes [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229)
* **tooltip:** modern_tooltip.custom isn't called when no series has a value ([5542691](https://github.com/tvcsantos/echarts-card/commit/5542691454745203d8ca80cf7089008b656d09eb)), closes [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229)
* **tooltip:** no colon after the series' names, their values aligned on the right ([9381f54](https://github.com/tvcsantos/echarts-card/commit/9381f547e29b9d3e8c57c9211557a570a73695e5)), closes [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229)
* **tooltip:** the tooltip stays beside the pointer, and further from a finger on phones ([5fc8e56](https://github.com/tvcsantos/echarts-card/commit/5fc8e5676b9e89380045806bb1ae8c2b920f817c)), closes [RomRider/apexcharts-card#1270](https://github.com/RomRider/apexcharts-card/issues/1270)
* **zoom:** drawing the chart again keeps its zoom ([cca3b2b](https://github.com/tvcsantos/echarts-card/commit/cca3b2b939b99a7ed8a30c290ae61c27ada0e188))
* **zoom:** lines reach the edges of a zoomed window and of the brush's selection ([8b672d5](https://github.com/tvcsantos/echarts-card/commit/8b672d5ea3c9f132e691f94e0fe86bfd70bf53f6))
* **zoom:** timelines don't zoom, and a chart without zoom follows its sync group's ([f7f88fd](https://github.com/tvcsantos/echarts-card/commit/f7f88fd22462a8f00f8799ebc24868bdb84ec473))

### Documentation

* a documentation website, ported from upstream apexcharts-card 3.0.0-dev ([b6e41b5](https://github.com/tvcsantos/echarts-card/commit/b6e41b59edd13715c6d2b43d219cdd8e3c4ed92f))
* a log of the syncs with upstream apexcharts-card ([0c99189](https://github.com/tvcsantos/echarts-card/commit/0c991892e589f25dfb676232e1a1aa7348e3e1ad))
* a Version 4.0 section with what's new and the migration guide ([d207211](https://github.com/tvcsantos/echarts-card/commit/d2072113125bc999324e8397afc326fa6c2da5a5)), closes [RomRider/apexcharts-card#1304](https://github.com/RomRider/apexcharts-card/issues/1304)
* apexcharts-card is maintained again, and a link to the community forum topic ([6916b19](https://github.com/tvcsantos/echarts-card/commit/6916b19a9a157d1d342f273e54e6f07cf1fde580)), closes [RomRider/apexcharts-card#1129](https://github.com/RomRider/apexcharts-card/issues/1129)
* keep the changelog out of the search results ([606a021](https://github.com/tvcsantos/echarts-card/commit/606a02160a5e9087b33ff266e28c583568b79760)), closes [RomRider/apexcharts-card#1280](https://github.com/RomRider/apexcharts-card/issues/1280)
* **main:** locale also sets the language of the card's own texts ([6d5e9be](https://github.com/tvcsantos/echarts-card/commit/6d5e9be41a637925c9aefadfef16717039d10034)), closes [RomRider/apexcharts-card#1281](https://github.com/RomRider/apexcharts-card/issues/1281)
* migration guide from v3 to v4 ([5894c34](https://github.com/tvcsantos/echarts-card/commit/5894c340c02adba939e66163daf3b911934bb5ec)), closes [RomRider/apexcharts-card#1289](https://github.com/RomRider/apexcharts-card/issues/1289)
* no NEXT_VERSION in the docs ([5c0245b](https://github.com/tvcsantos/echarts-card/commit/5c0245bef837e2b7aa50a653d01a22edc9bf6634)), closes [RomRider/apexcharts-card#1265](https://github.com/RomRider/apexcharts-card/issues/1265)
* pictures of compare, the compare menu and buttons of other cards, drawn with ECharts ([985e6fb](https://github.com/tvcsantos/echarts-card/commit/985e6fb28fa37b165413200d7f73c05c26e527d0)), closes [RomRider/apexcharts-card#1306](https://github.com/RomRider/apexcharts-card/issues/1306)
* pictures of the calendar, the range bar, compare and the energy date picker, drawn with ECharts ([9f8bbfc](https://github.com/tvcsantos/echarts-card/commit/9f8bbfccf3a10e5b38dced5d11e15d51588ff110))
* **sync:** downsampled candlesticks and bands, and the zoom kept on a redraw, in the log ([b9f759f](https://github.com/tvcsantos/echarts-card/commit/b9f759fd3b874deee833c9142bca208a4c0e3a67))
* **sync:** log the locale row fix under 3.0.0-dev.10 ([d8d4949](https://github.com/tvcsantos/echarts-card/commit/d8d494915d2a3f9df17a1b8eae370605487c1a18))
* **sync:** the CI fixes of [RomRider/apexcharts-card#1154](https://github.com/RomRider/apexcharts-card/issues/1154), [RomRider/apexcharts-card#1151](https://github.com/RomRider/apexcharts-card/issues/1151) and [RomRider/apexcharts-card#1159](https://github.com/RomRider/apexcharts-card/issues/1159) in the log, and the right releases and PRs of four left-out items ([51ebfbd](https://github.com/tvcsantos/echarts-card/commit/51ebfbd2c4db57800d460e8eb88db260630d172b))
* **sync:** the folders came in 3.0.0-dev.11, taken ahead, and the custom tooltip's dataPointIndex and w in the log ([facd3db](https://github.com/tvcsantos/echarts-card/commit/facd3dbf58fae320d0610aa0ba4720023734d8b3))
* **sync:** the left out items sorted again, and what they became, in the log ([05a8c4e](https://github.com/tvcsantos/echarts-card/commit/05a8c4ee59a5dde8f9c747997a4816cc382a0885))
* **sync:** the rest of [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229) and [RomRider/apexcharts-card#1230](https://github.com/RomRider/apexcharts-card/issues/1230), and the sync.tooltip fix, in the log ([7ab91cd](https://github.com/tvcsantos/echarts-card/commit/7ab91cd2552a45de0954d49d72d22944d7293134))
* **sync:** the zoom fix in the log ([fe7921c](https://github.com/tvcsantos/echarts-card/commit/fe7921cafc6196e03a87c6a41aba6c4a01eeafbc))
* **sync:** upstream 3.0.0, [RomRider/apexcharts-card#1310](https://github.com/RomRider/apexcharts-card/issues/1310) and [RomRider/apexcharts-card#1311](https://github.com/RomRider/apexcharts-card/issues/1311) in the log ([6d4cefd](https://github.com/tvcsantos/echarts-card/commit/6d4cefdfc3c6c8cfae43f96b1cecf9eb82a7b628))
* the 13 older pictures, drawn with ECharts ([fe11877](https://github.com/tvcsantos/echarts-card/commit/fe11877acb8929a4a54f594c8c716e72d05addff))
* the main picture shows the new header title, drawn with ECharts ([d5e1344](https://github.com/tvcsantos/echarts-card/commit/d5e1344f9b6a8f3574a83546686a83d45fe3e8d5)), closes [RomRider/apexcharts-card#1283](https://github.com/RomRider/apexcharts-card/issues/1283)
* **tooltip:** the highlighted points, which series show, and where the tooltip stands ([ca110f9](https://github.com/tvcsantos/echarts-card/commit/ca110f92a32d3c98a93a4db63b785c6e644aa5d2))
* **upstream-sync:** say plainly what upstream's ApexCharts axis and series helpers do, and what the fork does instead ([a7c0eaa](https://github.com/tvcsantos/echarts-card/commit/a7c0eaaf36fcd04cd3c4dfea028cf69d4ac155df))
* **upstream-sync:** say plainly what was ported of the series hiding, fading and reordering ([d542ca8](https://github.com/tvcsantos/echarts-card/commit/d542ca81ef6db2f16a008a5058c80b5944384123))
* **upstream-sync:** say plainly why the brush fix for sections views isn't needed ([2cf81d1](https://github.com/tvcsantos/echarts-card/commit/2cf81d1e32f045436e9d01c9f804513cf9085ee1))
* **upstream-sync:** scripts/test-worktree.sh is ported ([efc1f71](https://github.com/tvcsantos/echarts-card/commit/efc1f71f9ea172bda16e3604e926e1adc5007f7a))
* **upstream-sync:** the development environment and the docs tooling are ported ([3aec197](https://github.com/tvcsantos/echarts-card/commit/3aec197a4573b72f27e0e915c2b5513642fcc70f))
* **upstream-sync:** the documentation website of dev.5 to dev.9 is listed as ported ([8fabddb](https://github.com/tvcsantos/echarts-card/commit/8fabddb36b132c7dd2d9d5626a8b8035a2570097))
* **upstream-sync:** the tooltip's placement and Esc are ported, and the log is corrected ([70862ce](https://github.com/tvcsantos/echarts-card/commit/70862ce9239bf1562de01d9a004a49f77be91e22)), closes [RomRider/apexcharts-card#1270](https://github.com/RomRider/apexcharts-card/issues/1270)
* **upstream-sync:** the tooltip's points, the fading and NEXT_VERSION are ported, and Left out is corrected ([504d076](https://github.com/tvcsantos/echarts-card/commit/504d0767ba026840e0058ca580958ea0d1cf51d6)), closes [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229) [RomRider/apexcharts-card#1230](https://github.com/RomRider/apexcharts-card/issues/1230) [RomRider/apexcharts-card#1265](https://github.com/RomRider/apexcharts-card/issues/1265) [RomRider/apexcharts-card#1265](https://github.com/RomRider/apexcharts-card/issues/1265) [RomRider/apexcharts-card#1240](https://github.com/RomRider/apexcharts-card/issues/1240)
* **upstream-sync:** upstream's pictures are ported, as echarts-card screenshots ([59759d6](https://github.com/tvcsantos/echarts-card/commit/59759d69718fc9f11ddca274171523c009a3d021))
* **upstream-sync:** upstream's test dashboard is ported ([d679ad0](https://github.com/tvcsantos/echarts-card/commit/d679ad095caced59cbcedd97ebaf4aedfe0eb0b5))

### Chores

* merge upstream apexcharts-card 3.0.0-dev.7 to dev.9, ported to ECharts ([f230843](https://github.com/tvcsantos/echarts-card/commit/f230843383d07a3b28010d60bb4a9574b697d776)), closes [RomRider/apexcharts-card#1269](https://github.com/RomRider/apexcharts-card/issues/1269)

## [3.1.1-dev.1](https://github.com/tvcsantos/echarts-card/compare/v3.1.0...v3.1.1-dev.1) (2026-12-08)

### Bug Fixes

* draw the first group_by column when a dataZoom is on the time axis ([2ae3153](https://github.com/tvcsantos/echarts-card/commit/2ae3153e995f3d6b9509c27afe04c9207c4e0670)), closes [#5](https://github.com/tvcsantos/echarts-card/issues/5)

## [3.1.0](https://github.com/tvcsantos/echarts-card/compare/v3.0.2...v3.1.0) (2026-12-07)

### Features

* add the tooltip_date_format option for the date in the tooltip ([0839e62](https://github.com/tvcsantos/echarts-card/commit/0839e624c376d2dace70c23972b89b5adabe3502))

## [3.0.2](https://github.com/tvcsantos/echarts-card/compare/v3.0.1...v3.0.2) (2026-12-07)

### Bug Fixes

* include the license notices of every bundled package ([c96f62b](https://github.com/tvcsantos/echarts-card/commit/c96f62bbc8c137f05006da93f025541c821c4d5e))
* record the optional picomatch peer in the lockfile for npm 10 ([983b989](https://github.com/tvcsantos/echarts-card/commit/983b9896377b0185f9a7641545d0e5125daf49b6))

## [3.0.1](https://github.com/tvcsantos/echarts-card/compare/v3.0.0...v3.0.1) (2026-12-07)

### Bug Fixes

* package ECharts Card for the Home Assistant Marketplace ([3819ced](https://github.com/tvcsantos/echarts-card/commit/3819ced29f41b739bd6416469e99292f0b9c3a49))
* retain ECharts license notices in the distributed bundle ([49f964b](https://github.com/tvcsantos/echarts-card/commit/49f964ba5c1481e03fa484c288b493d2b0f6409d))

## [3.0.0](https://github.com/tvcsantos/echarts-card/compare/v2.2.4...v3.0.0) (2026-12-05)

### ⚠ BREAKING CHANGES

* the card type is now `custom:echarts-card` and the bundle is
`echarts-card.js`. `apex_config` is no longer supported (the card shows an
error) and is replaced by `echarts_config` with ECharts options.
`apexcharts_card_templates` must be renamed to `echarts_card_templates`.

### Features

* replace ApexCharts with Apache ECharts and rename the card to echarts-card ([4769e40](https://github.com/tvcsantos/echarts-card/commit/4769e40eb14da87dc0dbf0408f2a85493ac5a9c3))

## [2.2.4](https://github.com/RomRider/apexcharts-card/compare/v2.2.3...v2.2.4) (2026-12-04)

### Bug Fixes

* this card is now archived and no longer maintained ([949fbdf](https://github.com/RomRider/apexcharts-card/commit/949fbdfaa4b61374d692401a018e5ca7415e1cec))

## [2.2.3](https://github.com/RomRider/apexcharts-card/compare/v2.2.2...v2.2.3) (2025-08-21)

### Bug Fixes

* Fix the chart not rendering sometimes ([1c09cf6](https://github.com/RomRider/apexcharts-card/commit/1c09cf69704b1597fd875e152772e92f24f51636)), closes [#945](https://github.com/RomRider/apexcharts-card/issues/945)

## [2.2.2](https://github.com/RomRider/apexcharts-card/compare/v2.2.1...v2.2.2) (2025-08-21)

### Bug Fixes

* Charts would sometimes not display if used inside a vertical or horizontal stack card ([2fa43df](https://github.com/RomRider/apexcharts-card/commit/2fa43dfc76f25d8341d4ff893abf9746db2216cb)), closes [#945](https://github.com/RomRider/apexcharts-card/issues/945)

## [2.2.1](https://github.com/RomRider/apexcharts-card/compare/v2.2.0...v2.2.1) (2025-08-21)

### Bug Fixes

* **annotations:** Do not erase `apex_config` manually defined xaxis and points annotations ([375de4f](https://github.com/RomRider/apexcharts-card/commit/375de4f47d3e73db1136e090b3a0fc0c17f883ab)), closes [#932](https://github.com/RomRider/apexcharts-card/issues/932)
* **sections:** Bring back the old behavior when `section_mode` is not `true` and card is used in section views ([99d6c2c](https://github.com/RomRider/apexcharts-card/commit/99d6c2cb9f907a3a9799b7a68e6356777aa1aae6)), closes [#942](https://github.com/RomRider/apexcharts-card/issues/942)

### Documentation

* **sections:** Add documentation about sections views ([4f25703](https://github.com/RomRider/apexcharts-card/commit/4f25703bb00c48aef2e82d93e5b1b6f667235280))

## [2.2.0](https://github.com/RomRider/apexcharts-card/compare/v2.1.2...v2.2.0) (2025-08-20)

### Features

* Display the card version on the card (useful for debugging) ([ac800c5](https://github.com/RomRider/apexcharts-card/commit/ac800c543669376ea531e0dadd0c18761e4d22c0))
* **series:** Add option to hide null or zero values in the header ([#544](https://github.com/RomRider/apexcharts-card/issues/544)) ([baf2066](https://github.com/RomRider/apexcharts-card/commit/baf206600922be253fc431c720bb4ce54ed8b046)), closes [#543](https://github.com/RomRider/apexcharts-card/issues/543)
* **series:** Extend `stroke_dash` to support an array for more complex dashing patterns ([#902](https://github.com/RomRider/apexcharts-card/issues/902)) ([cafbcec](https://github.com/RomRider/apexcharts-card/commit/cafbcec989725f0bd4d23cec9474aba2cffa5e3c))
* Support for sections views using `section_mode` ([fe85144](https://github.com/RomRider/apexcharts-card/commit/fe85144b646f2470dcc329574662f778e2cedc46)), closes [#927](https://github.com/RomRider/apexcharts-card/issues/927) [#837](https://github.com/RomRider/apexcharts-card/issues/837) [#904](https://github.com/RomRider/apexcharts-card/issues/904) [#736](https://github.com/RomRider/apexcharts-card/issues/736)

### Bug Fixes

* graph rendering too wide when heading title is too long ([#812](https://github.com/RomRider/apexcharts-card/issues/812)) ([094280d](https://github.com/RomRider/apexcharts-card/commit/094280ddf56365fa8a1fc8372ec66d26f37d2972))
* Text color selection for given background now takes into account human perception. ([#820](https://github.com/RomRider/apexcharts-card/issues/820)) ([f09756f](https://github.com/RomRider/apexcharts-card/commit/f09756ff33caa7a092de6a2492699fe3b0436d95))

### Documentation

* Fix typos and improve grammar in README.md ([#698](https://github.com/RomRider/apexcharts-card/issues/698)) ([6655949](https://github.com/RomRider/apexcharts-card/commit/665594979b9c39e5b02c04fc10b0a0b022874311))
* Updated install instructions ([37f3fa2](https://github.com/RomRider/apexcharts-card/commit/37f3fa2820372d1480eda57455dfde980def5044))

## 2.2.0-dev.3 (2025-08-20)

* feat(series): Add option to hide null or zero values in the header (#544) ([baf2066](https://github.com/RomRider/apexcharts-card/commit/baf2066)), closes [#544](https://github.com/RomRider/apexcharts-card/issues/544) [#543](https://github.com/RomRider/apexcharts-card/issues/543)
* chore(ci): Fix release notes generator ([8d204fc](https://github.com/RomRider/apexcharts-card/commit/8d204fc))

## 2.2.0-dev.2 (2025-08-20)

* docs: Fix typos and improve grammar in README.md (#698) ([6655949](https://github.com/RomRider/apexcharts-card/commit/6655949)), closes [#698](https://github.com/RomRider/apexcharts-card/issues/698)
* docs: Updated install instructions ([37f3fa2](https://github.com/RomRider/apexcharts-card/commit/37f3fa2))
* feat(series): Extend `stroke_dash` to support an array for more complex dashing patterns (#902) ([cafbcec](https://github.com/RomRider/apexcharts-card/commit/cafbcec)), closes [#902](https://github.com/RomRider/apexcharts-card/issues/902)
* Fix: Text color selection for given background now takes into account human perception. (#820) ([f09756f](https://github.com/RomRider/apexcharts-card/commit/f09756f)), closes [#820](https://github.com/RomRider/apexcharts-card/issues/820)
* chore(deps): Update release dependencies and some outdated packages ([07b901a](https://github.com/RomRider/apexcharts-card/commit/07b901a))

## 2.2.0-dev.1 (2025-08-20)

* chore: Update CI ([ad124f7](https://github.com/RomRider/apexcharts-card/commit/ad124f7))
* chore(ci): update action/cache ([899dce3](https://github.com/RomRider/apexcharts-card/commit/899dce3))
* chore(deps): bump actions/cache from 4.0.2 to 4.1.0 (#785) ([18b9c11](https://github.com/RomRider/apexcharts-card/commit/18b9c11)), closes [#785](https://github.com/RomRider/apexcharts-card/issues/785)
* chore(deps): bump actions/checkout from 4 to 5 (#939) ([8dc5150](https://github.com/RomRider/apexcharts-card/commit/8dc5150)), closes [#939](https://github.com/RomRider/apexcharts-card/issues/939)
* chore(deps): bump actions/setup-node from 4.0.2 to 4.0.4 (#779) ([505a35d](https://github.com/RomRider/apexcharts-card/commit/505a35d)), closes [#779](https://github.com/RomRider/apexcharts-card/issues/779)
* chore(deps): bump actions/setup-node from 4.0.4 to 4.4.0 (#940) ([a8ba417](https://github.com/RomRider/apexcharts-card/commit/a8ba417)), closes [#940](https://github.com/RomRider/apexcharts-card/issues/940)
* chore(dev): Remove leftover file ([2a63138](https://github.com/RomRider/apexcharts-card/commit/2a63138))
* chore(dev): update devcontainer ([3f4f63a](https://github.com/RomRider/apexcharts-card/commit/3f4f63a))
* feat: Display the card version on the card (useful for debugging) ([ac800c5](https://github.com/RomRider/apexcharts-card/commit/ac800c5))
* feat: Support for sections views using `section_mode` ([fe85144](https://github.com/RomRider/apexcharts-card/commit/fe85144)), closes [#927](https://github.com/RomRider/apexcharts-card/issues/927) [#837](https://github.com/RomRider/apexcharts-card/issues/837) [#904](https://github.com/RomRider/apexcharts-card/issues/904) [#736](https://github.com/RomRider/apexcharts-card/issues/736)
* fix: graph rendering too wide when heading title is too long (#812) ([094280d](https://github.com/RomRider/apexcharts-card/commit/094280d)), closes [#812](https://github.com/RomRider/apexcharts-card/issues/812)

### [2.1.2](https://github.com/RomRider/apexcharts-card/compare/v2.1.1...v2.1.2) (2024-07-10)


### Bug Fixes

* **series:** extremas would be wrong in some cases with `in_header: false` ([019b4ee](https://github.com/RomRider/apexcharts-card/commit/019b4ee1c7432e780a3f10ab6bf366fc1e5ded65)), closes [#725](https://github.com/RomRider/apexcharts-card/issues/725)

### [2.1.1](https://github.com/RomRider/apexcharts-card/compare/v2.1.0...v2.1.1) (2024-07-09)


### Bug Fixes

* **yaxis:** when `in_chart: false`, `yaxis` generated config would be wrong ([5932f2f](https://github.com/RomRider/apexcharts-card/commit/5932f2fc7ebb260677753b3c7526d3fb42b6da95)), closes [#724](https://github.com/RomRider/apexcharts-card/issues/724)

## [2.1.0](https://github.com/RomRider/apexcharts-card/compare/v2.0.4...v2.1.0) (2024-07-09)


### Features

* Add change type for statistics ([#555](https://github.com/RomRider/apexcharts-card/issues/555)) ([608fbe5](https://github.com/RomRider/apexcharts-card/commit/608fbe577672752177a9b000c692e120b844f9f3)), closes [#552](https://github.com/RomRider/apexcharts-card/issues/552)
* **locales:** Support for new locales ([2fca527](https://github.com/RomRider/apexcharts-card/commit/2fca527345e0ec7cc4072903cbd1089fe40a2b66))
* **series:** Direct support for dashed lines ([29aad77](https://github.com/RomRider/apexcharts-card/commit/29aad77ef1d2bedbc04c507d2319ed1f6f764f23)), closes [#413](https://github.com/RomRider/apexcharts-card/issues/413)
* **series:** hide specific serie in legend with `in_legend: false` ([12cb893](https://github.com/RomRider/apexcharts-card/commit/12cb8933270eb133aece07938acef6fec70ff58d)), closes [#74](https://github.com/RomRider/apexcharts-card/issues/74)
* **series:** support for `monotoneCubic` curves ([998cb99](https://github.com/RomRider/apexcharts-card/commit/998cb994b6c8295b430fb138c54d1a9e30e7506a))
* **series:** Support for stack group of columns ([2935b4e](https://github.com/RomRider/apexcharts-card/commit/2935b4efb73d67014b8043c369e089ce692dfc24)), closes [#673](https://github.com/RomRider/apexcharts-card/issues/673) [#550](https://github.com/RomRider/apexcharts-card/issues/550)
* **statistics:** add weekly statistics period ([#680](https://github.com/RomRider/apexcharts-card/issues/680)) ([e923126](https://github.com/RomRider/apexcharts-card/commit/e923126d162b49a344a673df8cd413078d48adf0))
* support for server time ([55c8f97](https://github.com/RomRider/apexcharts-card/commit/55c8f9720bd3ddcf37a7a9f8c8f9d4609bc1c728)), closes [#709](https://github.com/RomRider/apexcharts-card/issues/709) [#579](https://github.com/RomRider/apexcharts-card/issues/579)


### Bug Fixes

* `extremas` with `time_delta` would generate wrong results ([f7ab3e8](https://github.com/RomRider/apexcharts-card/commit/f7ab3e808a577d0ea6a6d9e3b76d386ab761e43c)), closes [#713](https://github.com/RomRider/apexcharts-card/issues/713)
* display was wrong when using server time + serie offset ([84357f9](https://github.com/RomRider/apexcharts-card/commit/84357f9bc85a7111e73ec6aa2c91a402d90cbfc8)), closes [#579](https://github.com/RomRider/apexcharts-card/issues/579)
* **series:** fix `in_legend` for apexcharts.js v3.50.0 ([221b0a5](https://github.com/RomRider/apexcharts-card/commit/221b0a50ad46e47050653ba0ee4a544a3fb3a6df))

## [2.1.0-dev.4](https://github.com/RomRider/apexcharts-card/compare/v2.1.0-dev.3...v2.1.0-dev.4) (2024-07-09)


### Features

* **series:** hide specific serie in legend with `in_legend: false` ([12cb893](https://github.com/RomRider/apexcharts-card/commit/12cb8933270eb133aece07938acef6fec70ff58d)), closes [#74](https://github.com/RomRider/apexcharts-card/issues/74)
* **series:** Support for stack group of columns ([2935b4e](https://github.com/RomRider/apexcharts-card/commit/2935b4efb73d67014b8043c369e089ce692dfc24)), closes [#673](https://github.com/RomRider/apexcharts-card/issues/673) [#550](https://github.com/RomRider/apexcharts-card/issues/550)

## [2.1.0-dev.3](https://github.com/RomRider/apexcharts-card/compare/v2.1.0-dev.2...v2.1.0-dev.3) (2024-07-05)


### Features

* **locales:** Support for new locales ([2fca527](https://github.com/RomRider/apexcharts-card/commit/2fca527345e0ec7cc4072903cbd1089fe40a2b66))
* **series:** Direct support for dashed lines ([29aad77](https://github.com/RomRider/apexcharts-card/commit/29aad77ef1d2bedbc04c507d2319ed1f6f764f23)), closes [#413](https://github.com/RomRider/apexcharts-card/issues/413)
* **series:** support for `monotoneCubic` curves ([998cb99](https://github.com/RomRider/apexcharts-card/commit/998cb994b6c8295b430fb138c54d1a9e30e7506a))

## [2.1.0-dev.2](https://github.com/RomRider/apexcharts-card/compare/v2.1.0-dev.1...v2.1.0-dev.2) (2024-07-04)


### Bug Fixes

* `extremas` with `time_delta` would generate wrong results ([f7ab3e8](https://github.com/RomRider/apexcharts-card/commit/f7ab3e808a577d0ea6a6d9e3b76d386ab761e43c)), closes [#713](https://github.com/RomRider/apexcharts-card/issues/713)
* display was wrong when using server time + serie offset ([84357f9](https://github.com/RomRider/apexcharts-card/commit/84357f9bc85a7111e73ec6aa2c91a402d90cbfc8)), closes [#579](https://github.com/RomRider/apexcharts-card/issues/579)

## [2.1.0-dev.1](https://github.com/RomRider/apexcharts-card/compare/v2.0.4...v2.1.0-dev.1) (2024-07-04)


### Features

* Add change type for statistics ([#555](https://github.com/RomRider/apexcharts-card/issues/555)) ([608fbe5](https://github.com/RomRider/apexcharts-card/commit/608fbe577672752177a9b000c692e120b844f9f3)), closes [#552](https://github.com/RomRider/apexcharts-card/issues/552)
* **statistics:** add weekly statistics period ([#680](https://github.com/RomRider/apexcharts-card/issues/680)) ([e923126](https://github.com/RomRider/apexcharts-card/commit/e923126d162b49a344a673df8cd413078d48adf0))
* support for server time ([55c8f97](https://github.com/RomRider/apexcharts-card/commit/55c8f9720bd3ddcf37a7a9f8c8f9d4609bc1c728)), closes [#709](https://github.com/RomRider/apexcharts-card/issues/709) [#579](https://github.com/RomRider/apexcharts-card/issues/579)

### [2.0.4](https://github.com/RomRider/apexcharts-card/compare/v2.0.3...v2.0.4) (2023-04-02)


### Bug Fixes

* actually really fix the issue with HA 2023.4 beta and above ([972f2c0](https://github.com/RomRider/apexcharts-card/commit/972f2c0150df923790cf30108ab90fed46db482f)), closes [#529](https://github.com/RomRider/apexcharts-card/issues/529)
* extra space at bottom because of the card's action-handler ([533a784](https://github.com/RomRider/apexcharts-card/commit/533a7842d191733a8b2d541c34f91445dcf8661f))

### [2.0.4-dev.1](https://github.com/RomRider/apexcharts-card/compare/v2.0.3...v2.0.4-dev.1) (2023-04-02)


### Bug Fixes

* actually really fix the issue with HA 2023.4 beta and above ([972f2c0](https://github.com/RomRider/apexcharts-card/commit/972f2c0150df923790cf30108ab90fed46db482f)), closes [#529](https://github.com/RomRider/apexcharts-card/issues/529)
* extra space at bottom because of the card's action-handler ([533a784](https://github.com/RomRider/apexcharts-card/commit/533a7842d191733a8b2d541c34f91445dcf8661f))

### [2.0.3](https://github.com/RomRider/apexcharts-card/compare/v2.0.2...v2.0.3) (2023-04-02)


### Bug Fixes

* card broken with HA 2023.4.0bXX and above ([e1aaf69](https://github.com/RomRider/apexcharts-card/commit/e1aaf691aee8bb4e8c8b75eb3fb301d1c31d20b6)), closes [#527](https://github.com/RomRider/apexcharts-card/issues/527)

### [2.0.3-dev.1](https://github.com/RomRider/apexcharts-card/compare/v2.0.2...v2.0.3-dev.1) (2023-04-02)


### Bug Fixes

* card broken with HA 2023.4.0bXX and above ([e1aaf69](https://github.com/RomRider/apexcharts-card/commit/e1aaf691aee8bb4e8c8b75eb3fb301d1c31d20b6)), closes [#527](https://github.com/RomRider/apexcharts-card/issues/527)

### [2.0.2](https://github.com/RomRider/apexcharts-card/compare/v2.0.1...v2.0.2) (2022-12-08)


### Bug Fixes

* Home Assistant API deprecation warning ([1449c7f](https://github.com/RomRider/apexcharts-card/commit/1449c7fab66cc65b3dc2c567184f57e0f2f67f76)), closes [#417](https://github.com/RomRider/apexcharts-card/issues/417)

### [2.0.2-dev.1](https://github.com/RomRider/apexcharts-card/compare/v2.0.1...v2.0.2-dev.1) (2022-11-04)


### Bug Fixes

* Home Assistant API deprecation warning ([1449c7f](https://github.com/RomRider/apexcharts-card/commit/1449c7fab66cc65b3dc2c567184f57e0f2f67f76)), closes [#417](https://github.com/RomRider/apexcharts-card/issues/417)

### [2.0.1](https://github.com/RomRider/apexcharts-card/compare/v2.0.0...v2.0.1) (2022-04-24)


### Bug Fixes

* Friendly name wouldn't display anymore ([ef38724](https://github.com/RomRider/apexcharts-card/commit/ef38724124011b8d2110cb3eb7f7963ea753e2c3))

## [2.0.0](https://github.com/RomRider/apexcharts-card/compare/v1.10.0...v2.0.0) (2022-04-23)


### ⚠ BREAKING CHANGES

* `extend_to_end` has been removed and replaced by `extend_to` with support for `now` and `end`.

### Features

* `extend_to` replaces `extend_to_end` with new options ([4bb1dd2](https://github.com/RomRider/apexcharts-card/commit/4bb1dd2464927c1dea66d422474cacaef7c89a16)), closes [#318](https://github.com/RomRider/apexcharts-card/issues/318)
* add state type to long term statistics ([#329](https://github.com/RomRider/apexcharts-card/issues/329)) ([3fad4f0](https://github.com/RomRider/apexcharts-card/commit/3fad4f05cb8bcd95f33ba8426ccb21e61c6e42fe))
* Apply a `time_delta` to all the datapoints of your serie ([435e381](https://github.com/RomRider/apexcharts-card/commit/435e381ceeb467261501bf471010ac3c029064c5)), closes [#277](https://github.com/RomRider/apexcharts-card/issues/277)
* display only the min or max extrema ([3db982b](https://github.com/RomRider/apexcharts-card/commit/3db982b88ea7d3568f253e63fb7626cc3153c7ad)), closes [#319](https://github.com/RomRider/apexcharts-card/issues/319)
* follow Home Assistant number format ([9204de2](https://github.com/RomRider/apexcharts-card/commit/9204de2578b9310d1ea2276d2b4118292404b2dd)), closes [#307](https://github.com/RomRider/apexcharts-card/issues/307)
* support actions on the title with `title_actions` ([a9f406e](https://github.com/RomRider/apexcharts-card/commit/a9f406ed8fd4b873825def74774df6dc672f8639)), closes [#323](https://github.com/RomRider/apexcharts-card/issues/323)
* Support for HA long-term statistics ([#208](https://github.com/RomRider/apexcharts-card/issues/208)) ([29aaa7c](https://github.com/RomRider/apexcharts-card/commit/29aaa7c1763f5f50196ae3ad4ab04666a7d60e98)), closes [#308](https://github.com/RomRider/apexcharts-card/issues/308)


### Bug Fixes

* `last_updated` date format was not following the configuration ([3dd4904](https://github.com/RomRider/apexcharts-card/commit/3dd4904a72b55cba94a3951a83dc2bd0d7caee09))
* `update_interval` was broken ([31d2fb7](https://github.com/RomRider/apexcharts-card/commit/31d2fb770555d0ec58d03de89bc0b4512ed03f68))
* annotations with time were not following the time format configuration ([5d08853](https://github.com/RomRider/apexcharts-card/commit/5d088532f933991ccdf3c8b876ba8c921fe5f233))
* another caching issue with statistics ([b93ee75](https://github.com/RomRider/apexcharts-card/commit/b93ee75148e55dfa591d1987c5eee44b3f4314b6))
* caching issue for statistics ([8daff2f](https://github.com/RomRider/apexcharts-card/commit/8daff2ff7b70a1973ff7fb154f56ea7492c7b922))
* hidden by default would not work without a name ([9c75ce8](https://github.com/RomRider/apexcharts-card/commit/9c75ce89dfdf59ed72c3235d8be6d7c501b50ff5)), closes [#280](https://github.com/RomRider/apexcharts-card/issues/280)
* last caching issue with statistics ([2e528f7](https://github.com/RomRider/apexcharts-card/commit/2e528f77f974a2b5b68ef89725311d70fbf35a0e))
* median function fails if it receives an empty table ([#316](https://github.com/RomRider/apexcharts-card/issues/316)) ([12f8d2e](https://github.com/RomRider/apexcharts-card/commit/12f8d2edb9cd8cb7ba56c30af65b3372aa242624))
* Support for fire-dom-event with browser-mod ([3dc9625](https://github.com/RomRider/apexcharts-card/commit/3dc962522d1e776202acea8be7e2b2dafe1fdd23)), closes [#196](https://github.com/RomRider/apexcharts-card/issues/196)
* Update apexcharts.js to the the latest version ([dd0bf6f](https://github.com/RomRider/apexcharts-card/commit/dd0bf6f03405e41be3dc9efdebb95d265f27ea63))

## [2.0.0-dev.8](https://github.com/RomRider/apexcharts-card/compare/v2.0.0-dev.7...v2.0.0-dev.8) (2022-04-23)


### Features

* support actions on the title with `title_actions` ([a9f406e](https://github.com/RomRider/apexcharts-card/commit/a9f406ed8fd4b873825def74774df6dc672f8639)), closes [#323](https://github.com/RomRider/apexcharts-card/issues/323)

## [2.0.0-dev.7](https://github.com/RomRider/apexcharts-card/compare/v2.0.0-dev.6...v2.0.0-dev.7) (2022-04-22)


### Features

* add state type to long term statistics ([#329](https://github.com/RomRider/apexcharts-card/issues/329)) ([3fad4f0](https://github.com/RomRider/apexcharts-card/commit/3fad4f05cb8bcd95f33ba8426ccb21e61c6e42fe))

## [2.0.0-dev.6](https://github.com/RomRider/apexcharts-card/compare/v2.0.0-dev.5...v2.0.0-dev.6) (2022-04-22)


### Bug Fixes

* last caching issue with statistics ([2e528f7](https://github.com/RomRider/apexcharts-card/commit/2e528f77f974a2b5b68ef89725311d70fbf35a0e))

## [2.0.0-dev.5](https://github.com/RomRider/apexcharts-card/compare/v2.0.0-dev.4...v2.0.0-dev.5) (2022-04-22)


### Bug Fixes

* another caching issue with statistics ([b93ee75](https://github.com/RomRider/apexcharts-card/commit/b93ee75148e55dfa591d1987c5eee44b3f4314b6))

## [2.0.0-dev.4](https://github.com/RomRider/apexcharts-card/compare/v2.0.0-dev.3...v2.0.0-dev.4) (2022-04-22)


### Bug Fixes

* caching issue for statistics ([8daff2f](https://github.com/RomRider/apexcharts-card/commit/8daff2ff7b70a1973ff7fb154f56ea7492c7b922))

## [2.0.0-dev.3](https://github.com/RomRider/apexcharts-card/compare/v2.0.0-dev.2...v2.0.0-dev.3) (2022-04-22)


### Features

* Support for HA long-term statistics ([#208](https://github.com/RomRider/apexcharts-card/issues/208)) ([29aaa7c](https://github.com/RomRider/apexcharts-card/commit/29aaa7c1763f5f50196ae3ad4ab04666a7d60e98)), closes [#308](https://github.com/RomRider/apexcharts-card/issues/308)

## [2.0.0-dev.2](https://github.com/RomRider/apexcharts-card/compare/v2.0.0-dev.1...v2.0.0-dev.2) (2022-04-21)


### Features

* Apply a `time_delta` to all the datapoints of your serie ([435e381](https://github.com/RomRider/apexcharts-card/commit/435e381ceeb467261501bf471010ac3c029064c5)), closes [#277](https://github.com/RomRider/apexcharts-card/issues/277)

## [2.0.0-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.11.0-dev.1...v2.0.0-dev.1) (2022-04-20)


### ⚠ BREAKING CHANGES

* `extend_to_end` has been removed and replaced by `extend_to` with support for `now` and `end`.

### Features

* `extend_to` replaces `extend_to_end` with new options ([4bb1dd2](https://github.com/RomRider/apexcharts-card/commit/4bb1dd2464927c1dea66d422474cacaef7c89a16)), closes [#318](https://github.com/RomRider/apexcharts-card/issues/318)


### Bug Fixes

* `last_updated` date format was not following the configuration ([3dd4904](https://github.com/RomRider/apexcharts-card/commit/3dd4904a72b55cba94a3951a83dc2bd0d7caee09))
* annotations with time were not following the time format configuration ([5d08853](https://github.com/RomRider/apexcharts-card/commit/5d088532f933991ccdf3c8b876ba8c921fe5f233))
* hidden by default would not work without a name ([9c75ce8](https://github.com/RomRider/apexcharts-card/commit/9c75ce89dfdf59ed72c3235d8be6d7c501b50ff5)), closes [#280](https://github.com/RomRider/apexcharts-card/issues/280)

## [1.11.0-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.10.1-dev.2...v1.11.0-dev.1) (2022-04-09)


### Features

* display only the min or max extrema ([3db982b](https://github.com/RomRider/apexcharts-card/commit/3db982b88ea7d3568f253e63fb7626cc3153c7ad)), closes [#319](https://github.com/RomRider/apexcharts-card/issues/319)
* follow Home Assistant number format ([9204de2](https://github.com/RomRider/apexcharts-card/commit/9204de2578b9310d1ea2276d2b4118292404b2dd)), closes [#307](https://github.com/RomRider/apexcharts-card/issues/307)


### Bug Fixes

* median function fails if it receives an empty table ([#316](https://github.com/RomRider/apexcharts-card/issues/316)) ([12f8d2e](https://github.com/RomRider/apexcharts-card/commit/12f8d2edb9cd8cb7ba56c30af65b3372aa242624))
* Update apexcharts.js to the the latest version ([dd0bf6f](https://github.com/RomRider/apexcharts-card/commit/dd0bf6f03405e41be3dc9efdebb95d265f27ea63))

### [1.10.1-dev.2](https://github.com/RomRider/apexcharts-card/compare/v1.10.1-dev.1...v1.10.1-dev.2) (2021-11-04)


### Bug Fixes

* `update_interval` was broken ([31d2fb7](https://github.com/RomRider/apexcharts-card/commit/31d2fb770555d0ec58d03de89bc0b4512ed03f68))

### [1.10.1-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.10.0...v1.10.1-dev.1) (2021-10-24)


### Bug Fixes

* Support for fire-dom-event with browser-mod ([3dc9625](https://github.com/RomRider/apexcharts-card/commit/3dc962522d1e776202acea8be7e2b2dafe1fdd23)), closes [#196](https://github.com/RomRider/apexcharts-card/issues/196)

## [1.10.0](https://github.com/RomRider/apexcharts-card/compare/v1.9.0...v1.10.0) (2021-10-24)


### Features

* uses the time format defined in Home Assistant user profile ([78df800](https://github.com/RomRider/apexcharts-card/commit/78df800f32004c180fb3bebfb4d35ac82858f3c2)), closes [#213](https://github.com/RomRider/apexcharts-card/issues/213)
* **yaxis:** Align the extremas to the closest `align_to`  value. ([a46c812](https://github.com/RomRider/apexcharts-card/commit/a46c8127d8252fcadcb212ee7d2ee28d36c8d03a)), closes [#170](https://github.com/RomRider/apexcharts-card/issues/170)
* pie/donut now shows the value of the serie instead of the percentage. Old behavior with `datalabels: percent` ([7591aba](https://github.com/RomRider/apexcharts-card/commit/7591aba03e0c8d001b4883456b21fc948ea5cfe4))
* **actions:** `header_actions` support for actions in header ([#171](https://github.com/RomRider/apexcharts-card/issues/171)) ([bd6a497](https://github.com/RomRider/apexcharts-card/commit/bd6a49791ec583b894f72ce42ec33b223d63e38e)), closes [#61](https://github.com/RomRider/apexcharts-card/issues/61)
* display the chart's last update time using `last_updated` ([2dd84ff](https://github.com/RomRider/apexcharts-card/commit/2dd84ffdac637c753ae96f30029190cc99747b8d))
* **yaxis:** Set the number of decimals shown on the yaxis. Deprecate `y_axis_precision`. ([33fc474](https://github.com/RomRider/apexcharts-card/commit/33fc4746c185112d3838759ca19d1c274f4fa34a)), closes [#164](https://github.com/RomRider/apexcharts-card/issues/164)
* update from lit-html/lit-element to lit ([5a7d944](https://github.com/RomRider/apexcharts-card/commit/5a7d944b6fccc76f046fe940e21af4bdec09d28b))
* **yaxis:** `id` and `yaxis_id` no longer needed with only 1 yaxis defined ([e5e8904](https://github.com/RomRider/apexcharts-card/commit/e5e89040620ca9df43dd38d5e267ce2b70386bc2))


### Bug Fixes

* color_threshold would sometimes render weirdly ([d7063a5](https://github.com/RomRider/apexcharts-card/commit/d7063a5462bc6e949c477a423b0a57c80dd172ac)), closes [#177](https://github.com/RomRider/apexcharts-card/issues/177)
* extremas would not display with offset applied on series ([4d7d77a](https://github.com/RomRider/apexcharts-card/commit/4d7d77a92919234b81e8d830e3f9e3d7dcaf7caa)), closes [#177](https://github.com/RomRider/apexcharts-card/issues/177)
* Floats were not truncated properly for radialBar ([0c789ff](https://github.com/RomRider/apexcharts-card/commit/0c789ffc27be47b459bf22875e5a0b5243249197)), closes [#174](https://github.com/RomRider/apexcharts-card/issues/174)
* history data could be modified in some rare cases ([d38fd6e](https://github.com/RomRider/apexcharts-card/commit/d38fd6e0c3531dcd225e856ca90c57026c9049ab))
* Ignore recorder when not required ([c28a7a6](https://github.com/RomRider/apexcharts-card/commit/c28a7a682b9bb0943fd82a24f525c87801fbe4f5)), closes [#169](https://github.com/RomRider/apexcharts-card/issues/169)
* the hass object could sometimes be null ([ff27baf](https://github.com/RomRider/apexcharts-card/commit/ff27baff63845dbdaa0cbd90bd71252fa5cb27e1)), closes [#191](https://github.com/RomRider/apexcharts-card/issues/191)
* When recorder was skipped, attributes were ignored ([15e5372](https://github.com/RomRider/apexcharts-card/commit/15e537213c9ab9b16ed9d0e3734d80def769fbde))
* **yaxis:** auto scale was not taking the serie's offset into account ([f82f7e0](https://github.com/RomRider/apexcharts-card/commit/f82f7e0c1c74311fa3cc1b9d333d7a050b0304ec)), closes [#172](https://github.com/RomRider/apexcharts-card/issues/172)
* **yaxis:** Fixed + unfixed bounds on the same yaxis is now working ([f7e4668](https://github.com/RomRider/apexcharts-card/commit/f7e46688fc3b891981854d1632c513fa9dac4773))


### Documentation

* `align_to` description update ([4471469](https://github.com/RomRider/apexcharts-card/commit/447146951dd7e1a758ca4a0f7b5d85c13970d4c0))
* Missing doc for `last_updated` ([93ae54a](https://github.com/RomRider/apexcharts-card/commit/93ae54abb60cc8c0e9e1011f97d8978de7f0b7bd))

## [1.10.0-dev.7](https://github.com/RomRider/apexcharts-card/compare/v1.10.0-dev.6...v1.10.0-dev.7) (2021-10-24)


### Features

* uses the time format defined in Home Assistant user profile ([78df800](https://github.com/RomRider/apexcharts-card/commit/78df800f32004c180fb3bebfb4d35ac82858f3c2)), closes [#213](https://github.com/RomRider/apexcharts-card/issues/213)


### Bug Fixes

* history data could be modified in some rare cases ([d38fd6e](https://github.com/RomRider/apexcharts-card/commit/d38fd6e0c3531dcd225e856ca90c57026c9049ab))
* the hass object could sometimes be null ([ff27baf](https://github.com/RomRider/apexcharts-card/commit/ff27baff63845dbdaa0cbd90bd71252fa5cb27e1)), closes [#191](https://github.com/RomRider/apexcharts-card/issues/191)

## [1.10.0-dev.6](https://github.com/RomRider/apexcharts-card/compare/v1.10.0-dev.5...v1.10.0-dev.6) (2021-07-12)


### Bug Fixes

* extremas would not display with offset applied on series ([4d7d77a](https://github.com/RomRider/apexcharts-card/commit/4d7d77a92919234b81e8d830e3f9e3d7dcaf7caa)), closes [#177](https://github.com/RomRider/apexcharts-card/issues/177)

## [1.10.0-dev.5](https://github.com/RomRider/apexcharts-card/compare/v1.10.0-dev.4...v1.10.0-dev.5) (2021-07-12)


### Bug Fixes

* color_threshold would sometimes render weirdly ([d7063a5](https://github.com/RomRider/apexcharts-card/commit/d7063a5462bc6e949c477a423b0a57c80dd172ac)), closes [#177](https://github.com/RomRider/apexcharts-card/issues/177)
* Floats were not truncated properly for radialBar ([0c789ff](https://github.com/RomRider/apexcharts-card/commit/0c789ffc27be47b459bf22875e5a0b5243249197)), closes [#174](https://github.com/RomRider/apexcharts-card/issues/174)


### Documentation

* `align_to` description update ([4471469](https://github.com/RomRider/apexcharts-card/commit/447146951dd7e1a758ca4a0f7b5d85c13970d4c0))

## [1.10.0-dev.4](https://github.com/RomRider/apexcharts-card/compare/v1.10.0-dev.3...v1.10.0-dev.4) (2021-07-04)


### Features

* **yaxis:** Align the extremas to the closest `align_to`  value. ([a46c812](https://github.com/RomRider/apexcharts-card/commit/a46c8127d8252fcadcb212ee7d2ee28d36c8d03a)), closes [#170](https://github.com/RomRider/apexcharts-card/issues/170)

## [1.10.0-dev.3](https://github.com/RomRider/apexcharts-card/compare/v1.10.0-dev.2...v1.10.0-dev.3) (2021-07-04)


### Features

* pie/donut now shows the value of the serie instead of the percentage. Old behavior with `datalabels: percent` ([7591aba](https://github.com/RomRider/apexcharts-card/commit/7591aba03e0c8d001b4883456b21fc948ea5cfe4))


### Bug Fixes

* When recorder was skipped, attributes were ignored ([15e5372](https://github.com/RomRider/apexcharts-card/commit/15e537213c9ab9b16ed9d0e3734d80def769fbde))

## [1.10.0-dev.2](https://github.com/RomRider/apexcharts-card/compare/v1.10.0-dev.1...v1.10.0-dev.2) (2021-07-04)


### Features

* **actions:** `header_actions` support for actions in header ([#171](https://github.com/RomRider/apexcharts-card/issues/171)) ([bd6a497](https://github.com/RomRider/apexcharts-card/commit/bd6a49791ec583b894f72ce42ec33b223d63e38e)), closes [#61](https://github.com/RomRider/apexcharts-card/issues/61)
* display the chart's last update time using `last_updated` ([2dd84ff](https://github.com/RomRider/apexcharts-card/commit/2dd84ffdac637c753ae96f30029190cc99747b8d))
* **yaxis:** Set the number of decimals shown on the yaxis. Deprecate `y_axis_precision`. ([33fc474](https://github.com/RomRider/apexcharts-card/commit/33fc4746c185112d3838759ca19d1c274f4fa34a)), closes [#164](https://github.com/RomRider/apexcharts-card/issues/164)
* update from lit-html/lit-element to lit ([5a7d944](https://github.com/RomRider/apexcharts-card/commit/5a7d944b6fccc76f046fe940e21af4bdec09d28b))


### Bug Fixes

* Ignore recorder when not required ([c28a7a6](https://github.com/RomRider/apexcharts-card/commit/c28a7a682b9bb0943fd82a24f525c87801fbe4f5)), closes [#169](https://github.com/RomRider/apexcharts-card/issues/169)
* **yaxis:** auto scale was not taking the serie's offset into account ([f82f7e0](https://github.com/RomRider/apexcharts-card/commit/f82f7e0c1c74311fa3cc1b9d333d7a050b0304ec)), closes [#172](https://github.com/RomRider/apexcharts-card/issues/172)


### Documentation

* Missing doc for `last_updated` ([93ae54a](https://github.com/RomRider/apexcharts-card/commit/93ae54abb60cc8c0e9e1011f97d8978de7f0b7bd))

## [1.10.0-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.9.1-dev.1...v1.10.0-dev.1) (2021-05-25)


### Features

* **yaxis:** `id` and `yaxis_id` no longer needed with only 1 yaxis defined ([e5e8904](https://github.com/RomRider/apexcharts-card/commit/e5e89040620ca9df43dd38d5e267ce2b70386bc2))

### [1.9.1-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.9.0...v1.9.1-dev.1) (2021-05-25)


### Bug Fixes

* **yaxis:** Fixed + unfixed bounds on the same yaxis is now working ([f7e4668](https://github.com/RomRider/apexcharts-card/commit/f7e46688fc3b891981854d1632c513fa9dac4773))

## [1.9.0](https://github.com/RomRider/apexcharts-card/compare/v1.8.2...v1.9.0) (2021-05-24)


### Features

* make datagenerator async ([#157](https://github.com/RomRider/apexcharts-card/issues/157)) ([b9049fc](https://github.com/RomRider/apexcharts-card/commit/b9049fcd70ba633575127a86de6982d6f46d8831))
* Native multi y-axis support with auto-scale ([#160](https://github.com/RomRider/apexcharts-card/issues/160)) ([e08aa14](https://github.com/RomRider/apexcharts-card/commit/e08aa14416fd1724fc379a7b0d991e6ed53cdc03)), closes [#158](https://github.com/RomRider/apexcharts-card/issues/158)
* soft bounds and extended bounds for yaxis min/max ([#161](https://github.com/RomRider/apexcharts-card/issues/161)) ([c57278b](https://github.com/RomRider/apexcharts-card/commit/c57278b59becef474264d2e0bf76a18a312a377f))
* **apex_config:** Support for functions in `apex_config` ([cebc03b](https://github.com/RomRider/apexcharts-card/commit/cebc03b53a0bbf3131076422dd11660d440209dd)), closes [#81](https://github.com/RomRider/apexcharts-card/issues/81)


### Bug Fixes

* always get all state changes, not only significant ones ([3b2f9c8](https://github.com/RomRider/apexcharts-card/commit/3b2f9c8670d55324019901556d1c50775807f505))
* graph might be wrong when using `attributes` if value was 0 ([e200323](https://github.com/RomRider/apexcharts-card/commit/e2003234f0b5a620c60a4a3e197c3b9577fd51ba))
* Support for custom views config parameters (`view_layout`) ([76a8023](https://github.com/RomRider/apexcharts-card/commit/76a8023a12fbdf920309ed1751e1e8d488e90ca1))
* yaxis would always start at 0 ([50ef9e4](https://github.com/RomRider/apexcharts-card/commit/50ef9e41d563d981b408382615c0939b7f330469)), closes [#158](https://github.com/RomRider/apexcharts-card/issues/158)
* **group_by:** `group_by` reporting erronerous values for the first bucket of data ([8303b84](https://github.com/RomRider/apexcharts-card/commit/8303b84a935ed3f1a7c72642777052c487003e0f)), closes [#110](https://github.com/RomRider/apexcharts-card/issues/110)
* **group_by:** When group_by was used with lines, the end of the chart was showing an empty slot (display bug only) ([0163f9e](https://github.com/RomRider/apexcharts-card/commit/0163f9ebbf511c809573c4f567a4e67750a99e38))

## [1.9.0-dev.4](https://github.com/RomRider/apexcharts-card/compare/v1.9.0-dev.3...v1.9.0-dev.4) (2021-05-24)


### Features

* soft bounds and extended bounds for yaxis min/max ([#161](https://github.com/RomRider/apexcharts-card/issues/161)) ([c57278b](https://github.com/RomRider/apexcharts-card/commit/c57278b59becef474264d2e0bf76a18a312a377f))

## [1.9.0-dev.3](https://github.com/RomRider/apexcharts-card/compare/v1.9.0-dev.2...v1.9.0-dev.3) (2021-05-24)


### Bug Fixes

* yaxis would always start at 0 ([50ef9e4](https://github.com/RomRider/apexcharts-card/commit/50ef9e41d563d981b408382615c0939b7f330469)), closes [#158](https://github.com/RomRider/apexcharts-card/issues/158)

## [1.9.0-dev.2](https://github.com/RomRider/apexcharts-card/compare/v1.9.0-dev.1...v1.9.0-dev.2) (2021-05-24)


### Features

* make datagenerator async ([#157](https://github.com/RomRider/apexcharts-card/issues/157)) ([b9049fc](https://github.com/RomRider/apexcharts-card/commit/b9049fcd70ba633575127a86de6982d6f46d8831))
* Native multi y-axis support with auto-scale ([#160](https://github.com/RomRider/apexcharts-card/issues/160)) ([e08aa14](https://github.com/RomRider/apexcharts-card/commit/e08aa14416fd1724fc379a7b0d991e6ed53cdc03)), closes [#158](https://github.com/RomRider/apexcharts-card/issues/158)


### Bug Fixes

* Support for custom views config parameters (`view_layout`) ([76a8023](https://github.com/RomRider/apexcharts-card/commit/76a8023a12fbdf920309ed1751e1e8d488e90ca1))

## [1.9.0-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.8.3-dev.3...v1.9.0-dev.1) (2021-03-21)


### Features

* **apex_config:** Support for functions in `apex_config` ([cebc03b](https://github.com/RomRider/apexcharts-card/commit/cebc03b53a0bbf3131076422dd11660d440209dd)), closes [#81](https://github.com/RomRider/apexcharts-card/issues/81)

### [1.8.3-dev.3](https://github.com/RomRider/apexcharts-card/compare/v1.8.3-dev.2...v1.8.3-dev.3) (2021-03-21)


### Bug Fixes

* always get all state changes, not only significant ones ([3b2f9c8](https://github.com/RomRider/apexcharts-card/commit/3b2f9c8670d55324019901556d1c50775807f505))

### [1.8.3-dev.2](https://github.com/RomRider/apexcharts-card/compare/v1.8.3-dev.1...v1.8.3-dev.2) (2021-03-20)


### Bug Fixes

* **group_by:** `group_by` reporting erronerous values for the first bucket of data ([8303b84](https://github.com/RomRider/apexcharts-card/commit/8303b84a935ed3f1a7c72642777052c487003e0f)), closes [#110](https://github.com/RomRider/apexcharts-card/issues/110)
* **group_by:** When group_by was used with lines, the end of the chart was showing an empty slot (display bug only) ([0163f9e](https://github.com/RomRider/apexcharts-card/commit/0163f9ebbf511c809573c4f567a4e67750a99e38))

### [1.8.3-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.8.2...v1.8.3-dev.1) (2021-03-09)


### Bug Fixes

* graph might be wrong when using `attributes` if value was 0 ([e200323](https://github.com/RomRider/apexcharts-card/commit/e2003234f0b5a620c60a4a3e197c3b9577fd51ba))

### [1.8.2](https://github.com/RomRider/apexcharts-card/compare/v1.8.1...v1.8.2) (2021-03-06)


### Bug Fixes

* Chart not displayed properly or at all with layout-card ([e5840fb](https://github.com/RomRider/apexcharts-card/commit/e5840fb60c1121a237daa189453e2cb1d3bb22f9)), closes [#121](https://github.com/RomRider/apexcharts-card/issues/121)

### [1.8.1](https://github.com/RomRider/apexcharts-card/compare/v1.8.0...v1.8.1) (2021-03-04)


### Bug Fixes

* **in_header:** `after/before_now` not working with offsetted series ([960b43c](https://github.com/RomRider/apexcharts-card/commit/960b43cd1a183230e89c6d63baa07723b5acf0ec))

## [1.8.0](https://github.com/RomRider/apexcharts-card/compare/v1.7.1...v1.8.0) (2021-03-03)


### Features

* **brush:** Support for a timeframe selection chart ([#102](https://github.com/RomRider/apexcharts-card/issues/102)) ([c8dedf7](https://github.com/RomRider/apexcharts-card/commit/c8dedf7de96171e8332cdcc9269eccc70043eb1e))
* **extremas:** Display the time on top of your extremas ([#97](https://github.com/RomRider/apexcharts-card/issues/97)) ([d127b37](https://github.com/RomRider/apexcharts-card/commit/d127b376fb1c3931c5c9c95129347144eb5ea791))
* **group_by:** With `start_with_last`, each bucket will start with the last data from the previous bucket ([8669411](https://github.com/RomRider/apexcharts-card/commit/8669411142a320139b1bed6200e670d173a47bac))
* **header:** Standard header title home-assistant format using `standard_format` ([35c5391](https://github.com/RomRider/apexcharts-card/commit/35c5391c0425c1d195f2f35b885aa8689c02129d)), closes [#35](https://github.com/RomRider/apexcharts-card/issues/35)
* **series.show:** Display the value before/after the current time in the header ([2855403](https://github.com/RomRider/apexcharts-card/commit/2855403ee1c025326015793367f0ff3b34dc8827)), closes [#86](https://github.com/RomRider/apexcharts-card/issues/86)
* **series.show:** Hide the name of a serie in the header ([b20133d](https://github.com/RomRider/apexcharts-card/commit/b20133df7827abbf8ef0954bfaefbef39840f2f3)), closes [#111](https://github.com/RomRider/apexcharts-card/issues/111)
* **series.show:** Hide the offset from the name of the serie ([a46c3f0](https://github.com/RomRider/apexcharts-card/commit/a46c3f06982056f5349a0f4f31427b246401b407)), closes [#112](https://github.com/RomRider/apexcharts-card/issues/112)
* **span:** Add support for `isoWeek` ([7abc750](https://github.com/RomRider/apexcharts-card/commit/7abc75027600de2ee937ad07e510a78aa28125ed)), closes [#106](https://github.com/RomRider/apexcharts-card/issues/106)
* Bring back `hours_12` from the dead ([676bdb7](https://github.com/RomRider/apexcharts-card/commit/676bdb7f3b60a39dc4eeb4fa0a424f15648315db))


### Bug Fixes

* `group_by` would sometimes not work with `data_generator` ([cfa6871](https://github.com/RomRider/apexcharts-card/commit/cfa687146628518677f6ec625d4561fb0cafac93))
* header units for `radialBar` ([6883a8f](https://github.com/RomRider/apexcharts-card/commit/6883a8f1913ee9935b862eb28b75a6fe5229e2f5)), closes [#105](https://github.com/RomRider/apexcharts-card/issues/105)
* **start_with_last:** `start_with_last` would sometimes throw ([f5aa2e3](https://github.com/RomRider/apexcharts-card/commit/f5aa2e36e1d792a5c73fb69a028ad5e71e9a0d68))
* bug introduced by 591add ([b9c9297](https://github.com/RomRider/apexcharts-card/commit/b9c929727182e2101fb3747e0e82982450ffd9f6))
* Display non inverted numbers in legend/tooltip/datalabels when `invert: true` ([331fe04](https://github.com/RomRider/apexcharts-card/commit/331fe044f7c7cd1ed324c0be24a4469fcdfaaad1)), closes [#96](https://github.com/RomRider/apexcharts-card/issues/96)
* extremas was not working with `invert: true` ([4d06ef6](https://github.com/RomRider/apexcharts-card/commit/4d06ef68b72cd99777b18f6c7b7e0aa32cf32c1c)), closes [#96](https://github.com/RomRider/apexcharts-card/issues/96)
* Optimize `extend_to_end` when used with `group_by` ([591add8](https://github.com/RomRider/apexcharts-card/commit/591add86317a288c8935daa2264ae831ca392d29))
* Support for card-mod >= 3.0 ([8348119](https://github.com/RomRider/apexcharts-card/commit/8348119be517ad3cc90bbce1821d0e2d836fa2ed)), closes [#104](https://github.com/RomRider/apexcharts-card/issues/104)
* **extremas:** Multi y-axis support ([#98](https://github.com/RomRider/apexcharts-card/issues/98)) ([5c7d742](https://github.com/RomRider/apexcharts-card/commit/5c7d7424e100b5a3327d94800e36f31e9931cfe8)), closes [#89](https://github.com/RomRider/apexcharts-card/issues/89)

## [1.8.0-dev.7](https://github.com/RomRider/apexcharts-card/compare/v1.8.0-dev.6...v1.8.0-dev.7) (2021-03-02)


### Features

* **series.show:** Hide the name of a serie in the header ([b20133d](https://github.com/RomRider/apexcharts-card/commit/b20133df7827abbf8ef0954bfaefbef39840f2f3)), closes [#111](https://github.com/RomRider/apexcharts-card/issues/111)
* **series.show:** Hide the offset from the name of the serie ([a46c3f0](https://github.com/RomRider/apexcharts-card/commit/a46c3f06982056f5349a0f4f31427b246401b407)), closes [#112](https://github.com/RomRider/apexcharts-card/issues/112)

## [1.8.0-dev.6](https://github.com/RomRider/apexcharts-card/compare/v1.8.0-dev.5...v1.8.0-dev.6) (2021-03-01)


### Bug Fixes

* header units for `radialBar` ([6883a8f](https://github.com/RomRider/apexcharts-card/commit/6883a8f1913ee9935b862eb28b75a6fe5229e2f5)), closes [#105](https://github.com/RomRider/apexcharts-card/issues/105)

## [1.8.0-dev.5](https://github.com/RomRider/apexcharts-card/compare/v1.8.0-dev.4...v1.8.0-dev.5) (2021-03-01)


### Features

* **group_by:** With `start_with_last`, each bucket will start with the last data from the previous bucket ([8669411](https://github.com/RomRider/apexcharts-card/commit/8669411142a320139b1bed6200e670d173a47bac))
* **span:** Add support for `isoWeek` ([7abc750](https://github.com/RomRider/apexcharts-card/commit/7abc75027600de2ee937ad07e510a78aa28125ed)), closes [#106](https://github.com/RomRider/apexcharts-card/issues/106)


### Bug Fixes

* **start_with_last:** `start_with_last` would sometimes throw ([f5aa2e3](https://github.com/RomRider/apexcharts-card/commit/f5aa2e36e1d792a5c73fb69a028ad5e71e9a0d68))
* bug introduced by 591add ([b9c9297](https://github.com/RomRider/apexcharts-card/commit/b9c929727182e2101fb3747e0e82982450ffd9f6))
* Optimize `extend_to_end` when used with `group_by` ([591add8](https://github.com/RomRider/apexcharts-card/commit/591add86317a288c8935daa2264ae831ca392d29))

## [1.8.0-dev.4](https://github.com/RomRider/apexcharts-card/compare/v1.8.0-dev.3...v1.8.0-dev.4) (2021-02-26)


### Features

* **brush:** Support for a timeframe selection chart ([#102](https://github.com/RomRider/apexcharts-card/issues/102)) ([c8dedf7](https://github.com/RomRider/apexcharts-card/commit/c8dedf7de96171e8332cdcc9269eccc70043eb1e))
* **header:** Standard header title home-assistant format using `standard_format` ([35c5391](https://github.com/RomRider/apexcharts-card/commit/35c5391c0425c1d195f2f35b885aa8689c02129d)), closes [#35](https://github.com/RomRider/apexcharts-card/issues/35)


### Bug Fixes

* Support for card-mod >= 3.0 ([8348119](https://github.com/RomRider/apexcharts-card/commit/8348119be517ad3cc90bbce1821d0e2d836fa2ed)), closes [#104](https://github.com/RomRider/apexcharts-card/issues/104)

## [1.8.0-dev.3](https://github.com/RomRider/apexcharts-card/compare/v1.8.0-dev.2...v1.8.0-dev.3) (2021-02-23)


### Bug Fixes

* Display non inverted numbers in legend/tooltip/datalabels when `invert: true` ([331fe04](https://github.com/RomRider/apexcharts-card/commit/331fe044f7c7cd1ed324c0be24a4469fcdfaaad1)), closes [#96](https://github.com/RomRider/apexcharts-card/issues/96)

## [1.8.0-dev.2](https://github.com/RomRider/apexcharts-card/compare/v1.8.0-dev.1...v1.8.0-dev.2) (2021-02-23)


### Features

* **series.show:** Display the value before/after the current time in the header ([2855403](https://github.com/RomRider/apexcharts-card/commit/2855403ee1c025326015793367f0ff3b34dc8827)), closes [#86](https://github.com/RomRider/apexcharts-card/issues/86)
* Bring back `hours_12` from the dead ([676bdb7](https://github.com/RomRider/apexcharts-card/commit/676bdb7f3b60a39dc4eeb4fa0a424f15648315db))

## [1.8.0-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.7.1...v1.8.0-dev.1) (2021-02-18)


### Features

* **extremas:** Display the time on top of your extremas ([#97](https://github.com/RomRider/apexcharts-card/issues/97)) ([d127b37](https://github.com/RomRider/apexcharts-card/commit/d127b376fb1c3931c5c9c95129347144eb5ea791))


### Bug Fixes

* **extremas:** Multi y-axis support ([#98](https://github.com/RomRider/apexcharts-card/issues/98)) ([5c7d742](https://github.com/RomRider/apexcharts-card/commit/5c7d7424e100b5a3327d94800e36f31e9931cfe8)), closes [#89](https://github.com/RomRider/apexcharts-card/issues/89)
* extremas was not working with `invert: true` ([4d06ef6](https://github.com/RomRider/apexcharts-card/commit/4d06ef68b72cd99777b18f6c7b7e0aa32cf32c1c)), closes [#96](https://github.com/RomRider/apexcharts-card/issues/96)

### [1.7.1](https://github.com/RomRider/apexcharts-card/compare/v1.7.0...v1.7.1) (2021-02-17)


### Bug Fixes

* Disable support for colors with alpha channel ([#91](https://github.com/RomRider/apexcharts-card/issues/91)) ([522363a](https://github.com/RomRider/apexcharts-card/commit/522363aaa681777f53d744330355f46d9fa5042a)), closes [#90](https://github.com/RomRider/apexcharts-card/issues/90)
* **color_threshold:** Sometimes it would break the card ([65b5419](https://github.com/RomRider/apexcharts-card/commit/65b54191a2bd7ce03aaae97835043c4901e72fc7))

### [1.7.1-dev.2](https://github.com/RomRider/apexcharts-card/compare/v1.7.1-dev.1...v1.7.1-dev.2) (2021-02-16)


### Bug Fixes

* Disable support for colors with alpha channel ([#91](https://github.com/RomRider/apexcharts-card/issues/91)) ([522363a](https://github.com/RomRider/apexcharts-card/commit/522363aaa681777f53d744330355f46d9fa5042a)), closes [#90](https://github.com/RomRider/apexcharts-card/issues/90)

### [1.7.1-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.7.0...v1.7.1-dev.1) (2021-02-16)


### Bug Fixes

* **color_threshold:** Sometimes it would break the card ([65b5419](https://github.com/RomRider/apexcharts-card/commit/65b54191a2bd7ce03aaae97835043c4901e72fc7))

## [1.7.0](https://github.com/RomRider/apexcharts-card/compare/v1.6.0...v1.7.0) (2021-02-16)


### Features

* **datalabels:** Option to display total when chart is stacked ([#75](https://github.com/RomRider/apexcharts-card/issues/75)) ([e1c5b01](https://github.com/RomRider/apexcharts-card/commit/e1c5b015bd753c2d2b5a33dd564f0b150d66f2d8)), closes [#73](https://github.com/RomRider/apexcharts-card/issues/73)
* **experimental:** Header color can now follow `color_threshold` ([#88](https://github.com/RomRider/apexcharts-card/issues/88)) ([074bfc3](https://github.com/RomRider/apexcharts-card/commit/074bfc30f1dc1ac88ba08edb4f749e0744d9a722)), closes [#78](https://github.com/RomRider/apexcharts-card/issues/78)
* **locale:** Inherit locale from Home-Assistant, deprecate `hours_12` ([#70](https://github.com/RomRider/apexcharts-card/issues/70)) ([af2d201](https://github.com/RomRider/apexcharts-card/commit/af2d2013f57540dc35471dad90b09b93f4b9dc4f)), closes [#68](https://github.com/RomRider/apexcharts-card/issues/68)
* **series.show:** Display your serie's extremas on the chart ([#85](https://github.com/RomRider/apexcharts-card/issues/85)) ([f64169a](https://github.com/RomRider/apexcharts-card/commit/f64169ad0583aa754370d09d3567e2ba4d0ec9c8))
* **series.show:** Option to show the raw data in the header ([#76](https://github.com/RomRider/apexcharts-card/issues/76)) ([87b56f5](https://github.com/RomRider/apexcharts-card/commit/87b56f576389964fcf08ec0968589d6dd89407b1)), closes [#69](https://github.com/RomRider/apexcharts-card/issues/69)
* **transform:** Provide the full state as `entity` to the function ([#77](https://github.com/RomRider/apexcharts-card/issues/77)) ([9919c10](https://github.com/RomRider/apexcharts-card/commit/9919c10543b70220f5c7e6dab972324e807c095c)), closes [#71](https://github.com/RomRider/apexcharts-card/issues/71)


### Bug Fixes

* **config_templates:** Was supposed to support a string ([f36d9b1](https://github.com/RomRider/apexcharts-card/commit/f36d9b17eb5e768e1850a5d20e12374739f0fa4e)), closes [#87](https://github.com/RomRider/apexcharts-card/issues/87)
* color with alpha would render area opaque ([100b6d4](https://github.com/RomRider/apexcharts-card/commit/100b6d4e72272127783c65b1132dbefb0b349f95))
* Support for `rgba` colors ([7ecfafd](https://github.com/RomRider/apexcharts-card/commit/7ecfafdbeca0813d8983c061a03d375c5378142b))
* truncate floats in total datalabels ([917a20a](https://github.com/RomRider/apexcharts-card/commit/917a20a47e1b25cf4367770e31399a177334d345)), closes [#73](https://github.com/RomRider/apexcharts-card/issues/73)
* Wrong labels in tooltip in some cases ([8f0aca1](https://github.com/RomRider/apexcharts-card/commit/8f0aca1832f98d034990d75f8f09b195869b788c))


### Documentation

* Better info about month and year as offset units ([c194f87](https://github.com/RomRider/apexcharts-card/commit/c194f87cf419371b779602a9cda7f1927bf55757)), closes [#65](https://github.com/RomRider/apexcharts-card/issues/65)
* **config_templates:** Fix wrong config example ([ea1fef4](https://github.com/RomRider/apexcharts-card/commit/ea1fef45736b11fa79a78ca1ac59e7c80c42b39a))
* Card is now available in HACS by default ([1200abd](https://github.com/RomRider/apexcharts-card/commit/1200abd7909fb6d522d69cf9eb8cdfdab25a0a59))

## [1.7.0-dev.4](https://github.com/RomRider/apexcharts-card/compare/v1.7.0-dev.3...v1.7.0-dev.4) (2021-02-15)


### Features

* **experimental:** Header color can now follow `color_threshold` ([#88](https://github.com/RomRider/apexcharts-card/issues/88)) ([074bfc3](https://github.com/RomRider/apexcharts-card/commit/074bfc30f1dc1ac88ba08edb4f749e0744d9a722)), closes [#78](https://github.com/RomRider/apexcharts-card/issues/78)


### Bug Fixes

* **config_templates:** Was supposed to support a string ([f36d9b1](https://github.com/RomRider/apexcharts-card/commit/f36d9b17eb5e768e1850a5d20e12374739f0fa4e)), closes [#87](https://github.com/RomRider/apexcharts-card/issues/87)


### Documentation

* Better info about month and year as offset units ([c194f87](https://github.com/RomRider/apexcharts-card/commit/c194f87cf419371b779602a9cda7f1927bf55757)), closes [#65](https://github.com/RomRider/apexcharts-card/issues/65)

## [1.7.0-dev.3](https://github.com/RomRider/apexcharts-card/compare/v1.7.0-dev.2...v1.7.0-dev.3) (2021-02-15)


### Features

* **series.show:** Display your serie's extremas on the chart ([#85](https://github.com/RomRider/apexcharts-card/issues/85)) ([f64169a](https://github.com/RomRider/apexcharts-card/commit/f64169ad0583aa754370d09d3567e2ba4d0ec9c8))


### Bug Fixes

* color with alpha would render area opaque ([100b6d4](https://github.com/RomRider/apexcharts-card/commit/100b6d4e72272127783c65b1132dbefb0b349f95))
* Support for `rgba` colors ([7ecfafd](https://github.com/RomRider/apexcharts-card/commit/7ecfafdbeca0813d8983c061a03d375c5378142b))
* truncate floats in total datalabels ([917a20a](https://github.com/RomRider/apexcharts-card/commit/917a20a47e1b25cf4367770e31399a177334d345)), closes [#73](https://github.com/RomRider/apexcharts-card/issues/73)

## [1.7.0-dev.2](https://github.com/RomRider/apexcharts-card/compare/v1.7.0-dev.1...v1.7.0-dev.2) (2021-02-10)


### Features

* **series.show:** Option to show the raw data in the header ([#76](https://github.com/RomRider/apexcharts-card/issues/76)) ([87b56f5](https://github.com/RomRider/apexcharts-card/commit/87b56f576389964fcf08ec0968589d6dd89407b1)), closes [#69](https://github.com/RomRider/apexcharts-card/issues/69)
* **transform:** Provide the full state as `entity` to the function ([#77](https://github.com/RomRider/apexcharts-card/issues/77)) ([9919c10](https://github.com/RomRider/apexcharts-card/commit/9919c10543b70220f5c7e6dab972324e807c095c)), closes [#71](https://github.com/RomRider/apexcharts-card/issues/71)


### Bug Fixes

* Wrong labels in tooltip in some cases ([8f0aca1](https://github.com/RomRider/apexcharts-card/commit/8f0aca1832f98d034990d75f8f09b195869b788c))

## [1.7.0-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.6.0...v1.7.0-dev.1) (2021-02-10)


### Features

* **datalabels:** Option to display total when chart is stacked ([#75](https://github.com/RomRider/apexcharts-card/issues/75)) ([e1c5b01](https://github.com/RomRider/apexcharts-card/commit/e1c5b015bd753c2d2b5a33dd564f0b150d66f2d8)), closes [#73](https://github.com/RomRider/apexcharts-card/issues/73)
* **locale:** Inherit locale from Home-Assistant, deprecate `hours_12` ([#70](https://github.com/RomRider/apexcharts-card/issues/70)) ([af2d201](https://github.com/RomRider/apexcharts-card/commit/af2d2013f57540dc35471dad90b09b93f4b9dc4f)), closes [#68](https://github.com/RomRider/apexcharts-card/issues/68)


### Documentation

* **config_templates:** Fix wrong config example ([ea1fef4](https://github.com/RomRider/apexcharts-card/commit/ea1fef45736b11fa79a78ca1ac59e7c80c42b39a))
* Card is now available in HACS by default ([1200abd](https://github.com/RomRider/apexcharts-card/commit/1200abd7909fb6d522d69cf9eb8cdfdab25a0a59))

## [1.6.0](https://github.com/RomRider/apexcharts-card/compare/v1.5.0...v1.6.0) (2021-02-08)


### Features

* **config_tpl:** Create a config template and use it everywhere with `config_templates`, apply the same config to every series with `all_series_config` and add `color_list` to define your color list in one shot ([#64](https://github.com/RomRider/apexcharts-card/issues/64)) ([17004a3](https://github.com/RomRider/apexcharts-card/commit/17004a30b77733e5b09ebe7b4bbb4b7d3b265688))
* **experimental:** `hidden_by_default` to toggle series on load ([#62](https://github.com/RomRider/apexcharts-card/issues/62)) ([63717b7](https://github.com/RomRider/apexcharts-card/commit/63717b7ae9648debdb1d11a17ddf61f95f7225d4)), closes [#60](https://github.com/RomRider/apexcharts-card/issues/60)
* **series:** Define the `opacity` of the line or area ([8dfb3fd](https://github.com/RomRider/apexcharts-card/commit/8dfb3fd8839d7f93438b2273701bacd916d405c0)), closes [#57](https://github.com/RomRider/apexcharts-card/issues/57)
* add stroke_width and experimental color_threshold/disable_config_validation ([fcdfa88](https://github.com/RomRider/apexcharts-card/commit/fcdfa88fc357b64d7d958cfbc67695f58b53c69c)), closes [#58](https://github.com/RomRider/apexcharts-card/issues/58)


### Bug Fixes

* **color_threshold:** opacity for color_threshold ([5a325f4](https://github.com/RomRider/apexcharts-card/commit/5a325f4507b165564f41fb2d86095ca6175b37dc))
* **func:** median was sometimes wrong ([c36dda7](https://github.com/RomRider/apexcharts-card/commit/c36dda7b6121df9bcd924f5e5b5c9e543930e896))

## [1.6.0-dev.2](https://github.com/RomRider/apexcharts-card/compare/v1.6.0-dev.1...v1.6.0-dev.2) (2021-02-08)


### Features

* **config_tpl:** Create a config template and use it everywhere with `config_templates`, apply the same config to every series with `all_series_config` and add `color_list` to define your color list in one shot ([#64](https://github.com/RomRider/apexcharts-card/issues/64)) ([17004a3](https://github.com/RomRider/apexcharts-card/commit/17004a30b77733e5b09ebe7b4bbb4b7d3b265688))
* **experimental:** `hidden_by_default` to toggle series on load ([#62](https://github.com/RomRider/apexcharts-card/issues/62)) ([63717b7](https://github.com/RomRider/apexcharts-card/commit/63717b7ae9648debdb1d11a17ddf61f95f7225d4)), closes [#60](https://github.com/RomRider/apexcharts-card/issues/60)

## [1.6.0-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.5.0...v1.6.0-dev.1) (2021-02-07)


### Features

* **series:** Define the `opacity` of the line or area ([8dfb3fd](https://github.com/RomRider/apexcharts-card/commit/8dfb3fd8839d7f93438b2273701bacd916d405c0)), closes [#57](https://github.com/RomRider/apexcharts-card/issues/57)
* add stroke_width and experimental color_threshold/disable_config_validation ([fcdfa88](https://github.com/RomRider/apexcharts-card/commit/fcdfa88fc357b64d7d958cfbc67695f58b53c69c)), closes [#58](https://github.com/RomRider/apexcharts-card/issues/58)


### Bug Fixes

* **color_threshold:** opacity for color_threshold ([5a325f4](https://github.com/RomRider/apexcharts-card/commit/5a325f4507b165564f41fb2d86095ca6175b37dc))
* **func:** median was sometimes wrong ([c36dda7](https://github.com/RomRider/apexcharts-card/commit/c36dda7b6121df9bcd924f5e5b5c9e543930e896))

## [1.5.0](https://github.com/RomRider/apexcharts-card/compare/v1.4.0...v1.5.0) (2021-02-04)


### Features

* **series.show:** Show/hide dataLabels per serie ([9e28db3](https://github.com/RomRider/apexcharts-card/commit/9e28db349bff165722ba245e336e0ec8d0a718ab))
* Support for 12-hour format ([#55](https://github.com/RomRider/apexcharts-card/issues/55)) ([f38a18e](https://github.com/RomRider/apexcharts-card/commit/f38a18eb1e0a3aedb04c78577e6207c1eb9fb0f6)), closes [#48](https://github.com/RomRider/apexcharts-card/issues/48) [#53](https://github.com/RomRider/apexcharts-card/issues/53)
* **now:** Add a marker at the current time on the chart ([9b6b83d](https://github.com/RomRider/apexcharts-card/commit/9b6b83db64e8ec80ceaf3f929f3716b3fe5943b1)), closes [#44](https://github.com/RomRider/apexcharts-card/issues/44)
* **series:** `transform` the data the way you want ([#45](https://github.com/RomRider/apexcharts-card/issues/45)) ([1cb6bb5](https://github.com/RomRider/apexcharts-card/commit/1cb6bb5d0c5abbe73a4e5f0ded426cc123af515b))
* **series:** New `fill_raw` option to fill missing data in raw history ([e2433b6](https://github.com/RomRider/apexcharts-card/commit/e2433b679aad6efdb38137970d6acbfa2d3bc75f))


### Bug Fixes

* dataLabels would not follow `float_precision` ([cf9b63a](https://github.com/RomRider/apexcharts-card/commit/cf9b63a2a27aca63d7188f8eaf371f4c6b343191)), closes [#54](https://github.com/RomRider/apexcharts-card/issues/54)
* Float were not displayed in non-timeline charts ([e67d2d7](https://github.com/RomRider/apexcharts-card/commit/e67d2d7cdf2041c41e7c26965074c4037cfe46aa)), closes [#42](https://github.com/RomRider/apexcharts-card/issues/42)


### Documentation

* Fix HACS doc (not yet available by default) ([53fece2](https://github.com/RomRider/apexcharts-card/commit/53fece2d2e45ba80e90ed3f181021de5d1b05550))
* Fix typo in doc ([89ed3c5](https://github.com/RomRider/apexcharts-card/commit/89ed3c530ed296765dcbe65f856df16a57cc9db5))
* Missing link to the `now` section ([9747257](https://github.com/RomRider/apexcharts-card/commit/9747257018cb60359afc28eeb2c33f3f544f341f))

## [1.5.0-dev.4](https://github.com/RomRider/apexcharts-card/compare/v1.5.0-dev.3...v1.5.0-dev.4) (2021-02-04)


### Features

* Support for 12-hour format ([#55](https://github.com/RomRider/apexcharts-card/issues/55)) ([f38a18e](https://github.com/RomRider/apexcharts-card/commit/f38a18eb1e0a3aedb04c78577e6207c1eb9fb0f6)), closes [#48](https://github.com/RomRider/apexcharts-card/issues/48) [#53](https://github.com/RomRider/apexcharts-card/issues/53)


### Bug Fixes

* dataLabels would not follow `float_precision` ([cf9b63a](https://github.com/RomRider/apexcharts-card/commit/cf9b63a2a27aca63d7188f8eaf371f4c6b343191)), closes [#54](https://github.com/RomRider/apexcharts-card/issues/54)


### Documentation

* Missing link to the `now` section ([9747257](https://github.com/RomRider/apexcharts-card/commit/9747257018cb60359afc28eeb2c33f3f544f341f))

## [1.5.0-dev.3](https://github.com/RomRider/apexcharts-card/compare/v1.5.0-dev.2...v1.5.0-dev.3) (2021-02-03)


### Features

* **now:** Add a marker at the current time on the chart ([9b6b83d](https://github.com/RomRider/apexcharts-card/commit/9b6b83db64e8ec80ceaf3f929f3716b3fe5943b1)), closes [#44](https://github.com/RomRider/apexcharts-card/issues/44)
* **series:** `transform` the data the way you want ([#45](https://github.com/RomRider/apexcharts-card/issues/45)) ([1cb6bb5](https://github.com/RomRider/apexcharts-card/commit/1cb6bb5d0c5abbe73a4e5f0ded426cc123af515b))


### Documentation

* Fix typo in doc ([89ed3c5](https://github.com/RomRider/apexcharts-card/commit/89ed3c530ed296765dcbe65f856df16a57cc9db5))

## [1.5.0-dev.2](https://github.com/RomRider/apexcharts-card/compare/v1.5.0-dev.1...v1.5.0-dev.2) (2021-02-03)


### Bug Fixes

* Float were not displayed in non-timeline charts ([e67d2d7](https://github.com/RomRider/apexcharts-card/commit/e67d2d7cdf2041c41e7c26965074c4037cfe46aa)), closes [#42](https://github.com/RomRider/apexcharts-card/issues/42)

## [1.5.0-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.4.0...v1.5.0-dev.1) (2021-02-03)


### Features

* **series:** New `fill_raw` option to fill missing data in raw history ([e2433b6](https://github.com/RomRider/apexcharts-card/commit/e2433b679aad6efdb38137970d6acbfa2d3bc75f))

## [1.4.0](https://github.com/RomRider/apexcharts-card/compare/v1.3.0...v1.4.0) (2021-02-02)


### Features

* **series:** Show/Hide a specific serie from the header or the graph ([#36](https://github.com/RomRider/apexcharts-card/issues/36)) ([95c0433](https://github.com/RomRider/apexcharts-card/commit/95c0433833c197d32914ed11260b4dd08885d9f4))
* Support for auto-entities ([060e4c0](https://github.com/RomRider/apexcharts-card/commit/060e4c0f7cdfebb72055d83dada4129a0f699f3c))
* **editor:** Preview in the GUI card selector ([d4cd7a3](https://github.com/RomRider/apexcharts-card/commit/d4cd7a3a28ab9d29300772dbe22331857a3a1efc))
* **graph:** New chart types `scatter`, `donut`, `pie` and `radialBar` ([#24](https://github.com/RomRider/apexcharts-card/issues/24)) ([a0e4f85](https://github.com/RomRider/apexcharts-card/commit/a0e4f8536593dc6f67f7439d77be367af74de736))
* **group_by:** Add new `diff` function ([57fd6a6](https://github.com/RomRider/apexcharts-card/commit/57fd6a640aaee223adaa174ad5d1fb82f496a878))
* **series:** Retrieve an attribute of your entity instead of the state ([#32](https://github.com/RomRider/apexcharts-card/issues/32)) ([b76bf16](https://github.com/RomRider/apexcharts-card/commit/b76bf16e9f3d4dc8c28767d552139de3aa033fa7)), closes [#29](https://github.com/RomRider/apexcharts-card/issues/29)


### Bug Fixes

* `group_by` was extending values into the future ([2cb79d2](https://github.com/RomRider/apexcharts-card/commit/2cb79d2bc9f341fff1f03a61c334fd9212e2e4c7))
* Graph stopped updating following ddf6ca9 ([bc54729](https://github.com/RomRider/apexcharts-card/commit/bc547290301e1a5b09725589eaf95a640bdb5752))
* Sometimes card would stay in warning mode ([ddf6ca9](https://github.com/RomRider/apexcharts-card/commit/ddf6ca9105062a8591ba1e9ab702abb01e689592))
* Tooltip should not be in a fixed position ([1762049](https://github.com/RomRider/apexcharts-card/commit/176204901d501bbcee8b328a003770df8d752587))
* **func:** Filter `null` values in `diff` ([cfe736c](https://github.com/RomRider/apexcharts-card/commit/cfe736ccf6ef071b7dfe4ae90804a919c12cb984))
* **header:** Hide unit when `as_duration` is used ([5686931](https://github.com/RomRider/apexcharts-card/commit/56869316476d7d64abb6045e1d40e854300c0836))
* **header:** State was sometimes multi-line ([4187104](https://github.com/RomRider/apexcharts-card/commit/4187104a04bfb2acbf600abfb84bf9bd264d7ccb))


### Documentation

* Add an example to change the line thickness ([fd4a495](https://github.com/RomRider/apexcharts-card/commit/fd4a49542ea2fc7ebee10969c73bcbe26c73b68a))
* Add more example ([ffaa5df](https://github.com/RomRider/apexcharts-card/commit/ffaa5df44fb009b881ba6af8d4d73ec9e7562c26))
* Fix error `data_generator` example ([6d1c7a0](https://github.com/RomRider/apexcharts-card/commit/6d1c7a0d53a74a081b4900f1aa5c7c26b8159945)), closes [#34](https://github.com/RomRider/apexcharts-card/issues/34)
* Fix some typos ([3df6aed](https://github.com/RomRider/apexcharts-card/commit/3df6aed4769b8b0b927f961083f7aa16521ddf58))
* Missing `title` documentation in the header section ([ff7f35b](https://github.com/RomRider/apexcharts-card/commit/ff7f35b0b341305600bd0ac9baa86cfec737d20f))

## [1.4.0-dev.6](https://github.com/RomRider/apexcharts-card/compare/v1.4.0-dev.5...v1.4.0-dev.6) (2021-02-02)


### Bug Fixes

* `group_by` was extending values into the future ([2cb79d2](https://github.com/RomRider/apexcharts-card/commit/2cb79d2bc9f341fff1f03a61c334fd9212e2e4c7))
* Tooltip should not be in a fixed position ([1762049](https://github.com/RomRider/apexcharts-card/commit/176204901d501bbcee8b328a003770df8d752587))

## [1.4.0-dev.5](https://github.com/RomRider/apexcharts-card/compare/v1.4.0-dev.4...v1.4.0-dev.5) (2021-02-01)


### Features

* **series:** Show/Hide a specific serie from the header or the graph ([#36](https://github.com/RomRider/apexcharts-card/issues/36)) ([95c0433](https://github.com/RomRider/apexcharts-card/commit/95c0433833c197d32914ed11260b4dd08885d9f4))


### Bug Fixes

* Graph stopped updating following ddf6ca9 ([bc54729](https://github.com/RomRider/apexcharts-card/commit/bc547290301e1a5b09725589eaf95a640bdb5752))
* Sometimes card would stay in warning mode ([ddf6ca9](https://github.com/RomRider/apexcharts-card/commit/ddf6ca9105062a8591ba1e9ab702abb01e689592))


### Documentation

* Fix error `data_generator` example ([6d1c7a0](https://github.com/RomRider/apexcharts-card/commit/6d1c7a0d53a74a081b4900f1aa5c7c26b8159945)), closes [#34](https://github.com/RomRider/apexcharts-card/issues/34)

## [1.4.0-dev.4](https://github.com/RomRider/apexcharts-card/compare/v1.4.0-dev.3...v1.4.0-dev.4) (2021-02-01)


### Features

* Support for auto-entities ([060e4c0](https://github.com/RomRider/apexcharts-card/commit/060e4c0f7cdfebb72055d83dada4129a0f699f3c))
* **series:** Retrieve an attribute of your entity instead of the state ([#32](https://github.com/RomRider/apexcharts-card/issues/32)) ([b76bf16](https://github.com/RomRider/apexcharts-card/commit/b76bf16e9f3d4dc8c28767d552139de3aa033fa7)), closes [#29](https://github.com/RomRider/apexcharts-card/issues/29)


### Documentation

* Add more example ([ffaa5df](https://github.com/RomRider/apexcharts-card/commit/ffaa5df44fb009b881ba6af8d4d73ec9e7562c26))
* Fix some typos ([3df6aed](https://github.com/RomRider/apexcharts-card/commit/3df6aed4769b8b0b927f961083f7aa16521ddf58))

## [1.4.0-dev.3](https://github.com/RomRider/apexcharts-card/compare/v1.4.0-dev.2...v1.4.0-dev.3) (2021-01-31)


### Bug Fixes

* **func:** Filter `null` values in `diff` ([cfe736c](https://github.com/RomRider/apexcharts-card/commit/cfe736ccf6ef071b7dfe4ae90804a919c12cb984))

## [1.4.0-dev.2](https://github.com/RomRider/apexcharts-card/compare/v1.4.0-dev.1...v1.4.0-dev.2) (2021-01-31)


### Features

* **editor:** Preview in the GUI card selector ([d4cd7a3](https://github.com/RomRider/apexcharts-card/commit/d4cd7a3a28ab9d29300772dbe22331857a3a1efc))
* **group_by:** Add new `diff` function ([57fd6a6](https://github.com/RomRider/apexcharts-card/commit/57fd6a640aaee223adaa174ad5d1fb82f496a878))

## [1.4.0-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.3.1-dev.1...v1.4.0-dev.1) (2021-01-30)


### Features

* **graph:** New chart types `scatter`, `donut`, `pie` and `radialBar` ([#24](https://github.com/RomRider/apexcharts-card/issues/24)) ([a0e4f85](https://github.com/RomRider/apexcharts-card/commit/a0e4f8536593dc6f67f7439d77be367af74de736))


### Documentation

* Add an example to change the line thickness ([fd4a495](https://github.com/RomRider/apexcharts-card/commit/fd4a49542ea2fc7ebee10969c73bcbe26c73b68a))
* Missing `title` documentation in the header section ([ff7f35b](https://github.com/RomRider/apexcharts-card/commit/ff7f35b0b341305600bd0ac9baa86cfec737d20f))

### [1.3.1-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.3.0...v1.3.1-dev.1) (2021-01-30)


### Bug Fixes

* **header:** Hide unit when `as_duration` is used ([5686931](https://github.com/RomRider/apexcharts-card/commit/56869316476d7d64abb6045e1d40e854300c0836))
* **header:** State was sometimes multi-line ([4187104](https://github.com/RomRider/apexcharts-card/commit/4187104a04bfb2acbf600abfb84bf9bd264d7ccb))

## [1.3.0](https://github.com/RomRider/apexcharts-card/compare/v1.2.0...v1.3.0) (2021-01-30)


### Features

* **series:** Display values as a duration ([#21](https://github.com/RomRider/apexcharts-card/issues/21)) ([227f0ea](https://github.com/RomRider/apexcharts-card/commit/227f0ea0a4457b0aa7a26fd032b6cb9e28cb1c2b))
* **series:** Hide the value of a serie in the legend ([#22](https://github.com/RomRider/apexcharts-card/issues/22)) ([1e8f748](https://github.com/RomRider/apexcharts-card/commit/1e8f748594f36ed3bbacd4305f9a5233aecbb029)), closes [#20](https://github.com/RomRider/apexcharts-card/issues/20)
* **series.offset:** Compare data from another timeframe with the current timeframe ([#19](https://github.com/RomRider/apexcharts-card/issues/19)) ([af8ba81](https://github.com/RomRider/apexcharts-card/commit/af8ba8156452054c38b4b65bb843bb16fbfdf6bd)), closes [#18](https://github.com/RomRider/apexcharts-card/issues/18)


### Bug Fixes

* **config:** `style` was not a valid config option (card-mod/picture-element) ([0a38778](https://github.com/RomRider/apexcharts-card/commit/0a3877858c9187e7356ca4cdd2543c6f0865db99)), closes [#15](https://github.com/RomRider/apexcharts-card/issues/15)
* **header:** Unit would sometimes be on a new line ([92fad1b](https://github.com/RomRider/apexcharts-card/commit/92fad1b1a39dda89f264e690fc15c7ce394d6105))
* **series.offset:** Fix bug introduced by [#19](https://github.com/RomRider/apexcharts-card/issues/19) ([f5c0d57](https://github.com/RomRider/apexcharts-card/commit/f5c0d57f17c2e799d2890b78b12b9a7dd685703f)), closes [#18](https://github.com/RomRider/apexcharts-card/issues/18)
* **style:** Better default styling of toolbar ([4d0ef1c](https://github.com/RomRider/apexcharts-card/commit/4d0ef1c6b1c22f6c9a0e84244062dd4361ea7cca)), closes [#16](https://github.com/RomRider/apexcharts-card/issues/16)

## [1.3.0-dev.3](https://github.com/RomRider/apexcharts-card/compare/v1.3.0-dev.2...v1.3.0-dev.3) (2021-01-30)


### Features

* **series:** Display values as a duration ([#21](https://github.com/RomRider/apexcharts-card/issues/21)) ([227f0ea](https://github.com/RomRider/apexcharts-card/commit/227f0ea0a4457b0aa7a26fd032b6cb9e28cb1c2b))
* **series:** Hide the value of a serie in the legend ([#22](https://github.com/RomRider/apexcharts-card/issues/22)) ([1e8f748](https://github.com/RomRider/apexcharts-card/commit/1e8f748594f36ed3bbacd4305f9a5233aecbb029)), closes [#20](https://github.com/RomRider/apexcharts-card/issues/20)


### Bug Fixes

* **header:** Unit would sometimes be on a new line ([92fad1b](https://github.com/RomRider/apexcharts-card/commit/92fad1b1a39dda89f264e690fc15c7ce394d6105))

## [1.3.0-dev.2](https://github.com/RomRider/apexcharts-card/compare/v1.3.0-dev.1...v1.3.0-dev.2) (2021-01-29)


### Bug Fixes

* **series.offset:** Fix bug introduced by [#19](https://github.com/RomRider/apexcharts-card/issues/19) ([f5c0d57](https://github.com/RomRider/apexcharts-card/commit/f5c0d57f17c2e799d2890b78b12b9a7dd685703f)), closes [#18](https://github.com/RomRider/apexcharts-card/issues/18)

## [1.3.0-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.2.1-dev.1...v1.3.0-dev.1) (2021-01-29)


### Features

* **series.offset:** Compare data from another timeframe with the current timeframe ([#19](https://github.com/RomRider/apexcharts-card/issues/19)) ([af8ba81](https://github.com/RomRider/apexcharts-card/commit/af8ba8156452054c38b4b65bb843bb16fbfdf6bd)), closes [#18](https://github.com/RomRider/apexcharts-card/issues/18)

### [1.2.1-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.2.0...v1.2.1-dev.1) (2021-01-29)


### Bug Fixes

* **config:** `style` was not a valid config option (card-mod/picture-element) ([0a38778](https://github.com/RomRider/apexcharts-card/commit/0a3877858c9187e7356ca4cdd2543c6f0865db99)), closes [#15](https://github.com/RomRider/apexcharts-card/issues/15)
* **style:** Better default styling of toolbar ([4d0ef1c](https://github.com/RomRider/apexcharts-card/commit/4d0ef1c6b1c22f6c9a0e84244062dd4361ea7cca)), closes [#16](https://github.com/RomRider/apexcharts-card/issues/16)

## [1.2.0](https://github.com/RomRider/apexcharts-card/compare/v1.1.0...v1.2.0) (2021-01-28)


### Features

* Define your own float precision for legend, tooltip and Y axis ([7b0f30f](https://github.com/RomRider/apexcharts-card/commit/7b0f30f7456ecf6ac7d2dab6b80e8533029bc316))
* **cache:** Invalidate cache on every new card version ([#12](https://github.com/RomRider/apexcharts-card/issues/12)) ([b1799d9](https://github.com/RomRider/apexcharts-card/commit/b1799d96af2f7d1e5efb6fed6c0a2d8686164386))
* **data_generator:** Build your own data based on the last state and attributes of your entity ([#14](https://github.com/RomRider/apexcharts-card/issues/14)) ([18284b5](https://github.com/RomRider/apexcharts-card/commit/18284b5d6d6b8ec4598f02926ed6b3cae6fcd2f4)), closes [#6](https://github.com/RomRider/apexcharts-card/issues/6)
* **invert:** Negates/Inverts the data for a serie ([#13](https://github.com/RomRider/apexcharts-card/issues/13)) ([ab793c5](https://github.com/RomRider/apexcharts-card/commit/ab793c5073902f7a88b6aa18c133d43a0afdcf4e))
* **span:** Add `end` as an option to end the graph at the end of the day, minute, etc... ([#11](https://github.com/RomRider/apexcharts-card/issues/11)) ([1d0aca8](https://github.com/RomRider/apexcharts-card/commit/1d0aca8c11eb602385c6a855ddc52b2f2c2b8367))
* **span:** Display the graph from the start of the hour, day, month,… with an offset or not ([#10](https://github.com/RomRider/apexcharts-card/issues/10)) ([bb6e88c](https://github.com/RomRider/apexcharts-card/commit/bb6e88c6766262b96d7b66414db26d6f9f83b1c8))


### Bug Fixes

* **xasis:** Better handling of graph end time if everything is `column` and `group_by` is enabled ([b5b85a6](https://github.com/RomRider/apexcharts-card/commit/b5b85a63140ddef6810abbdb3060b8f9f2f26980))
* **yaxis:** apex_config.yaxis was not taken into account properly ([ce04230](https://github.com/RomRider/apexcharts-card/commit/ce04230acb84dc10cdfe754dde0e642e8911c577))
* Sometimes the graph was empty when changing tabs ([9232044](https://github.com/RomRider/apexcharts-card/commit/923204499466045f5245b90e5c189309ba403533))
* **legend:** undefined was displayed for a hidden serie ([352c016](https://github.com/RomRider/apexcharts-card/commit/352c016d2606dd9c75ec1b2bc3c1a265b1f24fef))
* Get rid of the initial load delay ([69f151b](https://github.com/RomRider/apexcharts-card/commit/69f151b7e603ba47574dc7af33c3030f38e9b59c))
* **colorize_states:** Parameter was not applied ([28bb2e2](https://github.com/RomRider/apexcharts-card/commit/28bb2e268c6b3eacde6e3f397bc57724fc13c174))
* **datalabels:** Truncate floats to 1 digit after the decimal point ([f5f744f](https://github.com/RomRider/apexcharts-card/commit/f5f744f88e8c7a7b67971b884ef6f805070da21b))

## [1.2.0-dev.6](https://github.com/RomRider/apexcharts-card/compare/v1.2.0-dev.5...v1.2.0-dev.6) (2021-01-28)


### Features

* Define your own float precision for legend, tooltip and Y axis ([7b0f30f](https://github.com/RomRider/apexcharts-card/commit/7b0f30f7456ecf6ac7d2dab6b80e8533029bc316))


### Bug Fixes

* **xasis:** Better handling of graph end time if everything is `column` and `group_by` is enabled ([b5b85a6](https://github.com/RomRider/apexcharts-card/commit/b5b85a63140ddef6810abbdb3060b8f9f2f26980))

## [1.2.0-dev.5](https://github.com/RomRider/apexcharts-card/compare/v1.2.0-dev.4...v1.2.0-dev.5) (2021-01-27)


### Bug Fixes

* **yaxis:** apex_config.yaxis was not taken into account properly ([ce04230](https://github.com/RomRider/apexcharts-card/commit/ce04230acb84dc10cdfe754dde0e642e8911c577))
* Sometimes the graph was empty when changing tabs ([9232044](https://github.com/RomRider/apexcharts-card/commit/923204499466045f5245b90e5c189309ba403533))

## [1.2.0-dev.4](https://github.com/RomRider/apexcharts-card/compare/v1.2.0-dev.3...v1.2.0-dev.4) (2021-01-27)


### Features

* **data_generator:** Build your own data based on the last state and attributes of your entity ([#14](https://github.com/RomRider/apexcharts-card/issues/14)) ([18284b5](https://github.com/RomRider/apexcharts-card/commit/18284b5d6d6b8ec4598f02926ed6b3cae6fcd2f4)), closes [#6](https://github.com/RomRider/apexcharts-card/issues/6)


### Bug Fixes

* **legend:** undefined was displayed for a hidden serie ([352c016](https://github.com/RomRider/apexcharts-card/commit/352c016d2606dd9c75ec1b2bc3c1a265b1f24fef))
* Get rid of the initial load delay ([69f151b](https://github.com/RomRider/apexcharts-card/commit/69f151b7e603ba47574dc7af33c3030f38e9b59c))

## [1.2.0-dev.3](https://github.com/RomRider/apexcharts-card/compare/v1.2.0-dev.2...v1.2.0-dev.3) (2021-01-27)


### Features

* **invert:** Negates/Inverts the data for a serie ([#13](https://github.com/RomRider/apexcharts-card/issues/13)) ([ab793c5](https://github.com/RomRider/apexcharts-card/commit/ab793c5073902f7a88b6aa18c133d43a0afdcf4e))

## [1.2.0-dev.2](https://github.com/RomRider/apexcharts-card/compare/v1.2.0-dev.1...v1.2.0-dev.2) (2021-01-27)


### Features

* **cache:** Invalidate cache on every new card version ([#12](https://github.com/RomRider/apexcharts-card/issues/12)) ([b1799d9](https://github.com/RomRider/apexcharts-card/commit/b1799d96af2f7d1e5efb6fed6c0a2d8686164386))
* **span:** Add `end` as an option to end the graph at the end of the day, minute, etc... ([#11](https://github.com/RomRider/apexcharts-card/issues/11)) ([1d0aca8](https://github.com/RomRider/apexcharts-card/commit/1d0aca8c11eb602385c6a855ddc52b2f2c2b8367))


### Bug Fixes

* **colorize_states:** Parameter was not applied ([28bb2e2](https://github.com/RomRider/apexcharts-card/commit/28bb2e268c6b3eacde6e3f397bc57724fc13c174))
* **datalabels:** Truncate floats to 1 digit after the decimal point ([f5f744f](https://github.com/RomRider/apexcharts-card/commit/f5f744f88e8c7a7b67971b884ef6f805070da21b))

## [1.2.0-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.1.0...v1.2.0-dev.1) (2021-01-27)


### Features

* **span:** Display the graph from the start of the hour, day, month,… with an offset or not ([#10](https://github.com/RomRider/apexcharts-card/issues/10)) ([bb6e88c](https://github.com/RomRider/apexcharts-card/commit/bb6e88c6766262b96d7b66414db26d6f9f83b1c8))

## [1.1.0](https://github.com/RomRider/apexcharts-card/compare/v1.0.2...v1.1.0) (2021-01-26)


### ⚠ BREAKING CHANGES

* Replace `hours_to_show` with `graph_span`. Takes a time string instead of a number of hours.

### Features

* Replace `hours_to_show` with `graph_span`. Takes a time string instead of a number of hours. ([e7ed408](https://github.com/RomRider/apexcharts-card/commit/e7ed40892e8e041ffdb62a6efc9fc2050b715b73))
* **color:** Define your own `color` option for each `serie` ([#7](https://github.com/RomRider/apexcharts-card/issues/7)) ([3a15db2](https://github.com/RomRider/apexcharts-card/commit/3a15db2b79eb0377b244387e8895eb871e2e35d2)), closes [#4](https://github.com/RomRider/apexcharts-card/issues/4)
* **header:** More header options and title support ([#8](https://github.com/RomRider/apexcharts-card/issues/8)) ([2cbd769](https://github.com/RomRider/apexcharts-card/commit/2cbd769f9229b5c49d32a1aa42b0cc5ccaff914d)), closes [#5](https://github.com/RomRider/apexcharts-card/issues/5)
* Add `update_interval` config option ([357db9a](https://github.com/RomRider/apexcharts-card/commit/357db9a60cf7e1e41fca742f481222f293490ae4)), closes [#2](https://github.com/RomRider/apexcharts-card/issues/2)


### Bug Fixes

* **tooltip:** Values where following the selected point ([0145ca2](https://github.com/RomRider/apexcharts-card/commit/0145ca2c455cf263bf6ab7a983300c8fb4ea6fb9))
* Error was not displayed if duration couldn't be parsed ([2e2212f](https://github.com/RomRider/apexcharts-card/commit/2e2212f54d57cda08fc91c7c767d4e032e680db5))
* Name and units displayed ([fe5526b](https://github.com/RomRider/apexcharts-card/commit/fe5526b976e394d50c066588faaebd423b8ec966))


### Documentation

* Add examples and fix documentation ([c71b76a](https://github.com/RomRider/apexcharts-card/commit/c71b76ae5e9352cbab8b247a3908dbfded1ba7e6))
* Fix typos and broken links ([7789b8f](https://github.com/RomRider/apexcharts-card/commit/7789b8fd76b9c4f0139577090dfd8b4a0e88ce47))


### Chores

* **changelog:** Add doc and chores sections ([58d7f5f](https://github.com/RomRider/apexcharts-card/commit/58d7f5f37842525a7b61d017feef2cadafdf56bd))
* **release:** 1.1.0-dev.1 [skip ci] ([e15f7b9](https://github.com/RomRider/apexcharts-card/commit/e15f7b94a6ca366354ee516a95123d9e8ef3db62)), closes [#2](https://github.com/RomRider/apexcharts-card/issues/2)
* **release:** 1.1.0-dev.2 [skip ci] ([f01afd7](https://github.com/RomRider/apexcharts-card/commit/f01afd77a0e1dde79869f23225c44b49027a8a37)), closes [#4](https://github.com/RomRider/apexcharts-card/issues/4) [#5](https://github.com/RomRider/apexcharts-card/issues/5)

## [1.1.0-dev.2](https://github.com/RomRider/apexcharts-card/compare/v1.1.0-dev.1...v1.1.0-dev.2) (2021-01-26)


### ⚠ BREAKING CHANGES

* Replace `hours_to_show` with `graph_span`. Takes a time string instead of a number of hours.

### Features

* Replace `hours_to_show` with `graph_span`. Takes a time string instead of a number of hours. ([e7ed408](https://github.com/RomRider/apexcharts-card/commit/e7ed40892e8e041ffdb62a6efc9fc2050b715b73))
* **color:** Define your own `color` option for each `serie` ([#7](https://github.com/RomRider/apexcharts-card/issues/7)) ([3a15db2](https://github.com/RomRider/apexcharts-card/commit/3a15db2b79eb0377b244387e8895eb871e2e35d2)), closes [#4](https://github.com/RomRider/apexcharts-card/issues/4)
* **header:** More header options and title support ([#8](https://github.com/RomRider/apexcharts-card/issues/8)) ([2cbd769](https://github.com/RomRider/apexcharts-card/commit/2cbd769f9229b5c49d32a1aa42b0cc5ccaff914d)), closes [#5](https://github.com/RomRider/apexcharts-card/issues/5)


### Bug Fixes

* **tooltip:** Values where following the selected point ([0145ca2](https://github.com/RomRider/apexcharts-card/commit/0145ca2c455cf263bf6ab7a983300c8fb4ea6fb9))

## [1.1.0-dev.1](https://github.com/RomRider/apexcharts-card/compare/v1.0.2...v1.1.0-dev.1) (2021-01-25)


### Features

* Add `update_interval` config option ([357db9a](https://github.com/RomRider/apexcharts-card/commit/357db9a60cf7e1e41fca742f481222f293490ae4)), closes [#2](https://github.com/RomRider/apexcharts-card/issues/2)


### Bug Fixes

* Error was not displayed if duration couldn't be parsed ([2e2212f](https://github.com/RomRider/apexcharts-card/commit/2e2212f54d57cda08fc91c7c767d4e032e680db5))
* Name and units displayed ([fe5526b](https://github.com/RomRider/apexcharts-card/commit/fe5526b976e394d50c066588faaebd423b8ec966))


### Documentation

* Add examples and fix documentation ([c71b76a](https://github.com/RomRider/apexcharts-card/commit/c71b76ae5e9352cbab8b247a3908dbfded1ba7e6))
* Fix typos and broken links ([7789b8f](https://github.com/RomRider/apexcharts-card/commit/7789b8fd76b9c4f0139577090dfd8b4a0e88ce47))


### Chores

* **changelog:** Add doc and chores sections ([58d7f5f](https://github.com/RomRider/apexcharts-card/commit/58d7f5f37842525a7b61d017feef2cadafdf56bd))

## [1.0.2](https://github.com/RomRider/apexcharts-card/compare/v1.0.1...v1.0.2) (2021-01-25)


### Bug Fixes

* `bar` should be `column` ([ff188ee](https://github.com/RomRider/apexcharts-card/commit/ff188ee54ba4a3652dc2a6efaccd5d4d950251ba))

## [1.0.1](https://github.com/RomRider/apexcharts-card/compare/v1.0.0...v1.0.1) (2021-01-25)


### Bug Fixes

* Not releasing file ([e1dc473](https://github.com/RomRider/apexcharts-card/commit/e1dc47312f53468990586af2643f7afeeca32275))

# 1.0.0 (2021-01-25)


### Bug Fixes

* 1st color was not using transparency ([77a9c8d](https://github.com/RomRider/apexcharts-card/commit/77a9c8d0ac37039816d516bd2305b7c942a3fcc1))
* **legend:** Change ` - ` to `: ` between name and state ([4e3cdc6](https://github.com/RomRider/apexcharts-card/commit/4e3cdc6776349f171fc1d0b043f6e48371773569))
* Last computed history data shouldn't be null ([ec875d5](https://github.com/RomRider/apexcharts-card/commit/ec875d52ea7e07eddfa37d243e983d6dc1b2513c))
* **axis:** X and Y Axis Tooltip color matches theme ([fb717ef](https://github.com/RomRider/apexcharts-card/commit/fb717ef012c18fe50703eae4c4f6ee1350fbaddb))
* **build:** Missing dependancy ([7d7d637](https://github.com/RomRider/apexcharts-card/commit/7d7d637325e20f578de44da69f83b30d703e62ca))
* **build:** Remove comments from build ([268ef77](https://github.com/RomRider/apexcharts-card/commit/268ef77467295d0263373235a9d59c3704edc059))
* **graph:** Loading message didn't appear ([ce3c45c](https://github.com/RomRider/apexcharts-card/commit/ce3c45cc58f50ae2b2a8365842e492db56155173))
* **graph:** Not displaying the latest state in graph ([280e328](https://github.com/RomRider/apexcharts-card/commit/280e3281871652c1bafcfefcc820d1b89694cc04))
* **tooltip:** Use colors from the theme ([5c263f1](https://github.com/RomRider/apexcharts-card/commit/5c263f1851518303d9751d66d9db1812485bc62f))


### Features

* Add delta and median function ([4a77e55](https://github.com/RomRider/apexcharts-card/commit/4a77e55a8ff0adba7cc7cf3d8d5263448ab94580))
* Better cache handling ([#1](https://github.com/RomRider/apexcharts-card/issues/1)) ([804415f](https://github.com/RomRider/apexcharts-card/commit/804415f295e015e35c6fcc070e0766a988cf446b))
* **group_by:** Add more functions and fix buckets ([c7324e0](https://github.com/RomRider/apexcharts-card/commit/c7324e04f7d1b196ccf9f7437bc2f44671f1ba84))
* Add spinner while data is loading ([39d4b8e](https://github.com/RomRider/apexcharts-card/commit/39d4b8e2155e0b691d07f38fc0c2419ae7f09d65))
* Display warning if sensor doesn't exist ([a69df3d](https://github.com/RomRider/apexcharts-card/commit/a69df3d9a1e0d8ae69be671b219b15a1b30ea2e4))
* Floating header ([1eccee8](https://github.com/RomRider/apexcharts-card/commit/1eccee87bc59fb0f3eb012f6b3024fd8ddef04d4))
* Initial support for aggregating data ([13dfd89](https://github.com/RomRider/apexcharts-card/commit/13dfd89d5be3ad62db73f9daea8ab5c92a3478a0))
* Show value in legend ([869a7f8](https://github.com/RomRider/apexcharts-card/commit/869a7f83dc3740ffe7b5d2f3827070d9c391101e))
* Support for all ApexCharts options ([03efa8d](https://github.com/RomRider/apexcharts-card/commit/03efa8da00015bbd954b923b3a83ce545ca7d681))
* Support for header ([c5a8ee2](https://github.com/RomRider/apexcharts-card/commit/c5a8ee2a3e92567fcdc7f327cb838d39bcb372f8))
* **card:** Support for pre-defined layouts ([c5987f8](https://github.com/RomRider/apexcharts-card/commit/c5987f8df0589b556235379d2ced172fee6facbd))
* **graph:** Extends graph's last value to the current time ([bfe64c5](https://github.com/RomRider/apexcharts-card/commit/bfe64c5fcf4869676bf6eac584de612fa6e8d6a2))
