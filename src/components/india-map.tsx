import { useId, type KeyboardEvent } from "react";
import { GEO_STATES, VIEW_H, VIEW_W } from "@/data/geometry";
import { type OilId, type ScenarioId, slice, STATES } from "@/data/model";
import { formatMapValue, getColorStep, getMapScale, type MapMetric } from "@/lib/map-scale";

const MARK = new Set([
  "Lakshadweep", "Chandigarh", "Dadra and Nagar Haveli",
  "Daman and Diu", "Puducherry", "Delhi",
]);
type Props = {
  year: number;
  oil: OilId | "all";
  scenario: ScenarioId;
  metric: MapMetric;
  selected: string | null;
  hover: string | null;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
};

export function IndiaMap(props: Props) {
  const titleId = useId();
  const descriptionId = useId();
  const scale = getMapScale(props.metric, props.oil);
  const ru = new Map(STATES.map((state) => [state.id, state.ru]));
  const rows = GEO_STATES.map((geometry) => {
    const state = slice(props.scenario, props.year, geometry.id, props.oil);
    const value = state[scale.metric];
    const step = getColorStep(value, scale);
    const color = step === null ? undefined : scale.bins[step].color;
    const selected = props.selected === geometry.id;
    const on = selected || props.hover === geometry.id;
    const label = ru.get(geometry.id) ?? geometry.id;
    const tooltip = `${label}: ${formatMapValue(value, scale)}. ${props.year}. Модельная оценка. ${selected ? "Выбран. Нажмите, чтобы снять выбор." : "Нажмите, чтобы выбрать."}`;
    const cls = (step === null ? "fill-muted" : `fill-step-${step}`)
      + (on ? " is-on" : "")
      + " focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent";
    return { geometry, selected, label, tooltip, cls, step, color, marker: geometry.marker || MARK.has(geometry.id) };
  });

  function activate(event: KeyboardEvent<SVGElement>, id: string) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      props.onSelect(id);
    }
  }

  return (
    <svg
      viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
      className="india-map h-auto w-full"
      role="group"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
    >
      <title id={titleId}>{`Карта штатов Индии: ${props.year}, ${scale.unit}`}</title>
      <desc id={descriptionId}>
        {scale.description} Каждая территория доступна клавишей Tab; Enter или пробел выбирает её.
        Кружки увеличивают маленькие территории. Линии соединяют вынесенные кружки с их географией.
        Используется сохранённая версия границ: Ладакх внутри Джамму и Кашмира, Дадра и Даман раздельно.
      </desc>
      {rows.map(({ geometry, selected, tooltip, cls, step, color, marker }) => (
        <path
          key={geometry.id}
          d={geometry.d}
          className={cls}
          style={{ fill: color }}
          data-color-step={step ?? undefined}
          role={marker ? undefined : "button"}
          tabIndex={marker ? -1 : 0}
          aria-label={marker ? undefined : tooltip}
          aria-pressed={marker ? undefined : selected}
          aria-hidden={marker ? true : undefined}
          onClick={() => props.onSelect(geometry.id)}
          onKeyDown={(event) => activate(event, geometry.id)}
          onFocus={() => props.onHover(geometry.id)}
          onBlur={() => props.onHover(null)}
          onPointerEnter={() => props.onHover(geometry.id)}
          onPointerLeave={() => props.onHover(null)}
        >
          <title>{tooltip}</title>
        </path>
      ))}
      {/* Draw markers last, so a later polygon cannot cover a target or its focus. */}
      {rows.filter((row) => row.marker).map(({ geometry, selected, label, tooltip, cls, step, color }) => (
        <g key={`${geometry.id}-marker`}>
          {geometry.callout?.anchors.map(([x, y], index) => (
            <line
              key={index}
              x1={geometry.cx} y1={geometry.cy}
              x2={x} y2={y}
              stroke="var(--color-ink)" strokeWidth="1"
              vectorEffect="non-scaling-stroke"
              pointerEvents="none" aria-hidden="true"
            />
          ))}
          <circle
            cx={geometry.cx} cy={geometry.cy}
            r={selected ? 8 : 6.5}
            className={cls}
            style={{ fill: color }}
            data-color-step={step ?? undefined}
            role="button" tabIndex={0}
            aria-label={tooltip} aria-pressed={selected}
            onClick={() => props.onSelect(geometry.id)}
            onKeyDown={(event) => activate(event, geometry.id)}
            onFocus={() => props.onHover(geometry.id)}
            onBlur={() => props.onHover(null)}
            onPointerEnter={() => props.onHover(geometry.id)}
            onPointerLeave={() => props.onHover(null)}
          >
            <title>{tooltip}</title>
          </circle>
          {geometry.callout && (
            <text
              x={geometry.cx - 10} y={geometry.cy + 4}
              textAnchor="end" fill="var(--color-ink)"
              fontSize="14" pointerEvents="none" aria-hidden="true"
            >
              {geometry.callout.label ?? label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
