import assert from "node:assert/strict";
import test from "node:test";
import { formatPopulation } from "../src/lib/presentation.ts";
import { buildSliceCsv } from "../src/lib/export.ts";
import { slice } from "../src/data/model.ts";
import { valueProvenance, SUNFLOWER_ALLOCATION_WARNING } from "../src/data/provenance.ts";

test("small inhabited territories are shown in people or thousands, never zero millions", () => {
  assert.equal(formatPopulation(0.070258), "70 тыс. чел.");
  assert.equal(formatPopulation(0.0007), "700 чел.");
  assert.match(formatPopulation(0.436079), /^436 тыс/);
  assert.match(formatPopulation(21.3), /21,3 млн/);
  assert.equal(formatPopulation(Number.NaN), "Нет данных");
});

test("the disputed sunflower allocation remains explicitly unverified in every state's passport and CSV", () => {
  for (const stateId of ["Uttar Pradesh", "Tamil Nadu", "Karnataka"]) {
    for (const metric of ["kg", "kt", "share"] as const) {
      const passport = valueProvenance({ year: 2025, stateId, oil: "sun", metric });
      assert.equal(passport.confidence, "modelled");
      assert.ok(passport.limitations.includes(SUNFLOWER_ALLOCATION_WARNING));
      assert.ok(passport.sourceIds.includes("cargill_sun_geography_2023"));
      assert.match(passport.periodLabel, /2024\/25/);
    }
  }
  const csv = buildSliceCsv({ year: 2025, oil: "sun", scenario: "sea" });
  const up = csv.split("\r\n").find((row) => row.startsWith('"Uttar Pradesh";'))!;
  assert.ok(up.includes(SUNFLOWER_ALLOCATION_WARNING));
  assert.ok(up.includes(String(slice("sea", 2025, "Uttar Pradesh", "sun").kt)));
  assert.ok(!valueProvenance({ year: 2024, stateId: "Uttar Pradesh", oil: "sun" }).limitations.includes(SUNFLOWER_ALLOCATION_WARNING));
});

test("exported numeric slices carry their period, units, provenance and all territories", () => {
  const csv = buildSliceCsv({ year: 2024, oil: "mustard", scenario: "sea" });
  const rows = csv.trim().split("\r\n");
  assert.equal(rows.length, 38);
  assert.match(rows[0], /"thousand_tonnes";"kg_per_person";"share_0_to_1";"population_million";"value_status";"source_ids"/);
  const delhi = rows.find((row) => row.startsWith('"Delhi";'))!;
  assert.ok(delhi.includes(String(slice("sea", 2024, "Delhi", "mustard").kt)));
  assert.match(delhi, /2023\/24/);
  assert.match(delhi, /Модель|модель|Реконструк|реконструк/);
  assert.match(delhi, /author_model/);
  assert.match(rows[0], /"confidence_kt";"confidence_kg";"confidence_share"/);
  assert.match(delhi, /0\.2\.3; numeric baseline 8de6fa3/);
  const checkedNational = buildSliceCsv({ year: 2024, oil: "all", scenario: "sea" }).split("\r\n")[1];
  assert.match(checkedNational, /"source_linked";"modelled";"modelled"/);
});
