import { rankStates, slice } from "../data/model.ts";
import { SOURCES, SUNFLOWER_ALLOCATION_WARNING } from "../data/provenance.ts";

const number = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const south = ["Andhra Pradesh", "Telangana", "Karnataka", "Kerala", "Tamil Nadu"];

/** A diagnosis of the preserved model, never a replacement consumption series. */
export function SunflowerAllocationNotice() {
  const up = slice("sea", 2025, "Uttar Pradesh", "sun");
  const tn = slice("sea", 2025, "Tamil Nadu", "sun");
  const india = slice("sea", 2025, null, "sun");
  const southShare = south.reduce((sum, state) => sum + slice("sea", 2025, state, "sun").kt, 0) / india.kt;
  const personRank = rankStates("sea", 2025, "sun", "kg").find((state) => state.id === "Uttar Pradesh")!.rank;
  const source = (id: string) => SOURCES.find((entry) => entry.id === id)!;
  return (
    <aside aria-label="Проверка распределения подсолнечного масла" data-testid="sunflower-allocation-notice" className="mt-3 rounded-xl border-2 border-accent bg-bg p-3 text-sm leading-relaxed">
      <p className="font-semibold text-accent">Распределение по штатам требует проверки</p>
      <p className="mt-1">{SUNFLOWER_ALLOCATION_WARNING}</p>
      <details className="mt-2">
        <summary className="cursor-pointer font-medium">Почему модель ставит Уттар-Прадеш первым?</summary>
        <p className="mt-2">Население модели {number.format(up.popM)} млн × {number.format(up.kg)} кг/чел ≈ {number.format(up.kt)} тыс. т. По кг/чел это {personRank}-е место среди 36 территорий. Для Тамилнада модель даёт {number.format(tn.kg)} кг/чел и {number.format(tn.kt)} тыс. т при населении {number.format(tn.popM)} млн.</p>
        <p className="mt-2">Итоги штатов рассчитаны по населению, авторской интенсивности всех масел и семи общим профилям. Балансировка с национальными суммами не подтверждает реальную географию спроса.</p>
        <p className="mt-2">В этой модели пять южных штатов — Андхра-Прадеш, Телангана, Карнатака, Керала и Тамилнад — получают {number.format(southShare * 100)}% подсолнечного масла. <a className="text-accent underline" href={source("cargill_sun_geography_2023").url!} target="_blank" rel="noreferrer">Cargill в 2023 году</a> оценивал долю Юга почти в две трети национального потребления. Точные границы региона, период и методика измерения не раскрыты; это сигнал для проверки распределения.</p>
        <p className="mt-2"><a className="text-accent underline" href={source("tkc_sun_retail_2026").url!} target="_blank" rel="noreferrer">Оценка TKC за FY2026</a>: Юг — 66%, Север — 5% стоимости фасованного розничного рынка. Это доли стоимости другого периода и охвата, поэтому они не заменяют тонны на карте.</p>
        <p className="mt-2 font-medium">Ключ 2025 здесь означает масло-год 2024/25. Проверенного рейтинга физических объёмов всех каналов по штатам за этот период пока нет в данных атласа.</p>
      </details>
    </aside>
  );
}
