// Portrait views for narrow cards: wall, wallbox and heat pump on a stage of 390 px width.
// Same data and logic as the wide views, only pictures, geometry and labels differ. Points come from render/Phone.java.

import { html, nothing, svg, type TemplateResult } from "lit";
import wallImage from "../assets/phone.jpg";
import dryImage from "../assets/phone-dry.jpg";
import grilleImage from "../assets/phone-fan-grille.jpg";
import bladesImage from "../assets/wall-fan-blades.png";
import carImage from "../assets/phone-wallbox.jpg";
import freeImage from "../assets/phone-wallbox-free.jpg";
import pumpImage from "../assets/phone-heat-pump.jpg";
import pumpGrille from "../assets/phone-heat-pump-fan-grille.jpg";
import pumpBlades from "../assets/heat-pump-fan-blades.png";
import { back, field, rowList, value, type DetailContext, type Row } from "./detail";
import type { LineState } from "./flow";
import { barWidth, circuitText, daily, heatPumpSentence, mixerText, pumpStatus, refrigerant, speed, tankText, cap } from "./heat-pump";
import { HOT, RETURN, heatPumpLines, isRunning } from "./heat-pump-lines";
import { ICON, CHARGER_COLOR, charged, chargerSentence, chargerStatus, duration, readyText, sources, stateName, wallboxLines } from "./wallbox";
import { IDLE_W, fanSeconds, waterPath, type Model, type Value } from "./model";
import { COLORS, type AreaName, type Clamp, type ColorName } from "./wall";
import type { Format, T } from "./i18n";
import type { CardConfig } from "./types";

export const PHONE_W = 390;
export const PHONE_H = { wall: 830, wallbox: 760, heat_pump: 830 } as const;
/** Conduits are thinner than on the wide stage by this factor. */
export const PHONE_UNIT = 0.62;
type View = keyof typeof PHONE_H;
type Box = [number, number, number, number];
interface Geometry { lines: Record<string, string>; clamps: Clamp[]; covers: Box[] }

export const PHONE: Record<View, Geometry> = {
  wall: {
    lines: {
      solar: "M60.7 229.5L60.8 268", battery: "M61.2 355L61.4 408", ac: "M106 308.3H231", grid: "M266.7 262L266.8 210.5", house: "M266.5 352L266.4 409",
      wallbox: "M227 454.3H213.3Q205 454.3 205 462.6V494",
      heat_pump: "M284.2 500V506.200Q284.1 514.5 292.4 514.5H357.8Q366.1 514.5 366.1 522.8L365.2 669",
      heat_flow: "M254 721.6H238", heat_return: "M238 735.7H254",
      water: "M0 655.7H141.8Q150.1 655.7 150.1 664V781",
    },
    clamps: [[145.4, 308.3, false], [195, 308.3, false], [61.3, 382.2, true], [266.4, 380, true], [325, 514.5, false], [365.9, 564, true], [365.6, 618, true], [150.2, 732, true]],
    covers: [[9, 645, 130.5, 22]],
  },
  wallbox: {
    lines: {
      supply: "M-4 314.4H37Q48.4 314.4 48.4 325.8V356",
      car: "M48.2 465.5L48.4 472.3 48.5 482.1 48.9 494.0 49.4 507.5 49.9 524.4 50.8 542.0 52.2 556.7 54.3 567.5 57.0 576.0 60.3 582.3 64.0 586.7 68.8 589.3 73.7 589.6 77.8 587.2 80.6 580.2 82.8 570.0 83.6 561 85 556 87.2 551 90 547.5",
    },
    clamps: [],
    covers: [],
  },
  heat_pump: {
    lines: {
      gas: "M187.5 716V688Q187.5 683 182.500 683H164Q159 683 159 688V694", liquid: "M159 751V756Q159 761 154 761H151", expanded: "M147 761H143", suction: "M143 773H182.5Q187.5 773 187.5 768V764",
      out: "M169 705.1H208", back: "M208 717.2H169",
      supply: "M223 698.1H223.700Q232 698.1 232 689.8L232.3 456", ret: "M262.3 564L262 701.7Q262 710 253.7 710H223",
      tank_in: "M221 443.5H138", tank_out: "M139 534.5H262.6V548",
      buffer_in: "M232.3 431V421.6Q232.3 413.3 240.6 413.3H294.6Q302.9 413.3 302.9 421.6V464", buffer_out: "M284 555.5H269",
      circuit: "M327.9 464L328.1 412", circuit_pump: "M328.2 390V358", circuit_end: "M328.5 333V300", circuit_ret: "M360 300L359.5 395", circuit_back: "M359.4 407L358.7 547.2Q358.6 555.5 350.3 555.500H349", mix: "M354 401.2H338",
    },
    clamps: [[232.100, 650.5, true], [262.1, 650.5, true], [232.3, 501.6, true], [327.9, 441.5, true], [359.3, 441.5, true], [359.8, 330.6, true], [180, 443.5, false], [267.6, 413.3, false]],
    covers: [[222, 591, 52, 25]],
  },
};
/** Stroke width of single pipes. */
const WIDTH: Record<string, number> = { gas: 2.7, liquid: 2.7, expanded: 2.7, suction: 2.7, out: 3.1, back: 3.1, car: 2.9, supply: 3.9, water: 4.800, heat_flow: 4.2, heat_return: 4.2 };

export const PHONE_AREAS: Record<AreaName, Box> = {
  solar: [8, 55, 186, 190], inverter: [18, 262, 186, 86], battery: [16, 414, 170, 168], backup: [234, 268, 152, 82], grid: [226, 55, 160, 155], house: [230, 409, 156, 92],
  wallbox: [106, 500, 120, 84], heat_pump: [240, 558, 146, 240], water: [172, 598, 62, 198], water_meter: [0, 622, 158, 160],
};

const active = (v: Value): v is number => typeof v === "number" && Math.abs(v) > IDLE_W;
const degrees = (f: Format, v: Value, d = 1) => `${f.n(v, d)} °C`;

/** Lit conduits: glow, tube and core, interrupted at clamps and fittings. */
function conduits(view: View, lines: Record<string, LineState | undefined>, lost: string[] = []): TemplateResult {
  const g = PHONE[view];
  return svg`<defs><mask id="p-clamps" maskUnits="userSpaceOnUse" x="0" y="0" width="390" height="830"><rect width="390" height="830" fill="#fff"></rect>
      ${g.clamps.map(([x, y, v]) => svg`<rect x=${x - (v ? 6 : 1.6)} y=${y - (v ? 1.6 : 6)} width=${v ? 12 : 3.2} height=${v ? 3.2 : 12}></rect>`)}
      ${g.covers.map(([x, y, w, h]) => svg`<rect x=${x} y=${y} width=${w} height=${h}></rect>`)}</mask></defs>
    ${Object.entries(g.lines).map(([name, d]) => {
      const l = lines[name];
      const strength = l ? Math.min(1, 0.6 + Math.abs(l.power) / 5000) * (l.dim ?? 1) : 0;
      const w = view === "wall" || view === "wallbox" || name !== "supply" ? WIDTH[name] ?? 3.6 : 3.6;
      return svg`<g class="line ${l ? "on" : ""}" style="--c:${l?.color ?? "transparent"};opacity:${strength}" mask="url(#p-clamps)">
        <path class="halo" d=${d}></path><path class="tube" style="stroke-width:${w}" d=${d}></path><path class="core" d=${d}></path></g>`;
    })}
    ${lost.map((n) => svg`<path class="lost" d=${g.lines[n]}></path>`)}` as TemplateResult;
}

const fan = (cls: string, grille: string, blades: string) => html`<div class="fan ${cls}" style="background-image:url(${grille})"><div class="slats"><div class="blades" style="background-image:url(${blades})"></div></div></div>`;

const top = (title: string, sentence: string, status: unknown, x?: DetailContext) => html`<div class="top ${x ? "with-back" : ""}">${x ? back(x) : nothing}<h2>${title}</h2>${status}<p>${sentence}</p></div>`;

// ---------------------------------------------------------------- wall

export interface PhoneWallContext {
  config: CardConfig;
  t: T;
  f: Format;
  lines: Record<string, LineState>;
  sentence: string;
  state: string;
  charger: string;
}

function meterDial(m: Model): TemplateResult {
  const meter = m.water!.meter;
  const [whole, litres] = typeof meter === "number" ? (Math.floor(meter * 1000 + 1e-6) / 1000).toFixed(3).split(".") : ["––––", "–––"];
  return svg`<rect x="116.5" y="668" width="16" height="28" rx="2.5" fill=${COLORS.water} opacity=".28" style="mix-blend-mode:screen;filter:blur(1px)"></rect>
    <text x="75.5" y="652.8" text-anchor="middle" font-size="6.3" font-weight="500" letter-spacing=".25" fill="#f1f3f6">${whole.padStart(4, "0")}<tspan fill="#ff7468">${litres}</tspan></text>
    <text x="75.5" y="662" text-anchor="middle" font-size="5" fill="#33373d">m³</text><circle cx="75.5" cy="667.5" r="2.2" fill="#c8352b"></circle>` as TemplateResult;
}

function wallLight(m: Model, x: PhoneWallContext): TemplateResult {
  const led = (cx: number, cy: number, w: number, color: string) => svg`<rect x=${cx - w / 2 - 2} y=${cy - 3} width=${w + 4} height="6" rx="3" fill=${color} opacity=".5" style="filter:blur(3px)"></rect><rect x=${cx - w / 2} y=${cy - 1} width=${w} height="2" rx="1" fill=${color}></rect>`;
  const lost = m.inverterFault && m.pv === null ? ["solar", "battery", "ac"] : [];
  if (m.house === null) lost.push("house");
  const charger = m.wallbox === undefined ? undefined : CHARGER_COLOR[m.charger.state];
  const steps = typeof m.soc === "number" ? m.soc * 0.12 : 0;
  const color = typeof m.soc === "number" && m.soc <= Math.max(15, m.minSoc) ? COLORS.bad : COLORS.battery;
  const flowing = active(m.battery) ? Math.sign(m.battery) : 0;
  const bottoms = [558.4, 518.5, 478.5];
  return html`<svg class="fx" viewBox="0 0 390 830" aria-hidden="true">
    ${conduits("wall", x.lines, lost)}
    ${m.inverter !== undefined || m.inverterFault ? led(59.8, 288.7, 19, m.inverterFault ? COLORS.bad : COLORS.export) : nothing}
    ${typeof m.gridDown === "boolean" ? led(267.3, 282.1, 12, m.gridDown ? COLORS.bad : COLORS.export) : nothing}
    ${m.soc === undefined ? nothing : svg`<g style="filter:drop-shadow(0 0 3px ${color})">${Array.from({ length: 12 }, (_, k) => {
      const y = bottoms[Math.floor(k / 4)] - 7.6 - (k % 4) * 7.1;
      const fill = Math.max(0, Math.min(1, steps - k));
      return svg`<rect x="33.5" y=${y} width="53" height="5" rx="1.2" fill="#fff" opacity=".09"></rect>
        <rect class="bar ${flowing ? "charge" : ""}" style="animation-delay:${((flowing > 0 ? k : 11 - k) * 0.11).toFixed(2)}s" x="33.5" y=${y} width=${fill > 0.02 ? 53 * Math.max(fill, 0.12) : 0} height="5" rx="1.2" fill=${color}></rect>`;
    })}</g>`}
    <g class="line ${fanSeconds(m.heatPump) > 0 ? "on" : ""}" fill="none" stroke=${COLORS.heat}>
      <circle cx="321.1" cy="741.8" r="41.2" stroke-width="5.5" opacity=".35" style="filter:blur(4px)"></circle><circle cx="321.1" cy="741.8" r="41.2" stroke-width="1.6" opacity=".9"></circle></g>
    ${charger ? svg`<circle cx="205.1" cy="517.9" r="5.4" fill="none" stroke=${COLORS[charger]} stroke-width="4" opacity=".5" style="filter:blur(2.5px)"></circle><circle cx="205.1" cy="517.9" r="5.4" fill="none" stroke=${COLORS[charger]} stroke-width="1.5"></circle>` : nothing}
    ${m.water ? meterDial(m) : nothing}
    ${m.gridDown ? svg`<path d="M260 229l14 14M274 229l-14 14" stroke=${COLORS.bad} stroke-width="2.8" stroke-linecap="round" style="filter:drop-shadow(0 0 5px ${COLORS.bad})"></path>` : nothing}
  </svg>`;
}

export function renderPhoneWall(m: Model, x: PhoneWallContext): TemplateResult {
  const { t, f, config } = x;
  const hp = m.heatPump;
  const td = config.show_today === false ? {} : m.today;
  const kwh = (v: number) => `${f.n(v, 1)} kWh`;
  const money = (v: number) => `${f.n(v, 2)} ${config.currency ?? "€"}`;
  const big = (v: Value, color: string, size = 25) => {
    const [n, u] = f.w(v);
    return html`<div class="value" style="font-size:${size}px;${active(v) ? `color:var(--${color})` : ""}">${n}<small> ${u}</small></div>`;
  };
  const names = { pv: t("solar"), battery: t("battery"), grid: t("grid") };
  const flow = active(m.grid) && !m.gridDown ? `, ${t(m.grid > 0 ? "import" : "export")}` : "";
  const source: ColorName = active(m.pv) ? "solar" : "battery";
  const inverterState = m.inverterFault ? html`<b class="bad">${m.pv === null ? t("no_values") : t("fault")}</b>` : m.gridDown ? t("island") : active(m.inverter) ? t("on_grid") : t("ready");
  const modes = { heating: t("heating"), hot_water: t("hot_water"), running: t("running"), off: t("standby"), fault: t("fault") };
  const mode = hp.defrost && hp.mode && hp.mode !== "off" && hp.mode !== "fault" ? t("defrost") : hp.mode ? modes[hp.mode] : "";
  const none = typeof m.reserve === "number" && m.reserve < 0.1;
  const today: Array<[string, string]> = [];
  if (td.imported !== undefined) today.push([t("import_today"), kwh(td.imported)]);
  if (td.cost !== undefined) today.push([t("cost"), money(td.cost)]);
  if (td.exported !== undefined) today.push([t("export"), kwh(td.exported)]);
  const pump = hp.power !== undefined || hp.mode !== undefined;
  return html`<img src=${wallImage} alt="" />${m.water ? nothing : html`<div class="dry" style="background-image:url(${dryImage})"></div>`}
    ${fan("", grilleImage, bladesImage)}
    ${wallLight(m, x)}
    <canvas></canvas>
    ${top(config.title ?? t("title"), x.sentence, html`<div class="state" style="--c:var(--${m.state === "ok" ? "export" : "bad"})"><i></i>${x.state}</div>`)}
    ${m.pv === undefined ? nothing : html`<div class="label" style="left:14px;top:57px"><div class="name">${t("solar")}</div>${big(m.pv, "solar")}</div>`}
    ${m.strings.length ? html`<div class="label sub" style="left:100px;bottom:${830 - 101}px">${m.strings.slice(0, 3).map((s, i) => html`<div>${t("string")} ${i + 1} <b>${f.p(s)}</b></div>`)}</div>` : nothing}
    ${td.solar === undefined ? nothing : html`<div class="label sub" style="left:74px;top:219px">${t("today")} <b>${kwh(td.solar)}</b>${td.selfUse === undefined ? nothing : html`<br />${t("self_use")} <b>${f.pct(td.selfUse)}</b>`}</div>`}
    ${m.grid === undefined && !m.gridDown ? nothing : html`<div class="label" style="left:230px;top:57px"><div class="name">${t("grid")}${flow}</div>${m.gridDown ? html`<div class="value bad" style="font-size:22px">${t("no_grid")}</div>` : big(m.grid!, (m.grid ?? 0) < 0 ? "export" : "import")}</div>`}
    ${today.length ? html`<div class="label pairs" style="left:314px;top:106px">${today.map(([k, v]) => html`${k}<b>${v}</b>`)}</div>` : nothing}
    ${m.inverter === undefined ? nothing : html`<div class="label" style="left:111px;top:263px"><div class="name">${t("inverter")}</div>${big(m.inverter, source, 21)}</div>
      <div class="label sub" style="left:111px;top:316px">${inverterState}${m.inverterTemp === undefined ? "" : `, ${degrees(f, m.inverterTemp, 0)}`}</div>`}
    ${m.gridDown === undefined && m.reserve === undefined ? nothing : html`<div class="label wrap backup" style="left:305px;top:270px;width:82px"><div class="name">${t("backup")}</div>
      ${m.gridDown === undefined ? nothing : html`<div class="mid ${m.gridDown ? "bad" : ""}">${m.gridDown === null ? t("unknown") : m.gridDown ? t("grid_cut") : t("grid_ok")}</div>`}
      <div class="sub ${none ? "bad" : ""}">${typeof m.reserve !== "number" ? "" : none ? t("no_reserve") : t("reserve_short", f.n(m.reserve, m.reserve < 10 ? 1 : 0))}</div></div>`}
    ${m.soc === undefined && m.battery === undefined ? nothing : html`<div class="label" style="left:113px;top:418px"><div class="name">${t("battery")}</div>
      <div class="value" style="font-size:32px;${active(m.battery) ? "color:var(--battery)" : ""}">${f.n(m.soc)}<small> %</small></div>
      <div class="sub">${m.battery === null && m.soc === null ? t("no_values") : active(m.battery) ? t(m.battery > 0 ? "charging_short" : "discharging_short", f.p(m.battery)) : m.battery === undefined ? "" : t("idle")}
        <br />${typeof m.soc === "number" && m.minSoc > 0 && m.soc <= m.minSoc ? html`<b class="bad">${t("at_min")}</b>` : typeof m.usable === "number" ? t("usable_short", f.n(m.usable, 1)) : ""}</div></div>`}
    ${m.house === undefined ? nothing : html`<div class="label" style="left:307px;top:411px"><div class="name">${t("house")}</div>${big(m.house, "load")}
      <div class="sub">${m.house === null ? t("incomplete_short") : m.houseFrom.map((s, i) => html`${i ? html`<br />` : ""}${m.houseFrom.length > 1 ? `${names[s.source]} ${f.pct(s.share)}` : `${t("from")} ${names[s.source]}`}`)}${td.autarky === undefined || m.houseFrom.length > 2 ? nothing : html`<br />${t("autarky")} <b>${f.pct(td.autarky)}</b>`}</div></div>`}
    ${m.wallbox === undefined ? nothing : html`<div class="label right" style="right:209px;top:523px"><div class="name">${t("wallbox")}</div>
      <div class="sub"><b class=${m.charger.state === "fault" ? "bad" : ""} style=${m.charger.state === "charging" ? "color:var(--load)" : ""}>${x.charger}</b>${m.charger.car && typeof m.charger.soc === "number" ? html`<br />${t("car")} <b>${f.pct(m.charger.soc / 100)}</b>` : nothing}</div></div>`}
    ${!pump && m.outdoor === undefined ? nothing : html`<div class="label right" style="right:34px;bottom:${830 - 660}px">
      ${!pump ? nothing : html`<div class="name">${t("heat_pump")}</div>${hp.mode === "off" ? html`<div class="value">${t("off")}</div><div class="sub">${t("standby")}</div>`
        : html`${big(hp.power, "heat")}<div class="sub">${hp.mode === "fault" ? html`<b class="bad">${t("fault")}</b>` : html`${hp.heat === undefined ? nothing : html`<b>${f.p(hp.heat)}</b> ${t("heat")}<br />`}${[hp.cop === undefined ? "" : `COP ${f.n(hp.cop, 1)}`, mode].filter(Boolean).join(", ")}`}</div>`}`}
      ${m.outdoor === undefined ? nothing : html`<div class="sub">${t("outdoor")} <b>${degrees(f, m.outdoor)}</b></div>`}</div>`}
    ${m.water ? html`<div class="label" style="left:14px;top:705px"><div class="name">${t("water_today")}</div><div class="value" style=${m.water.today ? "color:var(--water)" : ""}>${f.n(m.water.today)}<small> ${t("litres")}</small></div>
      <div class="sub">${m.water.meter === null ? html`<b class="bad">${t("no_values")}</b>` : typeof m.water.cost === "number" ? money(m.water.cost) : nothing}</div></div>` : nothing}
    <div class="ink">
      ${hp.heating === undefined ? html`<div></div>` : html`<div class=${hp.mode === "heating" ? "on" : ""}>${t("circuit")}<b>${degrees(f, hp.heating)}</b>${hp.mode === "heating" ? html`<i>${t("being_heated")}</i>` : nothing}</div>`}
      ${hp.water === undefined ? nothing : html`<div class=${hp.mode === "hot_water" ? "on" : ""}>${t("water")}<b>${degrees(f, hp.water)}</b>${hp.mode === "hot_water" && typeof hp.target === "number" ? html`<i>${t("up_to", degrees(f, hp.target, 0))}</i>` : nothing}</div>`}
    </div>`;
}

// ---------------------------------------------------------------- wallbox

function wallboxLight(m: Model): TemplateResult {
  const c = m.charger;
  const name = CHARGER_COLOR[c.state];
  const color = name ? COLORS[name] : "#c3c7cf";
  const on = c.state === "charging";
  const share = Math.min(1, (m.wallbox ?? 0) / (c.maxCurrent * 690));
  const around = 2 * Math.PI * 15.7;
  const arc = `${around * (on ? Math.max(0.06, share) : 1)} ${around}`;
  const icon = c.state === "done" ? ICON.check : c.state === "fault" || c.state === "lost" ? ICON.alert : ICON.bolt;
  const ring = (width: number, opacity: number, blur: number, cls = "") => svg`<circle class=${cls} cx="47.7" cy="403.2" r="15.7" fill="none" transform="rotate(-90 47.7 403.2)" stroke=${color} stroke-width=${width} stroke-dasharray=${arc} opacity=${opacity} style=${blur ? `filter:blur(${blur}px)` : ""}></circle>`;
  const steps = typeof c.soc === "number" ? c.soc * 0.12 : 0;
  const level = c.state === "done" ? COLORS.export : COLORS.load;
  const cell = 3.8;
  return html`<svg class="fx" viewBox="0 0 390 760" aria-hidden="true">
    ${conduits("wallbox", wallboxLines(m))}
    ${c.state === "free" ? nothing : svg`<circle cx="47.7" cy="403.2" r="15.7" fill="none" stroke="#fff" stroke-width="2" opacity=".12"></circle>${ring(6, 0.4, 3)}${ring(2.2, 1, 0, c.state === "plugged" || c.state === "fault" ? "breathe" : "")}`}
    <path transform="translate(47.7 403.2) scale(.66) translate(-12 -12)" d=${icon} fill=${color}></path>
    ${!c.car || typeof c.soc !== "number" ? nothing : svg`
      <g transform="matrix(1 -.129 0 1 275.3 652)"><rect x="3.5" y="4" width="58.5" height="12" rx="1.5" fill="#0b0c0f"></rect>
      <g style="filter:drop-shadow(0 0 3px ${level})">${Array.from({ length: 12 }, (_, i) => {
        const fill = Math.max(0, Math.min(1, steps - i));
        const x = 5.5 + i * (cell + 0.8);
        return svg`<rect x=${x} y="6" width=${cell} height="8" rx=".8" fill="#fff" opacity=".12"></rect><rect class="bar ${on ? "charge" : ""}" style="animation-delay:${(i * 0.12).toFixed(2)}s" x=${x} y="6" width=${fill > 0.02 ? cell * Math.max(0.15, fill) : 0} height="8" rx=".8" fill=${level}></rect>`;
      })}</g>
      ${typeof c.target === "number" ? svg`<path d="M${5.5 + 0.546 * c.target} 4.4V15.6" stroke="#fff" stroke-width="1.1"></path>` : nothing}</g>`}
  </svg>`;
}

export function renderPhoneWallbox(m: Model, x: DetailContext): TemplateResult {
  const { t, f } = x;
  const c = m.charger;
  const on = c.state === "charging";
  const [n, unit] = f.w(m.wallbox);
  const show = { charging: `${n} ${unit}`, done: t("short_done"), fault: t("fault"), lost: "–", plugged: t("short_ready"), free: "" }[c.state];
  const ready = readyText(c, t, f);
  const content = typeof c.soc === "number" && typeof c.capacity === "number" ? t("of_capacity", f.n((c.soc / 100) * c.capacity, 1), f.n(c.capacity)) : "";
  return html`<img src=${freeImage} alt="" /><img class="car ${c.car ? "on" : ""}" src=${carImage} alt="" />
    ${wallboxLight(m)}
    <canvas></canvas>
    ${top(t("wallbox"), chargerSentence(m, t), chargerStatus(c, t), x)}
    ${field(x, "wallbox_power", "left:14px;top:62px", t("charging_power"), value(n, unit, `font-size:40px;${on ? "color:var(--load)" : ""}`))}
    <div class="label wrap" style="left:180px;top:62px;width:196px">${on && c.from.length ? html`<span class="name">${t("power_from")}</span>${sources(c, t, f)}`
      : html`<span class="name">${t("status")}</span><span class="mid ${c.state === "fault" || c.state === "lost" ? "bad" : ""}" style="font-size:17px;line-height:22px">${stateName(c, t)}</span>`}</div>
    <div class="label columns" style="left:14px;top:138px">
      ${c.sessionEnergy === undefined ? nothing : field(x, "wallbox_session_energy", "", c.state === "free" ? t("last_session") : t("session"), value(f.n(c.sessionEnergy, 1), "kWh", "font-size:23px"), "part")}
      ${c.sessionTime === undefined ? nothing : field(x, "wallbox_session_duration", "", t("duration"), value(duration(c.sessionTime), "h", "font-size:23px"), "part")}
      ${typeof c.sessionCost !== "number" ? nothing : html`<div class="part"><span class="name">${t("grid_price")}</span>${value(f.n(c.sessionCost, 2), x.config.currency ?? "€", "font-size:23px")}</div>`}
    </div>
    ${!c.phases.length ? nothing : field(x, "wallbox_current_1", "left:14px;top:206px;width:362px", t("phases"), html`<span class="phases">${c.phases.map((p, i) => html`<span>L${i + 1}</span>
      <i><u style="width:${Math.min(100, ((p.current ?? 0) / c.maxCurrent) * 100)}%"></u></i><b>${p.current === undefined ? "" : `${f.n(p.current, 1)} A`}</b><span class="right">${p.voltage === undefined ? "" : `${f.n(p.voltage)} V`}</span>`)}</span>`)}
    ${show ? html`<div class="label screen" style="left:47.7px;top:423px;color:${on ? "var(--load)" : "#aab0ba"}">${show}</div>` : nothing}
    ${!c.car ? nothing : html`<div class="label columns" style="left:122px;top:348px">
      ${c.soc === undefined ? nothing : field(x, "car_soc", "", t("car"), value(f.n(c.soc), "%", `font-size:40px;${on ? "color:var(--load)" : c.state === "done" ? "color:var(--export)" : ""}`), "part")}
      ${c.range === undefined ? nothing : field(x, "car_range", "", t("range"), value(f.n(c.range), "km", "font-size:21px;line-height:44px"), "part")}
      ${c.target === undefined ? nothing : field(x, "car_target", "", t("target"), value(f.n(c.target), "%", "font-size:21px;line-height:44px"), "part")}</div>
      <div class="label sub" style="left:122px;top:416px">${[content, ready].filter(Boolean).join(", ")}</div>`}`;
}

/** Values without a place in the picture. */
export function phoneWallboxRows(m: Model, x: DetailContext): TemplateResult | typeof nothing {
  return list(x, charged(m.charger, x.t, x.f).map(([k, v, key]) => [k, "", v, key as keyof CardConfig]));
}

const list = (x: DetailContext, rows: Row[]) => (rows.length ? html`<div class="rows">${rowList(x, rows)}</div>` : nothing);

// ---------------------------------------------------------------- heat pump

function pumpLight(m: Model): TemplateResult {
  const on = isRunning(m);
  const water = on && m.heatPump.mode === "hot_water" && !m.heatPump.defrost;
  const { path, circuit } = waterPath(m);
  const led = (cx: number, cy: number, lit: boolean) => svg`${lit ? svg`<circle cx=${cx} cy=${cy} r="4.500" fill=${COLORS.heat} opacity=".6" style="filter:blur(3px)"></circle>` : nothing}<rect x=${cx - 3.5} y=${cy - 1} width="7" height="2" rx="1" fill=${lit ? COLORS.heat : "#444952"}></rect>`;
  return html`<svg class="fx" viewBox="0 0 390 830" aria-hidden="true">
    <defs>
      <linearGradient id="q-water" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a3c"></stop><stop offset=".45" stop-color="#e0683f"></stop><stop offset="1" stop-color=${water ? "#d0603f" : "#3f7fb8"}></stop></linearGradient>
      <radialGradient id="q-glow"><stop offset="0" stop-color="#ffb066" stop-opacity=".85"></stop><stop offset="1" stop-color="#ff7a2e" stop-opacity="0"></stop></radialGradient>
      <linearGradient id="q-buffer" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8f4a"></stop><stop offset="1" stop-color="#7fb4e6"></stop></linearGradient>
      <linearGradient id="q-radiator" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9a5c"></stop><stop offset="1" stop-color="#ffd9bd"></stop></linearGradient>
      <clipPath id="q-tank"><rect x="43" y="381" width="67" height="174" rx="7"></rect></clipPath><clipPath id="q-air"><rect x="200" y="120" width="190" height="67"></rect></clipPath>
    </defs>
    ${conduits("heat_pump", heatPumpLines(m))}
    ${on ? svg`<ellipse cx="187.4" cy="742" rx="18" ry="28" fill="url(#q-glow)" opacity=${water ? 0.34 : 0.2} style="mix-blend-mode:screen"></ellipse>` : nothing}
    <g clip-path="url(#q-tank)">
      <rect x="43" y="389" width="67" height="168" fill="url(#q-water)" opacity=".34" style="mix-blend-mode:screen"></rect><rect x="43" y="389" width="67" height="168" fill="url(#q-water)" opacity=".2"></rect><rect x="43" y="388.500" width="67" height="1" fill="#fff" opacity=".45"></rect>
      ${water ? svg`<ellipse class="breathe" cx="76.6" cy="490" rx="44" ry="66" fill="url(#q-glow)" opacity=".7" style="mix-blend-mode:screen"></ellipse>
        ${[0, 1, 2].map((i) => svg`<rect class="rise" x="39" y="512" width="76" height="28" fill="url(#q-glow)" style="animation-delay:${(i * 1.05).toFixed(2)}s"></rect>`)}` : nothing}
    </g>
    <rect x="313.500" y="525" width="10.500" height="54" rx="5" fill="url(#q-buffer)" opacity=${on ? 0.35 : 0.12} style="filter:blur(4px)"></rect><rect x="316.4" y="526.5" width="4.800" height="50" rx="2.4" fill="url(#q-buffer)" opacity=${on ? 0.95 : 0.5}></rect>
    <g class="line ${circuit ? "on" : ""}"><rect x="235.8" y="187.500" width="131.500" height="102.500" rx="3" fill="url(#q-radiator)" opacity=${on ? 0.34 : 0.16} style="mix-blend-mode:multiply"></rect>
      <g clip-path="url(#q-air)"><ellipse cx="301.5" cy="188" rx="84" ry="50" fill="url(#q-glow)" opacity=${on ? 0.42 : 0.16} style="mix-blend-mode:screen"></ellipse></g></g>
    ${led(232.6, 441, on && !!path)}${led(329.4, 398.6, circuit)}
  </svg>`;
}

export function renderPhoneHeatPump(m: Model, x: DetailContext): TemplateResult {
  const { t, f } = x;
  const hp = m.heatPump;
  const h = m.heating;
  const on = isRunning(m);
  const warm = on && !hp.defrost;
  const { path, circuit } = waterPath(m);
  const color = (c: string, when = on) => (when ? `color:${c}` : "");
  const big = (key: "heat_pump_power" | "heat_pump_heat", name: string, v: Value, c: string) => (v === undefined ? nothing : field(x, key, "", name, value(...f.w(v), `font-size:27px;${color(`var(--${c})`)}`), "part"));
  const bar = (v: Value, c: string) => (v === undefined ? nothing : html`<i style="background:var(--${c});width:${barWidth(m, v) * 100}%"></i>`);
  return html`<img src=${pumpImage} alt="" />
    ${fan("big", pumpGrille, pumpBlades)}
    ${pumpLight(m)}
    <canvas></canvas>
    ${top(t("heat_pump"), heatPumpSentence(m, t, f), pumpStatus(m, t), x)}
    <div class="label columns" style="left:14px;top:62px">${big("heat_pump_power", t("electricity"), hp.power, "load")}${big("heat_pump_heat", cap(t("heat")), hp.heat, "heat")}
      ${hp.heat === undefined || hp.power === undefined ? nothing : html`<div class="part"><span class="name">${t("cop_now")}</span><span class="value" style="font-size:27px">${f.n(hp.cop, 1)}</span></div>`}</div>
    <div class="label bars" style="left:14px;top:112px;width:362px">${bar(hp.power, "load")}${bar(hp.heat, "heat")}</div>
    ${hp.heating === undefined ? nothing : field(x, "heating_temperature", "left:14px;top:178px;width:212px;white-space:normal", t("circuit"), html`${value(f.n(hp.heating, 1), "°C", `font-size:32px;${color("var(--heat)", circuit && on)}`)}<span class="sub">${circuitText(m, t, f)}</span>`)}
    ${hp.water === undefined ? nothing : html`<div class="label" style="left:28px;bottom:${830 - 338}px"><span class="name">${cap(t("hot_water"))}</span><span class="sub" style=${color("var(--heat)", hp.mode === "hot_water")}>${tankText(m, t, f)}</span></div>
      ${field(x, "hot_water_temperature", "left:76.600px;top:393px", "", value(f.n(hp.water, 1), "°C", "font-size:19px;font-weight:500"), "label center tank")}`}
    ${path === "hot_water" || (path === "heating" && on) ? html`<div class="label right" style="right:${390 - 220}px;bottom:${830 - 436}px"><span class="name">${t("diverter")}</span><span class="sub"><b>${cap(t(path === "hot_water" ? "hot_water" : "heating"))}</b></span></div>` : nothing}
    ${h.pump === undefined ? nothing : field(x, "heating_pump", `right:${390 - 312}px;top:337px;text-align:right`, html`${t("pump")} <b>${h.pump === null ? "–" : t(h.pump ? "on" : "rod_off")}</b>`, "")}
    ${h.mixer === undefined ? nothing : field(x, "heating_mixer", `right:${390 - 312}px;top:374px;text-align:right`, t("mixer"), html`<span class="sub"><b>${mixerText(h.mixer, t, f)}</b></span>`)}
    ${h.buffer === undefined ? nothing : field(x, "buffer_temperature", "left:317.500px;top:489px", t("buffer_short"), html`<b>${degrees(f, h.buffer)}</b>`, "label center on-white")}
    ${h.flow === undefined ? nothing : field(x, "heat_pump_flow_temperature", "left:282px;top:632px", t("flow"), html`<span class="mid" style=${color(HOT, warm)}>${degrees(f, h.flow)}</span>`)}
    ${h.return === undefined ? nothing : field(x, "heat_pump_return_temperature", "left:282px;top:678px", t("return_flow"), html`<span class="mid" style=${color(RETURN)}>${degrees(f, h.return)}</span>`)}
    ${h.rate === undefined ? nothing : field(x, "heat_pump_flow_rate", "left:282px;top:724px", t("flow_rate"), html`<span class="mid">${f.n(h.rate)} l/h</span>`)}
    <div class="label" style="left:14px;top:625px"><span class="name">${t("outdoor_unit")}${m.outdoor === undefined ? "" : html`, <b>${degrees(f, m.outdoor)}</b>`}</span></div>`;
}

/** Values without a place in the picture. */
export function phoneHeatPumpRows(m: Model, x: DetailContext): TemplateResult | typeof nothing {
  const { t, f } = x;
  const h = m.heating;
  const rows: Row[] = [];
  if (h.compressor !== undefined) rows.push([t("compressor"), "", speed(m, t, f), "heat_pump_compressor_speed"]);
  if (m.heatPump.fan !== undefined) rows.push([t("fan"), "", `${f.n(m.heatPump.fan)} ${t("rpm")}`, "heat_pump_fan_speed"]);
  if (h.air !== undefined) rows.push([t("air"), "", degrees(f, h.air), "heat_pump_air_temperature"]);
  for (const [key, name, v] of refrigerant(m, t)) rows.push([name, "", degrees(f, v), key]);
  return list(x, [...rows, ...daily(m, x).filter((r) => r[3] !== "outdoor_temperature")]);
}
