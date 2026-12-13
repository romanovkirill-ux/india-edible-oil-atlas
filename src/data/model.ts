/** Reconstruction of Indian vegetable-oil disappearance, 1947–2035.
 * National tonnes and oil shares are anchored to DFPD, SEA/Globoil and the
 * Economic Survey shape. State rows are an IPF allocation, not microdata.
 */

export const YEAR_MIN = 1947;
export const YEAR_MAX = 2035;
const N_Y = YEAR_MAX - YEAR_MIN + 1;

export const OILS = [
  { id: "palm", ru: "Пальмовое", en: "Palm" },
  { id: "soy", ru: "Соевое", en: "Soybean" },
  { id: "mustard", ru: "Горчичное и рапсовое", en: "Rapeseed & mustard" },
  { id: "sun", ru: "Подсолнечное", en: "Sunflower" },
  { id: "groundnut", ru: "Арахисовое", en: "Groundnut" },
  { id: "coconut", ru: "Кокосовое", en: "Coconut" },
  { id: "rice", ru: "Рисовых отрубей", en: "Rice bran" },
  { id: "cotton", ru: "Хлопковое", en: "Cottonseed" },
  { id: "sesame", ru: "Кунжутное", en: "Sesame" },
  { id: "other", ru: "Прочие", en: "Other" },
] as const;

export type OilId = (typeof OILS)[number]["id"];

export const SCENARIOS = [
  {
    id: "sea",
    ru: "Базовый · авторский",
    hint: "Авторское допущение: +0,8% кг/чел в год. SEA и DFPD используются для исторической базы.",
    source: "Историческая база SEA / Globoil, DFPD; будущие темпы и доли — допущения атласа",
    warn: false,
  },
  {
    id: "oecd",
    ru: "Умеренный · авторский",
    hint: "Авторские +0,4% кг/чел в год и доли масел. Пищевой прогноз OECD–FAO имеет другой охват.",
    source: "Сопоставление с OECD–FAO; числовой прогноз OECD–FAO здесь не воспроизводится",
    warn: false,
  },
  {
    id: "nmeo",
    ru: "NMEO · гипотеза спроса",
    hint: "Авторские +0,6% кг/чел в год. Связь зон выращивания с местным спросом требует проверки.",
    source: "NMEO–OP / Oilseeds задают контекст производства; потребительские веса — авторская гипотеза",
    warn: false,
  },
  {
    id: "health",
    ru: "Снижение · авторский",
    hint: "Авторская цель 14,5 кг/чел к 2035 году. Это не норматив ICMR-NIN для показателя доступности.",
    source: "ICMR-NIN — контекст питания; цель 14,5 кг и корзина не получены из норматива ICMR-NIN",
    warn: false,
  },
  {
    id: "high",
    ru: "Высокий · условный NITI",
    hint: "NITI: 40,3 кг к 2031 году при росте подушевого NNI на 8% в год. Линия и корзина здесь авторские.",
    source: "NITI Aayog, 2024: условная оценка пищевого спроса; перенос на базу атласа требует калибровки, outlier",
    warn: true,
  },
] as const;

export type ScenarioId = (typeof SCENARIOS)[number]["id"];

type Family = "north" | "east" | "west" | "south" | "coconut" | "central" | "ne";

type StateMeta = {
  id: string;
  ru: string;
  family: Family;
  note: string;
  pop: number;
  p1951: number;
  i1951: number;
  i2024: number;
  g2035: number;
};

export const STATES: StateMeta[] = [
  { id: "Andhra Pradesh", ru: "Андхра-Прадеш", family: "south", note: "Арахис побережья сменился пальмолеином и подсолнечным; зона NMEO-пальмы.", pop: 49577103, p1951: 18.7, i1951: 1.02, i2024: 1.05, g2035: 1.12 },
  { id: "Arunachal Pradesh", ru: "Аруначал-Прадеш", family: "ne", note: "Мало собственного масла. Пальма NMEO здесь — план, не сегодняшняя кухня.", pop: 1383727, p1951: 0.33, i1951: 0.62, i2024: 0.84, g2035: 1.3 },
  { id: "Assam", ru: "Ассам", family: "east", note: "Горчичное в доме. Пальма и рис — растущий край миссии.", pop: 31205576, p1951: 8.0, i1951: 0.78, i2024: 0.92, g2035: 1.28 },
  { id: "Bihar", ru: "Бихар", family: "east", note: "Горчичное масло — бытовая норма, общий объём на человека ниже среднего.", pop: 104099452, p1951: 29.0, i1951: 0.62, i2024: 0.82, g2035: 1.42 },
  { id: "Chhattisgarh", ru: "Чхаттисгарх", family: "central", note: "Между соей центра и рисовыми отрубями востока.", pop: 25545198, p1951: 5.3, i1951: 0.7, i2024: 0.88, g2035: 1.3 },
  { id: "Goa", ru: "Гоа", family: "coconut", note: "Кокос побережья плюс высокий общепит.", pop: 1458545, p1951: 0.55, i1951: 1.25, i2024: 1.28, g2035: 1.1 },
  { id: "Gujarat", ru: "Гуджарат", family: "west", note: "Арахис остаётся культурным маслом рядом с хлопковым и пальмовым.", pop: 60439692, p1951: 16.3, i1951: 1.22, i2024: 1.18, g2035: 1.26 },
  { id: "Haryana", ru: "Харьяна", family: "north", note: "Сарсон и наследство ванаспати. Горчица — зона NMEO.", pop: 25351462, p1951: 5.7, i1951: 1.2, i2024: 1.25, g2035: 1.28 },
  { id: "Himachal Pradesh", ru: "Химачал-Прадеш", family: "north", note: "Горчичное масло холмов, потребление ближе к северному поясу.", pop: 6864602, p1951: 2.4, i1951: 0.95, i2024: 1.08, g2035: 1.08 },
  { id: "Jharkhand", ru: "Джаркханд", family: "east", note: "Горчичное и более бедная корзина, чем у равнины Ганга.", pop: 32988134, p1951: 9.6, i1951: 0.64, i2024: 0.84, g2035: 1.38 },
  { id: "Karnataka", ru: "Карнатака", family: "south", note: "Арахис и подсолнечное внутри, кокос на побережье, пальма в городах.", pop: 61095297, p1951: 19.4, i1951: 1.0, i2024: 1.08, g2035: 1.16 },
  { id: "Kerala", ru: "Керала", family: "coconut", note: "Кокосовое — основа дома. Пальмовое вошло через снеки и общепит.", pop: 33406061, p1951: 13.5, i1951: 1.28, i2024: 1.22, g2035: 1.04 },
  { id: "Madhya Pradesh", ru: "Мадхья-Прадеш", family: "central", note: "Соевый пояс: масло сои и здесь производят, и здесь едят.", pop: 72626809, p1951: 21.0, i1951: 0.85, i2024: 0.98, g2035: 1.32 },
  { id: "Maharashtra", ru: "Махараштра", family: "central", note: "От арахиса и сафлора к сое, пальме и подсолнечному, сильный общепит.", pop: 112374333, p1951: 32.0, i1951: 1.08, i2024: 1.15, g2035: 1.2 },
  { id: "Manipur", ru: "Манипур", family: "ne", note: "Небольшой масляный след, горчичное и покупные рафинированные масла.", pop: 2855794, p1951: 0.58, i1951: 0.66, i2024: 0.9, g2035: 1.26 },
  { id: "Meghalaya", ru: "Мегхалая", family: "ne", note: "Кухня холмов исторически меньше зависела от наливного масла.", pop: 2966889, p1951: 0.61, i1951: 0.6, i2024: 0.85, g2035: 1.28 },
  { id: "Mizoram", ru: "Мизорам", family: "ne", note: "Одна из зон, куда NMEO целится с масличной пальмой.", pop: 1097206, p1951: 0.2, i1951: 0.64, i2024: 0.95, g2035: 1.24 },
  { id: "Nagaland", ru: "Нагаленд", family: "ne", note: "Смесь горчичного и покупного масла; пальма — скорее миссия, чем традиция.", pop: 1978502, p1951: 0.21, i1951: 0.62, i2024: 0.88, g2035: 1.22 },
  { id: "Orissa", ru: "Одиша", family: "east", note: "Горчичное, затем масло рисовых отрубей и дешёвая пальма.", pop: 41974218, p1951: 14.6, i1951: 0.68, i2024: 0.86, g2035: 1.2 },
  { id: "Punjab", ru: "Пенджаб", family: "north", note: "Сарсон в доме. Ванаспати был силён, пока не ограничили трансжиры.", pop: 27743338, p1951: 9.2, i1951: 1.35, i2024: 1.3, g2035: 1.12 },
  { id: "Rajasthan", ru: "Раджастхан", family: "north", note: "Горчица и кунжут пустыни. Крупная зона расширения рапса.", pop: 68548437, p1951: 16.0, i1951: 0.92, i2024: 1.05, g2035: 1.36 },
  { id: "Sikkim", ru: "Сикким", family: "east", note: "Маленький гималайский штат, горчичное и привозные масла.", pop: 610577, p1951: 0.14, i1951: 0.8, i2024: 1.0, g2035: 1.12 },
  { id: "Tamil Nadu", ru: "Тамилнад", family: "south", note: "От арахиса и кунжута к пальмолеину и подсолнечному.", pop: 72147030, p1951: 30.1, i1951: 1.12, i2024: 1.12, g2035: 1.08 },
  { id: "Telangana", ru: "Телангана", family: "south", note: "Та же южная дуга, что у Андхры, плюс ставка NMEO на пальму.", pop: 35003674, p1951: 12.4, i1951: 0.98, i2024: 1.08, g2035: 1.18 },
  { id: "Tripura", ru: "Трипура", family: "ne", note: "Горчичное рядом с бенгальской кухней; пальма в планах миссии.", pop: 3673917, p1951: 0.64, i1951: 0.72, i2024: 0.9, g2035: 1.22 },
  { id: "Uttar Pradesh", ru: "Уттар-Прадеш", family: "north", note: "Крупнейший горчичный штат по тоннам просто из-за числа людей.", pop: 199812341, p1951: 60.2, i1951: 0.8, i2024: 0.95, g2035: 1.34 },
  { id: "Uttaranchal", ru: "Уттаракханд", family: "north", note: "Горчичное масло предгорий, потребление чуть выше равнины.", pop: 10086292, p1951: 2.0, i1951: 0.9, i2024: 1.05, g2035: 1.14 },
  { id: "West Bengal", ru: "Западная Бенгалия", family: "east", note: "Горчичное и масло рисовых отрубей; пальма — в жарении вне дома.", pop: 91276115, p1951: 26.3, i1951: 0.88, i2024: 1.02, g2035: 1.14 },
  { id: "Andaman and Nicobar", ru: "Андаманские о-ва", family: "coconut", note: "Кокос островов и привозная пальма. На карте — к юго-востоку.", pop: 380581, p1951: 0.03, i1951: 0.95, i2024: 1.05, g2035: 1.15 },
  { id: "Chandigarh", ru: "Чандигарх", family: "north", note: "Городской север: горчичное плюс рафинированные масла.", pop: 1055450, p1951: 0.02, i1951: 1.45, i2024: 1.32, g2035: 1.25 },
  { id: "Dadra and Nagar Haveli", ru: "Дадра и Нагархавели", family: "west", note: "Маленькая территория в арахисово-пальмовом поясе запада.", pop: 343709, p1951: 0.04, i1951: 0.9, i2024: 1.05, g2035: 1.35 },
  { id: "Daman and Diu", ru: "Даман и Диу", family: "west", note: "Прибрежный запад, арахис Гуджарата и городское рафинированное масло.", pop: 243247, p1951: 0.05, i1951: 1.05, i2024: 1.12, g2035: 1.3 },
  { id: "Delhi", ru: "Дели", family: "north", note: "Высокая интенсивность задана в модели; северная корзина — общий региональный шаблон.", pop: 16787941, p1951: 1.74, i1951: 1.55, i2024: 1.35, g2035: 1.36 },
  { id: "Jammu and Kashmir", ru: "Джамму и Кашмир", family: "north", note: "Горчичное масло. Ладакх на этой подложке ещё внутри контура.", pop: 12541302, p1951: 3.3, i1951: 0.95, i2024: 1.1, g2035: 1.18 },
  { id: "Lakshadweep", ru: "Лакшадвип", family: "coconut", note: "Общий шаблон кокосового побережья; итоговая доля кокоса — результат модели. Точка в Аравийском море.", pop: 64473, p1951: 0.02, i1951: 1.3, i2024: 1.35, g2035: 1.05 },
  { id: "Puducherry", ru: "Пондичерри", family: "south", note: "Южный городской набор: пальма, подсолнечное, арахис, кунжут.", pop: 1247953, p1951: 0.32, i1951: 1.1, i2024: 1.15, g2035: 1.12 },
];

const N_S = STATES.length;
const N_O = OILS.length;

const PALM_MISSION = new Set([
  "Andhra Pradesh",
  "Telangana",
  "Assam",
  "Tripura",
  "Mizoram",
  "Nagaland",
  "Arunachal Pradesh",
  "Andaman and Nicobar",
]);
const MUSTARD_MISSION = new Set([
  "Rajasthan",
  "Uttar Pradesh",
  "Madhya Pradesh",
  "Haryana",
  "Punjab",
  "Uttaranchal",
  "Bihar",
]);
const URBAN = new Set([
  "Delhi",
  "Chandigarh",
  "Maharashtra",
  "Karnataka",
  "Tamil Nadu",
  "Telangana",
  "Goa",
  "Gujarat",
  "Haryana",
  "West Bengal",
]);

const POP_A: [number, number][] = [
  [1947, 341],
  [1951, 361.1],
  [1961, 439.2],
  [1971, 548.2],
  [1981, 683.3],
  [1991, 846.4],
  [2001, 1028.7],
  [2011, 1210.9],
  [2021, 1393],
  [2024, 1441],
  [2025, 1455],
  [2031, 1526],
  [2035, 1564],
];

const TONNE_A: [number, number][] = [
  [1947, 0.98],
  [1951, 1.08],
  [1961, 1.7],
  [1971, 2.35],
  [1981, 3.55],
  [1991, 5.7],
  [2001, 10.125],
  [2009, 14.059],
  [2014, 21.17],
  [2016, 23.48],
  [2018, 24.972],
  [2020, 24.071],
  [2021, 24.603],
  [2022, 25.843],
  [2023, 28.923],
  [2024, 27.83],
  [2025, 28.702],
];

/** palm soy mustard sun groundnut coconut rice cotton sesame other */
const SHARE_A: [number, number[]][] = [
  [1947, [0, 0, 0.28, 0, 0.5, 0.08, 0, 0.02, 0.07, 0.05]],
  [1965, [0.01, 0, 0.27, 0, 0.48, 0.08, 0, 0.03, 0.07, 0.06]],
  [1980, [0.06, 0.04, 0.24, 0.03, 0.38, 0.07, 0.01, 0.05, 0.05, 0.07]],
  [1991, [0.1, 0.12, 0.22, 0.07, 0.28, 0.06, 0.03, 0.05, 0.04, 0.03]],
  [2001, [0.291, 0.223, 0.17, 0.031, 0.12, 0.04, 0.045, 0.044, 0.02, 0.016]],
  [2009, [0.455, 0.15, 0.115, 0.06, 0.042, 0.032, 0.045, 0.069, 0.015, 0.017]],
  [2012, [0.389, 0.156, 0.14, 0.06, 0.055, 0.03, 0.05, 0.06, 0.018, 0.042]],
  [2022, [0.334, 0.236, 0.156, 0.082, 0.047, 0.022, 0.05, 0.053, 0.01, 0.01]],
  [2025, [0.32, 0.245, 0.15, 0.115, 0.042, 0.018, 0.055, 0.04, 0.008, 0.007]],
];

const SHARE_2035: Record<ScenarioId, number[]> = {
  sea: [0.3, 0.25, 0.16, 0.12, 0.04, 0.016, 0.065, 0.035, 0.007, 0.007],
  oecd: [0.26, 0.26, 0.18, 0.11, 0.05, 0.015, 0.07, 0.04, 0.008, 0.007],
  nmeo: [0.33, 0.2, 0.19, 0.09, 0.05, 0.014, 0.075, 0.035, 0.008, 0.008],
  health: [0.18, 0.16, 0.26, 0.11, 0.1, 0.04, 0.09, 0.02, 0.025, 0.015],
  high: [0.4, 0.24, 0.1, 0.13, 0.03, 0.012, 0.04, 0.03, 0.004, 0.014],
};

const PREF: Record<Family, [number, number[]][]> = {
  north: [
    [1951, [0, 0, 0.74, 0, 0.08, 0, 0, 0.04, 0.06, 0.08]],
    [1991, [0.06, 0.08, 0.62, 0.04, 0.06, 0, 0.01, 0.05, 0.03, 0.05]],
    [2009, [0.18, 0.12, 0.46, 0.08, 0.03, 0, 0.03, 0.05, 0.02, 0.03]],
    [2024, [0.14, 0.16, 0.48, 0.1, 0.02, 0, 0.04, 0.03, 0.01, 0.02]],
  ],
  east: [
    [1951, [0, 0, 0.62, 0, 0.08, 0.02, 0, 0.02, 0.08, 0.18]],
    [1991, [0.08, 0.06, 0.55, 0.03, 0.06, 0.02, 0.04, 0.03, 0.05, 0.08]],
    [2009, [0.28, 0.1, 0.36, 0.04, 0.03, 0.01, 0.08, 0.02, 0.03, 0.05]],
    [2024, [0.22, 0.12, 0.42, 0.05, 0.03, 0.01, 0.1, 0.01, 0.02, 0.02]],
  ],
  west: [
    [1951, [0, 0, 0.04, 0, 0.78, 0.01, 0, 0.08, 0.06, 0.03]],
    [1991, [0.08, 0.06, 0.04, 0.05, 0.55, 0.01, 0.01, 0.12, 0.05, 0.03]],
    [2009, [0.24, 0.12, 0.05, 0.08, 0.3, 0.01, 0.02, 0.14, 0.03, 0.01]],
    [2024, [0.2, 0.16, 0.06, 0.1, 0.28, 0.01, 0.02, 0.14, 0.02, 0.01]],
  ],
  south: [
    [1951, [0, 0, 0.02, 0, 0.58, 0.14, 0, 0.04, 0.16, 0.06]],
    [1991, [0.12, 0.08, 0.02, 0.1, 0.4, 0.12, 0.02, 0.04, 0.08, 0.02]],
    [2009, [0.42, 0.1, 0.02, 0.14, 0.14, 0.08, 0.04, 0.02, 0.03, 0.01]],
    [2024, [0.36, 0.1, 0.02, 0.22, 0.12, 0.06, 0.05, 0.02, 0.04, 0.01]],
  ],
  coconut: [
    [1951, [0, 0, 0.01, 0, 0.06, 0.86, 0, 0, 0.04, 0.03]],
    [1991, [0.08, 0.04, 0.01, 0.06, 0.05, 0.68, 0.01, 0, 0.04, 0.03]],
    [2009, [0.3, 0.06, 0.01, 0.1, 0.04, 0.42, 0.02, 0.01, 0.03, 0.01]],
    [2024, [0.26, 0.08, 0.01, 0.12, 0.04, 0.42, 0.02, 0.01, 0.03, 0.01]],
  ],
  central: [
    [1951, [0, 0, 0.18, 0, 0.48, 0.02, 0, 0.1, 0.06, 0.16]],
    [1991, [0.06, 0.18, 0.22, 0.08, 0.22, 0.02, 0.02, 0.1, 0.04, 0.06]],
    [2009, [0.2, 0.32, 0.18, 0.1, 0.06, 0.01, 0.03, 0.07, 0.02, 0.01]],
    [2024, [0.16, 0.38, 0.2, 0.1, 0.05, 0.01, 0.03, 0.05, 0.01, 0.01]],
  ],
  ne: [
    [1951, [0, 0, 0.55, 0, 0.05, 0.02, 0, 0, 0.08, 0.3]],
    [1991, [0.06, 0.04, 0.52, 0.03, 0.04, 0.02, 0.02, 0.01, 0.06, 0.2]],
    [2009, [0.16, 0.08, 0.42, 0.06, 0.02, 0.02, 0.05, 0.01, 0.05, 0.13]],
    [2024, [0.18, 0.1, 0.4, 0.08, 0.02, 0.02, 0.06, 0.01, 0.04, 0.09]],
  ],
};

const stateIndex = new Map(STATES.map((s, i) => [s.id, i]));

function requireYear(year: number) {
  if (typeof year !== "number") throw new TypeError("Year must be a number");
  if (!Number.isInteger(year) || year < YEAR_MIN || year > YEAR_MAX) {
    throw new RangeError(`Year must be an integer from ${YEAR_MIN} to ${YEAR_MAX}; received ${String(year)}`);
  }
}

function requireStateIndex(id: string) {
  const index = stateIndex.get(id);
  if (index === undefined) throw new RangeError(`Unknown state: ${String(id)}`);
  return index;
}

function norm(v: number[]) {
  const s = v.reduce((a, b) => a + b, 0);
  if (s <= 0) return v.map(() => 1 / v.length);
  return v.map((x) => x / s);
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function interp(rows: [number, number][], year: number) {
  if (year <= rows[0][0]) return rows[0][1];
  if (year >= rows[rows.length - 1][0]) return rows[rows.length - 1][1];
  for (let i = 0; i < rows.length - 1; i++) {
    const [y0, v0] = rows[i];
    const [y1, v1] = rows[i + 1];
    if (year >= y0 && year <= y1) return lerp(v0, v1, (year - y0) / (y1 - y0));
  }
  return rows[rows.length - 1][1];
}

function piece(year: number, frames: [number, number[]][]) {
  if (year <= frames[0][0]) return frames[0][1].slice();
  if (year >= frames[frames.length - 1][0]) return frames[frames.length - 1][1].slice();
  for (let i = 0; i < frames.length - 1; i++) {
    const [y0, v0] = frames[i];
    const [y1, v1] = frames[i + 1];
    if (year >= y0 && year <= y1) {
      const t = (year - y0) / (y1 - y0);
      return v0.map((x, k) => lerp(x, v1[k], t));
    }
  }
  return frames[frames.length - 1][1].slice();
}

export function popM(year: number) {
  requireYear(year);
  return interp(POP_A, year);
}

const share1951 = norm(STATES.map((s) => s.p1951));
const share2011 = norm(STATES.map((s) => s.pop));
const share2035 = norm(STATES.map((s) => s.pop * s.g2035));

export function statePopM(id: string, year: number) {
  requireYear(year);
  const i = requireStateIndex(id);
  let share: number;
  if (year <= 1951) share = share1951[i];
  else if (year >= 2035) share = share2035[i];
  else if (year <= 2011) share = lerp(share1951[i], share2011[i], (year - 1951) / (2011 - 1951));
  else share = lerp(share2011[i], share2035[i], (year - 2011) / (2035 - 2011));
  return share * popM(year);
}

function tonnesHist(year: number) {
  return interp(TONNE_A, year);
}

function pc2025() {
  return (tonnesHist(2025) / popM(2025)) * 1000;
}

export function nationalPc(scenario: ScenarioId, year: number) {
  requireYear(year);
  scenarioIndex(scenario);
  if (year <= 2025) return (tonnesHist(year) / popM(year)) * 1000;
  const p0 = pc2025();
  const dt = year - 2025;
  if (scenario === "sea") return p0 * Math.pow(1.008, dt);
  if (scenario === "oecd") return p0 * Math.pow(1.004, dt);
  if (scenario === "nmeo") return p0 * Math.pow(1.006, dt);
  if (scenario === "health") return lerp(p0, 14.5, dt / 10);
  const to2031 = Math.min(1, dt / 6);
  return lerp(p0, 40.3, to2031);
}

export function nationalMt(scenario: ScenarioId, year: number) {
  requireYear(year);
  scenarioIndex(scenario);
  if (year <= 2025) return tonnesHist(year);
  return (nationalPc(scenario, year) * popM(year)) / 1000;
}

function sharesHist(year: number) {
  return norm(piece(year, SHARE_A));
}

function sharesFor(scenario: ScenarioId, year: number) {
  const base = sharesHist(Math.min(year, 2025));
  if (year <= 2025) return base;
  const t = (year - 2025) / 10;
  const end = SHARE_2035[scenario];
  return norm(base.map((x, i) => lerp(x, end[i], t)));
}

function pref2024(family: Family) {
  return PREF[family][PREF[family].length - 1][1].slice();
}

function scenarioTarget(family: Family, scenario: ScenarioId, id: string) {
  const base = pref2024(family);
  const d = base.map(() => 0);
  if (scenario === "sea") {
    d[0] = -0.02;
    d[1] = 0.01;
    d[2] = 0.01;
    d[3] = 0.01;
    d[6] = 0.02;
    d[7] = -0.015;
  } else if (scenario === "oecd") {
    d[0] = -0.06;
    d[1] = 0.02;
    d[2] = 0.04;
    d[4] = 0.015;
    d[6] = 0.02;
    d[3] = -0.015;
    d[7] = -0.01;
  } else if (scenario === "nmeo") {
    d[0] = PALM_MISSION.has(id) ? 0.14 : -0.02;
    d[2] = MUSTARD_MISSION.has(id) ? 0.1 : 0.03;
    d[1] = -0.04;
    d[3] = -0.03;
    d[6] = 0.03;
  } else if (scenario === "health") {
    d[0] = -0.16;
    d[1] = -0.08;
    d[2] = 0.1;
    d[3] = -0.02;
    d[4] = 0.07;
    d[5] = 0.03;
    d[6] = 0.06;
    d[7] = -0.03;
    d[8] = 0.02;
  } else {
    d[0] = 0.08;
    d[1] = 0.04;
    d[2] = -0.06;
    d[3] = 0.03;
    d[4] = -0.03;
    d[5] = -0.01;
    d[6] = -0.02;
    d[8] = -0.01;
  }
  return norm(base.map((x, i) => Math.max(0.004, x + d[i])));
}

function prefFor(st: StateMeta, scenario: ScenarioId, year: number) {
  const hist = norm(piece(Math.min(year, 2024), PREF[st.family]));
  if (year <= 2025) return hist;
  const target = scenarioTarget(st.family, scenario, st.id);
  const t = (year - 2025) / 10;
  return norm(hist.map((x, i) => lerp(x, target[i], t)));
}

function intensity(st: StateMeta, scenario: ScenarioId, year: number) {
  const t = Math.min(1, Math.max(0, (year - 1951) / (2024 - 1951)));
  let I = lerp(st.i1951, st.i2024, t);
  if (year > 2025 && scenario === "health") {
    const u = (year - 2025) / 10;
    const bump = st.i2024 > 1.12 ? -0.18 : st.i2024 < 0.9 ? -0.04 : -0.1;
    I *= 1 + bump * u;
  }
  if (year > 2025 && scenario === "high") {
    const u = (year - 2025) / 10;
    I *= 1 + (URBAN.has(st.id) ? 0.12 : 0.02) * u;
  }
  return Math.max(0.45, I);
}

function ipf(seed: number[][], rowT: number[], colT: number[]) {
  const n = rowT.length;
  const m = colT.length;
  const a = seed.map((r) => r.slice());
  for (let k = 0; k < 48; k++) {
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let j = 0; j < m; j++) s += a[i][j];
      const f = s > 0 ? rowT[i] / s : 0;
      for (let j = 0; j < m; j++) a[i][j] *= f;
    }
    for (let j = 0; j < m; j++) {
      let s = 0;
      for (let i = 0; i < n; i++) s += a[i][j];
      const f = s > 0 ? colT[j] / s : 0;
      for (let i = 0; i < n; i++) a[i][j] *= f;
    }
  }
  return a;
}

let cube: Float64Array | null = null;

function build() {
  if (cube) return cube;
  const data = new Float64Array(SCENARIOS.length * N_Y * N_S * N_O);
  SCENARIOS.forEach((sc, si) => {
    for (let yi = 0; yi < N_Y; yi++) {
      const year = YEAR_MIN + yi;
      const total = nationalMt(sc.id, year);
      const col = sharesFor(sc.id, year).map((s) => s * total);
      const pops = STATES.map((st) => statePopM(st.id, year));
      const rawI = STATES.map((st) => intensity(st, sc.id, year));
      let w = 0;
      let p = 0;
      for (let i = 0; i < N_S; i++) {
        w += rawI[i] * pops[i];
        p += pops[i];
      }
      const mean = w / p;
      const row = rawI.map((v, i) => (v / mean) * pops[i]);
      const rowSum = row.reduce((a, b) => a + b, 0);
      const rowT = row.map((v) => (v / rowSum) * total);
      const seed = STATES.map((st) => prefFor(st, sc.id, year).map((x) => Math.max(x, 0.004)));
      const fitted = ipf(seed, rowT, col);
      for (let sti = 0; sti < N_S; sti++) {
        for (let oi = 0; oi < N_O; oi++) {
          const idx = (((si * N_Y + yi) * N_S + sti) * N_O + oi);
          data[idx] = fitted[sti][oi];
        }
      }
    }
  });
  cube = data;
  return data;
}

function at(si: number, yi: number, sti: number, oi: number) {
  return build()[(((si * N_Y + yi) * N_S + sti) * N_O + oi)];
}

export type Slice = {
  kg: number;
  kt: number;
  share: number;
  popM: number;
  mt: number;
};

export function oilIndex(oil: OilId) {
  const index = OILS.findIndex((o) => o.id === oil);
  if (index < 0) throw new RangeError(`Unknown oil: ${String(oil)}`);
  return index;
}

export function scenarioIndex(id: ScenarioId) {
  const index = SCENARIOS.findIndex((s) => s.id === id);
  if (index < 0) throw new RangeError(`Unknown scenario: ${String(id)}`);
  return index;
}

export function stateById(id: string) {
  return STATES[requireStateIndex(id)];
}

export function slice(
  scenario: ScenarioId,
  year: number,
  stateId: string | null,
  oil: OilId | "all",
): Slice {
  requireYear(year);
  const si = scenarioIndex(scenario);
  const yi = year - YEAR_MIN;
  const oi = oil === "all" ? -1 : oilIndex(oil);
  let mt = 0;
  let basket = 0;
  let people = 0;
  const ids = stateId === null ? STATES.map((_, i) => i) : [requireStateIndex(stateId)];
  if (stateId !== null) people = statePopM(stateId, year);
  else people = popM(year);
  for (const sti of ids) {
    for (let j = 0; j < N_O; j++) {
      const v = at(si, yi, sti, j);
      basket += v;
      if (oi < 0 || j === oi) mt += v;
    }
  }
  const kg = people > 0 ? (mt * 1000) / people : 0;
  return {
    mt,
    kt: mt * 1000,
    kg,
    share: basket > 0 ? mt / basket : 0,
    popM: people,
  };
}

export type RankRow = { id: string; ru: string; kg: number; kt: number; share: number; rank: number };

export function rankStates(
  scenario: ScenarioId,
  year: number,
  oil: OilId | "all",
  by: "kg" | "kt" | "share",
) {
  if (by !== "kg" && by !== "kt" && by !== "share") throw new RangeError(`Unknown ranking metric: ${String(by)}`);
  const rows: RankRow[] = STATES.map((st) => {
    const s = slice(scenario, year, st.id, oil);
    return { id: st.id, ru: st.ru, kg: s.kg, kt: s.kt, share: s.share, rank: 0 };
  });
  rows.sort((a, b) => b[by] - a[by]);
  const ranked: RankRow[] = [];
  const byName = (a: RankRow, b: RankRow) => a.ru.localeCompare(b.ru, "ru") || a.id.localeCompare(b.id, "en");
  for (let start = 0; start < rows.length;) {
    const leadingValue = rows[start][by];
    // A scale-aware numerical tolerance prevents floating-point noise from
    // ranking otherwise equal model values. It is not a statistical interval.
    const tolerance = 1e-10 * Math.max(1, Math.abs(leadingValue));
    let end = start + 1;
    while (end < rows.length && Math.abs(rows[end][by] - leadingValue) <= tolerance) end += 1;
    const tied = rows.slice(start, end).sort(byName);
    tied.forEach((row) => {
      row.rank = start + 1;
      ranked.push(row);
    });
    start = end;
  }
  return ranked;
}

export function basket(scenario: ScenarioId, year: number, stateId: string | null) {
  return OILS.map((o) => ({ ...o, ...slice(scenario, year, stateId, o.id) }));
}

export function audit() {
  build();
  const issues: string[] = [];
  let issueCount = 0;
  const report = (message: string) => {
    issueCount += 1;
    if (issues.length < 100) issues.push(message);
  };
  const toleranceMt = 1e-9;
  const toleranceShare = 1e-10;
  let nonFiniteCells = 0;
  let negativeCells = 0;
  let maxRowErrorMt = 0;
  let maxColumnErrorMt = 0;
  let maxNationalErrorMt = 0;
  let maxPopulationErrorM = 0;
  let maxHistoricalScenarioDifferenceMt = 0;
  let globalMinKg = Infinity;
  let globalMaxKg = -Infinity;

  SCENARIOS.forEach((scenario, si) => {
    for (let yi = 0; yi < N_Y; yi++) {
      const year = YEAR_MIN + yi;
      const total = nationalMt(scenario.id, year);
      const populations = STATES.map((state) => statePopM(state.id, year));
      const intensities = STATES.map((state) => intensity(state, scenario.id, year));
      const weightedPopulation = populations.reduce((sum, population, index) => sum + population * intensities[index], 0);
      const expectedColumns = sharesFor(scenario.id, year).map((share) => share * total);
      const columns = OILS.map(() => 0);
      let actualTotal = 0;
      maxPopulationErrorM = Math.max(maxPopulationErrorM, Math.abs(populations.reduce((a, b) => a + b, 0) - popM(year)));

      for (let sti = 0; sti < N_S; sti++) {
        let actualRow = 0;
        for (let oi = 0; oi < N_O; oi++) {
          const value = at(si, yi, sti, oi);
          const location = `${scenario.id}/${year}/${STATES[sti].id}/${OILS[oi].id}`;
          if (!Number.isFinite(value)) {
            nonFiniteCells += 1;
            report(`non-finite cell ${location}`);
            continue;
          }
          if (value < 0) {
            negativeCells += 1;
            report(`negative cell ${location}: ${value}`);
          }
          actualRow += value;
          columns[oi] += value;
          if (year <= 2025 && si > 0) {
            const historicalValue = at(0, yi, sti, oi);
            if (Number.isFinite(historicalValue)) {
              maxHistoricalScenarioDifferenceMt = Math.max(maxHistoricalScenarioDifferenceMt, Math.abs(value - historicalValue));
            }
          }
        }
        // Compute the row target from declared population/intensity inputs, not
        // from the fitted row itself. IPF consistency is not empirical validity.
        const expectedRow = total * populations[sti] * intensities[sti] / weightedPopulation;
        if (!Number.isFinite(expectedRow) || populations[sti] <= 0) {
          report(`invalid row target ${scenario.id}/${year}/${STATES[sti].id}`);
        } else {
          maxRowErrorMt = Math.max(maxRowErrorMt, Math.abs(actualRow - expectedRow));
          const pc = actualRow * 1000 / populations[sti];
          globalMinKg = Math.min(globalMinKg, pc);
          globalMaxKg = Math.max(globalMaxKg, pc);
        }
        actualTotal += actualRow;
      }
      for (let oi = 0; oi < N_O; oi++) {
        if (!Number.isFinite(expectedColumns[oi])) report(`invalid column target ${scenario.id}/${year}/${OILS[oi].id}`);
        else maxColumnErrorMt = Math.max(maxColumnErrorMt, Math.abs(columns[oi] - expectedColumns[oi]));
      }
      if (!Number.isFinite(total)) report(`invalid national target ${scenario.id}/${year}`);
      else maxNationalErrorMt = Math.max(maxNationalErrorMt, Math.abs(actualTotal - total));
    }
  });
  if (maxRowErrorMt > toleranceMt) report(`row margin error ${maxRowErrorMt} Mt`);
  if (maxColumnErrorMt > toleranceMt) report(`column margin error ${maxColumnErrorMt} Mt`);
  if (maxNationalErrorMt > toleranceMt) report(`national margin error ${maxNationalErrorMt} Mt`);
  if (maxPopulationErrorM > 1e-8) report(`population margin error ${maxPopulationErrorM} million`);
  if (maxHistoricalScenarioDifferenceMt > toleranceMt) report(`historical scenarios diverge by ${maxHistoricalScenarioDifferenceMt} Mt`);

  // Independent retained anchors guard accidental changes to the first release.
  const india2022 = slice("sea", 2022, null, "all");
  if (Math.abs(india2022.mt - 25.843) > toleranceMt) report(`2022 mt ${india2022.mt}`);
  const india2001 = slice("sea", 2001, null, "all");
  if (Math.abs(india2001.mt - 10.125) > toleranceMt) report(`2001 mt ${india2001.mt}`);
  const palm = slice("sea", 2022, null, "palm");
  if (Math.abs(palm.share - 0.334) > toleranceShare) report(`palm share ${palm.share}`);
  const a = slice("sea", 2025, null, "all").kg;
  const high = nationalPc("high", 2031);
  const health = nationalPc("health", 2035);
  if (Math.abs(high - 40.3) > toleranceShare) report(`high pc ${high}`);
  if (Math.abs(health - 14.5) > toleranceShare) report(`health pc ${health}`);
  let maxKg = 0;
  let minKg = Infinity;
  for (const st of STATES) {
    const s = slice("sea", 2024, st.id, "all");
    maxKg = Math.max(maxKg, s.kg);
    minKg = Math.min(minKg, s.kg);
  }
  const ker = slice("sea", 2024, "Kerala", "coconut");
  const pun = slice("sea", 2024, "Punjab", "mustard");
  const guj = slice("sea", 1955, "Gujarat", "groundnut");
  return {
    ok: issueCount === 0,
    issues,
    issueCount,
    issuesTruncated: issueCount > issues.length,
    scope: { years: N_Y, scenarios: SCENARIOS.length, states: N_S, oils: N_O, cells: SCENARIOS.length * N_Y * N_S * N_O },
    toleranceMt,
    nonFiniteCells,
    negativeCells,
    maxRowErrorMt,
    maxColumnErrorMt,
    maxNationalErrorMt,
    maxPopulationErrorM,
    maxHistoricalScenarioDifferenceMt,
    globalMinKg,
    globalMaxKg,
    interpretation: "Проверка арифметики и сохранённых якорей; она не подтверждает эмпирическую точность коэффициентов, рейтингов и прогнозов.",
    india2001: india2001.mt,
    india2022: india2022.mt,
    india2025kg: a,
    palmShare2022: palm.share,
    high2031: high,
    health2035: health,
    sea2035: nationalPc("sea", 2035),
    minKg,
    maxKg,
    keralaCoconutShare: ker.share,
    punjabMustardShare: pun.share,
    gujaratGroundnut1955: guj.share,
    colErr: maxColumnErrorMt,
  };
}

