import { expect, test } from "playwright/test";

for (const theme of ["light", "dark"]) {
  test("rounded hover follows the host theme in " + theme, async ({ page }) => {
    const origin = process.env.TAKT_TEST_ORIGIN;
    const accent = theme === "light" ? "rgb(220, 252, 231)" : "rgb(20, 83, 45)";
    const sidebarAccent = theme === "light" ? "rgb(254, 226, 226)" : "rgb(127, 29, 29)";
    const ring = theme === "light" ? "rgb(88, 28, 135)" : "rgb(216, 180, 254)";

    async function applyTheme() {
      await page.evaluate(({ theme, accent, sidebarAccent, ring }) => {
        const root = document.documentElement;
        root.classList.toggle("dark", theme === "dark");
        root.style.setProperty("--accent", accent);
        root.style.setProperty("--sidebar-accent", sidebarAccent);
        root.style.setProperty("--ring", ring);
        root.style.setProperty("--sidebar-ring", ring);
      }, { theme, accent, sidebarAccent, ring });
    }

    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    await page.goto(origin + "/components/stack-panel");
    const row = page.locator(".stage-stack-panel [data-entry]").first();
    await expect(row).toBeVisible();
    await applyTheme();
    await row.hover();
    await expect(row).toHaveCSS("background-color", accent);
    await expect(row).not.toHaveCSS("border-radius", "0px");
    await page.keyboard.press("Tab");
    await row.focus();
    await expect(row).toHaveCSS("outline-color", ring);

    await page.goto(origin + "/components/channel-list");
    const stage = page.locator(".stage-channel-list");
    const channel = stage.getByRole("button", { name: "code-review" });
    await expect(channel).toBeVisible();
    await applyTheme();
    await channel.hover();
    await expect(channel).toHaveCSS("background-color", sidebarAccent);
    await expect(channel).not.toHaveCSS("border-radius", "0px");
    await expect(channel.getByText("code-review", { exact: true })).toBeVisible();
    await channel.click();
    await expect(channel).toHaveAttribute("aria-current", "true");
    await expect(channel).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  });
}
