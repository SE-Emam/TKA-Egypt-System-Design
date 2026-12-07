// Resolves the real Panda config (not a copy of its values) into concrete hex per mode.
import config from "../../panda.config.ts";

const tokens = config.theme.extend.tokens;
const semantic = config.theme.extend.semanticTokens;

function lookup(group, path) {
  let node = tokens[group];
  for (const part of path) node = node?.[part];
  if (!node || typeof node.value !== "string") throw new Error(`Unknown token ${group}.${path.join(".")}`);
  return node.value;
}

function resolveRef(ref, mode) {
  const match = /^\{(colors)\.(.+)\}$/.exec(ref);
  if (!match) throw new Error(`Not a token reference: ${ref}`);
  const path = match[2].split(".");
  if (semantic.colors[path[0]] && path.length === 1) return semanticColor(path[0], mode);
  return lookup("colors", path).toUpperCase();
}

/** Concrete #RRGGBB for a semantic colour token in "light" or "dark". */
export function semanticColor(name, mode) {
  const entry = semantic.colors[name];
  if (!entry) throw new Error(`Unknown semantic color token: ${name}`);
  const value = entry.value;
  const ref = typeof value === "string" ? value : mode === "dark" ? (value._dark ?? value.base) : value.base;
  return resolveRef(ref, mode);
}

export function paletteColor(name, shade) {
  return lookup("colors", [name, String(shade)]).toUpperCase();
}

export function luminance(hex) {
  const channels = hex.replace("#", "").match(/.{2}/g).map((v) => parseInt(v, 16) / 255);
  const linear = channels.map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export const darkCondition = config.conditions?.extend?.dark;
export const modes = ["light", "dark"];
export { config };
