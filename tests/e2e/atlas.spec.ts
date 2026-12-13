import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { expect, test as base, type Page } from "@playwright/test";

// Every scenario checks uncaught browser errors, not only the initial render.
const test = base.extend<{ browserErrors: string[] }>({
  browserErrors: [async ({ page }, use) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await use(errors);
    expect(errors, "No uncaught errors in the browser").toEqual([]);
  }, { auto: true }],
});

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Тел · Атлас растительных масел");
});

async function expectNoHorizontalOverflow(page: Page) {
  const widths = await page.evaluate(() => ({
    viewport: window.innerWidth,
    document: document.documentElement.scrollWidth,
    body: document.body.scrollWidth,
  }));
  expect(widths.document).toBeLessThanOrEqual(widths.viewport + 1);
  expect(widths.body).toBeLessThanOrEqual(widths.viewport + 1);
}

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;
  const content = text.replace(/^\uFEFF/, "");
  for (let index = 0; index < content.length; index += 1) {
    const char = content[index];
    if (char === '"') {
      if (quoted && content[index + 1] === '"') { cell += '"'; index += 1; }
      else quoted = !quoted;
    } else if (char === ";" && !quoted) {
      row.push(cell); cell = "";
    } else if (char === "\n" && !quoted) {
      row.push(cell.replace(/\r$/, "")); rows.push(row); row = []; cell = "";
    } else cell += char;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

test("production page loads without overflow and produces a review screenshot", async ({ page }, testInfo) => {
  await expect(page.getByTestId("selected-year")).toHaveText("2025");
  await expect(page.getByTestId("map-title")).toHaveText("Вся Индия");
  await expect(page.locator(".india-map")).toBeVisible();
  await expectNoHorizontalOverflow(page);
  // CI uses ignored artifacts; local review can choose a directory outside Git.
  const directory = process.env.ATLAS_PREVIEW_DIR ?? resolve(process.cwd(), "test-results/previews");
  await mkdir(directory, { recursive: true });
  await page.screenshot({ path: resolve(directory, `${testInfo.project.name}.png`), fullPage: true });
});

test("share to all oils keeps the map legend, card and active control consistent", async ({ page }) => {
  await page.getByLabel("Масло", { exact: true }).selectOption("mustard");
  const share = page.getByRole("button", { name: "доля, %", exact: true });
  await share.click();
  await expect(share).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("metric-unit")).toHaveText("%");
  await expect(page.getByTestId("map-legend")).toHaveAttribute("aria-label", "Фиксированная шкала: %");

  await page.getByLabel("Масло", { exact: true }).selectOption("all");
  await expect(page.getByTestId("metric-unit")).toHaveText("кг/чел в год");
  await expect(page.getByTestId("map-legend")).toHaveAttribute("aria-label", "Фиксированная шкала: кг/чел в год");
  await expect(page.getByRole("button", { name: "кг/чел.", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(share).toHaveAttribute("aria-pressed", "false");
  await expect(share).toBeDisabled();
  await expectNoHorizontalOverflow(page);
});

test("sunflower 2025 exposes the allocation warning, real period and per-capita rank", async ({ page }, testInfo) => {
  await page.getByLabel("Масло", { exact: true }).selectOption("sun");
  await page.getByRole("button", { name: "тыс. т", exact: true }).click();
  await page.getByLabel("Выбрать территорию").selectOption("Uttar Pradesh");
  const notice = page.getByTestId("sunflower-allocation-notice");
  await expect(notice).toBeVisible();
  await expect(notice).toContainText("не подтверждено независимыми данными");
  await expect(page.getByTestId("metric-value")).toHaveText("551");
  await expect(page.getByRole("region", { name: "Выбранный показатель" })).toContainText("Масло-год 2024/25");
  await notice.locator("summary").click();
  await expect(notice).toContainText("550,5 тыс. т");
  await expect(notice).toContainText("19-е место среди 36 территорий");
  await expect(notice).toContainText("34,7%");
  await expect(notice).toContainText("стоимости фасованного розничного рынка");
  const [noticeBounds, mapBounds] = await Promise.all([notice.boundingBox(), page.locator(".india-map").boundingBox()]);
  expect(noticeBounds!.y + noticeBounds!.height).toBeLessThanOrEqual(mapBounds!.y);
  await expectNoHorizontalOverflow(page);
  const directory = process.env.ATLAS_PREVIEW_DIR ?? resolve(process.cwd(), "test-results/previews");
  await mkdir(directory, { recursive: true });
  await page.screenshot({ path: resolve(directory, `${testInfo.project.name}-sunflower-2025.png`), fullPage: true });
  await page.getByRole("button", { name: "Предыдущий год", exact: true }).click();
  await expect(notice).toHaveCount(0);
  await page.getByRole("button", { name: "Следующий год", exact: true }).click();
  await expect(notice).toBeVisible();
  await page.getByLabel("Масло", { exact: true }).selectOption("mustard");
  await expect(notice).toHaveCount(0);
});

test("oil kilograms use distinct map colours and a legend tied only to the selected territory", async ({ page, isMobile }, testInfo) => {
  await page.getByLabel("Масло", { exact: true }).selectOption("sun");
  const map = page.locator(".india-map");
  const legend = page.getByTestId("map-legend");
  const bins = legend.getByTestId("map-legend-bin");
  const active = legend.locator('[data-testid="map-legend-bin"][data-active="true"]');
  const caption = page.getByTestId("map-legend-selection");
  const maharashtra = map.getByRole("button", { name: /^Махараштра:/ });
  const andhraPradesh = map.getByRole("button", { name: /^Андхра-Прадеш:/ });
  const fill = (element: Element) => getComputedStyle(element).fill;
  const background = (element: Element) => getComputedStyle(element).backgroundColor;
  const maharashtraSwatch = legend.locator('[data-testid="map-legend-bin"][data-step="4"]').getByTestId("map-legend-swatch");
  const andhraSwatch = legend.locator('[data-testid="map-legend-bin"][data-step="6"]').getByTestId("map-legend-swatch");

  await expect(bins).toHaveCount(9);
  await expect(active).toHaveCount(0);
  await expect(caption).toHaveCount(0);
  await expect(bins.nth(4)).toHaveText("2 – < 3");
  await expect(bins.nth(6)).toHaveText("4 – < 5");
  await expect(bins.nth(8)).toHaveText("≥ 10");
  const swatchColors = await legend.getByTestId("map-legend-swatch").evaluateAll((elements) => elements.map((element) => getComputedStyle(element).backgroundColor));
  expect(new Set(swatchColors).size, "All nine colours must survive the production build").toBe(9);
  expect(swatchColors.every((color) => /^rgb\(\d+, \d+, \d+\)$/.test(color)), "Every swatch must be opaque").toBe(true);
  await expect(maharashtra).toHaveAttribute("data-color-step", "4");
  await expect(andhraPradesh).toHaveAttribute("data-color-step", "6");
  // Map fills have a transition; compare their current colours on every attempt.
  await expect.poll(async () => {
    const [maharashtraColor, andhraColor, expectedMaharashtra, expectedAndhra] = await Promise.all([
      maharashtra.evaluate(fill), andhraPradesh.evaluate(fill),
      maharashtraSwatch.evaluate(background), andhraSwatch.evaluate(background),
    ]);
    return {
      distinct: maharashtraColor !== andhraColor,
      maharashtraMatchesLegend: maharashtraColor === expectedMaharashtra,
      andhraMatchesLegend: andhraColor === expectedAndhra,
    };
  }).toEqual({ distinct: true, maharashtraMatchesLegend: true, andhraMatchesLegend: true });

  await page.getByLabel("Выбрать территорию").selectOption("Maharashtra");
  await expect(page.getByTestId("metric-value")).toHaveText("2,1");
  await expect(caption).toHaveText("Махараштра: 2,1 кг/чел в год → 2 – < 3");
  await expect(active).toHaveCount(1);
  await expect(active).toHaveAttribute("data-step", "4");
  await expect(active).toHaveAttribute("aria-current", "true");
  await expectNoHorizontalOverflow(page);
  const directory = process.env.ATLAS_PREVIEW_DIR ?? resolve(process.cwd(), "test-results/previews");
  await mkdir(directory, { recursive: true });
  await page.screenshot({ path: resolve(directory, `${testInfo.project.name}-sunflower-kg-maharashtra.png`), fullPage: true });

  // Inspection changes the hover readout, but never the selected card or bin.
  if (!isMobile) await andhraPradesh.hover();
  await andhraPradesh.focus();
  await expect(page.getByTestId("hover-info")).toContainText("Андхра-Прадеш");
  await expect(page.getByTestId("map-title")).toHaveText("Махараштра");
  await expect(page.getByTestId("metric-value")).toHaveText("2,1");
  await expect(maharashtra).toHaveAttribute("aria-pressed", "true");
  await expect(andhraPradesh).toHaveAttribute("aria-pressed", "false");
  await expect(caption).toHaveText("Махараштра: 2,1 кг/чел в год → 2 – < 3");
  await expect(active).toHaveAttribute("data-step", "4");

  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Выбрать территорию")).toHaveValue("Andhra Pradesh");
  await expect(page.getByTestId("metric-value")).toHaveText("4,1");
  await expect(caption).toHaveText("Андхра-Прадеш: 4,1 кг/чел в год → 4 – < 5");
  await expect(active).toHaveCount(1);
  await expect(active).toHaveAttribute("data-step", "6");
  await expectNoHorizontalOverflow(page);
  await page.screenshot({ path: resolve(directory, `${testInfo.project.name}-sunflower-kg-andhra-pradesh.png`), fullPage: true });

  await page.getByRole("button", { name: "тыс. т", exact: true }).click();
  await expect(bins).toHaveCount(7);
  await expect(active).toHaveAttribute("data-step", "4");
  await expect(caption).toContainText("тыс. т → 100 – < 250");
  await page.getByRole("button", { name: "доля, %", exact: true }).click();
  await expect(bins).toHaveCount(7);
  await expect(caption).toContainText("% → 20 – < 35");
  await page.getByLabel("Масло", { exact: true }).selectOption("all");
  await expect(bins).toHaveCount(7);
  await expect(page.getByRole("button", { name: "кг/чел.", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(caption).toContainText("кг/чел в год → 20 – < 25");
  const historicalCaption = await caption.innerText();
  await page.getByRole("slider", { name: "Год", exact: true }).press("End");
  await expect(caption).not.toHaveText(historicalCaption, { useInnerText: true });
  await page.getByLabel("Сценарий после 2025 года").selectOption("high");
  await expect(active).toHaveAttribute("data-step", "6");
  await expect(caption).toContainText("кг/чел в год → ≥ 30");

  // Exercise an actual map value in the new upper bin, beyond the two examples.
  await page.getByLabel("Масло", { exact: true }).selectOption("palm");
  await expect(bins).toHaveCount(9);
  await expect(andhraPradesh).toHaveAttribute("data-color-step", "8");
  await expect(active).toHaveAttribute("data-step", "8");
  await expect(caption).toContainText("кг/чел в год → ≥ 10");
  await expect.poll(async () => {
    const [mapColor, legendColor] = await Promise.all([
      andhraPradesh.evaluate(fill), bins.nth(8).getByTestId("map-legend-swatch").evaluate(background),
    ]);
    return mapColor === legendColor;
  }).toBe(true);

  await page.getByLabel("Выбрать территорию").selectOption("");
  await andhraPradesh.focus();
  await expect(page.getByTestId("map-title")).toHaveText("Вся Индия");
  await expect(caption).toHaveCount(0);
  await expect(active).toHaveCount(0);
  await expect(andhraPradesh).toHaveAttribute("aria-pressed", "false");
  await expectNoHorizontalOverflow(page);
});

test("small territories retain a nonzero population with explicit units", async ({ page }) => {
  for (const id of ["Andaman and Nicobar", "Dadra and Nagar Haveli", "Daman and Diu", "Lakshadweep"]) {
    await page.getByLabel("Выбрать территорию").selectOption(id);
    const population = page.getByTestId("population");
    await expect(population).toContainText("тыс. чел.");
    const number = Number((await population.innerText()).replace(/\s/g, "").match(/[\d,]+/)?.[0].replace(",", "."));
    expect(number, `${id} must not round to zero`).toBeGreaterThan(0);
  }
});

test("map readout persists after touch or click, follows parameters and clears with selection", async ({ page, isMobile }) => {
  const oil = page.getByLabel("Масло", { exact: true });
  await oil.selectOption("sun");
  const map = page.locator(".india-map");
  const maharashtra = map.getByRole("button", { name: /^Махараштра:/ });
  const andhraPradesh = map.getByRole("button", { name: /^Андхра-Прадеш:/ });
  const territory = page.getByLabel("Выбрать территорию");
  const info = page.getByTestId("hover-info");
  const value = page.getByTestId("metric-value");
  const unit = page.getByTestId("metric-unit");
  const heading = page.getByRole("heading", { level: 1 });
  const selectedText = "Махараштра · 2,1 кг/чел в год";
  const instruction = "Выберите территорию на карте или в списке. Карта доступна с клавиатуры.";

  // tap() sends a real touch sequence on the SVG, including pointer release.
  // A dropdown or keyboard-only selection would miss the reported mobile bug.
  if (isMobile) await maharashtra.tap();
  else await maharashtra.click();
  await expect(territory).toHaveValue("Maharashtra");
  await expect(maharashtra).toHaveAttribute("aria-pressed", "true");
  await expect(info).toHaveText(selectedText);

  if (!isMobile) {
    await andhraPradesh.hover();
    await expect(info).toHaveText("Андхра-Прадеш · 4,1 кг/чел в год");
    await expect(territory).toHaveValue("Maharashtra");
    await expect(value).toHaveText("2,1");
    await andhraPradesh.focus();
    await expect(info).toContainText("Андхра-Прадеш");
    await heading.hover(); // Native pointerleave must restore the selection.
    await expect(info).toHaveText(selectedText);
  } else {
    await maharashtra.focus();
  }
  await oil.focus(); // Blur the SVG target without changing the selected state.
  await expect(info).toHaveText(selectedText);
  await heading.scrollIntoViewIfNeeded();
  await info.scrollIntoViewIfNeeded();
  await expect(info).toBeVisible();
  await expect(info).toHaveText(selectedText);
  await expect(territory).toHaveValue("Maharashtra");

  async function expectCurrentSelectionReadout() {
    const displayedValue = await value.innerText();
    const displayedUnit = await unit.innerText();
    await expect(info).toHaveText(`Махараштра · ${displayedValue} ${displayedUnit}`);
    await expect(territory).toHaveValue("Maharashtra");
  }
  await page.getByRole("button", { name: "тыс. т", exact: true }).click();
  await expect(value).toHaveText("276");
  await expect(unit).toHaveText("тыс. т");
  await expectCurrentSelectionReadout();
  const sunflowerValue = await value.innerText();
  await oil.selectOption("all");
  await expect(value).not.toHaveText(sunflowerValue);
  await expectCurrentSelectionReadout();
  const historicalValue = await value.innerText();
  await page.getByRole("slider", { name: "Год", exact: true }).press("End");
  await expect(page.getByTestId("selected-year")).toHaveText("2035");
  await expect(value).not.toHaveText(historicalValue);
  await expectCurrentSelectionReadout();

  // A second real activation of the same SVG territory removes the selection.
  if (isMobile) await maharashtra.tap();
  else await maharashtra.click();
  if (!isMobile) await heading.hover();
  await oil.focus();
  await expect(territory).toHaveValue("");
  await expect(maharashtra).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByTestId("map-title")).toHaveText("Вся Индия");
  await expect(info).toHaveText(instruction);
  if (!isMobile) {
    await andhraPradesh.hover();
    await expect(info).toContainText("Андхра-Прадеш");
    await expect(territory).toHaveValue("");
    await heading.hover();
    await expect(info).toHaveText(instruction);
  }
});

test("all 36 map targets support keyboard selection and inspection leaves selection stable", async ({ page, isMobile }) => {
  const map = page.locator(".india-map");
  await expect(map.getByRole("button")).toHaveCount(36);
  await expect(map.locator('[role="button"][tabindex="0"]')).toHaveCount(36);
  const kerala = map.getByRole("button", { name: /^Керала:/ });
  await kerala.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Выбрать территорию")).toHaveValue("Kerala");
  await expect(page.getByTestId("map-title")).toHaveText("Керала");
  await expect(page.getByRole("region", { name: "Выбранный показатель" }).getByRole("heading")).toHaveText("Керала");
  const selectedValue = await page.getByTestId("metric-value").innerText();

  const other = map.getByRole("button", { name: /^Мадхья-Прадеш:/ });
  if (isMobile) await other.focus();
  else await other.hover();
  await expect(page.getByTestId("hover-info")).toContainText("Мадхья-Прадеш");
  await expect(page.getByTestId("map-title")).toHaveText("Керала");
  await expect(page.getByTestId("metric-value")).toHaveText(selectedValue);
  await expect(kerala).toHaveAttribute("aria-pressed", "true");
  const tooltip = await other.locator("title").textContent();
  expect(tooltip).toContain("Мадхья-Прадеш");
  expect(tooltip).toContain("кг/чел в год");
  await other.focus();
  await page.keyboard.press("Space");
  await expect(page.getByLabel("Выбрать территорию")).toHaveValue("Madhya Pradesh");
});

test("scenario chart exposes the forecast, common history and optional high comparison", async ({ page }) => {
  const basketBands = page.getByRole("group", { name: /^Корзина масел:/ }).locator('path[fill^="var(--color-oil-"]');
  await expect(basketBands).toHaveCount(10);
  const oilColors = await basketBands.evaluateAll((bands) => bands.map((band) => getComputedStyle(band).fill));
  expect(new Set(oilColors).size, "All ten oil colors must survive production CSS generation").toBe(10);
  const chart = page.getByRole("group", { name: /^Сценарии:/ });
  const paths = chart.locator('path[stroke^="var(--color-sc-"]');
  const high = page.getByRole("checkbox", { name: "Высокий спрос", exact: true });
  await expect(chart).toHaveAttribute("aria-label", /2025–2035/);
  await expect(paths).toHaveCount(5);
  await high.uncheck();
  await expect(paths).toHaveCount(4);
  await expect(chart.locator('path[stroke="var(--color-sc-high)"]')).toHaveCount(0);

  await page.getByRole("button", { name: "Вся история", exact: true }).click();
  await expect(chart).toHaveAttribute("aria-label", /1947–2035/);
  await expect(chart.locator('path[stroke="var(--color-muted)"]')).toHaveCount(1);
  await page.getByLabel("Сценарий после 2025 года").selectOption("high");
  await expect(high).toBeChecked();
  await expect(high).toBeDisabled();
  await expect(paths).toHaveCount(5);
  await expect(chart.locator('path[stroke="var(--color-sc-high)"]')).toHaveCount(1);
  await page.getByRole("button", { name: "2025–2035", exact: true }).click();
  await expect(chart).toHaveAttribute("aria-label", /2025–2035/);
  await expect(chart.locator('path[stroke="var(--color-muted)"]')).toHaveCount(0);
});

test("CSV download includes all territories, units and model provenance", async ({ page }, testInfo) => {
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Скачать срез по территориям" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("india-oils-2025-all-sea.csv");
  const path = testInfo.outputPath(download.suggestedFilename());
  await download.saveAs(path);
  expect(await download.failure()).toBeNull();
  const contents = await readFile(path, "utf8");
  expect(contents.charCodeAt(0)).toBe(0xfeff);
  const [header, ...rows] = parseCsv(contents);
  expect(rows).toHaveLength(37);
  expect(header).toEqual(expect.arrayContaining([
    "territory_id", "model_year", "period_label", "thousand_tonnes", "kg_per_person", "share_0_to_1",
    "population_million", "value_status", "source_ids", "confidence_kg", "limitations", "source_urls", "model_version",
  ]));
  const column = (row: string[], name: string) => row[header.indexOf(name)];
  expect(new Set(rows.map((row) => column(row, "territory_id"))).size).toBe(37);
  expect(rows.some((row) => column(row, "territory_id") === "India")).toBe(true);
  for (const row of rows) {
    expect(row).toHaveLength(header.length);
    expect(column(row, "model_year")).toBe("2025");
    expect(Number(column(row, "kg_per_person"))).toBeGreaterThan(0);
    expect(column(row, "value_status")).not.toBe("");
    expect(column(row, "source_ids")).not.toBe("");
    expect(column(row, "model_version")).toContain("0.2.3");
  }
  const kerala = rows.find((row) => column(row, "territory_id") === "Kerala")!;
  expect(column(kerala, "confidence_kg")).toBe("modelled");
  expect(column(kerala, "limitations")).not.toBe("");
});

test("manual chart scrubbing maps to its displayed range and stops playback", async ({ page, isMobile }) => {
  await page.getByLabel("Скорость воспроизведения").selectOption("1500");
  await page.getByRole("button", { name: "Воспроизвести годы", exact: true }).click();
  await expect(page.getByRole("button", { name: "Остановить воспроизведение" })).toBeVisible();
  const scrubber = page.getByRole("slider", { name: /^Год сценария:/ });
  await scrubber.scrollIntoViewIfNeeded();
  const bounds = await scrubber.boundingBox();
  expect(bounds).not.toBeNull();
  const x = bounds!.x + bounds!.width / 2;
  const y = bounds!.y + bounds!.height / 2;
  if (isMobile) await page.touchscreen.tap(x, y);
  else {
    await page.mouse.move(bounds!.x + bounds!.width / 5, y);
    await page.mouse.down();
    // Continue the drag outside the plot: pointer capture keeps the chosen year.
    await page.mouse.move(x, bounds!.y - 10);
    await page.mouse.up();
  }
  await expect(page.getByTestId("selected-year")).toHaveText("2030");
  await expect(page.getByRole("button", { name: "Воспроизвести годы", exact: true })).toBeVisible();
  // This wait checks the real timer after its interval; it is not a render delay.
  await page.waitForTimeout(1700);
  await expect(page.getByTestId("selected-year")).toHaveText("2030");
  await scrubber.focus();
  await page.keyboard.press("Home");
  await expect(page.getByTestId("selected-year")).toHaveText("2025");
});

test("equal shares share a color and fixed bins expose growth between years", async ({ page }) => {
  await page.getByRole("button", { name: "Предыдущий год", exact: true }).click();
  await page.getByLabel("Масло", { exact: true }).selectOption("mustard");
  await page.getByRole("button", { name: "доля, %", exact: true }).click();
  const map = page.locator(".india-map");
  const delhi = map.getByRole("button", { name: /^Дели:/ });
  const haryana = map.getByRole("button", { name: /^Харьяна:/ });
  const color = (element: Element) => getComputedStyle(element).fill;
  // Both territories may still be animating from different previous colors.
  // Read both fills on every attempt instead of freezing an intermediate value.
  await expect.poll(async () => {
    const [delhiColor, haryanaColor] = await Promise.all([
      delhi.evaluate(color),
      haryana.evaluate(color),
    ]);
    return delhiColor === haryanaColor;
  }, { message: "Equal shares converge to exactly the same computed fill" }).toBe(true);
  const step = (className: string | null) => Number(className?.match(/fill-step-(\d)/)?.[1]);
  expect(step(await delhi.getAttribute("class"))).toBe(step(await haryana.getAttribute("class")));

  await page.getByLabel("Масло", { exact: true }).selectOption("all");
  await page.getByRole("button", { name: "Следующий год", exact: true }).click();
  await expect(page.getByTestId("selected-year")).toHaveText("2025");
  const legend = await page.getByTestId("map-legend").innerText();
  const before = await map.getByRole("button").evaluateAll((buttons) => buttons.map((button) =>
    Number(button.getAttribute("class")?.match(/fill-step-(\d)/)?.[1])));
  await page.getByRole("slider", { name: "Год", exact: true }).press("End");
  await expect(page.getByTestId("selected-year")).toHaveText("2035");
  await expect(page.getByTestId("map-legend")).toHaveText(legend, { useInnerText: true });
  const after = await map.getByRole("button").evaluateAll((buttons) => buttons.map((button) =>
    Number(button.getAttribute("class")?.match(/fill-step-(\d)/)?.[1])));
  expect(after.some((value, index) => value > before[index]), "Growth should cross at least one fixed color threshold").toBe(true);
  expect(after.every((value, index) => value >= before[index]), "Growing per-capita values must never become lighter").toBe(true);
  await page.getByLabel("Сценарий после 2025 года").selectOption("high");
  await expect(page.getByTestId("map-legend")).toHaveText(legend, { useInnerText: true });
});

test("portable HTML opens from file and supports oil and territory selection", async ({ page }) => {
  // Regression: inserting the bundle as a String.replace replacement string
  // interpreted dollar sequences in React code and broke the embedded script.
  const file = pathToFileURL(resolve(process.cwd(), "artifacts/india-edible-oil-atlas-preview.html"));
  await page.goto(file.href);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Тел · Атлас растительных масел");
  await page.getByLabel("Масло", { exact: true }).selectOption("coconut");
  await page.getByLabel("Выбрать территорию").selectOption("Kerala");
  await expect(page.getByLabel("Масло", { exact: true })).toHaveValue("coconut");
  await expect(page.getByLabel("Выбрать территорию")).toHaveValue("Kerala");
  await expect(page.getByTestId("map-title")).toHaveText("Керала");
  await expect(page.getByTestId("metric-unit")).toHaveText("кг/чел в год");
  // The automatic browserErrors fixture also checks the portable page.
});
