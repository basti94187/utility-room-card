import { readFileSync } from "node:fs";
import resolve from "@rollup/plugin-node-resolve";
import replace from "@rollup/plugin-replace";
import terser from "@rollup/plugin-terser";
import typescript from "@rollup/plugin-typescript";

const pkg = JSON.parse(readFileSync("./package.json", "utf8"));
const dev = process.env.ROLLUP_WATCH === "true";

/** Bilder als data-URI einbetten: Die Karte bleibt eine einzige Datei. */
const images = {
  name: "images",
  load(id) {
    const type = /\.(jpg|png)$/.exec(id)?.[1];
    if (!type) return null;
    const mime = type === "jpg" ? "image/jpeg" : "image/png";
    return `export default ${JSON.stringify(`data:${mime};base64,${readFileSync(id).toString("base64")}`)};`;
  },
};

export default {
  input: "src/index.ts",
  output: { file: "dist/utility-room-card.js", format: "es", sourcemap: dev },
  plugins: [
    images,
    replace({ preventAssignment: true, values: { __VERSION__: JSON.stringify(pkg.version) } }),
    resolve(),
    typescript({ include: ["src/**/*.ts"] }),
    !dev && terser({ format: { comments: false, ascii_only: true } }),
  ],
};
