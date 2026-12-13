import type { PointerEvent } from "react";
import { OILS, SCENARIOS, type OilId, type ScenarioId, slice } from "@/data/model";

const W = 720;
const H = 248;
const PL = 44;
const PR = 12;
const PT = 16;
const PB = 28;

const OIL_VAR = [
  "var(--color-oil-palm)",
  "var(--color-oil-soy)",
  "var(--color-oil-mustard)",
  "var(--color-oil-sun)",
  "var(--color-oil-groundnut)",
  "var(--color-oil-coconut)",
  "var(--color-oil-rice)",
  "var(--color-oil-cotton)",
  "var(--color-oil-sesame)",
  "var(--color-oil-other)",
];

const SC_VAR: Record<ScenarioId, string> = {
  sea: "var(--color-sc-sea)",
  oecd: "var(--color-sc-oecd)",
  nmeo: "var(--color-sc-nmeo)",
  health: "var(--color-sc-health)",
  high: "var(--color-sc-high)",
};

const DASH: Record<ScenarioId, string> = {
  sea: "0",
  oecd: "5 3",
  nmeo: "2 3",
  health: "8 3 2 3",
  high: "1 3",
};

function years() {
  const ys: number[] = [];
  for (let y = 1947; y <= 2035; y++) ys.push(y);
  return ys;
}
const YS = years();

function xOf(i: number) {
  return PL + (i / (YS.length - 1)) * (W - PL - PR);
}
function yOf(v: number, max: number) {
  return PT + (1 - v / max) * (H - PT - PB);
}

type Props = {
  scenario: ScenarioId;
  oil: OilId | "all";
  stateId: string | null;
  year: number;
  onYear: (year: number) => void;
};

export function BasketChart(props: Props) {
  const rows = OILS.map((o) => YS.map((y) => slice(props.scenario, y, props.stateId, o.id).kg));
  const cum = YS.map(() => 0);
  let max = 0;
  const bands = rows.map((row) => {
    const bot: number[] = [];
    const top: number[] = [];
    row.forEach((v, i) => {
      bot.push(cum[i]);
      cum[i] += v;
      top.push(cum[i]);
      if (cum[i] > max) max = cum[i];
    });
    return { bot, top };
  });
  max = Math.max(4, max * 1.05);
  const yi = props.year - 1947;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Корзина масел по годам">
      {bands.map((b, oi) => {
        let d = `M${xOf(0)} ${yOf(b.top[0], max)}`;
        for (let i = 1; i < YS.length; i++) d += `L${xOf(i)} ${yOf(b.top[i], max)}`;
        for (let i = YS.length - 1; i >= 0; i--) d += `L${xOf(i)} ${yOf(b.bot[i], max)}`;
        d += "Z";
        const dim = props.oil !== "all" && OILS[oi].id !== props.oil;
        return <path key={OILS[oi].id} d={d} fill={OIL_VAR[oi]} opacity={dim ? 0.18 : 0.92} />;
      })}
      <line x1={xOf(yi)} x2={xOf(yi)} y1={PT} y2={H - PB} stroke="var(--color-ink)" strokeWidth="1" />
      <Axis max={max} />
      <Scrub onYear={props.onYear} />
    </svg>
  );
}

export function ScenarioChart(props: Props) {
  const lines = SCENARIOS.map((sc) => YS.map((y) => slice(sc.id, y, props.stateId, props.oil).kg));
  let max = 0;
  for (const line of lines) for (const v of line) if (v > max) max = v;
  max = Math.max(1, max * 1.08);
  const fork = 2025 - 1947;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Сценарии прогноза">
      <line
        x1={xOf(fork)}
        x2={xOf(fork)}
        y1={PT}
        y2={H - PB}
        stroke="var(--color-line)"
        strokeDasharray="3 3"
      />
      {lines.map((line, i) => {
        const sc = SCENARIOS[i];
        let d = `M${xOf(0)} ${yOf(line[0], max)}`;
        for (let k = 1; k < line.length; k++) d += `L${xOf(k)} ${yOf(line[k], max)}`;
        const active = sc.id === props.scenario;
        return (
          <path
            key={sc.id}
            d={d}
            fill="none"
            stroke={SC_VAR[sc.id]}
            strokeWidth={active ? 2.4 : 1.3}
            strokeDasharray={DASH[sc.id]}
            opacity={active ? 1 : 0.75}
          />
        );
      })}
      <line
        x1={xOf(props.year - 1947)}
        x2={xOf(props.year - 1947)}
        y1={PT}
        y2={H - PB}
        stroke="var(--color-ink)"
        strokeWidth="1"
      />
      <Axis max={max} />
      <Scrub onYear={props.onYear} />
    </svg>
  );
}

function Axis({ max }: { max: number }) {
  const ticks = [0, max / 2, max];
  return (
    <g className="fill-muted" style={{ fontSize: 11 }}>
      {ticks.map((t) => (
        <text key={t} x={PL - 6} y={yOf(t, max) + 4} textAnchor="end">
          {t >= 10 ? t.toFixed(0) : t.toFixed(1)}
        </text>
      ))}
      {[1947, 1991, 2025, 2035].map((y) => (
        <text key={y} x={xOf(y - 1947)} y={H - 8} textAnchor="middle">
          {y}
        </text>
      ))}
    </g>
  );
}

function Scrub({ onYear }: { onYear: (y: number) => void }) {
  return (
    <rect
      x={PL}
      y={PT}
      width={W - PL - PR}
      height={H - PT - PB}
      fill="transparent"
      style={{ cursor: "ew-resize" }}
      onPointerDown={(e) => move(e, onYear)}
      onPointerMove={(e) => {
        if (e.buttons) move(e, onYear);
      }}
    />
  );
}

function move(e: PointerEvent<SVGRectElement>, onYear: (y: number) => void) {
  const svg = e.currentTarget.ownerSVGElement;
  if (!svg) return;
  const r = svg.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * W;
  const t = (x - PL) / (W - PL - PR);
  const clamped = Math.min(1, Math.max(0, t));
  onYear(Math.round(1947 + clamped * (2035 - 1947)));
}
