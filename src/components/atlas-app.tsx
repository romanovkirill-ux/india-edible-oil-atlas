import { useEffect, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";
import { IndiaMap } from "@/components/india-map";
import { BasketChart, ScenarioChart } from "@/components/oil-chart";
import {
  basket,
  OILS,
  rankStates,
  SCENARIOS,
  slice,
  stateById,
  type OilId,
  type ScenarioId,
} from "@/data/model";

type Metric = "kg" | "kt" | "share";

const nf1 = new Intl.NumberFormat("ru-RU", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const nf0 = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });

function kg(n: number) {
  return nf1.format(n);
}
function kt(n: number) {
  if (n < 10) return nf1.format(n);
  return nf0.format(n);
}
function pct(n: number) {
  return nf1.format(n * 100);
}

export function AtlasApp() {
  const [year, setYear] = useState(2025);
  const [oil, setOil] = useState<OilId | "all">("all");
  const [scenario, setScenario] = useState<ScenarioId>("sea");
  const [metric, setMetric] = useState<Metric>("kg");
  const [stateId, setStateId] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const id = window.setInterval(() => {
      setYear((y) => {
        if (y >= 2035) {
          setPlaying(false);
          return y;
        }
        return y + 1;
      });
    }, 160);
    return () => window.clearInterval(id);
  }, [playing]);

  const focusId = hover ?? stateId;
  const place = focusId ? stateById(focusId) : null;
  const here = slice(scenario, year, stateId, oil);
  const india = slice(scenario, year, null, "all");
  const activeSc = SCENARIOS.find((s) => s.id === scenario)!;
  const ranks = rankStates(scenario, year, oil, metric === "share" && oil === "all" ? "kg" : metric);
  const mix = basket(scenario, year, stateId);
  const forecast = year >= 2026;

  function play() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (year >= 2035) setYear(1947);
    setPlaying(true);
  }

  return (
    <main className="min-h-screen bg-bg text-ink">
      <div className="h-1 bg-accent" />
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-5 sm:py-7">
          <p className="text-xs font-medium tracking-[0.18em] text-accent uppercase">
            Индия · 1947—2035
          </p>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <h1 className="font-display text-4xl leading-none text-ink sm:text-5xl">Тел</h1>
            <p className="max-w-xl text-sm leading-relaxed text-muted">
              Растительные масла по штатам. История до 2025 года общая. Дальше карта идёт
              по выбранному прогнозу.
            </p>
          </div>
        </div>
      </header>

      <div className="mx-auto grid min-w-0 max-w-6xl gap-4 px-4 py-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
        <section className="order-2 min-w-0 rounded-2xl border border-line bg-surface p-3 lg:order-1 sm:p-4">
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <h2 className="font-display text-2xl">
              {place ? place.ru : "Вся Индия"}
            </h2>
            <p className="text-right text-sm tabular-nums text-muted">
              {year}
              {forecast ? " · прогноз" : " · история"}
            </p>
          </div>
          <p className="mb-3 text-sm leading-relaxed text-muted">
            {place
              ? place.note
              : "Сумма штатов сведена к национальному контрольному итогу. Наведите на штат или выберите его."}
          </p>
          <IndiaMap
            year={year}
            oil={oil}
            scenario={scenario}
            metric={metric === "share" && oil === "all" ? "kg" : metric}
            selected={stateId}
            hover={hover}
            onSelect={(id) => setStateId((cur) => (cur === id ? null : id))}
            onHover={setHover}
          />
          <div className="mt-2 flex items-center gap-2 text-xs text-muted">
            <span>меньше</span>
            <span className="flex h-2 flex-1 overflow-hidden rounded-full">
              <span className="h-full flex-1 bg-step-0" />
              <span className="h-full flex-1 bg-step-1" />
              <span className="h-full flex-1 bg-step-2" />
              <span className="h-full flex-1 bg-step-3" />
              <span className="h-full flex-1 bg-step-4" />
              <span className="h-full flex-1 bg-step-5" />
              <span className="h-full flex-1 bg-step-6" />
            </span>
            <span>больше</span>
          </div>
          <p className="mt-1 text-xs text-muted">
            Цвет — {metric === "kt" ? "тысячи тонн" : metric === "share" ? "доля масла в корзине штата" : "кг на человека в год"}
            {oil === "all" ? ", все масла" : `, ${OILS.find((o) => o.id === oil)?.ru.toLowerCase()}`}.
            Крошечные территории увеличены кружком.
          </p>
        </section>

        <aside className="order-1 flex min-w-0 flex-col gap-3 lg:order-2">
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs tracking-wide text-muted uppercase">Год</p>
                <p className="font-display text-4xl tabular-nums leading-none">{year}</p>
              </div>
              <button
                type="button"
                onClick={play}
                className="inline-flex h-11 items-center gap-2 rounded-full bg-accent px-4 text-sm font-medium text-accent-ink"
              >
                {playing ? <Pause size={16} /> : <Play size={16} />}
                {playing ? "Пауза" : "Пуск"}
              </button>
            </div>
            <input
              type="range"
              min={1947}
              max={2035}
              value={year}
              aria-label="Год"
              onChange={(e) => {
                setPlaying(false);
                setYear(Number(e.target.value));
              }}
            />
            <p className="text-xs leading-relaxed text-muted">
              До 2025 сценарий не меняет карту. Сдвиньте ползунок дальше — или проведите по графику.
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-4">
            <p className="mb-2 text-xs tracking-wide text-muted uppercase">Масло</p>
            <div className="flex w-full min-w-0 gap-2 overflow-x-auto pb-1">
              <Chip on={oil === "all"} onClick={() => setOil("all")}>
                Все
              </Chip>
              {OILS.map((o) => (
                <Chip key={o.id} on={oil === o.id} onClick={() => setOil(o.id)}>
                  <i
                    className="mr-1.5 inline-block h-2 w-2 rounded-full"
                    style={{ background: `var(--color-oil-${o.id})` }}
                  />
                  {o.ru}
                </Chip>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <MetricBtn on={metric === "kg"} onClick={() => setMetric("kg")} label="кг/чел" />
              <MetricBtn on={metric === "kt"} onClick={() => setMetric("kt")} label="тыс. т" />
              <MetricBtn
                on={metric === "share"}
                onClick={() => setMetric("share")}
                label="доля"
                disabled={oil === "all"}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-4">
            <p className="mb-2 text-xs tracking-wide text-muted uppercase">Прогноз</p>
            <div className="flex flex-col gap-2">
              {SCENARIOS.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setScenario(sc.id)}
                  className={`min-h-11 rounded-xl border px-3 py-2 text-left ${
                    scenario === sc.id
                      ? "border-accent bg-accent text-accent-ink"
                      : "border-line bg-bg text-ink"
                  }`}
                >
                  <span className="block text-sm font-medium">{sc.ru}</span>
                  <span
                    className={`mt-0.5 block text-xs leading-snug ${
                      scenario === sc.id ? "text-accent-ink" : "text-muted"
                    }`}
                  >
                    {sc.hint}
                  </span>
                </button>
              ))}
            </div>
            {activeSc.warn && (
              <p className="mt-3 text-xs leading-relaxed text-accent">
                Этот путь — отметка, насколько цифра расходится с SEA, DFPD и OECD–FAO. Это не базовый прогноз.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-end justify-between gap-2">
              <div>
                <p className="text-xs tracking-wide text-muted uppercase">
                  {stateId ? stateById(stateId)?.ru : "Индия"} · {oil === "all" ? "все масла" : OILS.find((o) => o.id === oil)?.ru}
                </p>
                <p className="font-display text-4xl tabular-nums leading-none">{kg(here.kg)}</p>
                <p className="text-sm text-muted">кг на человека в год</p>
              </div>
              <div className="text-right text-sm tabular-nums">
                <p>{kt(here.kt)} тыс. т</p>
                <p className="text-muted">{pct(oil === "all" ? 1 : here.share)}% корзины</p>
                <p className="text-muted">{nf0.format(here.popM)} млн чел.</p>
              </div>
            </div>
            <div className="mt-3 flex h-3 overflow-hidden rounded-full">
              {mix.map((m) => (
                <span
                  key={m.id}
                  style={{ width: `${m.share * 100}%`, background: `var(--color-oil-${m.id})` }}
                  title={`${m.ru} ${pct(m.share)}%`}
                />
              ))}
            </div>
            {stateId && (
              <button
                type="button"
                className="mt-3 text-sm text-accent"
                onClick={() => setStateId(null)}
              >
                Показать всю Индию
              </button>
            )}
            <p className="mt-3 text-xs text-muted">
              Индия в этом году, все масла: {kg(india.kg)} кг/чел · {kt(india.kt)} тыс. т
            </p>
          </div>
        </aside>
      </div>

      <div className="mx-auto grid min-w-0 max-w-6xl gap-4 px-4 pb-6 lg:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-line bg-surface p-4">
          <h2 className="font-display text-2xl">Корзина</h2>
          <p className="mb-2 text-sm text-muted">
            Кг на человека, {activeSc.ru}. Тусклые слои — невыбранные масла.
          </p>
          <BasketChart scenario={scenario} oil={oil} stateId={stateId} year={year} onYear={setYear} />
          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
            {OILS.map((o) => (
              <li key={o.id} className="inline-flex items-center gap-1">
                <i className="inline-block h-2 w-2 rounded-full" style={{ background: `var(--color-oil-${o.id})` }} />
                {o.ru}
              </li>
            ))}
          </ul>
        </section>
        <section className="min-w-0 rounded-2xl border border-line bg-surface p-4">
          <h2 className="font-display text-2xl">Развилка сценариев</h2>
          <p className="mb-2 text-sm text-muted">
            Одна история до 2025-го, дальше пять путей. Линия — кг выбранного ряда.
          </p>
          <ScenarioChart scenario={scenario} oil={oil} stateId={stateId} year={year} onYear={setYear} />
          <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted">
            {SCENARIOS.map((sc) => (
              <li key={sc.id}>
                <button type="button" className="inline-flex items-center gap-1" onClick={() => setScenario(sc.id)}>
                  <i className="inline-block h-2 w-3" style={{ background: `var(--color-sc-${sc.id})` }} />
                  {sc.ru}
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="mx-auto grid min-w-0 max-w-6xl gap-4 px-4 pb-10 lg:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-line bg-surface p-4">
          <h2 className="mb-3 font-display text-2xl">Штаты в этом году</h2>
          <ol className="flex flex-col">
            {ranks.slice(0, 10).map((row, i) => (
              <li key={row.id}>
                <button
                  type="button"
                  onClick={() => setStateId(row.id)}
                  className="flex min-h-11 w-full items-center gap-3 border-t border-line text-left"
                >
                  <span className="w-6 tabular-nums text-muted">{i + 1}</span>
                  <span className="flex-1 text-sm">{row.ru}</span>
                  <span className="text-sm tabular-nums">
                    {metric === "kt" ? `${kt(row.kt)} тыс. т` : metric === "share" && oil !== "all" ? `${pct(row.share)}%` : `${kg(row.kg)} кг`}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>

        <section className="min-w-0 rounded-2xl border border-line bg-surface p-4">
          <h2 className="mb-3 font-display text-2xl">2035, пять путей</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-muted">
                <tr>
                  <th className="py-2 font-medium">Сценарий</th>
                  <th className="py-2 font-medium">кг/чел</th>
                  <th className="py-2 font-medium">тыс. т</th>
                </tr>
              </thead>
              <tbody>
                {SCENARIOS.map((sc) => {
                  const s = slice(sc.id, 2035, stateId, oil);
                  const on = sc.id === scenario;
                  return (
                    <tr key={sc.id} className={on ? "text-ink" : "text-muted"}>
                      <td className="py-2">
                        <button type="button" className="text-left" onClick={() => setScenario(sc.id)}>
                          {sc.ru}
                        </button>
                      </td>
                      <td className="py-2 tabular-nums">{kg(s.kg)}</td>
                      <td className="py-2 tabular-nums">{kt(s.kt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Объём в тоннах растёт и от людей, и от килограммов. Население здесь — реконструкция по современным границам.
          </p>
        </section>
      </div>

      <section id="method" className="border-t border-line">
        <div className="mx-auto max-w-6xl px-4 py-8">
          <h2 className="font-display text-3xl">Как собраны числа</h2>
          <div className="mt-4 grid gap-6 text-sm leading-relaxed text-muted lg:grid-cols-2">
            <div className="flex flex-col gap-3">
              <p>
                Это не официальная статистика «килограмм по штату и маслу за каждый год с независимости».
                Такой панели не существует. Атлас — реконструкция с честными швами.
              </p>
              <p>
                <span className="text-ink">Национальный итог</span> в миллионах тонн с 2014 года повторяет
                таблицу availability/consumption DFPD (масло-год). 2001/02 и 2008/09 — SEA, Globoil 2023.
                До этого — форма ряда Economic Survey (кг съедобного масла плюс ванаспати), посаженная на
                физические тонны, чтобы штаты сходились в один итог.
              </p>
              <p>
                Economic Survey даёт более высокие кг на человека, чем тонны DFPD, делённые на население
                ООН/переписи. Разница — в знаменателе и в том, что ванаспати в Survey показан отдельно, а
                сырьё для него в маслах уже сидит. Атлас не складывает их дважды: ванаспати внутри пальмы,
                сои и прочих, как в таблицах SEA.
              </p>
              <p>
                <span className="text-ink">Доли масел</span> опираются на Globoil (2001/02, 2008/09, 2021/22)
                и на сдвиг 2011/12–2024/25 из Economic Times: пальма с 38,9% к 31,8%, соя с 15,6% к 24,7%,
                подсолнечное примерно с 6% к 11,6%. Категорию «рисовые отруби и прочие» SEA атлас разбирает
                на кокос, отруби, кунжут и остаток — это уже оценка, не строка отчёта.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              <p>
                <span className="text-ink">Штаты</span> получены методом IPF: национальные тонны по маслам и
                население штата × интенсивность держат поля таблицы, а кухня (горчичный север, кокосовая
                Керала, арахисовый Гуджарат, соевый центр, рафинированный юг) задаёт стартовые веса.
                Границы — современные. Телангана, Уттаракханд, Джаркханд и Чхаттисгарх отделены и в 1947-м.
                Ладакх на подложке ещё внутри Джамму и Кашмира. Дадра и Даман показаны раздельно.
              </p>
              <p>
                <span className="text-ink">OECD–FAO</span> пишет о пищевом использовании около 12,7 кг к 2034-му
                со своей базы ~10 кг. Это другой счёт, не availability DFPD (~20 кг). Сценарий переносит
                направление их outlook (медленный рост, меньше импортной пальмы, больше отечественного жмыха),
                а не обрушивает карту вдвое.
              </p>
              <p>
                <span className="text-ink">Высокий спрос</span> доводит душевое потребление до 40,3 кг к 2031-му,
                как во вторичном пересказе исследования NITI. Ни Economic Survey, ни USDA, ни OECD–FAO такой
                скачок не рисуют. Кнопка есть, чтобы масштаб расхождения был виден.
              </p>
              <p>
                Тысяча отдельных статей для этой панели не читалась и не притворяется прочитанной. Опора —
                системы, которые эти статьи обычно цитируют: Economic Survey, DFPD, SEA, NSS/HCES, перепись,
                FAO/OECD outlook, ICMR-NIN, NMEO. Менять веса кухни можно в модели, не ломая национальные якоря.
              </p>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function Chip({
  on,
  onClick,
  children,
}: {
  on: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex h-11 shrink-0 items-center rounded-full border px-3 text-sm ${
        on ? "border-ink bg-ink text-bg" : "border-line bg-bg text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function MetricBtn({
  on,
  onClick,
  label,
  disabled,
}: {
  on: boolean;
  onClick: () => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`h-11 rounded-xl border text-sm ${
        disabled
          ? "border-line text-muted opacity-50"
          : on
            ? "border-ink bg-ink text-bg"
            : "border-line bg-bg text-ink"
      }`}
    >
      {label}
    </button>
  );
}
