# `now` Options

The position of the marker will only update when the card updates (state change or `update_interval`).

| Name | Type | Default | Description |
| ---- | :--: | :-----: | ----------- |
| `show` | boolean | `false` | Shows a vertical marker for the current time on the graph. Useful when the chart shows time after now: a forecast, or a [`span`](span.md) that ends later (eg. `end: day`) |
| `color` | string | `var(--primary-color)` | Color of the marker, see [Colors](series.md#colors). The color of the text is computed automatically. It can also be `[[[ ]]]` code, see [Dynamic label and color](#dynamic-label-and-color) |
| `label` | string | | Text to display on the label. No label if not defined. It can also be `[[[ ]]]` code, see [Dynamic label and color](#dynamic-label-and-color) |
| `echarts_config` | object | | [ECharts options](../advanced/echarts-config.md) for the marker only, merged into its [series](https://echarts.apache.org/en/option.html#series-line): eg. where its label sits, or the style of its line, under `markLine`. See [With `echarts_config`](#with-echarts_config) |

![now_marker](../images/now-marker.png)

## Dynamic label and color

`label` and `color` can be [`[[[ ]]]` code](../advanced/javascript.md). It runs with the current time, `now` (a `Date`), and `hass`, and returns the text or the color. Return nothing to show no label. The marker changes when an entity the code reads changes.

```yaml
now:
  show: true
  label: "[[[ return `Now: ${hass.states['sensor.electricity_price'].state} öre/kWh`; ]]]"
  color: "[[[ return Number(hass.states['sensor.electricity_price'].state) > 100 ? 'red' : 'green'; ]]]"
```

## With `echarts_config`

The marker is drawn as a line of ECharts' [`markLine`](https://echarts.apache.org/en/option.html#series-line.markLine). Its `echarts_config` is merged into the marker's series, so the options of the line go under `markLine`: everything else stays as the card draws it.

```yaml
now:
  show: true
  label: Now
  echarts_config:
    markLine:
      lineStyle:
        type: solid          # dashed by default
        width: 2             # 1 by default
      label:
        position: insideEndBottom   # insideEndTop by default: the label on the other side of the line
        distance: 2                 # the gap between the label and the line, in px
        fontSize: 12                # 11 by default
```

* The card keeps where the line is (`markLine.data`, the current time) and the text of its label (`markLine.label.formatter`, from `label`): `echarts_config` doesn't change them.
* `color` still gives the color of the line and of the label: `echarts_config` can change them one by one (eg. `markLine.lineStyle.color`).
* It can hold [`[[[ ]]]` code](../advanced/echarts-config.md#javascript-code), like any `echarts_config`.
