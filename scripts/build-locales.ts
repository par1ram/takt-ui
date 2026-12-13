import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { guideFor } from "../lib/component-guides";
import { entries } from "../lib/catalog";
import { blocks } from "../lib/blocks";
import { distribution } from "./distribution";
import { english, englishSource } from "./localize";
import { registryItemSchema, registrySchema } from "shadcn/schema";

type Item = ReturnType<typeof registryItemSchema.parse>;
const itemSchema = "https://ui.shadcn.com/schema/registry-item.json";

export function localizeExample(example: string, lang: "ru" | "en") {
  if (lang === "ru") return example;
  return englishSource("example.tsx", example);
}

function missingFile(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}

export async function buildLocales({
  registryPath = "registry.json",
  sourceRoot = ".",
  outDir = "public/r",
  generatedDir = "generated/en",
}: {
  registryPath?: string;
  sourceRoot?: string;
  outDir?: string;
  generatedDir?: string;
} = {}) {
  const json = (path: string, value: unknown) =>
    writeFile(path, JSON.stringify(value, null, 2) + "\n");
  const catalog = registrySchema.parse(
    JSON.parse(await readFile(registryPath, "utf8")),
  );
  const sources = new Map<string, string>();
  const originals = new Map<string, string>();

  async function readSource(path: string) {
    const cached = originals.get(path);
    if (cached !== undefined) return cached;
    const text = await readFile(join(sourceRoot, path), "utf8");
    originals.set(path, text);
    return text;
  }

  for (const directory of ["components/catalog", "components/motion", "lib"]) {
    let names: string[];
    if (directory === "lib") names = ["catalog.ts", "component-guides.ts"];
    else {
      try {
        names = await readdir(join(sourceRoot, directory));
      } catch (error) {
        if (missingFile(error)) continue;
        throw error;
      }
    }
    for (const name of names.filter((file) => /\.tsx?$|\.module\.css$/.test(file))) {
      const path = directory + "/" + name;
      let original: string;
      try {
        original = await readSource(path);
      } catch (error) {
        if (missingFile(error)) continue;
        throw error;
      }
      const source = name.endsWith(".css") ? original : englishSource(path, original);
      sources.set(path, source);
      const target = join(generatedDir, path);
      await mkdir(dirname(target), { recursive: true });
      await writeFile(
        target,
        source
          .replaceAll("@/components/motion/", "@/generated/en/components/motion/")
          .replaceAll('"@/lib/component-guides"', '"@/generated/en/lib/component-guides"')
          .replaceAll('"@/lib/catalog"', '"@/generated/en/lib/catalog"')
          .replaceAll('"./catalog.css"', '"@/components/catalog/catalog.css"'),
      );
    }
  }

  await mkdir(join(outDir, "ru"), { recursive: true });
  const collections: Record<"ru" | "en", Item[]> = { ru: [], en: [] };
  for (const item of catalog.items) {
    const entry = entries.find(({ slug }) => slug === item.name);
    if (!entry) throw new Error("Missing catalog metadata for " + item.name);
    let description = item.description ?? "";
    if ("task" in entry) description = entry.task;
    const files = await Promise.all(
      (item.files ?? []).map(async (file) => {
        const original = await readSource(file.path);
        const translated = file.path.endsWith(".css")
          ? original
          : (sources.get(file.path) ?? englishSource(file.path, original));
        return { file, original, translated };
      }),
    );
    const license = distribution(files.map(({ file }) => file));
    const unresolved = license.status === "unresolved";
    const ru = registryItemSchema.parse({
      $schema: itemSchema,
      ...item,
      meta: { distribution: license },
      description: description + (unresolved ? " Условия распространения не подтверждены." : ""),
      files: files.map(({ file, original }) => ({ ...file, content: original })),
    });
    const en = registryItemSchema.parse({
      ...ru,
      description: english(description) + (unresolved ? " Redistribution terms are unresolved." : ""),
      files: files.map(({ file, translated }) => ({ ...file, content: translated })),
    });
    await json(join(outDir, "ru", item.name + ".json"), ru);
    await json(join(outDir, item.name + ".json"), en);
    collections.ru.push(ru);
    collections.en.push(en);
  }

  const deploymentHost =
    process.env.VERCEL_ENV === "production"
      ? process.env.VERCEL_PROJECT_PRODUCTION_URL
      : process.env.VERCEL_URL;
  const host =
    process.env.NEXT_PUBLIC_TAKT_ORIGIN ||
    (deploymentHost && "https://" + deploymentHost);
  for (const lang of ["ru", "en"] as const) {
    const directory = lang === "en" ? outDir : join(outDir, "ru");
    const items = collections[lang];
    function bundle(name: string, title: string, members: Item[], first?: NonNullable<Item["files"]>[number]) {
      const byPath = new Map(
        members.flatMap((item) => (item.files ?? []).map((file) => [file.path, file] as const)),
      );
      const files = [...byPath.values()];
      if (first) files.unshift(first);
      const license = distribution(files);
      return registryItemSchema.parse({
        $schema: itemSchema, name, title, type: "registry:block",
        description: license.status === "unresolved"
          ? (lang === "en" ? "All components. Includes files with unresolved redistribution terms." : "Все компоненты. Условия распространения части файлов не подтверждены.")
          : title + " · " + members.map((item) => item.title).join(", "),
        dependencies: [...new Set(members.flatMap((item) => item.dependencies ?? []))],
        registryDependencies: [...new Set(members.flatMap((item) => item.registryDependencies ?? []))],
        meta: { distribution: license, components: members.map((item) => item.name) },
        files,
      });
    }
    const core = items.filter((item) => distribution(item.files ?? []).status === "MIT");
    const packages = [bundle("takt", "Takt", items)];
    if (core.length) packages.unshift(bundle("takt-core", "Takt Core", core));
    for (const block of blocks) {
      const members = items.filter((item) => block.members.some((slug) => slug === item.name));
      if (members.length !== block.members.length) continue;
      const path = "components/blocks/" + block.name + ".tsx";
      const code = (await readSource(path)).replaceAll('"../motion/', '"@/components/ui/');
      const product = bundle(block.name, block.title, members, {
        path, type: "registry:component", content: localizeExample(code, lang),
      });
      if (distribution(product.files ?? []).status !== "MIT")
        throw new Error("Unresolved dependency in " + block.name);
      packages.push(product);
    }
    for (const product of packages) await json(join(directory, product.name + ".json"), product);
    if (lang === "en") {
      await json(join(outDir, "licenses.json"), {
        core: core.map((item) => item.name),
        unresolved: items.filter((item) => !core.includes(item)).map((item) => item.name),
      });
    }
    // Native shadcn examples can be discovered by the MCP examples tool and installed directly.
    const examples: Item[] = [];
    for (const entry of entries) {
      const guide = guideFor(entry.slug);
      if (!guide.example) continue;
      const component = items.find((item) => item.name === entry.slug);
      if (!component) continue;
      const name = entry.slug + "-demo";
      const example = registryItemSchema.parse({
        $schema: itemSchema,
        ...component,
        name,
        type: "registry:example",
        meta: { distribution: distribution([{ path: "examples/" + name + ".tsx" }, ...(component.files ?? [])]) },
        title: entry.title + " · " + (lang === "en" ? "Integration" : "Интеграция"),
        description: lang === "en" ? english(guide.behavior) : guide.behavior,
        files: [
          {
            type: "registry:component",
            path: "examples/" + name + ".tsx",
            content: localizeExample(guide.example, lang),
          },
          ...(component.files ?? []),
        ],
      });
      examples.push(example);
      await json(join(directory, name + ".json"), example);
    }
    await json(join(directory, "registry.json"), {
      ...catalog,
      homepage: host ? new URL(host).origin : "/",
      items: [...items, ...packages, ...examples].map((item) => ({
        ...item,
        files: item.files?.map((file) => ({
          path: file.path,
          type: file.type,
          ...(file.target && { target: file.target }),
        })),
      })),
    });
  }
}

const invoked = process.argv[1]?.replaceAll("\\", "/");
if (invoked?.endsWith("/scripts/build-locales.ts") || invoked?.endsWith("/scripts/build-locales.js")) {
  await buildLocales();
  await writeFile("public/third-party-notices.md", await readFile("THIRD_PARTY_NOTICES.md"));
}
