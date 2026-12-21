# Heatmap chart

With `chart_type: heatmap`, the chart is a grid of cells: one per [`group_by`](../config/group-by.md) bucket of a series, colored by its value. A cell is faint at the lowest value and takes the full color of its series at the highest. Hover a cell to see its bucket and its value.

There are two kinds of heatmap, chosen with `heatmap.rows`:

| Name | Type | Default | Description |
| ---- | :--: | :-----: | ----------- |
| `rows` | string | `series` | `series`: a row per series, the time across, like a [timeline](timeline.md). `hours`: one series, a column per day and a row per time of the day, to see what happens at the same hour from one day to the next |

## A row per series

Compare several entities over the same time, for example the temperature of each room:

```yaml
type: custom:echarts-ha-card
chart_type: heatmap
graph_span: 7d
span:
  end: day
all_series_config:
  group_by:
    func: avg
    duration: 2h
series:
  - entity: sensor.living_room_temperature
  - entity: sensor.bedroom_temperature
  - entity: sensor.office_temperature
```

## Hours of the day

With `rows: hours`, the chart shows one series: a column per day, from left to right, and a row per bucket of the day, from midnight at the top. The buckets last the series' `group_by.duration`, which has to divide a day: `15min`, `30min`, `1h` (the default), `2h`, `3h`... For example, the energy used each hour of the last 4 weeks, from its [statistics](../config/statistics.md):

```yaml
type: custom:echarts-ha-card
chart_type: heatmap
heatmap:
  rows: hours
graph_span: 28d
span:
  end: day
series:
  - entity: sensor.house_energy
    name: Energy used
    statistics:
      type: change
      period: hour
    group_by:
      func: sum
```

Up to 7 days, the columns are named by their days of the week, past that by their dates. The rows are the times of the day on the clock: on the day the clocks go back, the hour that happens twice shows its second bucket.

## Colors

* The cells of a series are its [color](../config/series.md#colors), from 12% opacity at the lowest value to the full color at the highest.
* The lowest and the highest values are those of the whole chart, so that a color is the same value on every row. To give a series a scale of its own, set its `min` and `max`, for example `min: 0` and `max: 100` for a humidity among temperatures. A value past them takes the color of the end it is past.
* With a [`color_threshold`](../config/color-threshold.md), the cells take the color between the two thresholds around their value, and the thresholds' `opacity`. Its values can be percentages of the series' range, entities or code.

```yaml
series:
  - entity: sensor.outdoor_temperature
    color_threshold:
      - value: -5
        color: blue
      - value: 15
        color: light-green
      - value: 30
        color: red
```

## Other things to know

* A cell is a bucket of `group_by`, which starts at the bucket's start. A heatmap groups by `avg` over `1h` when `group_by` doesn't say otherwise, and over the period of the [statistics](../config/statistics.md) of a series that has them. `group_by.func: raw` and an `align` other than `start` are not available.
* `group_by.fill` works as in other charts: with `last` (the default), an hour without any change of the sensor shows the value it kept. With `null`, it shows no cell. Buckets after now have no cell.
* For a meter that only goes up (`total_increasing`, like an energy meter), use `group_by.func: delta`, or statistics with `type: change` and `group_by.func: sum`, to see what each bucket used.
* With `show: { datalabels: true }` on a series, its value is written on each cell big enough for it, in black or white depending on the cell's color (see [`ha_label_contrast`](../config/main.md)).
* The header shows the last value of each series, as in other charts. The names of the series are next to their rows: the chart has no legend. With the `modern` layout, a tap on a state in the header still hides or shows its row.
* With a row per series, the chart is as tall as its rows (32px each, plus the time axis) outside a sections view: change it with `height`. With `rows: hours`, it follows the width of the card, like other charts. In a sections view, it fills its cell: change it with `grid_options.rows`.
* [`now`](../config/now.md) draws its marker with a row per series, not with `rows: hours`.
* The cells are drawn by an ECharts `custom` series per series: its `echarts_config` is merged into it, and the card's `echarts_config` changes the axes (`xAxis`, `yAxis`) and the grid.
* `series.type`, `invert`, `compare`, `stack_group`, `stacked`, `yaxis`, `show.extremas`, `show.chart_stats` and the brush are not available with `heatmap`. Neither is [`zoom`](../config/main.md).
