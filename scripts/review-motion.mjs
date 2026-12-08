import assert from "node:assert/strict";
import { chromium } from "playwright";
import { reviewMessenger } from "./review-messenger.mjs";
import { reviewEnglish } from "./review-english.mjs";
import { reviewHost } from "./review-motion-host.mjs";

// Run against the built catalog. Pass MOTION_REVIEW_URL to use another origin.
const origin = process.env.MOTION_REVIEW_URL ?? "http://127.0.0.1:3000";
const button = (stage, name) =>
  stage.getByRole("button", { name, exact: true });
const buttons = (stage) => stage.getByRole("button");
const first = (stage) => buttons(stage).first();
const textbox = (stage) => stage.getByRole("textbox").first();
const status = (stage) => stage.getByRole("status").first();
async function contains(node, text) {
  await node.filter({ hasText: text }).first().waitFor();
}
async function pressed(node, attribute = "aria-pressed") {
  const original = await node.getAttribute(attribute);
  assert(["true", "false"].includes(original), attribute);
  await node.press("Space");
  assert.notEqual(await node.getAttribute(attribute), original);
  await node.press("Enter");
  assert.equal(await node.getAttribute(attribute), original);
}
async function selections(stage) {
  const all = await stage.locator("button[aria-pressed]").all();
  assert(all.length > 1);
  for (const item of [...all, all[0]]) {
    await item.click();
    assert.equal(await item.getAttribute("aria-pressed"), "true");
    assert.equal(await stage.locator('button[aria-pressed="true"]').count(), 1);
  }
}
async function range(stage) {
  const input = stage.getByRole("slider");
  for (const [key, attr] of [
    ["End", "max"],
    ["Home", "min"],
  ]) {
    await input.press(key);
    assert.equal(
      await input.inputValue(),
      (await input.getAttribute(attr)) ?? (attr === "max" ? "100" : "0"),
    );
  }
  await input.press("ArrowRight");
  assert(
    Number(await input.inputValue()) > Number(await input.getAttribute("min")),
  );
}
async function tabs(stage) {
  const tabs = stage.getByRole("tab");
  for (const [key, index] of [
    ["End", (await tabs.count()) - 1],
    ["Home", 0],
    ["ArrowRight", 1],
    ["ArrowLeft", 0],
  ]) {
    await stage.getByRole("tab", { selected: true }).press(key);
    assert.equal(await tabs.nth(index).getAttribute("aria-selected"), "true");
    assert(await tabs.nth(index).evaluate((n) => n === document.activeElement));
    await stage
      .getByRole("tabpanel", { name: await tabs.nth(index).innerText() })
      .waitFor();
  }
}
async function hold(stage, page) {
  const node = first(stage);
  await node.focus();
  await page.keyboard.down("Space");
  await page.waitForTimeout(75);
  await page.keyboard.up("Space");
  assert(
    !/Опубликовано|Подтверждено/.test(
      (await node.getAttribute("aria-label")) ?? (await node.innerText()),
    ),
  );
  await page.keyboard.down("Space");
  try {
    await stage
      .getByRole("button", { name: /Опубликовано|Подтверждено/ })
      .waitFor();
  } finally {
    await page.keyboard.up("Space");
  }
  await stage
    .getByRole("button", { name: /Удерживайте|Опубликовать/ })
    .waitFor();
}
async function drag(node, page, dx, dy) {
  const box = await node.boundingBox();
  const x = box.x + Math.min(20, box.width / 2),
    y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 6 });
  await page.mouse.up();
}
// Native touch events let Chromium arbitrate horizontal drags against scrolling.
async function swipeRight(node, page) {
  await node.scrollIntoViewIfNeeded();
  const box = await node.boundingBox();
  const session = await page.context().newCDPSession(page);
  try {
    await session.send("Emulation.setTouchEmulationEnabled", { enabled: true });
    const y = box.y + box.height / 2;
    for (let step = 0; step <= 10; step++) {
      await session.send("Input.dispatchTouchEvent", {
        type: step ? "touchMove" : "touchStart",
        touchPoints: [{ x: box.x + box.width * (0.21 + step * 0.052), y }],
      });
    }
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
  } finally {
    await session.detach();
  }
}
const scenarios = {
  "issue-board": async (s,page) => {
    await button(s,"Добавить задачу").click();
    assert(await button(s,"Создать").isDisabled());
    const input = s.getByRole("textbox",{name:"Название задачи"});
    await input.fill("Проверить доску");
    await input.press("Enter");
    const issue = s.locator("[data-issue]").filter({hasText:"Проверить доску"});
    await issue.getByRole("button", { name: /^Статус/ }).click();
    await page.getByRole("menuitemradio",{name:"В работе",exact:true}).click();
    await s.getByRole("region",{name:"В работе",exact:true}).getByText("Проверить доску").waitFor();
    await button(s,"Добавить задачу").click();
    await input.press("Escape");
    assert.equal(await input.count(),0);
  },
  "issue-table": async (s,page) => {
    const row = s.getByRole("row").filter({hasText:"LAB-24"});
    await row.getByRole("button",{name:/Переименовать/}).click();
    const input = row.getByRole("textbox");
    await input.fill("Отменённое имя");
    await input.press("Escape");
    await row.getByText("Поиск по урокам",{exact:true}).waitFor();
    await row.getByRole("button",{name:/Переименовать/}).click();
    await input.fill("Поиск по курсу");
    await input.press("Enter");
    await row.getByText("Поиск по курсу",{exact:true}).waitFor();
    await row.getByRole("button",{name:/^Приоритет/}).click();
    await page.getByRole("menuitemradio",{name:"Низкий",exact:true}).click();
    await contains(row,"Низкий");
    await button(s,"Приоритет").click();
    assert.match(await s.locator("tbody tr").first().textContent(),/LAB-24/);
  },
  "cycle-planner": async s => {
    const issue = s.getByRole("button",{name:/LAB-24/});
    await issue.click();
    await contains(s.getByRole("status"),"Сверх плана · 2 pt");
    await issue.press("Space");
    await contains(s.getByRole("status"),"Резерв · 3 pt");
    await s.getByRole("button",{name:/LAB-22/}).click();
    await contains(s.getByRole("status"),"План заполнен");
  },
  "latency-chart": async s => {
    await s.locator(".recharts-area-curve").waitFor();
    await s.getByRole("button", {name: /^p50$/i}).click();
    await contains(s.locator("output"), "81");
    const travel = await button(s, "Предыдущий замер").evaluate(async control => {
      const chart = control.closest('[data-slot="card"]').querySelector('[data-slot="chart"]');
      const marker = () => chart.querySelector('circle[r="4"]');
      const path = () => chart.querySelector(".recharts-area-curve");
      const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
      // The dot is positioned with a transform, so cx/cy stay at the origin.
      const placed = (dot) => {
        const svg = dot.ownerSVGElement;
        const bounds = dot.getBoundingClientRect();
        const point = svg.createSVGPoint();
        point.x = bounds.left + bounds.width / 2;
        point.y = bounds.top + bounds.height / 2;
        return point.matrixTransform(svg.getScreenCTM().inverse());
      };
      // Finish the percentile morph before testing a sample change on the settled curve.
      const deadline = performance.now() + 4000;
      let settledFrames = 0;
      while (settledFrames < 3) {
        await frame();
        const dot = marker();
        const curve = path();
        const end = curve.getPointAtLength(curve.getTotalLength());
        const point = placed(dot);
        const distance = Math.hypot(end.x - point.x, end.y - point.y);
        const visible = getComputedStyle(dot.parentElement.parentElement).opacity === "1";
        settledFrames = visible && distance < 1 ? settledFrames + 1 : 0;
        if (performance.now() > deadline) throw new Error("Percentile curve did not settle at the selected sample");
      }
      const positions = new Set();
      let followsCurve = true;
      const start = placed(marker()).x;
      control.click();
      const departure = performance.now();
      while (performance.now() - departure < 650) {
        await frame();
        const dot = marker();
        const point = placed(dot);
        positions.add(Math.round(point.x * 100));
        followsCurve &&= path().isPointInStroke(point) && getComputedStyle(dot.parentElement.parentElement).opacity === "1";
      }
      return { followsCurve, steps: positions.size, moved: placed(marker()).x < start,
        reduced: matchMedia("(prefers-reduced-motion: reduce)").matches };
    });
    assert(travel.moved && travel.followsCurve, "Visible marker follows the chart stroke");
    assert(travel.reduced ? travel.steps <= 2 : travel.steps > 2, "Respect the motion preference");
    await contains(s.locator("output"), "78");
    await button(s, "Следующий замер").click();
    assert(await button(s, "Следующий замер").isDisabled());
  },
  "conversion-funnel": async s => {
    await s.getByRole("button", {name: /Начали урок/}).click();
    await contains(s.locator("[aria-live]"), "79,5");
    await s.getByRole("button", {name: /Записались/}).press("Enter");
    await contains(s.locator("[aria-live]"), "Базовая группа");
  },
  "cohort-retention": async s => {
    const cell = s.getByRole("button", {name: /^08 апр, Неделя 2, 68\s*%$/});
    await cell.click();
    assert.equal(await cell.getAttribute("aria-pressed"), "true");
    await contains(s.locator("output"), "68");
    await contains(s, "81 / 120");
    assert.equal(await s.locator('td[aria-label="Нет наблюдения"] button').count(), 0);
  },
  "channel-list": async s => {
    const dm = button(s, "Майя Ли");
    await dm.click();
    assert.equal(await dm.getAttribute("aria-current"), "true");
  },
  "chat-composer": async s => {
    assert(await button(s, "Отправить сообщение").isDisabled());
    await textbox(s).focus();
    const appearance = await textbox(s).evaluate(el => ({
      field: getComputedStyle(el).outlineStyle,
      ring: getComputedStyle(el.form).getPropertyValue("--tw-ring-shadow"),
      radius: parseFloat(getComputedStyle(el.form).borderRadius),
    }));
    assert.equal(appearance.field, "none");
    assert.match(appearance.ring, /2px/);
    assert(appearance.radius > 0);
    await textbox(s).fill("Первая строка");
    await textbox(s).press("Shift+Enter");
    assert.match(await textbox(s).inputValue(), /\n$/);
    await textbox(s).press("Enter");
    await contains(status(s), "Отправлено");
    assert.equal(await textbox(s).inputValue(), "");
  },
  "message-reactions": async s => {
    await button(s, "Аплодисменты, 3").click();
    assert.equal(await button(s, "Аплодисменты, 4").getAttribute("aria-pressed"), "true");
    await button(s, "Аплодисменты, 4").click();
    await button(s, "Аплодисменты, 3").waitFor();
  },
  "chat-post": async stage => {
    await stage.getByRole("article").getByText("Takt v2.0").waitFor();
    assert.equal(await stage.getByRole("link").getAttribute("href"), "/llms.txt");
  },
  "message-thread": async s => {
    await textbox(s).fill("Ответ из проверки");
    await textbox(s).press("Enter");
    await s.getByText("Ответ из проверки", { exact: true }).waitFor();
  },
  "course-messenger": async s => {
    await button(s, "Выбрать диалог").click();
    await button(s, "Майя Ли").click();
    await textbox(s).fill("Личный вопрос");
    await textbox(s).press("Enter");
    await s.getByText("Личный вопрос", { exact: true }).waitFor();
  },
  "lesson-outline": async s => {
    await s.getByRole("button", { name: /Границы строки/ }).click();
    await button(s,"Открыть урок").click();
    await contains(status(s), "Якоря");
  },
  "code-exercise": async s => {
    const editor = s.getByRole("textbox", {name:"pattern.regex"});
    await editor.fill("[");
    await button(s,"Запустить").click();
    await button(s,"К строке с ошибкой").click();
    assert(await editor.evaluate(el => el === document.activeElement));
    await editor.fill("^UI-[0-9]$");
    await button(s,"Проверить решение").click();
    const ask = button(s,"Разобрать тест");
    await ask.scrollIntoViewIfNeeded();
    const geometry = () => s.evaluate(el => ({
      scroll: window.scrollY, height: el.getBoundingClientRect().height,
    }));
    const before = await geometry();
    await ask.click();
    const back = button(s,"К результату");
    assert(await back.evaluate(el => el === document.activeElement));
    assert.deepEqual(await geometry(), before);
    await back.press("Escape");
    assert(await ask.evaluate(el => el === document.activeElement));
    assert.deepEqual(await geometry(), before);
    await ask.click();
    await button(s,"Как работает повторение?").click();
    await button(s,"Отправить").click();
    await s.getByRole("button",{name:/Повторения в шаблоне/}).click();
    await s.getByRole("blockquote").waitFor();
    await button(s,"Вернуться").click();
    assert(await editor.evaluate(el => el === document.activeElement));
    await editor.fill("^UI-[0-9]+$");
    await button(s,"Проверить решение").click();
    await s.getByText("5 / 5",{exact:true}).waitFor();
  },
  "run-console": async s => {
    await button(s,"Повторить пример").click();
    await button(s,"Остановить").click();
    await contains(status(s),"Остановлено");
    await button(s,"Повторить пример").click();
    await contains(status(s),"UI-42");
  },
  "test-results": async s => {
    assert.match(await s.locator("dl").innerText(),/нет/);
    await s.getByRole("button",{name:/UI-7/}).click();
    assert.doesNotMatch(await s.locator("dl").innerText(),/нет/);
  },
  "ask-tutor": async s => {
    await s.getByRole("button", { name: "pattern.regex", exact: true }).click();
    await button(s,"Как работает повторение?").click();
    await button(s,"Отправить").click();
    await s.getByRole("button",{name:/Повторения в шаблоне/}).waitFor();
  },
  "lesson-citation": async s => {
    await s.getByRole("button",{name:/Повторения в шаблоне/}).click();
    await s.getByRole("blockquote").waitFor();
    await button(s,"Вернуться").click();
    assert.equal(await s.getByRole("blockquote").count(),0);
  },
  "predict-output": async s => {
    assert(await button(s,"Сверить прогноз").isDisabled());
    await button(s,"5").click();
    await button(s,"Сверить прогноз").click();
    await contains(status(s),"Вывод программы");
    await button(s,"Ещё раз").click();
    await button(s,"2").click();
    await button(s,"Сверить прогноз").click();
    await contains(status(s),"Верно");
  },
  "execution-trace": async s => {
    assert(await button(s,"Назад").isDisabled());
    await button(s,"Шаг вперёд").click();
    assert.match(await s.locator('[aria-current=step]').innerText(),/for/);
    await button(s,"Назад").click();
    assert.match(await s.locator('[aria-current=step]').innerText(),/let total/);
  },
  "hint-ladder": async s => {
    await button(s,"Открыть подсказку").click();
    await button(s,"Ещё подсказка").click();
    await button(s,"Ещё подсказка").click();
    assert.equal(await s.getByRole("listitem").count(),3);
    await button(s,"Скрыть подсказки").click();
    assert.equal(await s.getByRole("listitem").count(),0);
  },
  "magnetic-button": async (s) => {
    const b = first(s);
    await b.hover();
    await b.press("Space");
    assert(await b.evaluate((n) => n === document.activeElement));
  },
  "flip-counter": async (s) => {
    await button(s, "Увеличить").click();
    await contains(status(s), "13");
    await button(s, "Уменьшить").press("ArrowDown");
    await contains(status(s), "12");
  },
  "swipe-deck": async (s) => {
    const b = first(s),
      start = await b.getAttribute("aria-label");
    await b.press("ArrowLeft");
    await s
      .getByRole("button", { name: start, exact: true })
      .waitFor({ state: "detached" });
    await s.getByRole("button", { name: "Назад" }).click();
    await s.getByRole("button", { name: start, exact: true }).waitFor();
  },
  "spring-dock": selections,
  "rubber-dock": selections,
  "segmented-control": selections,
  "plan-switch": async (s) => {
    await selections(s);
    await contains(s, "1 200");
  },
  "spring-switch": (s) => pressed(s.getByRole("switch"), "aria-checked"),
  "wave-slider": async (s) => {
    const r = s.getByRole("slider");
    const start = await r.inputValue();
    await first(s).click();
    assert.equal(await r.inputValue(), "0");
    await first(s).click();
    assert.equal(await r.inputValue(), start);
    await range(s);
  },
  "hold-button": hold,
  "hold-to-publish": hold,
  "rolling-text": async (s) => {
    const b = first(s);
    const start = await b.getAttribute("aria-label");
    await b.press("ArrowRight");
    await s
      .getByRole("button", { name: start, exact: true })
      .waitFor({ state: "detached" });
    await b.press("ArrowLeft");
    assert.equal(await b.getAttribute("aria-label"), start);
  },
  "bloom-menu": async (s) => {
    const trigger = first(s);
    await trigger.click();
    assert((await buttons(s).count()) > 1);
    await buttons(s).nth(1).click();
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    await trigger.click();
    await trigger.press("Escape");
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
  },
  "invite-people": async (s) => {
    const email = textbox(s);
    await email.fill("invalid");
    await email.press("Enter");
    assert.equal(await email.evaluate((n) => n.validity.valid), false);
    await email.fill("mira@example.com");
    await email.press("Enter");
    await contains(s, "Этот адрес уже есть");
    await email.fill("team@example.org");
    await email.press("Enter");
    await contains(s, "Добавлен team@example.org");
    await button(s, "team").click();
    await contains(s, "team@example.org");
  },
  "focus-mode": (s) => pressed(first(s)),
  "bell-button": (s) => pressed(first(s)),
  "music-toggle": (s) => pressed(first(s)),
  "morph-tooltip": async (s) => {
    for (const b of await buttons(s).all()) {
      await b.focus();
      await pressed(b);
      await b.press("Escape");
      await s.getByRole("tooltip").waitFor({ state: "hidden" });
    }
  },
  "command-button": async (s) => {
    const b = first(s);
    await b.press("Enter");
    await b.press("Control+Enter");
    await contains(status(s), "2");
  },
  "loading-success": async (s) => {
    await first(s).click();
    assert(await first(s).isDisabled());
    await s.getByRole("button", { name: /Готово|Успешно/ }).waitFor();
    await first(s).click();
    assert(await first(s).isDisabled());
  },
  "copy-button": async (s, p) => {
    await p
      .context()
      .grantPermissions(["clipboard-read", "clipboard-write"], { origin });
    await first(s).click();
    await contains(s, "Скопировано");
    await button(s, "Скопировать").waitFor();
  },
  "like-burst": (s) => pressed(first(s)),
  "slide-to-confirm": async (s, p) => {
    const r = s.getByRole("slider");
    const reset = button(s, "Сбросить подтверждение");
    const start = button(s, "Подтвердить без жеста");
    const commit = button(s, "Подтвердить");
    await start.click();
    assert(await commit.evaluate((el) => el === document.activeElement));
    assert.equal(await reset.count(), 0);
    await button(s, "Отмена").click();
    assert(await start.evaluate((el) => el === document.activeElement));
    await start.click();
    await commit.click();
    assert(await r.isDisabled());
    await reset.click();
    await drag(r, p, 36, 0);
    assert.equal(await r.inputValue(), "0");
    const track = await r.boundingBox();
    const y = track.y + track.height / 2;
    for (const offset of [43, 11, track.width / 2]) {
      await p.mouse.move(track.x + offset, y);
      await p.mouse.down();
      await p.mouse.move(track.x + track.width - 26, y, { steps: 4 });
      assert(await r.isEnabled());
      await p.mouse.up();
      assert(await r.isDisabled());
      await reset.click();
    }
    for (const [x, endY] of [
      [track.x + track.width - 26, y - 40],
      [track.x + track.width / 2, y],
    ]) {
      await p.mouse.move(track.x + 25, y);
      await p.mouse.down();
      await p.mouse.move(track.x + track.width - 26, y, { steps: 4 });
      assert(await r.isEnabled());
      await p.mouse.move(x, endY);
      await p.mouse.up();
      assert(await r.isEnabled());
      assert.equal(await r.inputValue(), "0");
    }
    await p.mouse.click(track.x + track.width - 10, y);
    assert.equal(await r.inputValue(), "0");
    await p.mouse.move(track.x + 25, y);
    await p.mouse.down();
    await p.mouse.move(track.x + 100, y);
    await p.keyboard.press("Escape");
    await p.mouse.move(track.x + track.width + 10, y);
    await p.mouse.up();
    assert.equal(await r.inputValue(), "0");
    for (let i = 0; i < 5; i++) await r.press("PageUp");
    const rect = await r.boundingBox();
    const middle =
      rect.x + 27 + ((rect.width - 54) * Number(await r.inputValue())) / 100;
    await p.mouse.move(middle, rect.y + rect.height / 2);
    await p.mouse.down();
    await p.mouse.move(rect.x + rect.width - 26, rect.y + rect.height / 2, {
      steps: 8,
    });
    await p.mouse.up();
    assert(await r.isDisabled());
    await reset.click();
    assert.equal(await r.inputValue(), "0");
  },
  "cart-button": async (s) => {
    await first(s).click();
    await button(s, "Добавить один").click();
    await button(s, "Убрать один").click();
    await button(s, "Убрать один").click();
    await button(s, "В корзину").waitFor();
  },
  "undo-button": async (s) => {
    await first(s).click();
    await contains(status(s), "удалена");
    await first(s).click();
    await contains(status(s), "Черновик");
  },
  "unlock-face-id": async (s) => {
    await Promise.all([
      s.locator("button:disabled").waitFor(),
      first(s).click(),
    ]);
    await contains(first(s), "Готово");
    await first(s).click();
    await contains(first(s), "Начать сканирование");
    await s.getByText("Закрытый файл").waitFor();
  },
  "spring-dropdown": async (s) => {
    const trigger = s.locator("button[aria-expanded]");
    await trigger.press("Enter");
    await button(s, "Готово").click();
    await contains(trigger, "Готово");
    await trigger.press("Space");
    await button(s, "На проверке").press("Escape");
    assert.equal(await trigger.getAttribute("aria-expanded"), "false");
    assert(await trigger.evaluate((el) => el === document.activeElement));
    assert.equal(await buttons(s).count(), 1);
  },
  "morph-island": async (s) => {
    for (const label of ["Таймер", "Экспорт", "Звонок"]) {
      await button(s, label).click();
      assert.equal(await button(s, label).getAttribute("aria-pressed"), "true");
      if (label === "Экспорт") await contains(s, "Экспорт готов");
    }
    await button(s, "Отклонить звонок").click();
    assert.equal(await button(s, "Покой").getAttribute("aria-pressed"), "true");
    await button(s, "Звонок").click();
    await button(s, "Принять звонок").click();
    assert.equal(await button(s, "Покой").getAttribute("aria-pressed"), "true");
  },
  "tab-pill": tabs,
  "swipe-tabs": tabs,
  "dynamic-menu": async (s) => {
    await first(s).click();
    await button(s, "Экспорт").click();
    await button(s, "Назад").click();
    await button(s, "Экспорт").click();
    await buttons(s).last().click();
    assert.equal(await first(s).getAttribute("aria-expanded"), "false");
    assert(await first(s).evaluate((n) => n === document.activeElement));
  },
  "sidebar-collapse": async (s) => {
    await buttons(s).last().click();
    await pressed(first(s), "aria-expanded");
    assert.equal(await buttons(s).last().getAttribute("aria-pressed"), "true");
  },
  "pagination-dots": async (s) => {
    await first(s).press("End");
    await contains(status(s), "05");
    await buttons(s).last().press("Home");
    await contains(status(s), "01");
  },
  "command-palette": async (s, p) => {
    await first(s).click();
    const d = p.getByRole("dialog"),
      input = d.getByRole("combobox");
    await input.fill("xxxxx");
    await contains(d, "Ничего не найдено");
    await input.fill("файл");
    await input.press("Enter");
    await d.waitFor({ state: "hidden" });
    await first(s).click();
    await input.press("Escape");
    await d.waitFor({ state: "hidden" });
  },
  "step-progress": async (s) => {
    const current = s.locator('button[aria-current="step"]');
    assert.equal(await current.getAttribute("aria-label"), "01 Данные");
    await button(s, "Далее").click();
    assert.equal(await current.getAttribute("aria-label"), "02 Оформление");
    await button(s, "Далее").click();
    assert.equal(await current.getAttribute("aria-label"), "03 Проверка");
    await button(s, "Сначала").click();
    await contains(status(s), "Данные");
    await button(s, "03 Проверка").press("Enter");
    await button(s, "02 Оформление").press("Space");
    assert.equal(await current.getAttribute("aria-label"), "02 Оформление");
    await contains(status(s), "Оформление");
  },
  toolbar: async (s) => {
    for (const b of await buttons(s).all()) await pressed(b);
  },
  "morph-popover": async (s) => {
    await first(s).click();
    const field = textbox(s);
    assert(await button(s, "Отправить").isDisabled());
    await field.fill("Больше переходов");
    await field.press("Escape");
    await button(s, "Обратная связь").press("Enter");
    assert.equal(await field.inputValue(), "Больше переходов");
    await field.press("Control+Enter");
    await contains(status(s), "Спасибо за отзыв");
    await button(s, "Обратная связь").waitFor();
  },
  "letter-limit": async (s) => {
    const i = textbox(s);
    const value = "👩🏽‍🎨".repeat(80);
    await i.fill(value + "x");
    assert.equal(await i.inputValue(), value);
    await contains(s, "Лимит достигнут");
    await i.fill("");
    await contains(s, "0 / 80");
  },
  "file-drop": async (s) => {
    const file = s.locator("input[type=file]");
    await file.setInputFiles({
      name: "review.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("ok"),
    });
    await contains(s, "review.txt");
    await s.locator("label").evaluate((el) => {
      const dataTransfer = new DataTransfer();
      dataTransfer.setData("text/plain", "other drag");
      el.dispatchEvent(
        new DragEvent("drop", {
          dataTransfer,
          bubbles: true,
          cancelable: true,
        }),
      );
    });
    await contains(s, "review.txt");
    await s.getByRole("button", { name: /Убрать/ }).click();
    assert.equal(await s.locator("li").count(), 0);
  },
  "springy-input": async (s) => {
    const input = s.getByRole("searchbox");
    assert(await button(s, "Найти").isDisabled());
    await input.click();
    assert.equal(
      await input.evaluate((el) => getComputedStyle(el).outlineStyle),
      "none",
    );
    await input.fill("Команда");
    await input.press("Enter");
    await contains(status(s), "Запрос принят");
    await button(s, "Очистить").click();
    assert.equal(await input.inputValue(), "");
  },
  "otp-code": async (s) => {
    const i = textbox(s);
    await i.fill("12а345");
    assert.equal(await i.inputValue(), "1234");
    await i.press("Backspace");
    assert.equal(await i.inputValue(), "123");
  },
  "star-rating": selections,
  "tag-input": async (s) => {
    const i = textbox(s);
    await i.fill("Новый");
    await i.press(",");
    await button(s, "Удалить Новый").waitFor();
    await i.fill("Новый");
    await i.press("Enter");
    assert.equal(await button(s, "Удалить Новый").count(), 1);
    await contains(s, "уже есть");
    assert.equal(await i.inputValue(), "Новый");
    await i.fill("");
    await i.press("Backspace");
    await button(s, "Удалить Новый").waitFor({ state: "detached" });
  },
  "password-strength": async (s) => {
    const i = s.locator("input");
    await i.fill("Ébc1234!");
    await contains(s, "Все критерии выполнены");
    await i.fill("123");
    await contains(s, "Заглавная буква");
    await i.fill("");
    assert.equal(await i.inputValue(), "");
  },
  "checkbox-list": async (s) => {
    const list = await s.getByRole("checkbox").all();
    for (const item of list) await item.check();
    await contains(s, "3 / 3");
    for (const item of list) await item.uncheck();
    await contains(s, "0 / 3");
  },
  "jelly-slider": range,
  "detent-dial": range,
  scrubber: range,
  "exposure-slider": async (s) => {
    await range(s);
    // The visible label is the accessible name, so it changes with the comparison.
    let compare = button(s, "Сравнить с оригиналом");
    assert.equal(await compare.getAttribute("aria-pressed"), "false");
    await compare.press("Space");
    compare = button(s, "До / После");
    assert.equal(await compare.getAttribute("aria-pressed"), "true");
    await compare.press("Enter");
    assert.equal(await button(s, "Сравнить с оригиналом").getAttribute("aria-pressed"), "false");
    await button(s, "Сбросить экспозицию").click();
    assert(await button(s, "Сбросить экспозицию").isDisabled());
  },
  "wheel-picker": async (s) => {
    await first(s).press("End");
    assert.equal(await buttons(s).last().getAttribute("aria-pressed"), "true");
    await buttons(s).last().press("Home");
    assert.equal(await first(s).getAttribute("aria-pressed"), "true");
  },
  "receipt-printer": async (s) => {
    await s.getByRole("button", { name: /^Оплатить/ }).click();
    await contains(status(s), "Обрабатываем заказ");
    await button(s, "Напечатать ещё раз").waitFor();
    await contains(s, "DEMO-024");
    await button(s, "Напечатать ещё раз").click();
    await button(s, "Напечатать ещё раз").waitFor();
    await contains(status(s), "Заказ оплачен");
  },
  "card-field": async (s) => {
    assert.equal(await s.locator("input,iframe").count(), 0);
    await button(s, "Подставить тестовую карту").press("Enter");
    await contains(status(s), "4242");
    assert(!(await s.innerText()).includes("4242424242424242"));
    await button(s, "Сбросить").click();
    await button(s, "Подставить тестовую карту").waitFor();
  },
  "signature-pad": async (s, p) => {
    const undo = button(s, "Отменить последний штрих");
    assert(await undo.isDisabled());
    await drag(s.locator("canvas"), p, 42, 10);
    await undo.click();
    assert(await undo.isDisabled());
    await drag(s.locator("canvas"), p, 33, 3);
    await button(s, "Очистить").click();
    assert(await button(s, "Сохранить").isDisabled());
  },
  "parallax-ticket": (s) => pressed(first(s)),
  "glass-lens": (s) => pressed(first(s)),
  "pull-refresh": async (s, p) => {
    const b = first(s);
    await b.click();
    await drag(b, p, 0, 24);
    await contains(status(s), "2");
    await drag(s.getByText("Макет студии.fig"), p, 0, 105);
    await contains(status(s), "3");
  },
  "expand-card": async (s) => {
    for (const title of [
      "Коллекция Glass",
      "Коллекция Orbit",
      "Коллекция Fold",
    ]) {
      const row = s.getByRole("button", { name: new RegExp("^" + title) });
      await row.press("Enter");
      assert.equal(await row.getAttribute("aria-expanded"), "true");
      assert.equal(await buttons(s).count(), 1);
      await row.press("Escape");
      assert.equal(await buttons(s).count(), 3);
    }
  },
  "fan-cards": (s) => pressed(first(s), "aria-expanded"),
  "boarding-pass": (s) => pressed(first(s), "aria-expanded"),
  "stat-card": async (s) => {
    const mode = s.getByRole("button", { name: /^(Столбцы|Линия)$/ });
    const point = s.getByRole("button", { name: /^Значение / }).last();
    await mode.click();
    assert.equal(await point.locator("span").count(), 1);
    assert.equal(await s.locator("linearGradient").count(), 0);
    await mode.click();
    const travel = await s.evaluate(async (stage) => {
      const points = stage.querySelectorAll("button[aria-label^='Значение ']");
      const path = stage.querySelector("path[vector-effect]");
      const length = path.getTotalLength();
      const start = path.getPointAtLength(0).x;
      const end = path.getPointAtLength(length).x;
      const nextFrame = () => new Promise(requestAnimationFrame);
      points[0].focus();
      await nextFrame();
      points[points.length - 1].focus();
      let intermediate = false;
      let error = 0;
      let x = start;
      const deadline = performance.now() + 2000;
      while (Math.abs(end - x) > 0.05 && performance.now() < deadline) {
        await nextFrame();
        const marker = stage.querySelector("ellipse");
        x = marker.cx.baseVal.value;
        intermediate ||= x > start + 0.1 && x < end - 0.1;
        let lo = 0, hi = length;
        for (let step = 0; step < 16; step++) {
          const mid = (lo + hi) / 2;
          if (path.getPointAtLength(mid).x < x) lo = mid;
          else hi = mid;
        }
        error = Math.max(error, Math.abs(marker.cy.baseVal.value - path.getPointAtLength(hi).y));
      }
      return { intermediate, error, remaining: Math.abs(end - x), reduced: matchMedia("(prefers-reduced-motion: reduce)").matches };
    });
    assert.equal(travel.intermediate, !travel.reduced, "marker motion between focused values");
    assert(travel.error < 0.1 && travel.remaining < 0.05, JSON.stringify(travel));
    await point.hover();
    await s.locator("svg ellipse").waitFor();
    assert.equal(await s.locator("linearGradient stop").count(), 2);
    assert.equal(await point.locator("span").count(), 0);
    await pressed(s.getByRole("button", { name: /^(День|Неделя) ↔$/ }));
    await buttons(s).last().focus();
    await contains(status(s), "21");
  },
  "profile-card": async (s) => {
    const follow = button(s, "Подписаться");
    const width = (await follow.boundingBox()).width;
    await follow.click();
    const subscribed = button(s, "Вы подписаны");
    await s.getByText("12 490", { exact: true }).waitFor({ state: "attached" });
    const message = button(s, "Сообщение");
    await message.click();
    assert((await subscribed.boundingBox()).width < width * 0.65);
    await s.getByLabel("Черновик сообщения").fill("Привет!");
    await subscribed.click();
    assert.equal(await message.count(), 0);
    await pressed(first(s), "aria-expanded");
  },
  "notification-stack": async (s, page) => {
    await first(s).click();
    const front = s.locator('[data-notice="review"]');
    await swipeRight(front, page);
    await front.waitFor({ state: "detached" });
    while (await s.getByRole("button", { name: /Скрыть/ }).count())
      await s
        .getByRole("button", { name: /Скрыть/ })
        .first()
        .click();
    await contains(s, "Новых уведомлений нет");
  },
  "page-flip": async (s) => {
    await first(s).press("ArrowLeft");
    await contains(s, "3 / 3");
    await first(s).click();
    await contains(s, "1 / 3");
  },
  "stack-panel": async (s, page) => {
    await s.getByRole("button", { name: /^Проекты/ }).click();
    await button(s, "Коллекция Glass В работе").click();
    await button(s, "На ревью").click();
    assert.equal(
      await button(s, "На ревью").getAttribute("aria-pressed"),
      "true",
    );
    await button(s, "Назад").press("Escape");
    const project = button(s, "Коллекция Glass На ревью");
    await project.waitFor();
    assert(await project.evaluate((el) => document.activeElement === el));
    await swipeRight(project, page);
    await s.getByRole("button", { name: /^Проекты/ }).waitFor();
  },
  "glass-player": async (s) => {
    await pressed(button(s, "Повторять трек"));
    await pressed(button(s, "Без звука"));
    const seek = s.getByRole("slider");
    await seek.press("ArrowRight");
    assert(Number(await seek.inputValue()) > 0);
    await button(s, "Воспроизвести").click();
    await button(s, "Пауза").click();
    await contains(status(s), "На паузе");
  },
  "weight-wave": async (s) => {
    const b = first(s);
    const before = await b.locator("span").first().getAttribute("style");
    await b.press("ArrowRight");
    assert.notEqual(
      await b.locator("span").first().getAttribute("style"),
      before,
    );
  },
  "goo-morph": async (s) => {
    await first(s).click();
    await contains(s, "Форма");
    await first(s).click();
    await contains(s, "Контур");
  },
  "scramble-text": async (s) => {
    await first(s).press("Enter");
    await contains(s, "SIGNAL");
  },
  "read-along": async (s) => {
    await button(s, "Выделить следующее слово").click();
    await contains(status(s), "2 / 5");
    await button(s, "Воспроизвести чтение").click();
    await button(s, "Приостановить чтение").click();
    await first(s).click();
    await contains(status(s), "1 / 5");
  },
  "roll-links": async (s) => {
    const link = s.getByRole("link");
    await link.focus();
    await link.hover();
    assert.equal(await link.getAttribute("href"), "#top");
  },
  "marker-text": (s) => pressed(first(s)),
  "dynamic-text": async (s) => {
    await first(s).press("Space");
    await contains(s, "связи");
    await first(s).click();
    await contains(s, "движение");
  },
  typewriter: async (s) => {
    await first(s).press("Space");
    await contains(s, "Движение начинается.");
  },
  "prompt-box": async (s) => {
    const i = textbox(s);
    await first(s).click();
    assert((await i.inputValue()).length);
    await i.press("Shift+Enter");
    assert((await i.inputValue()).includes("\n"));
    await i.press("Enter");
    await button(s, "Редактировать прошлый запрос").click();
    assert((await i.inputValue()).length);
  },
  "streaming-reply": async (s, p) => {
    await first(s).click();
    if (
      !(await p.evaluate(
        () => matchMedia("(prefers-reduced-motion: reduce)").matches,
      ))
    ) {
      await button(s, "Приостановить").click();
      await first(s).click();
    }
    await button(s, "Повторить").waitFor();
    await first(s).click();
  },
  "ghost-suggestion": async (s) => {
    const i = textbox(s);
    await i.fill("Соб");
    await i.press("Escape");
    assert(await first(s).isDisabled());
    await i.fill("Собра");
    await i.press("Tab");
    assert.equal(await i.inputValue(), "Собрать каталог");
  },
  "goo-thinking": async (s, page) => {
    const dots = s.locator("svg circle");
    if (
      await page.evaluate(
        () => matchMedia("(prefers-reduced-motion: reduce)").matches,
      )
    ) {
      assert.equal(await dots.locator("animate").count(), 0);
    } else {
      await page.waitForFunction(() => {
        const ys = [
          ...document.querySelectorAll(".stage-goo-thinking circle"),
        ].map((circle) => circle.cy.animVal.value);
        return Math.max(...ys) - Math.min(...ys) > 4;
      });
    }
    await first(s).click();
    const answer = s.getByRole("button", { name: /Демоответ/ });
    await answer.waitFor();
    await answer.click();
    assert.equal(await first(s).getAttribute("aria-expanded"), "false");
  },
  "siri-orb": async (s) => {
    await pressed(first(s));
    for (const label of [
      "Слушаю",
      "Обдумываю",
      "Отвечаю",
      "Готово",
      "Ошибка",
      "В ожидании",
    ]) {
      await button(s, label).click();
      await contains(status(s), label);
      assert.equal(await button(s, label).getAttribute("aria-pressed"), "true");
    }
  },
  "thinking-text": (s) => pressed(first(s)),
  "agent-steps": async (s) => {
    for (let i = 0; i < 3; i++) await first(s).click();
    await button(s, "Заново").click();
    await button(s, "Следующий этап").waitFor();
  },
  "tool-approval": async (s) => {
    for (const [action, result] of [
      ["Отклонить", "Отклонено"],
      ["Разрешить", "Разрешено"],
    ]) {
      await button(s, action).click();
      await contains(s, result);
      await button(s, "Сброс").click();
    }
  },
  "task-list": async (s) => {
    const list = await buttons(s).all();
    for (const b of list) await b.click();
    await contains(status(s), "3/3");
    for (const b of list) await b.click();
    await contains(status(s), "0/3");
  },
  "voice-input": async (s) => {
    await first(s).click();
    await button(s, "Остановить запись").click();
    await s.locator("audio").waitFor({ state: "attached" });
    await button(s, "Прослушать запись").waitFor();
    await button(s, "Записать голос").waitFor();
  },
  "command-search": async (s) => {
    const label = first(s).locator("span");
    assert(await label.evaluate((el) => el.scrollWidth <= el.clientWidth));
    assert.match(await first(s).locator("kbd").innerText(), /^(⌘|Ctrl) K$/);
    await first(s).click();
    const i = textbox(s);
    assert(await button(s, "Искать").isDisabled());
    await i.fill("Каталог");
    await i.press("Enter");
    await contains(first(s), "Каталог");
    await first(s).click();
    await i.press("Escape");
    assert(await first(s).evaluate((n) => n === document.activeElement));
  },
};

const index = await (await fetch(new URL("/r/registry.json", origin))).json();
assert.deepEqual(
  Object.keys(scenarios).sort(),
  index.items.filter((i) => i.type === "registry:ui").map((i) => i.name).sort(),
);
const browser = await chromium.launch({
  channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  args: [
    "--use-fake-device-for-media-stream",
    "--use-fake-ui-for-media-stream",
  ],
});
const failures = [];
try {
  // Keyboard and clipboard scenarios need ownership of the active browser page.
  for (const theme of ["light", "dark"]) {
    const mobile = theme === "dark";
    const context = await browser.newContext({
      viewport: { width: mobile ? 360 : 1250, height: 850 },
      colorScheme: theme,
      reducedMotion: mobile ? "reduce" : "no-preference",
      permissions: ["microphone"],
    });
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    let current = "catalog";
    page.on("pageerror", (e) =>
      failures.push(theme + " " + current + ": " + e.message),
    );
    await page.goto(new URL("/ru", origin).href, { waitUntil: "domcontentloaded", timeout: 30_000 });
    await page
      .getByRole("button", { name: mobile ? "Тёмная тема" : "Светлая тема" })
      .click();
    const activeFilter = page.getByRole("button", { name: "Все", exact: true });
    const accent = () => activeFilter.evaluate((el) => getComputedStyle(el).backgroundColor);
    const originalAccent = await accent();
    await button(page, "Акцентный цвет").click();
    await button(page, "Синий").click();
    await page.keyboard.press("Escape");
    assert.notEqual(await accent(), originalAccent, "Accent must change the rendered color");
    for (const item of index.items.filter((i) => i.type === "registry:ui")) {
      current = item.name;
      try {
        await page
          .getByRole("textbox", { name: "Поиск компонентов" })
          .fill(item.title);
        const stage = page.locator(".stage-" + item.name);
        await stage.scrollIntoViewIfNeeded();
        await stage
          .locator(":scope > :not(.preview-placeholder,.magnetic-field)")
          .first()
          .waitFor();
        await scenarios[item.name](stage, page);
      } catch (error) {
        failures.push(theme + " " + item.name + ": " + error.message);
        await page.keyboard.press("Escape");
      }
    }
    await context.close();
  }
  if (!process.argv.includes("--catalog-only")) {
    try {
      await reviewMessenger(browser, origin);
      await reviewEnglish(browser, origin, index.items);
      await reviewHost(browser, origin);
    } catch (error) {
      failures.push("Messenger / English catalog / host: " + error.message);
    }
  }
} finally {
  await browser.close();
}
if (failures.length) {
  console.error(failures.join("\n"));
  process.exitCode = 1;
} else
  console.log(
    Object.keys(scenarios).length +
      " components passed in light and dark themes, including reduced motion.",
  );
