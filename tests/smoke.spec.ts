import { chromium, expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("course, navigation, thematic progress and all responsive widths", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  for (const [file, minimum] of [["prompts.txt", 40], ["glossary.txt", 60], ["faq.txt", 35], ["issues.txt", 25]] as const) {
    expect((await readFile("src/content/" + file, "utf8")).trim().split("\n").length).toBeGreaterThanOrEqual(minimum);
  }
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Від вебсайту до Microsoft Store");
  for (const width of [320, 375, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.goto("#course");
  await expect(page.locator(".curriculum-lessons a")).toHaveCount(24);
  await page.goto("#lesson/17");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Product Identity і пакування");
  await expect(page.locator("nav [aria-current=page]")).toHaveAttribute("href", "#lesson/17");
  await page.getByRole("button", { name: "2 Publisher ID" }).click();
  await expect(page.locator(".flow-panel p")).toContainText("Identity/Publisher");
  await page.getByRole("button", { name: "Позначити пройденим" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Розділ пройдено" })).toHaveAttribute("aria-pressed", "true");
  await page.goto("#home");
  await expect(page.getByRole("link", { name: "Продовжити навчання" })).toHaveAttribute("href", "#lesson/17");
  await page.setViewportSize({ width: 320, height: 800 });
  await page.getByRole("button", { name: "Відкрити меню" }).click();
  await expect(page.getByRole("navigation", { name: "Меню курсу" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Відкрити меню" })).toBeFocused();
  await page.getByRole("combobox", { name: "Тема" }).selectOption("dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  expect(errors).toEqual([]);
});

test("global search, nested direct links, prompt favorites, copy and download", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("#lesson/5");
  await page.getByRole("searchbox", { name: "Пошук за курсом" }).fill("publisher");
  await expect(page.locator("mark").first()).toBeVisible();
  await page.locator(".search-results a").filter({ hasText: "Product Identity і пакування" }).first().click();
  await expect(page).toHaveURL(/#lesson\/17$/);
  await page.getByRole("link", { name: "Інтерактивна схема" }).click();
  await expect(page).toHaveURL(/#lesson\/17\/flow$/);
  await page.goto("#prompts");
  await page.getByRole("button", { name: "Обране · Мої справи з нуля" }).click();
  await page.getByRole("button", { name: "Обране", exact: true }).click();
  await expect(page.locator(".prompt-card")).toHaveCount(1);
  await page.getByRole("button", { name: "Копіювати", exact: true }).click();
  await expect(page.getByRole("button", { name: "Скопійовано" })).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("React + Vite + TypeScript");
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Завантажити бібліотеку Markdown" }).click();
  expect((await file).suggestedFilename()).toBe("windows-ai-lab-prompts.md");
  await page.reload();
  await page.getByRole("button", { name: "Обране", exact: true }).click();
  await expect(page.locator(".prompt-card")).toHaveCount(1);
  await page.goto("#reference/faq/faq-7");
  await expect(page.locator("#faq-7")).toHaveAttribute("open", "");
});

test("manifest, PNG icon and QR tools output browser-local files", async ({ page }) => {
  await page.goto("#tools/manifest");
  await page.getByRole("textbox", { name: "Повна назва" }).fill("Перевірка PWA");
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Завантажити JSON" }).click();
  const manifest = JSON.parse(await readFile((await (await file).path())!, "utf8"));
  expect(manifest.name).toBe("Перевірка PWA");
  expect(manifest.icons.map((icon: { sizes: string }) => icon.sizes)).toContain("512x512");
  await page.goto("#tools/validator");
  await page.getByRole("textbox", { name: "Вміст manifest" }).fill("{");
  await page.getByRole("button", { name: "Перевірити manifest" }).click();
  await expect(page.getByText("Синтаксис JSON некоректний.")).toBeVisible();
  await page.getByRole("textbox", { name: "Вміст manifest" }).fill(JSON.stringify(manifest));
  await page.getByRole("button", { name: "Перевірити manifest" }).click();
  await expect(page.getByText("Базові поля пройшли локальну перевірку")).toBeVisible();
  await page.goto("#tools/icon");
  await page.getByLabel("Вихідне зображення").setInputFiles("public/icons/icon-192.png");
  await page.getByRole("combobox", { name: "Розмір PNG" }).selectOption("512");
  await page.getByRole("combobox", { name: "Тип іконки" }).selectOption("maskable");
  const image = page.waitForEvent("download");
  await page.getByRole("link", { name: "Завантажити PNG" }).click();
  const output = await readFile((await (await image).path())!);
  expect(output.readUInt32BE(16)).toBe(512);
  expect(output.readUInt32BE(20)).toBe(512);
  await page.goto("#tools/qr");
  await page.getByRole("textbox", { name: "HTTPS-посилання" }).fill("javascript:alert(1)");
  await page.getByRole("button", { name: "Створити QR" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByRole("textbox", { name: "HTTPS-посилання" }).fill("https://example.org/app/");
  await page.getByRole("button", { name: "Створити QR" }).click();
  await expect(page.getByRole("img", { name: "QR-код для введеної адреси" })).toHaveAttribute("src", /^data:image\/png;base64,/);
});

test("simulator blocks incorrect values and permits a full training submission", async ({ page }) => {
  await page.goto("#tools/simulator");
  await page.getByRole("textbox", { name: "Навчальна назва латиницею" }).fill("Windows");
  await page.getByRole("button", { name: "Зарезервувати навчальну назву" }).click();
  await expect(page.getByRole("alert")).toContainText("назва зайнята");
  await page.getByRole("textbox", { name: "Навчальна назва латиницею" }).fill("My Tasks");
  await page.getByRole("button", { name: "Зарезервувати навчальну назву" }).click();
  await page.getByRole("button", { name: "Перевірити пакет" }).click();
  await expect(page.getByRole("alert")).toContainText("Ідентичність");
  await page.getByRole("textbox", { name: "Package ID" }).fill("Lab.Training.mytasks");
  await page.getByRole("textbox", { name: "Publisher ID" }).fill("CN=WindowsAILabTraining");
  await page.getByRole("textbox", { name: "Назва файла пакета" }).fill("app.msixbundle");
  await page.getByRole("textbox", { name: "Версія пакета" }).fill("1.0.0.0");
  await page.getByRole("button", { name: "Перевірити пакет" }).click();
  await page.getByRole("checkbox", { name: "Увімкнено генеративні функції" }).check();
  await page.getByRole("checkbox", { name: "Анкета IARC завершена" }).check();
  await page.getByRole("checkbox", { name: "Опис і скриншоти готові" }).check();
  await page.getByRole("button", { name: "Симулювати подання" }).click();
  await expect(page.getByRole("alert")).toBeVisible();
  await page.getByRole("checkbox", { name: "AI задекларовано в описі та Properties" }).check();
  await page.getByRole("button", { name: "Симулювати подання" }).click();
  await expect(page.getByRole("status")).toContainText("Навчальне подання пройшло");
});

test("listing, privacy, certification notes, readiness, routes and quiz", async ({ page }) => {
  await page.goto("#tools/listing");
  await page.getByRole("textbox", { name: "Зарезервована назва" }).fill("Мої справи");
  await page.getByRole("combobox", { name: "Мова чернетки" }).selectOption("en");
  await page.getByRole("textbox", { name: "Зарезервована назва" }).fill("My Tasks");
  await expect(page.locator(".listing-preview h2")).toHaveText("My Tasks");
  await page.getByRole("combobox", { name: "Мова чернетки" }).selectOption("uk");
  await expect(page.locator(".listing-preview h2")).toHaveText("Мої справи");
  await page.goto("#tools/privacy");
  await page.getByRole("textbox", { name: "Дані, мета й де вони зберігаються" }).fill("Дані залишаються локально.");
  await expect(page.locator(".code-output")).toContainText("Дані залишаються локально.");
  await page.goto("#tools/notes");
  await page.getByRole("combobox", { name: "Мова нотатки" }).selectOption("en");
  await expect(page.locator(".code-output")).toContainText("Test access instructions");
  await page.goto("#tools/readiness");
  await page.getByRole("checkbox", { name: "Є генеративний AI" }).check();
  await expect(page.locator(".check-list")).toContainText("AI розкрито");
  await page.getByRole("combobox", { name: "Чекліст" }).selectOption("post");
  await expect(page.locator(".check-list")).toContainText("Відгуки й аналітику");
  await page.goto("#tools/route");
  await page.getByRole("combobox", { name: "Мета поширення" }).selectOption("store");
  await expect(page.getByRole("link", { name: "Згенеруй пакет" })).toHaveAttribute("href", "#lesson/17");
  await page.goto("#reference/quiz");
  await page.getByRole("radio", { name: "Стабільна публічна Production URL" }).check();
  await expect(page.getByText("Правильних відповідей: 1 / 9")).toBeVisible();
});

test("Chromium PWA installation and offline reload in a regular profile", async ({ baseURL }) => {
  const profile = await mkdtemp(join(tmpdir(), "windows-ai-lab-pwa-"));
  const context = await chromium.launchPersistentContext(profile, {
    channel: "chromium",
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    ignoreHTTPSErrors: process.env.LAB_IGNORE_HTTPS === "1",
  });
  try {
    const page = context.pages()[0];
    const start = new URL("./", baseURL).href;
    await page.goto(start + "#lesson/6");
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    const cdp = await context.newCDPSession(page);
    const manifest = await cdp.send("Page.getAppManifest");
    expect(manifest.url).toContain("/ai_windows/manifest.webmanifest");
    expect(manifest.errors).toEqual([]);
    const installation = await cdp.send("Page.getInstallabilityErrors");
    expect(installation.installabilityErrors).toEqual([]);
    await cdp.send("PWA.install", { manifestId: start, installUrlOrBundleUrl: start });
    expect(await cdp.send("PWA.getOsAppState", { manifestId: start })).toHaveProperty("badgeCount");
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Офлайн і кеш");
    await page.goto(start + "#lesson/24");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Оновлення і підтримка");
    await page.goto(start + "#tools/qr");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Генератор QR");
    await context.setOffline(false);
    await cdp.send("PWA.uninstall", { manifestId: start });
  } finally {
    await context.close();
    await rm(profile, { recursive: true, force: true });
  }
});

test("automated WCAG A/AA rules in both themes", async ({ page }) => {
  for (const theme of ["light", "dark"]) {
    await page.goto("./");
    await page.getByRole("combobox", { name: "Тема" }).selectOption(theme);
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze()).violations).toEqual([]);
  }
});
