import ts from "typescript";
import { mkdir, writeFile } from "node:fs/promises";
import { agentDocsPath, featuredAgentGuides } from "../lib/agent-docs";
import { entries, taskFor } from "../lib/catalog";
import { guideFor, usageExample } from "../lib/component-guides";
import { english, englishSource } from "./localize";
import registry from "../registry.json";
import { blocks } from "../lib/blocks";
import { distribution } from "./distribution";

const config = ts.readConfigFile("tsconfig.json", ts.sys.readFile);
const { options } = ts.parseJsonConfigFileContent(config.config, ts.sys, process.cwd());
const items = new Map(registry.items.map(item => [item.name, item]));
const program = ts.createProgram(registry.items.map(item => item.files[0].path), options);
const checker = program.getTypeChecker();
const controlProps = new Set([
  "value", "checked", "state", "index",
  "pressed", "following", "open", "notifications",
  "liked", "removed", "active", "phase", "confirmed",
]);

function expressionText(expression: ts.Expression, depth = 0): string {
  if (ts.isIdentifier(expression) && depth < 4) {
    const declaration = checker.getSymbolAtLocation(expression)?.valueDeclaration;
    if (declaration && ts.isVariableDeclaration(declaration) && declaration.initializer) {
      return expressionText(declaration.initializer, depth + 1);
    }
  }
  const text = expression.getText();
  return text.length > 1600 ? text.slice(0, 1600) : text;
}

function readBinding(pattern: ts.ObjectBindingPattern, found: Map<string, string>) {
  for (const element of pattern.elements) {
    if (!element.initializer || element.dotDotDotToken) continue;
    const property = element.propertyName ?? element.name;
    if (!ts.isIdentifier(property)) continue;
    found.set(property.text, expressionText(element.initializer));
  }
}

function exportedFunction(symbol: ts.Symbol) {
  for (const node of symbol.declarations ?? []) {
    if (ts.isFunctionDeclaration(node) && node.body) return node;
    if (
      ts.isVariableDeclaration(node) && node.initializer &&
      (ts.isArrowFunction(node.initializer) || ts.isFunctionExpression(node.initializer)) &&
      node.initializer.body
    ) return node.initializer;
  }
  return undefined;
}

function parameterDefaults(symbol: ts.Symbol) {
  const found = new Map<string, string>();
  const func = exportedFunction(symbol);
  const param = func?.parameters[0];
  if (!func || !param) return found;
  if (ts.isObjectBindingPattern(param.name)) readBinding(param.name, found);
  if (ts.isIdentifier(param.name) && func.body && ts.isBlock(func.body)) {
    for (const statement of func.body.statements) {
      if (!ts.isVariableStatement(statement)) continue;
      for (const declaration of statement.declarationList.declarations) {
        if (!ts.isObjectBindingPattern(declaration.name) || !declaration.initializer) continue;
        if (!ts.isIdentifier(declaration.initializer) || declaration.initializer.text !== param.name.text) continue;
        readBinding(declaration.name, found);
      }
    }
  }
  return found;
}

const trackerControls = { issues: "onIssuesChange" };
const controlPairs: Record<string, Record<string, string>> = {
  MessageThread: { replies: "onReply", draft: "onDraftChange" },
  CourseMessenger: { messages: "onSend" },
  IssueBoard: trackerControls,
  IssueTable: trackerControls,
  CyclePlanner: trackerControls,
  LessonOutline: { currentId: "onCurrentChange" },
  MessageReactions: { reactions: "onToggle" },
};

function controlMode(
  name: string,
  variants: Record<string, { required: boolean }>[],
): "uncontrolled" | "controlled" | "both" {
  const pairs = controlPairs[name] ?? {};
  for (const [value, callback] of Object.entries(pairs)) {
    if (!variants.some((variant) => Object.hasOwn(variant, value) && Object.hasOwn(variant, callback)))
      throw new Error("Invalid control pair for " + name + "." + value + " / " + callback);
  }
  let present = false;
  let alwaysRequired = variants.length > 0;
  for (const variant of variants) {
    const controls = [...controlProps, ...Object.keys(pairs)].filter(key => Object.hasOwn(variant, key));
    if (controls.length === 0) {
      alwaysRequired = false;
      continue;
    }
    present = true;
    if (controls.some(name => !variant[name].required)) alwaysRequired = false;
  }
  if (!present) return "uncontrolled";
  return alwaysRequired ? "controlled" : "both";
}

function localizedDefault(text: string, locale: "en" | "ru") {
  if (locale === "ru") return text;
  try {
    const marker = "export const value = ";
    const wrapped = englishSource("default.tsx", marker + text + ";\n");
    if (!wrapped.startsWith(marker) || !wrapped.endsWith(";\n")) return text;
    return wrapped.slice(marker.length, -2);
  } catch {
    return text;
  }
}

function componentApi(item: typeof registry.items[number], name: string) {
  const source = program.getSourceFile(item.files[0].path)!;
  const moduleSymbol = checker.getSymbolAtLocation(source)!;
  const symbol = checker.getExportsOfModule(moduleSymbol).find(s => s.name === name);
  if (!symbol) throw new Error("Missing component export " + name);
  const type = checker.getTypeOfSymbolAtLocation(symbol, source);
  const param = type.getCallSignatures()[0]?.parameters[0];
  const props = param && checker.getNonNullableType(checker.getTypeOfSymbolAtLocation(param, source));
  const variants = props ? (props.isUnion() ? props.types : [props]) : [];
  const definitions = new Map<string, string>();
  for (const file of item.files) {
    for (const node of program.getSourceFile(file.path)?.statements ?? []) {
      if (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node)) {
        const definition = ts.isTypeAliasDeclaration(node) && (ts.isIndexedAccessTypeNode(node.type) || ts.isTypeOperatorNode(node.type))
          ? "type " + node.name.text + " = " + checker.typeToString(checker.getTypeAtLocation(node), node, ts.TypeFormatFlags.InTypeAlias) + ";"
          : node.getText().replace(/^export /, "");
        definitions.set(node.name.text, definition);
      }
    }
  }

  // Follow the named data types used by this API, including nested message and issue models.
  const models: Record<string, string> = {};
  function includeModels(typeText: string) {
    for (const word of typeText.match(/[A-Za-z_$][\w$]*/g) ?? []) {
      const definition = definitions.get(word);
      if (definition && !Object.hasOwn(models, word)) {
        models[word] = definition;
        includeModels(definition);
      }
    }
  }

  const defaults = parameterDefaults(symbol);
  const propVariants = variants.map(variant => Object.fromEntries(
    checker.getPropertiesOfType(variant).map(property => {
      const location = property.valueDeclaration ?? source;
      const propType = checker.getTypeOfSymbolAtLocation(property, location);
      const typeText = checker.typeToString(propType, location, ts.TypeFormatFlags.NoTruncation);
      if (typeText.includes(process.cwd())) throw new Error("Non-portable prop type: " + name + "." + property.name);
      includeModels(typeText);
      const record: { type: string; required: boolean; default?: string } = {
        type: typeText, required: !(property.flags & ts.SymbolFlags.Optional),
      };
      const fallback = defaults.get(property.name);
      if (fallback !== undefined && !record.required) record.default = fallback;
      return [property.name, record];
    }),
  ));
  return { props: propVariants, models, control: controlMode(name, propVariants) };
}

function propsForLocale(props: ReturnType<typeof componentApi>["props"], locale: "en" | "ru") {
  return props.map(variant => Object.fromEntries(
    Object.entries(variant).map(([name, prop]) => [
      name,
      prop.default === undefined ? prop : { ...prop, default: localizedDefault(prop.default, locale) },
    ]),
  ));
}

const json = (path: string, value: unknown) => writeFile("public" + path, JSON.stringify(value, null, 2) + "\n");
const catalog = entries.map(entry => {
  const item = items.get(entry.slug);
  if (!item) throw new Error("Registry entry missing for " + entry.slug);
  return { entry, item, api: componentApi(item, entry.symbol) };
});
export function agentContract(locale: "en" | "ru") {
  return catalog.map(({ entry, api }) => ({
    name: entry.slug,
    control: api.control,
    props: propsForLocale(api.props, locale),
  }));
}

async function publish() {
  await mkdir("docs", { recursive: true });
  for (const locale of ["en", "ru"] as const) {
    const translate = locale === "en" ? english : (value: string) => value;
    const root = locale === "en" ? "/agents" : "/agents/ru";
    const packages = locale === "en" ? "/r" : "/r/ru";
    const pages = locale === "en" ? "/components" : "/ru/components";
    await mkdir("public" + root + "/components", { recursive: true });
    const handbook = new Map<string, string[]>();
    const tasks = new Map<string, string[]>();
    const featured = new Map<string, string>();
    const labels = locale === "ru"
      ? { tasks: "Задачи, для которых подходит Takt", start: "Примеры интеграции", install: "Установка", example: "Пример", demo: "Устанавливаемый пример", api: "Типы, доступность и альтернативы" }
      : { tasks: "Find a Takt component by task", start: "Integration examples", install: "Install", example: "Example", demo: "Installable example", api: "Types, accessibility and alternatives" };
    const search = [];
    for (const { entry, item, api } of catalog) {
      const guide = guideFor(entry.slug);
      const license = distribution(item.files);
      const warning = license.status === "unresolved"
        ? (locale === "ru" ? "Условия распространения не подтверждены." : "Redistribution terms are unresolved.") : "";
      const summary = {
        export: entry.symbol, license: license.status,
        name: entry.slug, title: entry.title, category: translate(entry.category),
        task: translate(taskFor(entry)), useCases: entry.useCases.map(translate),
        guide: root + "/components/" + entry.slug + ".json",
      };
      search.push(summary);
      const doc = agentDocsPath(locale, entry.slug);
      const row = "- [" + entry.title + "](" + doc + ") — " + summary.task + (warning ? " **" + warning + "**" : "");
      if (featuredAgentGuides.includes(entry.slug)) featured.set(entry.slug, row);
      const taskRows = tasks.get(summary.category) ?? [];
      taskRows.push(row);
      tasks.set(summary.category, taskRows);
      const section = handbook.get(summary.category) ?? [];
      section.push("### [" + entry.title + "](../" + item.files[0].path + ")", "", ...summary.useCases.map(scenario => "- " + scenario), "");
      handbook.set(summary.category, section);
      const usage = translate(entry.usage);
      const component = {
        name: entry.slug, title: entry.title, category: summary.category, description: translate(entry.description),
        export: entry.symbol, usage, useCases: summary.useCases, registryItem: packages + "/" + entry.slug + ".json",
        dependencies: item.dependencies ?? [], registryDependencies: item.registryDependencies ?? [],
        props: propsForLocale(api.props, locale), control: api.control,
        ...(controlPairs[entry.symbol] && { controlPairs: controlPairs[entry.symbol] }),
        distribution: license,
        blocks: blocks.filter(block => block.members.some(member => items.get(member)?.files.some(file => file.path === item.files[0].path)))
          .map(({ name, title }) => ({ title, path: packages + "/" + name + ".json" })),
      };
      const parts = catalog.filter(other => other.item !== item && item.files.some(file => file.path === other.item.files[0].path));
      const example = usageExample({ ...entry, usage });
      await json(summary.guide, {
        ...component, locale, task: summary.task, page: pages + "/" + entry.slug,
        example, models: api.models,
        behavior: translate(guide.behavior),
        ...(guide.a11y ? { a11y: translate(guide.a11y) } : {}),
        ...(guide.motion ? { motion: translate(guide.motion) } : {}),
        ...(guide.example && { registryExample: packages + "/" + entry.slug + "-demo.json" }),
        parts: parts.map(part => part.entry.slug),
        related: (guide.related ?? []).map(slug => root + "/components/" + slug + ".json"),
        files: item.files.map(file => file.path),
      });
      if (featuredAgentGuides.includes(entry.slug)) {
        const links = [
          "[" + labels.api + "](" + summary.guide + ")",
          ...(guide.example ? ["[" + labels.demo + "](" + packages + "/" + entry.slug + "-demo.json)"] : []),
        ];
        await writeFile("public" + doc, [
          "# " + entry.title, "", summary.task, "", translate(guide.behavior), "",
          "## " + labels.install, "",
          "[" + (warning || license.status) + "](" + license.notices + ")", "",
          "[shadcn registry item](" + component.registryItem + ")", "",
          "## " + labels.example, "",
          "```tsx", example, "```", "",
          links.join(" · "), "",
        ].join("\n"));
      }
    }
    const heading = locale === "ru" ? "Сценарии использования компонентов Takt" : "Takt component use cases";
    const sections = Array.from(handbook, ([category, items]) => ["## " + category, "", ...items].join("\n"));
    await writeFile("docs/use-cases." + locale + ".md", ["# " + heading, "", ...sections].join("\n"));
    const taskSections = Array.from(tasks, ([category, rows]) => ["## " + category, "", ...rows, ""].join("\n"));
    await writeFile("public" + agentDocsPath(locale), [
      "# " + labels.tasks, "",
      "[Takt Core](" + packages + "/takt-core.json) · [Licenses](/third-party-notices.md)", "",
      ...blocks.map(({ name, title }) => "- [" + title + "](" + packages + "/" + name + ".json)"), "",
      "## " + labels.start, "",
      ...featuredAgentGuides.map(slug => featured.get(slug)!), "",
      ...taskSections,
    ].join("\n"));
    await json(root + "/search.json", { version: 1, locale, components: search });
  }
  console.log("Generated agent guides and search indexes for " + catalog.length + " components in both languages.");
}

await publish();
