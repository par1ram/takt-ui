import { agentDocsPath, installDocsPath } from "@/lib/agent-docs";
import licenses from "@/public/r/licenses.json";
import type { Entry } from "@/lib/catalog";
import { publishedOrigin } from "@/lib/registry-origin";

export function installPrompt(entry: Entry | null, registryPath: string, origin = publishedOrigin) {
  const base = origin || publishedOrigin;
  const locale = registryPath === "/r/ru/" ? "ru" : "en";
  const registry = base + registryPath;
  const guide = base + installDocsPath(locale);
  const index = base + agentDocsPath(locale, entry?.slug);
  const item = registry + (entry?.slug ?? "takt-core") + ".json";
  const command = "bunx shadcn@latest add " + item;

  return [
    entry
      ? "Установи в моё приложение компонент Takt " + entry.title + "."
      : "Подключи Takt Core к моему приложению.",
    "Работай в проекте приложения. Прочитай его AGENTS.md, если он есть. Проверь package.json, Tailwind и алиасы в components.json.",
    "Инструкция Takt для установки: " + guide,
    "Выбери компонент по задаче и прочитай его карточку с примером и типами: " + index,
    ...(entry && licenses.unresolved.includes(entry.slug)
      ? ["Условия распространения не подтверждены. До установки проверь разрешение на использование этих файлов. " + base + "/third-party-notices.md"]
      : []),
    "Выполни команду из корня приложения. Используй его пакетный менеджер.",
    command,
    entry
      ? "Используй именованный экспорт " + entry.symbol + " через UI-алиас приложения. Если место для компонента не указано, уточни его перед изменением страницы."
      : "Добавь @takt в registries существующего components.json, сохранив остальные записи: " + JSON.stringify({ "@takt": registry + "{name}.json" }) + ". Импортируй только используемые компоненты через UI-алиас приложения.",
    "Сохрани локальные правки при совпадении файлов. Используй токены темы приложения. Запусти его сборку и сообщи, какие файлы установлены и как проверить результат.",
  ].join("\n\n");
}
