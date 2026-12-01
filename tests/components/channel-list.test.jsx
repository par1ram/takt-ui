import "@happy-dom/global-registrator/register";
import { afterEach, expect, mock, test } from "bun:test";
const { cleanup, fireEvent, render, screen } = await import(
  "@testing-library/react/pure"
);
import { ChannelList } from "../../components/motion/channel-list";

afterEach(cleanup);

test("group labels name their buttons and a topic is optional", () => {
  const selected = mock();
  render(
    <ChannelList
      channels={[
        { id: "design", name: "дизайн", kind: "channel" },
        {
          id: "maya",
          name: "Майя Ли",
          kind: "direct",
          topic: "Наставник курса",
        },
      ]}
      onSelect={selected}
    />,
  );
  const channels = screen.getByRole("group", { name: "Каналы" });
  const design = screen.getByRole("button", { name: "дизайн" });
  expect(channels.contains(design)).toBe(true);
  const direct = screen.getByRole("group", { name: "Личные сообщения" });
  const maya = screen.getByRole("button", { name: /Майя Ли/ });
  expect(direct.contains(maya)).toBe(true);
  expect(maya).toBe(screen.getByRole("button", { name: /Наставник курса/ }));
  expect(screen.getByText("Наставник курса")).toBeTruthy();
  fireEvent.click(maya);
  expect(selected.mock.calls).toEqual([["maya"]]);
  expect(maya.getAttribute("aria-current")).toBe("true");
});

test("a controlled channel waits for the owner", () => {
  const selected = mock();
  const channels = [{ id: "design", name: "дизайн", kind: "channel", topic: "" }];
  const view = render(
    <ChannelList channels={channels} value="design" onSelect={selected} />,
  );
  expect(screen.queryByText("Наставник курса")).toBeNull();
  view.rerender(
    <ChannelList
      channels={[
        ...channels,
        { id: "maya", name: "Майя Ли", kind: "direct" },
      ]}
      value="design"
      onSelect={selected}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Майя Ли" }));
  expect(selected.mock.calls).toEqual([["maya"]]);
  expect(
    screen.getByRole("button", { name: "дизайн" }).getAttribute("aria-current"),
  ).toBe("true");
  expect(
    screen.getByRole("button", { name: "Майя Ли" }).getAttribute("aria-current"),
  ).toBeNull();
});
