// بعد next build: بيقرأ كل ملفات out/، وبيكتب out/precache.json، وبيحط القائمة والنسخة في out/sw.js.
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { buildPrecacheManifest, injectBuild } from "./precacheManifest.mjs";

const out = fileURLToPath(new URL("../out/", import.meta.url));

function walk(dir) {
  const found = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) found.push(...walk(full));
    else found.push(relative(out, full).split(sep).join("/"));
  }
  return found;
}

const entries = walk(out).map((path) => ({ path, data: readFileSync(join(out, path)) }));
const manifest = buildPrecacheManifest(entries);
writeFileSync(join(out, "precache.json"), JSON.stringify(manifest));

const swPath = join(out, "sw.js");
writeFileSync(swPath, injectBuild(readFileSync(swPath, "utf8"), manifest));
console.log(`precache: ${manifest.urls.length} ملف، نسخة ${manifest.version}`);
