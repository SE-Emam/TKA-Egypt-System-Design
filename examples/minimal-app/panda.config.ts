// A product composes the system instead of copying it. Everything the system owns
// (strictTokens, the narrowed preset, the dark condition, staticCss for every recipe) comes
// across with the spread; the product only says where its own code lives.
import { defineConfig } from "@pandacss/dev";
import { tkaSystem } from "../../panda.config.ts";

export default defineConfig({
  ...tkaSystem,
  include: ["./src/**/*.{html,ts,tsx}"],
  outdir: "styled-system",
  clean: true,
});
