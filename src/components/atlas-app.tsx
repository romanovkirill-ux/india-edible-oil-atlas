import { useEffect, useState, type ReactNode } from "react";
import { Download, Pause, Play, ChevronLeft, ChevronRight } from "lucide-react";
import { IndiaMap } from "@/components/india-map";
import { BasketChart, ScenarioChart } from "@/components/oil-chart";
import { SunflowerAllocationNotice } from "@/components/sunflower-allocation-notice";
import { basket, OILS, rankStates, SCENARIOS, slice, stateById, STATES, type OilId, type ScenarioId } from "@/data/model";
import { MODEL_DISCLOSURES, SOURCES, valueProvenance } from "@/data/provenance";
import { getColorStep, getMapScale, type MapMetric } from "@/lib/map-scale";
import { formatPopulation } from "@/lib/presentation";
import { buildSliceCsv } from "@/lib/export";

const nf1 = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
const MAP_INSTRUCTION = "Выберите территорию на карте или в списке. Карта доступна с клавиатуры.";
const territories = [...STATES].sort((a, b) => a.ru.localeCompare(b.ru, "ru"));
const sourceStatuses = {
  verified_scope: "Проверен охват",
  partially_verified: "Частично сверено",
  reference_only: "Для следующего этапа",
  unverified: "Требует сверки",
  model_assumption: "Предположение модели",
};
const confidenceLabels = {
  source_linked: "Национальный итог сверён",
  modelled: "Модельное значение",
  unverified: "Требует сверки с источником",
};

function showValue(value: number, metric: MapMetric) {
  return metric === "share" ? nf1.format(value * 100) : metric === "kt" && value >= 10 ? nf0.format(value) : nf1.format(value);
}

export function AtlasApp() {
  const [year, setYear] = useState(2025);
  const [oil, setOil] = useState<OilId | "all">("all");
  const [scenario, setScenario] = useState<ScenarioId>("sea");
  const [metric, setMetric] = useState<MapMetric>("kg");
  const [stateId, setStateId] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(800);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [chartRange, setChartRange] = useState<"forecast" | "all">("forecast");
  const [includeHigh, setIncludeHigh] = useState(true);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => {
      setReducedMotion(media.matches);
      if (media.matches) setPlaying(false);
    };
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!playing || reducedMotion) return;
    const id = window.setInterval(() => setYear((value) => Math.min(2035, value + 1)), speed);
    return () => window.clearInterval(id);
  }, [playing, reducedMotion, speed]);

  useEffect(() => {
    if (year === 2035) setPlaying(false);
  }, [year]);

  const scale = getMapScale(metric, oil);
  const effectiveMetric = scale.metric;
  const place = stateId ? stateById(stateId) : null;
  const placeName = place?.ru ?? "Вся Индия";
  const oilName = oil === "all" ? "Все масла" : OILS.find((item) => item.id === oil)!.ru;
  const here = slice(scenario, year, stateId, oil);
  const selectedStep = stateId ? getColorStep(here[effectiveMetric], scale) : null;
  const selectedBin = selectedStep === null ? null : scale.bins[selectedStep];
  const activeSc = SCENARIOS.find((item) => item.id === scenario)!;
  const ranks = rankStates(scenario, year, oil, effectiveMetric);
  const mix = basket(scenario, year, stateId);
  const passport = valueProvenance({ year, oil, scenario, stateId, metric: effectiveMetric });
  const forecast = year > 2025;
  const mapInfoId = hover ?? stateId;
  const mapInfoValue = hover ? slice(scenario, year, hover, oil) : stateId ? here : null;

  function selectYear(value: number) {
    setPlaying(false);
    setYear(Math.max(1947, Math.min(2035, value)));
  }
  function selectOil(value: OilId | "all") {
    setOil(value);
    if (value === "all" && metric === "share") setMetric("kg");
  }
  function selectScenario(value: ScenarioId) {
    setScenario(value);
    if (value === "high") setIncludeHigh(true);
  }
  function togglePlayback() {
    if (playing) return setPlaying(false);
    if (reducedMotion) return;
    if (year >= 2035) setYear(1947);
    setPlaying(true);
  }
  function exportSlice() {
    const blob = new Blob(["\uFEFF", buildSliceCsv({ year, oil, scenario })], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "india-oils-" + year + "-" + oil + "-" + scenario + ".csv";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <main className="min-h-screen bg-bg text-ink">
      <div className="h-1 bg-accent" />
      <header className="border-b border-line">
        <div className="mx-auto max-w-6xl px-4 py-5 sm:py-7">
          <p className="mb-2 text-xs font-medium tracking-[0.16em] text-accent uppercase">Индия · 1947—2035</p>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h1 className="text-3xl leading-tight sm:text-4xl">Тел · Атлас растительных масел</h1>
            <a className="text-sm text-accent underline underline-offset-4" href="#sources" onClick={(event) => {
              event.preventDefault();
              document.getElementById("sources")?.scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth" });
            }}>Методика и источники</a>
          </div>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted">
            Национальная доступность масел, её модельное распределение по территориям и авторские сценарии.
            Все значения по штатам — реконструкция; индивидуальная калибровка ещё предстоит.
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-4">
        <section aria-label="Параметры карты" className="rounded-2xl border border-line bg-surface p-4">
          <div className="grid gap-4 lg:grid-cols-[1.3fr_1fr_1fr]">
            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="atlas-year" className="text-sm font-medium">Год модели <strong className="ml-1 text-xl tabular-nums" data-testid="selected-year">{year}</strong></label>
                <div className="flex items-center gap-1">
                  <button type="button" className="icon-btn" aria-label="Предыдущий год" disabled={year === 1947} onClick={() => selectYear(year - 1)}><ChevronLeft size={18} /></button>
                  <button type="button" className="icon-btn" aria-label={playing ? "Остановить воспроизведение" : "Воспроизвести годы"} disabled={reducedMotion} title={reducedMotion ? "Включён режим уменьшения анимации: используйте шаг по годам" : "Воспроизведение"} onClick={togglePlayback}>
                    {playing ? <Pause size={17} /> : <Play size={17} />}
                  </button>
                  <button type="button" className="icon-btn" aria-label="Следующий год" disabled={year === 2035} onClick={() => selectYear(year + 1)}><ChevronRight size={18} /></button>
                </div>
              </div>
              <input id="atlas-year" type="range" min={1947} max={2035} value={year} aria-label="Год" onChange={(event) => selectYear(Number(event.target.value))} />
              <div className="flex items-center justify-between text-xs text-muted">
                <span>1947</span>
                <label>Шаг <select aria-label="Скорость воспроизведения" value={speed} onChange={(event) => setSpeed(Number(event.target.value))} className="rounded border border-line bg-surface px-1 py-1"><option value={350}>0,35 с</option><option value={800}>0,8 с</option><option value={1500}>1,5 с</option></select></label>
                <span>2035</span>
              </div>
            </div>
            <div>
              <label className="field-label" htmlFor="atlas-oil">Масло</label>
              <select id="atlas-oil" className="field-select" value={oil} onChange={(event) => selectOil(event.target.value as OilId | "all")}>
                <option value="all">Все масла</option>
                {OILS.map((item) => <option key={item.id} value={item.id}>{item.ru}</option>)}
              </select>
              <div className="mt-2 grid grid-cols-3 gap-2" role="group" aria-label="Показатель карты">
                <MetricButton active={effectiveMetric === "kg"} onClick={() => setMetric("kg")}>кг/чел.</MetricButton>
                <MetricButton active={effectiveMetric === "kt"} onClick={() => setMetric("kt")}>тыс. т</MetricButton>
                <MetricButton active={effectiveMetric === "share"} disabled={oil === "all"} onClick={() => setMetric("share")}>доля, %</MetricButton>
              </div>
            </div>
            <div>
              <label className="field-label" htmlFor="atlas-scenario">Сценарий после 2025 года</label>
              <select id="atlas-scenario" className="field-select" value={scenario} onChange={(event) => selectScenario(event.target.value as ScenarioId)}>
                {SCENARIOS.map((item) => <option key={item.id} value={item.id}>{item.ru}</option>)}
              </select>
              <p className="mt-2 text-xs leading-relaxed text-muted">{forecast ? activeSc.hint : "До 2025 года история одинакова для всех сценариев."}</p>
            </div>
          </div>
        </section>

        <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-[minmax(0,1fr)_21rem] lg:items-start">
          <section aria-label="Карта потребления" className="min-w-0 rounded-2xl border border-line bg-surface p-3 sm:p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-accent">{forecast ? "Авторский сценарий" : "Распределение модели · фактический рейтинг не установлен"}</p>
                <h2 className="mt-1 text-2xl" data-testid="map-title">{placeName}</h2>
                <p className="mt-1 text-sm text-muted">{oilName} · {passport.periodLabel}</p>
              </div>
              <div className="min-w-0 max-w-full sm:w-56">
                <label htmlFor="atlas-state" className="field-label">Выбрать территорию</label>
                <select id="atlas-state" className="field-select" value={stateId ?? ""} onChange={(event) => { setStateId(event.target.value || null); setHover(null); }}>
                  <option value="">Вся Индия</option>
                  {territories.map((item) => <option key={item.id} value={item.id}>{item.ru}</option>)}
                </select>
              </div>
            </div>
            {oil === "sun" && year === 2025 && <SunflowerAllocationNotice />}
            <div className="mt-3 grid min-h-10 rounded-lg bg-bg px-3 py-2 text-sm">
              <span className="invisible col-start-1 row-start-1" aria-hidden="true">{MAP_INSTRUCTION}</span>
              <span className="col-start-1 row-start-1" data-testid="hover-info">
                {mapInfoId && mapInfoValue ? <><strong>{stateById(mapInfoId)?.ru}</strong> · {showValue(mapInfoValue[effectiveMetric], effectiveMetric)} {scale.unit}</> : MAP_INSTRUCTION}
              </span>
            </div>
            <IndiaMap year={year} oil={oil} scenario={scenario} metric={effectiveMetric} selected={stateId} hover={hover} onSelect={(id) => { setStateId((current) => current === id ? null : id); setHover(null); }} onHover={setHover} />
            <div className="mt-2 border-t border-line pt-3" data-testid="map-legend" aria-label={"Фиксированная шкала: " + scale.unit}>
              <p className="text-sm font-medium">Цвет расчётной оценки: {scale.unit}</p>
              <div className={"mt-2 grid gap-2 " + (scale.bins.length === 9 ? "grid-cols-3" : "grid-cols-4 sm:grid-cols-7")}>
                {scale.bins.map((bin) => (
                  <div
                    key={bin.step}
                    className="map-legend-bin min-w-0 text-xs tabular-nums"
                    data-testid="map-legend-bin"
                    data-step={bin.step}
                    data-active={selectedStep === bin.step ? "true" : "false"}
                    aria-current={selectedStep === bin.step ? "true" : undefined}
                  >
                    <span
                      className="mb-1 block h-3 rounded-sm"
                      style={{ background: bin.color }}
                      data-testid="map-legend-swatch"
                      aria-hidden="true"
                    />
                    <span>{bin.label}</span>
                  </div>
                ))}
              </div>
              {selectedBin && (
                <p className="mt-2 text-sm tabular-nums" data-testid="map-legend-selection" aria-live="polite" aria-atomic="true">
                  <strong>{placeName}:</strong> {showValue(here[effectiveMetric], effectiveMetric)} {scale.unit} → {selectedBin.label}
                </p>
              )}
              <p className="mt-2 text-xs leading-relaxed text-muted">{scale.description}</p>
            </div>
            <details className="mt-3 text-xs leading-relaxed text-muted">
              <summary className="cursor-pointer">Границы и малые территории</summary>
              <p className="mt-2">Наследованная подложка: Ладакх включён в Джамму и Кашмир; Дадра и Нагархавели и Даман и Диу показаны раздельно. История пересчитана на эти единицы. Малые территории выделены маркерами, вынесенные маркеры соединены с контурами.</p>
            </details>
          </section>

          <aside className="flex min-w-0 flex-col gap-4">
            <section aria-label="Выбранный показатель" className="rounded-2xl border border-line bg-surface p-4">
              <p className="text-xs leading-relaxed text-accent" data-testid="value-status">{passport.label}</p>
              <p className="mt-1 text-xs font-medium text-muted" data-testid="value-confidence">{confidenceLabels[passport.confidence]}</p>
              <h2 className="mt-2 text-xl">{placeName}</h2>
              <p className="mt-1 text-xs text-muted">{oilName} · {passport.periodLabel}</p>
              <p className="mt-4 text-4xl leading-none tabular-nums" data-testid="metric-value">{showValue(here[effectiveMetric], effectiveMetric)}</p>
              <p className="mt-1 text-sm text-muted" data-testid="metric-unit">{scale.unit}</p>
              <dl className="mt-4 grid grid-cols-2 gap-x-3 gap-y-2 border-t border-line pt-3 text-sm">
                <dt className="text-muted">Объём</dt><dd className="text-right tabular-nums">{showValue(here.kt, "kt")} тыс. т</dd>
                <dt className="text-muted">На человека</dt><dd className="text-right tabular-nums">{showValue(here.kg, "kg")} кг/год</dd>
                <dt className="text-muted">Население</dt><dd className="text-right tabular-nums" data-testid="population">{formatPopulation(here.popM)}</dd>
                {oil !== "all" && <><dt className="text-muted">Доля в корзине</dt><dd className="text-right tabular-nums">{showValue(here.share, "share")}%</dd></>}
              </dl>
              <div className="mt-4 flex h-3 overflow-hidden rounded-full" aria-label="Состав корзины">
                {mix.map((item) => <span key={item.id} style={{ width: item.share * 100 + "%", background: "var(--color-oil-" + item.id + ")" }} title={item.ru + ": " + showValue(item.share, "share") + "%"} />)}
              </div>
              <details className="mt-4 border-t border-line pt-3 text-xs leading-relaxed">
                <summary className="cursor-pointer font-medium">Как получено значение</summary>
                {passport.familyLabel && <p className="mt-2">Региональный шаблон: {passport.familyLabel}. Он общий для нескольких территорий.</p>}
                <ul className="mt-2 list-disc space-y-2 pl-4 text-muted">{passport.limitations.map((text) => <li key={text}>{text}</li>)}</ul>
                <ul className="mt-3 space-y-2">{passport.sourceIds.map((id) => {
                  const source = SOURCES.find((item) => item.id === id);
                  return source ? <li key={id}>{source.url ? <a href={source.url} target="_blank" rel="noreferrer" className="text-accent underline">{source.title}</a> : <span>{source.title} — требуется сверка</span>}</li> : null;
                })}</ul>
              </details>
              <button type="button" className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg border border-line px-3 py-2 text-sm" onClick={exportSlice}><Download size={16} /> Скачать срез по территориям</button>
            </section>

            <section className="rounded-2xl border border-line bg-surface p-4" aria-label="Рейтинг территорий">
              <h2 className="text-xl">Первые десять по модели</h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">{scale.unit} · {oilName.toLowerCase()}. Рейтинг модельный; близкие значения не доказывают различие реального спроса.</p>
              <ol className="mt-3 space-y-1">
                {ranks.slice(0, 10).map((row) => <li key={row.id}>
                  <button type="button" className={"flex min-h-10 w-full items-center justify-between gap-2 rounded-lg px-2 py-2 text-left text-sm " + (stateId === row.id ? "bg-bg font-medium" : "hover:bg-bg")} onClick={() => { setStateId(row.id); setHover(null); }}>
                    <span><span className="mr-2 text-xs text-muted">{row.rank}</span>{row.ru}</span>
                    <span className="shrink-0 tabular-nums">{showValue(row[effectiveMetric], effectiveMetric)}</span>
                  </button>
                </li>)}
              </ol>
              <p className="mt-2 text-xs text-muted">Все 36 территорий доступны в списке над картой.</p>
            </section>
          </aside>
        </div>

        <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-2">
          <section className="min-w-0 rounded-2xl border border-line bg-surface p-4">
            <h2 className="text-2xl">Корзина · {placeName}</h2>
            <p className="mb-2 mt-1 text-sm text-muted">Все масла, кг/чел. · {activeSc.ru}</p>
            <BasketChart scenario={scenario} oil={oil} stateId={stateId} year={year} onYear={selectYear} />
            <p className="mt-2 text-xs leading-relaxed text-muted">Штриховка — сценарий с 2026 года. Шкала фиксирована для территории и учитывает высокий спрос. Выбранное масло выделено цветом.</p>
            <ul className="mt-3 flex flex-wrap gap-x-3 gap-y-2 text-xs text-muted">
              {OILS.map((item) => <li key={item.id}><button type="button" className="inline-flex min-h-8 items-center gap-1" aria-pressed={oil === item.id} onClick={() => selectOil(item.id)}><i className="inline-block h-2 w-2 rounded-full" style={{ background: "var(--color-oil-" + item.id + ")" }} />{item.ru}</button></li>)}
            </ul>
          </section>
          <section className="min-w-0 rounded-2xl border border-line bg-surface p-4">
            <h2 className="text-2xl">Сценарии · {placeName}</h2>
            <p className="mt-1 text-sm text-muted">{oilName} · кг/чел.</p>
            <div className="my-3 flex flex-wrap items-center gap-2">
              <MetricButton active={chartRange === "forecast"} onClick={() => setChartRange("forecast")}>2025–2035</MetricButton>
              <MetricButton active={chartRange === "all"} onClick={() => setChartRange("all")}>Вся история</MetricButton>
              <label className="ml-1 inline-flex min-h-10 items-center gap-2 text-xs"><input type="checkbox" checked={includeHigh} disabled={scenario === "high"} onChange={(event) => setIncludeHigh(event.target.checked)} /> Высокий спрос</label>
            </div>
            <ScenarioChart scenario={scenario} oil={oil} stateId={stateId} year={year} onYear={selectYear} range={chartRange} includeHigh={includeHigh} />
            <p className="mt-2 text-xs leading-relaxed text-muted">{chartRange === "forecast" ? "Увеличенный прогнозный период 2025–2035." : "Общая история до 2025 года и последующие сценарные ветви."} Шкала Y зависит от включённых линий.</p>
            <div className="mt-3 flex flex-wrap gap-2">{SCENARIOS.map((item) => <button key={item.id} type="button" aria-pressed={scenario === item.id} className={"rounded-lg border px-2 py-2 text-xs " + (scenario === item.id ? "border-accent bg-bg" : "border-line")} onClick={() => selectScenario(item.id)}><i className="mr-1 inline-block h-2 w-3" style={{ background: "var(--color-sc-" + item.id + ")" }} />{item.ru}</button>)}</div>
            <details className="mt-3 text-xs">
              <summary className="cursor-pointer font-medium">Сравнить значения в таблице</summary>
              <div className="mt-2 overflow-x-auto"><table className="w-full text-left tabular-nums"><caption className="sr-only">Сценарные значения для выбранной территории и масла</caption><thead><tr><th className="py-2">Сценарий</th><th className="py-2 text-right">2030, кг/чел.</th><th className="py-2 text-right">2035, кг/чел.</th><th className="py-2 text-right">2035, тыс. т</th></tr></thead><tbody>{SCENARIOS.map((item) => <tr key={item.id} className="border-t border-line"><th className="py-2 pr-2 font-normal"><button type="button" className="min-h-8 text-left" onClick={() => selectScenario(item.id)}>{item.ru}</button></th>{[2030, 2035].map((point) => <td key={point} className="py-2 pl-2 text-right">{nf1.format(slice(item.id, point, stateId, oil).kg)}</td>)}<td className="py-2 pl-2 text-right">{showValue(slice(item.id, 2035, stateId, oil).kt, "kt")}</td></tr>)}</tbody></table></div>
            </details>
          </section>
        </div>

        <section className="mt-4 rounded-2xl border border-line bg-surface p-4 sm:p-5" aria-label="Предположения сценариев">
          <h2 className="text-2xl">Что меняется в сценариях</h2>
          <p className="mt-2 text-sm leading-relaxed text-muted">Национальный уровень и будущие доли масел заданы автором модели. Название организации в источниках не означает воспроизведения её прогноза.</p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{SCENARIOS.map((item) => <details key={item.id} className="rounded-xl border border-line p-3"><summary className="cursor-pointer text-sm font-medium">{item.ru}{item.warn ? " · высокий условный вариант" : ""}</summary><p className="mt-2 text-xs leading-relaxed text-muted">{item.hint}</p><p className="mt-2 text-xs leading-relaxed">{item.source}</p></details>)}</div>
        </section>

        <section id="sources" className="mt-4 scroll-mt-4 rounded-2xl border border-line bg-surface p-4 sm:p-5">
          <h2 className="text-2xl">Методика и источники</h2>
          <div className="mt-3 grid gap-4 lg:grid-cols-2">
            <div>
              <h3 className="text-lg">Как читать карту</h3>
              <ul className="mt-2 list-disc space-y-2 pl-4 text-sm leading-relaxed text-muted">{MODEL_DISCLOSURES.map((text) => <li key={text}>{text}</li>)}</ul>
            </div>
            <div>
              <h3 className="text-lg">Реестр оснований модели</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">Статус относится к указанной проверке источника. Он не подтверждает автоматически все числа атласа.</p>
              <div className="mt-3 space-y-2">{SOURCES.map((source) => <details key={source.id} className="rounded-xl border border-line p-3"><summary className="cursor-pointer text-sm"><span>{source.title}</span><span className="mt-1 block text-xs text-muted">{sourceStatuses[source.status]}</span></summary><p className="mt-2 text-xs leading-relaxed text-muted">{source.note}</p>{source.url && <a className="mt-2 inline-block text-xs text-accent underline" href={source.url} target="_blank" rel="noreferrer">Открыть источник</a>}</details>)}</div>
            </div>
          </div>
        </section>
        <footer className="flex flex-wrap items-center justify-between gap-3 px-1 py-5 text-xs text-muted">
          <span>Тел · Региональная реконструкция и сценарии</span>
          <a className="text-accent underline" href="https://github.com/romanovkirill-ux/india-edible-oil-atlas" target="_blank" rel="noreferrer">Код, методология и история проекта</a>
        </footer>
      </div>
    </main>
  );
}

function MetricButton({ active, disabled, onClick, children }: { active: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" aria-pressed={active} disabled={disabled} onClick={onClick} className={"min-h-10 rounded-lg border px-2 py-2 text-sm " + (disabled ? "cursor-not-allowed border-line text-muted opacity-40" : active ? "border-accent bg-accent text-accent-ink" : "border-line bg-surface hover:bg-bg")}>{children}</button>;
}

