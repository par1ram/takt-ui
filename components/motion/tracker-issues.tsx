"use client";

import { useEffect, useRef, useState } from "react";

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
export type TrackerDropReason =
  | "empty-id"
  | "duplicate"
  | "status"
  | "priority";
export type TrackerRejection = {
  reason: TrackerDropReason;
  text: string;
  id: string;
};
export type TrackerProps = {
  issues?: TrackerIssue[];
  defaultIssues?: TrackerIssue[];
  onIssuesChange?: (issues: TrackerIssue[]) => void;
  onReject?: (rejection: TrackerRejection) => void;
  statusLabels?: Partial<Record<IssueStatus, string>>;
  priorityLabels?: Partial<Record<IssuePriority, string>>;
  className?: string;
};

type TrackerStateProps = Omit<TrackerProps, "className">;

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

function dropText(reason: TrackerDropReason) {
  switch (reason) {
    case "status":
      return "Неизвестный статус";
    case "priority":
      return "Неизвестный приоритет";
    case "empty-id":
    case "duplicate":
      return "Ошибка";
    default: {
      const unreachable: never = reason;
      return unreachable;
    }
  }
}

function issueId(issue: TrackerIssue) {
  return typeof issue === "object" &&
    issue !== null &&
    typeof issue.id === "string"
    ? issue.id
    : "";
}

function rejectionFor(
  issue: TrackerIssue,
  seen: Set<string>,
): TrackerRejection | null {
  const id = issueId(issue);
  let reason: TrackerDropReason | null = null;
  if (typeof issue !== "object" || issue === null || id.length === 0)
    reason = "empty-id";
  else if (!isIssueStatus(issue.status)) reason = "status";
  else if (!isIssuePriority(issue.priority)) reason = "priority";
  else if (seen.has(id)) reason = "duplicate";
  if (reason) return { reason, text: dropText(reason), id };
  seen.add(id);
  return null;
}

export function trackerRejections(
  issues: readonly TrackerIssue[],
): TrackerRejection[] {
  const seen = new Set<string>();
  const dropped: TrackerRejection[] = [];
  for (const issue of issues) {
    const rejection = rejectionFor(issue, seen);
    if (rejection) dropped.push(rejection);
  }
  return dropped;
}

export function visibleTrackerIssues(issues: TrackerIssue[]): TrackerIssue[] {
  if (trackerRejections(issues).length === 0) return issues;
  const seen = new Set<string>();
  const next: TrackerIssue[] = [];
  for (const issue of issues) {
    if (!rejectionFor(issue, seen)) next.push(issue);
  }
  return next;
}

function invalidPatch(
  patch: Partial<Omit<TrackerIssue, "id">>,
): "status" | "priority" | null {
  if (patch.status !== undefined && !isIssueStatus(patch.status))
    return "status";
  if (patch.priority !== undefined && !isIssuePriority(patch.priority))
    return "priority";
  return null;
}

function labelMap<T extends string>(
  keys: readonly T[],
  defaults: Record<T, string>,
  custom: Partial<Record<T, string>> | undefined,
): Record<T, string> {
  const next = {} as Record<T, string>;
  for (const key of keys) next[key] = custom?.[key]?.trim() || defaults[key];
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
  onReject,
  statusLabels,
  priorityLabels,
}: TrackerStateProps) {
  const [local, setLocal] = useState(issues ?? defaultIssues);
  const [seenIssues, setSeenIssues] = useState(issues);
  const [seenDefault, setSeenDefault] = useState(defaultIssues);
  const pending = useRef<TrackerIssue[] | null>(null);
  useEffect(() => {
    pending.current = null;
  }, [issues, local]);
  if (issues !== seenIssues) {
    setSeenIssues(issues);
    if (issues !== undefined) setLocal(issues);
  }
  if (issues === undefined && defaultIssues !== seenDefault) {
    setSeenDefault(defaultIssues);
    setLocal(defaultIssues);
  }
  const source = issues ?? local;
  const rows = visibleTrackerIssues(source);
  const dropped = trackerRejections(source);
  function publish(next: TrackerIssue[]) {
    pending.current = next;
    setLocal(next);
    onIssuesChange?.(next);
  }
  function commit(next: TrackerIssue[]) {
    for (const rejection of trackerRejections(next)) onReject?.(rejection);
    publish(visibleTrackerIssues(next));
  }
  function update(id: string, patch: Partial<Omit<TrackerIssue, "id">>) {
    const invalid = invalidPatch(patch);
    if (invalid) {
      onReject?.({ reason: invalid, text: dropText(invalid), id });
      return;
    }
    const base = pending.current ?? (issues ?? local);
    publish(
      visibleTrackerIssues(
        base.map((issue) =>
          issue.id === id ? { ...issue, ...patch } : issue,
        ),
      ),
    );
  }
  return {
    rows,
    dropped,
    statusLabels: labelMap(issueStatuses, statusNames, statusLabels),
    priorityLabels: labelMap(issuePriorities, priorityNames, priorityLabels),
    commit,
    update,
  };
}
