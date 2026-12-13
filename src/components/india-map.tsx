import { GEO_STATES, VIEW_H, VIEW_W } from "@/data/geometry";
import { type OilId, type ScenarioId, slice, STATES } from "@/data/model";

const MARK = new Set([
  "Lakshadweep",
  "Chandigarh",
  "Dadra and Nagar Haveli",
  "Daman and Diu",
  "Puducherry",
  "Delhi",
]);

const STEP_CLASS = [
  "fill-step-0",
  "fill-step-1",
  "fill-step-2",
  "fill-step-3",
  "fill-step-4",
  "fill-step-5",
  "fill-step-6",
];

type Metric = "kg" | "kt" | "share";

type Props = {
  year: number;
  oil: OilId | "all";
  scenario: ScenarioId;
  metric: Metric;
  selected: string | null;
  hover: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
};

function valueOf(scenario: ScenarioId, year: number, id: string, oil: OilId | "all", metric: Metric) {
  const s = slice(scenario, year, id, oil);
  if (metric === "kt") return s.kt;
  if (metric === "share") return s.share;
  return s.kg;
}

export function IndiaMap(props: Props) {
  const values = GEO_STATES.map((g) =>
    valueOf(props.scenario, props.year, g.id, props.oil, props.metric),
  );
  const sorted = [...values].sort((a, b) => a - b);
  const rankOf = (v: number) => {
    let i = 0;
    while (i < sorted.length && sorted[i] < v) i += 1;
    const t = sorted.length <= 1 ? 0 : i / (sorted.length - 1);
    return Math.min(6, Math.max(0, Math.round(t * 6)));
  };
  const ru = new Map(STATES.map((s) => [s.id, s.ru]));

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      className="india-map h-auto w-full"
      role="img"
      aria-label="Карта штатов Индии"
    >
      {GEO_STATES.map((g, i) => {
        const step = rankOf(values[i]);
        const on = props.selected === g.id || props.hover === g.id;
        const cls = STEP_CLASS[step] + (on ? " is-on" : "");
        const label = ru.get(g.id) ?? g.id;
        return (
          <g key={g.id}>
            <path
              d={g.d}
              className={cls}
              onClick={() => props.onSelect(g.id)}
              onPointerEnter={() => props.onHover(g.id)}
              onPointerLeave={() => props.onHover(null)}
            >
              <title>{label}</title>
            </path>
            {(g.marker || MARK.has(g.id)) && (
              <circle
                cx={g.cx}
                cy={g.cy}
                r={props.selected === g.id ? 8 : 6.5}
                className={cls}
                onClick={() => props.onSelect(g.id)}
                onPointerEnter={() => props.onHover(g.id)}
                onPointerLeave={() => props.onHover(null)}
              >
                <title>{label}</title>
              </circle>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export const STEP_COUNT = 7;
