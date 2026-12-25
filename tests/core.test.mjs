// Made by Farbod Yekta.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ROLES, HARMONIES, parseHex, contrast, grade, toOklch, fromOklch, generate, suggest, simulate, pairs, exportTokens, toHash, fromHash } from "../web/core.js";

const vision = JSON.parse(readFileSync(new URL("../data/vision.json", import.meta.url))).types;

test("contrast matches WCAG reference values", () => {
  assert.equal(contrast("#000000", "#ffffff"), 21);
  assert.equal(contrast("#123456", "#123456"), 1);
  assert.equal(grade(contrast("#767676", "#ffffff")).shown, "4.54");
  assert.equal(grade(contrast("#777777", "#ffffff")).aa, false);
});
test("hex parsing", () => {
  assert.equal(parseHex("ABC"), "#aabbcc"); assert.equal(parseHex("#0B6E69"), "#0b6e69");
  for (const bad of ["", "#12", "red", "#12345g", null]) assert.equal(parseHex(bad), null);
});
test("OKLCH round trip", () => { for (const h of ["#0b6e69", "#f3b61f", "#ff0000", "#0000ff", "#ffffff", "#000000"]) assert.equal(fromOklch(toOklch(h)), h); });
test("generated palettes pass every AA check, across all harmonies and hues", () => {
  for (const harmony of Object.keys(HARMONIES)) for (let hue = 0; hue < 360; hue += 15) for (const r of [0, 0.5, 0.999]) {
    const p = generate({ harmony, hue, random: () => r });
    assert.deepEqual(pairs(p).filter((c) => !c.pass).map((c) => c.name + " " + c.shown), [], harmony + " " + hue + " " + r);
  }
});
test("locked colors survive a shuffle", () => assert.equal(generate({ locked: { primary: "#123456" } }).primary, "#123456"));
test("suggested color reaches the target", () => {
  for (const [fg, bg] of [["#6fb7d6", "#ffffff"], ["#444444", "#222222"], ["#ffe08a", "#ffffff"]]) assert.ok(contrast(suggest(fg, bg), bg) >= 4.5);
  assert.equal(suggest("#888888", "#777777", 7), null);
});
test("simulations keep black and white", () => { for (const v of vision) { assert.equal(simulate("#ffffff", v.matrix), "#ffffff"); assert.equal(simulate("#000000", v.matrix), "#000000"); } });
test("exports and share links", () => {
  const p = generate({ hue: 200, random: () => 0.5 });
  assert.equal(JSON.parse(exportTokens(p, "json")).color.primary.$value, p.primary);
  assert.match(exportTokens(p, "css"), /^:root \{/);
  assert.deepEqual(fromHash("#" + toHash(p)), p); assert.equal(fromHash("#nope"), null);
  assert.equal(ROLES.length, 5);
});
