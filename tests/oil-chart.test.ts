import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer, type ViteDevServer } from "vite";

let server: ViteDevServer;
let ScenarioChart: React.ComponentType<any>;
let BasketChart: React.ComponentType<any>;
let IndiaMap: React.ComponentType<any>;
const base = { scenario: "sea", oil: "all", stateId: null, year: 2025, onYear: () => {} };

before(async () => {
  server = await createServer({
    root: fileURLToPath(new URL("../", import.meta.url)),
    server: { middlewareMode: true, hmr: false },
    appType: "custom",
    optimizeDeps: { noDiscovery: true, include: [] },
    logLevel: "error",
  });
  ({ ScenarioChart, BasketChart } = await server.ssrLoadModule("/src/components/oil-chart.tsx"));
  ({ IndiaMap } = await server.ssrLoadModule("/src/components/india-map.tsx"));
});

after(async () => { await server?.close(); });

function render(component: React.ComponentType<any>, extras = {}) {
  return renderToStaticMarkup(React.createElement(component, { ...base, ...extras }));
}

test("scenario chart opens on 2025–2035 and keeps all five paths by default", () => {
  const html = render(ScenarioChart);
  assert.match(html, /2025–2035/);
  assert.equal((html.match(/stroke="var\(--color-sc-/g) ?? []).length, 5);
});

test("high comparison can be excluded, but a selected high scenario stays visible", () => {
  const excluded = render(ScenarioChart, { includeHigh: false });
  assert.equal((excluded.match(/stroke="var\(--color-sc-/g) ?? []).length, 4);
  assert.ok(!excluded.includes('stroke="var(--color-sc-high)"'));
  assert.match(render(ScenarioChart, { includeHigh: false, scenario: "high" }), /stroke="var\(--color-sc-high\)"/);
});

test("full-range chart has one neutral history and no cursor outside its displayed period", () => {
  const full = render(ScenarioChart, { range: "all" });
  assert.match(full, /1947–2035/);
  assert.equal((full.match(/<path[^>]+stroke="var\(--color-muted\)"/g) ?? []).length, 1);
  const outside = render(ScenarioChart, { year: 1947 });
  assert.equal((outside.match(/<line[^>]+stroke="var\(--color-ink\)"/g) ?? []).length, 0);
});

test("basket history retains its vertical scale when the scenario changes", () => {
  const axes = (html: string) => [...html.matchAll(/<text x="46" y="([^"]+)" text-anchor="end">([^<]+)<\/text>/g)]
    .map((match) => [match[1], match[2]]);
  const sea = render(BasketChart, { scenario: "sea" });
  const high = render(BasketChart, { scenario: "high" });
  assert.ok(axes(sea).length >= 3);
  assert.deepEqual(axes(sea), axes(high));
  assert.match(sea, /patternUnits="userSpaceOnUse"/);
  assert.match(sea, /2026\+/);
});

test("every territory has one keyboard-accessible map control with a value", () => {
  const html = renderToStaticMarkup(React.createElement(IndiaMap, {
    year: 2025, oil: "all", scenario: "sea", metric: "kg",
    selected: null, hover: null, onSelect: () => {}, onHover: () => {},
  }));
  assert.equal((html.match(/tabindex="0"/g) ?? []).length, 36);
  assert.equal((html.match(/role="button"/g) ?? []).length, 36);
  assert.match(html, /Модельная оценка/);
});
