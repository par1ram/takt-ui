"use client";

import { useState } from "react";
export const issueStatuses = ["backlog", "active", "done"] as const;
export const issuePriorities = ["high", "medium", "low"] as const;
export type IssueStatus = (typeof issueStatuses)[number];
export type IssuePriority = (typeof issuePriorities)[number];
export type TrackerIssue = {
  id: string;
  title: string;
  status: IssueStatus;
  priority: IssuePriority;
  points: number;
  cycleId?: string;
};
export type TrackerProps = {
  issues?: TrackerIssue[];
  defaultIssues?: TrackerIssue[];
  onIssuesChange?: (issues: TrackerIssue[]) => void;
  className?: string;
};

export const statusNames = {
  backlog: "Очередь",
  active: "В работе",
  done: "Готово",
};
export const priorityNames = {
  high: "Высокий",
  medium: "Средний",
  low: "Низкий",
};

export function isIssueStatus(value: unknown): value is IssueStatus {
  return typeof value === "string" && matchesStatus(value);
}

export function isIssuePriority(value: unknown): value is IssuePriority {
  return typeof value === "string" && matchesPriority(value);
}

function matchesStatus(value: string): value is IssueStatus {
  switch (value) {
    case "backlog":
    case "active":
    case "done":
      return true;
    default:
      return false;
  }
}

function matchesPriority(value: string): value is IssuePriority {
  switch (value) {
    case "high":
    case "medium":
    case "low":
      return true;
    default:
      return false;
  }
}

function isUsableIssue(issue: TrackerIssue): boolean {
  return (
    typeof issue === "object" &&
    issue !== null &&
    typeof issue.id === "string" &&
    issue.id.length > 0 &&
    isIssueStatus(issue.status) &&
    isIssuePriority(issue.priority)
  );
}

export function visibleTrackerIssues(issues: TrackerIssue[]): TrackerIssue[] {
  const seen = new Set<string>();
  let changed = false;
  for (const issue of issues) {
    if (!isUsableIssue(issue) || seen.has(issue.id)) {
      changed = true;
      break;
    }
    seen.add(issue.id);
  }
  if (!changed) return issues;
  const next: TrackerIssue[] = [];
  const ids = new Set<string>();
  for (const issue of issues) {
    if (!isUsableIssue(issue) || ids.has(issue.id)) continue;
    ids.add(issue.id);
    next.push(issue);
  }
  return next;
}
const example: TrackerIssue[] = [
  {
    id: "LAB-24",
    title: "Поиск по урокам",
    status: "backlog",
    priority: "high",
    points: 5,
  },
  {
    id: "LAB-23",
    title: "Черновики решений",
    status: "active",
    priority: "high",
    points: 3,
    cycleId: "08",
  },
  {
    id: "LAB-22",
    title: "Разбор ошибок",
    status: "backlog",
    priority: "medium",
    points: 3,
  },
  {
    id: "LAB-21",
    title: "Экспорт заметок",
    status: "done",
    priority: "low",
    points: 2,
    cycleId: "08",
  },
];

export function useTrackerIssues({
  issues,
  defaultIssues = example,
  onIssuesChange,
}: TrackerProps) {
  const [local, setLocal] = useState(defaultIssues);
  const source = issues ?? local;
  const rows = visibleTrackerIssues(source);
  function commit(next: TrackerIssue[]) {
    const clean = visibleTrackerIssues(next);
    if (issues === undefined) setLocal(clean);
    onIssuesChange?.(clean);
  }
  function update(id: string, patch: Partial<Omit<TrackerIssue, "id">>) {
    if (patch.status !== undefined && !isIssueStatus(patch.status)) return;
    if (patch.priority !== undefined && !isIssuePriority(patch.priority)) return;
    commit(
      rows.map((issue) => (issue.id === id ? { ...issue, ...patch } : issue)),
    );
  }
  return { rows, commit, update };
}
