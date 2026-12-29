# Utility Room Card

Your energy system as a live, rendered utility room for [Home Assistant](https://www.home-assistant.io/).

Solar panels, inverter, battery, backup switch, grid meter, distribution board, wall box and heat pump hang on one wall. Power flows as light through the conduits, the battery shows its level, the heat pump fan turns while it runs. No photos, no cartoon house: every device is a neutral 3D render.

> **Status: prototype.** There is no installable card yet. This repository holds the design prototypes and the renderer. The interface is German for now.

## Views

| View | File | What it shows |
| --- | --- | --- |
| Wall | `prototypes/src/wall.html` | The whole system on one page, landscape |
| Heat pump | `prototypes/src/heat-pump.html` | Refrigerant loop, diverter valve, hot water tank, buffer tank, mixer, pump, radiator |
| Tiles | `prototypes/src/cards.html` | The same data as tiles, also for phones |

All numbers are sample values.

## Try it

```
node prototypes/build.mjs
```

Then open `prototypes/dist/wall.html` in a browser. The buttons at the top switch between situations such as feed-in, winter evening, power outage or hot water.

## How the images are made

`render/RT.java` is a small path tracer without dependencies. It models both scenes in code, so there are no third-party images or 3D models. `bash render/render.sh` renders everything again (Java 17 or newer, a few minutes).

Values, light and fan movement are drawn on top of the still image in the browser.

## Roadmap

1. **0.1** The wall as an installable card for one fixed set of devices, every entity configurable
2. Tiles on phones, heat pump detail on tap
3. One image per device, so you can build the wall from the devices you own

## License

MIT. Icons in the tile view: [Material Design Icons](https://pictogrammers.com/library/mdi/) (Apache 2.0).
