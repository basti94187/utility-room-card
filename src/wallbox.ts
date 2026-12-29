// Detail view of the wallbox: car, cable, phases and the current session.

import { html, nothing, svg, type TemplateResult } from "lit";
import carImage from "../assets/wallbox.jpg";
import freeImage from "../assets/wallbox-free.jpg";
import type { LineState } from "./flow";
import type { Format, T } from "./i18n";
import { isPureSun, type Charger, type ChargerState, type Model, type Value } from "./model";
import type { CardConfig } from "./types";
import { COLORS, type Clamp, type ColorName } from "./wall";

// Points from the renderer (assets/wallbox.jpg) in stage pixels.
export const WALLBOX_LINES = {
  supply: "M1604 192.6H266Q243.8 192.6 243.8 215V388",
  car: "M244.3 577.6L244.5 585.7 244.7 597.4 244.4 612 242.8 629.2 239.1 650.3 235.7 673.3 235.2 695.6 239.3 718.3 246.3 741.6 254.2 762 260.5 776.2 264.3 784.2 269.9 789 282.1 793.7 304 798.6 332.8 802.7 364.7 806.6 397.1 811.3 433.2 817.8 470.2 823.3 503.5 824.3 530.9 819.6 554.4 810.8 575.9 798.3 597.1 782.4 617.3 761.2 636 738 652.7 716.3 667.7 696.2 680.8 676.8 691.6 660.1 699.2 648 703.4 640.3 705.5 635.5 706.9 632.1",
} as const;
export const WALLBOX_CLAMPS: Clamp[] = [[488, 192.6, false], [763.3, 192.6, false], [1038.6, 192.6, false], [1313.9, 192.6, false], [243.8, 315, true]];

export const CHARGER_COLOR: Record<ChargerState, ColorName | undefined> = { charging: "load", done: "export", plugged: "solar", fault: "bad", lost: "bad", free: undefined };

const ICON = {
  bolt: "M11 21h-1l1-7H7.5c-.6 0-.6-.3-.4-.7C8.5 11.1 10.4 7.6 13 3h1l-1 7h3.5c.5 0 .6.3.5.6L11 21z",
  check: "M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z",
  alert: "M11 5h2v9h-2zM11 16.5h2V19h-2z",
};

export interface DetailContext {
  config: CardConfig;
  t: T;
  f: Format;
  /** Opens the history of an entity */
  more: (entity?: string) => void;
  close: () => void;
}

export function wallboxLines(m: Model): Record<string, LineState> {
  if (m.charger.state !== "charging") return {};
  const line = { power: m.wallbox as number, color: COLORS.load };
  return { supply: { ...line, width: 1.2 }, car: { ...line, width: 0.85 } };
}

export function duration(min: Value): string {
  if (typeof min !== "number") return "–";
  const v = Math.round(min);
  return `${Math.floor(v / 60)}:${String(v % 60).padStart(2, "0")}`;
}

export function chargerSentence(m: Model, t: T): string {
  const c = m.charger;
  if (c.state === "charging") return isPureSun(c.from) ? t("w_sun") : t("w_charging");
  if (c.state === "free" && !c.plugKnown) return t("w_ready");
  return t(({ fault: "w_fault", lost: "w_lost", done: "w_done", plugged: "w_plugged", free: "w_free" } as const)[c.state]);
}

function stateName(c: Charger, t: T): string {
  if (c.state === "fault") return c.faultText || t("fault");
  if (c.state === "free" && !c.plugKnown) return t("ready_long");
  return t(({ charging: "charging_now", lost: "no_values", done: "done", plugged: "plugged_long", free: "free_long" } as const)[c.state]);
}

function readyText(c: Charger, t: T, f: Format): string {
  if (c.state === "charging") return c.ready ? t(c.ready.estimated ? "ready_about" : "ready_at", f.time(c.ready.at)) : "";
  return typeof c.soc !== "number" || typeof c.target !== "number" ? "" : c.soc >= c.target ? t("reached") : t("open");
}

function light(m: Model): TemplateResult {
  const c = m.charger;
  const name = CHARGER_COLOR[c.state];
  const color = name ? COLORS[name] : "#c3c7cf";
  const power = typeof m.wallbox === "number" ? m.wallbox : 0;
  const on = c.state === "charging";
  const share = Math.min(1, power / (c.maxCurrent * 690));
  const around = 2 * Math.PI * 27.8;
  const arc = `${around * (on ? Math.max(0.06, share) : 1)} ${around}`;
  const pulse = c.state === "plugged" || c.state === "fault" ? "breathe" : "";
  const icon = c.state === "done" ? ICON.check : c.state === "fault" || c.state === "lost" ? ICON.alert : ICON.bolt;
  const ring = (width: number, opacity: number, blur: number, extra = "") => svg`<circle class=${extra} cx="239.8" cy="469.8" r="27.8" fill="none" transform="rotate(-90 239.8 469.8)" stroke=${color} stroke-width=${width} stroke-dasharray=${arc} opacity=${opacity} style=${blur ? `filter:blur(${blur}px)` : ""}></circle>`;
  const steps = typeof c.soc === "number" ? c.soc * 0.12 : 0;
  const cell = (404 - 16 - 4 * 11) / 12;
  const level = c.state === "done" ? COLORS.export : COLORS.load;
  return html`<svg class="fx" viewBox="0 0 1600 900" aria-hidden="true">
    <defs><mask id="w-clamps" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="900">
      <rect width="1600" height="900" fill="#fff"></rect>
      ${WALLBOX_CLAMPS.map(([x, y, v]) => svg`<rect x=${x - (v ? 11 : 3)} y=${y - (v ? 3 : 11)} width=${v ? 22 : 6} height=${v ? 6 : 22}></rect>`)}
    </mask></defs>
    ${(["supply", "car"] as const).map((n) => svg`<g class="line ${on ? "on" : ""}" style="--c:${COLORS.load};opacity:${on ? 0.6 + 0.4 * share : 0}">
      <path class="halo" d=${WALLBOX_LINES[n]}></path>
      <g mask="url(#w-clamps)"><path class="tube" style="stroke-width:${n === "car" ? 5 : 7.2}" d=${WALLBOX_LINES[n]}></path><path class="core" d=${WALLBOX_LINES[n]}></path></g></g>`)}
    ${c.state === "free" ? nothing : svg`<circle cx="239.8" cy="469.8" r="27.8" fill="none" stroke="#fff" stroke-width="3" opacity=".12"></circle>${ring(9, 0.4, 5)}${ring(3.4, 1, 0, pulse)}`}
    <path transform="translate(239.8 469.8) scale(1.12) translate(-12 -12)" d=${icon} fill=${color}></path>
    ${!c.car ? nothing : svg`
      <rect x="682" y="583" width="56" height="44" rx="12" fill="none" stroke=${color} stroke-width="9" opacity=".45" style="filter:blur(6px)"></rect>
      <rect class=${on ? "breathe" : ""} x="681" y="582" width="58" height="45" rx="12" fill="none" stroke=${color} stroke-width="2.2"></rect>`}
    ${!c.car || typeof c.soc !== "number" ? nothing : svg`
      <rect x="838" y="694" width="404" height="44" rx="9" fill="#0b0c0f" opacity=".84"></rect>
      <rect x="838.5" y="694.5" width="403" height="43" rx="8.5" fill="none" stroke="#fff" stroke-opacity=".22"></rect>
      <g style="filter:drop-shadow(0 0 5px ${level})">${Array.from({ length: 12 }, (_, i) => {
        const x = 846 + i * (cell + 4);
        const fill = Math.max(0, Math.min(1, steps - i));
        return svg`<rect x=${x} y="702" width=${cell} height="28" rx="3" fill="#fff" opacity=".1"></rect>
          <rect class="bar ${on ? "charge" : ""}" style="animation-delay:${(i * 0.12).toFixed(2)}s" x=${x} y="702" width=${fill > 0.02 ? cell * Math.max(0.12, fill) : 0} height="28" rx="3" fill=${level}></rect>`;
      })}</g>
      ${typeof c.target === "number" ? svg`<path d="M${846 + 3.88 * c.target} 697V735" stroke="#fff" stroke-width="2"></path>` : nothing}`}
  </svg>`;
}

const back = (x: DetailContext) => html`<button class="back" aria-label=${x.t("back")} @click=${x.close}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z" fill="currentColor"></path></svg></button>`;
const status = (c: Charger, t: T) => {
  const bad = c.state === "fault" || c.state === "lost";
  return html`<div class="state" style="--c:var(--${bad ? "bad" : "export"})"><i></i>${c.state === "fault" ? t("fault") : c.state === "lost" ? t("no_values") : t("no_fault")}</div>`;
};

function sources(c: Charger, t: T, f: Format): TemplateResult {
  const names = { pv: t("solar"), battery: t("battery"), grid: t("grid") };
  const colors = { pv: "solar", battery: "battery", grid: "import" };
  return html`<div class="mix">${c.from.map((x) => html`<i style="background:var(--${colors[x.source]});flex:${x.share}"></i>`)}</div>
    <div class="sub">${c.from.map((x, i) => html`${i ? ", " : ""}${names[x.source]} <b>${f.pct(x.share)}</b>`)}</div>`;
}

const charged = (c: Charger, t: T, f: Format): Array<[string, string, string]> => {
  const kwh = (v: number, d = 1) => `${f.n(v, d)} kWh`;
  const out: Array<[string, string, string]> = [];
  if (c.charged.today !== undefined) out.push([t("charged_today"), kwh(c.charged.today), "wallbox_energy"]);
  if (c.charged.month !== undefined) out.push([t("charged_month"), kwh(c.charged.month), "wallbox_energy"]);
  if (typeof c.total === "number") out.push([t("meter"), kwh(c.total, 0), "wallbox_energy"]);
  if (c.temperature !== undefined) out.push([t("temperature"), `${f.n(c.temperature)} °C`, "wallbox_temperature"]);
  return out;
};

export function renderWallbox(m: Model, x: DetailContext): TemplateResult {
  const { t, f } = x;
  const c = m.charger;
  const on = c.state === "charging";
  const [n, unit] = f.w(m.wallbox);
  // Every value opens the history of its entity.
  const field = (key: keyof CardConfig, style: string, name: string, body: unknown) => {
    const id = x.config[key];
    return typeof id === "string" ? html`<button class="label field" style=${style} @click=${() => x.more(id)}><span class="name">${name}</span>${body}</button>` : html`<div class="label" style=${style}><span class="name">${name}</span>${body}</div>`;
  };
  const value = (text: string, u: string, style = "") => html`<span class="value" style=${style}>${text}<small> ${u}</small></span>`;
  const session = c.state === "free" ? t("last_session") : t("session");
  const stats = charged(c, t, f);
  const car = c.car;
  const show = { charging: `${n} ${unit}`, done: t("short_done"), fault: t("fault"), lost: "–", plugged: t("short_ready"), free: "" }[c.state];
  return html`
    <img src=${freeImage} alt="" />
    <img class="car ${car ? "on" : ""}" src=${carImage} alt="" />
    ${light(m)}
    <canvas></canvas>
    <div class="top">${back(x)}<h2>${t("wallbox")}</h2><p>${chargerSentence(m, t)}</p>${status(c, t)}</div>
    ${field("wallbox_power", "left:26px;top:74px", t("charging_power"), value(n, unit, `font-size:52px;${on ? "color:var(--load)" : ""}`))}
    ${on && c.from.length
      ? html`<div class="label" style="left:300px;top:74px"><span class="name">${t("power_from")}</span>${sources(c, t, f)}</div>`
      : html`<div class="label" style="left:300px;top:74px"><span class="name">${t("status")}</span><span class="value ${c.state === "fault" || c.state === "lost" ? "bad" : ""}" style="font-size:27px;line-height:1.5">${stateName(c, t)}</span></div>`}
    ${c.sessionEnergy === undefined ? nothing : field("wallbox_session_energy", "left:860px;top:74px", session, value(f.n(c.sessionEnergy, 1), "kWh"))}
    ${c.sessionTime === undefined ? nothing : field("wallbox_session_duration", "left:1100px;top:74px", t("duration"), value(duration(c.sessionTime), "h"))}
    ${typeof c.sessionCost !== "number" ? nothing : html`<div class="label" style="left:1300px;top:74px"><span class="name">${t("grid_price")}</span>${value(f.n(c.sessionCost, 2), x.config.currency ?? "€")}</div>`}
    ${!c.phases.length ? nothing : field("wallbox_current_1", "left:350px;top:236px", t("phases"), html`<span class="phases">${c.phases.map((p, i) => html`<span>L${i + 1}</span>
        <i><u style="width:${Math.min(100, ((p.current ?? 0) / c.maxCurrent) * 100)}%"></u></i>
        <b>${p.current === undefined ? "" : `${f.n(p.current, 1)} A`}</b><span class="right">${p.voltage === undefined ? "" : `${f.n(p.voltage)} V`}</span>`)}</span>
        <span class="sub">${t("max_current", f.n(c.maxCurrent))}</span>`)}
    ${show ? html`<div class="label screen" style="left:239.8px;top:506px;color:${on ? "var(--load)" : "#9ba0aa"}">${show}</div>` : nothing}
    ${!car || c.soc === undefined ? nothing : field("car_soc", "left:1010px;top:236px", t("car"), html`${value(f.n(c.soc), "%", `font-size:60px;${on ? "color:var(--load)" : c.state === "done" ? "color:var(--export)" : ""}`)}
        ${typeof c.soc === "number" && typeof c.capacity === "number" ? html`<span class="sub">${t("of_capacity", f.n((c.soc / 100) * c.capacity, 1), f.n(c.capacity))}</span>` : nothing}`)}
    ${!car || c.range === undefined ? nothing : field("car_range", "left:1190px;top:236px", t("range"), value(f.n(c.range), "km", "line-height:1.74"))}
    ${!car || c.target === undefined ? nothing : field("car_target", "left:1370px;top:236px", t("target"), html`${value(f.n(c.target), "%", "line-height:1.74")}<span class="sub">${readyText(c, t, f)}</span>`)}
    ${stats.length ? html`<div class="today">${stats.map(([k, v]) => html`<div>${k}<b>${v}</b></div>`)}</div>` : nothing}`;
}

/** Narrow cards: the same values as a list below the picture. */
export function renderWallboxRows(m: Model, x: DetailContext): TemplateResult {
  const { t, f, config } = x;
  const c = m.charger;
  const rows: Array<[string, string, string, keyof CardConfig]> = [[t("charging_power"), stateName(c, t), f.p(m.wallbox), "wallbox_power"]];
  if (c.car && c.soc !== undefined) rows.push([t("car"), readyText(c, t, f), `${f.n(c.soc)} %`, "car_soc"]);
  if (c.car && c.range !== undefined) rows.push([t("range"), "", `${f.n(c.range)} km`, "car_range"]);
  if (c.car && c.target !== undefined) rows.push([t("target"), "", `${f.n(c.target)} %`, "car_target"]);
  if (c.sessionEnergy !== undefined) rows.push([c.state === "free" ? t("last_session") : t("session"), c.sessionTime === undefined ? "" : `${duration(c.sessionTime)} h`, `${f.n(c.sessionEnergy, 1)} kWh`, "wallbox_session_energy"]);
  c.phases.forEach((p, i) => rows.push([`L${i + 1}`, p.voltage === undefined ? "" : `${f.n(p.voltage)} V`, `${f.n(p.current, 1)} A`, `wallbox_current_${i + 1}` as keyof CardConfig]));
  for (const [k, v, key] of charged(c, t, f)) rows.push([k, "", v, key as keyof CardConfig]);
  return html`<div class="rows">
    <header>${back(x)}<h2>${t("wallbox")}</h2>${status(c, t)}</header>
    <p>${chargerSentence(m, t)}</p>
    ${c.state === "charging" && c.from.length ? html`<div class="from">${t("power_from")}${sources(c, t, f)}</div>` : nothing}
    ${rows.map(([name, sub, v, key]) => {
      const id = config[key];
      return html`<button ?disabled=${typeof id !== "string"} @click=${() => x.more(id as string)}><span>${name}${sub ? html`<small>${sub}</small>` : nothing}</span><b>${v}</b></button>`;
    })}
  </div>`;
}
