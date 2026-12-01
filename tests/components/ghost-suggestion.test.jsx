import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { GhostSuggestion } from "../../components/motion/ghost-suggestion";

afterEach(cleanup);

test("the match is named accessibly and a scrolled caret keeps the tail", () => {
  render(<GhostSuggestion options={["Собрать каталог"]} />);
  const input = screen.getByRole("textbox");
  fireEvent.change(input, { target: { value: "Соб" } });
  expect(input.getAttribute("aria-autocomplete")).toBe("inline");
  expect(input.getAttribute("aria-label")).toContain("Собрать каталог");
  input.scrollLeft = 24;
  input.setSelectionRange(input.value.length, input.value.length);
  fireEvent.select(input);
  expect(input.closest("label").textContent).toContain("рать каталог");
});

test("a controlled draft stays with the parent", () => {
  const changed = mock();
  const view = render(<GhostSuggestion value="Соб" onChange={changed} />);
  const input = screen.getByRole("textbox");
  expect(input.value).toBe("Соб");
  fireEvent.change(input, { target: { value: "Собра" } });
  expect(changed.mock.calls).toEqual([["Собра"]]);
  expect(input.value).toBe("Соб");
  view.rerender(<GhostSuggestion value="Собрать каталог" onChange={changed} />);
  expect(input.value).toBe("Собрать каталог");
});
