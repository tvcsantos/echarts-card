# Installation

## Home Assistant Marketplace or HACS

Open the card in your Home Assistant instance and install it. If prompted, add it as a custom repository in the **Dashboard** category.

[![Open ECharts Card in Home Assistant](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=tvcsantos&repository=echarts-card&category=plugin)

You can also add `https://github.com/tvcsantos/echarts-card` through **Custom repositories** in the Marketplace or HACS. After installation, reload your dashboard and use `type: custom:echarts-card` in your card configuration.

## Manual install

1. Download and copy `echarts-card.js` from the [latest release](https://github.com/tvcsantos/echarts-card/releases/latest) into your `config/www` directory.

2. Add the resource reference as described below.

## CLI install

1. Move into your `config/www` directory.

2. Grab `echarts-card.js`:

```
$ wget https://github.com/tvcsantos/echarts-card/releases/download/v4.1.0/echarts-card.js
```

3. Add the resource reference as described below.

## Add resource reference

If you configure Lovelace via YAML, add a reference to `echarts-card.js` inside your `configuration.yaml`:

```yaml
resources:
  - url: /local/echarts-card.js?v=4.1.0
    type: module
```

Else, if you prefer the graphical editor, use the menu to add the resource:

1. Make sure, advanced mode is enabled in your user profile (click on your user name to get there)
2. Navigate to Dashboard --> Edit Dashboard --> Manage resources. Click the '+ Add Resource' icon in bottom-right.
3. Enter URL `/local/echarts-card.js` and select type "JavaScript Module".
4. Restart Home Assistant.

