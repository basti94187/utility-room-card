// Energy dashboard: sources, consumers and today's meter values.

import type { HomeAssistant } from "./types";

export interface Consumer {
  name: string;
  energy?: string;
  power?: string;
}

export interface Sources {
  gridPower?: string;
  gridImport?: string;
  gridExport?: string;
  price?: string | number;
  solarPower: string[];
  solarEnergy: string[];
  /** Positive = discharging (convention of the energy dashboard) */
  batteryPower?: string;
  batterySoc?: string;
  batteryOut?: string;
  batteryIn?: string;
  /** Water meter and its price */
  water?: string;
  waterPrice?: string | number;
  consumers: Consumer[];
}

export const NO_SOURCES: Sources = { solarPower: [], solarEnergy: [], consumers: [] };

/** Reads `energy/get_prefs`, both the current flat grid format and the older flow_from/flow_to one. */
export function parsePrefs(prefs: any, hass: HomeAssistant): Sources {
  const out: Sources = { solarPower: [], solarEnergy: [], consumers: [] };
  const first = (l: any) => (Array.isArray(l) ? l[0] : undefined);
  for (const src of prefs?.energy_sources ?? []) {
    const rate = src.stat_rate ?? first(src.power)?.stat_rate ?? undefined;
    if (src.type === "grid") {
      const from = first(src.flow_from) ?? src;
      const to = first(src.flow_to) ?? src;
      out.gridImport ??= from.stat_energy_from ?? undefined;
      out.gridExport ??= to.stat_energy_to ?? undefined;
      out.gridPower ??= rate;
      out.price ??= from.entity_energy_price ?? from.number_energy_price ?? undefined;
    } else if (src.type === "battery") {
      out.batteryPower ??= rate;
      out.batterySoc ??= src.stat_soc ?? undefined;
      out.batteryOut ??= src.stat_energy_from ?? undefined;
      out.batteryIn ??= src.stat_energy_to ?? undefined;
    } else if (src.type === "solar") {
      if (src.stat_energy_from) out.solarEnergy.push(src.stat_energy_from);
      if (rate) out.solarPower.push(rate);
    } else if (src.type === "water" && !out.water && src.stat_energy_from) {
      out.water = src.stat_energy_from;
      out.waterPrice = src.entity_energy_price ?? src.number_energy_price ?? undefined;
    }
  }
  for (const dev of prefs?.device_consumption ?? []) {
    if (!dev.stat_consumption) continue;
    out.consumers.push({
      energy: dev.stat_consumption,
      power: dev.stat_rate ?? undefined,
      name: String(dev.name || hass.states[dev.stat_consumption]?.attributes.friendly_name || dev.stat_consumption).trim(),
    });
  }
  return out;
}

export async function fetchSources(hass: HomeAssistant): Promise<Sources> {
  return parsePrefs(await hass.callWS({ type: "energy/get_prefs" }), hass);
}

/** Meter change since midnight in kWh. */
export async function fetchToday(hass: HomeAssistant, s: Sources): Promise<Record<string, number>> {
  const ids = [s.gridImport, s.gridExport, s.batteryIn, s.batteryOut, ...s.solarEnergy].filter((x): x is string => !!x);
  if (!ids.length) return {};
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const res = await hass.callWS<Record<string, Array<{ change?: number | null }>>>({
    type: "recorder/statistics_during_period",
    start_time: start.toISOString(),
    statistic_ids: ids,
    period: "day",
    types: ["change"],
    units: { energy: "kWh" },
  });
  const out: Record<string, number> = {};
  for (const id of ids) if (res?.[id]?.length) out[id] = res[id].reduce((a, r) => a + (r.change ?? 0), 0);
  return out;
}

export interface ChargedEnergy {
  today?: number;
  month?: number;
}

/** kWh charged today and since the first of the month, from the total meter of the wallbox. */
export async function fetchCharged(hass: HomeAssistant, id: string, now = new Date()): Promise<ChargedEnergy> {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const res = await hass.callWS<Record<string, Array<{ start: number | string; change?: number | null }>>>({
    type: "recorder/statistics_during_period",
    start_time: new Date(now.getFullYear(), now.getMonth(), 1).toISOString(),
    statistic_ids: [id],
    period: "day",
    types: ["change"],
    units: { energy: "kWh" },
  });
  const rows = res?.[id];
  if (!rows?.length) return {};
  const add = (list: typeof rows) => list.reduce((a, r) => a + (r.change ?? 0), 0);
  return { today: add(rows.filter((r) => new Date(r.start).getTime() >= midnight)), month: add(rows) };
}

export interface WaterUse {
  /** Litres since midnight, as far as the statistics reach */
  today?: number;
  /** Meter reading in litres at the end of the statistics */
  meter?: number;
}

/** Water since midnight. Statistics are up to an hour behind, so the last reading comes along to add the rest. */
export async function fetchWater(hass: HomeAssistant, id: string, now = new Date()): Promise<WaterUse> {
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const res = await hass.callWS<Record<string, Array<{ start: number | string; change?: number | null; state?: number | null }>>>({
    type: "recorder/statistics_during_period",
    start_time: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 7).toISOString(),
    statistic_ids: [id],
    period: "day",
    types: ["change", "state"],
    units: { volume: "L" },
  });
  const rows = res?.[id];
  if (!rows?.length) return {};
  const today = rows.filter((r) => new Date(r.start).getTime() >= midnight).reduce((a, r) => a + (r.change ?? 0), 0);
  return { today, meter: rows[rows.length - 1].state ?? undefined };
}
