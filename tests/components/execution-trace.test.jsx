import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import("@testing-library/react/pure");
import { ExecutionTrace } from "../../components/motion/execution-trace";

afterEach(cleanup);

test("a step line stays inside the code and the current step is reported", () => {
  const stepped = mock();
  render(
    <ExecutionTrace
      code={["let a = 1", "a += 1"]}
      steps={[
        { line: 1, variables: { a: 1 } },
        { line: 8, variables: { a: 2 } },
      ]}
      onStep={stepped}
    />,
  );
  expect(document.querySelector('[aria-current="step"]').textContent).toContain("let a = 1");
  fireEvent.click(screen.getByRole("button", { name: "Шаг вперёд" }));
  expect(stepped.mock.calls).toEqual([[1]]);
  const current = document.querySelector('[aria-current="step"]');
  expect(current.textContent).toContain("a += 1");
  expect(current.textContent).not.toContain("let a = 1");
  expect(document.querySelector(".border-primary").style.transform).toBe("translateY(100%)");
});
