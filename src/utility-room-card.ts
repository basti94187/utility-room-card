import { LitElement, html, nothing, svg, type PropertyValues, type TemplateResult } from "lit";
import { customElement, property, query, state } from "lit/decorators.js";
import wallImage from "../assets/wall.jpg";
import bladesImage from "../assets/wall-fan-blades.png";
import cableImage from "../assets/wall-cable.jpg";
import waterImage from "../assets/wall-water.jpg";
import grilleImage from "../assets/wall-fan-grille.jpg";
import { NO_SOURCES, fetchCharged, fetchSources, fetchToday, fetchWater, type ChargedEnergy, type Sources, type WaterUse } from "./energy";
import type { DetailContext } from "./detail";
import { FlowAnimation, type LineState } from "./flow";
import { renderHeatPump, renderHeatPumpRows } from "./heat-pump";
import { HEAT_PUMP_CLAMPS, HEAT_PUMP_LINES, heatPumpLines } from "./heat-pump-lines";
import { formatter, translator, type Format, type T } from "./i18n";
import { IDLE_W, buildModel, fanSeconds, type Model, type Value } from "./model";
import { styles } from "./styles";
import { fireEvent, type CardConfig, type HomeAssistant } from "./types";
import { AREAS, CLAMPS, COLORS, FITTINGS, LINES, STAGE_H, STAGE_W, WINDOWS, type AreaName, type ColorName, type LineName } from "./wall";
import { CHARGER_COLOR, WALLBOX_CLAMPS, WALLBOX_LINES, renderWallbox, renderWallboxRows, wallboxLines } from "./wallbox";

export const CARD_TAG = "utility-room-card";
const NARROW_PX = 620;
const REFRESH_MS = 5 * 60_000;

type View = "wall" | "wallbox" | "heat_pump";
type Line = LineState & { name: LineName; colorName: ColorName };
const active = (v: Value): v is number => typeof v === "number" && Math.abs(v) > IDLE_W;

@customElement(CARD_TAG)
export class UtilityRoomCard extends LitElement {
  static styles = styles;

  @property({ attribute: false }) hass?: HomeAssistant;
  /** Set by Home Assistant in panel views: fill the page, but never taller than the window. */
  @property({ attribute: "panel", type: Boolean, reflect: true }) isPanel = false;
  @property({ attribute: false }) layout?: string;
  @state() private config?: CardConfig;
  @state() private sources: Sources = NO_SOURCES;
  @state() private today: Record<string, number> = {};
  @state() private charged: ChargedEnergy = {};
  @state() private water: WaterUse = {};
  @state() private view: View = "wall";
  @state() private scale = 0;
  @state() private narrow = false;
  @query("canvas") private canvas?: HTMLCanvasElement;
  @query(".blades") private blades?: HTMLElement;

  private onScreen = true;
  /** Tap area that opened the detail view: gets the focus back */
  private opener: AreaName = "wallbox";

  private flow?: FlowAnimation;
  private size?: ResizeObserver;
  private seen?: IntersectionObserver;
  private timer = 0;
  private loading = false;

  static getConfigElement(): HTMLElement {
    return document.createElement("utility-room-card-editor");
  }

  static getStubConfig(): Omit<CardConfig, "type"> {
    return {};
  }

  setConfig(config: CardConfig): void {
    if (!config || typeof config !== "object") throw new Error("Invalid configuration");
    if (config.consumers !== undefined && !Array.isArray(config.consumers)) throw new Error("consumers must be a list");
    if (config.wallbox_energy !== this.config?.wallbox_energy) this.charged = {};
    const meter = this.waterId();
    this.config = config;
    if (this.waterId() !== meter) {
      this.water = {};
      void this.loadWater();
    }
    if (this.view !== "wall" && !this.detailOf(this.view)) this.view = "wall";
    if (config.wallbox_energy && this.hass) void this.loadCharged();
  }

  getCardSize(): number {
    return 10;
  }

  getGridOptions(): Record<string, unknown> {
    return { columns: "full", rows: "auto", min_columns: 6 };
  }

  connectedCallback(): void {
    super.connectedCallback();
    this.size = new ResizeObserver(() => this.fit());
    this.size.observe(this);
    this.seen = new IntersectionObserver((e) => {
      this.onScreen = e[e.length - 1].isIntersecting;
      this.flow?.setVisible(this.onScreen);
    });
    this.seen.observe(this);
    window.addEventListener("resize", this.fit);
    this.timer = window.setInterval(() => {
      void this.load();
      void this.loadCharged();
    }, REFRESH_MS);
  }

  disconnectedCallback(): void {
    super.disconnectedCallback();
    this.size?.disconnect();
    this.seen?.disconnect();
    window.removeEventListener("resize", this.fit);
    window.clearInterval(this.timer);
    this.flow?.setVisible(false);
  }

  private fit = (): void => {
    const width = this.clientWidth;
    if (!width) return;
    this.narrow = width < NARROW_PX;
    let scale = width / STAGE_W;
    if (this.isPanel && !this.narrow) {
      const top = Math.max(0, this.getBoundingClientRect().top + window.scrollY);
      scale = Math.min(scale, Math.max(240, window.innerHeight - top) / STAGE_H);
    }
    if (Math.abs(scale - this.scale) > 1e-4) this.scale = scale;
    this.flow?.resize(scale);
  };

  /** Energy dashboard: sources once, today's meters every five minutes. */
  private async load(): Promise<void> {
    if (!this.hass || this.loading) return;
    this.loading = true;
    try {
      if (this.sources === NO_SOURCES) this.sources = await fetchSources(this.hass);
      this.today = await fetchToday(this.hass, this.sources);
    } catch {
      // No energy dashboard or no recorder: the card works with the configured entities only.
    } finally {
      this.loading = false;
    }
    await this.loadWater();
  }

  private waterId(): string | undefined {
    return this.config?.show_water === false ? undefined : this.config?.water_meter || this.sources.water;
  }

  private async loadWater(): Promise<void> {
    const id = this.waterId();
    if (!this.hass || !id) return;
    try {
      const water = await fetchWater(this.hass, id);
      if (this.waterId() === id) this.water = water;
    } catch {
      // No statistics for this meter: the consumption of today stays empty.
    }
  }

  private async loadCharged(): Promise<void> {
    const id = this.config?.wallbox_energy;
    if (!this.hass || !id) return;
    try {
      const charged = await fetchCharged(this.hass, id);
      if (this.config?.wallbox_energy === id) this.charged = charged;
    } catch {
      // No statistics for this meter: today and this month are left out.
    }
  }

  protected willUpdate(changed: PropertyValues): void {
    if (changed.has("layout") && this.layout === "panel") this.isPanel = true;
    if (changed.has("hass") && !changed.get("hass") && this.hass) {
      void this.load();
      void this.loadCharged();
    }
  }

  protected shouldUpdate(changed: PropertyValues): boolean {
    if (changed.size !== 1 || !changed.has("hass")) return true;
    const old = changed.get("hass") as HomeAssistant | undefined;
    if (!old || !this.hass || old.language !== this.hass.language) return true;
    return this.watched().some((id) => old.states[id] !== this.hass!.states[id]);
  }

  private watched(): string[] {
    const c = this.config ?? ({} as CardConfig);
    const own = Object.entries(c).filter(([k, v]) => k !== "type" && k !== "title" && typeof v === "string" && v.includes(".")).map(([, v]) => v as string);
    const s = this.sources;
    return [
      ...own,
      ...(c.consumers ?? []).map((x) => (typeof x === "string" ? x : x.entity)),
      ...[s.gridPower, s.batteryPower, s.batterySoc, s.water, ...s.solarPower, ...s.consumers.map((x) => x.power), ...[s.price, s.waterPrice].map((x) => (typeof x === "string" ? x : undefined))].filter((x): x is string => !!x),
    ];
  }

  protected updated(): void {
    // Each view has its own canvas, so a change of view starts a new animation.
    if (this.canvas && this.flow?.canvas !== this.canvas) {
      this.flow?.setVisible(false);
      this.flow = this.view === "wallbox" ? new FlowAnimation(this.canvas, WALLBOX_LINES, WALLBOX_CLAMPS)
        : this.view === "heat_pump" ? new FlowAnimation(this.canvas, HEAT_PUMP_LINES, HEAT_PUMP_CLAMPS, this.blades)
        : new FlowAnimation(this.canvas, LINES, CLAMPS, this.blades, FITTINGS);
      this.flow.setVisible(this.onScreen);
      this.fit();
    }
    if (this.flow && this.model) {
      if (this.view === "wallbox") {
        this.flow.update(wallboxLines(this.model), 0);
        return;
      }
      if (this.view === "heat_pump") {
        this.flow.update(heatPumpLines(this.model), fanSeconds(this.model.heatPump));
        return;
      }
      const lines: Partial<Record<LineName, LineState>> = {};
      for (const l of this.lines(this.model)) lines[l.name] = l;
      this.flow.update(lines, fanSeconds(this.model.heatPump));
    }
  }

  private model?: Model;

  private lines(m: Model): Line[] {
    const out: Line[] = [];
    const add = (name: LineName, power: Value, colorName: ColorName, dim = 1) => {
      if (active(power)) out.push({ name, power, colorName, color: COLORS[colorName], dim });
    };
    const source: ColorName = active(m.pv) ? "solar" : "battery";
    const hp = m.heatPump;
    const on = hp.mode === "heating" || hp.mode === "hot_water" || hp.mode === "running";
    const heat = on ? hp.heat ?? (hp.power ?? 0) * 3 : 0;
    add("solar", m.pv, "solar");
    add("battery", m.battery, "battery");
    add("ac", m.inverter, source);
    add("grid", typeof m.grid === "number" ? -m.grid : m.grid, (m.grid ?? 0) < 0 ? "export" : "import");
    add("house", m.house, "load");
    if (typeof m.house === "number") add("sockets", m.house - (hp.power ?? 0) - (m.wallbox ?? 0), "load");
    add("wallbox", m.wallbox, "load");
    if (m.charger.state === "charging") out.push({ name: "cable", power: m.wallbox as number, colorName: "load", color: COLORS.load, width: 0.65 });
    add("heat_pump", on || (hp.power ?? 0) > 100 ? hp.power : 0, "load");
    add("heat_flow", heat, "heat");
    add("heat_return", heat * 0.6, "return", 0.6);
    // One calm speed: it tells that water was used today, not how much is running.
    if (m.water?.used) out.push({ name: "water", power: 250, colorName: "water", color: COLORS.water });
    return out;
  }

  protected render(): TemplateResult | typeof nothing {
    if (!this.config || !this.hass) return nothing;
    const language = this.hass.locale?.language ?? this.hass.language;
    const t = translator(language);
    const f = formatter(language);
    const m = (this.model = buildModel(this.hass, this.config, this.sources, this.today, this.charged, Date.now(), this.water));
    if (this.view !== "wall") {
      const pump = this.view === "heat_pump";
      const idle = pump && !fanSeconds(m.heatPump);
      const context: DetailContext = { config: this.config, t, f, more: (id) => this.more(id), close: () => this.show("wall") };
      return html`<ha-card class=${this.narrow ? "narrow" : ""} @keydown=${(e: KeyboardEvent) => e.key === "Escape" && this.show("wall")}>
        <div class="fit" style="width:${STAGE_W * this.scale}px;height:${STAGE_H * this.scale}px"><div class="stage ${idle ? "night" : ""}" style="transform:scale(${this.scale})">${pump ? renderHeatPump(m, context) : renderWallbox(m, context)}</div></div>
        ${!this.narrow ? nothing : pump ? renderHeatPumpRows(m, context) : renderWallboxRows(m, context)}
      </ha-card>`;
    }
    const night = m.pv !== undefined && !active(m.pv);
    return html`<ha-card class=${this.narrow ? "narrow" : ""}>
      <div class="fit" style="width:${STAGE_W * this.scale}px;height:${STAGE_H * this.scale}px">
        <div class="stage ${m.state === "outage" ? "outage" : night ? "night" : ""}" style="transform:scale(${this.scale})">
          <img src=${wallImage} alt="" />
          <div class="fan" style="background-image:url(${grilleImage})"><div class="slats"><div class="blades" style="background-image:url(${bladesImage})"></div></div></div>
          <div class="cable ${m.charger.car ? "on" : ""}" style="background-image:url(${cableImage})"></div>
          ${m.water ? html`<div class="supply" style="background-image:url(${waterImage})"></div>` : nothing}
          ${this.renderLight(m)}
          <canvas></canvas>
          ${this.renderAreas(t)} ${this.renderLabels(m, t, f)}
        </div>
      </div>
      ${this.narrow ? this.renderRows(m, t, f) : nothing}
    </ha-card>`;
  }

  private renderLight(m: Model): TemplateResult {
    const lines = new Map(this.lines(m).map((l) => [l.name, l]));
    const lit = (x: number, y: number, w: number, h: number, color: string) => svg`
      <rect x=${x - 3} y=${y - 3} width=${w + 6} height=${h + 6} rx="4" fill=${color} opacity=".5" style="filter:blur(5px)"></rect>
      <rect x=${x} y=${y} width=${w} height=${h} rx="1.5" fill=${color}></rect>`;
    const hp = m.heatPump;
    const running = fanSeconds(hp) > 0;
    const missing: LineName[] = m.inverterFault && m.pv === null ? ["solar", "battery", "ac"] : [];
    if (m.house === null) missing.push("house");
    const charger = m.wallbox === undefined ? undefined : CHARGER_COLOR[m.charger.state];
    const steps = typeof m.soc === "number" ? m.soc * 0.12 : 0;
    const low = typeof m.soc === "number" && m.soc <= Math.max(15, m.minSoc);
    const flowing = active(m.battery) ? Math.sign(m.battery) : 0;
    return html`<svg class="fx" viewBox="0 0 1600 900" aria-hidden="true">
      <defs>
        <mask id="clamps" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="900">
          <rect width="1600" height="900" fill="#fff"></rect>
          ${CLAMPS.map(([x, y, v]) => svg`<rect x=${x - (v ? 9 : 3)} y=${y - (v ? 3 : 9)} width=${v ? 18 : 6} height=${v ? 6 : 18}></rect>`)}
          ${FITTINGS.map(([x, y, w, h]) => svg`<rect x=${x} y=${y} width=${w} height=${h}></rect>`)}
        </mask>
        <linearGradient id="warm" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#ff7a2e" stop-opacity=".62"></stop><stop offset="1" stop-color="#ff7a2e" stop-opacity="0"></stop></linearGradient>
      </defs>
      ${(Object.keys(LINES) as LineName[]).map((name) => {
        const l = lines.get(name);
        const strength = l ? Math.min(1, 0.6 + Math.abs(l.power) / 5000) * (l.dim ?? 1) : 0;
        return svg`<g class="line ${l ? "on" : ""}" style="--c:${l?.color ?? "transparent"};opacity:${strength}">
          ${name === "water" ? nothing : svg`<path class="halo" d=${LINES[name]}></path>`}
          <g mask="url(#clamps)">${name === "water" ? svg`<path class="halo" d=${LINES[name]}></path>` : nothing}<path class="tube" style=${name === "cable" ? "stroke-width:3.8" : ""} d=${LINES[name]}></path><path class="core" d=${LINES[name]}></path></g>
        </g>`;
      })}
      ${charger && charger !== "solar" ? svg`<circle cx="984.3" cy="693.5" r="9.7" fill="none" stroke=${COLORS[charger]} stroke-width="7" opacity=".45" style="filter:blur(4px)"></circle>` : nothing}
      ${charger ? svg`<circle cx="984.3" cy="693.5" r="9.7" fill="none" stroke=${COLORS[charger]} stroke-width="2.4"></circle>` : nothing}
      ${missing.map((name) => svg`<path class="lost" d=${LINES[name]}></path>`)}
      ${m.inverter !== undefined || m.inverterFault ? lit(564, 208, 32, 3, m.inverterFault ? COLORS.bad : COLORS.export) : nothing}
      ${typeof m.gridDown === "boolean" ? lit(978, 196, 18, 3, m.gridDown ? COLORS.bad : COLORS.export) : nothing}
      ${m.soc === undefined ? nothing : svg`<g style="filter:drop-shadow(0 0 5px ${low ? COLORS.bad : COLORS.battery})">
        ${Array.from({ length: 12 }, (_, k) => {
          const y = WINDOWS[2 - Math.floor(k / 4)] + 44.5 - (k % 4) * 13.2;
          const fill = Math.max(0, Math.min(1, steps - k));
          const delay = (flowing > 0 ? k : 11 - k) * 0.11;
          return svg`<rect x="533" y=${y} width="95" height="9.5" rx="2" fill="#fff" opacity=".09"></rect>
            <rect class="bar ${flowing ? "charge" : ""}" style="animation-delay:${delay.toFixed(2)}s" x="533" y=${y} width=${fill > 0.02 ? 95 * Math.max(fill, 0.12) : 0} height="9.5" rx="2" fill=${low ? COLORS.bad : COLORS.battery}></rect>`;
        })}</g>`}
      <g class="line ${running ? "on" : ""}">
        <circle cx="1447" cy="708" r="76" fill="none" stroke=${COLORS.heat} stroke-width="9" opacity=".35" style="filter:blur(6px)"></circle>
        <circle cx="1447" cy="708" r="76" fill="none" stroke=${COLORS.heat} stroke-width="2.5" opacity=".9"></circle>
      </g>
      <path class="warmth ${hp.mode === "hot_water" ? "on" : ""}" d="M1118 726H1214V798Q1214 801 1211 801H1121Q1118 801 1118 798Z" fill="url(#warm)"></path>
      ${m.water ? this.renderMeter(m.water.meter) : nothing}
      ${m.gridDown ? svg`<path d="M1174 236l22 22M1196 236l-22 22" stroke=${COLORS.bad} stroke-width="4" stroke-linecap="round" style="filter:drop-shadow(0 0 7px ${COLORS.bad})"></path>` : nothing}
    </svg>`;
  }

  /** Dial of the water meter: counter with cubic metres in white and litres in red. */
  private renderMeter(meter: Value): TemplateResult {
    const [whole, litres] = typeof meter === "number" ? (Math.floor(meter * 1000 + 1e-6) / 1000).toFixed(3).split(".") : ["––––", "–––"];
    return svg`<rect x="224" y="611" width="30" height="51" rx="4" fill=${COLORS.water} opacity=".26" style="mix-blend-mode:screen;filter:blur(1.5px)"></rect>
      <text x="146" y="584.7" text-anchor="middle" font-size="11" font-weight="500" letter-spacing=".9" fill="#f1f3f6">${whole.padStart(4, "0")}<tspan fill="#ff7468">${litres}</tspan></text>
      <text x="146" y="599" text-anchor="middle" font-size="8.5" font-weight="500" fill="#33373d">m³</text>
      <path d="M146 603.3L147.3 607.2 151.4 606.4 148.6 609.5 151.4 612.6 147.3 611.8 146 615.7 144.7 611.8 140.6 612.6 143.4 609.5 140.6 606.4 144.7 607.2Z" fill="#c8352b"></path>`;
  }

  private sentence(m: Model, t: T, f: Format): string {
    if (m.state === "outage") return active(m.pv) && active(m.battery) && m.battery < 0 ? t("s_outage_both") : t("s_outage");
    if (m.state === "fault" && m.house === null) return t("s_fault");
    if (m.grid === undefined && m.pv === undefined) return t("s_none");
    if (active(m.grid)) return m.grid > 0 ? t("s_import", f.p(m.grid)) : t(active(m.pv) ? "s_export" : "s_export_only", f.p(m.grid));
    const main = [...m.houseFrom].sort((a, b) => b.share - a.share)[0]?.source;
    return main === "battery" ? t("s_battery") : main === "pv" ? t("s_sun") : t("s_balanced");
  }

  private stateText(m: Model, t: T): string {
    return m.state === "outage" ? t("outage") : m.faults > 1 ? t("faults", String(m.faults)) : m.faults ? t("fault") : t("ok");
  }

  private texts(m: Model, t: T, f: Format) {
    const names = { pv: t("solar"), battery: t("battery"), grid: t("grid") };
    const reserve = m.reserve === undefined ? "" : m.reserve === null ? t("reserve_unknown") : m.reserve < 0.1 ? t("no_reserve") : t("reserve", f.n(m.reserve, m.reserve < 10 ? 1 : 0));
    const hp = m.heatPump;
    const modes = { heating: t("heating"), hot_water: t("hot_water"), running: t("running"), off: t("standby"), fault: t("fault") };
    return {
      grid: m.gridDown ? "" : active(m.grid) ? (m.grid > 0 ? t("import") : t("export")) : "",
      battery: m.battery === null && m.soc === null ? t("no_values") : active(m.battery) ? t(m.battery > 0 ? "charging" : "discharging", f.p(m.battery)) : m.battery === undefined ? "" : t("idle"),
      atMin: typeof m.soc === "number" && m.minSoc > 0 && m.soc <= m.minSoc,
      house: m.house === null ? t("incomplete") : m.houseFrom.length ? `${t("from")} ${m.houseFrom.map((x) => names[x.source] + (m.houseFrom.length > 1 ? ` ${f.pct(x.share)}` : "")).join(", ")}` : "",
      reserve,
      noReserve: typeof m.reserve === "number" && m.reserve < 0.1,
      mode: hp.defrost && hp.mode && hp.mode !== "off" && hp.mode !== "fault" ? t("defrost") : hp.mode ? modes[hp.mode] : "",
    };
  }

  private renderLabels(m: Model, t: T, f: Format): TemplateResult {
    const x = this.texts(m, t, f);
    const hp = m.heatPump;
    const big = (v: Value, color: string, size = 38) => {
      const [n, u] = f.w(v);
      return html`<div class="value" style="font-size:${size}px;${active(v) ? `color:var(--${color})` : ""}">${n}<small> ${u}</small></div>`;
    };
    const deg = (v: Value, d = 1) => `${f.n(v, d)} °C`;
    const source = active(m.pv) ? "solar" : "battery";
    const inverterState = m.inverterFault ? html`<b class="bad">${m.pv === null ? t("no_values") : t("fault")}</b>` : m.gridDown ? t("island") : active(m.inverter) ? t("on_grid") : t("ready");
    // Today's values stand next to the device they belong to.
    const td = this.config!.show_today === false ? {} : m.today;
    const kwh = (v: number) => `${f.n(v, 1)} kWh`;
    const meter: Array<[string, string]> = [];
    if (td.imported !== undefined) meter.push([t("import"), kwh(td.imported)]);
    if (td.cost !== undefined) meter.push([t("cost"), `${f.n(td.cost, 2)} ${this.config!.currency ?? "€"}`]);
    if (td.exported !== undefined) meter.push([t("export"), kwh(td.exported)]);
    const rows: Array<{ name: string; power: Value; entity?: string }> = [...m.consumers];
    if (m.others) rows.push({ name: t("others", String(m.others.count)), power: m.others.power });
    if (m.unmeasured !== undefined && (m.consumers.length || m.heatPump.power !== undefined)) rows.push({ name: t("unmeasured"), power: m.unmeasured });

    return html`
      <div class="top">
        <h2>${this.config!.title ?? t("title")}</h2><p>${this.sentence(m, t, f)}</p>
        <div class="state" style="--c:var(--${m.state === "ok" ? "export" : "bad"})"><i></i>${this.stateText(m, t)}</div>
      </div>
      ${m.pv === undefined ? nothing : html`<div class="label" style="left:24px;bottom:${900 - 150}px">
        <div class="name">${t("solar")}</div>${big(m.pv, "solar")}
        ${m.strings.length ? html`<div class="sub">${m.strings.map((s, i) => html`${i ? ", " : ""}${t("string")} ${i + 1} <b>${f.p(s)}</b>`)}</div>` : nothing}</div>`}
      ${td.solar === undefined ? nothing : html`<div class="label day" style="left:24px;top:368px"><span>${t("today")} <b>${kwh(td.solar)}</b></span>${td.selfUse === undefined ? nothing : html`<span>${t("self_use")} <b>${f.pct(td.selfUse)}</b></span>`}</div>`}
      ${m.inverter === undefined ? nothing : html`<div class="label" style="left:508px;bottom:${900 - 179}px">
        <div class="name">${t("inverter")}</div>${big(m.inverter, source)}
        <div class="sub">${inverterState}${m.inverterTemp === undefined ? "" : `, ${deg(m.inverterTemp, 0)}`}</div></div>`}
      ${m.gridDown === undefined && !x.reserve ? nothing : html`<div class="label" style="left:932px;bottom:${900 - 179}px">
        <div class="name">${t("backup")}</div>
        ${m.gridDown === undefined ? nothing : html`<div class="value ${m.gridDown ? "bad" : ""}" style="font-size:25px;line-height:1.62;letter-spacing:-.01em">${m.gridDown === null ? t("unknown") : m.gridDown ? t("grid_cut") : t("grid_ok")}</div>`}
        <div class="sub ${x.noReserve ? "bad" : ""}">${x.reserve}</div></div>`}
      ${m.grid === undefined ? nothing : html`<div class="label" style="left:1337px;bottom:${900 - 157}px">
        <div class="name">${t("grid")}${x.grid ? `, ${x.grid}` : ""}</div>
        ${m.gridDown ? html`<div class="value bad">${t("no_grid")}</div>` : big(m.grid, (m.grid ?? 0) < 0 ? "export" : "import")}
        <div class="sub">${(m.grid ?? 0) < 0 && typeof m.gridLimit === "number" ? `${t("limit")} ${f.p(m.gridLimit)}` : html`&nbsp;`}</div></div>`}
      ${meter.length ? html`<div class="label meter"><div class="name">${t("today")}</div>${meter.map(([k, v]) => html`<div>${k}<b>${v}</b></div>`)}</div>` : nothing}
      ${m.outdoor === undefined ? nothing : html`<div class="label" style="left:1448px;top:530px"><div class="name">${t("outdoor")}</div><div class="mid">${deg(m.outdoor)}</div></div>`}
      ${m.soc === undefined && m.battery === undefined ? nothing : html`<div class="label right" style="right:1112px;top:566px">
        <div class="name">${t("battery")}</div>
        <div class="value" style="font-size:56px;${active(m.battery) ? "color:var(--battery)" : ""}">${f.n(m.soc)}<small> %</small></div>
        <div class="sub">${x.battery}<br />${x.atMin ? html`<b class="bad">${t("at_min")}</b>` : typeof m.usable === "number" ? t("usable", f.n(m.usable, 1), f.n(m.capacity)) : ""}</div></div>`}
      ${m.water ? html`<div class="label" style="left:24px;top:436px">
        <div class="name">${t("water_today")}</div>
        <div class="value" style=${m.water.today ? "color:var(--water)" : ""}>${f.n(m.water.today)}<small> ${t("litres")}</small></div>
        <div class="sub">${m.water.meter === null ? html`<b class="bad">${t("meter_lost")}</b>` : typeof m.water.cost === "number" ? `${f.n(m.water.cost, 2)} ${this.config!.currency ?? "€"}` : nothing}</div></div>` : nothing}
      ${m.house === undefined ? nothing : html`<div class="label right" style="right:694px;bottom:${900 - 500}px">
        <div class="name">${t("house")}</div>${big(m.house, "load", 46)}<div class="sub">${x.house}${td.autarky === undefined ? nothing : html`<br />${t("autarky_today")} <b>${f.pct(td.autarky)}</b>`}</div></div>`}
      ${rows.length ? html`<div class="consumers">${rows.map((r) => html`<button class=${active(r.power) ? "" : "idle"} ?disabled=${!r.entity} @click=${() => this.more(r.entity)}><span>${r.name}</span><b>${f.p(r.power)}</b></button>`)}</div>` : nothing}
      ${m.wallbox === undefined ? nothing : html`<div class="label" style="left:1018px;top:672px"><div class="name">${t("wallbox")}</div><div class="sub"><b class=${m.charger.state === "fault" ? "bad" : ""}>${this.chargerText(m, t, f)}</b>${m.charger.car && typeof m.charger.soc === "number" ? html`<br />${t("car")} <b>${f.pct(m.charger.soc / 100)}</b>` : nothing}</div></div>`}
      ${hp.power === undefined && hp.mode === undefined ? nothing : html`<div class="label right" style="right:192px;top:414px">
        <div class="name">${t("heat_pump")}</div>
        ${hp.mode === "off" ? html`<div class="value">${t("off")}</div><div class="sub">${typeof hp.power === "number" ? `${f.p(hp.power)} ` : ""}${t("standby")}</div>`
          : html`${big(hp.power, "heat")}<div class="sub">${hp.mode === "fault" ? html`<b class="bad">${t("fault")}</b>` : html`${hp.heat === undefined ? "" : html`<b>${f.p(hp.heat)}</b> ${t("heat")}`}<br />${[hp.cop === undefined ? "" : `COP ${f.n(hp.cop, 1)}`, x.mode].filter(Boolean).join(", ")}`}</div>`}</div>`}
      <div class="ink">
        ${hp.heating === undefined ? html`<div></div>` : html`<div class=${hp.mode === "heating" ? "on" : ""}>${t("circuit")}<b>${deg(hp.heating)}</b>${hp.mode === "heating" ? html`<i>${t("being_heated")}</i>` : nothing}</div>`}
        ${hp.water === undefined ? nothing : html`<div class=${hp.mode === "hot_water" ? "on" : ""}>${t("water")}<b>${deg(hp.water)}</b>${hp.mode === "hot_water" && typeof hp.target === "number" ? html`<i>${t("up_to", deg(hp.target, 0))}</i>` : nothing}</div>`}
      </div>`;
  }

  private chargerText(m: Model, t: T, f: Format): string {
    const s = m.charger.state;
    return s === "charging" ? f.p(m.wallbox) : s === "fault" ? t("fault") : s === "lost" ? "–" : s === "done" ? t("short_done") : s === "plugged" ? t("plugged") : t(m.charger.plugKnown ? "free" : "ready");
  }

  private entities(): Record<AreaName, string | undefined> {
    const c = this.config!;
    const s = this.sources;
    return {
      solar: c.solar_power || s.solarPower[0],
      inverter: c.inverter_power || c.inverter_alarm || c.inverter_temperature,
      battery: c.battery_soc || s.batterySoc || c.battery_power || s.batteryPower,
      backup: c.backup_status,
      grid: c.grid_power || s.gridPower,
      house: c.house_power,
      wallbox: c.wallbox_power,
      heat_pump: c.heat_pump_power || c.heat_pump_mode,
      water: c.hot_water_temperature || c.heating_temperature,
      water_meter: this.hass!.states[this.waterId() ?? ""] && this.waterId(),
    };
  }

  private renderAreas(t: T): TemplateResult {
    const names: Record<AreaName, string> = { solar: t("solar"), inverter: t("inverter"), battery: t("battery"), backup: t("backup"), grid: t("grid"), house: t("house"), wallbox: t("wallbox"), heat_pump: t("heat_pump"), water: t("water"), water_meter: t("water_today") };
    const ids = this.entities();
    return html`${(Object.keys(AREAS) as AreaName[]).filter((a) => ids[a]).map((a) => {
      const [x, y, w, h] = AREAS[a];
      return html`<button class="area" data-area=${a} aria-label=${names[a]} style="left:${x}px;top:${y}px;width:${w}px;height:${h}px" @click=${() => this.open(a)}></button>`;
    })}`;
  }

  private renderRows(m: Model, t: T, f: Format): TemplateResult {
    const x = this.texts(m, t, f);
    const ids = this.entities();
    const hp = m.heatPump;
    const rows: Array<[string, string, string, AreaName]> = [];
    const add = (name: string, sub: string, v: Value, area: AreaName, text?: string) => v !== undefined && rows.push([name, sub, text ?? f.p(v), area]);
    add(t("solar"), "", m.pv, "solar");
    add(t("battery"), x.battery, m.soc, "battery", `${f.n(m.soc)} %`);
    add(t("grid"), x.grid, m.grid, "grid", m.gridDown ? t("no_grid") : undefined);
    add(t("house"), x.house, m.house, "house");
    add(t("heat_pump"), x.mode, hp.power, "heat_pump");
    add(t("water"), "", hp.water, "water", `${f.n(hp.water, 1)} °C`);
    add(t("wallbox"), m.wallbox === undefined || m.charger.state === "charging" ? "" : this.chargerText(m, t, f), m.wallbox, "wallbox");
    if (m.water) add(t("water_today"), m.water.meter === null ? t("meter_lost") : "", m.water.today, "water_meter", `${f.n(m.water.today)} l`);
    if (x.reserve) rows.push([t("backup"), "", x.reserve, "backup"]);
    return html`<div class="rows">
      <header><h2>${this.config!.title ?? t("title")}</h2><div class="state" style="--c:var(--${m.state === "ok" ? "export" : "bad"})"><i></i>${this.stateText(m, t)}</div></header>
      <p>${this.sentence(m, t, f)}</p>
      ${rows.map(([name, sub, value, area]) => html`<button ?disabled=${!ids[area]} @click=${() => this.open(area)}><span>${name}${sub ? html`<small>${sub}</small>` : nothing}</span><b>${value}</b></button>`)}
    </div>`;
  }

  /** Is there anything to show in this detail view? */
  private detailOf(view: View): boolean {
    const c = this.config;
    return view === "wallbox" ? !!c?.wallbox_power : view === "heat_pump" && !!(c?.heat_pump_power || c?.heat_pump_mode);
  }

  private open(area: AreaName): void {
    const view: View = area === "wallbox" ? "wallbox" : area === "heat_pump" || area === "water" ? "heat_pump" : "wall";
    if (this.detailOf(view)) {
      this.opener = area;
      void this.show(view);
    } else this.more(this.entities()[area]);
  }

  /** Changes the view and moves the keyboard focus along. */
  private async show(view: View): Promise<void> {
    this.view = view;
    await this.updateComplete;
    const target = view === "wall" ? `.area[data-area="${this.opener}"]` : this.narrow ? ".rows .back" : ".back";
    this.renderRoot.querySelector<HTMLElement>(target)?.focus({ preventScroll: true });
  }

  private more(entityId?: string): void {
    if (entityId) fireEvent(this, "hass-more-info", { entityId });
  }
}
