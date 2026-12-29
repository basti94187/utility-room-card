// Turns entity states into what the wall shows. No DOM, no Lit, so it can be tested.
//
// undefined = not configured (the label is left out), null = configured but no value right now (shown as a dash).

import type { Sources } from "./energy";
import type { CardConfig, HomeAssistant } from "./types";

export type Value = number | null | undefined;
export type HeatPumpMode = "off" | "heating" | "hot_water" | "running" | "fault";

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
  houseFrom: Array<{ source: "pv" | "battery" | "grid"; share: number }>;
  /** Hours the battery alone lasts at the current consumption */
  reserve: Value;
  heatPump: { power: Value; heat: Value; cop: Value; mode?: HeatPumpMode; fan: Value; heating: Value; water: Value; target: Value };
  wallbox: Value;
  consumers: Item[];
  others: { count: number; power: number } | undefined;
  unmeasured: Value;
  outdoor: Value;
  today: Today;
  state: "ok" | "outage" | "fault";
  faults: number;
}

const DEAD = new Set(["unavailable", "unknown", "none", ""]);
/** Below this a line counts as idle. */
export const IDLE_W = 5;
const HEAT_PUMP_ON_W = 100;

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
  return !["off", "ok", "0", "0.0", "no", "none", "normal", "no error", "no alarm", "keine", "false", "[]"].includes(state.trim().toLowerCase());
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

export function buildModel(hass: HomeAssistant, c: CardConfig, src: Sources, todayKWh: Record<string, number> = {}): Model {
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

  const houseFrom: Model["houseFrom"] = [];
  if (typeof house === "number" && house > IDLE_W) {
    const g = Math.min(house, Math.max(0, grid ?? 0));
    const b = Math.min(house - g, Math.max(0, -(battery ?? 0)));
    const parts = [["pv", house - g - b], ["battery", b], ["grid", g]] as const;
    for (const [source, w] of parts) if (w / house > 0.005) houseFrom.push({ source, share: w / house });
  }

  const hpFault = isFault(raw(hass, c.heat_pump_fault));
  const hpPower = watts(hass, c.heat_pump_power);
  const heat = watts(hass, c.heat_pump_heat);
  const mode = heatPumpMode(raw(hass, c.heat_pump_mode), hpPower, hpFault);
  const running = mode === "heating" || mode === "hot_water" || mode === "running";
  const wallbox = watts(hass, c.wallbox_power);

  // Consumers: own list or energy dashboard, without the devices that hang on the wall themselves.
  const skip = new Set([c.heat_pump_power, c.wallbox_power, ...(c.exclude_consumers ?? [])].filter(Boolean) as string[]);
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
  const faults = Number(inverterFault || inverterLost) + Number(hpFault);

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
      cop: running && typeof heat === "number" && typeof hpPower === "number" && hpPower > 0 ? heat / hpPower : undefined,
      mode,
      fan: num(hass, c.heat_pump_fan_speed),
      heating: num(hass, c.heating_temperature),
      water: num(hass, c.hot_water_temperature),
      target: num(hass, c.hot_water_target),
    },
    wallbox,
    consumers,
    others: rest.length ? { count: rest.length, power: rest.reduce((a, x) => a + (x.power as number), 0) } : undefined,
    unmeasured,
    outdoor: num(hass, c.outdoor_temperature),
    today: todayValues(todayKWh, src, num(hass, src.price)),
    state: down ? "outage" : faults ? "fault" : "ok",
    faults,
  };
}

/** Seconds per turn of the fan: calm on purpose, but faster when the real one is. 0 = stands still. */
export function fanSeconds(m: Model["heatPump"]): number {
  if (m.mode === "off" || m.mode === "fault" || m.mode === undefined) return 0;
  if (typeof m.fan === "number") return m.fan > 20 ? Math.max(1.6, Math.min(8, 1330 / m.fan)) : 0;
  return typeof m.power === "number" ? Math.max(1.9, 4 - m.power / 790) : 0;
}
