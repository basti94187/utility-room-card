# Utility Room Card

Your energy system as a live, rendered utility room for [Home Assistant](https://www.home-assistant.io/).

Solar panels, inverter, battery, backup switch, grid meter, distribution board, wall box and heat pump hang on one wall. Power flows as light through the conduits, the battery shows its level, the heat pump fan turns while it runs. No photos, no cartoon house: every device is a neutral 3D render.

> **Status: 0.6.** The wall and the detail views of heat pump and wallbox work as a card for one fixed set of devices, in landscape and in portrait. A wall you can put together yourself comes later.

## Installation

1. HACS → three dots → Custom repositories → add `https://github.com/basti94187/utility-room-card`, type Dashboard
2. Download "Utility Room Card" and reload the browser
3. Add the card. It looks best alone in a view of type **Panel (single card)**

## Configuration

Everything can be set in the visual editor. If your energy dashboard is set up, grid, solar, battery, water, consumers and today's values are filled in from there:

```yaml
type: custom:utility-room-card
```

Everything you do not configure is left out of the labels; the device itself stays in the picture.

| Option | Meaning |
| --- | --- |
| `title` | Heading |
| `grid_power`, `grid_invert`, `grid_limit` | Grid power (positive = import), reverse sign, feed-in limit |
| `solar_power` | Solar power |
| `solar_string_1_power`, `solar_string_2_power` | Power per string, or `_voltage` and `_current` instead |
| `inverter_power`, `inverter_alarm`, `inverter_temperature` | Inverter. Power is calculated from solar and battery if empty |
| `battery_power`, `battery_invert` | Battery power (positive = discharging), reverse sign |
| `battery_soc`, `battery_capacity`, `battery_min_soc` | State of charge in %, capacity in kWh and minimum in %. The last two also take a number |
| `backup_status`, `backup_down_state` | Entity that knows whether the grid is there, and its state for "no grid" if it is not recognised |
| `house_power` | House consumption. Calculated from grid, solar and battery if empty |
| `heat_pump_power`, `heat_pump_heat`, `heat_pump_mode`, `heat_pump_fault`, `heat_pump_fan_speed` | Heat pump: electrical power, heat output, operating mode (text), fault, fan speed in rpm |
| `heating_temperature`, `hot_water_temperature`, `hot_water_target` | Temperatures on the indoor unit |
| `heat_pump_flow_temperature`, `heat_pump_return_temperature`, `heat_pump_flow_rate` | Detail view: water through the heat pump (l/h, l/min or m³/h) |
| `heat_pump_compressor_speed`, `heat_pump_air_temperature`, `heat_pump_defrost` | Detail view: compressor speed, air inlet, is it defrosting |
| `heat_pump_hot_gas_temperature`, `heat_pump_liquid_temperature`, `heat_pump_expanded_temperature`, `heat_pump_suction_temperature` | Detail view: refrigerant after compressor, condenser and expansion valve, and before the compressor |
| `buffer_temperature`, `heating_pump`, `heating_mixer`, `heating_target`, `heating_curve` | Detail view: buffer tank and heating circuit. The mixer is its movement in % (positive = opens, negative = closes) |
| `heating_pressure`, `heating_rod_power` | Detail view: water pressure, heating rod (off below 50 W) |
| `heating_electricity_today`, `heating_heat_today`, `hot_water_electricity_today`, `hot_water_heat_today` | Detail view: energy today |
| `wallbox_power` | Wallbox. A tap opens its detail view |
| `wallbox_plugged`, `wallbox_status`, `wallbox_fault` | Is a car plugged in (without it the car is only shown while charging), charging status as text ("finished" is recognised), fault or error code |
| `wallbox_current_1` … `_3`, `wallbox_voltage_1` … `_3`, `wallbox_max_current` | Phases, and the highest current in A (entity or number, default 16) |
| `wallbox_session_energy`, `wallbox_session_duration`, `wallbox_energy`, `wallbox_temperature` | Current or last session, total meter (also gives today and this month), temperature |
| `car_soc`, `car_range`, `car_target`, `car_capacity`, `car_ready` | Values of the car, if an integration provides them. `car_target` (%) and `car_capacity` (kWh) also take a number. The finishing time is estimated if `car_ready` is empty |
| `water_meter`, `show_water` | Water meter that only counts up (from the energy dashboard if empty): meter reading, litres and cost of today. The pipe is shown in motion once water was used today; that is no flow rate. `show_water: false` hides it |
| `consumers`, `exclude_consumers`, `consumers_count` | Own list instead of the energy dashboard, devices to leave out, how many are listed (default 3) |
| `outdoor_temperature` | Shown above the outdoor unit |
| `show_today`, `currency` | Today's values next to their device: solar and self-use, import, cost and export, autarky. `show_today: false` hides them |

The heat pump detail draws one fixed plant: tank with heating coil, buffer tank, and one mixed heating circuit. Your pipes may run differently. Water only moves in the picture if an entity says so or the operating mode makes it certain.

The wallbox detail also shows where the power comes from. The rest of the house counts first: the car gets what is left of the sun, then battery power, and whatever is missing comes from the grid. The cost of a session is its energy at the grid price of the energy dashboard, so it is an upper limit if you charge with solar power.

Tap a device to open its history; heat pump and wallbox open a detail view, where most values lead to their history. The card speaks German and English and follows the language of your profile. In a narrow column (below 620 px, for example on a phone) the card shows a portrait wall instead, with portrait detail views; values without a place in those pictures follow as a list below. The portrait wall leaves out the single consumers.

## Development

```
npm install
npm run build
npm test
```

`dev/index.html` shows the card with sample data, no Home Assistant needed. Serve the folder with any web server, for example `python -m http.server`.

## Prototypes

| View | File | What it shows |
| --- | --- | --- |
| Wall | `prototypes/src/wall.html` | The whole system on one page, landscape |
| Heat pump | `prototypes/src/heat-pump.html` | Refrigerant loop, diverter valve, hot water tank, buffer tank, mixer, pump, radiator |
| Wallbox | `prototypes/src/wallbox.html` | Charging power, phases, source of the power, session, an estate car with its battery level |
| Tiles | `prototypes/src/cards.html` | The same data as tiles, also for phones |

All numbers are sample values.

```
node prototypes/build.mjs
```

Then open `prototypes/dist/wall.html` in a browser. The buttons at the top switch between situations such as feed-in, winter evening, power outage or hot water.

## How the images are made

`render/RT.java` is a small path tracer without dependencies. It models all scenes in code (`render/Car.java` holds the car), without third-party images or 3D models. The one exception is the car in the portrait wallbox view, see below. `bash render/render.sh` renders everything again (Java 17 or newer, a few minutes).

Values, light and fan movement are drawn on top of the still image in the browser.

### Photo credit

The car in `assets/phone-wallbox.jpg` comes from the photo [Volkswagen ID.7 Tourer GTX Auto Zuerich 2024 DSC 6560](https://commons.wikimedia.org/wiki/File:Volkswagen_ID.7_Tourer_GTX_Auto_Zuerich_2024_DSC_6560.jpg) by Alexander-93, licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Changes: cut out, paint recoloured, badge and plate made neutral, reflections toned down, placed in the rendered garage (`render/car_photo.py`). This one image is under CC BY-SA 4.0 as well, everything else under the license of this repository. The project is not affiliated with the manufacturer.

## Roadmap

1. **0.1** The wall as a card for one fixed set of devices, every entity configurable (done)
2. **0.2** Wallbox detail with car on tap (done)
3. **0.3** Heat pump detail on tap (done)
4. **0.6** Portrait wall and detail views for phones (done)
5. One image per device, so you can build the wall from the devices you own

## License

MIT. Icons in the tile view: [Material Design Icons](https://pictogrammers.com/library/mdi/) (Apache 2.0).
