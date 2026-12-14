import manifest from "../references/motion/manifest.json";
import { entries } from "../lib/catalog";
import { guideFor } from "../lib/component-guides";
import { blocks } from "../lib/blocks";

const upstream = new Map(manifest.items.map((item) => [item.id, item]));
const licenses = new Map<string, "MIT" | "unresolved">();
for (const entry of entries) {
  const resolved = entry.references.every(
    ({ id }) => upstream.get(id)?.licenseNotice === "MIT",
  );
  if (guideFor(entry.slug).example)
    licenses.set("examples/" + entry.slug + "-demo.tsx", "MIT");
  licenses.set(
    "components/motion/" + entry.slug + ".tsx",
    resolved ? "MIT" : "unresolved",
  );
}

// Keep the shared files explicit. Adding a helper requires checking its origin.
for (const path of [
  "lib/takt-art-orbit.ts",
  "lib/takt-art-fold.ts",
  "lib/takt-art-glass.ts",
  "lib/takt-surface.ts",
  "lib/takt-focus.ts",
  "lib/takt-indicator.tsx",
  "lib/takt-metric-reading.tsx",
  "components/motion/chat-post.module.css",
  "components/motion/latency-plot.tsx",
  "components/motion/tracker-issues.tsx",
  "components/motion/issue-property-menu.tsx",
  ...blocks.map(({ name }) => "components/blocks/" + name + ".tsx"),
])
  licenses.set(path, "MIT");

// The archived team portraits do not carry a separate source notice.
licenses.set("lib/takt-art-team.ts", "unresolved");

export function distribution(files: readonly { path: string }[]) {
  const sources = files.map(({ path }) => {
    const license = licenses.get(path);
    if (!license) throw new Error("Missing file license review for " + path);
    return { path, license };
  });
  const status = sources.some(({ license }) => license === "unresolved")
    ? "unresolved"
    : "MIT";
  return { status, sources, notices: "/third-party-notices.md" };
}
