# `downsample` Options

A series with many points (a long `graph_span` of raw history, a sensor that changes every few seconds) is slow to draw and too dense to read. With `downsample`, the chart only draws enough points to keep the shape of each such series: about one per pixel of the chart's width, with ECharts' [`sampling`](https://echarts.apache.org/en/option.html#series-line.sampling). When you [zoom](main.md) in, it samples the points of the zoomed window again, so the detail comes back.

It changes what's drawn, not the data: the header, the legend, [`chart_stats`](series.md) and the [extrema labels](series.md) still use every point.

`downsample: true` uses the defaults below. It's off by default.

| Name | Type | Default | Description |
| ---- | :--: | :-----: | ----------- |
| `threshold` | number | `1000` | Only series with more points than this are downsampled |
| `points` | number | | Accepted for apexcharts-card configurations, but not used: ECharts draws about one point per pixel of the chart |

```yaml
type: custom:echarts-card
graph_span: 7d
downsample: true
series:
  - entity: sensor.power
```

```yaml
downsample:
  threshold: 2000
```

## How points are picked

A line, area or column series keeps the points that hold its shape (ECharts' `lttb` sampling): each high or low that stands out is usually kept, small wiggles are dropped.

## Limits

Only use it on line and area charts without the cases below. If one of them matters to you, use [`group_by`](group-by.md) instead: it gives fewer points too, and keeps the data exact.

* **`chart_type: timeline`**: never downsampled, even with `downsample` set.
* **[Min/max bands](../charts/range-area.md) and [candlesticks](../charts/candlestick.md)** are not downsampled.
* **`curve: stepline`**: short states (a light on for a minute) can disappear, and the steps left can move.
* **`stacked: true`**: each series is downsampled on its own, so the series may no longer stack properly.
* The **tooltip** shows the nearest point of the data, which may not be a drawn one.
* An **extrema label** can sit next to the line, when its point wasn't drawn.
* [`show.datalabels`](series.md) only shows on drawn points.
* When you **zoom** in, the y-axis fits the zoomed points, unless [`yaxis`](yaxis.md) sets its `min` and `max`. Without `downsample`, it keeps the scale of the whole chart.

`downsample` sets the `sampling` of the series, so the `echarts_config` of a series can still change it.
