const thousands = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 });
const millions = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 1 });

export function formatPopulation(populationM: number): string {
  if (!Number.isFinite(populationM) || populationM < 0) return "Нет данных";
  if (populationM > 0 && populationM < 0.001) return thousands.format(populationM * 1_000_000) + " чел.";
  if (populationM < 1) return thousands.format(populationM * 1000) + " тыс. чел.";
  return millions.format(populationM) + " млн чел.";
}
