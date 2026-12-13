import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, test } from "bun:test";
import ts from "typescript";
import { guideFor } from "../../lib/component-guides";
import { buildLocales, localizeExample } from "../../scripts/build-locales";
import { english, englishSource } from "../../scripts/localize";

describe("standalone English source", () => {
  test("preserves surrounding whitespace and text outside the dictionary", () => {
    expect(english("  Отправлено\n")).toBe("  Sent\n");
    expect(english("POST /api/messages")).toBe("POST /api/messages");
    expect(english("   ")).toBe("   ");
  });

  test("refuses to ship untranslated UI text", () => {
    expect(() => englishSource("card.tsx", 'const title = "Нет такого перевода";')).toThrow("Missing English translation");
  });

  test("translates literals, JSX text and attributes without changing expressions or comments", () => {
    const input = '// Отправлено\nconst hint = "Отправлено";\nconst button = <button title="Отправить сообщение">{id} Отправлено </button>;';
    const result = englishSource("button.tsx", input);
    expect(result).toBe('// Отправлено\nconst hint = "Sent";\nconst button = <button title="Send message">{id} Sent </button>;');
    expect(ts.createSourceFile("button.tsx", result, ts.ScriptTarget.Latest, true).parseDiagnostics).toHaveLength(0);
  });

  test("guide examples use the same translation and leave English examples unchanged", () => {
    const reactions = guideFor("message-reactions").example;
    const composer = guideFor("chat-composer").example;
    expect(localizeExample(reactions, "en")).toBe(reactions);
    expect(localizeExample(composer, "en")).toBe(composer);
    expect(localizeExample(reactions, "en")).toBe(englishSource("example.tsx", reactions));
    const russian = 'export const label = "Отправлено";\n';
    expect(localizeExample(russian, "ru")).toBe(russian);
    expect(localizeExample(russian, "en")).toBe(englishSource("example.tsx", russian));
  });
});

test("a second locale build does not replace Russian registry output with English", async () => {
  const root = await mkdtemp(join(tmpdir(), "takt-locales-"));
  try {
    const source = join(root, "src");
    const out = join(root, "public", "r");
    await mkdir(join(source, "components", "motion"), { recursive: true });
    await writeFile(
      join(source, "components", "motion", "letter-limit.tsx"),
      'export const label = "Отправлено";\n',
    );
    await writeFile(
      join(root, "registry.json"),
      JSON.stringify({
        $schema: "https://ui.shadcn.com/schema/registry.json",
        name: "takt",
        homepage: "/",
        items: [
          {
            name: "letter-limit",
            type: "registry:ui",
            title: "Letter Limit",
            description: "Отправлено",
            files: [
              {
                path: "components/motion/letter-limit.tsx",
                type: "registry:ui",
              },
            ],
          },
        ],
      }),
    );
    const options = {
      registryPath: join(root, "registry.json"),
      sourceRoot: source,
      outDir: out,
      generatedDir: join(root, "generated"),
    };
    await buildLocales(options);
    const ruPath = join(out, "ru", "letter-limit.json");
    const enPath = join(out, "letter-limit.json");
    const englishItem = JSON.parse(await readFile(enPath, "utf8"));
    expect(englishItem.files[0].content).toContain('label = "Sent"');
    await writeFile(
      enPath,
      JSON.stringify({
        ...englishItem,
        files: [{ ...englishItem.files[0], content: 'export const label = "POISON";\n' }],
      }),
    );
    await writeFile(ruPath, await readFile(enPath, "utf8"));
    await buildLocales(options);
    const again = JSON.parse(await readFile(ruPath, "utf8"));
    expect(again.description).toBe("Отправлено Условия распространения не подтверждены.");
    expect(again.meta.distribution.status).toBe("unresolved");
    expect(englishItem.description).toBe("Sent Redistribution terms are unresolved.");
    expect(again.files[0].content).toContain('label = "Отправлено"');
    expect(again.files[0].content).not.toContain("POISON");
    expect(again.files[0].content).not.toContain('label = "Sent"');
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
