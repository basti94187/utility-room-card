// Baut die Prototypen zu eigenständigen HTML-Dateien (Bilder eingebettet): node prototypes/build.mjs
import fs from "node:fs";
import { fileURLToPath } from "node:url";

const root = new URL("..", import.meta.url);
const read = (p) => fs.readFileSync(new URL(p, root), "utf8");
const data = (p) => `data:image/${p.endsWith("png") ? "png" : "jpeg"};base64,` + fs.readFileSync(new URL(p, root)).toString("base64");
const src = (n) => read(`prototypes/src/${n}`);
const out = new URL("prototypes/dist/", root);
fs.mkdirSync(out, { recursive: true });

const pages = {
  "cards.html": { "/*ICONS*/{}": src("icons.json") },
  "wall.html": { "/*IMG*/": data("assets/wall.jpg"), "/*BASE*/": data("assets/wall-fan-grille.jpg"), "/*BLADE*/": data("assets/wall-fan-blades.png"), "/*CABLE*/": data("assets/wall-cable.jpg"), "/*WATER*/": data("assets/wall-water.jpg") },
  "phone.html": { "/*IMG*/": data("assets/phone.jpg"), "/*BASE*/": data("assets/phone-fan-grille.jpg"), "/*BLADE*/": data("assets/wall-fan-blades.png") },
  "wallbox.html": { "/*IMG*/": data("assets/wallbox.jpg"), "/*FREE*/": data("assets/wallbox-free.jpg") },
  "heat-pump.html": { "/*IMG*/": data("assets/heat-pump.jpg"), "/*BASE*/": data("assets/heat-pump-fan-grille.jpg"), "/*BLADE*/": data("assets/heat-pump-fan-blades.png") },
};
for (const [name, parts] of Object.entries(pages)) {
  let html = src(name);
  for (const [mark, text] of Object.entries({ "/*CSS*/": src("common.css"), "/*JS*/": src("common.js"), ...parts })) html = html.replace(mark, () => text);
  const left = html.match(/\/\*(CSS|JS|IMG|BASE|BLADE|CABLE|WATER|FREE|ICONS)\*\//);
  if (left) throw new Error(`${name}: ${left[0]} nicht ersetzt`);
  fs.writeFileSync(new URL(name, out), html);
  console.log(fileURLToPath(new URL(name, out)));
}
