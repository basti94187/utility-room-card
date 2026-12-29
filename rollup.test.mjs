import typescript from "@rollup/plugin-typescript";

export default {
  input: "tests/model.test.ts",
  external: [/^node:/],
  output: { file: "dist/test/model.test.js", format: "es" },
  plugins: [typescript({ tsconfig: "./tsconfig.test.json" })],
};
