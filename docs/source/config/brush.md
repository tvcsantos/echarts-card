# `brush` Options

The brush is a small chart below the main one. It shows the whole `graph_span`, with a selection you can drag and resize: the main chart shows the period selected.

| Name | Type | Default | Description |
| ---- | :--: | :-----: | ----------- |
| `selection_span` | string | a quarter of `graph_span` | How long the period selected first is, eg. `1d` or `30min` |
| `selection_position` | string | `end` | Where the selection is first: `start` or `end` of the brush, `before_now` (it ends now), `around_now` (now in its middle) or `after_now` (it starts now). It stays inside the brush. See [below](#where-the-selection-goes) |
| `height` | number or string | `120` | The height of the brush in pixels (eg. `200` or `200px`), its time labels included. At least `60`. Not part of the card's [`height`](main.md): the brush goes under the chart. In a [sections view](sections.md), the card asks for the rows it needs |
| `echarts_config` | object | | [ECharts options](../advanced/echarts-config.md) for the brush chart only: the keys `grid`, `xAxis`, `yAxis`, `dataZoom` (the selection) and `series` (the series of the brush) |

A series shows in the brush with `show.in_brush: true`, see [series' `show` options](series.md#series-show-options). Add `in_chart: false` for a series that shows only in the brush. All the options of a series work in the brush too.

See the feature examples: [zoom on a period](../examples/features.md#zoom-on-a-period-with-the-brush) and [start at the current time](../examples/features.md#start-the-brush-selection-at-the-current-time).

Things to know:

* Drag the selection to move it, drag its handles to resize it, or drag anywhere else in the brush to select a new period.
* The brush can be slow with a lot of history points: prefer a `group_by` for long spans.
* Keep the brush simple: a series or two is easier to read than the main chart's full content.

## Where the selection goes

When the chart refreshes, the selection follows its position: the end or the start of the brush, or the current time with `before_now`, `around_now` and `after_now`. Move or resize it and it stays where you left it, until the period shown changes (range selector, navigation). With `start` and `end`, drag it back to that edge of the brush and it follows it again.

`after_now` suits a forecast, which starts now: the selection starts at the left of the brush instead of the far end.
