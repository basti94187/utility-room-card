// Visual editor, built on Home Assistant's <ha-form>.

import { ensureHaForm } from "./ha-form";
import { fireEvent, type CardConfig, type HomeAssistant } from "./types";

type Field = { name: string; en: string; de: string; hintEn?: string; hintDe?: string; selector: object; number?: boolean };
type Group = { icon: string; en: string; de: string; open?: boolean; fields: Field[] };

const sensor = (device_class?: string) => ({ entity: { filter: { domain: "sensor", ...(device_class ? { device_class } : {}) } } });
const POWER = sensor("power");
const TEMP = sensor("temperature");
const ANY = { entity: {} };
const YES = { boolean: {} };
const EMPTY = { hintEn: "Empty = from the energy dashboard.", hintDe: "Leer = aus dem Energie-Dashboard." };
const f = (name: string, en: string, de: string, selector: object, extra: Partial<Field> = {}): Field => ({ name, en, de, selector, ...extra });

export const GROUPS: Group[] = [
  { icon: "mdi:transmission-tower", en: "Grid and backup power", de: "Netz und Notstrom", fields: [
    f("grid_power", "Grid power", "Netz: Leistung", POWER, { hintEn: "Empty = from the energy dashboard. Positive = import.", hintDe: "Leer = aus dem Energie-Dashboard. Positiv = Bezug." }),
    f("grid_invert", "Reverse sign (positive = export)", "Vorzeichen umdrehen (positiv = Einspeisung)", YES),
    f("grid_limit", "Feed-in limit", "Einspeisegrenze", { entity: { filter: [{ domain: "number" }, { domain: "input_number" }, { domain: "sensor", device_class: "power" }] } }),
    f("backup_status", "Is the grid there?", "Ist das Netz da?", ANY, { hintEn: "Entity that shows on-grid or off-grid.", hintDe: "Entität, die Netz- oder Inselbetrieb meldet." }),
    f("backup_down_state", "State that means “no grid”", "Zustand für „kein Netz“", { text: {} }, { hintEn: "Empty = recognised automatically (off, off-grid, island …).", hintDe: "Leer = automatisch erkannt (off, off-grid, Insel …)." }),
  ] },
  { icon: "mdi:solar-power-variant-outline", en: "Solar and inverter", de: "PV und Wechselrichter", fields: [
    f("solar_power", "Solar power", "PV: Leistung", POWER, EMPTY),
    ...[1, 2].flatMap((n) => [
      f(`solar_string_${n}_power`, `String ${n}: power`, `String ${n}: Leistung`, POWER, { hintEn: "Or voltage and current below.", hintDe: "Oder Spannung und Strom darunter." }),
      f(`solar_string_${n}_voltage`, `String ${n}: voltage`, `String ${n}: Spannung`, sensor("voltage")),
      f(`solar_string_${n}_current`, `String ${n}: current`, `String ${n}: Strom`, sensor("current")),
    ]),
    f("inverter_power", "Inverter: AC power", "Wechselrichter: AC-Leistung", POWER, { hintEn: "Empty = calculated from solar and battery.", hintDe: "Leer = aus PV und Speicher berechnet." }),
    f("inverter_alarm", "Inverter: alarm or fault", "Wechselrichter: Alarm oder Störung", ANY),
    f("inverter_temperature", "Inverter: temperature", "Wechselrichter: Temperatur", TEMP),
  ] },
  { icon: "mdi:home-battery-outline", en: "Battery", de: "Speicher", fields: [
    f("battery_power", "Battery power", "Speicher: Leistung", POWER, { hintEn: "Empty = from the energy dashboard. Positive = discharging.", hintDe: "Leer = aus dem Energie-Dashboard. Positiv = entladen." }),
    f("battery_invert", "Reverse sign (positive = charging)", "Vorzeichen umdrehen (positiv = laden)", YES),
    f("battery_soc", "State of charge", "Ladestand", sensor(), EMPTY),
    f("battery_capacity", "Capacity", "Kapazität", { entity: { filter: [{ domain: "sensor" }, { domain: "input_number" }] } }, { number: true, hintEn: "In kWh. A fixed number is possible in YAML.", hintDe: "In kWh. Eine feste Zahl geht im YAML." }),
    f("battery_min_soc", "Minimum state of charge", "Mindest-Ladestand", { entity: { filter: [{ domain: "number" }, { domain: "input_number" }, { domain: "sensor" }] } }, { number: true, hintEn: "In %. A fixed number is possible in YAML.", hintDe: "In %. Eine feste Zahl geht im YAML." }),
  ] },
  { icon: "mdi:heat-pump-outline", en: "Heat pump", de: "Wärmepumpe", fields: [
    f("heat_pump_power", "Heat pump: power", "Wärmepumpe: Leistung", POWER, { hintEn: "A tap on the heat pump opens its detail view.", hintDe: "Ein Tipp auf die Wärmepumpe öffnet die Detailansicht." }),
    f("heat_pump_heat", "Heat pump: heat output", "Wärmepumpe: Wärmeleistung", POWER),
    f("heat_pump_mode", "Heat pump: operating mode", "Wärmepumpe: Betriebsart", ANY, { hintEn: "Heating, hot water and standby are recognised from the text.", hintDe: "Heizung, Warmwasser und Bereitschaft erkennt die Karte am Text." }),
    f("heat_pump_fault", "Heat pump: fault", "Wärmepumpe: Störung", ANY),
    f("heat_pump_fan_speed", "Heat pump: fan speed", "Wärmepumpe: Lüfterdrehzahl", sensor(), { hintEn: "rpm. Sets the speed of the fan in the picture.", hintDe: "U/min. Bestimmt das Tempo des Lüfters im Bild." }),
    f("heating_temperature", "Heating circuit temperature", "Heizkreis: Temperatur", TEMP),
    f("hot_water_temperature", "Hot water temperature", "Warmwasser: Temperatur", TEMP),
    f("hot_water_target", "Hot water target", "Warmwasser: Soll", ANY),
  ] },
  { icon: "mdi:pipe-valve", en: "Heat pump in detail", de: "Wärmepumpe im Detail", fields: [
    f("heat_pump_flow_temperature", "Flow temperature", "Vorlauf", TEMP),
    f("heat_pump_return_temperature", "Return temperature", "Rücklauf", TEMP),
    f("heat_pump_flow_rate", "Flow rate", "Durchfluss", sensor(), { hintEn: "Also tells whether the water keeps circulating in standby.", hintDe: "Zeigt auch, ob das Wasser in Bereitschaft weiter umläuft." }),
    f("buffer_temperature", "Buffer tank temperature", "Pufferspeicher: Temperatur", TEMP),
    f("heating_target", "Heating circuit: target", "Heizkreis: Soll", ANY),
    f("heating_curve", "Heating curve", "Heizkurve", ANY),
    f("heating_pump", "Heating circuit: pump", "Heizkreis: Pumpe", ANY, { hintEn: "Empty = running while the heat pump heats.", hintDe: "Leer = läuft, solange die Wärmepumpe heizt." }),
    f("heating_mixer", "Mixer: movement in %", "Mischer: Bewegung in %", sensor(), { hintEn: "Positive = opens, negative = closes, 0 = holds.", hintDe: "Positiv = öffnet, negativ = fährt zu, 0 = hält." }),
    f("heating_pressure", "Water pressure", "Anlagendruck", sensor("pressure")),
    f("heating_rod_power", "Heating rod: power", "Heizstab: Leistung", POWER, { hintEn: "Below 50 W it counts as off.", hintDe: "Unter 50 W gilt er als aus." }),
    f("heat_pump_compressor_speed", "Compressor speed", "Verdichter: Drehzahl", sensor()),
    f("heat_pump_defrost", "Is it defrosting?", "Taut sie gerade ab?", ANY),
    f("heat_pump_air_temperature", "Air inlet temperature", "Luft am Eintritt", TEMP),
    f("heat_pump_hot_gas_temperature", "Refrigerant after the compressor", "Kältemittel nach dem Verdichter (Heißgas)", TEMP),
    f("heat_pump_liquid_temperature", "Refrigerant after the condenser", "Kältemittel nach dem Verflüssiger", TEMP),
    f("heat_pump_expanded_temperature", "Refrigerant after the expansion valve", "Kältemittel nach dem Expansionsventil", TEMP),
    f("heat_pump_suction_temperature", "Refrigerant before the compressor", "Kältemittel vor dem Verdichter (Sauggas)", TEMP),
    f("heating_electricity_today", "Heating today: electricity", "Heizen heute: Strom", sensor("energy")),
    f("heating_heat_today", "Heating today: heat", "Heizen heute: Wärme", sensor("energy")),
    f("hot_water_electricity_today", "Hot water today: electricity", "Warmwasser heute: Strom", sensor("energy")),
    f("hot_water_heat_today", "Hot water today: heat", "Warmwasser heute: Wärme", sensor("energy")),
  ] },
  { icon: "mdi:ev-station", en: "Wallbox and car", de: "Wallbox und Auto", fields: [
    f("wallbox_power", "Charging power", "Ladeleistung", POWER, { hintEn: "A tap on the wallbox opens its detail view.", hintDe: "Ein Tipp auf die Wallbox öffnet die Detailansicht." }),
    f("wallbox_plugged", "Is a car plugged in?", "Ist ein Auto angesteckt?", ANY, { hintEn: "Empty = the car is only shown while it is charging.", hintDe: "Leer = das Auto ist nur beim Laden zu sehen." }),
    f("wallbox_status", "Charging status (text)", "Ladezustand (Text)", ANY, { hintEn: "“Finished” is recognised from the text.", hintDe: "„Fertig“ erkennt die Karte am Text." }),
    f("wallbox_fault", "Fault or error code", "Störung oder Fehlercode", ANY),
    ...[1, 2, 3].flatMap((n) => [
      f(`wallbox_current_${n}`, `Phase ${n}: current`, `Phase ${n}: Strom`, sensor("current")),
      f(`wallbox_voltage_${n}`, `Phase ${n}: voltage`, `Phase ${n}: Spannung`, sensor("voltage")),
    ]),
    f("wallbox_max_current", "Highest current per phase", "Höchster Strom je Phase", { entity: { filter: [{ domain: "sensor", device_class: "current" }, { domain: "number" }, { domain: "input_number" }] } }, { hintEn: "Empty = 16 A. A fixed number is possible in YAML.", hintDe: "Leer = 16 A. Eine feste Zahl geht im YAML." }),
    f("wallbox_session_energy", "Session: energy", "Ladung: Energie", sensor("energy")),
    f("wallbox_session_duration", "Session: duration", "Ladung: Dauer", sensor()),
    f("wallbox_energy", "Total meter", "Zählerstand", sensor("energy"), { hintEn: "Also gives today and this month.", hintDe: "Daraus kommen auch heute und dieser Monat." }),
    f("wallbox_temperature", "Temperature", "Temperatur", TEMP),
    f("car_soc", "Car: state of charge", "Auto: Ladestand", sensor()),
    f("car_range", "Car: range", "Auto: Reichweite", sensor()),
    f("car_target", "Car: charge limit", "Auto: Ladeziel", { entity: { filter: [{ domain: "sensor" }, { domain: "number" }, { domain: "input_number" }] } }, { hintEn: "In %. A fixed number is possible in YAML.", hintDe: "In %. Eine feste Zahl geht im YAML." }),
    f("car_capacity", "Car: battery capacity", "Auto: Akkugröße", { entity: { filter: [{ domain: "sensor" }, { domain: "input_number" }] } }, { hintEn: "In kWh. A fixed number is possible in YAML.", hintDe: "In kWh. Eine feste Zahl geht im YAML." }),
    f("car_ready", "Car: finished at", "Auto: fertig um", sensor("timestamp"), { hintEn: "Empty = estimated from state of charge and capacity.", hintDe: "Leer = aus Ladestand und Akkugröße geschätzt." }),
  ] },
  { icon: "mdi:power-plug-outline", en: "House and consumers", de: "Haus und Verbraucher", fields: [
    f("house_power", "House consumption", "Hausverbrauch", POWER, { hintEn: "Empty = calculated from grid, solar and battery.", hintDe: "Leer = aus Netz, PV und Speicher berechnet." }),
    f("consumers", "Consumers", "Verbraucher", { entity: { multiple: true, filter: { domain: "sensor", device_class: "power" } } }, { hintEn: "Empty = devices from the energy dashboard.", hintDe: "Leer = Geräte aus dem Energie-Dashboard." }),
    f("exclude_consumers", "Leave out", "Weglassen", { entity: { multiple: true, filter: { domain: "sensor", device_class: "power" } } }),
    f("consumers_count", "Shown one by one (the largest)", "Einzeln gezeigt (die größten)", { number: { min: 0, max: 5, mode: "slider" } }),
  ] },
  { icon: "mdi:water-outline", en: "Water", de: "Wasser", fields: [
    f("water_meter", "Water meter", "Wasserzähler", sensor("water"), { hintEn: "Empty = from the energy dashboard. A meter that only counts up.", hintDe: "Leer = aus dem Energie-Dashboard. Ein Zähler, der nur hochzählt." }),
    f("show_water", "Show the water meter", "Wasseruhr zeigen", YES),
  ] },
  { icon: "mdi:tune", en: "Display", de: "Anzeige", fields: [
    f("outdoor_temperature", "Outdoor temperature", "Außentemperatur", TEMP),
    f("show_today", "Show today's values", "Tageswerte zeigen", YES),
    f("currency", "Currency", "Währung", { text: {} }),
  ] },
];

const DEFAULTS: Record<string, unknown> = { grid_invert: false, battery_invert: false, show_today: true, show_water: true, consumers_count: 3 };
const FIELDS = [f("title", "Title", "Titel", { text: {} }), ...GROUPS.flatMap((g) => g.fields)];

export function toForm(config: CardConfig): Record<string, unknown> {
  const data: Record<string, unknown> = { ...DEFAULTS };
  for (const { name } of FIELDS) {
    const v = (config as any)[name];
    // Fixed numbers cannot be shown in an entity picker; they stay untouched in the YAML.
    if (v !== undefined && !(typeof v === "number" && name !== "consumers_count")) data[name] = v;
  }
  data.consumers = (config.consumers ?? []).map((x) => (typeof x === "string" ? x : x.entity));
  return data;
}

export function fromForm(data: Record<string, unknown>, old: CardConfig): CardConfig {
  const out: Record<string, unknown> = { ...old };
  for (const { name } of FIELDS) {
    const v = data[name];
    const empty = v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length);
    if (empty && typeof (old as any)[name] === "number" && name !== "consumers_count") continue;
    if (empty || v === DEFAULTS[name]) delete out[name];
    else out[name] = v;
  }
  if (Array.isArray(out.consumers)) {
    const named = new Map((old.consumers ?? []).map((x) => [typeof x === "string" ? x : x.entity, x]));
    out.consumers = (out.consumers as string[]).map((id) => named.get(id) ?? id);
  }
  return out as unknown as CardConfig;
}

class UtilityRoomCardEditor extends HTMLElement {
  private config?: CardConfig;
  private form?: HTMLElement & Record<string, any>;
  private _hass?: HomeAssistant;

  set hass(hass: HomeAssistant) {
    this._hass = hass;
    if (this.form) this.form.hass = hass;
  }

  setConfig(config: CardConfig): void {
    this.config = config;
    void this.render();
  }

  connectedCallback(): void {
    void this.render();
  }

  private async render(): Promise<void> {
    if (!this.config) return;
    const de = (this._hass?.locale?.language ?? this._hass?.language ?? "").startsWith("de");
    if (!(await ensureHaForm())) {
      this.textContent = de ? "Der visuelle Editor konnte nicht geladen werden. Bitte den Code-Editor nutzen." : "The visual editor could not be loaded. Please use the code editor.";
      return;
    }
    if (!this.form) {
      const byName = new Map(FIELDS.map((x) => [x.name, x]));
      this.form = document.createElement("ha-form") as HTMLElement & Record<string, any>;
      this.form.computeLabel = (i: { name?: string; title?: string }) => {
        const x = byName.get(i.name ?? "");
        return x ? (de ? x.de : x.en) : i.title ?? "";
      };
      this.form.computeHelper = (i: { name?: string }) => {
        const x = byName.get(i.name ?? "");
        return de ? x?.hintDe : x?.hintEn;
      };
      this.form.schema = [
        { name: "title", selector: { text: {} } },
        ...GROUPS.map((g) => ({ type: "expandable", name: "", flatten: true, title: de ? g.de : g.en, icon: g.icon, schema: g.fields.map(({ name, selector }) => ({ name, selector })) })),
      ];
      this.form.addEventListener("value-changed", (e) => {
        e.stopPropagation();
        this.config = fromForm((e as CustomEvent).detail.value, this.config!);
        this.form!.data = toForm(this.config);
        fireEvent(this, "config-changed", { config: this.config });
      });
      this.appendChild(this.form);
    }
    this.form.hass = this._hass;
    this.form.data = toForm(this.config);
  }
}

if (!customElements.get("utility-room-card-editor")) customElements.define("utility-room-card-editor", UtilityRoomCardEditor);
