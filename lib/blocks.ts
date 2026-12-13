import type { Entry } from "./catalog";

type Block = { name: string; title: string; members: Entry["slug"][] };

export const blocks: Block[] = [
  {
    name: "messenger-workspace",
    title: "Messenger Workspace",
    members: ["course-messenger"],
  },
  {
    name: "tracker-workspace",
    title: "Tracker Workspace",
    members: ["issue-board", "cycle-planner", "issue-table"],
  },
  {
    name: "metrics-workspace",
    title: "Metrics Workspace",
    members: ["latency-chart", "conversion-funnel", "cohort-retention"],
  },
  {
    name: "learning-workspace",
    title: "Learning Workspace",
    members: ["lesson-outline", "code-exercise"],
  },
];
