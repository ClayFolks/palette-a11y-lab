// Made by Farbod Yekta.
// Palette A11y Lab REST API. Node 20+, no dependencies. Also serves the web app from web/.
import http from "node:http";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { ROLES, HARMONIES, parseHex, generate, audit, contrast, grade, suggest, exportTokens } from "../web/core.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const web = path.join(root, "web");
const json = async (name) => JSON.parse(await readFile(path.join(root, "data", name), "utf8"));
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png" };
const fail = (status, message) => Object.assign(new Error(message), { status });

const palettes = await json("palettes.json");
const vision = await json("vision.json");
const color = (value, name) => parseHex(value ?? "") || (() => { throw fail(400, name + " must be a hex color such as #0b6e69."); })();
const paletteFrom = (body) => Object.fromEntries(ROLES.map((r) => [r, color(body.palette?.[r], "palette." + r)]));

const routes = {
  "GET /api/health": () => ({ ok: true }),
  "GET /api/palettes": () => palettes,
  "GET /api/generate": (q) => {
    const harmony = q.get("harmony") || "split";
    if (!Object.hasOwn(HARMONIES, harmony)) throw fail(400, "harmony must be one of: " + Object.keys(HARMONIES).join(", "));
    const hue = q.has("hue") ? Number(q.get("hue")) : undefined;
    if (hue !== undefined && !Number.isFinite(hue)) throw fail(400, "hue must be a number.");
    return generate({ harmony, hue });
  },
  "GET /api/contrast": (q) => {
    const fg = color(q.get("fg"), "fg"), bg = color(q.get("bg"), "bg");
    return { fg, bg, ...grade(contrast(fg, bg)), suggestionAA: suggest(fg, bg, 4.5) };
  },
  "POST /api/audit": (body) => audit(paletteFrom(body), vision.types),
  "POST /api/tokens": (body) => {
    const format = body.format || "css";
    if (!["css", "json", "tailwind"].includes(format)) throw fail(400, "format must be css, json or tailwind.");
    return { format, output: exportTokens(paletteFrom(body), format) };
  },
};

async function readBody(req) {
  let text = "";
  for await (const chunk of req) {
    text += chunk;
    if (text.length > 100000) throw fail(413, "Request body is too large.");
  }
  let body;
  try { body = JSON.parse(text || "{}"); } catch { throw fail(400, "Body must be valid JSON."); }
  if (!body || typeof body !== "object" || Array.isArray(body)) throw fail(400, "Body must be a JSON object.");
  return body;
}

async function serveStatic(pathname, res) {
  let rel;
  try { rel = decodeURIComponent(pathname); } catch { throw fail(400, "Bad path."); }
  const file = path.join(web, rel.endsWith("/") ? rel + "index.html" : rel);
  if (!file.startsWith(web + path.sep)) throw fail(404, "Not found.");
  const body = await readFile(file).catch(() => { throw fail(404, "Not found."); });
  res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" }).end(body);
}

export const server = http.createServer(async (req, res) => {
  const send = (status, value) => res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(value));
  res.setHeader("Access-Control-Allow-Origin", "*");
  try {
    if (req.method === "OPTIONS") {
      res.writeHead(204, { "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" }).end();
      return;
    }
    const url = new URL(req.url, "http://localhost");
    const route = routes[req.method + " " + url.pathname];
    if (route) return send(200, await route(req.method === "POST" ? await readBody(req) : url.searchParams));
    if (url.pathname.startsWith("/api/") || !["GET", "HEAD"].includes(req.method)) throw fail(404, "No such endpoint.");
    await serveStatic(url.pathname, res);
  } catch (err) {
    if (!err.status) console.error(err);
    if (!res.headersSent) send(err.status || 500, { error: err.status ? err.message : "Server error." });
  }
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT) || 3000;
  server.listen(port, () => console.log("Listening on http://localhost:" + port));
}
