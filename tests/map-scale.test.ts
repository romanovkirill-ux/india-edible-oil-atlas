import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { GEO_STATES } from "../src/data/geometry.ts";
import { SCENARIOS, STATES, slice } from "../src/data/model.ts";
import { formatMapValue, getColorStep, getMapScale } from "../src/lib/map-scale.ts";

test("the same value keeps its colour across historical years and scenarios", () => {
  const scale = getMapScale("kg", "all");
  const boundary = 20;
  const expected = getColorStep(boundary, scale);
  for (const scenario of SCENARIOS) {
    for (const year of [1947, 1991, 2025, 2026, 2035]) {
      // Changing the distribution must not affect a value's colour.
      for (const state of STATES) slice(scenario.id, year, state.id, "all");
      assert.equal(getColorStep(boundary, getMapScale("kg", "all")), expected);
      assert.deepEqual(getMapScale("kg", "all").thresholds, scale.thresholds);
    }
  }
});

test("increasing kilograms cannot make a state lighter", () => {
  const scale = getMapScale("kg", "all");
  for (const id of ["Karnataka", "Telangana", "Maharashtra"]) {
    const earlier = slice("sea", 2025, id, "all").kg;
    const later = slice("sea", 2035, id, "all").kg;
    assert.ok(later > earlier);
    assert.ok(getColorStep(later, scale)! >= getColorStep(earlier, scale)!);
  }
  assert.ok(getColorStep(40.3, scale)! > getColorStep(19.726460481099654, scale)!);
});

test("nearly equal IPF shares receive the same colour", () => {
  const cases = [
    { oil: "mustard" as const, values: [0.2612516275733547, 0.2612516275733553, 0.2612516275733548, 0.26125162757335446] },
    { oil: "coconut" as const, values: [0.28035094086694007, 0.2803509408669403, 0.28035094086693996, 0.28035094086693985] },
  ];
  for (const { oil, values } of cases) {
    const scale = getMapScale("share", oil);
    assert.equal(new Set(values.map((value) => getColorStep(value, scale))).size, 1);
  }
});

test("the detailed oil/kg scale separates Maharashtra and Andhra Pradesh without changing their values", () => {
  const scale = getMapScale("kg", "sun");
  assert.deepEqual(scale.thresholds, [0.25, 0.5, 1, 2, 3, 4, 5, 10]);
  assert.equal(scale.bins.length, 9);
  assert.equal(new Set(scale.bins.map((bin) => bin.color)).size, 9);
  for (const [index, bin] of scale.bins.entries()) {
    assert.match(bin.color, /^#[0-9a-f]{6}$/i, "Each interval has an opaque colour");
    assert.equal(bin.min, index === 0 ? 0 : scale.bins[index - 1].max);
  }
  assert.equal(scale.bins.at(-1)!.max, null);
  assert.equal(scale.bins.at(-1)!.label, "≥ 10");
  assert.equal(getColorStep(10, scale), 8);
  assert.equal(getColorStep(40, scale), 8);

  const maharashtra = slice("sea", 2025, "Maharashtra", "sun").kg;
  const andhraPradesh = slice("sea", 2025, "Andhra Pradesh", "sun").kg;
  const maharashtraStep = getColorStep(maharashtra, scale)!;
  const andhraStep = getColorStep(andhraPradesh, scale)!;
  assert.equal(maharashtraStep, 4);
  assert.equal(andhraStep, 6);
  assert.equal(scale.bins[maharashtraStep].label, "2 – < 3");
  assert.equal(scale.bins[andhraStep].label, "4 – < 5");
  assert.notEqual(scale.bins[maharashtraStep].color, scale.bins[andhraStep].color);
  assert.deepEqual(getMapScale("kg", "palm").bins, scale.bins, "Other individual oils use the same fixed scale");
});

test("all other metric scopes retain their seven fixed intervals and original colours", () => {
  const originalColors = ["#efe8da", "#ead3bc", "#e2b494", "#d48a66", "#c25a38", "#9c3b24", "#5c2216"];
  const cases = [
    { metric: "kg" as const, oil: "all" as const, thresholds: [5, 10, 15, 20, 25, 30] },
    { metric: "kt" as const, oil: "all" as const, thresholds: [50, 100, 250, 500, 1000, 2500] },
    { metric: "kt" as const, oil: "sun" as const, thresholds: [10, 25, 50, 100, 250, 500] },
    { metric: "share" as const, oil: "sun" as const, thresholds: [0.025, 0.05, 0.1, 0.2, 0.35, 0.5] },
  ];
  for (const { metric, oil, thresholds } of cases) {
    const scale = getMapScale(metric, oil);
    assert.deepEqual(scale.thresholds, thresholds);
    assert.equal(scale.bins.length, 7);
    assert.deepEqual(scale.bins.map((bin) => bin.color), originalColors);
  }
});

test("round-off at every threshold is stable, while real differences remain visible", () => {
  for (const metric of ["kg", "kt", "share"] as const) {
    const scale = getMapScale(metric, "palm");
    assert.equal(scale.bins.length, scale.thresholds.length + 1);
    for (const [index, threshold] of scale.thresholds.entries()) {
      const noise = Math.max(1, threshold) * 1e-12;
      const measurable = Math.max(1, threshold) * 1e-6;
      assert.equal(getColorStep(threshold, scale), index + 1, "A threshold belongs to the interval on its right");
      assert.equal(getColorStep(threshold - noise, scale), getColorStep(threshold, scale));
      assert.equal(getColorStep(threshold + noise, scale), getColorStep(threshold, scale));
      assert.ok(getColorStep(threshold - measurable, scale)! < getColorStep(threshold + measurable, scale)!);
    }
  }
});

test("the all-oils share fallback also exposes kilograms to the legend", () => {
  const scale = getMapScale("share", "all");
  assert.equal(scale.metric, "kg");
  assert.equal(scale.unit, getMapScale("kg", "all").unit);
  assert.deepEqual(scale.thresholds, getMapScale("kg", "all").thresholds);
  assert.deepEqual(scale.bins, getMapScale("kg", "all").bins);
});

test("invalid values are not silently displayed as zero", () => {
  for (const oil of ["all", "sun"] as const) {
    const scale = getMapScale("kg", oil);
    for (const value of [NaN, Infinity, -Infinity, -1]) {
      assert.equal(getColorStep(value, scale), null);
      assert.equal(formatMapValue(value, scale), "нет данных");
    }
    assert.equal(getColorStep(0, scale), 0);
    assert.match(formatMapValue(0.00001, scale), /^< 0,01/);
  }
});

type Point = [number, number];

function rings(path: string): Point[][] {
  return path.split("M").slice(1).map((part) =>
    part.replaceAll("Z", "").split("L").map((pair) => pair.trim().split(/\s+/).map(Number) as Point),
  );
}

function onSegment([x, y]: Point, [ax, ay]: Point, [bx, by]: Point): boolean {
  const cross = (x - ax) * (by - ay) - (y - ay) * (bx - ax);
  return Math.abs(cross) < 1e-8 && x >= Math.min(ax, bx) - 1e-8 && x <= Math.max(ax, bx) + 1e-8
    && y >= Math.min(ay, by) - 1e-8 && y <= Math.max(ay, by) + 1e-8;
}

function contains(point: Point, polygon: Point[]): boolean {
  const [x, y] = point;
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i], b = polygon[j];
    if (onSegment(point, a, b)) return true;
    if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}

test("Puducherry's marker is inside its main settlement polygon, not Andhra Pradesh", () => {
  const puducherry = GEO_STATES.find((state) => state.id === "Puducherry")!;
  const andhra = GEO_STATES.find((state) => state.id === "Andhra Pradesh")!;
  const marker: Point = [puducherry.cx, puducherry.cy];
  assert.ok(contains(marker, rings(puducherry.d)[1]));
  assert.ok(!rings(andhra.d).some((ring) => contains(marker, ring)));
});

test("offset marker leaders end on their own inherited geography", () => {
  const marked = ["Lakshadweep", "Chandigarh", "Dadra and Nagar Haveli", "Daman and Diu", "Puducherry", "Delhi"];
  for (const state of GEO_STATES.filter((state) => state.marker || marked.includes(state.id))) {
    const polygons = rings(state.d);
    const marker: Point = [state.cx, state.cy];
    const hasOwnLocation = polygons.some((polygon) => contains(marker, polygon));
    assert.ok(hasOwnLocation || state.callout, `${state.id}: an offset marker needs an explicit leader`);
    if (state.callout) {
      assert.ok(state.callout.anchors.length > 0);
      for (const anchor of state.callout.anchors) {
        assert.ok(polygons.some((polygon) => contains(anchor, polygon)), `${state.id}: leader misses its geography`);
      }
    }
  }
});

test("the legacy 36-unit geography still joins every model territory", () => {
  assert.equal(GEO_STATES.length, 36);
  assert.deepEqual(GEO_STATES.map((state) => state.id).sort(), STATES.map((state) => state.id).sort());
});

test("display-marker fixes preserve all inherited polygon paths", () => {
  // Serialize with the same spaces as the audited baseline Python JSON dump.
  const serialized = "[" + GEO_STATES.map((state) => `[${JSON.stringify(state.id)}, ${JSON.stringify(state.d)}]`).join(", ") + "]";
  const digest = createHash("sha256").update(serialized).digest("hex");
  assert.equal(digest, "061ba384e15fba396c34259bc610c7d05f9276dcd01e2c220611b2c47d6cf88b");
});
