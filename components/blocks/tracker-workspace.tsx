"use client";

import { useState } from "react";
import { CyclePlanner } from "../motion/cycle-planner";
import { IssueTable } from "../motion/issue-table";
import { IssueBoard } from "../motion/issue-board";
import type { TrackerIssue } from "../motion/tracker-issues";

const initial: TrackerIssue[] = [
  {
    id: "UI-1",
    title: "Проверить клавиатуру",
    status: "active",
    priority: "high",
    points: 3,
    cycleId: "08",
  },
  {
    id: "UI-2",
    title: "Обновить документацию",
    status: "backlog",
    priority: "medium",
    points: 2,
  },
];

export default function TrackerWorkspace({
  initialIssues = initial,
}: {
  initialIssues?: TrackerIssue[];
}) {
  const [issues, onIssuesChange] = useState(initialIssues);
  const shared = { issues, onIssuesChange, className: "w-full" };
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-2">
      <IssueBoard {...shared} />
      <CyclePlanner {...shared} cycleId="08" capacity={8} />
      <div className="min-w-0 lg:col-span-2">
        <IssueTable {...shared} />
      </div>
    </div>
  );
}
