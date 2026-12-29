// Pipes of the heat pump detail and what flows in them. No DOM, no Lit, so it can be tested.

import type { LineState } from "./flow";
import { waterPath, type Model } from "./model";
import type { Clamp } from "./wall";

// Points from the renderer (assets/heat-pump.jpg) in stage pixels, drawn in the direction of the flow.
export const HEAT_PUMP_LINES = {
  gas: "M401 640L401 578Q401 568 391 568L349 568Q339 568 339 578L339 594",
  liquid: "M340 713L340 730Q340 739 331 739L322 739",
  expanded: "M311 739L305 739",
  suction: "M305 766L392 766Q402 766 402 756L402 745",
  out: "M362 614L449 614",
  back: "M449 641L362 641",
  supply: "M481 605L553 605Q572 605 572 586L572 549",
  ret: "M648 687L648 650Q648 631 629 631L481 631",
  tank_in: "M588 534L762 534",
  tank_out: "M762 696L656 696",
  buffer_in: "M572 520L572 281Q572 262 591 262L1050 262Q1069 262 1069 281L1069 569",
  buffer_out: "M1040 750L987 750",
  buffer_back: "M762 750L667 750Q648 750 648 731L648 705",
  circuit: "M1117 569L1117 477Q1117 458 1136 458L1199 458",
  circuit_pump: "M1229 458L1253 458",
  circuit_end: "M1292 458L1312 458",
  circuit_ret: "M1312 592L1222 592",
  circuit_back: "M1206 592L1188.5 592Q1171 592 1171 611L1171 722Q1171 741 1162 741L1153 741",
  mix: "M1214 583L1214 474",
} as const;
export type Pipe = keyof typeof HEAT_PUMP_LINES;
export const THIN: Partial<Record<Pipe, number>> = { gas: 4.4, liquid: 4.4, expanded: 4.4, suction: 4.4, out: 5.2, back: 5.2 };

export const HEAT_PUMP_CLAMPS: Clamp[] = [
  [571.5, 435.8, true], [571.5, 327.3, true], [691.2, 262.2, false], [876.2, 262.2, false], [1006.8, 262.2, false], [1069.9, 424.9, true], [691.2, 533.4, false],
  [604.1, 631.1, false], [1002.4, 750.4, false], [1278.8, 592, false], [1172.2, 670.1, true],
];

export const HOT = "#ff8f4a", RETURN = "#7fb4e6", GAS = "#ff6f52", LIQUID = "#ffb45c", COLD = "#62c4ff";

export const isRunning = (m: Model) => m.heatPump.mode === "heating" || m.heatPump.mode === "hot_water" || m.heatPump.mode === "running";
export const isLost = (m: Model) => m.heatPump.power === null && m.heatPump.mode === undefined;

/** The pipes in use. Width 1 = a pipe of 5.8 px. */
export function heatPumpLines(m: Model): Record<string, LineState> {
  const out: Record<string, LineState> = {};
  const on = isRunning(m);
  const { path, circuit, mixing } = waterPath(m);
  const { defrost } = m.heatPump;
  const heat = on ? Math.max(500, m.heatPump.heat ?? (m.heatPump.power ?? 0) * 3) : 500;
  const add = (name: Pipe, power: number, color: string, dim: number) => (out[name] = { power, color, dim, width: (THIN[name] ?? 6) / 5.8 });
  if (on) {
    // While defrosting the refrigerant runs the other way round: the hot gas thaws the outdoor unit.
    const way = defrost ? -1 : 1;
    add("gas", way * 900, defrost ? COLD : GAS, 0.95);
    add("liquid", way * 900, LIQUID, 0.8);
    add("expanded", way * 900, defrost ? LIQUID : COLD, 0.8);
    add("suction", way * 900, defrost ? GAS : COLD, 0.8);
  }
  const dim = on ? 1 : 0.4;
  const warm = defrost ? RETURN : HOT;
  if (path) {
    add("out", heat, warm, dim);
    add("supply", heat, warm, dim);
    for (const p of ["ret", "back"] as const) add(p, heat, RETURN, dim * 0.8);
  }
  if (path === "hot_water") {
    add("tank_in", heat, warm, dim);
    add("tank_out", heat, RETURN, dim * 0.8);
  } else if (path === "heating") {
    add("buffer_in", heat, warm, dim);
    for (const p of ["buffer_out", "buffer_back"] as const) add(p, heat, RETURN, dim * 0.8);
  }
  if (circuit) {
    const d = on ? 0.9 : 0.45;
    for (const p of ["circuit", "circuit_pump", "circuit_end"] as const) add(p, 1000, HOT, d);
    for (const p of ["circuit_ret", "circuit_back"] as const) add(p, 1000, RETURN, d * 0.85);
    if (mixing) add("mix", 400, RETURN, d * 0.5);
  }
  return out;
}
