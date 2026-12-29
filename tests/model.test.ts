import assert from "node:assert/strict";
import { test } from "node:test";
import { NO_SOURCES, parsePrefs } from "../src/energy";
import { buildModel, fanSeconds, heatPumpMode, isFault, isGridDown, todayValues } from "../src/model";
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
