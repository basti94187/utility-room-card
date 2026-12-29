// Moving light in the conduits and the turning fan, all drawn in one animation loop.
//
// One canvas instead of many animated SVG paths: cheaper on tablets, and a new value only changes the
// speed, so pulses never jump. The loop rests while the card is not visible.

import { STAGE_H, STAGE_W, type Clamp } from "./wall";

export interface LineState {
  /** W, sign = direction (positive = as drawn in LINES) */
  power: number;
  color: string;
  /** 0..1, for lines that should stay in the background */
  dim?: number;
  /** 1 = as thick as a conduit on the wall */
  width?: number;
}

interface Track {
  points: Float32Array;
  length: number;
  power: number;
  target: number;
  alpha: number;
  phase: number;
  rgb: string;
  dim: number;
  width: number;
}

const GAP = 100;
const TAIL = 56;
const STEP = 2;

const toRgb = (hex: string) => {
  const v = parseInt(hex.slice(1), 16);
  // pulses are nearly white with a hint of the line color
  return [v >> 16, (v >> 8) & 255, v & 255].map((c) => Math.round(255 - (255 - c) * 0.22)).join(",");
};

export class FlowAnimation {
  private tracks = new Map<string, Track>();
  private raf = 0;
  private last = 0;
  private visible = false;
  private scale = 1;
  private fanTarget = 0;
  private fanSpeed = 0;
  private fanAngle = 0;
  private readonly still = matchMedia("(prefers-reduced-motion: reduce)");

  constructor(readonly canvas: HTMLCanvasElement, lines: Record<string, string>, private clamps: Clamp[], private fan?: HTMLElement | null, private covers: [number, number, number, number][] = [], private stage = { w: STAGE_W, h: STAGE_H, unit: 1 }) {
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    for (const [name, d] of Object.entries(lines)) {
      path.setAttribute("d", d);
      const length = path.getTotalLength();
      const n = Math.floor(length / STEP) + 1;
      const points = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) {
        const p = path.getPointAtLength(i * STEP);
        points[i * 2] = p.x;
        points[i * 2 + 1] = p.y;
      }
      this.tracks.set(name, { points, length, power: 0, target: 0, alpha: 0, phase: 0, rgb: "255,255,255", dim: 1, width: 1 });
    }
  }

  update(lines: Partial<Record<string, LineState>>, fanSeconds: number): void {
    for (const [name, t] of this.tracks) {
      const l = lines[name];
      t.target = l?.power ?? 0;
      if (l) {
        t.rgb = toRgb(l.color);
        t.dim = l.dim ?? 1;
        t.width = l.width ?? 1;
        if (t.alpha < 0.02) t.power = t.target; // fresh start: no run-up from 0
      }
    }
    this.fanTarget = fanSeconds ? 360 / fanSeconds : 0;
    this.wake();
  }

  resize(scale: number): void {
    this.scale = Math.min(this.stage.unit < 1 ? 3 : 2, Math.max(0.2, scale * devicePixelRatio));
    const w = Math.round(this.stage.w * this.scale);
    const h = Math.round(this.stage.h * this.scale);
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.wake();
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    if (visible) this.wake();
    else this.stop();
  }

  stop(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private wake(): void {
    if (this.raf || !this.visible) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number): void => {
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    const active = this.draw(dt);
    this.raf = active ? requestAnimationFrame(this.frame) : 0;
  };

  /** Draws one frame. Returns false when nothing moves any more. */
  private draw(dt: number): boolean {
    const g = this.canvas.getContext("2d");
    if (!g) return false;
    const ease = 1 - Math.exp(-dt * 3);
    let active = false;
    g.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    g.clearRect(0, 0, this.stage.w, this.stage.h);
    const u = this.stage.unit;
    if (!this.still.matches) {
      g.lineCap = "butt";
      for (const t of this.tracks.values()) {
        const on = t.target !== 0;
        t.alpha += ((on ? 1 : 0) - t.alpha) * ease;
        if (on) t.power += (t.target - t.power) * ease;
        if (!on && t.alpha < 0.02) continue;
        active = true;
        const w = Math.abs(t.power);
        t.phase = (t.phase + (62 + Math.sqrt(w) * 1.5) * u * dt) % (GAP * u);
        this.pulses(g, t, t.power < 0, t.alpha * t.dim * Math.min(1, 0.7 + w / 5000));
      }
      for (const [x, y, vertical] of this.clamps) g.clearRect(x - (vertical ? 9 : 3) * u, y - (vertical ? 3 : 9) * u, (vertical ? 18 : 6) * u, (vertical ? 6 : 18) * u);
      for (const c of this.covers) g.clearRect(...c);
      this.fanSpeed += (this.fanTarget - this.fanSpeed) * (1 - Math.exp(-dt * 0.8)); // spins up and down gently
      if (this.fanTarget || this.fanSpeed > 1) {
        active = true;
        this.fanAngle = (this.fanAngle + this.fanSpeed * dt) % 360;
        if (this.fan) this.fan.style.transform = `rotate(${this.fanAngle.toFixed(2)}deg)`;
      }
    }
    return active;
  }

  private pulses(g: CanvasRenderingContext2D, t: Track, reverse: boolean, alpha: number): void {
    const n = t.points.length / 2;
    const at = (d: number) => {
      const i = Math.max(0, Math.min(n - 1, Math.round(d / STEP)));
      return reverse ? n - 1 - i : i;
    };
    const u = this.stage.unit;
    const tail = TAIL * u;
    for (let head = t.phase; head - tail < t.length; head += GAP * u) {
      const parts = 14;
      for (let k = 0; k < parts; k++) {
        const a = head - tail + (k * tail) / parts;
        const b = a + tail / parts + 0.6;
        if (b <= 0 || a >= t.length) continue;
        const f = (k + 1) / parts;
        const [from, to] = [at(Math.max(0, a)), at(Math.min(t.length, b))];
        if (from === to) continue;
        g.strokeStyle = `rgba(${t.rgb},${(alpha * f * f * 0.95).toFixed(3)})`;
        g.lineWidth = (5.4 - 2 * f) * t.width * u;
        g.beginPath();
        g.moveTo(t.points[from * 2], t.points[from * 2 + 1]);
        const dir = to > from ? 1 : -1;
        for (let i = from + dir; i !== to + dir; i += dir) g.lineTo(t.points[i * 2], t.points[i * 2 + 1]);
        g.stroke();
      }
    }
  }
}
