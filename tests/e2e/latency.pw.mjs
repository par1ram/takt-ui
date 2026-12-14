import { expect, test } from "playwright/test";

test("the cursor tracks between samples, ticks fit and the selected percentile stays inside the pill", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(process.env.TAKT_TEST_ORIGIN + "/ru");
  await page.locator(".search input").fill("latency-chart");
  const stage = page.locator(".stage-latency-chart");
  const group = stage.getByRole("group", { name: "Перцентиль" });
  const point = stage.locator('circle[r="9"]');
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await group.scrollIntoViewIfNeeded();
    await expect(point).toBeVisible();
    for (const name of ["p50", "p95"]) {
      const button = group.getByRole("button", { name });
      await button.click();
      await expect(button).toHaveAttribute("aria-pressed", "true");
      const pill = group.locator('span[style*="translateX"]');
      const box = await pill.boundingBox();
      const bounds = await button.boundingBox();
      expect(Math.abs(bounds.x - box.x)).toBeLessThan(1);
      expect(Math.abs(bounds.width - box.width)).toBeLessThan(1);
      expect(await pill.evaluate(el => parseFloat(getComputedStyle(el).borderRadius))).toBeGreaterThan(0);
    }
    const ticks = stage.locator(".recharts-xAxis-tick-labels text");
    await expect(ticks.first()).toHaveText("10:00");
    await expect(ticks.last()).toHaveText("10:55");
    expect(await ticks.evaluateAll(nodes => nodes.every(node =>
      node.getBoundingClientRect().bottom + 2 < node.ownerSVGElement.getBoundingClientRect().bottom
    ))).toBe(true);
    const line = await stage.locator(".recharts-area-curve").boundingBox();
    for (const fraction of [0.2, 0.21, 0.22, 0.21]) {
      const x = Math.round(line.x + line.width * fraction);
      await page.mouse.move(x, line.y + line.height / 2);
      await expect.poll(async () => {
        const box = await point.boundingBox();
        return Math.abs(x - box.x - box.width / 2);
      }).toBeLessThan(1.2);
    }
  }
});
