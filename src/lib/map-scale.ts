import type { OilId } from "../data/model.ts";

export type MapMetric = "kg" | "kt" | "share";
export type MapBin = {
  step: number;
  min: number;
  /** null is the open upper end of the last interval. */
  max: number | null;
  label: string;
  /** Shared by the map fill and its legend swatch. */
  color: string;
};
export type MapScale = {
  metric: MapMetric;
  oil: OilId | "all";
  unit: string;
  thresholds: readonly number[];
  bins: readonly MapBin[];
  labels: readonly string[];
  description: string;
};

/** Fixed display intervals, not observed quantiles or estimated thresholds.
 * Every view of the same metric/oil scope uses these exact boundaries.
 * Share thresholds are fractions; their labels are percentages.
 */
const THRESHOLDS = {
  kgAll: [5, 10, 15, 20, 25, 30],
  kgOil: [0.25, 0.5, 1, 2, 3, 4, 5, 10],
  ktAll: [50, 100, 250, 500, 1000, 2500],
  ktOil: [10, 25, 50, 100, 250, 500],
  share: [0.025, 0.05, 0.1, 0.2, 0.35, 0.5],
} as const;

// Keep the existing seven colours for every other scale. The nine-bin oil/kg
// scale has its own sequential palette, so 2–3 and 4–5 are visibly distinct.
// Colour is defined here once; consumers must use the bin's colour directly.
const STANDARD_COLORS = [
  "#efe8da", "#ead3bc", "#e2b494", "#d48a66", "#c25a38", "#9c3b24", "#5c2216",
] as const;
const OIL_KG_COLORS = [
  "#efe8da", "#ead3bc", "#e2b494", "#d48a66", "#c96b46",
  "#ad472d", "#87301e", "#652319", "#43150f",
] as const;

const number = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
const UNITS: Record<MapMetric, string> = {
  kg: "кг/чел в год",
  kt: "тыс. т",
  share: "%",
};

export function getMapScale(metric: MapMetric, oil: OilId | "all"): MapScale {
  // A share of all oils is always 100%; use the same explicit fallback in
  // the map, legend and controls instead of labelling kilograms as a share.
  const effectiveMetric = metric === "share" && oil === "all" ? "kg" : metric;
  const thresholds = effectiveMetric === "share"
    ? THRESHOLDS.share
    : effectiveMetric === "kt"
      ? oil === "all" ? THRESHOLDS.ktAll : THRESHOLDS.ktOil
      : oil === "all" ? THRESHOLDS.kgAll : THRESHOLDS.kgOil;
  const colors = effectiveMetric === "kg" && oil !== "all" ? OIL_KG_COLORS : STANDARD_COLORS;
  const display = (value: number) => number.format(effectiveMetric === "share" ? value * 100 : value);
  const bins: MapBin[] = Array.from({ length: thresholds.length + 1 }, (_, step) => {
    const min = step === 0 ? 0 : thresholds[step - 1];
    const max = step === thresholds.length ? null : thresholds[step];
    const label = max === null
      ? `≥ ${display(min)}`
      : step === 0 ? `< ${display(max)}` : `${display(min)} – < ${display(max)}`;
    return { step, min, max, label, color: colors[step] };
  });
  return {
    metric: effectiveMetric,
    oil,
    unit: UNITS[effectiveMetric],
    thresholds,
    bins,
    labels: bins.map((bin) => bin.label),
    description: "Фиксированные интервалы для всех лет и сценариев выбранного показателя. Одинаковый цвет означает один диапазон, а не одинаковое потребление.",
  };
}

/** Boundary values belong to the interval on their right. Round-off within
 * 1e-10 of a boundary is treated as that boundary, so numerically equivalent
 * IPF results do not receive different colours. This is only a display
 * tolerance: the underlying measurements and calculations are unchanged.
 */
export function getColorStep(value: number, scale: MapScale): number | null {
  if (!Number.isFinite(value) || value < 0) return null;
  for (let step = 0; step < scale.thresholds.length; step += 1) {
    const threshold = scale.thresholds[step];
    const tolerance = 1e-10 * Math.max(1, Math.abs(threshold));
    if (value < threshold - tolerance) return step;
  }
  return scale.thresholds.length;
}

export function formatMapValue(value: number, scale: MapScale): string {
  if (!Number.isFinite(value) || value < 0) return "нет данных";
  const displayed = scale.metric === "share" ? value * 100 : value;
  const formatted = displayed > 0 && displayed < 0.01 ? "< 0,01" : number.format(displayed);
  return `${formatted} ${scale.unit}`;
}
