// Made by Farbod Yekta.
// Copies data/ into web/ and mobile/, and the shared engine into mobile/.
import { cpSync, copyFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
for (const dir of ["web/data", "mobile/data"]) cpSync(path.join(root, "data"), path.join(root, dir), { recursive: true });
mkdirSync(path.join(root, "mobile/src"), { recursive: true });
copyFileSync(path.join(root, "web/core.js"), path.join(root, "mobile/src/core.js"));
console.log("Synced data/ and web/core.js");
