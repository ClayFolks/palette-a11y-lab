// Made by Farbod Yekta.
import { ROLES, HARMONIES, parseHex, generate, scale, pairs, suggest, simulate, confusions, contrast, readableOn, exportTokens, toHash, fromHash, toOklch, fromOklch } from "./core.js";

const $ = (id) => document.getElementById(id);
const el = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props || {}); n.append(...kids); return n; };
const KEY = "palette-a11y-lab";
let data, vision, palette, format = "css";
const locked = new Set(), history = [], strips = {};

// ---------- ClayFolks Pro gate ----------
let pro = null;
const FREE_STARTERS = ["harbor", "orchard"];
function isPro() { return Boolean(pro && pro.isUnlocked()); }
function needPro(name) { return pro ? pro.requirePro(name) : false; }
function applyProGating() {
  const G = window.ClayFolksGate;
  if (!G) return;
  const lk = !isPro();
  const blocks = [
    [document.querySelector("section.vision"), "Color Vision Simulation", "See your palette through protanopia, deuteranopia, tritanopia and monochromacy, and which colors look alike, with Pro."],
    [document.querySelector("section.preview"), "Real-Screen Preview", "Preview the palette in a real UI mock, as different color-vision types, and in a dark version, with Pro."],
    [document.querySelector("section.scales"), "Shade Scales", "Generate and copy 50-900 shade scales for primary, secondary and accent with Pro."],
    [document.querySelector("section.export"), "Export CSS Variables & JSON Tokens", "Copy or download CSS variables and JSON design tokens, and share palette links, with Pro."],
  ];
  for (const [host, title, text] of blocks) {
    if (!host) continue;
    if (lk) G.overlay(host, title, text); else G.removeOverlay(host);
  }
  G.markTab($("fixAll"), lk);
  for (const o of $("starter").options) {
    const l = lk && o.value && !FREE_STARTERS.includes(o.value);
    o.disabled = Boolean(l);
    const baseName = o.dataset.base || (o.dataset.base = o.textContent.replace(/ 🔒 Pro$/, ""));
    o.textContent = baseName + (l ? " 🔒 Pro" : "");
  }
}

function setPalette(next, remember = true) {
  if (remember && palette && toHash(next) !== toHash(palette)) { history.push(palette); if (history.length > 50) history.shift(); }
  palette = { ...next };
  render();
}

function buildStrips() {
  for (const role of data.roles) {
    const hex = el("input", { type: "text", maxLength: 7, spellcheck: false, autocomplete: "off", ariaLabel: role.label + " hex color" });
    const pick = el("input", { type: "color", ariaLabel: "Pick " + role.label + " color" });
    const lock = el("button", { type: "button", textContent: "Lock", ariaLabel: "Lock " + role.label });
    lock.setAttribute("aria-pressed", "false");
    hex.onchange = () => { const v = parseHex(hex.value); if (v) setPalette({ ...palette, [role.id]: v }); else { hex.value = palette[role.id]; note("Use a hex color such as #0b6e69."); } };
    pick.oninput = () => setPalette({ ...palette, [role.id]: pick.value }, false);
    pick.onpointerdown = () => { history.push(palette); };
    lock.onclick = () => { locked.has(role.id) ? locked.delete(role.id) : locked.add(role.id); render(); };
    const node = el("div", { className: "strip" }, el("div", { className: "role", textContent: role.label }), el("div", { className: "use", textContent: role.use }), hex, el("div", { className: "row" }, el("span", { className: "pick" }, "Edit", pick), lock));
    strips[role.id] = { node, hex, pick, lock };
    $("strips").append(node);
  }
}

function fixPair(c, p) {
  // Change the color that carries the brand role, never the shared ink or paper.
  const move = ["ink", "paper"].includes(c.role) ? c.on : c.role;
  const other = move === c.role ? c.bg : c.fg;
  const next = suggest(p[move], other, c.need);
  return next ? { ...p, [move]: next } : null;
}
function fixAll() {
  if (!isPro()) { needPro("Fix failing colors"); return; }
  let p = { ...palette };
  if (contrast(p.ink, p.paper) < 7) { const ink = suggest(p.ink, p.paper, 7); if (ink) p.ink = ink; }
  for (let pass = 0; pass < 6; pass++) {
    const bad = pairs(p).find((c) => !c.pass);
    if (!bad) break;
    const next = fixPair(bad, p);
    if (!next) break;
    p = next;
  }
  setPalette(p);
}

function render() {
  for (const role of ROLES) {
    const { node, hex, pick, lock } = strips[role], v = palette[role], on = readableOn(v);
    node.style.cssText = "background:" + v + ";color:" + on + ";--on:" + on + ";--self:" + v;
    if (document.activeElement !== hex) hex.value = v;
    pick.value = v;
    lock.setAttribute("aria-pressed", locked.has(role)); lock.textContent = locked.has(role) ? "Locked" : "Lock";
  }
  const checks = pairs(palette), failing = checks.filter((c) => !c.pass).length;
  $("score").textContent = failing ? failing + " of " + checks.length + " pairings fail AA" : "All " + checks.length + " pairings pass AA";
  $("score").className = failing ? "fail" : "pass";
  $("fixAll").hidden = !failing;
  $("checks").replaceChildren(...checks.map((c) => {
    const s = el("span", { className: "sample", textContent: "Quick brown fox 123" }); s.style.background = c.bg; s.style.color = c.fg;
    const mark = (ok, must) => el("td", { className: ok ? "pass" : must ? "fail" : "miss", textContent: ok ? "Pass" : must ? "Fail" : "No" });
    const last = el("td");
    if (!c.pass) { const b = el("button", { type: "button", textContent: "Fix", ariaLabel: "Fix " + c.name }); b.onclick = () => { if (!isPro()) { needPro("Fix failing colors"); return; } const p = fixPair(c, palette); if (p) setPalette(p); else note("No lightness change can fix that pair."); }; last.append(b); }
    const outline = c.need === 3;
    if (outline) { s.style.color = palette.ink; s.style.border = "2px solid " + c.fg; s.textContent = "you@example.com"; }
    return el("tr", {}, el("th", { scope: "row", textContent: c.name }), el("td", {}, s), el("td", { className: "ratio", textContent: c.shown + ":1" }), outline ? el("td", { className: c.ui ? "pass" : "fail", textContent: (c.ui ? "Pass" : "Fail") + " (needs 3:1)" }) : mark(c.aa, true), outline ? el("td", { textContent: "n/a" }) : mark(c.aaa), outline ? el("td", { textContent: "n/a" }) : mark(c.aaLarge), last);
  }));

  $("vision").replaceChildren(...vision.types.map((t) => {
    const chips = el("div", { className: "chips", ariaHidden: "true" }, ...ROLES.map((r) => { const i = el("i"); i.style.background = simulate(palette[r], t.matrix); return i; }));
    const mix = confusions(palette, t.matrix);
    return el("div", {}, el("h3", { textContent: t.label }), el("p", { className: "d", textContent: t.detail }), chips,
      el("p", { className: mix.length ? "fail" : "pass", textContent: mix.length ? mix.map((m) => m.a + " and " + m.b).join(", ").replace(/^./, (c) => c.toUpperCase()) + " look alike. Add labels or icons." : "Primary, secondary and accent stay distinct." }));
  }));

  renderMock();
  $("scales").replaceChildren(...["primary", "secondary", "accent"].map((r) => el("div", { className: "scale" }, el("b", { textContent: r[0].toUpperCase() + r.slice(1) }), ...Object.entries(scale(palette[r])).map(([k, v]) => {
    const b = el("button", { type: "button", textContent: k, title: v, ariaLabel: "Copy " + r + " " + k + ", " + v }); b.style.cssText = "background:" + v + ";color:" + readableOn(v) + ";--c:" + v; b.onclick = () => copy(v, v + " copied."); return b;
  }))));
  $("code").textContent = exportTokens(palette, format);
  $("undo").disabled = !history.length;
  applyProGating();
  $("starter").value = (data.palettes.find((p) => p.colors.join() === ROLES.map((r) => palette[r]).join()) || { id: "" }).id;
  try { window.history.replaceState(null, "", "#" + toHash(palette)); localStorage.setItem(KEY, toHash(palette)); } catch { /* storage can be blocked */ }
}

function renderMock() {
  const type = vision.types.find((t) => t.id === $("viewAs").value);
  const see = (v) => (type ? simulate(v, type.matrix) : v);
  const dark = $("darkMode").checked;
  const bg = dark ? fromOklch({ ...toOklch(palette.ink), l: Math.min(0.22, toOklch(palette.ink).l) }) : palette.paper;
  const fg = dark ? fromOklch({ ...toOklch(palette.paper), l: 0.95 }) : palette.ink;
  const lift = (v) => (dark ? suggest(v, bg, 4.5) || v : v);
  const [p, s, ac, nav] = [lift(palette.primary), lift(palette.secondary), palette.accent, dark ? scale(palette.primary)[800] : palette.ink];
  const vars = { bg, fg, p, s, ac, nav, navfg: readableOn(nav), onp: readableOn(p), ons: readableOn(s), onac: readableOn(ac) };
  for (const [k, v] of Object.entries(vars)) $("mock").style.setProperty("--" + k, see(v));
}

function shuffle() {
  const keep = Object.fromEntries([...locked].map((r) => [r, palette[r]]));
  setPalette(generate({ harmony: $("harmony").value, locked: keep }));
}
const note = (t) => { $("note").textContent = t; clearTimeout(note.t); note.t = setTimeout(() => { $("note").textContent = ""; }, 4000); };
async function copy(text, done) { try { await navigator.clipboard.writeText(text); note(done); } catch { note("Your browser blocked copying."); } }

async function start() {
  try { [data, vision] = await Promise.all(["data/palettes.json", "data/vision.json"].map((u) => fetch(u).then((r) => { if (!r.ok) throw new Error(u); return r.json(); }))); }
  catch { document.querySelector("main").replaceChildren(el("p", { textContent: "The app data did not load. Open this page from a web server (npm start) and reload." })); return; }
  $("harmony").append(...Object.entries(HARMONIES).map(([value, textContent]) => el("option", { value, textContent }))); $("harmony").value = "split";
  $("starter").append(el("option", { value: "", textContent: "Custom" }), ...data.palettes.map((p) => el("option", { value: p.id, textContent: p.name })));
  $("viewAs").append(el("option", { value: "", textContent: "Typical vision" }), ...vision.types.map((t) => el("option", { value: t.id, textContent: t.label })));
  if (window.ClayFolksPro && window.ClayFolksProConfig) {
    const cfg = window.ClayFolksProConfig;
    pro = window.ClayFolksPro.init({
      app: cfg.slug, buyBundleUrl: cfg.buyBundleUrl, buyAllUrl: cfg.buyAllUrl,
      mount: "header.bar", freeLabel: "Free Mode",
      onChange: () => { if (palette) render(); applyProGating(); },
    });
  }
  buildStrips();
  const asPalette = (p) => Object.fromEntries(ROLES.map((r, i) => [r, p.colors[i]]));
  $("starter").onchange = (e) => {
    const p = data.palettes.find((x) => x.id === e.target.value);
    if (p && !isPro() && !FREE_STARTERS.includes(p.id)) { needPro("The " + p.name + " starter palette"); e.target.value = ""; return; }
    if (p) setPalette(asPalette(p));
  };
  $("harmony").onchange = shuffle; $("shuffle").onclick = shuffle; $("fixAll").onclick = fixAll;
  $("undo").onclick = () => { const p = history.pop(); if (p) setPalette(p, false); };
  $("viewAs").onchange = $("darkMode").onchange = renderMock;
  document.querySelector(".mock-link").onclick = (e) => e.preventDefault();
  for (const b of document.querySelectorAll("[data-format]")) b.onclick = () => { format = b.dataset.format; document.querySelectorAll("[data-format]").forEach((x) => x.setAttribute("aria-pressed", x === b)); $("code").textContent = exportTokens(palette, format); };
  $("copyCode").onclick = () => copy($("code").textContent, "Copied.");
  $("share").onclick = () => copy(location.href, "Link copied.");
  $("download").onclick = () => {
    const isJson = format === "json";
    const a = el("a", { href: URL.createObjectURL(new Blob([$("code").textContent + "\n"], { type: isJson ? "application/json" : "text/css" })), download: isJson ? "tokens.json" : "palette.css" });
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  addEventListener("keydown", (e) => { if (e.code === "Space" && (e.target === document.body)) { e.preventDefault(); shuffle(); } });
  addEventListener("hashchange", () => { const p = fromHash(location.hash); if (p) setPalette(p); });
  let stored = null; try { stored = localStorage.getItem(KEY); } catch { /* storage can be blocked */ }
  setPalette(fromHash(location.hash) || fromHash(stored) || asPalette(data.palettes[0]));
}
start();
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
