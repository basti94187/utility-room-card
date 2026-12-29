import assert from "node:assert/strict";
import { test } from "node:test";
import { NO_SOURCES, fetchCharged, fetchWater, parsePrefs } from "../src/energy";
import { heatPumpLines } from "../src/heat-pump-lines";
import { buildModel, chargerMix, fanSeconds, heatPumpMode, isFault, isGridDown, isPlugged, todayValues, waterPath } from "../src/model";
import type { HomeAssistant } from "../src/types";

const hass = (s: Record<string, string | number | [string | number, string]>): HomeAssistant => ({
  states: Object.fromEntries(
    Object.entries(s).map(([id, v]) => {
      const [state, unit] = Array.isArray(v) ? v : [v, "W"];
      return [id, { entity_id: id, state: String(state), attributes: { unit_of_measurement: unit, friendly_name: id } }];
    }),
  ),
  callWS: async () => ({}) as never,
});
const base = { type: "custom:utility-room-card", grid_power: "g", solar_power: "p", battery_power: "b", battery_soc: "s", battery_capacity: 15, battery_min_soc: 5 };

test("sun: house, export and shares", () => {
  const m = buildModel(hass({ g: -2450, p: [6.2, "kW"], b: -2400, s: 64 }), base, NO_SOURCES);
  assert.equal(m.battery, 2400);
  assert.equal(m.inverter, 3800);
  assert.equal(m.house, 1350);
  assert.deepEqual(m.houseFrom, [{ source: "pv", share: 1 }]);
  assert.equal(Math.round(m.usable! * 100), 885);
  assert.equal(m.state, "ok");
});

test("inverted signs", () => {
  const m = buildModel(hass({ g: 500, p: 0, b: 300, s: 50 }), { ...base, grid_invert: true, battery_invert: true }, NO_SOURCES);
  assert.equal(m.grid, -500);
  assert.equal(m.battery, 300);
});

test("evening: battery and grid share the house", () => {
  const m = buildModel(hass({ g: 500, p: 0, b: 1500, s: 50 }), base, NO_SOURCES);
  assert.equal(m.house, 2000);
  assert.deepEqual(m.houseFrom.map((x) => [x.source, x.share]), [["battery", 0.75], ["grid", 0.25]]);
  assert.equal(m.reserve! > 3.3 && m.reserve! < 3.4, true);
});

test("missing values stay missing, never 0", () => {
  const m = buildModel(hass({ g: 1240, p: "unavailable", b: "unavailable", s: "unknown" }), base, NO_SOURCES);
  assert.equal(m.pv, null);
  assert.equal(m.house, null);
  assert.equal(m.unmeasured, null);
  assert.equal(m.reserve, null);
  assert.equal(m.state, "fault");
  assert.equal(m.inverterFault, true);
});

test("nothing configured gives no values and no fault", () => {
  const m = buildModel(hass({}), { type: "x" }, NO_SOURCES);
  assert.equal(m.pv, undefined);
  assert.equal(m.house, undefined);
  assert.equal(m.state, "ok");
  assert.deepEqual(m.strings, []);
});

test("grid only", () => {
  const m = buildModel(hass({ g: 700 }), { type: "x", grid_power: "g" }, NO_SOURCES);
  assert.equal(m.house, 700);
  assert.equal(m.inverter, undefined);
});

test("outage: grid counts as 0 even if the meter is gone", () => {
  const m = buildModel(hass({ g: "unavailable", p: 900, b: 650, s: 47, k: "Off-grid" }), { ...base, backup_status: "k" }, NO_SOURCES);
  assert.equal(m.state, "outage");
  assert.equal(m.grid, 0);
  assert.equal(m.house, 1550);
  assert.equal(isGridDown("On-grid"), false);
  assert.equal(isGridDown("off"), true);
  assert.equal(isGridDown("2", "2"), true);
  assert.equal(isGridDown(null), null);
});

test("strings from power or voltage x current", () => {
  const m = buildModel(hass({ u: [300, "V"], i: [2, "A"], w: 450 }), { type: "x", solar_string_1_voltage: "u", solar_string_1_current: "i", solar_string_2_power: "w" }, NO_SOURCES);
  assert.deepEqual(m.strings, [600, 450]);
});

test("consumers: wall devices are not counted twice", () => {
  const src = { ...NO_SOURCES, gridPower: "g", consumers: ["hp", "wb", "a", "b2", "c", "d"].map((x) => ({ name: x, power: x })) };
  const m = buildModel(hass({ g: 2000, hp: 900, wb: 0, a: 300, b2: 50, c: 200, d: 100 }), { type: "x", heat_pump_power: "hp", wallbox_power: "wb", exclude_consumers: ["d"] }, src);
  assert.deepEqual(m.consumers.map((x) => x.name), ["a", "c", "b2"]);
  assert.equal(m.others, undefined);
  assert.equal(m.unmeasured, 550);
});

test("heat pump modes", () => {
  assert.equal(heatPumpMode("Warmwasser", 1700, false), "hot_water");
  assert.equal(heatPumpMode("Active (Heating)", 500, false), "heating");
  assert.equal(heatPumpMode("Heizung", 40, false), "off");
  assert.equal(heatPumpMode("Bereitschaft", 40, false), "off");
  assert.equal(heatPumpMode(undefined, 800, false), "running");
  assert.equal(heatPumpMode("Heizung", 0, true), "fault");
  assert.equal(heatPumpMode(undefined, undefined, false), undefined);
});

test("faults and fan", () => {
  for (const ok of ["None", "off", "0", "OK"]) assert.equal(isFault(ok), false);
  for (const bad of ["on", "Low insulation resistance", "F.022"]) assert.equal(isFault(bad), true);
  const hp = { power: 500, heat: 2000, cop: 4, heating: 35, water: 50, target: 54 };
  assert.equal(fanSeconds({ ...hp, mode: "heating", fan: 370 }).toFixed(1), "3.6");
  assert.equal(fanSeconds({ ...hp, mode: "off", fan: 370 }), 0);
  assert.equal(fanSeconds({ ...hp, mode: "heating", fan: undefined }) > 3, true);
});

test("today from the energy dashboard", () => {
  const src = parsePrefs(
    {
      energy_sources: [
        { type: "grid", stat_energy_from: "gi", stat_energy_to: "ge", stat_rate: "g", entity_energy_price: "eur" },
        { type: "solar", stat_energy_from: "pv", stat_rate: "p" },
        { type: "battery", stat_energy_from: "bo", stat_energy_to: "bi", stat_rate: "b", stat_soc: "s" },
      ],
      device_consumption: [{ stat_consumption: "x", stat_rate: "xw", name: " Dryer " }],
    },
    hass({}),
  );
  assert.equal(src.batterySoc, "s");
  assert.equal(src.consumers[0].name, "Dryer");
  const t = todayValues({ gi: 4, ge: 2, pv: 10, bi: 3, bo: 1 }, src, 0.3);
  assert.equal(t.selfUse, 0.8);
  assert.equal(t.autarky, 0.6);
  assert.equal(t.cost!.toFixed(2), "1.20");
});

test("a single leftover consumer keeps its name", () => {
  const src = { ...NO_SOURCES, consumers: ["a", "b", "c", "d", "e"].map((x) => ({ name: x, power: x })) };
  const h = hass({ g: 2000, a: 5, b: 4, c: 3, d: 2, e: 1 });
  assert.equal(buildModel(h, { type: "x", grid_power: "g" }, { ...src, consumers: src.consumers.slice(0, 4) }).consumers.length, 4);
  const five = buildModel(h, { type: "x", grid_power: "g" }, src);
  assert.equal(five.consumers.length, 3);
  assert.deepEqual(five.others, { count: 2, power: 3 });
});

test("charging: the rest of the house comes first", () => {
  // 7.4 kW sun, 3.45 kW grid, 1.2 kW battery, car takes 11 kW
  const m = buildModel(hass({ g: 3450, p: 7400, b: 1200, s: 80, wb: 11000 }), { ...base, wallbox_power: "wb" }, NO_SOURCES);
  assert.equal(m.charger.state, "charging");
  assert.equal(m.charger.car, true);
  assert.deepEqual(m.charger.from.map((x) => [x.source, Math.round(x.share * 11000)]), [["pv", 6350], ["battery", 1200], ["grid", 3450]]);
  assert.deepEqual(chargerMix(5000, [{ source: "pv", share: 1 }], 4200), [{ source: "pv", share: 1 }]);
  assert.deepEqual(chargerMix(null, [], 4200), []);
});

test("wallbox states", () => {
  const state = (s: Record<string, string | number>, extra = {}) =>
    buildModel(hass({ wb: 0, plug: "on", err: "no_error", ...s }), { type: "x", wallbox_power: "wb", wallbox_plugged: "plug", wallbox_fault: "err", ...extra }, NO_SOURCES).charger;
  assert.equal(state({ plug: "off" }).state, "free");
  assert.equal(state({ plug: "off" }).car, false);
  assert.equal(state({ plug: "off" }).plugKnown, true);
  assert.equal(state({}, { wallbox_plugged: undefined }).plugKnown, false);
  assert.equal(state({ wb: 4 }).state, "plugged");
  assert.equal(state({ wb: 4200, plug: "unavailable" }).car, true);
  assert.equal(state({ wb: "unavailable", plug: "unavailable" }).state, "lost");
  assert.equal(state({ soc: 80 }, { car_soc: "soc", car_target: 80 }).state, "done");
  assert.equal(state({ soc: 62 }, { car_soc: "soc", car_target: 80 }).state, "plugged");
  assert.equal(state({ st: "Finished" }, { wallbox_status: "st" }).state, "done");
  assert.equal(state({ err: "ground_failure" }).state, "fault");
  assert.equal(state({ err: "ground_failure" }).faultText, "Ground failure");
  assert.equal(state({ err: "on" }).faultText, "");
  for (const no of ["off", "Not connected", "disconnected", "Kein Auto", "A"]) assert.equal(isPlugged(no), false, no);
  for (const yes of ["on", "Connected", "plugged", "B"]) assert.equal(isPlugged(yes), true, yes);
});

test("a wallbox fault counts, no_error does not", () => {
  const c = { type: "x", grid_power: "g", wallbox_power: "wb", wallbox_fault: "err" };
  assert.equal(buildModel(hass({ g: 1, wb: 0, err: "no_error" }), c, NO_SOURCES).state, "ok");
  assert.equal(buildModel(hass({ g: 1, wb: 0, err: "overcurrent" }), c, NO_SOURCES).faults, 1);
});

test("session: units, cost and finishing time", () => {
  const now = Date.UTC(2026, 0, 1, 12);
  const c = { type: "x", wallbox_power: "wb", wallbox_session_energy: "e", wallbox_session_duration: "d", car_soc: "soc", car_target: 80, car_capacity: 80 };
  const m = buildModel(hass({ wb: 8000, e: [2500, "Wh"], d: [90, "s"], soc: 60, eur: 0.3 }), c, { ...NO_SOURCES, price: "eur" }, {}, {}, now).charger;
  assert.equal(m.sessionEnergy, 2.5);
  assert.equal(m.sessionTime, 1.5);
  assert.equal(m.sessionCost, 0.75);
  assert.equal(m.ready!.at.getTime() - now, 2 * 3600_000); // 16 kWh at 8 kW
  assert.equal(m.ready!.estimated, true);
  assert.equal(buildModel(hass({ d: ["1:44:00", ""] }), c, NO_SOURCES).charger.sessionTime, 104);
});

test("charged today and this month", async () => {
  const now = new Date(2026, 0, 15, 12);
  const day = (d: number) => new Date(2026, 0, d).getTime();
  const h = { ...hass({}), callWS: async () => ({ k: [{ start: day(3), change: 10 }, { start: day(14), change: null }, { start: day(15), change: 4 }] }) as never };
  assert.deepEqual(await fetchCharged(h, "k", now), { today: 4, month: 14 });
  assert.deepEqual(await fetchCharged({ ...h, callWS: async () => ({}) as never }, "k", now), {});
});

const pump = { type: "x", heat_pump_power: "hp", heat_pump_heat: "heat", heat_pump_mode: "mode", heat_pump_flow_rate: "rate", heating_pump: "pump", buffer_temperature: "buffer", heating_temperature: "hc", heat_pump_defrost: "defrost" };
const plant = (s: Record<string, string | number | [string | number, string]>, c = {}) => buildModel(hass({ hp: 600, heat: 2400, mode: "Heizung", rate: 1200, pump: "on", buffer: 36, hc: 38, defrost: "off", ...s }), { ...pump, ...c }, NO_SOURCES);

test("heat pump detail: way of the water", () => {
  assert.deepEqual(waterPath(plant({})), { path: "heating", circuit: true, mixing: false });
  assert.deepEqual(waterPath(plant({ mode: "Warmwasser", pump: "off" })), { path: "hot_water", circuit: false, mixing: false });
  assert.deepEqual(waterPath(plant({ mode: "Bereitschaft", hp: 40 })), { path: "heating", circuit: true, mixing: false });
  assert.equal(waterPath(plant({ mode: "Bereitschaft", hp: 40, rate: 0 })).path, undefined);
  assert.equal(waterPath(plant({ buffer: 45 })).mixing, true);
  // Without entities nothing is made up: no flow in standby, no direction without a mode.
  assert.deepEqual(waterPath(plant({ mode: "Bereitschaft", hp: 40 }, { heat_pump_flow_rate: undefined, heating_pump: undefined })), { path: undefined, circuit: false, mixing: false });
  assert.equal(waterPath(plant({}, { heat_pump_mode: undefined })).path, "unknown");
});

test("heat pump detail: units and missing values", () => {
  const m = plant({ rate: [20, "l/min"], e: [6379, "Wh"], rod: [0.005, "kW"], flow: "unavailable" }, { heating_electricity_today: "e", heating_rod_power: "rod", heat_pump_flow_temperature: "flow" });
  assert.equal(m.heating.rate, 1200);
  assert.equal(m.heating.heatingElectricity, 6.379);
  assert.equal(m.heating.rod, 5);
  assert.equal(m.heating.flow, null);
  assert.equal(m.heating.return, undefined);
  assert.equal(m.heating.pump, true);
});

test("defrosting reverses the refrigerant and hides the COP", () => {
  assert.equal(heatPumpLines(plant({})).gas.power > 0, true);
  const m = plant({ defrost: "on" });
  assert.equal(m.heatPump.cop, undefined);
  assert.equal(fanSeconds(m.heatPump), 0);
  assert.equal(heatPumpLines(m).gas.power < 0, true);
  assert.equal(heatPumpLines(plant({ mode: "Bereitschaft", hp: 40 })).gas, undefined);
});

test("water: consumption of today, live rest, cost", async () => {
  const src = parsePrefs({ energy_sources: [{ type: "water", stat_energy_from: "w", entity_energy_price: "price" }] }, hass({}));
  assert.equal(src.water, "w");
  const h = hass({ w: [482.193, "m³"], price: [4.2, "EUR/m³"] });
  const w = buildModel(h, base, src, {}, {}, 0, { today: 150, meter: 482150 }).water!;
  assert.equal(Math.round(w.today!), 193);
  assert.equal(w.meter, 482.193);
  assert.equal(w.used, true);
  assert.equal(buildModel(h, base, src, {}, {}, 0, { today: 0, meter: 482193 }).water!.used, false);
  assert.equal(w.cost!.toFixed(2), "0.81");
  // A misread below the last value is no consumption, a silent meter keeps what the statistics know.
  assert.equal(buildModel(hass({ w: [481.9, "m³"] }), base, src, {}, {}, 0, { today: 150, meter: 482150 }).water!.today, 150);
  const lost = buildModel(hass({ w: ["unavailable", "m³"] }), base, src, {}, {}, 0, { today: 150, meter: 482150 }).water!;
  assert.deepEqual([lost.today, lost.meter], [150, null]);
  assert.equal(buildModel(h, base, src).water!.today, null);
  assert.equal(buildModel(h, base, src).water!.used, false);
  assert.equal(buildModel(h, base, NO_SOURCES).water, undefined);
  assert.equal(buildModel(h, { ...base, show_water: false }, src).water, undefined);
});

test("water: a new day starts at zero before the first statistics", async () => {
  const now = new Date(2026, 0, 10, 0, 20);
  const day = (d: number) => new Date(2026, 0, d).getTime();
  const ws = (rows: unknown[]) => ({ states: {}, callWS: async () => ({ w: rows }) as never }) as HomeAssistant;
  assert.deepEqual(await fetchWater(ws([{ start: day(9), change: 270, state: 482000 }]), "w", now), { today: 0, meter: 482000 });
  assert.deepEqual(await fetchWater(ws([{ start: day(9), change: 270, state: 482000 }, { start: day(10), change: 12, state: 482012 }]), "w", now), { today: 12, meter: 482012 });
  assert.deepEqual(await fetchWater(ws([]), "w", now), {});
});
