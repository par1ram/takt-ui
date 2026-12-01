import { readFileSync } from "node:fs";
import { expect, test } from "bun:test";
import { entries } from "../../lib/catalog";

function allOrderFromSource() {
  const source = readFileSync("lib/catalog.ts", "utf8");
  const marker = source.indexOf("const allOrder");
  const listStart = source.indexOf("= [", marker);
  const listEnd = source.indexOf("];", listStart);
  const block = source.slice(listStart, listEnd);
  return [...block.matchAll(/["']([a-z0-9-]+)["']/g)].map((match) => match[1]);
}

test("allOrder is a permutation of every catalog slug", () => {
  const allOrder = allOrderFromSource();
  const slugs = entries.map((entry) => entry.slug);
  expect(new Set(allOrder).size).toBe(allOrder.length);
  expect(allOrder.slice().sort()).toEqual(slugs.slice().sort());
});
