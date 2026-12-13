import { readFile, mkdir, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = resolve(root, "dist");
let html = await readFile(resolve(dist, "index.html"), "utf8");
const scripts = [...html.matchAll(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/g)];
const styles = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/g)];
if (scripts.length !== 1 || styles.length !== 1) {
  throw new Error("Portable build expects one bundled script and one stylesheet; inspect Vite output.");
}
for (const match of scripts) {
  const js = await readFile(resolve(dist, match[1]), "utf8");
  html = html.replace(match[0], () => '<script type="module">' + js.replace(/<\/script/gi, "<\\/script") + "</script>");
}
for (const match of styles) {
  const css = await readFile(resolve(dist, match[1]), "utf8");
  html = html.replace(match[0], () => "<style>" + css + "</style>");
}
const icon = await readFile(resolve(root, "public/favicon.svg"), "utf8");
html = html.replace("./favicon.svg", () => "data:image/svg+xml," + encodeURIComponent(icon));
const target = resolve(root, "artifacts/india-edible-oil-atlas-preview.html");
await mkdir(dirname(target), { recursive: true });
await writeFile(target, html);
console.log("artifacts/india-edible-oil-atlas-preview.html");
