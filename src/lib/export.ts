import { STATES, slice, type OilId, type ScenarioId } from "../data/model.ts";
import { SOURCES, valueProvenance } from "../data/provenance.ts";

function csvCell(value: string | number) {
  return '"' + String(value).replaceAll('"', '""') + '"';
}

export function buildSliceCsv({ year, oil, scenario }: { year: number; oil: OilId | "all"; scenario: ScenarioId }) {
  const rows: (string | number)[][] = [["territory_id", "territory_ru", "model_year", "period_label", "oil", "scenario", "thousand_tonnes", "kg_per_person", "share_0_to_1", "population_million", "value_status", "source_ids", "data_kind", "confidence_kt", "confidence_kg", "confidence_share", "limitations", "source_urls", "model_version"]];
  for (const territory of [{ id: null, ru: "Индия" }, ...STATES]) {
    const values = slice(scenario, year, territory.id, oil);
    const provenance = valueProvenance({ year, oil, scenario, stateId: territory.id, metric: "kg" });
    const tonneProvenance = valueProvenance({ year, oil, scenario, stateId: territory.id, metric: "kt" });
    const shareProvenance = valueProvenance({ year, oil, scenario, stateId: territory.id, metric: "share" });
    const urls = provenance.sourceIds.map((id) => SOURCES.find((source) => source.id === id)?.url).filter(Boolean).join(" | ");
    const limitations = [...new Set([...provenance.limitations, ...tonneProvenance.limitations, ...shareProvenance.limitations])].join(" | ");
    rows.push([territory.id ?? "India", territory.ru, year, provenance.periodLabel, oil, scenario, values.kt, values.kg, values.share, values.popM, provenance.label, provenance.sourceIds.join("|"), provenance.kind, tonneProvenance.confidence, provenance.confidence, shareProvenance.confidence, limitations, urls, "0.2.2; numeric baseline 8de6fa3"]);
  }
  return rows.map((row) => row.map(csvCell).join(";")).join("\r\n") + "\r\n";
}
