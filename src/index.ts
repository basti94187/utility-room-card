import { CARD_TAG } from "./utility-room-card";
import "./editor";

declare const __VERSION__: string;

window.customCards = window.customCards ?? [];
window.customCards.push({
  type: CARD_TAG,
  name: "Utility Room Card",
  description: "Your energy system as a live, rendered utility room: solar, inverter, battery, backup, grid, heat pump, wallbox with car and consumers.",
  preview: true,
  documentationURL: "https://github.com/basti94187/utility-room-card",
});

console.info(`%c UTILITY-ROOM-CARD %c ${__VERSION__} `, "background:#2b2d33;color:#ffd54f;font-weight:600", "");
