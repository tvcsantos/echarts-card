# Basic examples

## Simple graph

```yaml
type: custom:echarts-ha-card
series:
  - entity: sensor.temperature
```

## Multiple Types of Graphs

![multi-graph](../images/examples/multi-graph.png)

<!-- example: multi-graph -->
```yaml
type: custom:echarts-ha-card
graph_span: 24h
series:
  - entity: sensor.living_room_temperature
    type: line
    name: Living room
    group_by:
      func: avg
      duration: 1h
  - entity: sensor.office_temperature
    type: column
    name: Office
    group_by:
      func: avg
      duration: 1h
```

## Aggregating data

![aggregating_data](../images/examples/aggregate-func.png)

<!-- example: aggregate-func -->
```yaml
type: custom:echarts-ha-card
graph_span: 1h
series:
  - entity: sensor.random0_100
    name: AVG
    group_by:
      duration: 10min
      func: avg
  - entity: sensor.random0_100
    name: MIN
    group_by:
      duration: 10min
      func: min
  - entity: sensor.random0_100
    name: MAX
    group_by:
      duration: 10min
      func: max
  - entity: sensor.random0_100
    name: LAST
    group_by:
      duration: 10min
      func: last
  - entity: sensor.random0_100
    name: FIRST
    group_by:
      duration: 10min
      func: first
```

## Compare data from today with yesterday

The series' `compare` option draws yesterday's line over today's, and adds the change to the header and the tooltip. See [Comparing with previous periods](../config/series.md#comparing-with-previous-periods).

```yaml
type: custom:echarts-ha-card
graph_span: 1d
span:
  start: day
series:
  - entity: sensor.temperature
    compare: -1d
```

For full control, add the series a second time with an `offset`: it is a series of its own, with its own name and options.

```yaml
type: custom:echarts-ha-card
graph_span: 1d
span:
  start: day
series:
  # data from today
  - entity: sensor.temperature
  # data from yesterday offset to be displayed today
  - entity: sensor.temperature
    name: Yesterday
    offset: -1d
```

## Change the line thickness

* Change all lines' thickness

    ```yaml
    type: custom:echarts-ha-card
    graph_span: 1d
    all_series_config:
      stroke_width: 2
    series:
      - entity: sensor.temperature
      - entity: sensor.humidity
    ```

* Selective line thickness modification

    ```yaml
    type: custom:echarts-ha-card
    graph_span: 1d
    series:
      - entity: sensor.temperature
        stroke_width: 2
      - entity: sensor.humidity
        stroke_width: 6
    ```

## Use echarts-card with auto-entities

This requires the [auto-entities card](https://github.com/thomasloven/lovelace-auto-entities)

```yaml
type: custom:auto-entities
# auto-entities fills the card's `series` with the entities found
card_param: series
filter:
  include:
    - entity_id: sensor.temperature*
      options:
        entity: this.entity_id
card:
  type: custom:echarts-ha-card
```

## Change the height of the graph

Use the `height` option (a number of pixels or any CSS length). It is the height of the chart itself, the header and the legend come on top of it.

In a sections view, a `height` makes the card as high as its content, as `grid_options: {rows: auto}` does. Without it, the chart fills the card's rows: set `grid_options.rows` instead (see [Sections Views](../config/sections.md)).

```yaml
type: custom:echarts-ha-card
height: 250
series:
  - entity: sensor.temperature
```
