// Made by Farbod Yekta.
// Palette A11y Lab color engine: OKLCH palettes, WCAG 2.2 contrast, color-vision simulation, token export.

export const ROLES = ["ink", "primary", "secondary", "accent", "paper"];
export const HARMONIES = { complement: "Complementary", split: "Split complementary", triad: "Triad", analogous: "Analogous", mono: "Single hue" };
const OFFSETS = { complement: [180, 180], split: [150, 210], triad: [120, 240], analogous: [35, -35], mono: [0, 0] };
export const STEPS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];
const LIGHT = [0.97, 0.93, 0.87, 0.79, 0.7, 0.61, 0.52, 0.43, 0.34, 0.25];

export function parseHex(value) {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(String(value).trim());
  if (!m) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join("") : m[1];
  return "#" + h.toLowerCase();
}
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055);
const clamp = (n, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));
const hexOf = (linear) => "#" + linear.map((c) => Math.round(clamp(toGamma(clamp(c))) * 255).toString(16).padStart(2, "0")).join("");

export function luminance(hex) {
  const [r, g, b] = rgb(hex).map(toLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
// Thresholds compare the exact ratio. Display values are cut, not rounded up, so 4.499 never reads as 4.5.
export function grade(ratio) {
  return { ratio, shown: (Math.floor(ratio * 100) / 100).toFixed(2), aa: ratio >= 4.5, aaa: ratio >= 7, aaLarge: ratio >= 3, aaaLarge: ratio >= 4.5, ui: ratio >= 3 };
}
export const readableOn = (bg) => (contrast("#ffffff", bg) >= contrast("#000000", bg) ? "#ffffff" : "#000000");

function linearToLab([r, g, b]) {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
}
function labToLinear([L, a, b]) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s];
}
export function toOklch(hex) {
  const [l, a, b] = linearToLab(rgb(hex).map(toLinear));
  return { l, c: Math.hypot(a, b), h: ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360 };
}
// Lowers chroma until the color fits sRGB, which keeps lightness and hue steady.
export function fromOklch({ l, c, h }) {
  const t = (h * Math.PI) / 180;
  const at = (k) => labToLinear([l, k * Math.cos(t), k * Math.sin(t)]);
  const fits = (v) => v.every((x) => x >= -0.0005 && x <= 1.0005);
  if (fits(at(c))) return hexOf(at(c));
  let lo = 0, hi = c;
  for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (fits(at(mid))) lo = mid; else hi = mid; }
  return hexOf(at(lo));
}
export function difference(a, b) {
  const [x, y] = [a, b].map((h) => linearToLab(rgb(h).map(toLinear)));
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}

// random is injectable so tests and the API can repeat a result.
export function generate({ hue, harmony = "split", locked = {}, random = Math.random } = {}) {
  const lockedPrimary = locked.primary && toOklch(locked.primary);
  const h = Number.isFinite(hue) ? ((hue % 360) + 360) % 360 : lockedPrimary && lockedPrimary.c > 0.02 ? lockedPrimary.h : random() * 360;
  const [o1, o2] = OFFSETS[harmony] || OFFSETS.split;
  const vary = (mid, spread) => mid + (random() - 0.5) * spread;
  const out = {
    ink: fromOklch({ l: vary(0.24, 0.05), c: vary(0.03, 0.02), h }),
    primary: fromOklch({ l: vary(0.48, 0.05), c: vary(0.15, 0.08), h }),
    secondary: fromOklch({ l: vary(harmony === "mono" ? 0.36 : 0.45, 0.05), c: vary(0.12, 0.07), h: h + o1 }),
    accent: fromOklch({ l: vary(0.82, 0.07), c: vary(0.14, 0.07), h: h + o2 }),
    paper: fromOklch({ l: vary(0.975, 0.015), c: vary(0.01, 0.01), h }),
  };
  for (const role of ROLES) if (parseHex(locked[role] || "")) out[role] = parseHex(locked[role]);
  return out;
}

export function scale(hex) {
  const { c, h } = toOklch(hex);
  return Object.fromEntries(STEPS.map((step, i) => [step, fromOklch({ l: LIGHT[i], c: c * (i < 2 ? 0.35 : i > 7 ? 0.75 : 1), h })]));
}

// Smallest lightness change that reaches the target ratio on the given background, or null.
export function suggest(fg, bg, target = 4.5) {
  if (contrast(fg, bg) >= target) return fg;
  const from = toOklch(fg);
  for (let d = 0.005; d <= 1; d += 0.005) {
    for (const l of [from.l - d, from.l + d]) {
      if (l < 0 || l > 1) continue;
      const hex = fromOklch({ ...from, l });
      if (contrast(hex, bg) >= target) return hex;
    }
  }
  return null;
}

export function simulate(hex, matrix) {
  const [r, g, b] = rgb(hex).map(toLinear);
  return hexOf([0, 3, 6].map((i) => matrix[i] * r + matrix[i + 1] * g + matrix[i + 2] * b));
}

export function pairs(palette) {
  const list = [
    ["Body text", "ink", "paper", 4.5], ["Link text", "primary", "paper", 4.5], ["Secondary text", "secondary", "paper", 4.5],
    ["Primary button", null, "primary", 4.5], ["Secondary button", null, "secondary", 4.5], ["Badge text", null, "accent", 4.5],
    ["Accent on dark", "accent", "ink", 4.5], ["Input outline", "primary", "paper", 3],
  ];
  return list.map(([name, fg, bg, need]) => {
    const f = fg ? palette[fg] : contrast(palette.paper, palette[bg]) >= contrast(palette.ink, palette[bg]) ? palette.paper : palette.ink;
    const role = fg || (f === palette.paper ? "paper" : "ink");
    const g = grade(contrast(f, palette[bg]));
    return { name, role, on: bg, fg: f, bg: palette[bg], need, pass: g.ratio >= need, ...g };
  });
}

// Pairs of colors that were easy to tell apart but come close together in a simulation.
export function confusions(palette, matrix) {
  const out = [];
  const roles = ["primary", "secondary", "accent"];
  for (let i = 0; i < roles.length; i++) for (let j = i + 1; j < roles.length; j++) {
    const [a, b] = [palette[roles[i]], palette[roles[j]]];
    const after = difference(simulate(a, matrix), simulate(b, matrix));
    if (after < 0.1) out.push({ a: roles[i], b: roles[j], before: difference(a, b), after });
  }
  return out;
}

export function audit(palette, visionTypes) {
  const checks = pairs(palette);
  return { palette, checks, failing: checks.filter((c) => !c.pass).length, vision: visionTypes.map((v) => ({ id: v.id, label: v.label, colors: Object.fromEntries(ROLES.map((r) => [r, simulate(palette[r], v.matrix)])), confusions: confusions(palette, v.matrix) })) };
}

export function exportTokens(palette, format) {
  const scales = Object.fromEntries(["primary", "secondary", "accent"].map((r) => [r, scale(palette[r])]));
  if (format === "json") {
    const token = (v) => ({ $type: "color", $value: v });
    const color = Object.fromEntries(ROLES.map((r) => [r, token(palette[r])]));
    const steps = Object.fromEntries(Object.entries(scales).map(([r, s]) => [r, Object.fromEntries(Object.entries(s).map(([k, v]) => [k, token(v)]))]));
    return JSON.stringify({ color, scale: steps }, null, 2);
  }
  const lines = ROLES.map((r) => "--color-" + r + ": " + palette[r] + ";");
  for (const r of ["primary", "secondary", "accent"]) lines.push("--color-on-" + r + ": " + readableOn(palette[r]) + ";");
  for (const [r, s] of Object.entries(scales)) for (const [k, v] of Object.entries(s)) lines.push("--color-" + r + "-" + k + ": " + v + ";");
  return (format === "tailwind" ? "@theme" : ":root") + " {\n  " + lines.join("\n  ") + "\n}";
}

export const toHash = (p) => ROLES.map((r) => p[r].slice(1)).join("-");
export function fromHash(hash) {
  const parts = String(hash).replace(/^#/, "").split("-").map(parseHex);
  return parts.length === ROLES.length && parts.every(Boolean) ? Object.fromEntries(ROLES.map((r, i) => [r, parts[i]])) : null;
}
