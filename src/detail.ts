// Parts shared by the detail views.

import { html, type TemplateResult } from "lit";
import type { Format, T } from "./i18n";
import type { CardConfig } from "./types";

export interface DetailContext {
  config: CardConfig;
  t: T;
  f: Format;
  /** Opens the history of an entity */
  more: (entity?: string) => void;
  close: () => void;
}

export const back = (x: DetailContext) => html`<button class="back" aria-label=${x.t("back")} @click=${x.close}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z" fill="currentColor"></path></svg></button>`;

export const badge = (bad: boolean, text: string) => html`<div class="state" style="--c:var(--${bad ? "bad" : "export"})"><i></i>${text}</div>`;

export const value = (text: string, unit: string, style = "") => html`<span class="value" style=${style}>${text}<small> ${unit}</small></span>`;

/** A value that opens the history of its entity. `kind` = "label" places it on the stage, "" leaves it in the text flow. */
export function field(x: DetailContext, key: keyof CardConfig, style: string, name: unknown, body: unknown, kind = "label"): TemplateResult {
  const id = x.config[key];
  const inner = html`<span class="name">${name}</span>${body}`;
  return typeof id === "string" ? html`<button class="${kind} field" style=${style} @click=${() => x.more(id)}>${inner}</button>` : html`<div class=${kind} style=${style}>${inner}</div>`;
}

export type Row = [name: string, sub: string, value: string, key: keyof CardConfig];

export const rowList = (x: DetailContext, rows: Row[]) => rows.map(([name, sub, v, key]) => {
  const id = x.config[key];
  return html`<button ?disabled=${typeof id !== "string"} @click=${() => x.more(id as string)}><span>${name}${sub ? html`<small>${sub}</small>` : ""}</span><b>${v}</b></button>`;
});
