import { agentDocsPath, installDocsPath } from "@/lib/agent-docs";
import { requestRegistryOrigin } from "@/lib/registry-origin";

export function GET(request: Request) {
  const origin = requestRegistryOrigin(request);

  return new Response(`# Takt

> Editable React motion components for TypeScript, Tailwind CSS, and shadcn/ui.

## Install

- [Installation guide](${origin + installDocsPath("en")})
- [Инструкция по установке](${origin + installDocsPath("ru")})

## Find a component

- [Task index](${origin + agentDocsPath("en")})
- [Каталог задач](${origin + agentDocsPath("ru")})
- [English task index for tools](${origin}/agents/search.json)
- [Русский индекс задач для инструментов](${origin}/agents/ru/search.json)
`, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
