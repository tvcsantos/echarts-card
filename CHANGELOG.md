## [4.5.0-dev.1](https://github.com/tvcsantos/echarts-card/compare/v4.4.0...v4.5.0-dev.1) (2026-12-20)

### Features

* **data_generator:** `data_action` charts weather forecasts, calendars... without a template sensor ([2d2cf11](https://github.com/tvcsantos/echarts-card/commit/2d2cf118327f38785218a941bb3a97a45e3b981d)), closes [RomRider/apexcharts-card#1405](https://github.com/RomRider/apexcharts-card/issues/1405)

  Chart a weather forecast or a calendar without a template sensor: `data_action` performs a Home Assistant action, like `weather.get_forecasts`, and your `data_generator` reads its answer as `response`. See [Data from a Home Assistant action](https://tiago.santos.com.pt/echarts-card/stable/advanced/data-generator/#data-from-a-home-assistant-action).

* **series:** numbers show as numbers instead of On/Off, and `state_map` can name them ([996fee0](https://github.com/tvcsantos/echarts-card/commit/996fee0f01fb8a83e249c7db68db358e6efe6462)), closes [RomRider/apexcharts-card#1407](https://github.com/RomRider/apexcharts-card/issues/1407)

  A `state_map` gives names to numbers: a sensor that reports `0`, `1` and `2` can show "Idle", "Heating" and "Boost" in the header, the tooltip and on the y-axis. A number without a name shows as a number, also from a `transform` or a `data_generator` on an entity that is on or off: remove a `transform` like `x === 'on' ? 1 : 0` to see "On" and "Off".

* **timeline:** rows from a `data_generator`, with future states, and `in_header` picks the state shown ([c63e872](https://github.com/tvcsantos/echarts-card/commit/c63e87259cd5c8f1737eee76d9ec1c572ec664be)), closes [RomRider/apexcharts-card#1404](https://github.com/RomRider/apexcharts-card/issues/1404)

  A timeline row can now show a schedule: return `[timestamp, state]` points from a `data_generator`, with `null` where a run ends. `in_header: before_now` shows the state in effect now in the header.


### Bug Fixes

* **i18n:** day and month names of `time_format` and `range_label` in the card's language ([9ae8406](https://github.com/tvcsantos/echarts-card/commit/9ae840603b9c11bab8e41ebef77f559a1abb45ce))

### Chores

* merge upstream apexcharts-card 3.3.0-dev.1, ported to ECharts ([7ff6d03](https://github.com/tvcsantos/echarts-card/commit/7ff6d03346455b7164a0e5f6fbd17b6fabf01114)), closes [RomRider/apexcharts-card#1404](https://github.com/RomRider/apexcharts-card/issues/1404) [RomRider/apexcharts-card#1405](https://github.com/RomRider/apexcharts-card/issues/1405) [RomRider/apexcharts-card#1407](https://github.com/RomRider/apexcharts-card/issues/1407) [RomRider/apexcharts-card#1405](https://github.com/RomRider/apexcharts-card/issues/1405)

## [4.4.0](https://github.com/tvcsantos/echarts-card/compare/v4.3.0...v4.4.0) (2026-12-19)

### Features

* **brush:** set the height of the brush with `height` ([49dcf8f](https://github.com/tvcsantos/echarts-card/commit/49dcf8fb6cddbddc77c8b849f1480cb7d257bd89)), closes [RomRider/apexcharts-card#1400](https://github.com/RomRider/apexcharts-card/issues/1400)
* **legend:** Ctrl/Cmd+click or a long press shows only one series ([9d233b5](https://github.com/tvcsantos/echarts-card/commit/9d233b5e1ab2829ce88ae06625927943536e9ea5)), closes [#3](https://github.com/tvcsantos/echarts-card/issues/3)

  Ctrl+click (Cmd+click on a Mac) or a long press on a series in the legend shows only that series, and the same again
  shows them all, like in Home Assistant's own charts. In the header of the modern layout, Ctrl or Cmd+click does it too.


### Bug Fixes

* **color_threshold:** a line or an area whose values are all the same is drawn ([98cdbf0](https://github.com/tvcsantos/echarts-card/commit/98cdbf024a1dc1e94d9c61cbd526af56d7942cbf)), closes [#4](https://github.com/tvcsantos/echarts-card/issues/4)

  A line or an area with `color_threshold` whose values are all the same, or with a single point, shows again instead of
  leaving the chart empty.

* **sections:** a chart with a `height` is as high as its content ([d04fbe4](https://github.com/tvcsantos/echarts-card/commit/d04fbe4ed84bfc216685bd1ea9bc0165225a551f)), closes [RomRider/apexcharts-card#1400](https://github.com/RomRider/apexcharts-card/issues/1400)

  In a sections view, a chart with a `height` now has that height, and the card is as high as its content. Until now,
  `height` was ignored there. To keep the chart filling its rows, remove `height` or set `grid_options.rows`.

* **yaxis:** labels with the same decimals in every number format, and no negative zero ([cb419e3](https://github.com/tvcsantos/echarts-card/commit/cb419e39cf05337b5b5cfe3c98f8e0e0aa692605)), closes [RomRider/apexcharts-card#1401](https://github.com/RomRider/apexcharts-card/issues/1401)

### Documentation

* **sync-log:** the height of the brush is ported ([e49051e](https://github.com/tvcsantos/echarts-card/commit/e49051ecf143d8d3e2efeb8e21fec2789e60dc5a))

### Chores

* merge upstream apexcharts-card 3.2.0, ported to ECharts ([2622cf6](https://github.com/tvcsantos/echarts-card/commit/2622cf61f7fed5d0eac14f1bc26ba3e2bac83ee4)), closes [RomRider/apexcharts-card#1400](https://github.com/RomRider/apexcharts-card/issues/1400) [RomRider/apexcharts-card#1401](https://github.com/RomRider/apexcharts-card/issues/1401)

## [4.4.0-dev.2](https://github.com/tvcsantos/echarts-card/compare/v4.4.0-dev.1...v4.4.0-dev.2) (2026-12-18)

### Bug Fixes

* **color_threshold:** a line or an area whose values are all the same is drawn ([98cdbf0](https://github.com/tvcsantos/echarts-card/commit/98cdbf024a1dc1e94d9c61cbd526af56d7942cbf)), closes [#4](https://github.com/tvcsantos/echarts-card/issues/4)

  A line or an area with `color_threshold` whose values are all the same, or with a single point, shows again instead of
  leaving the chart empty.

## [4.4.0-dev.1](https://github.com/tvcsantos/echarts-card/compare/v4.3.0...v4.4.0-dev.1) (2026-12-18)

### Features

* **legend:** Ctrl/Cmd+click or a long press shows only one series ([9d233b5](https://github.com/tvcsantos/echarts-card/commit/9d233b5e1ab2829ce88ae06625927943536e9ea5)), closes [#3](https://github.com/tvcsantos/echarts-card/issues/3)

  Ctrl+click (Cmd+click on a Mac) or a long press on a series in the legend shows only that series, and the same again
  shows them all, like in Home Assistant's own charts. In the header of the modern layout, Ctrl or Cmd+click does it too.

## [4.3.0](https://github.com/tvcsantos/echarts-card/compare/v4.2.0...v4.3.0) (2026-12-18)

### Features

* **series:** a rangeArea band can follow other series, or reach the top or bottom of the chart ([fe34459](https://github.com/tvcsantos/echarts-card/commit/fe3445982008af7d2aa5743e36ae7edd1542bd05)), closes [RomRider/apexcharts-card#1390](https://github.com/RomRider/apexcharts-card/issues/1390)

  A rangeArea band can follow the line of another series, or go up to the top or down to the bottom of the chart: for
  example the heating drawn up to the room temperature while it runs, or the gap between the room and its setpoint.

* **series:** on, off and other states draw without a transform ([1494586](https://github.com/tvcsantos/echarts-card/commit/1494586981b531edf31af62ac5df79f288564b5d)), closes [RomRider/apexcharts-card#1387](https://github.com/RomRider/apexcharts-card/issues/1387)

  A binary_sensor, an input_boolean or any series of on/off states draws without a transform, and shows "On" and
  "Off" in the header, the tooltip and on its y-axis. `state_map` draws other states and names them.

* **timeline:** set the thickness of the bars with `barWidth` ([9074514](https://github.com/tvcsantos/echarts-card/commit/9074514ef2c4ea5f341ae2cc9eb5038fe152bc8a)), closes [RomRider/apexcharts-card#1393](https://github.com/RomRider/apexcharts-card/issues/1393)

### Bug Fixes

* chart_type: line works like leaving it out ([c15b0ae](https://github.com/tvcsantos/echarts-card/commit/c15b0ae0621e8b6199b5ddd78fc87362bac9b1b6)), closes [RomRider/apexcharts-card#1379](https://github.com/RomRider/apexcharts-card/issues/1379)
* **group_by:** a series whose entity becomes unavailable stops there, also at the end of the chart ([2705318](https://github.com/tvcsantos/echarts-card/commit/2705318e98ddc15dc258ccc8ca396f93c935b0bc)), closes [RomRider/apexcharts-card#1397](https://github.com/RomRider/apexcharts-card/issues/1397) [RomRider/apexcharts-card#1395](https://github.com/RomRider/apexcharts-card/issues/1395)
* **range-area:** steps of a stepline band between two entities ([b1794bd](https://github.com/tvcsantos/echarts-card/commit/b1794bd93e9f53caef593dc8f7aaf8ee6033d8c0)), closes [RomRider/apexcharts-card#1396](https://github.com/RomRider/apexcharts-card/issues/1396)
* **sections:** the card keeps the rows set in grid_options ([3ae09c6](https://github.com/tvcsantos/echarts-card/commit/3ae09c6f2f23519ae543a6e30b26819aea1bc2c0)), closes [RomRider/apexcharts-card#1385](https://github.com/RomRider/apexcharts-card/issues/1385)
* **zoom:** a drag with the toolbox's zoom button zooms once, and stays ([489573f](https://github.com/tvcsantos/echarts-card/commit/489573fcd718fc7082038004b095c57b6a6738d8))

### Documentation

* **demo:** the charts have data again ([28dc635](https://github.com/tvcsantos/echarts-card/commit/28dc635b40e22280d9c397247dac2152a15e214d))
* fix errors and fill gaps across the documentation ([43d2dc1](https://github.com/tvcsantos/echarts-card/commit/43d2dc14f55b7b83cf6ef3fe1c16c8ababb2b836)), closes [RomRider/apexcharts-card#1393](https://github.com/RomRider/apexcharts-card/issues/1393)
* fix what was out of date ([33a556b](https://github.com/tvcsantos/echarts-card/commit/33a556bb6d7cc003481e9d42dddd66f5864a0140)), closes [#6](https://github.com/tvcsantos/echarts-card/issues/6)
* install from the Home Assistant Marketplace ([3679e1f](https://github.com/tvcsantos/echarts-card/commit/3679e1f9e84e43d8f71276c3dc1a95b8feed8a77))
* **range-area:** rename the page and document the full range option ([670392d](https://github.com/tvcsantos/echarts-card/commit/670392dfa480833f1538c81055667ad0b897ec27)), closes [RomRider/apexcharts-card#1392](https://github.com/RomRider/apexcharts-card/issues/1392)
* **sync-log:** file three entries under their right sections ([375e2ea](https://github.com/tvcsantos/echarts-card/commit/375e2eabe263a5a221177cc2c6e38a78de58afb3)), closes [RomRider/apexcharts-card#1343](https://github.com/RomRider/apexcharts-card/issues/1343) [RomRider/apexcharts-card#1370](https://github.com/RomRider/apexcharts-card/issues/1370) [RomRider/apexcharts-card#1393](https://github.com/RomRider/apexcharts-card/issues/1393) [RomRider/apexcharts-card#1393](https://github.com/RomRider/apexcharts-card/issues/1393)
* **sync-log:** the bar thickness of a timeline is adapted ([ec28097](https://github.com/tvcsantos/echarts-card/commit/ec28097e4ff39d611c4c09ac021db51acc0cd96e))
* **sync:** zoom controls of echarts_config aren't shared ([057177a](https://github.com/tvcsantos/echarts-card/commit/057177ae4156c47aef38aaf0b0f056a711b36472))

### Chores

* merge upstream apexcharts-card 3.1.1-dev.1 to 3.2.0-dev.2, ported to ECharts ([747d252](https://github.com/tvcsantos/echarts-card/commit/747d252f8d414ba29c09a38bd76aea826c17099a)), closes [RomRider/apexcharts-card#1380](https://github.com/RomRider/apexcharts-card/issues/1380) [RomRider/apexcharts-card#1382](https://github.com/RomRider/apexcharts-card/issues/1382) [RomRider/apexcharts-card#1384](https://github.com/RomRider/apexcharts-card/issues/1384)
* merge upstream apexcharts-card 3.2.0-dev.3, ported to ECharts ([9ad6504](https://github.com/tvcsantos/echarts-card/commit/9ad6504020654f9a5ee22874e95b2bce7e043662)), closes [RomRider/apexcharts-card#1396](https://github.com/RomRider/apexcharts-card/issues/1396) [RomRider/apexcharts-card#1397](https://github.com/RomRider/apexcharts-card/issues/1397)
* merge upstream apexcharts-card docs after 3.2.0-dev.2, ported to ECharts ([01db6d7](https://github.com/tvcsantos/echarts-card/commit/01db6d7a0605f13f9751803baf7dd930d2013444)), closes [RomRider/apexcharts-card#1392](https://github.com/RomRider/apexcharts-card/issues/1392) [RomRider/apexcharts-card#1393](https://github.com/RomRider/apexcharts-card/issues/1393)

## [4.2.0](https://github.com/tvcsantos/echarts-card/compare/v4.1.0...v4.2.0) (2026-12-16)

### Features

* **header:** `show_dots: false` hides the dots before the names ([b778109](https://github.com/tvcsantos/echarts-card/commit/b778109c4996a1f9ba61b14f21d89497530a932d)), closes [RomRider/apexcharts-card#1331](https://github.com/RomRider/apexcharts-card/issues/1331)
* Home Assistant's color names, like `light-green`, and its color picker in the editor ([607a9b7](https://github.com/tvcsantos/echarts-card/commit/607a9b71f7926078f54017d5bbc4a8100749edb8)), closes [RomRider/apexcharts-card#1351](https://github.com/RomRider/apexcharts-card/issues/1351)

  The card's colors take the names of Home Assistant's own cards: `light-green`, `deep-orange`, `primary`... They follow
  your theme. The editor has Home Assistant's color picker (from Home Assistant 2026.1).

  Names that are also CSS colors, like `red`, `green` or `blue`, are now the ones of your theme: their shade changes a
  little. To keep the previous one, write it another way: `color: rgb(255, 0, 0)` for `red`. Colors in `echarts_config` don't change.

* **range_selector:** `layout` places the arrows, presets and compare each where you want them ([cd0ea66](https://github.com/tvcsantos/echarts-card/commit/cd0ea669b7b2e7ffa5c53cbbe83a575437c0a1ce)), closes [RomRider/apexcharts-card#1332](https://github.com/RomRider/apexcharts-card/issues/1332)
* **series:** `curve: monotoneCubic` is the new default ([2b40085](https://github.com/tvcsantos/echarts-card/commit/2b40085bcf3df897fc18be5eedef10b67bf688ab)), closes [RomRider/apexcharts-card#1338](https://github.com/RomRider/apexcharts-card/issues/1338)
* **span:** weeks start on the first day of the week of your Home Assistant profile ([842c2b0](https://github.com/tvcsantos/echarts-card/commit/842c2b0acb0353a1da50b1ac83ace9a84fdcf4be)), closes [RomRider/apexcharts-card#1350](https://github.com/RomRider/apexcharts-card/issues/1350)

  `span: { start: week }` (or `end: week`) and the `this_week` and `last_week` ranges use the first day of the week of
  your Home Assistant profile. Until now, `week` always started on Sunday, and the ranges always on Monday.

  **Your charts may move by a day.** To always start on Monday, use `isoWeek` instead of `week`, or
  `{ name: this_week, config: { span: { start: isoWeek } } }` for a range. Home Assistant's weekly statistics always run
  from Monday to Sunday: use `isoWeek` with them, or `period: day`.


### Bug Fixes

* **card picker:** adding a card no longer freezes the browser when a sensor updates very often ([ebf279a](https://github.com/tvcsantos/echarts-card/commit/ebf279ad30f1bae3441808d1b1ca6a4b67c39a8e)), closes [RomRider/apexcharts-card#1334](https://github.com/RomRider/apexcharts-card/issues/1334)
* charts no longer go blank and load again when the screen is rotated or the sidebar opened ([953b3f5](https://github.com/tvcsantos/echarts-card/commit/953b3f576420d7c31585dfd7edcdb7288f055e94)), closes [RomRider/apexcharts-card#1361](https://github.com/RomRider/apexcharts-card/issues/1361)
* charts with thresholds, stacked comparisons, variables and failed loads ([b0da348](https://github.com/tvcsantos/echarts-card/commit/b0da348d887ca778b6b84ade5f40aab2810e19b3)), closes [RomRider/apexcharts-card#1341](https://github.com/RomRider/apexcharts-card/issues/1341)
* **compare:** columns no longer turn thin when you add a comparison ([e0743d6](https://github.com/tvcsantos/echarts-card/commit/e0743d6018201deea01d35f886ee4b9b4289f9b8)), closes [RomRider/apexcharts-card#1371](https://github.com/RomRider/apexcharts-card/issues/1371)
* **editor:** a threshold at 0 can be edited, and a y-axis `min` or `max` of 0 is shown ([01b6562](https://github.com/tvcsantos/echarts-card/commit/01b6562dda84042a11bc6227ad9b03bc4afd4f18)), closes [RomRider/apexcharts-card#1352](https://github.com/RomRider/apexcharts-card/issues/1352)
* in a section, the chart no longer shrinks just after it is drawn ([b46c059](https://github.com/tvcsantos/echarts-card/commit/b46c059f7d688616e468a6a645cf907d3ef2cc0e)), closes [RomRider/apexcharts-card#1366](https://github.com/RomRider/apexcharts-card/issues/1366)
* **layout:** the same space above the states under the chart in every mode ([90f00f2](https://github.com/tvcsantos/echarts-card/commit/90f00f2da1505802cfbd2a20dc6f2a6655ac52a5)), closes [RomRider/apexcharts-card#1335](https://github.com/RomRider/apexcharts-card/issues/1335)
* **modern:** areas fade towards zero, also below it ([9fe82a7](https://github.com/tvcsantos/echarts-card/commit/9fe82a7604bbf4b8d1bf74e946f106b59c07b400)), closes [RomRider/apexcharts-card#1336](https://github.com/RomRider/apexcharts-card/issues/1336)
* range selector dates, axis bounds and single-point labels ([420daf8](https://github.com/tvcsantos/echarts-card/commit/420daf8878c16b682b068977a858bb96716b9283)), closes [RomRider/apexcharts-card#1345](https://github.com/RomRider/apexcharts-card/issues/1345)
* **range_selector:** the arrows stay in place from one period to the next ([3632819](https://github.com/tvcsantos/echarts-card/commit/363281904286e8bc9eaac65a019aaa35bbe5895e)), closes [RomRider/apexcharts-card#1346](https://github.com/RomRider/apexcharts-card/issues/1346)
* **statistics:** the last column is no longer cut or missing when the chart ends inside a period ([c797f71](https://github.com/tvcsantos/echarts-card/commit/c797f7154fefe5a4bb9a423ae09fa6fd2f25b725)), closes [RomRider/apexcharts-card#1373](https://github.com/RomRider/apexcharts-card/issues/1373)
* **sync:** charts that follow a range bar share their zoom ([141b701](https://github.com/tvcsantos/echarts-card/commit/141b7013d477673d1dbae8cd9c506626e2f7605b)), closes [RomRider/apexcharts-card#1374](https://github.com/RomRider/apexcharts-card/issues/1374)
* **sync:** comparing with the previous period no longer freezes the page in a group without `follow` ([e726a40](https://github.com/tvcsantos/echarts-card/commit/e726a40382ebe640eccfa45ddc257bdce8cb52c8)), closes [RomRider/apexcharts-card#1343](https://github.com/RomRider/apexcharts-card/issues/1343)
* **sync:** showing another period resets the zoom of the whole group ([26be935](https://github.com/tvcsantos/echarts-card/commit/26be9354a651329a3e759570f343466cc900fb86)), closes [RomRider/apexcharts-card#1370](https://github.com/RomRider/apexcharts-card/issues/1370)
* the cards below no longer jump down when a chart is drawn ([acaaecf](https://github.com/tvcsantos/echarts-card/commit/acaaecf0b1a1844bff989aea8d68bef312a61680)), closes [RomRider/apexcharts-card#1363](https://github.com/RomRider/apexcharts-card/issues/1363)
* the chart shows the last state right after it changes ([dc2739a](https://github.com/tvcsantos/echarts-card/commit/dc2739a8e39c389634e83ded3a12c8dd27c25ac5)), closes [RomRider/apexcharts-card#1369](https://github.com/RomRider/apexcharts-card/issues/1369)

  A new state shows up about a second after it changed. Statistics load when Home Assistant has computed them: every 5
  minutes for `period: 5minute`, every hour for the others. `update_delay` does nothing any more: you can remove it.


### Performance

* **cache:** charts load sooner: old browser cache entries are cleaned up after them, not before ([bbe778f](https://github.com/tvcsantos/echarts-card/commit/bbe778f10291b2fcf9f7f9cf9adb74b3e68ee00e)), closes [RomRider/apexcharts-card#1362](https://github.com/RomRider/apexcharts-card/issues/1362)
* charts that aren't on the screen update once you scroll to them ([f798741](https://github.com/tvcsantos/echarts-card/commit/f7987416d69f432d469a15bd163cecb4eff61755)), closes [RomRider/apexcharts-card#1365](https://github.com/RomRider/apexcharts-card/issues/1365)
* charts with a lot of points use less memory ([e9d8d17](https://github.com/tvcsantos/echarts-card/commit/e9d8d17fea271502072d396789f87ad1250dfa66)), closes [RomRider/apexcharts-card#1360](https://github.com/RomRider/apexcharts-card/issues/1360)
* **data:** fewer requests for statistics, and for several series of the same entity ([4d398b6](https://github.com/tvcsantos/echarts-card/commit/4d398b6458f85917ffe961e0439707ee9228d73b))
* the card is 33% smaller and loads faster ([175a5e7](https://github.com/tvcsantos/echarts-card/commit/175a5e7755af5ca900885b4fc566c91b4f8d35ca)), closes [RomRider/apexcharts-card#1349](https://github.com/RomRider/apexcharts-card/issues/1349)
* the charts on the screen are drawn first, the others right after ([abf7d98](https://github.com/tvcsantos/echarts-card/commit/abf7d98d3f0bb7ae0636876ab856823537dde607)), closes [RomRider/apexcharts-card#1364](https://github.com/RomRider/apexcharts-card/issues/1364)
* the first chart shows sooner in Chrome and Edge, on a first visit and after an update of the card ([ccfb3f8](https://github.com/tvcsantos/echarts-card/commit/ccfb3f8ccc4ee1724069e81831ddb42ea42a4950)), closes [RomRider/apexcharts-card#1358](https://github.com/RomRider/apexcharts-card/issues/1358)

### Documentation

* home page picture with more chart types and the new line curve ([5906de0](https://github.com/tvcsantos/echarts-card/commit/5906de0de662e7861e3192b30c466b3db83b8a20)), closes [RomRider/apexcharts-card#1368](https://github.com/RomRider/apexcharts-card/issues/1368)
* **readme:** highlight the live demo ([deda2d4](https://github.com/tvcsantos/echarts-card/commit/deda2d423dd0384954b9e35dd782d083dc2652dd))
* **readme:** links to the stable docs that work ([8adcffa](https://github.com/tvcsantos/echarts-card/commit/8adcffa6ca1043c0a2e67a8ac925e015c7db12b8))

### Chores

* list performance improvements and chores in the release notes ([8bb168f](https://github.com/tvcsantos/echarts-card/commit/8bb168f1be76f4c6160b7495549026154d0155aa)), closes [RomRider/apexcharts-card#1367](https://github.com/RomRider/apexcharts-card/issues/1367)
* merge upstream apexcharts-card 3.1.0-dev.2 and 3.1.0-dev.3, ported to ECharts ([ddc44bb](https://github.com/tvcsantos/echarts-card/commit/ddc44bb6d2857cd44c312ef37a101013bd1b1a14)), closes [RomRider/apexcharts-card#1331](https://github.com/RomRider/apexcharts-card/issues/1331) [RomRider/apexcharts-card#1332](https://github.com/RomRider/apexcharts-card/issues/1332) [RomRider/apexcharts-card#1334](https://github.com/RomRider/apexcharts-card/issues/1334) [RomRider/apexcharts-card#1335](https://github.com/RomRider/apexcharts-card/issues/1335) [RomRider/apexcharts-card#1336](https://github.com/RomRider/apexcharts-card/issues/1336) [RomRider/apexcharts-card#1338](https://github.com/RomRider/apexcharts-card/issues/1338) [RomRider/apexcharts-card#1330](https://github.com/RomRider/apexcharts-card/issues/1330) [RomRider/apexcharts-card#1338](https://github.com/RomRider/apexcharts-card/issues/1338) [RomRider/apexcharts-card#1336](https://github.com/RomRider/apexcharts-card/issues/1336)
* merge upstream apexcharts-card 3.1.0-dev.4 to 3.1.0, ported to ECharts ([424e9cb](https://github.com/tvcsantos/echarts-card/commit/424e9cbbb5967053304cb36bb6b61be0af10bda6)), closes [RomRider/apexcharts-card#1345](https://github.com/RomRider/apexcharts-card/issues/1345) [RomRider/apexcharts-card#1343](https://github.com/RomRider/apexcharts-card/issues/1343) [RomRider/apexcharts-card#1370](https://github.com/RomRider/apexcharts-card/issues/1370)

## [4.2.0-dev.2](https://github.com/tvcsantos/echarts-card/compare/v4.2.0-dev.1...v4.2.0-dev.2) (2026-12-16)

### Features

* Home Assistant's color names, like `light-green`, and its color picker in the editor ([607a9b7](https://github.com/tvcsantos/echarts-card/commit/607a9b71f7926078f54017d5bbc4a8100749edb8)), closes [RomRider/apexcharts-card#1351](https://github.com/RomRider/apexcharts-card/issues/1351)

  The card's colors take the names of Home Assistant's own cards: `light-green`, `deep-orange`, `primary`... They follow
  your theme. The editor has Home Assistant's color picker (from Home Assistant 2026.1).

  Names that are also CSS colors, like `red`, `green` or `blue`, are now the ones of your theme: their shade changes a
  little. To keep the previous one, write it another way: `color: rgb(255, 0, 0)` for `red`. Colors in `echarts_config` don't change.

* **span:** weeks start on the first day of the week of your Home Assistant profile ([842c2b0](https://github.com/tvcsantos/echarts-card/commit/842c2b0acb0353a1da50b1ac83ace9a84fdcf4be)), closes [RomRider/apexcharts-card#1350](https://github.com/RomRider/apexcharts-card/issues/1350)

  `span: { start: week }` (or `end: week`) and the `this_week` and `last_week` ranges use the first day of the week of
  your Home Assistant profile. Until now, `week` always started on Sunday, and the ranges always on Monday.

  **Your charts may move by a day.** To always start on Monday, use `isoWeek` instead of `week`, or
  `{ name: this_week, config: { span: { start: isoWeek } } }` for a range. Home Assistant's weekly statistics always run
  from Monday to Sunday: use `isoWeek` with them, or `period: day`.


### Bug Fixes

* charts no longer go blank and load again when the screen is rotated or the sidebar opened ([953b3f5](https://github.com/tvcsantos/echarts-card/commit/953b3f576420d7c31585dfd7edcdb7288f055e94)), closes [RomRider/apexcharts-card#1361](https://github.com/RomRider/apexcharts-card/issues/1361)
* charts with thresholds, stacked comparisons, variables and failed loads ([b0da348](https://github.com/tvcsantos/echarts-card/commit/b0da348d887ca778b6b84ade5f40aab2810e19b3)), closes [RomRider/apexcharts-card#1341](https://github.com/RomRider/apexcharts-card/issues/1341)
* **compare:** columns no longer turn thin when you add a comparison ([e0743d6](https://github.com/tvcsantos/echarts-card/commit/e0743d6018201deea01d35f886ee4b9b4289f9b8)), closes [RomRider/apexcharts-card#1371](https://github.com/RomRider/apexcharts-card/issues/1371)
* **editor:** a threshold at 0 can be edited, and a y-axis `min` or `max` of 0 is shown ([01b6562](https://github.com/tvcsantos/echarts-card/commit/01b6562dda84042a11bc6227ad9b03bc4afd4f18)), closes [RomRider/apexcharts-card#1352](https://github.com/RomRider/apexcharts-card/issues/1352)
* in a section, the chart no longer shrinks just after it is drawn ([b46c059](https://github.com/tvcsantos/echarts-card/commit/b46c059f7d688616e468a6a645cf907d3ef2cc0e)), closes [RomRider/apexcharts-card#1366](https://github.com/RomRider/apexcharts-card/issues/1366)
* range selector dates, axis bounds and single-point labels ([420daf8](https://github.com/tvcsantos/echarts-card/commit/420daf8878c16b682b068977a858bb96716b9283)), closes [RomRider/apexcharts-card#1345](https://github.com/RomRider/apexcharts-card/issues/1345)
* **range_selector:** the arrows stay in place from one period to the next ([3632819](https://github.com/tvcsantos/echarts-card/commit/363281904286e8bc9eaac65a019aaa35bbe5895e)), closes [RomRider/apexcharts-card#1346](https://github.com/RomRider/apexcharts-card/issues/1346)
* **statistics:** the last column is no longer cut or missing when the chart ends inside a period ([c797f71](https://github.com/tvcsantos/echarts-card/commit/c797f7154fefe5a4bb9a423ae09fa6fd2f25b725)), closes [RomRider/apexcharts-card#1373](https://github.com/RomRider/apexcharts-card/issues/1373)
* **sync:** charts that follow a range bar share their zoom ([141b701](https://github.com/tvcsantos/echarts-card/commit/141b7013d477673d1dbae8cd9c506626e2f7605b)), closes [RomRider/apexcharts-card#1374](https://github.com/RomRider/apexcharts-card/issues/1374)
* **sync:** comparing with the previous period no longer freezes the page in a group without `follow` ([e726a40](https://github.com/tvcsantos/echarts-card/commit/e726a40382ebe640eccfa45ddc257bdce8cb52c8)), closes [RomRider/apexcharts-card#1343](https://github.com/RomRider/apexcharts-card/issues/1343)
* **sync:** showing another period resets the zoom of the whole group ([26be935](https://github.com/tvcsantos/echarts-card/commit/26be9354a651329a3e759570f343466cc900fb86)), closes [RomRider/apexcharts-card#1370](https://github.com/RomRider/apexcharts-card/issues/1370)
* the cards below no longer jump down when a chart is drawn ([acaaecf](https://github.com/tvcsantos/echarts-card/commit/acaaecf0b1a1844bff989aea8d68bef312a61680)), closes [RomRider/apexcharts-card#1363](https://github.com/RomRider/apexcharts-card/issues/1363)
* the chart shows the last state right after it changes ([dc2739a](https://github.com/tvcsantos/echarts-card/commit/dc2739a8e39c389634e83ded3a12c8dd27c25ac5)), closes [RomRider/apexcharts-card#1369](https://github.com/RomRider/apexcharts-card/issues/1369)

  A new state shows up about a second after it changed. Statistics load when Home Assistant has computed them: every 5
  minutes for `period: 5minute`, every hour for the others. `update_delay` does nothing any more: you can remove it.


### Performance

* **cache:** charts load sooner: old browser cache entries are cleaned up after them, not before ([bbe778f](https://github.com/tvcsantos/echarts-card/commit/bbe778f10291b2fcf9f7f9cf9adb74b3e68ee00e)), closes [RomRider/apexcharts-card#1362](https://github.com/RomRider/apexcharts-card/issues/1362)
* charts that aren't on the screen update once you scroll to them ([f798741](https://github.com/tvcsantos/echarts-card/commit/f7987416d69f432d469a15bd163cecb4eff61755)), closes [RomRider/apexcharts-card#1365](https://github.com/RomRider/apexcharts-card/issues/1365)
* charts with a lot of points use less memory ([e9d8d17](https://github.com/tvcsantos/echarts-card/commit/e9d8d17fea271502072d396789f87ad1250dfa66)), closes [RomRider/apexcharts-card#1360](https://github.com/RomRider/apexcharts-card/issues/1360)
* **data:** fewer requests for statistics, and for several series of the same entity ([4d398b6](https://github.com/tvcsantos/echarts-card/commit/4d398b6458f85917ffe961e0439707ee9228d73b))
* the card is 33% smaller and loads faster ([175a5e7](https://github.com/tvcsantos/echarts-card/commit/175a5e7755af5ca900885b4fc566c91b4f8d35ca)), closes [RomRider/apexcharts-card#1349](https://github.com/RomRider/apexcharts-card/issues/1349)
* the charts on the screen are drawn first, the others right after ([abf7d98](https://github.com/tvcsantos/echarts-card/commit/abf7d98d3f0bb7ae0636876ab856823537dde607)), closes [RomRider/apexcharts-card#1364](https://github.com/RomRider/apexcharts-card/issues/1364)
* the first chart shows sooner in Chrome and Edge, on a first visit and after an update of the card ([ccfb3f8](https://github.com/tvcsantos/echarts-card/commit/ccfb3f8ccc4ee1724069e81831ddb42ea42a4950)), closes [RomRider/apexcharts-card#1358](https://github.com/RomRider/apexcharts-card/issues/1358)

### Documentation

* home page picture with more chart types and the new line curve ([5906de0](https://github.com/tvcsantos/echarts-card/commit/5906de0de662e7861e3192b30c466b3db83b8a20)), closes [RomRider/apexcharts-card#1368](https://github.com/RomRider/apexcharts-card/issues/1368)

### Chores

* list performance improvements and chores in the release notes ([8bb168f](https://github.com/tvcsantos/echarts-card/commit/8bb168f1be76f4c6160b7495549026154d0155aa)), closes [RomRider/apexcharts-card#1367](https://github.com/RomRider/apexcharts-card/issues/1367)
* merge upstream apexcharts-card 3.1.0-dev.4 to 3.1.0, ported to ECharts ([424e9cb](https://github.com/tvcsantos/echarts-card/commit/424e9cbbb5967053304cb36bb6b61be0af10bda6)), closes [RomRider/apexcharts-card#1345](https://github.com/RomRider/apexcharts-card/issues/1345) [RomRider/apexcharts-card#1343](https://github.com/RomRider/apexcharts-card/issues/1343) [RomRider/apexcharts-card#1370](https://github.com/RomRider/apexcharts-card/issues/1370)

## [4.2.0-dev.1](https://github.com/tvcsantos/echarts-card/compare/v4.1.0...v4.2.0-dev.1) (2026-12-15)

### Features

* **header:** `show_dots: false` hides the dots before the names ([b778109](https://github.com/tvcsantos/echarts-card/commit/b778109c4996a1f9ba61b14f21d89497530a932d)), closes [RomRider/apexcharts-card#1331](https://github.com/RomRider/apexcharts-card/issues/1331)
* **range_selector:** `layout` places the arrows, presets and compare each where you want them ([cd0ea66](https://github.com/tvcsantos/echarts-card/commit/cd0ea669b7b2e7ffa5c53cbbe83a575437c0a1ce)), closes [RomRider/apexcharts-card#1332](https://github.com/RomRider/apexcharts-card/issues/1332)
* **series:** `curve: monotoneCubic` is the new default ([2b40085](https://github.com/tvcsantos/echarts-card/commit/2b40085bcf3df897fc18be5eedef10b67bf688ab)), closes [RomRider/apexcharts-card#1338](https://github.com/RomRider/apexcharts-card/issues/1338)

### Bug Fixes

* **card picker:** adding a card no longer freezes the browser when a sensor updates very often ([ebf279a](https://github.com/tvcsantos/echarts-card/commit/ebf279ad30f1bae3441808d1b1ca6a4b67c39a8e)), closes [RomRider/apexcharts-card#1334](https://github.com/RomRider/apexcharts-card/issues/1334)
* **layout:** the same space above the states under the chart in every mode ([90f00f2](https://github.com/tvcsantos/echarts-card/commit/90f00f2da1505802cfbd2a20dc6f2a6655ac52a5)), closes [RomRider/apexcharts-card#1335](https://github.com/RomRider/apexcharts-card/issues/1335)
* **modern:** areas fade towards zero, also below it ([9fe82a7](https://github.com/tvcsantos/echarts-card/commit/9fe82a7604bbf4b8d1bf74e946f106b59c07b400)), closes [RomRider/apexcharts-card#1336](https://github.com/RomRider/apexcharts-card/issues/1336)

### Documentation

* **readme:** highlight the live demo ([deda2d4](https://github.com/tvcsantos/echarts-card/commit/deda2d423dd0384954b9e35dd782d083dc2652dd))
* **readme:** links to the stable docs that work ([8adcffa](https://github.com/tvcsantos/echarts-card/commit/8adcffa6ca1043c0a2e67a8ac925e015c7db12b8))

## [4.1.0](https://github.com/tvcsantos/echarts-card/compare/v4.0.0...v4.1.0) (2026-12-14)

### Features

* **brush:** `selection_position` to start the selection at the start of the brush or at the current time ([6f2b27d](https://github.com/tvcsantos/echarts-card/commit/6f2b27d6a760f1be8d474156342b998931ba794f)), closes [RomRider/apexcharts-card#1321](https://github.com/RomRider/apexcharts-card/issues/1321)
* **energy:** `today: graph_span` to show the card's own graph_span when the energy picker is on today ([8cadc49](https://github.com/tvcsantos/echarts-card/commit/8cadc4960dabe69b33288749f519a2362c73f9e4)), closes [RomRider/apexcharts-card#1326](https://github.com/RomRider/apexcharts-card/issues/1326)
* **modern:** `fade: false` for flat areas ([fc9d277](https://github.com/tvcsantos/echarts-card/commit/fc9d2770cd69c86b31bb6bba390d94d186d0407e)), closes [RomRider/apexcharts-card#1324](https://github.com/RomRider/apexcharts-card/issues/1324)
* **templates:** `variables` and `this` in JavaScript code ([3c5ca19](https://github.com/tvcsantos/echarts-card/commit/3c5ca1942e41029746f5b46dae3b84ac25301738)), closes [RomRider/apexcharts-card#1320](https://github.com/RomRider/apexcharts-card/issues/1320)

### Bug Fixes

* **layout:** even spacing under the chart, side states that don't fit, rows for what the card shows ([5041215](https://github.com/tvcsantos/echarts-card/commit/5041215624326509e3f2598513b798b8a94916f2)), closes [RomRider/apexcharts-card#1319](https://github.com/RomRider/apexcharts-card/issues/1319)
* **templates:** code runs again when the card shows another period ([15e90fb](https://github.com/tvcsantos/echarts-card/commit/15e90fbf330ed1db53a6ad11e5dcd91bb54e2b3c)), closes [RomRider/apexcharts-card#1325](https://github.com/RomRider/apexcharts-card/issues/1325)
* **yaxis:** labels with the decimals they need, no more missing or repeated values ([410da06](https://github.com/tvcsantos/echarts-card/commit/410da065585e609c1b8ad2097ef284b7e3733b6f)), closes [RomRider/apexcharts-card#1322](https://github.com/RomRider/apexcharts-card/issues/1322)

### Documentation

* **changelog:** complete the cut-off note on range_selector.navigation ([e8ee2d8](https://github.com/tvcsantos/echarts-card/commit/e8ee2d89b2e83be84b73a7e09f8f4679684aa6f7))
* **demo:** a demo dashboard of every chart, in the documentation's Demo tab ([c6ac58c](https://github.com/tvcsantos/echarts-card/commit/c6ac58ca5f5d4da4dc98b1c0470536bc835912aa))

## [4.1.0-dev.1](https://github.com/tvcsantos/echarts-card/compare/v4.0.0...v4.1.0-dev.1) (2026-12-14)

### Features

* **brush:** `selection_position` to start the selection at the start of the brush or at the current time ([6f2b27d](https://github.com/tvcsantos/echarts-card/commit/6f2b27d6a760f1be8d474156342b998931ba794f)), closes [RomRider/apexcharts-card#1321](https://github.com/RomRider/apexcharts-card/issues/1321)
* **energy:** `today: graph_span` to show the card's own graph_span when the energy picker is on today ([8cadc49](https://github.com/tvcsantos/echarts-card/commit/8cadc4960dabe69b33288749f519a2362c73f9e4)), closes [RomRider/apexcharts-card#1326](https://github.com/RomRider/apexcharts-card/issues/1326)
* **modern:** `fade: false` for flat areas ([fc9d277](https://github.com/tvcsantos/echarts-card/commit/fc9d2770cd69c86b31bb6bba390d94d186d0407e)), closes [RomRider/apexcharts-card#1324](https://github.com/RomRider/apexcharts-card/issues/1324)
* **templates:** `variables` and `this` in JavaScript code ([3c5ca19](https://github.com/tvcsantos/echarts-card/commit/3c5ca1942e41029746f5b46dae3b84ac25301738)), closes [RomRider/apexcharts-card#1320](https://github.com/RomRider/apexcharts-card/issues/1320)

### Bug Fixes

* **layout:** even spacing under the chart, side states that don't fit, rows for what the card shows ([5041215](https://github.com/tvcsantos/echarts-card/commit/5041215624326509e3f2598513b798b8a94916f2)), closes [RomRider/apexcharts-card#1319](https://github.com/RomRider/apexcharts-card/issues/1319)
* **templates:** code runs again when the card shows another period ([15e90fb](https://github.com/tvcsantos/echarts-card/commit/15e90fbf330ed1db53a6ad11e5dcd91bb54e2b3c)), closes [RomRider/apexcharts-card#1325](https://github.com/RomRider/apexcharts-card/issues/1325)
* **yaxis:** labels with the decimals they need, no more missing or repeated values ([410da06](https://github.com/tvcsantos/echarts-card/commit/410da065585e609c1b8ad2097ef284b7e3733b6f)), closes [RomRider/apexcharts-card#1322](https://github.com/RomRider/apexcharts-card/issues/1322)

### Documentation

* **changelog:** complete the cut-off note on range_selector.navigation ([e8ee2d8](https://github.com/tvcsantos/echarts-card/commit/e8ee2d89b2e83be84b73a7e09f8f4679684aa6f7))

## [4.0.0](https://github.com/tvcsantos/echarts-card/compare/v3.1.0...v4.0.0) (2026-12-14)

### ⚠ BREAKING CHANGES

* version 4.0, with the look of Home Assistant's own charts by default
* range_selector.navigation.step and navigation.max are removed: set `step` and `max` on the presets instead ([RomRider/apexcharts-card#1269](https://github.com/RomRider/apexcharts-card/issues/1269))

### Features

* [[[ ]]] JavaScript code in any option, like button-card ([8392daa](https://github.com/tvcsantos/echarts-card/commit/8392daadebd7bb5a508a5e0efe0d13ca153fe372)), closes [RomRider/apexcharts-card#1288](https://github.com/RomRider/apexcharts-card/issues/1288)
* **actions:** buttons of other cards can hide, show or isolate series in the charts ([5cfb2df](https://github.com/tvcsantos/echarts-card/commit/5cfb2dfc9b6737e5bfafb6f6aed78bc131c06a89)), closes [RomRider/apexcharts-card#1302](https://github.com/RomRider/apexcharts-card/issues/1302)
* charts that start before the history show the hourly statistics of the entity ([743bd3e](https://github.com/tvcsantos/echarts-card/commit/743bd3ebfd0bb9ec07160f5f4f30bcc8fae2d864)), closes [RomRider/apexcharts-card#1297](https://github.com/RomRider/apexcharts-card/issues/1297)
* **compare:** `compare` draws a series again over its previous periods ([70d34c4](https://github.com/tvcsantos/echarts-card/commit/70d34c4e77e3f57957402afa64e6ab1150958eb3)), closes [RomRider/apexcharts-card#1279](https://github.com/RomRider/apexcharts-card/issues/1279)
* **compare:** compare with last year, and tick several periods in the range selector ([6d75bd5](https://github.com/tvcsantos/echarts-card/commit/6d75bd54d88293406dc8e6b1c474694608fa1f0f)), closes [RomRider/apexcharts-card#1306](https://github.com/RomRider/apexcharts-card/issues/1306)
* **downsample:** candlesticks and bands merge neighbouring points ([cc948f8](https://github.com/tvcsantos/echarts-card/commit/cc948f8177e2f4a2e22ea01c0612b479870cbace)), closes [RomRider/apexcharts-card#1274](https://github.com/RomRider/apexcharts-card/issues/1274)
* **downsample:** draw fewer points for long series, with the detail back on zoom ([6ec2d7c](https://github.com/tvcsantos/echarts-card/commit/6ec2d7c1308924a129712aca7c3413424265ceaa)), closes [RomRider/apexcharts-card#1274](https://github.com/RomRider/apexcharts-card/issues/1274)
* **echarts_config:** a list in series follows the card's series, with compare and bands ([25a7249](https://github.com/tvcsantos/echarts-card/commit/25a72492958b3015eb36fd974a5fab9e93ccc237))
* **energy_date_selection:** charts follow Home Assistant's energy date picker ([9c9882b](https://github.com/tvcsantos/echarts-card/commit/9c9882bcea53c9e099b0390d72484783d62b4640)), closes [RomRider/apexcharts-card#1278](https://github.com/RomRider/apexcharts-card/issues/1278)
* **header:** the title looks like Home Assistant's Heading card title ([fa0ae48](https://github.com/tvcsantos/echarts-card/commit/fa0ae4850af2300403848d138b42f250836151d4)), closes [RomRider/apexcharts-card#1282](https://github.com/RomRider/apexcharts-card/issues/1282)
* **layout:** no legend in the modern layout ([f87a579](https://github.com/tvcsantos/echarts-card/commit/f87a5791043529fb5813f65415cbd53fa1b8231f)), closes [RomRider/apexcharts-card#1286](https://github.com/RomRider/apexcharts-card/issues/1286)
* **range_selector:** a `calendar` preset to pick any period, its sampling, or one of a list of ranges ([fa79bf3](https://github.com/tvcsantos/echarts-card/commit/fa79bf38aa72a34aa609a71bb428256ab338ca1f)), closes [RomRider/apexcharts-card#1276](https://github.com/RomRider/apexcharts-card/issues/1276)
* **range_selector:** a card without series is a range bar driving its sync group ([2464240](https://github.com/tvcsantos/echarts-card/commit/24642407788582e6116d7315834f347a791a4a01)), closes [RomRider/apexcharts-card#1277](https://github.com/RomRider/apexcharts-card/issues/1277)
* **range_selector:** compare control for previous periods ([f801497](https://github.com/tvcsantos/echarts-card/commit/f801497a94cfab13f690072a41b425dac84426a7)), closes [RomRider/apexcharts-card#1287](https://github.com/RomRider/apexcharts-card/issues/1287)
* **range-area:** color_threshold colors a band ([3f91c3e](https://github.com/tvcsantos/echarts-card/commit/3f91c3eceef5b61410d2859fab841b95f3eadd86))
* **series:** offset in chart spans (-1span) that follows the range selector ([e052e7d](https://github.com/tvcsantos/echarts-card/commit/e052e7dbcfa3c0f673d93e8c1c886bbeabd896c0)), closes [RomRider/apexcharts-card#1305](https://github.com/RomRider/apexcharts-card/issues/1305)
* **show:** `show.background: false` takes the card's background, border and shadow away ([fa203e1](https://github.com/tvcsantos/echarts-card/commit/fa203e141981661b5362d77d3dc9b62a25b66812)), closes [RomRider/apexcharts-card#1275](https://github.com/RomRider/apexcharts-card/issues/1275)
* **statistics:** lines with 5-minute statistics show the hourly ones where Home Assistant deleted them ([723fbed](https://github.com/tvcsantos/echarts-card/commit/723fbedc0164f0be1b30c642c5f63573e84172ff)), closes [RomRider/apexcharts-card#1307](https://github.com/RomRider/apexcharts-card/issues/1307)
* the card keeps its chart when JavaScript code changes its options ([a392641](https://github.com/tvcsantos/echarts-card/commit/a3926413d900212c3ea5485c40413a65a5f93e6b)), closes [RomRider/apexcharts-card#1294](https://github.com/RomRider/apexcharts-card/issues/1294)
* the card's own texts are translated into Home Assistant's languages ([3eb805e](https://github.com/tvcsantos/echarts-card/commit/3eb805e03e657ff421f17d0da122ab98b7f2ff47)), closes [RomRider/apexcharts-card#1281](https://github.com/RomRider/apexcharts-card/issues/1281)
* version 4.0, with the look of Home Assistant's own charts by default ([a9021ab](https://github.com/tvcsantos/echarts-card/commit/a9021ab93b642e47f3532dd67232a85c530a1c13))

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

* **yaxis:** force_nice_scale rounds the bounds the card computes, and lines up the ticks of the axes ([e804bf8](https://github.com/tvcsantos/echarts-card/commit/e804bf88603ad23a0a27689aab1c286fddebc6b8)), closes [RomRider/apexcharts-card#1165](https://github.com/RomRider/apexcharts-card/issues/1165)
* **zoom:** Esc zooms back out, or drops the selection being drawn ([1b710d1](https://github.com/tvcsantos/echarts-card/commit/1b710d1e51ddbec34cd812ad14fbfa7c00dfd769))

### Bug Fixes

* **candlestick:** header stats change from the first open, min and max from the lows and highs ([70edb1b](https://github.com/tvcsantos/echarts-card/commit/70edb1b7199e4326a19dae32f220bec3a5df71aa)), closes [RomRider/apexcharts-card#1273](https://github.com/RomRider/apexcharts-card/issues/1273)
* cards inside Tabbed Card and similar containers no longer go blank ([d1572b2](https://github.com/tvcsantos/echarts-card/commit/d1572b2ab8b34b607133b3ce429a142c04656dd4)), closes [RomRider/apexcharts-card#1301](https://github.com/RomRider/apexcharts-card/issues/1301)
* **compare:** series keep their index when comparing periods ([af59282](https://github.com/tvcsantos/echarts-card/commit/af592827986fe7b85b51d0ca7d4e60beb04f8864)), closes [RomRider/apexcharts-card#1293](https://github.com/RomRider/apexcharts-card/issues/1293)
* **compare:** the header compares a forecast's value with the same moment of the compared period ([0da8f45](https://github.com/tvcsantos/echarts-card/commit/0da8f45cb7eb77c0097a8b4bd00902ecdd1efea4)), closes [RomRider/apexcharts-card#1311](https://github.com/RomRider/apexcharts-card/issues/1311)
* draw the first group_by column when a dataZoom is on the time axis ([871f0e6](https://github.com/tvcsantos/echarts-card/commit/871f0e67e629e0be370970e7badb045eda323624)), closes [#5](https://github.com/tvcsantos/echarts-card/issues/5)
* **layout:** charts take the whole main column again in a sidebar view with an empty sidebar ([e0dd2f8](https://github.com/tvcsantos/echarts-card/commit/e0dd2f83da13f5873b850244a762a4373ab19b1f)), closes [RomRider/apexcharts-card#1310](https://github.com/RomRider/apexcharts-card/issues/1310)
* **layout:** hovering a series in the header fades the y axes of the other series too ([55fa429](https://github.com/tvcsantos/echarts-card/commit/55fa429f8c9e41f2c69ce9dd7f4636999439aa90)), closes [RomRider/apexcharts-card#1230](https://github.com/RomRider/apexcharts-card/issues/1230)
* **layout:** hovering a series in the header or the legend fades the others ([606fef1](https://github.com/tvcsantos/echarts-card/commit/606fef102a50e6df787e5e09dab509c9d3234683)), closes [RomRider/apexcharts-card#1230](https://github.com/RomRider/apexcharts-card/issues/1230)
* **range_selector:** going back further than the history shows hourly statistics instead of an empty chart ([ed79666](https://github.com/tvcsantos/echarts-card/commit/ed796666283383f8745c2b88984935e7a2cff0d7)), closes [RomRider/apexcharts-card#1298](https://github.com/RomRider/apexcharts-card/issues/1298)
* **range_selector:** the calendar's dates and hours follow the formats of the Home Assistant profile ([294e4df](https://github.com/tvcsantos/echarts-card/commit/294e4df0f5cc74cfef7546897b5fee0f5bc43364)), closes [RomRider/apexcharts-card#1295](https://github.com/RomRider/apexcharts-card/issues/1295)
* **range-area:** fill a band whose lower edge goes below 0 ([b83badc](https://github.com/tvcsantos/echarts-card/commit/b83badc78272ad5d5aadaf467012cd7ba8541052))
* **sections:** charts fit their cell under Home Assistant's title, and with grid_options.rows: auto ([3da5f70](https://github.com/tvcsantos/echarts-card/commit/3da5f70011a5c25b83614e8bf7eec0f77fdbb24f)), closes [RomRider/apexcharts-card#1318](https://github.com/RomRider/apexcharts-card/issues/1318)
* **series:** a line with extend_to or a band no longer stops the chart when none of its points has a date in it ([979e81e](https://github.com/tvcsantos/echarts-card/commit/979e81e466873ec246a272eb8741377c141fa27f)), closes [RomRider/apexcharts-card#1296](https://github.com/RomRider/apexcharts-card/issues/1296)
* **statistics:** lines from statistics go from edge to edge of the chart ([85d87e0](https://github.com/tvcsantos/echarts-card/commit/85d87e041ce19d3a09c60cfd1704cd5702c593bc)), closes [RomRider/apexcharts-card#1303](https://github.com/RomRider/apexcharts-card/issues/1303)
* **sync:** sync.tooltip: false hides the card's tooltip when another card is hovered ([db21e8a](https://github.com/tvcsantos/echarts-card/commit/db21e8aa6aecb5a6a2984eb5e248c3ecaafcfee6))
* **tooltip:** a custom tooltip's rows carry dataPointIndex, the point's index in its series ([366dea2](https://github.com/tvcsantos/echarts-card/commit/366dea28aa0ab792a81d68c997d58a94898c1ffb)), closes [RomRider/apexcharts-card#1254](https://github.com/RomRider/apexcharts-card/issues/1254)
* **tooltip:** every point the tooltip lists is marked, and a column across a gap isn't listed ([de39833](https://github.com/tvcsantos/echarts-card/commit/de3983360e031f3ee6fe19950819d0175390c77e)), closes [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229)
* **tooltip:** modern_tooltip.custom isn't called when no series has a value ([a276b2c](https://github.com/tvcsantos/echarts-card/commit/a276b2cbe2a02a8d44e2ee9861fe70ab56669c43)), closes [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229)
* **tooltip:** no colon after the series' names, their values aligned on the right ([fb29a8a](https://github.com/tvcsantos/echarts-card/commit/fb29a8a793ebfe7aaef48b2a2719ba523a1f6c8e)), closes [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229)
* **tooltip:** the tooltip stays beside the pointer, and further from a finger on phones ([fc787bf](https://github.com/tvcsantos/echarts-card/commit/fc787bf81161aa247b64c474a7870e4d7e52486d)), closes [RomRider/apexcharts-card#1270](https://github.com/RomRider/apexcharts-card/issues/1270)
* **zoom:** drawing the chart again keeps its zoom ([484f492](https://github.com/tvcsantos/echarts-card/commit/484f49284952ac9766cc1400b378d32c988a8246))
* **zoom:** lines reach the edges of a zoomed window and of the brush's selection ([0b3b8c1](https://github.com/tvcsantos/echarts-card/commit/0b3b8c10edacfe1a61af97cd851e0c89efdb3a53))
* **zoom:** timelines don't zoom, and a chart without zoom follows its sync group's ([e991c4b](https://github.com/tvcsantos/echarts-card/commit/e991c4b5958d710cd1ca2aca02b3cc906d7dd59c))

### Documentation

* a documentation website, ported from upstream apexcharts-card 3.0.0-dev ([11892a3](https://github.com/tvcsantos/echarts-card/commit/11892a3a6ac16209e9a27bd713ca7ba4be334a77))
* a log of the syncs with upstream apexcharts-card ([1613a9f](https://github.com/tvcsantos/echarts-card/commit/1613a9fc462811ea751e28c5b70a2073a1fb5984))
* a Version 4.0 section with what's new and the migration guide ([dbbd13f](https://github.com/tvcsantos/echarts-card/commit/dbbd13f96ed7cdac706854020ba0aa98966dbfa2)), closes [RomRider/apexcharts-card#1304](https://github.com/RomRider/apexcharts-card/issues/1304)
* apexcharts-card is maintained again, and a link to the community forum topic ([0d92144](https://github.com/tvcsantos/echarts-card/commit/0d92144eddc125bbefa99e41d5c2c8b8b36c7213)), closes [RomRider/apexcharts-card#1129](https://github.com/RomRider/apexcharts-card/issues/1129)
* keep the changelog out of the search results ([c35d72f](https://github.com/tvcsantos/echarts-card/commit/c35d72f9956bc44d585458f35cc90577cf5a9ac8)), closes [RomRider/apexcharts-card#1280](https://github.com/RomRider/apexcharts-card/issues/1280)
* **main:** locale also sets the language of the card's own texts ([b1ad795](https://github.com/tvcsantos/echarts-card/commit/b1ad79519743d70c5a80544bd6b5c8ea8ffc35a0)), closes [RomRider/apexcharts-card#1281](https://github.com/RomRider/apexcharts-card/issues/1281)
* migration guide from v3 to v4 ([b55dc23](https://github.com/tvcsantos/echarts-card/commit/b55dc2331383be61c5ec187c0ae0750b2bdd8a0d)), closes [RomRider/apexcharts-card#1289](https://github.com/RomRider/apexcharts-card/issues/1289)
* no NEXT_VERSION in the docs ([ace024c](https://github.com/tvcsantos/echarts-card/commit/ace024cb2eaa59d6d1e88af8a43b84e27369f6a2)), closes [RomRider/apexcharts-card#1265](https://github.com/RomRider/apexcharts-card/issues/1265)
* pictures of compare, the compare menu and buttons of other cards, drawn with ECharts ([3603818](https://github.com/tvcsantos/echarts-card/commit/3603818093f87d98e4f9f95f02a05c47333340e9)), closes [RomRider/apexcharts-card#1306](https://github.com/RomRider/apexcharts-card/issues/1306)
* pictures of the calendar, the range bar, compare and the energy date picker, drawn with ECharts ([f64269f](https://github.com/tvcsantos/echarts-card/commit/f64269f968f5714b02fb4999e00302e8570817bd))
* **sync:** downsampled candlesticks and bands, and the zoom kept on a redraw, in the log ([79ab1da](https://github.com/tvcsantos/echarts-card/commit/79ab1dae9ababce8796c56f30d7697ebc3b94341))
* **sync:** log the locale row fix under 3.0.0-dev.10 ([90f2c6e](https://github.com/tvcsantos/echarts-card/commit/90f2c6e33d9268f80a3562fbb3348063e15f234e))
* **sync:** the CI fixes of [RomRider/apexcharts-card#1154](https://github.com/RomRider/apexcharts-card/issues/1154), [RomRider/apexcharts-card#1151](https://github.com/RomRider/apexcharts-card/issues/1151) and [RomRider/apexcharts-card#1159](https://github.com/RomRider/apexcharts-card/issues/1159) in the log, and the right releases and PRs of four left-out items ([1f0f4c4](https://github.com/tvcsantos/echarts-card/commit/1f0f4c42b58dd52853ee13a5ebaeff28cf862657))
* **sync:** the folders came in 3.0.0-dev.11, taken ahead, and the custom tooltip's dataPointIndex and w in the log ([e741899](https://github.com/tvcsantos/echarts-card/commit/e7418990c201046261bf7ab20e4678481b3dbe42))
* **sync:** the left out items sorted again, and what they became, in the log ([fd3a2a6](https://github.com/tvcsantos/echarts-card/commit/fd3a2a6d03e9445e7ee24ce90c7b286dd0783207))
* **sync:** the rest of [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229) and [RomRider/apexcharts-card#1230](https://github.com/RomRider/apexcharts-card/issues/1230), and the sync.tooltip fix, in the log ([96c6d59](https://github.com/tvcsantos/echarts-card/commit/96c6d5954859d1234ff1c03e3fcc3042b527c2cc))
* **sync:** the zoom fix in the log ([8d476dc](https://github.com/tvcsantos/echarts-card/commit/8d476dca6e3292b59f0ed1a12a4a1513e7676493))
* **sync:** upstream 3.0.0, [RomRider/apexcharts-card#1310](https://github.com/RomRider/apexcharts-card/issues/1310) and [RomRider/apexcharts-card#1311](https://github.com/RomRider/apexcharts-card/issues/1311) in the log ([7786960](https://github.com/tvcsantos/echarts-card/commit/77869604ec11f6859ae0b01057ec4b91109ca21e))
* the 13 older pictures, drawn with ECharts ([522ab37](https://github.com/tvcsantos/echarts-card/commit/522ab379e6854a192521ff97df8f10ecaa296a24))
* the main picture shows the new header title, drawn with ECharts ([6253b9d](https://github.com/tvcsantos/echarts-card/commit/6253b9d0eafeeec8c12ff054cfd84a000d542368)), closes [RomRider/apexcharts-card#1283](https://github.com/RomRider/apexcharts-card/issues/1283)
* **tooltip:** the highlighted points, which series show, and where the tooltip stands ([914d012](https://github.com/tvcsantos/echarts-card/commit/914d012c0c491b5b36d9e0a598533310cd79f78e))
* **upstream-sync:** say plainly what upstream's ApexCharts axis and series helpers do, and what the fork does instead ([ac10825](https://github.com/tvcsantos/echarts-card/commit/ac108251a558ef30a50a9f231c18043e80ed4126))
* **upstream-sync:** say plainly what was ported of the series hiding, fading and reordering ([e768488](https://github.com/tvcsantos/echarts-card/commit/e76848814e1fc82848ece4a36c665789bbd3d321))
* **upstream-sync:** say plainly why the brush fix for sections views isn't needed ([f6fff7f](https://github.com/tvcsantos/echarts-card/commit/f6fff7f69a5e5368626415b567278efbc072bf4f))
* **upstream-sync:** scripts/test-worktree.sh is ported ([ddbcbef](https://github.com/tvcsantos/echarts-card/commit/ddbcbefb0dba4ee6ea79119d88bc7ec8d29ae89f))
* **upstream-sync:** the development environment and the docs tooling are ported ([f5b0fa9](https://github.com/tvcsantos/echarts-card/commit/f5b0fa9d2865a90eb781aeb07b03f7e614e1bb33))
* **upstream-sync:** the documentation website of dev.5 to dev.9 is listed as ported ([3230713](https://github.com/tvcsantos/echarts-card/commit/3230713fba5b13bfd0c2c76c75825d3a190c37e6))
* **upstream-sync:** the tooltip's placement and Esc are ported, and the log is corrected ([9086f13](https://github.com/tvcsantos/echarts-card/commit/9086f13788d58dbd1189dbb3bafb171cef35b5e0)), closes [RomRider/apexcharts-card#1270](https://github.com/RomRider/apexcharts-card/issues/1270)
* **upstream-sync:** the tooltip's points, the fading and NEXT_VERSION are ported, and Left out is corrected ([bfa13cf](https://github.com/tvcsantos/echarts-card/commit/bfa13cf089fb436c44a0d4fc14bf0ae9a276b7e4)), closes [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229) [RomRider/apexcharts-card#1230](https://github.com/RomRider/apexcharts-card/issues/1230) [RomRider/apexcharts-card#1265](https://github.com/RomRider/apexcharts-card/issues/1265) [RomRider/apexcharts-card#1265](https://github.com/RomRider/apexcharts-card/issues/1265) [RomRider/apexcharts-card#1240](https://github.com/RomRider/apexcharts-card/issues/1240)
* **upstream-sync:** upstream's pictures are ported, as echarts-card screenshots ([82958ca](https://github.com/tvcsantos/echarts-card/commit/82958cacff5ad4f277ff83eaf61b23d5dcb3cc27))
* **upstream-sync:** upstream's test dashboard is ported ([079793b](https://github.com/tvcsantos/echarts-card/commit/079793b5e0bac9cd2d43b4375f101631e2367707))

### Chores

* merge upstream apexcharts-card 3.0.0-dev.7 to dev.9, ported to ECharts ([c73e96e](https://github.com/tvcsantos/echarts-card/commit/c73e96e4ddf8cb27a409265fc994131cc5bc6e1c)), closes [RomRider/apexcharts-card#1269](https://github.com/RomRider/apexcharts-card/issues/1269)

## [4.0.0-dev.1](https://github.com/tvcsantos/echarts-card/compare/v3.1.1-dev.1...v4.0.0-dev.1) (2026-12-14)

### ⚠ BREAKING CHANGES

* version 4.0, with the look of Home Assistant's own charts by default
* range_selector.navigation.step and navigation.max are removed: set `step` and `max` on the presets instead ([RomRider/apexcharts-card#1269](https://github.com/RomRider/apexcharts-card/issues/1269))

### Features

* [[[ ]]] JavaScript code in any option, like button-card ([8392daa](https://github.com/tvcsantos/echarts-card/commit/8392daadebd7bb5a508a5e0efe0d13ca153fe372)), closes [RomRider/apexcharts-card#1288](https://github.com/RomRider/apexcharts-card/issues/1288)
* **actions:** buttons of other cards can hide, show or isolate series in the charts ([5cfb2df](https://github.com/tvcsantos/echarts-card/commit/5cfb2dfc9b6737e5bfafb6f6aed78bc131c06a89)), closes [RomRider/apexcharts-card#1302](https://github.com/RomRider/apexcharts-card/issues/1302)
* charts that start before the history show the hourly statistics of the entity ([743bd3e](https://github.com/tvcsantos/echarts-card/commit/743bd3ebfd0bb9ec07160f5f4f30bcc8fae2d864)), closes [RomRider/apexcharts-card#1297](https://github.com/RomRider/apexcharts-card/issues/1297)
* **compare:** `compare` draws a series again over its previous periods ([70d34c4](https://github.com/tvcsantos/echarts-card/commit/70d34c4e77e3f57957402afa64e6ab1150958eb3)), closes [RomRider/apexcharts-card#1279](https://github.com/RomRider/apexcharts-card/issues/1279)
* **compare:** compare with last year, and tick several periods in the range selector ([6d75bd5](https://github.com/tvcsantos/echarts-card/commit/6d75bd54d88293406dc8e6b1c474694608fa1f0f)), closes [RomRider/apexcharts-card#1306](https://github.com/RomRider/apexcharts-card/issues/1306)
* **downsample:** candlesticks and bands merge neighbouring points ([cc948f8](https://github.com/tvcsantos/echarts-card/commit/cc948f8177e2f4a2e22ea01c0612b479870cbace)), closes [RomRider/apexcharts-card#1274](https://github.com/RomRider/apexcharts-card/issues/1274)
* **downsample:** draw fewer points for long series, with the detail back on zoom ([6ec2d7c](https://github.com/tvcsantos/echarts-card/commit/6ec2d7c1308924a129712aca7c3413424265ceaa)), closes [RomRider/apexcharts-card#1274](https://github.com/RomRider/apexcharts-card/issues/1274)
* **echarts_config:** a list in series follows the card's series, with compare and bands ([25a7249](https://github.com/tvcsantos/echarts-card/commit/25a72492958b3015eb36fd974a5fab9e93ccc237))
* **energy_date_selection:** charts follow Home Assistant's energy date picker ([9c9882b](https://github.com/tvcsantos/echarts-card/commit/9c9882bcea53c9e099b0390d72484783d62b4640)), closes [RomRider/apexcharts-card#1278](https://github.com/RomRider/apexcharts-card/issues/1278)
* **header:** the title looks like Home Assistant's Heading card title ([fa0ae48](https://github.com/tvcsantos/echarts-card/commit/fa0ae4850af2300403848d138b42f250836151d4)), closes [RomRider/apexcharts-card#1282](https://github.com/RomRider/apexcharts-card/issues/1282)
* **layout:** no legend in the modern layout ([f87a579](https://github.com/tvcsantos/echarts-card/commit/f87a5791043529fb5813f65415cbd53fa1b8231f)), closes [RomRider/apexcharts-card#1286](https://github.com/RomRider/apexcharts-card/issues/1286)
* **range_selector:** a `calendar` preset to pick any period, its sampling, or one of a list of ranges ([fa79bf3](https://github.com/tvcsantos/echarts-card/commit/fa79bf38aa72a34aa609a71bb428256ab338ca1f)), closes [RomRider/apexcharts-card#1276](https://github.com/RomRider/apexcharts-card/issues/1276)
* **range_selector:** a card without series is a range bar driving its sync group ([2464240](https://github.com/tvcsantos/echarts-card/commit/24642407788582e6116d7315834f347a791a4a01)), closes [RomRider/apexcharts-card#1277](https://github.com/RomRider/apexcharts-card/issues/1277)
* **range_selector:** compare control for previous periods ([f801497](https://github.com/tvcsantos/echarts-card/commit/f801497a94cfab13f690072a41b425dac84426a7)), closes [RomRider/apexcharts-card#1287](https://github.com/RomRider/apexcharts-card/issues/1287)
* **range-area:** color_threshold colors a band ([3f91c3e](https://github.com/tvcsantos/echarts-card/commit/3f91c3eceef5b61410d2859fab841b95f3eadd86))
* **series:** offset in chart spans (-1span) that follows the range selector ([e052e7d](https://github.com/tvcsantos/echarts-card/commit/e052e7dbcfa3c0f673d93e8c1c886bbeabd896c0)), closes [RomRider/apexcharts-card#1305](https://github.com/RomRider/apexcharts-card/issues/1305)
* **show:** `show.background: false` takes the card's background, border and shadow away ([fa203e1](https://github.com/tvcsantos/echarts-card/commit/fa203e141981661b5362d77d3dc9b62a25b66812)), closes [RomRider/apexcharts-card#1275](https://github.com/RomRider/apexcharts-card/issues/1275)
* **statistics:** lines with 5-minute statistics show the hourly ones where Home Assistant deleted them ([723fbed](https://github.com/tvcsantos/echarts-card/commit/723fbedc0164f0be1b30c642c5f63573e84172ff)), closes [RomRider/apexcharts-card#1307](https://github.com/RomRider/apexcharts-card/issues/1307)
* the card keeps its chart when JavaScript code changes its options ([a392641](https://github.com/tvcsantos/echarts-card/commit/a3926413d900212c3ea5485c40413a65a5f93e6b)), closes [RomRider/apexcharts-card#1294](https://github.com/RomRider/apexcharts-card/issues/1294)
* the card's own texts are translated into Home Assistant's languages ([3eb805e](https://github.com/tvcsantos/echarts-card/commit/3eb805e03e657ff421f17d0da122ab98b7f2ff47)), closes [RomRider/apexcharts-card#1281](https://github.com/RomRider/apexcharts-card/issues/1281)
* version 4.0, with the look of Home Assistant's own charts by default ([a9021ab](https://github.com/tvcsantos/echarts-card/commit/a9021ab93b642e47f3532dd67232a85c530a1c13))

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

* **yaxis:** force_nice_scale rounds the bounds the card computes, and lines up the ticks of the axes ([e804bf8](https://github.com/tvcsantos/echarts-card/commit/e804bf88603ad23a0a27689aab1c286fddebc6b8)), closes [RomRider/apexcharts-card#1165](https://github.com/RomRider/apexcharts-card/issues/1165)
* **zoom:** Esc zooms back out, or drops the selection being drawn ([1b710d1](https://github.com/tvcsantos/echarts-card/commit/1b710d1e51ddbec34cd812ad14fbfa7c00dfd769))

### Bug Fixes

* **candlestick:** header stats change from the first open, min and max from the lows and highs ([70edb1b](https://github.com/tvcsantos/echarts-card/commit/70edb1b7199e4326a19dae32f220bec3a5df71aa)), closes [RomRider/apexcharts-card#1273](https://github.com/RomRider/apexcharts-card/issues/1273)
* cards inside Tabbed Card and similar containers no longer go blank ([d1572b2](https://github.com/tvcsantos/echarts-card/commit/d1572b2ab8b34b607133b3ce429a142c04656dd4)), closes [RomRider/apexcharts-card#1301](https://github.com/RomRider/apexcharts-card/issues/1301)
* **compare:** series keep their index when comparing periods ([af59282](https://github.com/tvcsantos/echarts-card/commit/af592827986fe7b85b51d0ca7d4e60beb04f8864)), closes [RomRider/apexcharts-card#1293](https://github.com/RomRider/apexcharts-card/issues/1293)
* **compare:** the header compares a forecast's value with the same moment of the compared period ([0da8f45](https://github.com/tvcsantos/echarts-card/commit/0da8f45cb7eb77c0097a8b4bd00902ecdd1efea4)), closes [RomRider/apexcharts-card#1311](https://github.com/RomRider/apexcharts-card/issues/1311)
* **layout:** charts take the whole main column again in a sidebar view with an empty sidebar ([e0dd2f8](https://github.com/tvcsantos/echarts-card/commit/e0dd2f83da13f5873b850244a762a4373ab19b1f)), closes [RomRider/apexcharts-card#1310](https://github.com/RomRider/apexcharts-card/issues/1310)
* **layout:** hovering a series in the header fades the y axes of the other series too ([55fa429](https://github.com/tvcsantos/echarts-card/commit/55fa429f8c9e41f2c69ce9dd7f4636999439aa90)), closes [RomRider/apexcharts-card#1230](https://github.com/RomRider/apexcharts-card/issues/1230)
* **layout:** hovering a series in the header or the legend fades the others ([606fef1](https://github.com/tvcsantos/echarts-card/commit/606fef102a50e6df787e5e09dab509c9d3234683)), closes [RomRider/apexcharts-card#1230](https://github.com/RomRider/apexcharts-card/issues/1230)
* **range_selector:** going back further than the history shows hourly statistics instead of an empty chart ([ed79666](https://github.com/tvcsantos/echarts-card/commit/ed796666283383f8745c2b88984935e7a2cff0d7)), closes [RomRider/apexcharts-card#1298](https://github.com/RomRider/apexcharts-card/issues/1298)
* **range_selector:** the calendar's dates and hours follow the formats of the Home Assistant profile ([294e4df](https://github.com/tvcsantos/echarts-card/commit/294e4df0f5cc74cfef7546897b5fee0f5bc43364)), closes [RomRider/apexcharts-card#1295](https://github.com/RomRider/apexcharts-card/issues/1295)
* **range-area:** fill a band whose lower edge goes below 0 ([b83badc](https://github.com/tvcsantos/echarts-card/commit/b83badc78272ad5d5aadaf467012cd7ba8541052))
* **sections:** charts fit their cell under Home Assistant's title, and with grid_options.rows: auto ([3da5f70](https://github.com/tvcsantos/echarts-card/commit/3da5f70011a5c25b83614e8bf7eec0f77fdbb24f)), closes [RomRider/apexcharts-card#1318](https://github.com/RomRider/apexcharts-card/issues/1318)
* **series:** a line with extend_to or a band no longer stops the chart when none of its points has a date in it ([979e81e](https://github.com/tvcsantos/echarts-card/commit/979e81e466873ec246a272eb8741377c141fa27f)), closes [RomRider/apexcharts-card#1296](https://github.com/RomRider/apexcharts-card/issues/1296)
* **statistics:** lines from statistics go from edge to edge of the chart ([85d87e0](https://github.com/tvcsantos/echarts-card/commit/85d87e041ce19d3a09c60cfd1704cd5702c593bc)), closes [RomRider/apexcharts-card#1303](https://github.com/RomRider/apexcharts-card/issues/1303)
* **sync:** sync.tooltip: false hides the card's tooltip when another card is hovered ([db21e8a](https://github.com/tvcsantos/echarts-card/commit/db21e8aa6aecb5a6a2984eb5e248c3ecaafcfee6))
* **tooltip:** a custom tooltip's rows carry dataPointIndex, the point's index in its series ([366dea2](https://github.com/tvcsantos/echarts-card/commit/366dea28aa0ab792a81d68c997d58a94898c1ffb)), closes [RomRider/apexcharts-card#1254](https://github.com/RomRider/apexcharts-card/issues/1254)
* **tooltip:** every point the tooltip lists is marked, and a column across a gap isn't listed ([de39833](https://github.com/tvcsantos/echarts-card/commit/de3983360e031f3ee6fe19950819d0175390c77e)), closes [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229)
* **tooltip:** modern_tooltip.custom isn't called when no series has a value ([a276b2c](https://github.com/tvcsantos/echarts-card/commit/a276b2cbe2a02a8d44e2ee9861fe70ab56669c43)), closes [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229)
* **tooltip:** no colon after the series' names, their values aligned on the right ([fb29a8a](https://github.com/tvcsantos/echarts-card/commit/fb29a8a793ebfe7aaef48b2a2719ba523a1f6c8e)), closes [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229)
* **tooltip:** the tooltip stays beside the pointer, and further from a finger on phones ([fc787bf](https://github.com/tvcsantos/echarts-card/commit/fc787bf81161aa247b64c474a7870e4d7e52486d)), closes [RomRider/apexcharts-card#1270](https://github.com/RomRider/apexcharts-card/issues/1270)
* **zoom:** drawing the chart again keeps its zoom ([484f492](https://github.com/tvcsantos/echarts-card/commit/484f49284952ac9766cc1400b378d32c988a8246))
* **zoom:** lines reach the edges of a zoomed window and of the brush's selection ([0b3b8c1](https://github.com/tvcsantos/echarts-card/commit/0b3b8c10edacfe1a61af97cd851e0c89efdb3a53))
* **zoom:** timelines don't zoom, and a chart without zoom follows its sync group's ([e991c4b](https://github.com/tvcsantos/echarts-card/commit/e991c4b5958d710cd1ca2aca02b3cc906d7dd59c))

### Documentation

* a documentation website, ported from upstream apexcharts-card 3.0.0-dev ([11892a3](https://github.com/tvcsantos/echarts-card/commit/11892a3a6ac16209e9a27bd713ca7ba4be334a77))
* a log of the syncs with upstream apexcharts-card ([1613a9f](https://github.com/tvcsantos/echarts-card/commit/1613a9fc462811ea751e28c5b70a2073a1fb5984))
* a Version 4.0 section with what's new and the migration guide ([dbbd13f](https://github.com/tvcsantos/echarts-card/commit/dbbd13f96ed7cdac706854020ba0aa98966dbfa2)), closes [RomRider/apexcharts-card#1304](https://github.com/RomRider/apexcharts-card/issues/1304)
* apexcharts-card is maintained again, and a link to the community forum topic ([0d92144](https://github.com/tvcsantos/echarts-card/commit/0d92144eddc125bbefa99e41d5c2c8b8b36c7213)), closes [RomRider/apexcharts-card#1129](https://github.com/RomRider/apexcharts-card/issues/1129)
* keep the changelog out of the search results ([c35d72f](https://github.com/tvcsantos/echarts-card/commit/c35d72f9956bc44d585458f35cc90577cf5a9ac8)), closes [RomRider/apexcharts-card#1280](https://github.com/RomRider/apexcharts-card/issues/1280)
* **main:** locale also sets the language of the card's own texts ([b1ad795](https://github.com/tvcsantos/echarts-card/commit/b1ad79519743d70c5a80544bd6b5c8ea8ffc35a0)), closes [RomRider/apexcharts-card#1281](https://github.com/RomRider/apexcharts-card/issues/1281)
* migration guide from v3 to v4 ([b55dc23](https://github.com/tvcsantos/echarts-card/commit/b55dc2331383be61c5ec187c0ae0750b2bdd8a0d)), closes [RomRider/apexcharts-card#1289](https://github.com/RomRider/apexcharts-card/issues/1289)
* no NEXT_VERSION in the docs ([ace024c](https://github.com/tvcsantos/echarts-card/commit/ace024cb2eaa59d6d1e88af8a43b84e27369f6a2)), closes [RomRider/apexcharts-card#1265](https://github.com/RomRider/apexcharts-card/issues/1265)
* pictures of compare, the compare menu and buttons of other cards, drawn with ECharts ([3603818](https://github.com/tvcsantos/echarts-card/commit/3603818093f87d98e4f9f95f02a05c47333340e9)), closes [RomRider/apexcharts-card#1306](https://github.com/RomRider/apexcharts-card/issues/1306)
* pictures of the calendar, the range bar, compare and the energy date picker, drawn with ECharts ([f64269f](https://github.com/tvcsantos/echarts-card/commit/f64269f968f5714b02fb4999e00302e8570817bd))
* **sync:** downsampled candlesticks and bands, and the zoom kept on a redraw, in the log ([79ab1da](https://github.com/tvcsantos/echarts-card/commit/79ab1dae9ababce8796c56f30d7697ebc3b94341))
* **sync:** log the locale row fix under 3.0.0-dev.10 ([90f2c6e](https://github.com/tvcsantos/echarts-card/commit/90f2c6e33d9268f80a3562fbb3348063e15f234e))
* **sync:** the CI fixes of [RomRider/apexcharts-card#1154](https://github.com/RomRider/apexcharts-card/issues/1154), [RomRider/apexcharts-card#1151](https://github.com/RomRider/apexcharts-card/issues/1151) and [RomRider/apexcharts-card#1159](https://github.com/RomRider/apexcharts-card/issues/1159) in the log, and the right releases and PRs of four left-out items ([1f0f4c4](https://github.com/tvcsantos/echarts-card/commit/1f0f4c42b58dd52853ee13a5ebaeff28cf862657))
* **sync:** the folders came in 3.0.0-dev.11, taken ahead, and the custom tooltip's dataPointIndex and w in the log ([e741899](https://github.com/tvcsantos/echarts-card/commit/e7418990c201046261bf7ab20e4678481b3dbe42))
* **sync:** the left out items sorted again, and what they became, in the log ([fd3a2a6](https://github.com/tvcsantos/echarts-card/commit/fd3a2a6d03e9445e7ee24ce90c7b286dd0783207))
* **sync:** the rest of [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229) and [RomRider/apexcharts-card#1230](https://github.com/RomRider/apexcharts-card/issues/1230), and the sync.tooltip fix, in the log ([96c6d59](https://github.com/tvcsantos/echarts-card/commit/96c6d5954859d1234ff1c03e3fcc3042b527c2cc))
* **sync:** the zoom fix in the log ([8d476dc](https://github.com/tvcsantos/echarts-card/commit/8d476dca6e3292b59f0ed1a12a4a1513e7676493))
* **sync:** upstream 3.0.0, [RomRider/apexcharts-card#1310](https://github.com/RomRider/apexcharts-card/issues/1310) and [RomRider/apexcharts-card#1311](https://github.com/RomRider/apexcharts-card/issues/1311) in the log ([7786960](https://github.com/tvcsantos/echarts-card/commit/77869604ec11f6859ae0b01057ec4b91109ca21e))
* the 13 older pictures, drawn with ECharts ([522ab37](https://github.com/tvcsantos/echarts-card/commit/522ab379e6854a192521ff97df8f10ecaa296a24))
* the main picture shows the new header title, drawn with ECharts ([6253b9d](https://github.com/tvcsantos/echarts-card/commit/6253b9d0eafeeec8c12ff054cfd84a000d542368)), closes [RomRider/apexcharts-card#1283](https://github.com/RomRider/apexcharts-card/issues/1283)
* **tooltip:** the highlighted points, which series show, and where the tooltip stands ([914d012](https://github.com/tvcsantos/echarts-card/commit/914d012c0c491b5b36d9e0a598533310cd79f78e))
* **upstream-sync:** say plainly what upstream's ApexCharts axis and series helpers do, and what the fork does instead ([ac10825](https://github.com/tvcsantos/echarts-card/commit/ac108251a558ef30a50a9f231c18043e80ed4126))
* **upstream-sync:** say plainly what was ported of the series hiding, fading and reordering ([e768488](https://github.com/tvcsantos/echarts-card/commit/e76848814e1fc82848ece4a36c665789bbd3d321))
* **upstream-sync:** say plainly why the brush fix for sections views isn't needed ([f6fff7f](https://github.com/tvcsantos/echarts-card/commit/f6fff7f69a5e5368626415b567278efbc072bf4f))
* **upstream-sync:** scripts/test-worktree.sh is ported ([ddbcbef](https://github.com/tvcsantos/echarts-card/commit/ddbcbefb0dba4ee6ea79119d88bc7ec8d29ae89f))
* **upstream-sync:** the development environment and the docs tooling are ported ([f5b0fa9](https://github.com/tvcsantos/echarts-card/commit/f5b0fa9d2865a90eb781aeb07b03f7e614e1bb33))
* **upstream-sync:** the documentation website of dev.5 to dev.9 is listed as ported ([3230713](https://github.com/tvcsantos/echarts-card/commit/3230713fba5b13bfd0c2c76c75825d3a190c37e6))
* **upstream-sync:** the tooltip's placement and Esc are ported, and the log is corrected ([9086f13](https://github.com/tvcsantos/echarts-card/commit/9086f13788d58dbd1189dbb3bafb171cef35b5e0)), closes [RomRider/apexcharts-card#1270](https://github.com/RomRider/apexcharts-card/issues/1270)
* **upstream-sync:** the tooltip's points, the fading and NEXT_VERSION are ported, and Left out is corrected ([bfa13cf](https://github.com/tvcsantos/echarts-card/commit/bfa13cf089fb436c44a0d4fc14bf0ae9a276b7e4)), closes [RomRider/apexcharts-card#1229](https://github.com/RomRider/apexcharts-card/issues/1229) [RomRider/apexcharts-card#1230](https://github.com/RomRider/apexcharts-card/issues/1230) [RomRider/apexcharts-card#1265](https://github.com/RomRider/apexcharts-card/issues/1265) [RomRider/apexcharts-card#1265](https://github.com/RomRider/apexcharts-card/issues/1265) [RomRider/apexcharts-card#1240](https://github.com/RomRider/apexcharts-card/issues/1240)
* **upstream-sync:** upstream's pictures are ported, as echarts-card screenshots ([82958ca](https://github.com/tvcsantos/echarts-card/commit/82958cacff5ad4f277ff83eaf61b23d5dcb3cc27))
* **upstream-sync:** upstream's test dashboard is ported ([079793b](https://github.com/tvcsantos/echarts-card/commit/079793b5e0bac9cd2d43b4375f101631e2367707))

### Chores

* merge upstream apexcharts-card 3.0.0-dev.7 to dev.9, ported to ECharts ([c73e96e](https://github.com/tvcsantos/echarts-card/commit/c73e96e4ddf8cb27a409265fc994131cc5bc6e1c)), closes [RomRider/apexcharts-card#1269](https://github.com/RomRider/apexcharts-card/issues/1269)

## [3.1.1-dev.1](https://github.com/tvcsantos/echarts-card/compare/v3.1.0...v3.1.1-dev.1) (2026-12-08)

### Bug Fixes

* draw the first group_by column when a dataZoom is on the time axis ([871f0e6](https://github.com/tvcsantos/echarts-card/commit/871f0e67e629e0be370970e7badb045eda323624)), closes [#5](https://github.com/tvcsantos/echarts-card/issues/5)

## [3.1.0](https://github.com/tvcsantos/echarts-card/compare/v3.0.2...v3.1.0) (2026-12-07)

### Features

* add the tooltip_date_format option for the date in the tooltip ([1c7462b](https://github.com/tvcsantos/echarts-card/commit/1c7462bee1b34576976cefd010b51ae35e15dfe6))

## [3.0.2](https://github.com/tvcsantos/echarts-card/compare/v3.0.1...v3.0.2) (2026-12-07)

### Bug Fixes

* include the license notices of every bundled package ([165831d](https://github.com/tvcsantos/echarts-card/commit/165831d037cabeb38a6bfd36c63ebb399c502ee1))
* record the optional picomatch peer in the lockfile for npm 10 ([0bd9dfc](https://github.com/tvcsantos/echarts-card/commit/0bd9dfc91c6277211f36992b3ab5cbb086a92561))

## [3.0.1](https://github.com/tvcsantos/echarts-card/compare/v3.0.0...v3.0.1) (2026-12-07)

### Bug Fixes

* package ECharts Card for the Home Assistant Marketplace ([bba0c2c](https://github.com/tvcsantos/echarts-card/commit/bba0c2c8cfd12db43753cb31a3a5789891955635))
* retain ECharts license notices in the distributed bundle ([4bf55a2](https://github.com/tvcsantos/echarts-card/commit/4bf55a29ccc6cf9fe0a870c6d5abd9b7b20725b2))

## [3.0.0](https://github.com/tvcsantos/echarts-card/compare/v2.2.4...v3.0.0) (2026-12-05)

### ⚠ BREAKING CHANGES

* the card type is now `custom:echarts-card` and the bundle is
`echarts-card.js`. `apex_config` is no longer supported (the card shows an
error) and is replaced by `echarts_config` with ECharts options.
`apexcharts_card_templates` must be renamed to `echarts_card_templates`.

Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>

### Features

* replace ApexCharts with Apache ECharts and rename the card to echarts-card ([cda15a9](https://github.com/tvcsantos/echarts-card/commit/cda15a93fc709c602dc2f8fac731ba360316b092))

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
