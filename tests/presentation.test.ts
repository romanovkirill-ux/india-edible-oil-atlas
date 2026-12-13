import assert from "node:assert/strict";
import test from "node:test";
import { formatPopulation } from "../src/lib/presentation.ts";
import { buildSliceCsv } from "../src/lib/export.ts";
import { slice } from "../src/data/model.ts";

test("small inhabited territories are shown in people or thousands, never zero millions", () => {
  assert.equal(formatPopulation(0.070258), "70 тыс. чел.");
  assert.equal(formatPopulation(0.0007), "700 чел.");
  assert.match(formatPopulation(0.436079), /^436 тыс/);
  assert.match(formatPopulation(21.3), /21,3 млн/);
  assert.equal(formatPopulation(Number.NaN), "Нет данных");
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
  assert.match(delhi, /0\.2\.0; numeric baseline 8de6fa3/);
  const checkedNational = buildSliceCsv({ year: 2024, oil: "all", scenario: "sea" }).split("\r\n")[1];
  assert.match(checkedNational, /"source_linked";"modelled";"modelled"/);
});
