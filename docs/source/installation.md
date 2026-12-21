# Installation

!!! warning "Move your cards to `custom:echarts-ha-card`"

    Since 4.6.0, the card's type is **`custom:echarts-ha-card`**. `type: custom:echarts-card` still works for now, but it is deprecated and **will be removed in a future major version**: the cards that still use it will then stop working.

    **Replace `type: custom:echarts-card` by `type: custom:echarts-ha-card` in your dashboards now.** Nothing else changes. See [how to move](#renamed-from-customecharts-card).

## Home Assistant Marketplace (recommended)

Open the card in your Home Assistant instance and install it from the [Marketplace](https://www.home-assistant.io/integrations/marketplace/), under **Settings** > **Marketplace**. If prompted, add it as a custom repository in the **Dashboard** category.
<small>_The Marketplace is built into Home Assistant since 2026.11. On older versions, install the card from [HACS](https://hacs.xyz/) instead._</small>

[![Open ECharts Card in Home Assistant](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?owner=tvcsantos&repository=echarts-card&category=plugin)

You can also add `https://github.com/tvcsantos/echarts-card` through **Custom repositories** in the Marketplace or HACS. After installation, reload your dashboard and use `type: custom:echarts-ha-card` in your card configuration.

### Renamed from `custom:echarts-card`

The card's type used to be `custom:echarts-card`. Another card in the Marketplace, [`maciejparol/ha-echarts-card`](https://github.com/maciejparol/ha-echarts-card), uses the same name, and only one card can own a name. So the card is now `custom:echarts-ha-card`, and its other elements use the same prefix.

- **Your cards keep working, for now.** `custom:echarts-card` is still the same card, and the browser's console asks once to move to the new name. **It will be removed in a future major version**: move your cards before you update to it.
- **With both cards installed**, `custom:echarts-card` goes to whichever card loads first, so your card may become the other one. `custom:echarts-ha-card` is always this card.
- **To move**, replace `type: custom:echarts-card` by `type: custom:echarts-ha-card` in each card. In the YAML of a dashboard (its three-dot menu > **Edit dashboard** > three-dot menu > **Raw configuration editor**), a find and replace does every card at once. Nothing else changes: the options, the file `echarts-card.js` and its resource stay the same.

## Manual install

1. Download and copy `echarts-card.js` from the [latest release](https://github.com/tvcsantos/echarts-card/releases/latest) into your `config/www` directory.

2. Add the resource reference as described below.

## CLI install

1. Move into your `config/www` directory.

2. Grab `echarts-card.js`:

    ```
    wget https://github.com/tvcsantos/echarts-card/releases/latest/download/echarts-card.js
    ```

3. Add the resource reference as described below.

## Add resource reference

If you configure your dashboards in YAML, add a reference to `echarts-card.js` inside your `configuration.yaml`:

```yaml
lovelace:
  resource_mode: yaml
  resources:
    - url: /local/echarts-card.js?v=4.6.0
      type: module
```

The `?v=` part makes the browser load the new file after an update: change its value each time you update the card, eg. to the card's version.

Else, if you prefer the graphical editor, use the menu to add the resource:

1. Go to **Settings** > **Dashboards**, open the three-dot menu at the top right and pick **Resources**.
2. Click **Add resource**.
3. Enter the URL `/local/echarts-card.js?v=1` and pick **JavaScript module**.
4. Reload the page with the browser's cache cleared. After each update, change the `?v=` value of the resource.
