import { useId, useMemo, type PointerEvent } from "react";
import { OILS, SCENARIOS, type OilId, type ScenarioId, slice, stateById } from "@/data/model";

const W = 720;
const H = 264;
const PL = 54;
const PR = 20;
const PT = 30;
const PB = 36;
const FIRST_YEAR = 1947;
const FORK_YEAR = 2025;
const LAST_YEAR = 2035;
const ALL_YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, index) => FIRST_YEAR + index);
const OIL_VAR = OILS.map((oil) => `var(--color-oil-${oil.id})`);
const SC_VAR: Record<ScenarioId, string> = {
  sea: "var(--color-sc-sea)", oecd: "var(--color-sc-oecd)",
  nmeo: "var(--color-sc-nmeo)", health: "var(--color-sc-health)", high: "var(--color-sc-high)",
};
const DASH: Record<ScenarioId, string> = {
  sea: "0", oecd: "5 3", nmeo: "2 3", health: "8 3 2 3", high: "1 3",
};
type Domain = { start: number; end: number };
const HISTORY_DOMAIN: Domain = { start: FIRST_YEAR, end: LAST_YEAR };
const FORECAST_DOMAIN: Domain = { start: FORK_YEAR, end: LAST_YEAR };
export type ScenarioChartRange = "forecast" | "all";

type Props = {
  scenario: ScenarioId;
  oil: OilId | "all";
  stateId: string | null;
  year: number;
  onYear: (year: number) => void;
};
type ScenarioProps = Props & {
  range?: ScenarioChartRange;
  includeHigh?: boolean;
};

function xOf(year: number, domain: Domain) {
  return PL + ((year - domain.start) / (domain.end - domain.start)) * (W - PL - PR);
}
function yOf(value: number, max: number) {
  return PT + (1 - value / max) * (H - PT - PB);
}
function axisScale(rawMax: number) {
  const minimum = Math.max(1, rawMax);
  const rawStep = minimum / 5;
  const magnitude = 10 ** Math.floor(Math.log10(rawStep));
  const relative = rawStep / magnitude;
  const step = (relative <= 1 ? 1 : relative <= 2 ? 2 : relative <= 5 ? 5 : 10) * magnitude;
  const max = Math.ceil(minimum / step) * step;
  const ticks = Array.from({ length: Math.round(max / step) + 1 }, (_, index) => index * step);
  return { max, ticks };
}
function linePath(values: number[], startYear: number, domain: Domain, max: number) {
  return values.map((value, index) => `${index === 0 ? "M" : "L"}${xOf(startYear + index, domain)} ${yOf(value, max)}`).join("");
}
function names(props: Props) {
  return {
    place: props.stateId ? stateById(props.stateId)?.ru ?? props.stateId : "Индия",
    oil: props.oil === "all" ? "все масла" : OILS.find((oil) => oil.id === props.oil)?.ru ?? props.oil,
  };
}

export function BasketChart(props: Props) {
  const patternId = useId();
  const descriptionId = useId();
  const context = names(props);
  // One scale for all five scenarios: unchanged history must not move when
  // a future path is selected. It also remains stable when an oil is highlighted.
  const scale = useMemo(() => {
    let max = 0;
    for (const scenario of SCENARIOS) {
      for (const year of ALL_YEARS) max = Math.max(max, slice(scenario.id, year, props.stateId, "all").kg);
    }
    return axisScale(max * 1.05);
  }, [props.stateId]);
  const bands = useMemo(() => {
    const cumulative = ALL_YEARS.map(() => 0);
    return OILS.map((oil) => {
      const bottom = [...cumulative];
      const top = ALL_YEARS.map((year, index) => {
        cumulative[index] += slice(props.scenario, year, props.stateId, oil.id).kg;
        return cumulative[index];
      });
      let path = linePath(top, FIRST_YEAR, HISTORY_DOMAIN, scale.max);
      for (let index = ALL_YEARS.length - 1; index >= 0; index -= 1) {
        path += `L${xOf(ALL_YEARS[index], HISTORY_DOMAIN)} ${yOf(bottom[index], scale.max)}`;
      }
      return { id: oil.id, path: path + "Z" };
    });
  }, [props.scenario, props.stateId, scale.max]);
  const forecastX = xOf(FORK_YEAR + 0.5, HISTORY_DOMAIN);
  const scenarioName = SCENARIOS.find((scenario) => scenario.id === props.scenario)?.ru;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="group"
      aria-label={`Корзина масел: ${context.place}, ${context.oil}, ${scenarioName}, кг на человека в год`}
      aria-describedby={descriptionId}>
      <desc id={descriptionId}>
        История — реконструкция до 2025 года. Штриховка справа — сценарий с 2026 года.
        Ось Y одинакова для всех пяти сценариев этой территории, включая высокий спрос.
      </desc>
      <defs>
        <pattern id={patternId} width="8" height="8" patternUnits="userSpaceOnUse">
          <path d="M-2 2L2 -2M0 8L8 0M6 10L10 6" stroke="var(--color-ink)" strokeWidth="0.7" opacity="0.2" />
        </pattern>
      </defs>
      <Axis scale={scale} domain={HISTORY_DOMAIN} />
      {bands.map((band, index) => (
        <path key={band.id} d={band.path} fill={OIL_VAR[index]}
          opacity={props.oil !== "all" && band.id !== props.oil ? 0.18 : 0.92} />
      ))}
      <rect x={forecastX} y={PT} width={W - PR - forecastX} height={H - PT - PB}
        fill={`url(#${patternId})`} pointerEvents="none" aria-hidden="true" />
      <line x1={forecastX} x2={forecastX} y1={PT} y2={H - PB}
        stroke="var(--color-ink)" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
      <text x={W - PR} y={18} textAnchor="end" fill="var(--color-muted)" fontSize="14">2026+</text>
      <Cursor year={props.year} domain={HISTORY_DOMAIN} />
      <Scrub year={props.year} domain={HISTORY_DOMAIN} onYear={props.onYear}
        label={`Год корзины масел: ${context.place}`} />
    </svg>
  );
}

export function ScenarioChart({ range = "forecast", includeHigh = true, ...props }: ScenarioProps) {
  const descriptionId = useId();
  const context = names(props);
  const domain = range === "forecast" ? FORECAST_DOMAIN : HISTORY_DOMAIN;
  const allLines = useMemo(() => SCENARIOS.map((scenario) => ({
    ...scenario,
    values: ALL_YEARS.map((year) => slice(scenario.id, year, props.stateId, props.oil).kg),
  })), [props.stateId, props.oil]);
  // The selected high path always remains visible, even if the comparison
  // toggle excludes it; selecting a scenario must never hide its own line.
  const showHigh = includeHigh || props.scenario === "high";
  const plotted = useMemo(() => {
    const visible = allLines.filter((line) => line.id !== "high" || showHigh);
    const offset = domain.start - FIRST_YEAR;
    const max = Math.max(0, ...visible.flatMap((line) => line.values.slice(offset)));
    const scale = axisScale(max * 1.08);
    return {
      scale,
      history: range === "all"
        ? linePath(allLines[0].values.slice(0, FORK_YEAR - FIRST_YEAR + 1), FIRST_YEAR, domain, scale.max)
        : null,
      branches: visible.map((line) => ({
        id: line.id,
        path: linePath(line.values.slice(FORK_YEAR - FIRST_YEAR), FORK_YEAR, domain, scale.max),
      })),
    };
  }, [allLines, showHigh, range, domain]);
  const fork = xOf(FORK_YEAR, domain);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="group"
      aria-label={`Сценарии: ${context.place}, ${context.oil}, ${domain.start}–${domain.end}, кг на человека в год`}
      aria-describedby={descriptionId}>
      <desc id={descriptionId}>
        До 2025 года — одна общая реконструкция, после — выбранные сценарии.
        {showHigh ? " Высокий спрос включён в сравнение и масштаб." : " Высокий спрос исключён только из этого сравнения и масштаба."}
        Линии показывают оценки модели, а не официальные прогнозы по штатам.
      </desc>
      <Axis scale={plotted.scale} domain={domain} />
      {range === "all" && (
        <line x1={fork} x2={fork} y1={PT} y2={H - PB}
          stroke="var(--color-muted)" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
      )}
      {plotted.history && (
        <path d={plotted.history} fill="none" stroke="var(--color-muted)"
          strokeWidth="2" vectorEffect="non-scaling-stroke" />
      )}
      {plotted.branches.map((line) => {
        const active = line.id === props.scenario;
        return (
          <path key={line.id} d={line.path} fill="none" stroke={SC_VAR[line.id]}
            strokeWidth={active ? 2.6 : 1.5} strokeDasharray={DASH[line.id]}
            opacity={active ? 1 : 0.8} vectorEffect="non-scaling-stroke" />
        );
      })}
      <Cursor year={props.year} domain={domain} />
      <Scrub year={props.year} domain={domain} onYear={props.onYear}
        label={`Год сценария: ${context.place}, ${context.oil}`} />
    </svg>
  );
}

function Cursor({ year, domain }: { year: number; domain: Domain }) {
  if (year < domain.start || year > domain.end) return null;
  return <line x1={xOf(year, domain)} x2={xOf(year, domain)} y1={PT} y2={H - PB}
    stroke="var(--color-ink)" strokeWidth="1" vectorEffect="non-scaling-stroke" pointerEvents="none" />;
}

function Axis({ scale, domain }: { scale: ReturnType<typeof axisScale>; domain: Domain }) {
  const yearTicks = domain.start === FORK_YEAR ? [2025, 2027, 2030, 2035] : [1947, 1970, 1991, 2025, 2035];
  const format = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 });
  return (
    <g className="fill-muted" fontSize="14" pointerEvents="none" aria-hidden="true">
      <text x={PL} y={18}>кг/чел в год</text>
      {scale.ticks.map((tick) => (
        <g key={tick}>
          <line x1={PL} x2={W - PR} y1={yOf(tick, scale.max)} y2={yOf(tick, scale.max)}
            stroke="var(--color-line)" strokeWidth="0.5" vectorEffect="non-scaling-stroke" />
          <text x={PL - 8} y={yOf(tick, scale.max) + 5} textAnchor="end">{format.format(tick)}</text>
        </g>
      ))}
      {yearTicks.map((year) => (
        <text key={year} x={xOf(year, domain)} y={H - 10} textAnchor="middle">{year}</text>
      ))}
    </g>
  );
}

function Scrub({ year, domain, onYear, label }: {
  year: number; domain: Domain; onYear: (year: number) => void; label: string;
}) {
  const current = Math.min(domain.end, Math.max(domain.start, year));
  function release(event: PointerEvent<SVGRectElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }
  return (
    <rect x={PL} y={PT} width={W - PL - PR} height={H - PT - PB}
      fill="transparent" style={{ cursor: "ew-resize", touchAction: "none" }}
      role="slider" tabIndex={0} aria-label={label}
      aria-orientation="horizontal" aria-valuemin={domain.start} aria-valuemax={domain.end}
      aria-valuenow={current} aria-valuetext={year < domain.start || year > domain.end ? `Выбранный год ${year} вне диапазона графика` : String(year)}
      onKeyDown={(event) => {
        const next = event.key === "ArrowRight" || event.key === "ArrowUp" ? current + 1
          : event.key === "ArrowLeft" || event.key === "ArrowDown" ? current - 1
            : event.key === "Home" ? domain.start : event.key === "End" ? domain.end : null;
        if (next !== null) {
          event.preventDefault();
          onYear(Math.max(domain.start, Math.min(domain.end, next)));
        }
      }}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        move(event, domain, onYear);
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event, domain, onYear);
      }}
      onPointerUp={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) move(event, domain, onYear);
        release(event);
      }}
      onPointerCancel={release}
    />
  );
}

function move(event: PointerEvent<SVGRectElement>, domain: Domain, onYear: (year: number) => void) {
  const svg = event.currentTarget.ownerSVGElement;
  if (!svg) return;
  const bounds = svg.getBoundingClientRect();
  if (bounds.width <= 0) return;
  const x = ((event.clientX - bounds.left) / bounds.width) * W;
  const fraction = Math.min(1, Math.max(0, (x - PL) / (W - PL - PR)));
  onYear(Math.round(domain.start + fraction * (domain.end - domain.start)));
}

