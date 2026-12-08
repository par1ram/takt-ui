export const featuredAgentGuides: readonly string[] = [
  "chat-composer",
  "chat-post",
  "tool-approval",
];

export function agentDocsPath(locale: "en" | "ru", slug?: string) {
  const root = locale === "ru" ? "/agents/ru" : "/agents";
  if (!slug) return root + "/tasks.md";
  return root + "/components/" + slug + (featuredAgentGuides.includes(slug) ? ".md" : ".json");
}
