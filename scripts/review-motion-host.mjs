import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";

export async function reviewHost(browser, origin) {
  const result = await Bun.build({
    entrypoints: [
      fileURLToPath(new URL("./fixtures/motion-host.jsx", import.meta.url)),
    ],
    target: "browser",
    minify: true,
    define: { "process.env.NODE_ENV": '"production"' },
  });
  if (!result.success)
    throw new AggregateError(result.logs, "Fixture build failed");
  const bundle = await result.outputs[0].text();
  const page = await browser.newPage();
  page.setDefaultTimeout(4000);
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  try {
    await page.route("**/__motion-test.js", (route) =>
      route.fulfill({ contentType: "application/javascript", body: bundle }),
    );
    await page.route("**/__motion-test", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: '<!doctype html><html lang="ru"><main id="fixture"></main><script type="module" src="/__motion-test.js"></script></html>',
      }),
    );
    await page.goto(new URL("/__motion-test", origin).href);
    await page.waitForFunction(
      () => typeof window.fixture?.render === "function",
    );
    const render = (name, props, callback) =>
      page.evaluate(
        ([n, p, c]) => window.fixture.render(n, p, c),
        [name, props, callback],
      );
    const btn = (name) => page.getByRole("button", { name, exact: true });
    const labeled = (text) => page.locator("button").filter({ hasText: text });
    await render("SharedTracker", { initial: [
      {id:"A",title:"Прототип",priority:"high",status:"backlog",points:3},
      {id:"B",title:"Другая задача",priority:"low",status:"done",points:5,cycleId:"older"},
    ] });
    const board = page.locator('[data-slot="card"]').nth(0);
    const table = page.getByRole("table");
    await board.locator('[data-issue="A"] [draggable=true]').dragTo(board.getByRole("region",{name:"В работе",exact:true}));
    await table.getByRole("button",{name:"Статус · A · В работе"}).waitFor();
    await table.getByRole("button",{name:"Переименовать Прототип"}).click();
    await table.getByRole("textbox").fill("Готовый прототип");
    await table.getByRole("textbox").press("Enter");
    await board.getByText("Готовый прототип").waitFor();
    const scope = page.getByRole("group",{name:"План цикла"});
    assert.equal(await scope.getByRole("button").count(),1);
    await scope.getByRole("button",{name:"A · Готовый прототип"}).click();
    await page.getByText("План заполнен",{exact:true}).waitFor();
    await render("LatencyChart", { samples: [] });
    await page.getByText("Пока нет измерений").waitFor();
    await render("LatencyChart", { samples: [{label:"A",p50:0,p95:null}] });
    assert.equal(await page.locator("output").textContent(), "—");
    await page.getByRole("button", {name: /^p50$/i}).click();
    assert.equal(await page.locator("output").textContent(), "0");
    assert(await btn("Следующий замер").isDisabled());
    await render("ConversionFunnel", { stages: [{id:"a",label:"A",count:0},{id:"b",label:"B",count:0}] });
    assert.match(await page.locator("[aria-live]").innerText(), /—/);
    await render("CohortRetention", { cohorts: [{id:"a",label:"A",size:100,retained:[100,0,null]}] });
    await page.getByRole("button", {name:/A, Неделя 1, 0/}).click();
    assert.match(await page.locator("output").textContent(), /^0\s*%$/);
    assert.equal(await page.locator('td[aria-label="Нет наблюдения"]').count(), 1);
    for (const [component, prop] of [
      ["TabPill", "options"],
      ["StepProgress", "steps"],
      ["PageFlip", "pages"],
    ]) {
      await render(component, { [prop]: ["A", "B", "C"] });
      if (component === "TabPill")
        await page.getByRole("tab", { name: "C" }).click();
      else if (component === "StepProgress") await btn("03 C").click();
      else
        await page
          .getByRole("button", { name: "TAKT 1 / 3 A" })
          .press("ArrowLeft");
      await render(component, { [prop]: ["Один"] });
      if (component === "TabPill")
        assert.equal(
          await page.getByRole("tab", { selected: true }).innerText(),
          "Один",
        );
      else if (component === "StepProgress") {
        assert.equal(await btn("01 Один").getAttribute("aria-current"), "step");
        assert.match(await page.getByRole("status").textContent(), /01.*01.*Один/s);
      } else {
        assert.equal(
          await page.getByRole("status").textContent(),
          "Страница 1 из 1, Один",
        );
        assert.match(await page.locator("main").textContent(), /1 \/ 1/);
      }
      await render(component, { [prop]: [] });
      assert.equal(await page.locator("main button").count(), 0);
    }
    await render("UnlockFaceId", { status: "error" }, "onScan");
    const calls = await page.evaluate(() => window.fixture.calls.length);
    await page.getByText("Повторить сканирование", { exact: true }).waitFor();
    await btn("Face ID").click();
    assert.equal(
      await page.evaluate(() => window.fixture.calls.length),
      calls + 1,
    );
    await render("UnlockFaceId", { status: "scanning" });
    await page.getByText("Сканирование…", { exact: true }).waitFor();
    assert(await btn("Face ID").isDisabled());
    await render("UnlockFaceId", { status: "success" });
    await page.getByText("Доступ открыт", { exact: true }).first().waitFor();
    assert(await btn("Face ID").isDisabled());
    await render("TaskList", { tasks: ["A", "B"] });
    await btn("B").click();
    await render("TaskList", { tasks: ["A"] });
    assert.equal(await page.locator("output").innerText(), "0/1");
    await render("NotificationStack", { messages: ["старое", "старое"] });
    await btn("Скрыть старое").first().click();
    await render("NotificationStack", {
      messages: ["новое", "старое", "старое"],
    });
    assert.equal(await btn("Скрыть новое").count(), 1);
    assert.equal(await btn("Скрыть старое").count(), 1);
    await render("MorphPopover", {}, "onSubmit");
    await btn("Обратная связь").click();
    const draft = page.getByRole("textbox");
    await draft.fill("  Текст отзыва  ");
    await draft.press("Control+Enter");
    assert(await btn("Отправка…").isDisabled());
    await page.evaluate(() => window.fixture.reject(new Error("offline")));
    await page.getByRole("alert").waitFor();
    assert.equal(await draft.inputValue(), "  Текст отзыва  ");
    await btn("Отправить").click();
    await page.evaluate(() => window.fixture.resolve());
    await page.getByText("Спасибо за отзыв").waitFor();
    assert.deepEqual(
      await page.evaluate(() => {
        const call = window.fixture.calls.at(-1);
        return [call[0], call[1] instanceof AbortSignal, call.length];
      }),
      ["Текст отзыва", true, 2],
    );
    await render("OtpCode", { length: 6 });
    await page.getByRole("textbox").fill("123456");
    await render("OtpCode", { length: 3 });
    assert.equal(await page.getByRole("textbox").inputValue(), "");
    await render("LetterLimit", { limit: 2 });
    const field = page.getByRole("textbox");
    await field.fill("e\u0301👩‍🎨x");
    assert.equal(await field.inputValue(), "e\u0301👩‍🎨");
    for (const [component, callback, action, error] of [
      ["LoadingSuccess", "onRun", "Запустить", "Повторить"],
      ["PullRefresh", "onRefresh", /^Обновить/, "Попробуйте ещё раз"],
      ["InvitePeople", "onInvite", "Пригласить", "Не удалось пригласить"],
      ["PromptBox", "onSend", "Отправить", "Не удалось отправить"],
    ]) {
      await render(component, {}, callback);
      if (component === "InvitePeople")
        await page.getByRole("textbox").fill("a@example.com");
      if (component === "PromptBox")
        await page.getByRole("textbox").fill("Первый запрос");
      const before = await page.evaluate(() => window.fixture.calls.length);
      await btn(action).click();
      if (component === "PromptBox")
        await page.getByRole("button", { name: "Отмена" }).waitFor();
      else await page.locator("button:disabled").first().waitFor();
      await page.evaluate(() => window.fixture.reject(new Error("test")));
      await page.getByText(error, { exact: false }).first().waitFor();
      await btn(component === "LoadingSuccess" ? "Повторить" : action).click();
      await page.evaluate(() => window.fixture.resolve());
      await page.waitForFunction(
        () => !document.querySelector("button[aria-busy=true]"),
      );
      assert.equal(
        await page.evaluate(() => window.fixture.calls.length),
        before + 2,
      );
    }
    await page.evaluate(() =>
      Object.defineProperty(navigator.mediaDevices, "getUserMedia", {
        configurable: true,
        value: async () => {
          throw new DOMException("Denied", "NotAllowedError");
        },
      }),
    );
    const order = {
      id: "checkout-7",
      description: "Шрифт",
      amount: 19,
      currency: "EUR",
    };
    await render("ReceiptPrinter", { order, merchant: "Studio" });
    await labeled(/^Оплатить/).click();
    await page.getByText("Демо", { exact: true }).waitFor();
    await render("ReceiptPrinter", { order, merchant: "Studio" }, "onPay");
    assert(await labeled(/^Оплатить/).isEnabled());
    assert.equal(await page.getByText(/DEMO-024/).count(), 0);

    const beforePayment = await page.evaluate(
      () => window.fixture.calls.length,
    );
    await render("ReceiptPrinter", { order, merchant: "Studio" }, "onPay");
    await labeled(/^Оплатить/).click();
    assert(await labeled("Обрабатываем заказ").isDisabled());
    await page.evaluate(() => window.fixture.reject(new Error("declined")));
    await page.getByRole("alert").waitFor();
    assert.equal(await page.getByText("Итого", { exact: true }).count(), 0);
    await labeled("Повторить оплату").click();
    await page.evaluate(() => window.fixture.resolve({ orderId: "ST-7" }));
    await btn("Напечатать ещё раз").waitFor();
    await page.getByText("Заказ № ST-7").waitFor();
    await btn("Напечатать ещё раз").click();
    await btn("Напечатать ещё раз").waitFor();
    assert.deepEqual(
      await page.evaluate(
        (n) =>
          window.fixture.calls.slice(n).map((call) => [
            call[0],
            call[1] instanceof AbortSignal,
            call.length,
          ]),
        beforePayment,
      ),
      [
        [order, true, 2],
        [order, true, 2],
      ],
    );
    await render(
      "ReceiptPrinter",
      { order: { ...order, id: "checkout-8" } },
      "onPay",
    );
    assert(await labeled(/^Оплатить/).isEnabled());

    for (const component of ["ChatComposer", "PromptBox"]) {
      await render(component, { value: "A" }, "onSend");
      await field.press("Enter");
      await page.locator("textarea[readonly]").waitFor();
      await render(component, { value: "B" }, "onSend");
      await page.evaluate(() => window.fixture.resolve());
      assert.equal(await field.inputValue(), "B");
      assert.deepEqual(await page.evaluate(() => window.fixture.edits), []);
    }

    const parent = { id: "a", author: "Sam", initials: "S", time: "09:00", text: "A" };
    await render("MessageThread", { parent }, "onReply");
    await field.fill("Первый ответ");
    await field.press("Enter");
    await render("MessageThread", { parent: { ...parent, id: "b", text: "B" } }, "onReply");
    await page.evaluate(() => window.fixture.resolve());
    assert.doesNotMatch(await page.getByRole("log").innerText(), /Первый ответ|Лев Ким/);

    await render("MessageThread", { parent, replies: [] }, "onReply");
    await field.fill("Новый ответ");
    await field.press("Enter");
    await page.evaluate(() => window.fixture.resolve());
    await render("MessageThread", { parent, replies: [{ ...parent, id: "saved", text: "Новый ответ" }] }, "onReply");
    await page.getByRole("log").getByText("Новый ответ").waitFor();
    assert.equal(await field.inputValue(), "");
    assert.equal(await page.getByText(/Ошибка отправки/).count(), 0);
    await render("CourseMessenger", { messages: { studio: [] } });
    await page.getByText("Только чтение").waitFor();
    assert.equal(await field.count(), 0);

    const tests = [{ input: "A", expected: true }];
    await render("CodeExercise", { draftKey: "a", initialSource: "^A$", tests }, "onExecute");
    await btn("Проверить решение").click();
    await render("CodeExercise", { draftKey: "b", initialSource: "^B$", tests }, "onExecute");
    assert.equal(await page.evaluate(() => window.fixture.calls.at(-1)[2].aborted), true);
    await page.evaluate(() => window.fixture.resolve([true]));
    assert.equal(await page.locator("textarea").first().inputValue(), "^B$");
    assert.equal(await page.getByText("1 / 1").count(), 0);

    await render("VoiceInput", {});
    await btn("Записать голос").click();
    await page.getByText("Микрофон недоступен").waitFor();
    assert(await btn("Записать голос").isEnabled());

    await page.goto("http://takt-fixture.test/__motion-test");
    await render("CardField", { mode: "payment" });
    await page.getByText(/откройте страницу по HTTPS/).waitFor();
    assert.equal(await page.locator("input,iframe").count(), 0);

    await page.goto("https://takt-fixture.test/__motion-test");
    await page.evaluate(() => {
      const fixture = window.fixture;
      fixture.paymentEvents = {};
      const elements = {
        create(type) {
          if (type !== "payment")
            throw new Error("Expected a Stripe payment element");
          const frame = document.createElement("iframe");
          frame.title = "Hosted payment fixture";
          return {
            mount: (node) => node.append(frame),
            destroy: () => frame.remove(),
            on: (name, cb) => {
              fixture.paymentEvents[name] = cb;
            },
            off: (name) => {
              delete fixture.paymentEvents[name];
            },
          };
        },
      };
      fixture.stripe = {
        elements: () => elements,
        createToken() {},
        createPaymentMethod() {},
        confirmCardPayment() {},
      };
    });
    await render("HostedCardField", {}, "onCompleteChange");
    await page.locator('iframe[title="Hosted payment fixture"]').waitFor();
    await page.waitForFunction(
      () => typeof window.fixture.paymentEvents.change === "function",
    );
    await page.evaluate(() => {
      window.fixture.paymentEvents.change({
        complete: true,
        value: { type: "card" },
      });
    });
    assert.deepEqual(await page.evaluate(() => window.fixture.calls), [[true]]);
    await page.evaluate(() => window.fixture.paymentEvents.loaderror({}));
    await page.getByRole("alert").waitFor();
    assert.deepEqual(await page.evaluate(() => window.fixture.calls), [
      [true],
      [false],
    ]);
    await btn("Повторить").click();
    await page.locator('iframe[title="Hosted payment fixture"]').waitFor();
    assert.deepEqual(pageErrors, [], "Unexpected browser errors in host fixture");
  } finally {
    await page.close();
  }
}

if (import.meta.main) {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined });
  try {
    await reviewHost(browser, "https://takt-fixture.test");
    console.log("Verified controlled integrations, failure recovery, focus and provider events in Chromium.");
  } finally {
    await browser.close();
  }
}
