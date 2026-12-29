// Turns entity states into what the wall shows. No DOM, no Lit, so it can be tested.
//
// undefined = not configured (the label is left out), null = configured but no value right now (shown as a dash).

import type { ChargedEnergy, Sources, WaterUse } from "./energy";
import type { CardConfig, HomeAssistant } from "./types";

export type Value = number | null | undefined;
export type HeatPumpMode = "off" | "heating" | "hot_water" | "running" | "fault";

export type ChargerState = "free" | "plugged" | "charging" | "done" | "fault" | "lost";
export type Mix = Array<{ source: "pv" | "battery" | "grid"; share: number }>;

export interface Charger {
  state: ChargerState;
  /** Show the car? */
  car: boolean;
  /** Does an entity tell whether a car is plugged in? */
  plugKnown: boolean;
  /** Text of the fault, empty if the entity only says yes or no */
  faultText: string;
  phases: Array<{ current: Value; voltage: Value }>;
  maxCurrent: number;
  from: Mix;
  sessionEnergy: Value;
  /** Minutes */
  sessionTime: Value;
  /** Energy of the session at the price of the grid */
  sessionCost: Value;
  total: Value;
  temperature: Value;
  charged: ChargedEnergy;
  soc: Value;
  range: Value;
  target: Value;
  capacity: Value;
  ready?: { at: Date; estimated: boolean };
}

/** What the heat pump detail shows beyond the wall. */
export interface Heating {
  compressor: Value;
  compressorUnit: string;
  flow: Value;
  return: Value;
  /** l/h */
  rate: Value;
  air: Value;
  hotGas: Value;
  liquid: Value;
  expanded: Value;
  suction: Value;
  buffer: Value;
  target: Value;
  curve: Value;
  /** Is the pump of the heating circuit running? undefined = no entity */
  pump: boolean | null | undefined;
  mixer: Value;
  pressure: Value;
  rod: Value;
  heatingElectricity: Value;
  heatingHeat: Value;
  waterElectricity: Value;
  waterHeat: Value;
}

/** Consumption only, no flow rate: a meter says nothing reliable about water running right now. */
export interface Water {
  /** Litres */
  today: Value;
  /** m³ */
  meter: Value;
  cost: Value;
  /** Water was used today, so the pipe is shown in motion */
  used: boolean;
}

export interface Item {
  name: string;
  power: Value;
  entity?: string;
}

export interface Today {
  solar?: number;
  selfUse?: number;
  autarky?: number;
  imported?: number;
  exported?: number;
  cost?: number;
}

export interface Model {
  pv: Value;
  strings: Value[];
  inverter: Value;
  inverterFault: boolean;
  inverterTemp: Value;
  /** + = charging */
  battery: Value;
  soc: Value;
  minSoc: number;
  capacity: Value;
  usable: Value;
  /** + = import */
  grid: Value;
  gridLimit: Value;
  /** undefined = unknown */
  gridDown: boolean | null | undefined;
  house: Value;
  houseFrom: Mix;
  /** Hours the battery alone lasts at the current consumption */
  reserve: Value;
  heatPump: { power: Value; heat: Value; cop: Value; mode?: HeatPumpMode; defrost: boolean; fan: Value; heating: Value; water: Value; target: Value };
  heating: Heating;
  wallbox: Value;
  charger: Charger;
  consumers: Item[];
  others: { count: number; power: number } | undefined;
  unmeasured: Value;
  /** undefined = no water meter */
  water: Water | undefined;
  outdoor: Value;
  today: Today;
  state: "ok" | "outage" | "fault";
  faults: number;
}

const DEAD = new Set(["unavailable", "unknown", "none", ""]);
/** Below this a line counts as idle. */
export const IDLE_W = 5;
const HEAT_PUMP_ON_W = 100;
/** A plugged car draws a few watts without charging. */
const CHARGING_W = 100;

function raw(hass: HomeAssistant, id?: string): string | null | undefined {
  if (!id) return undefined;
  const s = hass.states[id]?.state;
  return s === undefined || DEAD.has(String(s).toLowerCase()) ? null : String(s);
}

export function num(hass: HomeAssistant, id?: string | number): Value {
  if (typeof id === "number") return id;
  const s = raw(hass, id);
  if (s === undefined || s === null) return s;
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
}

/** Power in W, whatever the unit of the entity. */
export function watts(hass: HomeAssistant, id?: string | number): Value {
  const v = num(hass, id);
  if (typeof v !== "number" || typeof id === "number") return v;
  const unit = String(hass.states[id!]?.attributes.unit_of_measurement ?? "W");
  return unit === "kW" ? v * 1000 : unit === "MW" ? v * 1e6 : v;
}

const sum = (list: Value[]): Value => {
  if (!list.length || list.every((v) => v === undefined)) return undefined;
  return list.some((v) => v === null) ? null : list.reduce<number>((a, v) => a + (v ?? 0), 0);
};
const neg = (v: Value): Value => (typeof v === "number" ? -v || 0 : v);

/** Is a fault entity (binary sensor, error text, error number) reporting something? */
export function isFault(state: string | null | undefined): boolean {
  if (state === null || state === undefined) return false;
  return !["off", "ok", "0", "0.0", "no", "none", "normal", "no error", "no alarm", "keine", "false", "[]"].includes(state.trim().toLowerCase().replace(/_/g, " "));
}

export function isGridDown(state: string | null | undefined, downState?: string): boolean | null | undefined {
  if (state === null || state === undefined) return state;
  const s = state.trim().toLowerCase();
  if (downState) return s === downState.trim().toLowerCase();
  return /off.?grid|island|insel|outage|ausfall|blackout|disconnect/.test(s) || s === "off";
}

export function heatPumpMode(text: string | null | undefined, power: Value, fault: boolean): HeatPumpMode | undefined {
  if (fault) return "fault";
  if (power === undefined && text === undefined) return undefined;
  const idle = typeof power === "number" && power < HEAT_PUMP_ON_W;
  const s = (text ?? "").toLowerCase();
  if (/standby|bereit|idle|\boff\b|\baus\b/.test(s) || idle) return "off";
  if (/hot.?water|warm.?wasser|dhw|domestic/.test(s)) return "hot_water";
  if (/heiz|heat/.test(s)) return "heating";
  return typeof power === "number" ? "running" : undefined;
}

/** kWh, whatever the unit of the entity. */
function kwh(hass: HomeAssistant, id?: string | number): Value {
  const v = num(hass, id);
  if (typeof v !== "number" || typeof id === "number") return v;
  const unit = hass.states[id!]?.attributes.unit_of_measurement;
  return unit === "Wh" ? v / 1000 : unit === "MWh" ? v * 1000 : v;
}

/** Minutes, from a number with a unit or from "h:mm:ss". */
function minutes(hass: HomeAssistant, id?: string): Value {
  const s = raw(hass, id);
  if (s === undefined || s === null) return s;
  const clock = /^(\d+):(\d\d)(?::(\d\d))?$/.exec(s);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]) + Number(clock[3] ?? 0) / 60;
  const v = Number(s);
  if (!Number.isFinite(v)) return null;
  const unit = hass.states[id!]?.attributes.unit_of_measurement;
  return unit === "h" ? v * 60 : unit === "d" ? v * 1440 : unit === "min" ? v : v / 60;
}

/** Litres per hour. */
function litres(hass: HomeAssistant, id?: string): Value {
  const v = num(hass, id);
  if (typeof v !== "number") return v;
  const unit = String(hass.states[id!]?.attributes.unit_of_measurement ?? "").toLowerCase().replace("³", "3");
  return unit === "l/min" ? v * 60 : unit === "m3/h" ? v * 1000 : unit === "l/s" ? v * 3600 : v;
}

const LITRES: Record<string, number> = { l: 1, m3: 1000, gal: 3.785411784, ft3: 28.316846592, ccf: 2831.6846592 };
const volumeUnit = (unit: unknown) => LITRES[String(unit ?? "").toLowerCase().replace("³", "3")];

export function buildWater(hass: HomeAssistant, c: CardConfig, src: Sources, use: WaterUse): Water | undefined {
  const id = c.water_meter || src.water;
  if (!id || c.show_water === false) return undefined;
  const v = num(hass, id);
  const factor = volumeUnit(hass.states[id]?.attributes.unit_of_measurement);
  const live = typeof v === "number" && factor ? v * factor : undefined;
  // What the meter counted since the last statistics. Going backwards is a misread or a new meter, never consumption.
  const rest = live !== undefined && use.meter !== undefined ? Math.max(0, live - use.meter) : 0;
  const today = use.today === undefined ? null : use.today + rest;
  const price = num(hass, src.waterPrice);
  const per = typeof src.waterPrice === "string" ? volumeUnit(String(hass.states[src.waterPrice]?.attributes.unit_of_measurement ?? "").split("/")[1]) ?? 1000 : 1000;
  return { today, meter: live === undefined ? null : live / 1000, cost: today !== null && typeof price === "number" ? (today * price) / per : undefined, used: today !== null && today >= 0.5 };
}

function isOn(state: string | null | undefined): boolean | null | undefined {
  if (state === null || state === undefined) return state;
  const v = Number(state);
  return Number.isFinite(v) ? v > 0 : !/^(off|false|no|aus|nein|idle|standby|stopped)$/i.test(state.trim());
}

function buildHeating(hass: HomeAssistant, c: CardConfig): Heating {
  return {
    compressor: num(hass, c.heat_pump_compressor_speed),
    compressorUnit: String(hass.states[c.heat_pump_compressor_speed ?? ""]?.attributes.unit_of_measurement ?? ""),
    flow: num(hass, c.heat_pump_flow_temperature),
    return: num(hass, c.heat_pump_return_temperature),
    rate: litres(hass, c.heat_pump_flow_rate),
    air: num(hass, c.heat_pump_air_temperature),
    hotGas: num(hass, c.heat_pump_hot_gas_temperature),
    liquid: num(hass, c.heat_pump_liquid_temperature),
    expanded: num(hass, c.heat_pump_expanded_temperature),
    suction: num(hass, c.heat_pump_suction_temperature),
    buffer: num(hass, c.buffer_temperature),
    target: num(hass, c.heating_target),
    curve: num(hass, c.heating_curve),
    pump: isOn(raw(hass, c.heating_pump)),
    mixer: num(hass, c.heating_mixer),
    pressure: num(hass, c.heating_pressure),
    rod: watts(hass, c.heating_rod_power),
    heatingElectricity: kwh(hass, c.heating_electricity_today),
    heatingHeat: kwh(hass, c.heating_heat_today),
    waterElectricity: kwh(hass, c.hot_water_electricity_today),
    waterHeat: kwh(hass, c.hot_water_heat_today),
  };
}

export type WaterPath = "heating" | "hot_water" | "unknown" | undefined;

/** Which way does the water of the heat pump take, and is the heating circuit moving? Nothing is assumed without a reason. */
export function waterPath(m: Pick<Model, "heatPump" | "heating">): { path: WaterPath; circuit: boolean; mixing: boolean } {
  const { mode } = m.heatPump;
  const h = m.heating;
  const moving = typeof h.rate === "number" ? h.rate > 20 : mode === "heating" || mode === "hot_water" || mode === "running";
  const path: WaterPath = !moving ? undefined : mode === "hot_water" ? "hot_water" : mode === "heating" || mode === "off" ? "heating" : "unknown";
  const circuit = h.pump ?? mode === "heating";
  const heating = m.heatPump.heating;
  // Return water is mixed in when the circuit is cooler than the buffer it is fed from.
  return { path, circuit, mixing: circuit && typeof h.buffer === "number" && typeof heating === "number" && h.buffer > heating + 1 };
}

export function isPlugged(state: string | null | undefined): boolean | null | undefined {
  if (state === null || state === undefined) return state;
  return !/^(off|0|false|no|nein|idle|a)$|not.?connected|disconnected|unplugged|no.?(car|vehicle)|getrennt|kein|nicht/.test(state.trim().toLowerCase());
}

export const isPureSun = (from: Mix): boolean => from.length === 1 && from[0].source === "pv";

/** The rest of the house comes first: the car gets what is left of the sun, then battery, then grid. */
export function chargerMix(house: Value, from: Mix, power: Value): Mix {
  if (typeof house !== "number" || typeof power !== "number" || power <= IDLE_W || house <= 0) return [];
  const has = (s: Mix[number]["source"]) => (from.find((x) => x.source === s)?.share ?? 0) * house;
  const p = Math.min(power, house);
  const grid = Math.min(p, has("grid"));
  const battery = Math.min(p - grid, has("battery"));
  const parts = [["pv", p - grid - battery], ["battery", battery], ["grid", grid]] as const;
  return parts.filter(([, w]) => w / p > 0.005).map(([source, w]) => ({ source, share: w / p }));
}

function buildCharger(hass: HomeAssistant, c: CardConfig, power: Value, house: Value, from: Mix, price: Value, charged: ChargedEnergy, now: number): Charger {
  const faultRaw = raw(hass, c.wallbox_fault);
  const fault = isFault(faultRaw);
  const status = (raw(hass, c.wallbox_status) ?? "").toLowerCase();
  const charging = typeof power === "number" && power > CHARGING_W;
  const soc = num(hass, c.car_soc);
  const target = num(hass, c.car_target);
  const capacity = kwh(hass, c.car_capacity);
  const plugged = isPlugged(raw(hass, c.wallbox_plugged));
  const car = charging || (plugged ?? false);
  const full = typeof soc === "number" && soc >= (target ?? 100);
  const done = car && (full || /complete|finish|fertig|\bdone\b|\bfull\b|beendet/.test(status));
  const sessionEnergy = kwh(hass, c.wallbox_session_energy);

  let ready: Charger["ready"];
  const at = raw(hass, c.car_ready);
  if (charging && at && Number.isFinite(Date.parse(at))) ready = { at: new Date(at), estimated: false };
  else if (charging && !c.car_ready && typeof soc === "number" && typeof capacity === "number" && soc < (target ?? 100)) {
    ready = { at: new Date(now + ((((target ?? 100) - soc) / 100) * capacity * 3.6e9) / (power as number)), estimated: true };
  }
  const text = fault && faultRaw && !/^(on|true|1)$/i.test(faultRaw.trim()) ? (hass.formatEntityState?.(hass.states[c.wallbox_fault!]) ?? faultRaw.replace(/_/g, " ")) : "";
  return {
    state: fault ? "fault" : charging ? "charging" : power === null ? "lost" : done ? "done" : car ? "plugged" : "free",
    car,
    plugKnown: typeof plugged === "boolean",
    faultText: text && text[0].toUpperCase() + text.slice(1),
    phases: ([1, 2, 3] as const).map((n) => ({ current: num(hass, c[`wallbox_current_${n}`]), voltage: num(hass, c[`wallbox_voltage_${n}`]) })).filter((p) => p.current !== undefined || p.voltage !== undefined),
    maxCurrent: num(hass, c.wallbox_max_current) || 16,
    from: chargerMix(house, from, power),
    sessionEnergy,
    sessionTime: minutes(hass, c.wallbox_session_duration),
    sessionCost: typeof sessionEnergy === "number" && typeof price === "number" ? sessionEnergy * price : undefined,
    total: kwh(hass, c.wallbox_energy),
    temperature: num(hass, c.wallbox_temperature),
    charged,
    soc,
    range: num(hass, c.car_range),
    target,
    capacity,
    ready,
  };
}

export function todayValues(v: Record<string, number>, s: Sources, price: Value): Today {
  const get = (id?: string) => (id ? v[id] : undefined);
  const solar = s.solarEnergy.some((id) => v[id] !== undefined) ? s.solarEnergy.reduce((a, id) => a + (v[id] ?? 0), 0) : undefined;
  const imported = get(s.gridImport);
  const exported = get(s.gridExport);
  const house = imported === undefined ? undefined : imported - (exported ?? 0) + (solar ?? 0) + (get(s.batteryOut) ?? 0) - (get(s.batteryIn) ?? 0);
  const clamp = (x: number) => Math.max(0, Math.min(1, x));
  return {
    solar,
    imported,
    exported,
    selfUse: solar && solar > 0.05 ? clamp((solar - (exported ?? 0)) / solar) : undefined,
    autarky: house && house > 0.05 ? clamp(1 - imported! / house) : undefined,
    cost: imported !== undefined && typeof price === "number" ? imported * price : undefined,
  };
}

export function buildModel(hass: HomeAssistant, c: CardConfig, src: Sources, todayKWh: Record<string, number> = {}, charged: ChargedEnergy = {}, now = Date.now(), waterUse: WaterUse = {}): Model {
  const pv = c.solar_power ? watts(hass, c.solar_power) : sum(src.solarPower.map((id) => watts(hass, id)));
  const strings = ([1, 2] as const)
    .map((n) => {
      const p = c[`solar_string_${n}_power`];
      if (p) return watts(hass, p);
      const u = num(hass, c[`solar_string_${n}_voltage`]);
      const i = num(hass, c[`solar_string_${n}_current`]);
      if (u === undefined || i === undefined) return undefined;
      return u === null || i === null ? null : u * i;
    })
    .filter((v) => v !== undefined);

  const down = isGridDown(raw(hass, c.backup_status), c.backup_down_state);
  let grid = watts(hass, c.grid_power || src.gridPower);
  if (c.grid_invert) grid = neg(grid);
  if (down) grid = 0;

  // Entities are read as "positive = discharging"; inside the card positive means charging.
  let battery = watts(hass, c.battery_power || src.batteryPower);
  if (!c.battery_invert) battery = neg(battery);
  const soc = num(hass, c.battery_soc || src.batterySoc);
  const minSoc = num(hass, c.battery_min_soc) ?? 0;
  const capacity = num(hass, c.battery_capacity);
  const usable = typeof soc === "number" && typeof capacity === "number" ? (Math.max(0, soc - minSoc) / 100) * capacity : capacity === undefined ? undefined : soc === undefined ? undefined : null;

  const own = watts(hass, c.inverter_power);
  const dc = pv === undefined && battery === undefined ? undefined : pv === null || battery === null ? null : (pv ?? 0) - (battery ?? 0);
  const inverter = own !== undefined ? own : dc;

  let house = watts(hass, c.house_power);
  if (house === undefined && grid !== undefined) house = grid === null || dc === null ? null : Math.max(0, grid + (dc ?? 0));

  const houseFrom: Mix = [];
  if (typeof house === "number" && house > IDLE_W) {
    const g = Math.min(house, Math.max(0, grid ?? 0));
    const b = Math.min(house - g, Math.max(0, -(battery ?? 0)));
    const parts = [["pv", house - g - b], ["battery", b], ["grid", g]] as const;
    for (const [source, w] of parts) if (w / house > 0.005) houseFrom.push({ source, share: w / house });
  }

  const hpFault = isFault(raw(hass, c.heat_pump_fault));
  const hpPower = watts(hass, c.heat_pump_power);
  const heat = watts(hass, c.heat_pump_heat);
  const modeText = raw(hass, c.heat_pump_mode);
  const mode = heatPumpMode(modeText, hpPower, hpFault);
  const defrost = !hpFault && ((isOn(raw(hass, c.heat_pump_defrost)) ?? false) || /defrost|abtau|enteis/i.test(modeText ?? ""));
  const running = mode === "heating" || mode === "hot_water" || mode === "running";
  const wallbox = watts(hass, c.wallbox_power);
  const price = num(hass, src.price);
  const charger = buildCharger(hass, c, wallbox, house, houseFrom, price, charged, now);

  // Consumers: own list or energy dashboard, without the devices that hang on the wall themselves.
  const skip = new Set([c.heat_pump_power, c.wallbox_power, c.wallbox_energy, ...(c.exclude_consumers ?? [])].filter(Boolean) as string[]);
  const list: Item[] = c.consumers?.length
    ? c.consumers.map((x) => (typeof x === "string" ? { entity: x } : x) as { entity: string; name?: string }).map((x) => ({ entity: x.entity, name: x.name ?? hass.states[x.entity]?.attributes.friendly_name ?? x.entity, power: watts(hass, x.entity) }))
    : src.consumers.filter((x) => x.power && !skip.has(x.power) && !(x.energy && skip.has(x.energy))).map((x) => ({ entity: x.power, name: x.name, power: watts(hass, x.power) }));
  const live = list.filter((x) => typeof x.power === "number").sort((a, b) => (b.power as number) - (a.power as number));
  const count = c.consumers_count ?? 3;
  // A single leftover is shown by its name instead of "others (1)".
  const cut = live.length === count + 1 && count > 0 ? live.length : count;
  const consumers = live.slice(0, cut);
  const rest = live.slice(cut);
  const measured = live.reduce((a, x) => a + (x.power as number), 0) + (hpPower ?? 0) + (wallbox ?? 0);
  const unmeasured: Value = typeof house === "number" ? Math.max(0, house - measured) : house;

  const inverterFault = isFault(raw(hass, c.inverter_alarm));
  // Several values of the system missing at once: the connection to the inverter is gone.
  const lost = [pv, battery, soc].filter((v) => v !== undefined);
  const inverterLost = lost.length > 0 && lost.every((v) => v === null);
  const faults = Number(inverterFault || inverterLost) + Number(hpFault) + Number(charger.state === "fault");

  return {
    pv,
    strings,
    inverter,
    inverterFault: inverterFault || inverterLost,
    inverterTemp: num(hass, c.inverter_temperature),
    battery,
    soc,
    minSoc,
    capacity,
    usable,
    grid,
    gridLimit: watts(hass, c.grid_limit),
    gridDown: down,
    house,
    houseFrom,
    reserve: typeof usable === "number" && typeof house === "number" && house > IDLE_W ? usable / (house / 1000) : usable === undefined ? undefined : null,
    heatPump: {
      power: hpPower,
      heat,
      cop: running && !defrost && typeof heat === "number" && typeof hpPower === "number" && hpPower > 0 ? heat / hpPower : undefined,
      mode,
      defrost,
      fan: num(hass, c.heat_pump_fan_speed),
      heating: num(hass, c.heating_temperature),
      water: num(hass, c.hot_water_temperature),
      target: num(hass, c.hot_water_target),
    },
    heating: buildHeating(hass, c),
    wallbox,
    charger,
    consumers,
    others: rest.length ? { count: rest.length, power: rest.reduce((a, x) => a + (x.power as number), 0) } : undefined,
    unmeasured,
    water: buildWater(hass, c, src, waterUse),
    outdoor: num(hass, c.outdoor_temperature),
    today: todayValues(todayKWh, src, price),
    state: down ? "outage" : faults ? "fault" : "ok",
    faults,
  };
}

/** Seconds per turn of the fan: calm on purpose, but faster when the real one is. 0 = stands still. */
export function fanSeconds(m: Model["heatPump"]): number {
  if (m.mode === "off" || m.mode === "fault" || m.mode === undefined) return 0;
  if (typeof m.fan === "number") return m.fan > 20 ? Math.max(1.6, Math.min(8, 1330 / m.fan)) : 0;
  if (m.defrost) return 0;
  return typeof m.power === "number" ? Math.max(1.9, 4 - m.power / 790) : 0;
}
