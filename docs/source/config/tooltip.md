# `modern_tooltip` Options

The tooltip of a chart over time shows every series at the time under the mouse (see [below](#which-series-show)), and highlights the points it lists: a dot on each line or area, the column or the candle brighter. A range band gets no highlight. A line stands at that time. Charts over time are line and scatter charts: no `chart_type`, or `chart_type: line` or `scatter` (not `timeline`). On an [xy chart](../charts/xy.md), it shows the two values of the point under the mouse, and its hour, day or month. It is on with every `layout`, `classic` and `minimal` too: set `enabled: false` for ECharts' own tooltip.

| Name | Type | Default | Description |
| ---- | :--: | :-----: | ----------- |
| `enabled` | boolean | `true` | `false` shows ECharts' own tooltip instead, which only lists the series having a point at the time under the mouse. A `tooltip.formatter` in `echarts_config` always wins |
| `time_format` | string | | The time at the top of the tooltip. Either a [moment.js format](https://momentjs.com/docs/#/displaying/format/), eg. `ddd D MMM, HH:mm`, with the names of days and months in the card's language (the `locale` option, else Home Assistant's), or [`[[[ ]]]` code](../advanced/javascript.md) that returns the text, with `time` (a `Date`) and `hass`, eg. `[[[ return time.toLocaleTimeString(); ]]]`. Without it, the time is shown like on the rest of the card, following `locale`, `hours_12` and [`tooltip_date_format`](main.md#main-options), with the date when the chart covers more than one day. `time_format` replaces `tooltip_date_format`. Not used on [category charts](../charts/category.md), whose tooltip shows the slot's name, nor on [xy charts](../charts/xy.md) |
| `custom` | string | | [`[[[ ]]]` code](../advanced/javascript.md) that returns the tooltip's HTML, see [below](#custom-tooltip). If it returns nothing, or fails, the tooltip is the usual one |

## Which series show

The tooltip of a chart over time shows every series at the time under the mouse: for each, its point the nearest to that time. Over a column, it shows the column's value even when another series is drawn in front of it, and series with points at different times (eg. different `group_by` durations) show together. A series without a value at that time is left out, and so is a column or a candle away from the mouse, in a hole of its data: it shows only within half the spacing of its points. Lines and areas, drawn across holes, show their nearest point. A series with `show.in_tooltip: false` is left out too. With no value at all, there is no tooltip.

The tooltip stands beside the pointer, further from a finger than from a mouse so that the finger doesn't hide it, and stays inside the chart.

With `modern_tooltip.enabled: false`, the chart shows ECharts' own tooltip instead, which only lists the series having a point at the time under the mouse. A `tooltip.formatter` in `echarts_config` replaces both.

```yaml
type: custom:echarts-ha-card
modern_tooltip:
  time_format: ddd D MMM, HH:mm
series:
  - entity: sensor.temperature
```

## Custom tooltip

`custom` replaces the content of the tooltip with your own HTML, while the card keeps finding the series at the time under the mouse, highlighting them and placing the tooltip. It isn't called when no series has a value at that time: there is no tooltip. To only change how values are written, use the series' `float_precision`, `unit` or `show.as_duration`.

The code gets these values, by name:

| Name | Description |
| ---- | ----------- |
| `title` | The time at the top of the tooltip, formatted (see `time_format`). On a [category chart](../charts/category.md), the same as `category`. On an [xy chart](../charts/xy.md), the hour, the day or the month of the point |
| `time` | That time, a `Date`. Not set on a category chart, nor for a point of an xy chart that its `data_generator` returned as `[x, y]` |
| `category` | On a category chart, the name of the slot under the mouse. On a [heatmap](../charts/heatmap.md) with several rows for a series, the row and the column: `Mon · 14:00` |
| `x` | On an [xy chart](../charts/xy.md), what the point is drawn against: its `name`, its `value` (a number), its `text` (with the unit) and its `html` (its row in the default tooltip) |
| `rows` | The series the tooltip lists, in their order. On an xy chart, only that of the point under the mouse |
| `points` | Every visible series at that time, those with `show.in_tooltip: false` too: use it to show a series inside another one's row, or to compute something from several series. On an xy chart, the same as `rows` |
| `hass` | Home Assistant's `hass`, eg. `hass.states['sensor.voltage'].state` (its state now, not at that time) |

Each entry of `rows` and `points` has:

| Name | Description |
| ---- | ----------- |
| `seriesIndex` | The series' index in the chart (series with `show.in_chart: false` don't count). `0` on a polar area, a funnel, a treemap and a heatmap |
| `dataPointIndex` | The point's index in the series |
| `name`, `color` | The series' name and color. On a [heatmap](../charts/heatmap.md), the color of the cell |
| `value` | The value, a number. `[low, high]` for a range band, `[open, high, low, close]` for a candle |
| `text` | The value as the tooltip writes it, with the unit when the series shows it |
| `point` | The point as the card gave it to ECharts, eg. `[time, value, { label: 'Peak' }]` with what a [`data_generator`](../advanced/data-generator.md) put after the value |
| `html` | The default HTML of the row |

The default tooltip is the title followed by `rows.map((r) => r.html).join('')`: start from it to change only a part. On an xy chart, add `x.html` after the rows. With [`compare`](series.md#comparing-with-previous-periods), the default tooltip draws each previous period under its series, with its offset and the change (see [`show.tooltip_compare`](series.md#series-show-options)). `r.html` is the plain row: a custom tooltip shows those periods like other series, named `Name (-1d)`. A `<div class="tooltip-sub">` shows under a row, smaller and dimmer. Style the rest with inline styles.

A line under a series' row, from a series left out of the tooltip:

```yaml
type: custom:echarts-ha-card
graph_span: 12h
series:
  - entity: sensor.living_room_temperature
    name: Living room
    group_by:
      func: avg
      duration: 30min
  - entity: sensor.bedroom_temperature
    name: Bedroom
    group_by:
      func: avg
      duration: 30min
    show:
      in_tooltip: false
modern_tooltip:
  custom: |
    [[[
      const bedroom = points.find((p) => p.seriesIndex === 1);
      return `<div style="font-weight:500;margin-bottom:4px;">${title}</div>` +
        rows.map((r) => r.html + (r.seriesIndex === 0 && bedroom
          ? `<div class="tooltip-sub">Bedroom ${bedroom.text}</div>` : '')).join('');
    ]]]
```

![A line under a series](../images/tooltip_sub_line.png)

For the change against the previous period, [`compare`](series.md#comparing-with-previous-periods) does it out of the box. With your own text, the change from yesterday:

```yaml
type: custom:echarts-ha-card
graph_span: 1d
span:
  start: day
all_series_config:
  type: column
  float_precision: 2
  statistics:
    type: change
    period: hour
series:
  - entity: sensor.energy_consumption
    name: Today
  - entity: sensor.energy_consumption
    name: Yesterday
    offset: -1d
modern_tooltip:
  custom: |
    [[[
      const [now, before] = [0, 1].map((i) => points.find((p) => p.seriesIndex === i)?.value);
      const change = now != null && before ? ((now - before) / Math.abs(before)) * 100 : undefined;
      return `<div style="font-weight:500;margin-bottom:4px;">${title}</div>` + rows.map((r) => r.html).join('') +
        (change === undefined ? '' :
          `<div class="tooltip-sub">${change >= 0 ? '▲' : '▼'} ${change.toFixed(1)} % from yesterday</div>`);
    ]]]
```

![The change from yesterday](../images/tooltip_change.png)

With different `group_by` durations, the nearest points of two series cover periods of different lengths: give both the same `group_by` to compare them.

## `tooltip_date_format` Option

The format of the date displayed in the header of the tooltip of the charts with a time axis: `chart_type` `line` (the default, whatever the `type` of the series) and `scatter`. The other chart types don't use it, but still reject an invalid format (eg. from a template). It takes the options of [`Intl.DateTimeFormat`](https://developer.mozilla.org/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat#options), and the date is written in the language of the card (`locale` or Home-Assistant's language): you choose which parts are displayed, the locale decides their order and punctuation. Only the parts you list are displayed (a locale can add the era of its calendar, eg. `พ.ศ. 2569` for the year in Thai): `fractionalSecondDigits` goes with `second` and `dayPeriod` with `hour`, else they are displayed alone (eg. `123` or `in the morning`) or with the other parts of the date. `era` is the exception: alone, it is displayed with a numeric date (eg. `12/4/2026 AD`). The parts are displayed as listed even when they are ambiguous alone, on purpose (eg. `minute` without `hour` is a bare number, but `minute` and `second` give `05:06`). The combinations which the browsers can't write are rejected, eg. `year` and `day` without `month` (`2026 (day: 4)`) or `hour` and `second` without `minute`. A browser ignores the options it doesn't support (eg. `dateStyle` before Safari 14.1): when none of the listed parts is supported, the default format is used.

| Name | Values |
| ---- | ------ |
| `year` | `numeric`, `2-digit` |
| `month` | `numeric`, `2-digit`, `long`, `short`, `narrow` |
| `day` | `numeric`, `2-digit` |
| `weekday` | `long`, `short`, `narrow` |
| `era` | `long`, `short`, `narrow` |
| `hour`, `minute`, `second` | `numeric`, `2-digit` |
| `fractionalSecondDigits` | `1`, `2`, `3`. With `hour` or `minute`, it needs `second` |
| `dayPeriod` | `long`, `short`, `narrow`. With `hour`, it is only displayed with 12 hours: add `hour12: true` (or an `h11` or `h12` `hourCycle`). With `minute`, `second` or `fractionalSecondDigits`, it needs `hour` |
| `dateStyle`, `timeStyle` | `full`, `long`, `medium`, `short`. They can't be combined with the other options, except `hour12` and `hourCycle` |
| `hour12` | `true` or `false` |
| `hourCycle` | `h11`, `h12`, `h23`, `h24`. With `hour12`, it is kept when it is a cycle of the same kind (eg. `h11` with `hour12: true`), unlike in `Intl.DateTimeFormat` which then ignores it |

A `tooltip_date_format` replaces the one of the [configuration templates](../advanced/templates.md#configuration-templates) before it as a whole: the options are not merged, so a card which only changes the 12h/24h setting of the format of its template has to repeat the whole format. `tooltip_date_format: null` removes the format of the templates to use the default one. The time follows `hours_12` (or Home-Assistant's time format), unless `hour12` or `hourCycle` is set here. With `hour`, `dayPeriod` needs `hour12: true` (or an `h11` or `h12` `hourCycle`) in the format, whatever the 12h/24h setting of the card. With only `hour12` and/or `hourCycle`, the default format below is kept and only its 12h/24h display changes.

The date is the one of the point on the time axis, written like the labels of the axis (same time zone). With [`statistics`](statistics.md#statistics-options), keep the default `align: middle` when the time isn't displayed: a point aligned to the `start` or `end` of the period sits on its boundary, which can be written as the previous or next day/month depending on time zones.

When `tooltip_date_format` isn't set:
* if `graph_span` is less than `24h` (and there is no `span.offset`), only the time is displayed: `2:00:00 PM`
* else the date and the time are displayed: `Dec 4, 2026, 2:00:00 PM`

```yaml
type: custom:echarts-ha-card
graph_span: 7d
# Dec 4, 2:00 PM (en, 12h), 4 de dez., 14:00 (pt, 24h): the time follows hours_12 or Home-Assistant
tooltip_date_format:
  month: short
  day: numeric
  hour: numeric
  minute: 2-digit
series:
  - entity: sensor.temperature
    group_by:
      duration: 1h
```

```yaml
type: custom:echarts-ha-card
graph_span: 12month
span:
  end: month
# December 2026 (en), dezembro de 2026 (pt)
tooltip_date_format:
  year: numeric
  month: long
series:
  - entity: sensor.energy
    type: column
    statistics:
      type: change
      period: month
```
