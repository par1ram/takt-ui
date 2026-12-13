import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { registryItemSchema } from "shadcn/schema";
import source from "../../registry.json";
import { entries } from "../../lib/catalog";
import { english } from "../../scripts/localize";
import { guideFor } from "../../lib/component-guides";

const read = path => JSON.parse(readFileSync("public" + path, "utf8"));
const names = entries.map(entry => entry.slug).sort();
const sourceItems = new Map(source.items.map(item => [item.name, item]));

test("every published component has one source item and one catalog entry", () => {
  expect([...sourceItems.keys()].sort()).toEqual(names);
  expect(sourceItems.size).toBe(source.items.length);
});

for (const locale of ["en", "ru"]) {
  describe(locale + " registry", () => {
    const prefix = locale === "ru" ? "/ru" : "";
    const packages = "/r" + prefix;
    const agents = "/agents" + prefix;
    const index = read(agents + "/search.json");
    const registry = read(packages + "/registry.json");
    const bundle = registryItemSchema.parse(read(packages + "/takt.json"));
    const bundledFiles = new Map(bundle.files.map(file => [file.path, file]));
    const cards = new Map(index.components.map(entry => [entry.name, entry]));
    const manifest = new Map(registry.items.map(item => [item.name, item]));

    test("search, manifest and collection contain the complete catalog", () => {
      expect(index.locale).toBe(locale);
      expect(index.components.map(item => item.name).sort()).toEqual(names);
      expect(registry.items.filter(item => item.type === "registry:ui").map(item => item.name).sort()).toEqual(names);
      const files = new Set(source.items.flatMap(item => item.files.map(file => file.path)));
      expect(bundle.files.map(file => file.path).sort()).toEqual([...files].sort());
      expect(new Set(bundle.dependencies)).toEqual(new Set(source.items.flatMap(item => item.dependencies ?? [])));
      expect(new Set(bundle.registryDependencies)).toEqual(new Set(source.items.flatMap(item => item.registryDependencies ?? [])));
    });

    for (const entry of entries) {
      test(entry.slug + " resolves from task to typed guide, source and editable bundle", () => {
        const row = cards.get(entry.slug);
        expect(row.guide).toBe(agents + "/components/" + entry.slug + ".json");
        const card = read(row.guide);
        expect(card).toMatchObject({
          name: entry.slug, export: entry.symbol, locale, task: row.task,
          registryItem: packages + "/" + entry.slug + ".json", page: prefix + "/components/" + entry.slug,
        });
        const cases = locale === "en" ? entry.useCases.map(english) : entry.useCases;
        expect(new Set(cases).size).toBe(cases.length);
        expect(cases.length).toBeGreaterThanOrEqual(2);
        expect(card.useCases).toEqual(cases);
        expect(row.useCases).toEqual(cases);
        expect(card.behavior.length).toBeGreaterThan(0);
        const guide = guideFor(entry.slug);
        const text = locale === "en" ? english : value => value;
        if (guide.a11y) expect(card.a11y).toBe(text(guide.a11y));
        if (guide.motion) expect(card.motion).toBe(text(guide.motion));
        expect(card.example).toContain('from "@/components/ui/' + entry.slug + '"');
        expect(card.props.every(variant => variant.className?.type.includes("string"))).toBe(true);
        expect(card.props.length).toBeGreaterThan(0);
        expect(JSON.stringify(card)).not.toContain(process.cwd());
        for (const path of card.related) expect(read(path).locale).toBe(locale);
        const item = registryItemSchema.parse(read(card.registryItem));
        expect(item.name).toBe(entry.slug);
        expect(item.files.map(file => file.path)).toEqual(card.files);
        expect(manifest.get(item.name).files).toEqual(item.files.map(({ path, type, target }) => ({ path, type, ...(target && { target }) })));
        for (const file of item.files) {
          expect(file.content.length).toBeGreaterThan(0);
          expect(bundledFiles.get(file.path)).toEqual(file);
        }
        expect(card.parts.slice().sort()).toEqual(entries.filter(other => other !== entry && card.files.includes(sourceItems.get(other.slug).files[0].path)).map(other => other.slug).sort());
        if (guideFor(entry.slug).example) {
          const example = registryItemSchema.parse(read(card.registryExample));
          expect(manifest.get(example.name).type).toBe("registry:example");
          expect(example.files[0].content).toBe(card.example);
        }
      });
    }
    test("payment and demo modes retain separate typed APIs", () => {
      const variants = read(cards.get("card-field").guide).props;
      expect(variants).toHaveLength(2);
      const payment = variants.find(variant => variant.mode.type.includes('"payment"'));
      expect(payment.mode.required).toBe(true);
      expect(payment.onCompleteChange.type).toContain("boolean");
      expect(payment.onChange).toBeUndefined();
      expect(variants.find(variant => variant !== payment).onChange.type).toContain("string");
    });
  });
}

for (const prefix of ["", "/ru"]) {
  const registry = "/r" + prefix;
  const api = "/agents" + prefix + "/components/";
  test(registry + " keeps unresolved files out of Core, workspaces and examples", () => {
    const index = read(registry + "/registry.json");
    const licenses = read("/r/licenses.json");
    const full = read(registry + "/takt.json");
    const core = read(registry + "/takt-core.json");
    expect(full.meta.distribution.status).toBe("unresolved");
    expect(core.meta.distribution.status).toBe("MIT");
    expect(core.meta.components).toEqual(licenses.core);
    expect(licenses.core).toContain("ask-tutor");
    expect(licenses.core).toContain("code-exercise");
    expect(licenses.core).toContain("prompt-box");
    expect(licenses.unresolved).toContain("invite-people");
    expect([...licenses.core, ...licenses.unresolved].sort()).toEqual(names);
    const files = new Set(licenses.core.flatMap(name => sourceItems.get(name).files.map(file => file.path)));
    expect(core.files.map(file => file.path).sort()).toEqual([...files].sort());
    const unresolved = new Set(full.meta.distribution.sources.filter(source => source.license === "unresolved").map(source => source.path));
    for (const entry of index.items) {
      const item = read(registry + "/" + entry.name + ".json");
      const status = item.files.some(file => unresolved.has(file.path)) ? "unresolved" : "MIT";
      expect(item.meta.distribution.status).toBe(status);
      expect(item.meta.distribution.sources.map(source => source.path)).toEqual(item.files.map(file => file.path));
      if (item.type === "registry:ui") {
        expect(read(api + item.name + ".json").distribution).toEqual(item.meta.distribution);
        expect(licenses.core.includes(item.name)).toBe(status === "MIT");
      } else if (item.name !== "takt") expect(status).toBe("MIT");
    }
  });
  test(registry + " maps controlled data to verified callbacks and preserves live receipt requirements", () => {
    for (const [slug, prop, writer] of [
      ["message-thread", "replies", "onReply"], ["message-thread", "draft", "onDraftChange"],
      ["course-messenger", "messages", "onSend"], ["issue-board", "issues", "onIssuesChange"],
      ["issue-table", "issues", "onIssuesChange"], ["cycle-planner", "issues", "onIssuesChange"],
    ]) {
      const guide = read(api + slug + ".json");
      expect(guide.control).toBe("both");
      expect(guide.controlPairs[prop]).toBe(writer);
      expect(guide.props.some(variant => variant[prop] && variant[writer])).toBe(true);
      expect(guide.blocks.length).toBeGreaterThan(0);
    }
    const variants = read(api + "receipt-printer.json").props;
    const live = variants.find(variant => variant.mode.type.includes('"live"'));
    expect(live.order.required).toBe(true);
    expect(live.onPay.required).toBe(true);
    expect(live.order.default).toBeUndefined();
  });
}
