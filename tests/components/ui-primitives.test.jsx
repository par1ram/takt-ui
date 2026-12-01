import "@happy-dom/global-registrator/register";
import { readFileSync } from "node:fs";
import { afterEach, expect, test } from "bun:test";
const { cleanup, render, screen } = await import("@testing-library/react/pure");
import { Button } from "../../components/ui/button";
import { CardTitle } from "../../components/ui/card";
import { ChartContainer } from "../../components/ui/chart";

afterEach(cleanup);

function lightness(block, name) {
  const matched = block.match(new RegExp(name + ":\\s*oklch\\(([0-9.]+)"));
  return Number(matched[1]);
}

function contrast(first, second) {
  const bright = Math.max(first ** 3, second ** 3);
  const dim = Math.min(first ** 3, second ** 3);
  return (bright + 0.05) / (dim + 0.05);
}

test("chart tokens clear 3:1 against the card in both themes", () => {
  const css = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
  const light = css.slice(css.indexOf(":root {"), css.indexOf(".dark {"));
  const dark = css.slice(css.indexOf(".dark {"));
  const card = { light: lightness(light, "--card"), dark: lightness(dark, "--card") };
  for (const theme of ["light", "dark"]) {
    const block = theme === "light" ? light : dark;
    for (let index = 1; index <= 5; index += 1) {
      const ratio = contrast(lightness(block, "--chart-" + index), card[theme]);
      expect(ratio).toBeGreaterThanOrEqual(3);
    }
  }
});

test("the button press respects reduced motion and the card title is a heading", () => {
  render(<Button>Save</Button>);
  const button = screen.getByRole("button", { name: "Save" });
  expect(button.className.includes("motion-safe:active:not-aria-[haspopup]:translate-y-px")).toBe(true);
  expect(button.className.includes(" active:not-aria-[haspopup]:translate-y-px")).toBe(false);
  cleanup();
  render(<CardTitle>Имя</CardTitle>);
  expect(screen.getByRole("heading", { name: "Имя" }).tagName).toBe("H3");
});

test("chart styles escape injected values and animation can be turned off", () => {
  let probe;
  function Probe(props) {
    probe = props;
    return <div data-probe="" />;
  }
  render(
    <ChartContainer
      id={'evil"></style><script>alert(1)</script>'}
      config={{
        sales: { color: "red;</style><script>alert(1)</script>" },
        "a;b": { color: "blue" },
      }}
      isAnimationActive={false}
    >
      <Probe />
    </ChartContainer>,
  );
  const style = document.querySelector("style")?.textContent ?? "";
  expect(style.includes("<")).toBe(false);
  expect(probe.isAnimationActive).toBe(false);
});
