import { agentDocsPath, installDocsPath } from "@/lib/agent-docs";
import { blocks } from "./blocks";
import { requestRegistryOrigin } from "@/lib/registry-origin";

export function installDocs(request: Request, locale: "en" | "ru") {
  const origin = requestRegistryOrigin(request);
  const ru = locale === "ru";
  const registry = origin + (ru ? "/r/ru" : "/r");
  const taskIndex = origin + agentDocsPath(locale);
  const alternate = origin + installDocsPath(ru ? "en" : "ru");
  const example = origin + agentDocsPath(locale, "chat-composer");
  const item = (registry + "/chat-composer.json").replaceAll("'", "'\\''");
  const namespacedRegistry = JSON.stringify({ registries: { "@takt": registry + "/{name}.json" } }, null, 2);
  const commands = ["```sh", "npx shadcn@latest add '" + item + "'", "```"].join("\n");
  const namespace = ["```json", namespacedRegistry, "```"].join("\n");

  const workspaces = blocks.map(({ title, name }) => "- [" + title + "](" + registry + "/" + name + ".json)").join("\n");
  const markdown = ru ? `# Установка Takt

[English](${alternate})

Takt добавляет редактируемые компоненты в React-проект с TypeScript, Tailwind CSS и shadcn/ui. Для нового приложения выполните \`npx create-next-app@latest my-app --yes\`, затем \`cd my-app\`.

Для набора компонентов рекомендуем [Takt Core](${registry}/takt-core.json). В полной коллекции [Takt](${registry}/takt.json) есть файлы с неподтверждёнными условиями распространения. До установки проверьте поле \`distribution\` в карточке и [уведомления об источниках](${origin}/third-party-notices.md).

1. Найдите задачу в [каталоге компонентов](${taskIndex}) и откройте карточку. В ней есть ссылка на пакет shadcn, пример и описание поведения.
2. Выполните команду из корня своего проекта, подставив ссылку на пакет из карточки. Если файла \`components.json\` ещё нет, сначала выполните \`npx shadcn@latest init\`. Эта команда устанавливает [Chat Composer](${example}).

${commands}

3. Импортируйте компонент через UI-алиас проекта и подключите свои данные и обработчики по примеру из карточки. В Next.js обработчики и состояние размещайте в клиентском компоненте. Запустите сборку приложения.

## Готовые блоки

${workspaces}

## Подключить реестр к shadcn MCP

Перенесите запись в раздел \`registries\` в \`components.json\`.

${namespace}

После этого можно выполнять \`npx shadcn@latest add @takt/chat-composer\`. Настроенный клиент найдёт компоненты и примеры в том же реестре. [Настройка shadcn MCP](https://ui.shadcn.com/docs/mcp)
` : `# Install Takt

[Русский](${alternate})

Takt adds editable components to a React project with TypeScript, Tailwind CSS, and shadcn/ui. For a new app, run \`npx create-next-app@latest my-app --yes\`, then \`cd my-app\`.

Use [Takt Core](${registry}/takt-core.json) for a collection with documented licenses. Full [Takt](${registry}/takt.json) includes files with unresolved redistribution terms. Before installing, check the guide’s distribution field and [third-party notices](${origin}/third-party-notices.md).

1. Find your task in the [component catalog](${taskIndex}) and open its guide for the shadcn package, example, and behavior.
2. Run the command from your app's root with the package URL from the guide. If it has no \`components.json\`, run \`npx shadcn@latest init\` first. This command installs [Chat Composer](${example}).

${commands}

3. Import the component from your app's UI alias. Connect your own data and handlers using the example. In Next.js, put handlers and state in a client component. Run your app's build.

## Installable blocks

${workspaces}

## Connect the registry to shadcn MCP

Merge this entry into the \`registries\` object in \`components.json\`.

${namespace}

You can then run \`npx shadcn@latest add @takt/chat-composer\`. A configured client can find components and examples in the same registry. [Set up shadcn MCP](https://ui.shadcn.com/docs/mcp)
`;
  return new Response(markdown, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
