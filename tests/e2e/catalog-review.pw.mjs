import { test, expect } from "playwright/test";
import { createRequire } from "node:module";

const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");

for (const prefix of ["", "/ru"]) {
  const language = prefix ? "ru" : "en";
  test(language + " chart values are readable before scrolling or playing the entrance animation", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 720 });
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto(process.env.TAKT_TEST_ORIGIN + prefix + "/metrics");
    const grid = page.getByRole("grid");
    await expect(grid).not.toBeInViewport();
    await expect(grid.getByRole("button").first()).toBeVisible();
    await page.addScriptTag({ path: axe });
    const issues = await page.evaluate(async () => {
      const { violations } = await window.axe.run(document, {
        runOnly: { type: "rule", values: ["heading-order", "color-contrast"] },
      });
      return violations.map(rule => [rule.id, rule.nodes.map(node => node.target)]);
    });
    expect(issues).toEqual([]);
    await expect(page.locator(".recharts-area-curve")).toBeVisible();
  });

  test(language + " finds each name, export and package first", async ({ page, request }) => {
    test.setTimeout(150_000);
    const origin = process.env.TAKT_TEST_ORIGIN;
    const { components } = await (await request.get(origin + "/agents" + prefix + "/search.json")).json();
    await page.goto(origin + prefix);
    const field = page.locator(".search input");
    for (const item of components) {
      for (const query of [item.title, item.name, item.export, (prefix ? "@takt-ru/" : "@takt/") + item.name]) {
        await field.fill(query);
        await expect(page.locator("article.specimen").first().locator(".specimen-caption h2")).toHaveText(item.title);
      }
    }
  });

  test(language + " controls fit in the catalog at narrow and wide breakpoints", async ({ page }) => {
    test.setTimeout(180_000);
    const origin = process.env.TAKT_TEST_ORIGIN;
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 901, height: 2450 });
    await page.goto(origin + prefix);
    await expect(page.locator(".search input")).toBeEnabled();
    await page.evaluate(() => document.fonts.ready);
    for (const width of [901, 320, 390, 601, 1440]) {
      await page.setViewportSize({ width, height: 2450 });
      const result = await page.evaluate(async () => {
        const stages = [...document.querySelectorAll(".demo-stage")];
        const issues = [];
        const seen = new Set();
        const tick = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        let tries = 0;
        while (seen.size < stages.length && tries++ < stages.length * 2) {
          const first = stages.find(node => !seen.has(node));
          first.scrollIntoView({ block: "start", behavior: "instant" });
          await tick();
          for (const stage of stages) {
            if (stage.dataset.active !== "true" || seen.has(stage) ||
              !stage.querySelector(":scope > :not(.preview-placeholder,.magnetic-field)")) continue;
            const box = stage.getBoundingClientRect();
            if (box.top > innerHeight || box.bottom < 0) continue;
            seen.add(stage);
            for (const control of stage.querySelectorAll("button,a[href],input,select,textarea,[role=button],[role=slider]")) {
              if (control.closest("[inert],[hidden],[aria-hidden=true],.sr-only") || !control.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
              const bounds = control.getBoundingClientRect();
              if (bounds.width <= 1 || bounds.height <= 1) continue;
              let scrollable = false;
              for (let node = control.parentElement; node && node !== stage; node = node.parentElement) {
                if (/auto|scroll/.test(getComputedStyle(node).overflow)) scrollable = true;
              }
              if (scrollable) continue;
              const overflow = Math.max(box.left - bounds.left, bounds.right - box.right, box.top - bounds.top, bounds.bottom - box.bottom);
              if (overflow > 1) issues.push([stage.className, control.getAttribute("aria-label") || control.textContent.slice(0, 40), overflow]);
            }
          }
        }
        return { count: stages.length, scanned: seen.size, issues, overflow: document.body.scrollWidth - innerWidth };
      });
      expect.soft(result.scanned, language + " " + width).toBe(result.count);
      expect.soft(result.overflow, language + " " + width).toBeLessThanOrEqual(1);
      expect.soft(result.issues, language + " " + width).toEqual([]);
    }
  });

  test(language + " keyboard navigation and page accessibility include installation and props", async ({ page }) => {
    const origin = process.env.TAKT_TEST_ORIGIN;
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const path of ["", "/components/chat-composer", "/components/tool-approval", "/components/receipt-printer", "/components/prompt-box"]) {
      await page.goto(origin + prefix + path);
      if (path) {
        const command = page.locator(".code-box pre").first();
        await command.focus();
        await expect(command).toBeFocused();
        await page.keyboard.press("Tab");
        await expect(page.locator(".code-box button").first()).toBeFocused();
        await expect(page.getByRole("table").first()).toBeAttached();
      } else {
        await expect(page.locator(".search input")).toBeEnabled();
      }
      await expect(page.locator(".demo-stage[data-active=true] .preview-placeholder")).toHaveCount(0);
      await page.addScriptTag({ path: axe });
      const issues = await page.evaluate(async () => {
        const result = await window.axe.run(document, {
          runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
          resultTypes: ["violations"],
        });
        return result.violations.flatMap(rule => rule.nodes.map(node => [rule.id, node.target]));
      });
      expect.soft(issues, path).toEqual([]);
    }
  });
}

test("the palette only blocks page shortcuts while open", async ({ page }) => {
  await page.goto(process.env.TAKT_TEST_ORIGIN);
  const search = page.locator(".search input");
  await search.fill("CommandButton");
  const count = page.locator(".stage-command-button output");
  await expect(count).toHaveText("0");
  await page.getByRole("button", { name: "Accent color" }).press("Enter");
  const graphite = page.getByRole("button", { name: "Graphite" });
  await expect(graphite).toBeFocused();
  await page.keyboard.press("/");
  await expect(graphite).toBeFocused();
  await page.keyboard.press("Control+Enter");
  await expect(count).toHaveText("0");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+Enter");
  await expect(count).toHaveText("1");
});

test("filters, accent and the install command survive a round trip", async ({ page, context }) => {
  const origin = process.env.TAKT_TEST_ORIGIN;
  await context.grantPermissions(["clipboard-read", "clipboard-write"], { origin });
  await page.goto(origin + "/ru");
  await expect(page.locator(".search input")).toBeEnabled();
  const palette = page.getByRole("button", { name: "Акцентный цвет" });
  await palette.press("Enter");
  await expect(page.getByRole("button", { name: "Графит" })).toBeFocused();
  await page.getByRole("button", { name: "Синий" }).click();
  await page.keyboard.press("Escape");
  await expect(palette).toBeFocused();
  await page.keyboard.press("/");
  await expect(page.locator(".search input")).toBeFocused();
  await page.locator(".filters").getByText("Мессенджер").click();
  await page.locator(".search input").fill("ChatComposer");
  await page.locator("article h2 a").first().click();
  await expect(page.locator("html")).toHaveAttribute("data-takt-accent", "");
  await expect(page.locator("html")).toHaveCSS("--takt-accent", "#2866cc");
  await page.locator(".code-box button").first().click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("/r/ru/chat-composer.json");
  await page.getByText("Takt / Каталог").click();
  await expect(page.locator(".search input")).toHaveValue("ChatComposer");
  await expect(page.locator(".filters button[aria-pressed=true]")).toHaveText("Мессенджер");
  await expect(page.locator("article")).toHaveCount(1);
});

test("a failed lazy chunk leaves search and code usable and retry fetches the module again", async ({ page }) => {
  const origin = process.env.TAKT_TEST_ORIGIN;
  await page.goto(origin + "/ru");
  const field = page.locator(".search input");
  await expect(field).toBeEnabled();
  let failed;
  let attempts = 0;
  let offline = true;
  await page.route("**/_next/static/chunks/*.js*", async (route) => {
    const url = route.request().url();
    if (failed) {
      if (url === failed) {
        attempts++;
        if (offline) return route.abort();
      }
      return route.continue();
    }
    const response = await route.fetch();
    const text = await response.text();
    if (!failed && text.includes("Отправить сообщение")) {
      failed = url;
      attempts++;
      return route.abort();
    }
    return route.fulfill({ response });
  });
  await field.fill("ChatComposer");
  await expect(page.locator(".stage-chat-composer [role=alert]")).toBeVisible();
  await expect(field).toBeEnabled();
  await page.locator(".code-button").first().click();
  await expect(page.getByRole("dialog").locator("code")).toContainText("ChatComposer");
  await page.keyboard.press("Escape");
  const automaticAttempts = attempts;
  offline = false;
  await page.locator(".stage-chat-composer [role=alert] button").click();
  await expect(page.locator(".stage-chat-composer textarea")).toBeVisible();
  await expect(field).toHaveValue("ChatComposer");
  expect(attempts).toBeGreaterThan(automaticAttempts);
});

test("state examples use the real controls for disabled, pending, failure and retry", async ({ page }) => {
  const origin = process.env.TAKT_TEST_ORIGIN;
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const [slug, action, error, done] of [
    ["chat-composer", "Отправить сообщение", "Ошибка отправки", "Отправлено"],
    ["tool-approval", "Разрешить", "Не удалось выполнить", "Разрешено"],
    ["receipt-printer", /Оплатить/, "Оплата не подтверждена", "Заказ оплачен"],
  ]) {
    await page.goto(origin + "/ru/components/" + slug);
    const stage = page.locator(".demo-stage");
    const trigger = stage.getByRole("button", { name: action });
    await page.getByRole("button", { name: "Недоступно" }).click();
    await expect(trigger).toBeDisabled();
    await page.getByRole("button", { name: "Ожидание" }).click();
    await trigger.click();
    await expect(stage.getByText(/Отправка…|Обрабатываем заказ|Проверяем действие…/)).toBeVisible();
    await page.getByRole("button", { name: "Ошибка и повтор" }).click();
    await trigger.click();
    await expect(stage.getByText(error, { exact: false })).toBeVisible();
    if (slug === "chat-composer") await trigger.click();
    else await stage.getByRole("button", { name: /Повторить/ }).click();
    await expect(stage.getByText(done, { exact: false })).toBeVisible();
  }
});
