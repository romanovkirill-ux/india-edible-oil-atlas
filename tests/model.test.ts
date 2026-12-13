import assert from "node:assert/strict";
import test from "node:test";
import {
  audit, basket, nationalMt, nationalPc, oilIndex, OILS, popM,
  rankStates, scenarioIndex, SCENARIOS, slice, stateById, statePopM,
  STATES, YEAR_MAX, YEAR_MIN,
} from "../src/data/model.ts";
import { NATIONAL_ANCHORS, REGION_FAMILIES, SOURCES, valueProvenance } from "../src/data/provenance.ts";

const baselineAudit = audit();
const close = (actual: number, expected: number, epsilon = 1e-9) => {
  assert.ok(Math.abs(actual - expected) <= epsilon, `${actual} differs from ${expected}`);
};

test("the full matrix passes arithmetic checks across every year, scenario, state and oil", () => {
  assert.equal(baselineAudit.ok, true, baselineAudit.issues.join("\n"));
  assert.deepEqual(baselineAudit.scope, { years: 89, scenarios: 5, states: 36, oils: 10, cells: 160200 });
  assert.equal(baselineAudit.nonFiniteCells, 0);
  assert.equal(baselineAudit.negativeCells, 0);
  assert.equal(baselineAudit.maxHistoricalScenarioDifferenceMt, 0);
  assert.ok(baselineAudit.maxRowErrorMt < baselineAudit.toleranceMt);
  assert.ok(baselineAudit.maxColumnErrorMt < baselineAudit.toleranceMt);
  assert.ok(baselineAudit.maxNationalErrorMt < baselineAudit.toleranceMt);
  assert.ok(baselineAudit.maxPopulationErrorM < 1e-8);
  assert.match(baselineAudit.interpretation, /не подтверждает/);
});

test("all first-release national anchors are retained before separate recalibration", () => {
  const anchors = [
    [1947, 0.98], [1951, 1.08], [1961, 1.7], [1971, 2.35], [1981, 3.55],
    [1991, 5.7], [2001, 10.125], [2009, 14.059], [2014, 21.17], [2016, 23.48],
    [2018, 24.972], [2020, 24.071], [2021, 24.603], [2022, 25.843],
    [2023, 28.923], [2024, 27.83], [2025, 28.702],
  ];
  assert.deepEqual(NATIONAL_ANCHORS.map((anchor) => anchor.year), anchors.map(([year]) => year));
  for (const [year, value] of anchors) close(slice("sea", year, null, "all").mt, value);
  close(slice("sea", 2022, null, "palm").share, 0.334);
});

test("first-release scenario endpoints remain unchanged while their attribution is corrected", () => {
  const expected = { sea: 21.362618651400286, oecd: 20.529874516708425, nmeo: 20.94252169340314, health: 14.5, high: 40.3 };
  for (const scenario of SCENARIOS) close(nationalPc(scenario.id, 2035), expected[scenario.id]);
  close(nationalPc("high", 2031), 40.3);
  assert.equal(SCENARIOS.find((scenario) => scenario.id === "high")?.warn, true);
  assert.match(SCENARIOS.find((scenario) => scenario.id === "high")!.hint, /NNI.*8%/);
  assert.match(SCENARIOS.find((scenario) => scenario.id === "health")!.hint, /не норматив/);
  assert.equal(SCENARIOS.some((scenario) => scenario.hint.includes("жмых")), false);
});

test("units and basket shares remain consistent at public API boundaries", () => {
  for (const state of [null, "Punjab", "Kerala", "Lakshadweep"]) {
    const total = slice("sea", 2024, state, "all");
    const oils = basket("sea", 2024, state);
    close(oils.reduce((sum, oil) => sum + oil.mt, 0), total.mt);
    close(oils.reduce((sum, oil) => sum + oil.share, 0), 1);
    for (const oil of oils) {
      close(oil.kt, oil.mt * 1000);
      close(oil.kg * oil.popM, oil.kt);
    }
  }
  assert.equal(slice("sea", 1947, "Kerala", "palm").mt, 0);
  assert.equal(slice("sea", 1947, "Kerala", "palm").share, 0);
  for (const year of [YEAR_MIN, YEAR_MAX]) assert.ok(Number.isFinite(slice("sea", year, null, "all").kg));
});

test("invalid years fail instead of reading another scenario or a fractional cube offset", () => {
  for (const year of [1946, 2036, 2024.5, NaN, Infinity, -Infinity]) {
    assert.throws(() => popM(year), RangeError);
    assert.throws(() => statePopM("Punjab", year), RangeError);
    assert.throws(() => nationalPc("sea", year), RangeError);
    assert.throws(() => nationalMt("sea", year), RangeError);
    assert.throws(() => slice("sea", year, null, "all"), RangeError);
    assert.throws(() => basket("sea", year, "Punjab"), RangeError);
    assert.throws(() => rankStates("sea", year, "all", "kg"), RangeError);
  }
  assert.throws(() => popM("2024" as never), TypeError);
});

test("unknown identifiers never substitute Andhra Pradesh, all oils, or a scenario", () => {
  assert.throws(() => stateById("Unknown"), /Unknown state/);
  assert.throws(() => statePopM("Unknown", 2024), /Unknown state/);
  for (const state of ["Unknown", "", undefined]) {
    assert.throws(() => slice("sea", 2024, state as never, "all"), /Unknown state/);
    assert.throws(() => basket("sea", 2024, state as never), /Unknown state/);
  }
  assert.throws(() => scenarioIndex("unknown" as never), /Unknown scenario/);
  assert.throws(() => nationalPc("unknown" as never, 2024), /Unknown scenario/);
  assert.throws(() => nationalMt("unknown" as never, 2024), /Unknown scenario/);
  assert.throws(() => slice("unknown" as never, 2024, null, "all"), /Unknown scenario/);
  assert.throws(() => oilIndex("all" as never), /Unknown oil/);
  assert.throws(() => slice("sea", 2024, null, "unknown" as never), /Unknown oil/);
  assert.throws(() => rankStates("sea", 2024, "all", "unknown" as never), /Unknown ranking metric/);
});

test("row audit actually fails when declared intensity no longer matches the built cube", () => {
  const state = STATES[0];
  const previous = state.i2024;
  try {
    state.i2024 = previous * 1.1;
    const changed = audit();
    assert.equal(changed.ok, false);
    assert.ok(changed.maxRowErrorMt > changed.toleranceMt);
    assert.ok(changed.issues.some((issue) => issue.includes("row margin error")));
  } finally {
    state.i2024 = previous;
  }
  assert.equal(audit().ok, true);
});

test("seven common family baskets are explicitly disclosed rather than treated as 36 measurements", () => {
  const compositions = new Set(STATES.map((state) => basket("sea", 2024, state.id).map((oil) => oil.share.toFixed(9)).join(",")));
  assert.equal(compositions.size, 7);
  assert.equal(REGION_FAMILIES.length, 7);
  assert.equal(REGION_FAMILIES.reduce((sum, family) => sum + family.stateIds.length, 0), STATES.length);
  const state = valueProvenance({ year: 2024, stateId: "Punjab", oil: "mustard", metric: "share" });
  assert.equal(state.kind, "state_model");
  assert.equal(state.confidence, "modelled");
  assert.equal(state.family, "north");
  assert.equal(state.isOfficialStateStatistic, false);
  assert.ok(state.limitations.some((limitation) => limitation.includes("общий профиль")));
});

test("equal northern mustard shares receive one competition rank and stable name ordering", () => {
  const northIds = STATES.filter((state) => state.family === "north")
    .sort((a, b) => a.ru.localeCompare(b.ru, "ru") || a.id.localeCompare(b.id, "en"))
    .map((state) => state.id);
  const ranked = rankStates("sea", 2024, "mustard", "share");
  const north = ranked.filter((row) => northIds.includes(row.id));
  assert.equal(new Set(north.map((row) => row.rank)).size, 1);
  assert.deepEqual(north.map((row) => row.id), northIds);
  const groupStart = ranked.findIndex((row) => row.id === north[0].id);
  assert.equal(north[0].rank, groupStart + 1);
  const after = ranked[groupStart + north.length];
  if (after) assert.equal(after.rank, groupStart + north.length + 1);
  for (const row of ranked) {
    const value = slice("sea", 2024, row.id, "mustard");
    assert.deepEqual([row.kg, row.kt, row.share], [value.kg, value.kt, value.share]);
  }
});

test("Delhi and Lakshadweep share first place despite floating-point differences", () => {
  const ranked = rankStates("sea", 2024, "all", "kg");
  assert.deepEqual(ranked.slice(0, 3).map((row) => ({ id: row.id, rank: row.rank })), [
    { id: "Delhi", rank: 1 },
    { id: "Lakshadweep", rank: 1 },
    { id: "Chandigarh", rank: 3 },
  ]);
  assert.ok(Math.abs(ranked[0].kg - ranked[1].kg) < 1e-10);
  assert.ok(ranked[1].kg - ranked[2].kg > 0.1);
  assert.deepEqual(rankStates("sea", 2024, "all", "kg"), ranked);
});

test("provenance distinguishes a checked national total from reconstructed oil shares and population", () => {
  const total = valueProvenance({ year: 2024, oil: "all", metric: "kt" });
  assert.equal(total.kind, "national_anchor");
  assert.equal(total.confidence, "source_linked");
  assert.equal(total.periodLabel, "Масло-год 2023/24");
  assert.equal(valueProvenance({ year: 2024, oil: "palm", metric: "kt" }).confidence, "modelled");
  assert.equal(valueProvenance({ year: 2024, oil: "all", metric: "kg" }).confidence, "modelled");
  assert.equal(valueProvenance({ year: 2025, oil: "all", metric: "kt" }).confidence, "unverified");
  assert.equal(valueProvenance({ year: 2015, metric: "kt" }).kind, "interpolated");
  const legacy = valueProvenance({ year: 2001, metric: "kt" });
  assert.match(legacy.periodLabel, /2001\/02/);
  assert.ok(legacy.limitations.some((limitation) => limitation.includes("несогласованность времени")));
});

test("source registry is resolvable and keeps missing citations explicit", () => {
  const ids = new Set(SOURCES.map((source) => source.id));
  assert.equal(ids.size, SOURCES.length);
  assert.equal(SOURCES.find((source) => source.id === "sea_globoil_2023")?.url, null);
  assert.equal(SOURCES.find((source) => source.id === "sea_globoil_2023")?.status, "unverified");
  assert.match(SOURCES.find((source) => source.id === "niti_2024")!.url!, /^https:\/\/www\.niti\.gov\.in\//);
  for (const scenario of SCENARIOS) {
    for (const year of [1947, 2001, 2015, 2024, 2025, 2031, 2035]) {
      for (const oil of ["all", ...OILS.map((item) => item.id)] as const) {
        const provenance = valueProvenance({ year, oil, scenario: scenario.id });
        for (const id of provenance.sourceIds) assert.ok(ids.has(id), `Missing source ${id}`);
        if (year > 2025) {
          assert.equal(provenance.kind, "scenario");
          assert.equal(provenance.confidence, "modelled");
        }
      }
    }
  }
  const high = valueProvenance({ year: 2031, scenario: "high" });
  assert.ok(high.sourceIds.includes("niti_2024"));
  assert.ok(high.limitations.some((limitation) => limitation.includes("+8%")));
});

test("provenance uses the same validation contract as displayed numeric values", () => {
  assert.throws(() => valueProvenance({ year: 2036 }), RangeError);
  assert.throws(() => valueProvenance({ year: 2024, stateId: "Unknown" }), /Unknown state/);
  assert.throws(() => valueProvenance({ year: 2024, oil: "unknown" as never }), /Unknown oil/);
  assert.throws(() => valueProvenance({ year: 2024, scenario: "unknown" as never }), /Unknown scenario/);
  assert.throws(() => valueProvenance({ year: 2024, metric: "unknown" as never }), /Unknown provenance metric/);
});
