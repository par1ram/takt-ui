"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Table2 } from "lucide-react";
import { Card } from "@/components/ui/card";
import { IssueProperty } from "./issue-property-menu";
import { cn } from "@/lib/utils";
import {
  issuePriorities,
  useTrackerIssues,
  type TrackerProps,
} from "./tracker-issues";

type SortOrder = "ascending" | "descending";

function nextOrder(order: SortOrder): SortOrder {
  switch (order) {
    case "descending":
      return "ascending";
    case "ascending":
      return "descending";
    default: {
      const unexpected: never = order;
      return unexpected;
    }
  }
}

export function IssueTable({
  title = "Реестр задач",
  className,
  sortOrder,
  defaultSortOrder = "descending",
  onSortOrderChange,
  ...props
}: TrackerProps & {
  title?: string;
  sortOrder?: SortOrder;
  defaultSortOrder?: SortOrder;
  onSortOrderChange?: (order: SortOrder) => void;
}) {
  const { rows, update } = useTrackerIssues(props);
  const [internalOrder, setInternalOrder] = useState<SortOrder>(defaultSortOrder);
  const order = sortOrder ?? internalOrder;
  const [edit, setEdit] = useState<{ id: string; text: string } | null>(null);
  const rowKey = rows.map((row) => row.id).join("\0");
  const [seenRows, setSeenRows] = useState(rowKey);
  let draft = edit;
  if (seenRows !== rowKey) {
    setSeenRows(rowKey);
    if (edit && !rows.some((row) => row.id === edit.id)) {
      draft = null;
      setEdit(null);
    }
  }
  const emptyRef = useRef<HTMLParagraphElement>(null);
  const hadRows = useRef(false);
  const cancelEdit = useRef(false);
  useEffect(() => {
    if (rows.length === 0 && hadRows.current) {
      emptyRef.current?.focus({ preventScroll: true });
    }
    hadRows.current = rows.length > 0;
  }, [rows.length]);
  const ordered = [...rows].sort(
    (a, b) =>
      (issuePriorities.indexOf(a.priority) -
        issuePriorities.indexOf(b.priority)) *
      (order === "descending" ? 1 : -1),
  );
  const SortIcon =
    order === "descending" ? ArrowDownWideNarrow : ArrowUpNarrowWide;
  function toggleOrder() {
    const next = nextOrder(order);
    if (sortOrder === undefined) setInternalOrder(next);
    onSortOrderChange?.(next);
  }
  function finish(
    id: string,
    value: string,
    restoreFocus: boolean,
    input: HTMLInputElement,
    commit: boolean,
  ) {
    const cell = input.closest("td");
    const text = value.trim();
    if (commit && text && rows.find((row) => row.id === id)?.title !== text)
      update(id, { title: text });
    setEdit(null);
    if (restoreFocus)
      requestAnimationFrame(() =>
        cell?.querySelector("button")?.focus({ preventScroll: true }),
      );
  }
  return (
    <Card className={cn("w-full min-w-0 gap-0 p-0 text-left", className)}>
      <header className="flex items-center gap-2 border-b px-3 py-3">
        <Table2 aria-hidden size={16} />
        <h3 className="flex-1 text-sm font-semibold">{title}</h3>
        <span className="font-mono text-xs text-muted-foreground">
          {rows.length}
        </span>
      </header>
      <div className="max-h-80 overflow-auto">
        <table className="w-full table-fixed border-collapse text-left text-xs">
          <thead className="sticky top-0 z-10 bg-muted">
            <tr className="text-[10px] text-muted-foreground">
              <th scope="col" className="px-2 py-2 font-medium">
                Задача
              </th>
              <th scope="col" className="w-[29%] px-1 font-medium">
                Статус
              </th>
              <th
                scope="col"
                aria-sort={order}
                className="w-[30%] px-1 font-medium"
              >
                <button
                  type="button"
                  title="Сортировать по приоритету"
                  onClick={toggleOrder}
                  className="inline-flex items-center gap-0.5 rounded py-2"
                >
                  Приоритет
                  <SortIcon aria-hidden size={11} />
                </button>
              </th>
            </tr>
          </thead>
          <tbody>
            {ordered.map((issue) => (
              <tr key={issue.id} className="border-t">
                <td className="px-2 py-2 align-middle">
                  <span className="block font-mono text-[9px] text-muted-foreground">
                    {issue.id}
                  </span>
                  {draft?.id === issue.id ? (
                    <input
                      autoFocus
                      aria-label="Задача"
                      className="w-full min-w-0 rounded border bg-background p-1 text-xs"
                      value={draft.text}
                      onFocus={(event) => event.currentTarget.select()}
                      onChange={(e) =>
                        setEdit({ id: issue.id, text: e.target.value })
                      }
                      onBlur={(e) => {
                        if (cancelEdit.current || !e.currentTarget.isConnected) {
                          cancelEdit.current = false;
                          return;
                        }
                        finish(
                          issue.id,
                          e.currentTarget.value,
                          false,
                          e.currentTarget,
                          true,
                        );
                      }}
                      onKeyDown={(e) => {
                        if (e.nativeEvent.isComposing) return;
                        if (e.key !== "Enter" && e.key !== "Escape") return;
                        e.preventDefault();
                        cancelEdit.current = true;
                        finish(
                          issue.id,
                          e.key === "Enter" ? e.currentTarget.value : "",
                          true,
                          e.currentTarget,
                          e.key === "Enter",
                        );
                      }}
                    />
                  ) : (
                    <button
                      type="button"
                      aria-label={"Переименовать " + issue.title}
                      onClick={() => {
                        cancelEdit.current = false;
                        setEdit({ id: issue.id, text: issue.title });
                      }}
                      className="block min-h-6 max-w-full rounded text-left text-xs leading-tight font-medium wrap-anywhere underline-offset-2 hover:underline"
                    >
                      {issue.title}
                    </button>
                  )}
                </td>
                <td className="px-0.5">
                  <IssueProperty
                    issue={issue}
                    field="status"
                    onChange={(status) => update(issue.id, { status })}
                  />
                </td>
                <td className="px-0.5">
                  <IssueProperty
                    issue={issue}
                    field="priority"
                    onChange={(priority) => update(issue.id, { priority })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 ? (
          <p
            ref={emptyRef}
            tabIndex={0}
            role="status"
            className="p-5 text-center text-xs text-muted-foreground outline-none"
          >
            Пока нет задач
          </p>
        ) : null}
      </div>
    </Card>
  );
}
