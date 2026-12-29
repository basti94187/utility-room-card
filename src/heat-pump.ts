// Detail view of the heat pump: refrigerant loop, hot water tank, buffer tank and heating circuit.

import { html, nothing, svg, type TemplateResult } from "lit";
import image from "../assets/heat-pump.jpg";
import blades from "../assets/heat-pump-fan-blades.png";
import grille from "../assets/heat-pump-fan-grille.jpg";
import { back, badge, field, rowList, value, type DetailContext, type Row } from "./detail";
import { COLD, GAS, HEAT_PUMP_CLAMPS, HEAT_PUMP_LINES, HOT, LIQUID, RETURN, THIN, heatPumpLines, isLost, isRunning, type Pipe } from "./heat-pump-lines";
import type { Format, T } from "./i18n";
import { waterPath, type Model, type Value } from "./model";

export function heatPumpSentence(m: Model, t: T, f: Format): string {
  const hp = m.heatPump;
  if (hp.mode === "fault") return t("h_fault");
  if (isLost(m)) return t("h_lost");
  if (hp.defrost && isRunning(m)) return t("h_defrost");
  const heat = typeof hp.heat === "number" && hp.heat > 0 ? f.p(hp.heat) : "";
  if (hp.mode === "heating") return heat ? t("h_heating_with", heat) : t("h_heating");
  if (hp.mode === "hot_water") return heat ? t("h_water_with", heat) : t("h_water");
  if (hp.mode === "off") return typeof m.heating.rate === "number" && m.heating.rate > 20 ? t("h_off_flow") : t("h_off");
  return hp.mode === "running" ? t("h_running") : "";
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function light(m: Model): TemplateResult {
  const lines = heatPumpLines(m);
  const on = isRunning(m);
  const water = on && m.heatPump.mode === "hot_water" && !m.heatPump.defrost;
  const { path, circuit } = waterPath(m);
  const led = (x: number, y: number, lit: boolean) => svg`${lit ? svg`<circle cx=${x} cy=${y} r="7" fill="#ff9f5a" opacity=".6" style="filter:blur(4px)"></circle>` : nothing}<rect x=${x - 6} y=${y - 1.5} width="12" height="3" rx="1.5" fill=${lit ? "#ff9f5a" : "#444952"}></rect>`;
  return html`<svg class="fx" viewBox="0 0 1600 900" aria-hidden="true">
    <defs>
      <mask id="h-clamps" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="900"><rect width="1600" height="900" fill="#fff"></rect>
        ${HEAT_PUMP_CLAMPS.map(([x, y, v]) => svg`<rect x=${x - (v ? 11 : 3)} y=${y - (v ? 3 : 11)} width=${v ? 22 : 6} height=${v ? 6 : 22}></rect>`)}</mask>
      <linearGradient id="h-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a3c"></stop><stop offset=".45" stop-color="#e0683f"></stop><stop offset="1" stop-color=${water ? "#d0603f" : "#3f7fb8"}></stop></linearGradient>
      <radialGradient id="h-glow"><stop offset="0" stop-color="#ffb066" stop-opacity=".85"></stop><stop offset="1" stop-color="#ff7a2e" stop-opacity="0"></stop></radialGradient>
      <linearGradient id="h-buffer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8f4a"></stop><stop offset="1" stop-color="#7fb4e6"></stop></linearGradient>
      <linearGradient id="h-radiator" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9a5c"></stop><stop offset="1" stop-color="#ffd9bd"></stop></linearGradient>
      <clipPath id="h-tank"><rect x="820" y="423" width="116" height="311" rx="13"></rect></clipPath>
      <clipPath id="h-air"><rect x="1200" y="250" width="400" height="180"></rect></clipPath>
    </defs>
    ${(Object.keys(HEAT_PUMP_LINES) as Pipe[]).map((n) => {
      const l = lines[n];
      const w = THIN[n] ?? 6;
      return svg`<g class="line ${l ? "on" : ""}" style="--c:${l?.color ?? "transparent"};opacity:${l?.dim ?? 0}">
        <path class="halo" style="stroke-width:${w * 2.3}" d=${HEAT_PUMP_LINES[n]}></path>
        <g mask="url(#h-clamps)"><path class="tube" style="stroke-width:${w}" d=${HEAT_PUMP_LINES[n]}></path><path class="core" style="stroke-width:${w < 6 ? 1.3 : 2}" d=${HEAT_PUMP_LINES[n]}></path></g></g>`;
    })}
    ${on ? svg`<ellipse cx="401" cy="694" rx="34" ry="52" fill="url(#h-glow)" opacity=${water ? 0.34 : 0.2} style="mix-blend-mode:screen"></ellipse>` : nothing}
    <g clip-path="url(#h-tank)">
      <rect x="820" y="438" width="116" height="300" fill="url(#h-water)" opacity=".34" style="mix-blend-mode:screen"></rect>
      <rect x="820" y="438" width="116" height="300" fill="url(#h-water)" opacity=".2"></rect>
      <rect x="820" y="437" width="116" height="1.5" fill="#fff" opacity=".45"></rect>
      ${water ? svg`<ellipse class="breathe" cx="877" cy="620" rx="76" ry="118" fill="url(#h-glow)" opacity=".7" style="mix-blend-mode:screen"></ellipse>
        ${[0, 1, 2].map((i) => svg`<rect class="rise" x="812" y="660" width="132" height="46" fill="url(#h-glow)" style="animation-delay:${(i * 1.05).toFixed(2)}s"></rect>`)}` : nothing}
    </g>
    <rect x="1094" y="642" width="18" height="128" rx="9" fill="url(#h-buffer)" opacity=${on ? 0.35 : 0.12} style="filter:blur(7px)"></rect>
    <rect x="1098.7" y="646" width="8.6" height="120" rx="4.5" fill="url(#h-buffer)" opacity=${on ? 0.95 : 0.5}></rect>
    <g class="line ${circuit ? "on" : ""}">
      <rect x="1329" y="433" width="236" height="184" rx="6" fill="url(#h-radiator)" opacity=${on ? 0.34 : 0.16} style="mix-blend-mode:multiply"></rect>
      <g clip-path="url(#h-air)"><ellipse cx="1447" cy="432" rx="150" ry="92" fill="url(#h-glow)" opacity=${on ? 0.42 : 0.16} style="mix-blend-mode:screen"></ellipse></g>
    </g>
    ${led(572, 526, on && !!path)}${led(1213.5, 450, circuit)}
    ${path === "hot_water" ? svg`<path class="way" d="M606 520l12 14-12 14"></path>` : path === "heating" ? svg`<path class="way" opacity=${on ? 1 : 0.5} d="M558 502l14-12 14 12"></path>` : nothing}
  </svg>`;
}

const status = (m: Model, t: T) => badge(m.heatPump.mode === "fault" || isLost(m), m.heatPump.mode === "fault" ? t("fault") : isLost(m) ? t("no_values") : t("no_fault"));

function speed(m: Model, t: T, f: Format): string {
  const { compressor, compressorUnit: u } = m.heating;
  const unit = /^rps$/i.test(u) ? t("rps") : /^(rpm|u\/min)$/i.test(u) ? t("rpm") : u;
  return `${f.n(compressor)} ${unit}`.trim();
}

const mixerText = (v: Value, t: T, f: Format) => (typeof v !== "number" ? "–" : v > 0 ? t("mixer_opens", f.n(v)) : v < 0 ? t("mixer_closes") : t("mixer_holds"));

/** Temperatures of the refrigerant with their color. */
const refrigerant = (m: Model, t: T) => ([
  ["heat_pump_hot_gas_temperature", t("hot_gas"), m.heating.hotGas, GAS],
  ["heat_pump_liquid_temperature", t("liquid"), m.heating.liquid, LIQUID],
  ["heat_pump_expanded_temperature", t("expanded"), m.heating.expanded, COLD],
  ["heat_pump_suction_temperature", t("suction"), m.heating.suction, COLD],
] as const).filter(([, , v]) => v !== undefined);

function daily(m: Model, x: DetailContext): Row[] {
  const { t, f, config } = x;
  const h = m.heating;
  const kwh = (v: Value) => `${f.n(v, 1)} kWh`;
  const out: Row[] = [];
  if (m.outdoor !== undefined) out.push([t("outdoor"), "", `${f.n(m.outdoor, 1)} °C`, "outdoor_temperature"]);
  if (config.show_today !== false) {
    if (h.heatingElectricity !== undefined) out.push([t("heating_el"), "", kwh(h.heatingElectricity), "heating_electricity_today"]);
    if (h.heatingHeat !== undefined) out.push([t("heating_heat"), "", kwh(h.heatingHeat), "heating_heat_today"]);
    if (h.waterElectricity !== undefined) out.push([t("water_el"), "", kwh(h.waterElectricity), "hot_water_electricity_today"]);
    if (h.waterHeat !== undefined) out.push([t("water_heat"), "", kwh(h.waterHeat), "hot_water_heat_today"]);
  }
  if (h.pressure !== undefined) out.push([t("pressure"), "", `${f.n(h.pressure, 1)} bar`, "heating_pressure"]);
  // A controller draws a few watts; the rod itself has kilowatts.
  if (h.rod !== undefined) out.push([t("rod"), "", h.rod === null ? "–" : h.rod < 50 ? t("rod_off") : f.p(h.rod), "heating_rod_power"]);
  return out;
}

function circuitText(m: Model, t: T, f: Format): string {
  const h = m.heating;
  if (m.heatPump.mode === "hot_water" && h.pump === false) return `${t("paused")}, ${t("paused_long")}`;
  return [typeof h.target === "number" ? t("setpoint", `${f.n(h.target, 1)} °C`) : "", typeof h.curve === "number" ? t("curve", f.n(h.curve, 1)) : ""].filter(Boolean).join(", ");
}

const tankText = (m: Model, t: T, f: Format) => {
  const { target, mode } = m.heatPump;
  return typeof target !== "number" ? "" : t(mode === "hot_water" ? "tank_until" : "setpoint", `${f.n(target)} °C`);
};

export function renderHeatPump(m: Model, x: DetailContext): TemplateResult {
  const { t, f } = x;
  const hp = m.heatPump;
  const h = m.heating;
  const on = isRunning(m);
  const warm = on && !hp.defrost;
  const { path, circuit } = waterPath(m);
  const deg = (v: Value) => `${f.n(v, 1)} °C`;
  const color = (c: string, when = on) => (when ? `color:${c}` : "");
  const most = Math.max(5000, hp.power ?? 0, hp.heat ?? 0);
  const bar = (v: Value, c: string) => (v === undefined ? nothing : html`<i style="background:var(--${c});width:${Math.max(0, Math.min(1, (v ?? 0) / most)) * 400}px"></i>`);
  const big = (key: "heat_pump_power" | "heat_pump_heat", name: string, v: Value, c: string) => (v === undefined ? nothing : field(x, key, "", name, value(...f.w(v), `font-size:36px;${color(`var(--${c})`)}`), "part"));
  const facts = [
    h.compressor === undefined ? nothing : field(x, "heat_pump_compressor_speed", "", t("compressor"), html`<b>${speed(m, t, f)}</b>`, "part"),
    hp.fan === undefined ? nothing : field(x, "heat_pump_fan_speed", "", t("fan"), html`<b>${f.n(hp.fan)} ${t("rpm")}</b>`, "part"),
    h.air === undefined ? nothing : field(x, "heat_pump_air_temperature", "", t("air"), html`<b>${deg(h.air)}</b>`, "part"),
  ].filter((v) => v !== nothing);
  const loop = refrigerant(m, t);
  const sub = circuitText(m, t, f);
  const stats = daily(m, x);
  return html`
    <img src=${image} alt="" />
    <div class="fan big" style="background-image:url(${grille})"><div class="slats"><div class="blades" style="background-image:url(${blades})"></div></div></div>
    ${light(m)}
    <canvas></canvas>
    <div class="top">${back(x)}<h2>${t("heat_pump")}</h2><p>${heatPumpSentence(m, t, f)}</p>${status(m, t)}</div>
    <div class="label" style="left:26px;top:74px">
      <div class="parts" style="gap:44px">
        ${big("heat_pump_power", t("electricity"), hp.power, "load")}${big("heat_pump_heat", cap(t("heat")), hp.heat, "heat")}
        ${hp.heat === undefined || hp.power === undefined ? nothing : html`<div class="part"><span class="name">${t("cop_now")}</span><span class="value" style="font-size:36px">${f.n(hp.cop, 1)}</span></div>`}
      </div>
      <div class="bars">${bar(hp.power, "load")}${bar(hp.heat, "heat")}</div>
    </div>
    ${facts.length || loop.length ? html`<div class="label" style="left:26px;top:352px"><div class="name">${t("outdoor_unit")}</div>
      ${facts.length ? html`<div class="parts small">${facts}</div>` : nothing}
      ${loop.length ? html`<div class="parts small">${loop.map(([key, name, v, c]) => field(x, key, "", name, html`<b style=${color(c, warm)}>${deg(v)}</b>`, "part"))}</div>` : nothing}</div>` : nothing}
    ${h.flow === undefined ? nothing : field(x, "heat_pump_flow_temperature", "left:470px;top:549px", t("flow"), html`<span class="mid" style=${color(HOT, warm)}>${deg(h.flow)}</span>`)}
    ${h.return === undefined ? nothing : field(x, "heat_pump_return_temperature", "left:470px;top:643px", t("return_flow"), html`<span class="mid" style=${color(RETURN)}>${deg(h.return)}</span>`)}
    ${h.rate === undefined ? nothing : field(x, "heat_pump_flow_rate", `left:470px;top:${h.return === undefined ? 643 : 696}px`, "", html`<span class="sub">${f.n(h.rate)} l/h</span>`)}
    ${path === "hot_water" || (path === "heating" && on) ? html`<div class="label" style="left:604px;top:464px"><span class="name">${t("diverter")}</span><span class="mid">${cap(t(path === "hot_water" ? "hot_water" : "heating"))}</span></div>` : nothing}
    ${hp.water === undefined ? nothing : html`<div class="label center" style="left:877px;top:286px"><span class="name">${cap(t("hot_water"))}</span><span class="sub" style=${color("var(--heat)", hp.mode === "hot_water")}>${tankText(m, t, f)}</span></div>
      ${field(x, "hot_water_temperature", "left:878px;top:446px", "", value(f.n(hp.water, 1), "°C", "font-size:31px;font-weight:500"), "label center tank")}`}
    ${h.buffer === undefined ? nothing : field(x, "buffer_temperature", "left:1084px;top:366px", t("buffer"), html`<span class="mid">${deg(h.buffer)}</span>`)}
    ${h.mixer === undefined && h.pump === undefined ? nothing : html`<div class="label valve" style="left:1228px;top:490px">
      ${h.mixer === undefined ? nothing : field(x, "heating_mixer", "", t("mixer"), html`<b>${mixerText(h.mixer, t, f)}</b>`, "part")}
      ${h.pump === undefined ? nothing : html`<div style="margin-top:4px">${field(x, "heating_pump", "", html`${t("pump")} <b>${h.pump === null ? "–" : t(h.pump ? "on" : "rod_off")}</b>`, "", "part")}</div>`}</div>`}
    ${hp.heating === undefined ? nothing : field(x, "heating_temperature", "left:1328px;top:212px", t("circuit"), html`${value(f.n(hp.heating, 1), "°C", `font-size:40px;${color("var(--heat)", circuit && on)}`)}<span class="sub">${sub}</span>`)}
    ${stats.length ? html`<div class="today">${stats.map(([k, , v]) => html`<div>${k}<b>${v}</b></div>`)}</div>` : nothing}`;
}

/** Narrow cards: the same values as a list below the picture. */
export function renderHeatPumpRows(m: Model, x: DetailContext): TemplateResult {
  const { t, f } = x;
  const hp = m.heatPump;
  const h = m.heating;
  const deg = (v: Value) => `${f.n(v, 1)} °C`;
  const rows: Row[] = [];
  const add = (name: string, sub: string, v: Value, text: string, key: Row[3]) => v !== undefined && rows.push([name, sub, text, key]);
  add(t("electricity"), "", hp.power, f.p(hp.power), "heat_pump_power");
  add(cap(t("heat")), hp.cop === undefined ? "" : `${t("cop_now")} ${f.n(hp.cop, 1)}`, hp.heat, f.p(hp.heat), "heat_pump_heat");
  add(t("circuit"), circuitText(m, t, f), hp.heating, deg(hp.heating), "heating_temperature");
  add(cap(t("hot_water")), tankText(m, t, f), hp.water, deg(hp.water), "hot_water_temperature");
  add(t("buffer"), "", h.buffer, deg(h.buffer), "buffer_temperature");
  add(t("flow"), "", h.flow, deg(h.flow), "heat_pump_flow_temperature");
  add(t("return_flow"), "", h.return, deg(h.return), "heat_pump_return_temperature");
  add(t("flow_rate"), "", h.rate, `${f.n(h.rate)} l/h`, "heat_pump_flow_rate");
  add(t("mixer"), "", h.mixer, mixerText(h.mixer, t, f), "heating_mixer");
  if (h.pump !== undefined) rows.push([t("pump"), t("circuit"), h.pump === null ? "–" : t(h.pump ? "on" : "rod_off"), "heating_pump"]);
  add(t("compressor"), "", h.compressor, speed(m, t, f), "heat_pump_compressor_speed");
  add(t("fan"), "", hp.fan, `${f.n(hp.fan)} ${t("rpm")}`, "heat_pump_fan_speed");
  add(t("air"), "", h.air, deg(h.air), "heat_pump_air_temperature");
  for (const [key, name, v] of refrigerant(m, t)) rows.push([name, "", deg(v), key]);
  rows.push(...daily(m, x));
  return html`<div class="rows"><header>${back(x)}<h2>${t("heat_pump")}</h2>${status(m, t)}</header><p>${heatPumpSentence(m, t, f)}</p>${rowList(x, rows)}</div>`;
}
