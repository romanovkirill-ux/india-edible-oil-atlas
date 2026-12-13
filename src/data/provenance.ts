import { oilIndex, popM, scenarioIndex, stateById, STATES, type OilId, type ScenarioId } from "./model.ts";

export type SourceStatus = "verified_scope" | "partially_verified" | "reference_only" | "unverified" | "model_assumption";
export type ProvenanceSource = {
  id: string;
  title: string;
  url: string | null;
  status: SourceStatus;
  note: string;
};

/** A source link is not a claim that every number in the atlas was verified. */
export const SOURCES: readonly ProvenanceSource[] = [
  {
    id: "dfpd_series",
    title: "DFPD — наследованные национальные опоры вне сверенной строки",
    url: null,
    status: "unverified",
    note: "Источник заявлен в первом выпуске, но для каждой из этих опор ещё не закреплены конкретный выпуск и строка. Отчёт 2024–25 ниже подтверждает только отдельно указанную опору 2023/24.",
  },
  {
    id: "dfpd_2024_25",
    title: "DFPD Annual Report 2024–25 — доступность пищевых масел",
    url: "https://dfpd.gov.in/WriteReadData/AnnualRecordUploadDocuments/b9c640b8-5889-4ffd-a62d-5b56c5d4f029_Food%20AR%202024-25%20English%20small%20size.pdf",
    status: "partially_verified",
    note: "Сверена строка 2023/24: 278,3 лакх т = 27,83 млн т. Внутренняя доступность уже учитывает вычет экспорта и промышленного использования. Остальные наследованные якоря требуют отдельной построчной сверки.",
  },
  {
    id: "sea_globoil_2023",
    title: "SEA / Globoil 2023 — источник, заявленный в исходной версии",
    url: null,
    status: "unverified",
    note: "Точные документ, таблица и страницы исходных рядов 2001/02, 2008/09 и 2021/22 пока не закреплены. Наличие чисел в коде не является проверкой первоисточника.",
  },
  {
    id: "economic_survey",
    title: "Economic Survey — историческая форма ряда, заявленная авторами",
    url: null,
    status: "unverified",
    note: "Для реконструкции 1947–1991 требуется установить выпуск, таблицу, охват и пересчёт ванаспати. Прежнее объяснение расхождения рядов одной только ванаспати не подтверждено.",
  },
  {
    id: "economic_times_2026",
    title: "Economic Times, январь 2026 — направление долей в исходной версии",
    url: null,
    status: "unverified",
    note: "Точная публикация и её первичные данные не закреплены. Пропорции в коде остаются наследованными оценками.",
  },
  {
    id: "census_series",
    title: "Переписи Индии 1951–2011 — заявленная база населения",
    url: null,
    status: "unverified",
    note: "В коде сохранены исходные численности и грубые исторические пересчёты границ. Построчная связь с таблицами переписей ещё не оформлена.",
  },
  {
    id: "population_projection",
    title: "Population Projections for India and States 2011–2036",
    url: "https://nhm.gov.in/New_Updates_2018/Report_Population_Projection_2019.pdf",
    status: "reference_only",
    note: "Официальная база для следующего этапа калибровки. Текущие коэффициенты g2035 и промежуточные доли населения из этого отчёта не извлечены.",
  },
  {
    id: "hces_2023_24",
    title: "MoSPI Household Consumption Expenditure Survey 2023–24",
    url: "https://mospi.gov.in/sites/default/files/publication_reports/Final_Report_HCES_2023-24L.pdf",
    status: "verified_scope",
    note: "Appendix D, FDQ §6.6: код 184 объединяет рафинированные подсолнечное, соевое, пальмовое и другие масла. HCES описывает домохозяйства и не подтверждает отдельные штатовые доли этих масел в атласе.",
  },
  {
    id: "niti_2024",
    title: "NITI Aayog, 2024 — Pathways and Strategy for Accelerating Growth in Edible Oil",
    url: "https://www.niti.gov.in/sites/default/files/2024-09/a%20Pathways%20and%20Strategy%20for%20Accelerating%20Growth%20in%20Edible%20Oil%20towards%20Goal%20of%20Atmanirbharta%2017092024__0.pdf",
    status: "verified_scope",
    note: "Стр. 75–76: 40,3 кг/чел к 2031 году — условный сценарий пищевого спроса при росте подушевого чистого национального дохода (NNI) на 8% в год. В атласе использованы авторские линия перехода и доли масел на иной базе.",
  },
  {
    id: "oecd_2025_34",
    title: "OECD–FAO Agricultural Outlook 2025–2034 — Oilseeds and oilseed products",
    url: "https://www.oecd.org/en/publications/oecd-fao-agricultural-outlook-2025-2034_601276cd-en/full-report/oilseeds-and-oilseed-products_42c09daa.html",
    status: "verified_scope",
    note: "Пищевой прогноз для Индии использует другой охват: около 2,5% роста в год и около 13 кг к 2034 году. Коэффициент +0,4% в атласе является авторским, а не оценкой этого отчёта.",
  },
  {
    id: "oecd_2026_35",
    title: "OECD–FAO Agricultural Outlook 2026–2035 — Oilseeds and oilseed products",
    url: "https://www.oecd.org/en/publications/oecd-fao-agricultural-outlook-2026-2035_47874669-en/full-report/oilseeds-and-oilseed-products_9bae7101.html",
    status: "reference_only",
    note: "Более новый выпуск: пищевое использование около 12 кг/чел к 2035 году и рост 1,7% в год. Не смешивается автоматически с доступностью DFPD и пока не перекалибрует числовую модель.",
  },
  {
    id: "icmr_nin_2024",
    title: "ICMR-NIN Dietary Guidelines for Indians, 2024",
    url: "https://www.nin.res.in/dietaryguidelines/pdfjs/locale/DGI07052024P.pdf",
    status: "verified_scope",
    note: "Печатные стр. 54–55 относятся к пищевым жирам и рациону. Они не устанавливают цель 14,5 кг/чел для показателя национальной доступности в атласе.",
  },
  {
    id: "nmeo_oilseeds",
    title: "Government of India — National Mission on Edible Oils – Oilseeds",
    url: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2061647&lang=1&reg=3",
    status: "verified_scope",
    note: "Программа производства и самообеспеченности. Рост выращивания в штате сам по себе не доказывает рост местного потребления соответствующего масла.",
  },
  {
    id: "mha_territories",
    title: "Ministry of Home Affairs — Union Territories Division",
    url: "https://www.mha.gov.in/union-territories-divisions",
    status: "reference_only",
    note: "Источник для административного соответствия. В текущей подложке Ладакх остаётся внутри Джамму и Кашмира, а Дадра и Нагархавели и Даман и Диу представлены раздельно.",
  },
  {
    id: "cargill_sun_geography_2023",
    title: "Cargill, 06.02.2023 — география потребления подсолнечного масла",
    url: "https://www.cargill.co.in/en/2023/cargill-forays-into-south-india-with-its-edible-oil-portfolio",
    status: "verified_scope",
    note: "Прямое заявление производителя: на Юг приходится почти две трети национального потребления. Методика, точный период измерения и каналы не раскрыты; это ориентир проверки географии, не таблица тонн по штатам за 2025 год.",
  },
  {
    id: "awl_sun_geography_2024",
    title: "Adani Wilmar, 30.07.2024 — география рынка подсолнечного масла",
    url: "https://www.awl.in/wp-content/uploads/2025/08/Earnings-Call-Transcript-Q1FY25.pdf",
    status: "verified_scope",
    note: "Расшифровка Q1 FY25, печатная стр. 12 / PDF 13: Юг и Запад вместе составляют 85% рынка. Метрика и каналы рынка не определены; это отдельное утверждение о категории, не собственная доля AWL и не прямой ряд тонн.",
  },
  {
    id: "tkc_sun_retail_2026",
    title: "The Knowledge Company, 2026 — фасованное подсолнечное масло в рознице",
    url: "https://www.gefindia.com/pdf/investor-information/Industry%20Report%20-%20The%20Knowledge%20Company.pdf",
    status: "verified_scope",
    note: "Exhibit 4.7, стр. 54: оценка долей стоимости фасованного розничного рынка FY2026 — Юг 66%, Север 5%. Это другой период, охват и единица; доли стоимости нельзя подставлять в тонны общего потребления 2024/25.",
  },
  {
    id: "author_model",
    title: "Авторская модель атласа — семейства, интенсивность, IPF и сценарии",
    url: "https://github.com/romanovkirill-ux/india-edible-oil-atlas",
    status: "model_assumption",
    note: "Общие семь корзин, интенсивности штатов, население между опорами, будущие темпы и доли масел заданы в коде. Балансовое равенство не является независимым подтверждением этих предпосылок.",
  },
];

export const SUNFLOWER_ALLOCATION_WARNING = "Первое место Уттар-Прадеша по подсолнечному маслу в модели 2025 не подтверждено независимыми данными. Распределение по штатам требует калибровки.";

export const MODEL_DISCLOSURES = [
  "Показатель базового слоя — национальная доступность масел и её модельное распределение; бытовые покупки, пищевое использование и исчезновение не считаются автоматически одним показателем.",
  "Каждая штатовая величина — реконструкция. До 2025 года 36 территорий имеют семь общих семейных профилей корзины; различия общих кг/чел задаются интенсивностями.",
  "После 2025 года показаны авторские сценарии. Официальная организация в источниках не означает, что её модель или прогноз воспроизведены.",
  "Подложка использует наследованные административные единицы: Ладакх внутри Джамму и Кашмира; Дадра и Нагархавели и Даман и Диу раздельно. Это не актуальная сетка границ.",
  "Ключ 2001 хранит сезон 2001/02 по началу периода, тогда как 2009 и поздние опоры — по его завершению. Числа первого выпуска пока сохранены, а конвенция требует отдельной миграции.",
  "Статистические интервалы неопределённости пока не оценены. Точность округления на экране не является точностью реконструкции.",
] as const;

const FAMILY_LABELS = {
  north: "Север",
  east: "Восток",
  west: "Запад",
  south: "Юг",
  coconut: "Кокосовое побережье",
  central: "Центр",
  ne: "Северо-восток",
} as const;

export const REGION_FAMILIES = Object.entries(FAMILY_LABELS).map(([id, label]) => ({
  id,
  label,
  stateIds: STATES.filter((state) => state.family === id).map((state) => state.id),
}));

export type NationalAnchor = {
  year: number;
  periodLabel: string;
  sourceIds: string[];
  verifiedTotal: boolean;
  convention: "historical_reconstruction" | "legacy_start_year" | "end_year";
};

/** Period metadata only: numerical anchor values remain in model.ts. */
export const NATIONAL_ANCHORS: readonly NationalAnchor[] = [
  ...[1947, 1951, 1961, 1971, 1981, 1991].map((year): NationalAnchor => ({
    year,
    periodLabel: `${year} · историческая реконструкция`,
    sourceIds: ["economic_survey", "census_series", "author_model"],
    verifiedTotal: false,
    convention: "historical_reconstruction",
  })),
  { year: 2001, periodLabel: "Масло-год 2001/02 · наследованный ключ 2001", sourceIds: ["sea_globoil_2023"], verifiedTotal: false, convention: "legacy_start_year" },
  { year: 2009, periodLabel: "Масло-год 2008/09", sourceIds: ["sea_globoil_2023"], verifiedTotal: false, convention: "end_year" },
  ...[2014, 2016, 2018, 2020, 2021, 2022, 2023, 2024, 2025].map((year): NationalAnchor => ({
    year,
    periodLabel: `Масло-год ${year - 1}/${String(year).slice(-2)}`,
    sourceIds: [year === 2024 ? "dfpd_2024_25" : "dfpd_series"],
    verifiedTotal: year === 2024,
    convention: "end_year",
  })),
];

const SHARE_SOURCES = [
  ...[1947, 1965, 1980, 1991].map((year) => ({ year, sourceIds: ["author_model"] })),
  { year: 2001, sourceIds: ["sea_globoil_2023", "author_model"] },
  { year: 2009, sourceIds: ["sea_globoil_2023", "author_model"] },
  { year: 2012, sourceIds: ["economic_times_2026", "author_model"] },
  { year: 2022, sourceIds: ["sea_globoil_2023", "author_model"] },
  { year: 2025, sourceIds: ["economic_times_2026", "author_model"] },
];

function oilShareSourceIds(year: number) {
  const clampedYear = Math.min(2025, year);
  const exact = SHARE_SOURCES.find((item) => item.year === clampedYear);
  if (exact) return exact.sourceIds;
  const before = [...SHARE_SOURCES].reverse().find((item) => item.year < clampedYear);
  const after = SHARE_SOURCES.find((item) => item.year > clampedYear);
  return [...(before?.sourceIds ?? []), ...(after?.sourceIds ?? [])];
}

export type ProvenanceKind = "national_anchor" | "interpolated" | "state_model" | "scenario";
export type ValueProvenance = {
  kind: ProvenanceKind;
  label: string;
  confidence: "source_linked" | "modelled" | "unverified";
  periodLabel: string;
  sourceIds: string[];
  limitations: string[];
  family?: string;
  familyLabel?: string;
  isOfficialStateStatistic: false;
};

export type ProvenanceSelection = {
  year: number;
  stateId?: string | null;
  oil?: OilId | "all";
  scenario?: ScenarioId;
  metric?: "kg" | "kt" | "share";
};

export function valueProvenance({ year, stateId = null, oil = "all", scenario = "sea", metric = "kg" }: ProvenanceSelection): ValueProvenance {
  // Use the same public validation as displayed values; never label a silently
  // substituted state or a year outside the model cube.
  popM(year);
  scenarioIndex(scenario);
  if (oil !== "all") oilIndex(oil);
  if (metric !== "kg" && metric !== "kt" && metric !== "share") throw new RangeError(`Unknown provenance metric: ${String(metric)}`);
  const state = stateId === null ? null : stateById(stateId);
  const anchor = NATIONAL_ANCHORS.find((item) => item.year === year);
  const before = [...NATIONAL_ANCHORS].reverse().find((item) => item.year < year);
  const after = NATIONAL_ANCHORS.find((item) => item.year > year);
  const forecast = year > 2025;
  const limitations: string[] = [];
  const sourceIds = new Set<string>(anchor?.sourceIds ?? [...(before?.sourceIds ?? []), ...(after?.sourceIds ?? [])]);
  let kind: ProvenanceKind = anchor ? "national_anchor" : "interpolated";
  let label = anchor ? "Национальный опорный итог" : "Между национальными опорами · интерполяция";
  let confidence: ValueProvenance["confidence"] = anchor?.verifiedTotal ? "source_linked" : anchor ? "unverified" : "modelled";
  let periodLabel = anchor?.periodLabel ?? `${year} · интерполяция между ключами ${before?.year ?? "—"} и ${after?.year ?? "—"}`;

  if (anchor?.convention === "historical_reconstruction") {
    confidence = "modelled";
    label = "Исторический национальный ориентир · реконструкция";
    limitations.push("Ранний ряд восстановлен по заявленной форме источников; точная таблица и пересчёт пока не закреплены.");
  }
  if (year >= 1992 && year <= 2008) {
    limitations.push("Опора 2001 хранит сезон 2001/02 по началу периода; соседние поздние опоры — по завершению. Это наследованная несогласованность времени.");
  }
  if (oil !== "all") {
    sourceIds.add("author_model");
    oilShareSourceIds(year).forEach((source) => sourceIds.add(source));
    kind = "interpolated";
    label = "Национальная оценка по маслу · модельные доли";
    confidence = "modelled";
    limitations.push("Общий национальный якорь не подтверждает отдельную долю масла; часть долей интерполирована или оценена внутри остатка.");
  }
  if (metric === "kg") {
    sourceIds.add("census_series");
    sourceIds.add("author_model");
    confidence = "modelled";
    limitations.push("Кг/чел дополнительно зависят от наследованной модели населения.");
  }
  if (metric === "share" && oil === "all") {
    sourceIds.add("author_model");
    confidence = "modelled";
    limitations.push("Для всех масел доля корзины равна 100% по определению; это не независимый показатель.");
  }
  if (state) {
    kind = "state_model";
    label = "Штатовая реконструкция · региональный шаблон";
    confidence = "modelled";
    sourceIds.add("author_model");
    sourceIds.add("census_series");
    limitations.push(`Семейство «${FAMILY_LABELS[state.family]}»: общий профиль корзины; итог штата задан населением и авторской интенсивностью.`);
    limitations.push("IPF согласует суммы со всей Индией; он не проверяет доли и рейтинг штата по независимым наблюдениям.");
    limitations.push(MODEL_DISCLOSURES[3]);
    if (oil === "sun" && year === 2025) {
      limitations.push(SUNFLOWER_ALLOCATION_WARNING);
      limitations.push("Внешние рыночные оценки используются для проверки распределения. Их периоды и каналы отличаются; численные веса модели по ним пока не менялись.");
      sourceIds.add("cargill_sun_geography_2023");
      sourceIds.add("awl_sun_geography_2024");
      sourceIds.add("tkc_sun_retail_2026");
    }
  }
  if (forecast) {
    kind = "scenario";
    label = "Авторский сценарий · не официальный прогноз";
    confidence = "modelled";
    periodLabel = `${year} · сценарный год после базы 2024/25`;
    sourceIds.add("author_model");
    const scenarioSources: Record<ScenarioId, string[]> = {
      sea: ["dfpd_2024_25", "sea_globoil_2023"],
      oecd: ["oecd_2025_34", "oecd_2026_35"],
      nmeo: ["nmeo_oilseeds"],
      health: ["icmr_nin_2024"],
      high: ["niti_2024"],
    };
    scenarioSources[scenario].forEach((source) => sourceIds.add(source));
    limitations.push("Будущие темпы, доли масел и территориальное распределение сохранены как авторские предположения первого выпуска.");
    if (scenario === "high") limitations.push("40,3 кг к 2031 году есть в NITI при условии +8% подушевого NNI в год; пищевой охват, линейный переход и перенос на базу доступности не согласованы.");
    if (scenario === "oecd") limitations.push("+0,4% в год не является темпом из OECD–FAO; пищевой прогноз отчёта и доступность атласа имеют разный охват.");
    if (scenario === "nmeo") limitations.push("География производства NMEO напрямую изменяет предпочтения в этой модели; межштатная торговля не рассчитана.");
    if (scenario === "health") limitations.push("14,5 кг/чел — авторская цель; она не является нормативом ICMR-NIN для национальной доступности.");
  }
  limitations.push("Интервал неопределённости не оценён; знаки после запятой не показывают достоверность.");
  return {
    kind, label, confidence, periodLabel, sourceIds: [...sourceIds], limitations,
    ...(state ? { family: state.family, familyLabel: FAMILY_LABELS[state.family] } : {}),
    isOfficialStateStatistic: false,
  };
}
