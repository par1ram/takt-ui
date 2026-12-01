"use client";

import { useId, useLayoutEffect, useRef, useState } from "react";
import { Columns3, Plus, X } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { IssueProperty, statusIcons } from "./issue-property-menu";
import { cn } from "@/lib/utils";
import {
  isIssueStatus,
  issueStatuses,
  statusNames,
  useTrackerIssues,
  type IssueStatus,
  type TrackerIssue,
  type TrackerProps,
} from "./tracker-issues";

type Place = { x: number; y: number; status: IssueStatus };

function prefersReducedMotion() {
  return (
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function IssueCard({
  issue,
  instance,
  pointsUnit,
  places,
  onMove,
  onDragId,
  onDragDone,
}: {
  issue: TrackerIssue;
  instance: string;
  pointsUnit: string;
  places: { current: Map<string, Place> };
  onMove: (id: string, status: IssueStatus) => void;
  onDragId: (id: string) => void;
  onDragDone: () => void;
}) {
  const nodeRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const node = nodeRef.current;
    if (!node) return;
    const box = node.getBoundingClientRect();
    const last = places.current.get(issue.id);
    places.current.set(issue.id, {
      x: box.left,
      y: box.top,
      status: issue.status,
    });
    if (!last || last.status === issue.status) return;
    const dx = last.x - box.left;
    const dy = last.y - box.top;
    if ((dx === 0 && dy === 0) || prefersReducedMotion()) return;
    if (typeof node.animate !== "function") return;
    const animation = node.animate(
      [
        { transform: "translate(" + dx + "px, " + dy + "px)" },
        { transform: "translate(0px, 0px)" },
      ],
      { duration: 280, easing: "cubic-bezier(.22,.8,.2,1)" },
    );
    return () => animation.cancel();
  }, [issue.id, issue.status, places]);
  const index = issueStatuses.indexOf(issue.status);
  return (
    <div ref={nodeRef} data-issue={issue.id} className="min-w-0">
      <article className="min-w-0 rounded-lg border bg-card shadow-xs">
        <button
          type="button"
          draggable
          onDragStart={(event) => {
            event.dataTransfer.setData("text/plain", instance);
            event.dataTransfer.effectAllowed = "move";
            onDragId(issue.id);
          }}
          onDragEnd={onDragDone}
          onKeyDown={(event) => {
            if (event.key === "ArrowRight" && index < issueStatuses.length - 1) {
              event.preventDefault();
              onMove(issue.id, issueStatuses[index + 1]);
              return;
            }
            if (event.key === "ArrowLeft" && index > 0) {
              event.preventDefault();
              onMove(issue.id, issueStatuses[index - 1]);
            }
          }}
          className="w-full cursor-grab px-2.5 pt-2 text-left active:cursor-grabbing"
        >
          <span className="font-mono text-[10px] text-muted-foreground">
            {issue.id}
          </span>
          <p className="text-sm font-medium leading-snug wrap-anywhere">
            {issue.title}
          </p>
        </button>
        <div className="flex items-center justify-between px-1.5 pb-1">
          <IssueProperty
            issue={issue}
            field="status"
            onChange={(next) => onMove(issue.id, next)}
          />
          <span className="pr-1 text-[10px] text-muted-foreground">
            {issue.points} {pointsUnit}
          </span>
        </div>
      </article>
    </div>
  );
}

export function IssueBoard({
  title = "Доска задач",
  className,
  lane: laneProp,
  defaultLane = "backlog",
  onLaneChange,
  pointsUnit = "pt",
  ...props
}: TrackerProps & {
  title?: string;
  lane?: IssueStatus;
  defaultLane?: IssueStatus;
  onLaneChange?: (lane: IssueStatus) => void;
  pointsUnit?: string;
}) {
  const { rows, commit, update } = useTrackerIssues(props);
  const [laneState, setLaneState] = useState<IssueStatus>(defaultLane);
  const requested = laneProp ?? laneState;
  const lane = isIssueStatus(requested) ? requested : "backlog";
  const [draft, setDraft] = useState<string | null>(null);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const draggedId = useRef<string | null>(null);
  const overStatus = useRef<IssueStatus | null>(null);
  const columnNodes = useRef(new Map<IssueStatus, HTMLElement>());
  const places = useRef(new Map<string, Place>());
  const board = useRef<HTMLDivElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const instance = useId();
  const previousDraft = useRef(draft);
  if (pendingId !== null && rows.some((row) => row.id === pendingId)) {
    setPendingId(null);
    setDraft(null);
  }
  useLayoutEffect(() => {
    const previous = previousDraft.current;
    previousDraft.current = draft;
    if (previous !== null && draft === null)
      addButton.current?.focus({ preventScroll: true });
  });
  function chooseLane(next: IssueStatus) {
    if (laneProp === undefined) setLaneState(next);
    onLaneChange?.(next);
  }
  function markOver(status: IssueStatus | null) {
    if (overStatus.current === status) return;
    const previous = overStatus.current;
    if (previous !== null)
      columnNodes.current.get(previous)?.removeAttribute("data-over");
    if (status !== null)
      columnNodes.current.get(status)?.setAttribute("data-over", "");
    overStatus.current = status;
  }
  function move(id: string, next: IssueStatus) {
    chooseLane(next);
    update(id, { status: next });
    const escape =
      typeof CSS !== "undefined" && typeof CSS.escape === "function"
        ? CSS.escape(id)
        : id.replace(/["\\]/g, "\\$&");
    requestAnimationFrame(() =>
      board.current
        ?.querySelector<HTMLButtonElement>(
          '[data-issue="' + escape + '"] button',
        )
        ?.focus({ preventScroll: true }),
    );
  }
  function closeForm() {
    setPendingId(null);
    setDraft(null);
    addButton.current?.focus({ preventScroll: true });
  }
  function add() {
    const name = draft?.trim();
    if (!name) return;
    let n = rows.length + 1;
    while (rows.some((issue) => issue.id === "TASK-" + n)) n++;
    const id = "TASK-" + n;
    setPendingId(id);
    commit([
      ...rows,
      {
        id,
        title: name,
        status: lane,
        priority: "medium",
        points: 1,
      },
    ]);
  }
  function finishDrag() {
    draggedId.current = null;
    markOver(null);
  }
  const laneIndex = Math.max(0, issueStatuses.indexOf(lane));
  return (
    <Card
      ref={board}
      className={cn("@container w-full min-w-0 gap-0 p-3 text-left", className)}
    >
      <header className="flex items-center gap-2 border-b pb-2">
        <Columns3 size={16} />
        <h3 className="flex-1 text-sm font-semibold">{title}</h3>
        <Button
          ref={addButton}
          variant="outline"
          size="icon-sm"
          aria-label="Добавить задачу"
          aria-expanded={draft !== null}
          onClick={() => setDraft(draft === null ? "" : null)}
        >
          <Plus size={15} />
        </Button>
      </header>
      {draft !== null ? (
        <form
          className="my-2 grid gap-1 rounded-lg border bg-muted/40 p-1 motion-safe:animate-in motion-safe:fade-in"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <div
            role="group"
            aria-label="Колонка новой задачи"
            className="flex gap-1 px-1"
          >
            {issueStatuses.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={lane === status}
                onClick={() => chooseLane(status)}
                className="min-h-7 flex-1 rounded-md text-[11px] font-medium text-muted-foreground aria-pressed:bg-card aria-pressed:text-foreground"
              >
                {statusNames[status]}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <input
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") closeForm();
              }}
              placeholder="Название задачи"
              aria-label="Название задачи"
              className="min-w-0 flex-1 rounded-md bg-transparent px-2 py-1 text-xs"
            />
            <Button size="sm" type="submit" disabled={!draft.trim()}>
              Создать
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label="Отмена"
              onClick={closeForm}
            >
              <X />
            </Button>
          </div>
        </form>
      ) : null}
      <div
        className="relative mt-2 flex gap-1 rounded-lg bg-muted/65 p-1 @min-[34rem]:hidden"
        role="group"
        aria-label="Колонки доски"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute top-1 bottom-1 left-1 rounded-md border bg-card shadow-xs motion-safe:transition-transform"
          style={{
            width: "calc((100% - 1rem) / " + issueStatuses.length + ")",
            transform:
              "translateX(calc(" + laneIndex + " * (100% + 0.25rem)))",
          }}
        />
        {issueStatuses.map((status) => (
          <button
            key={status}
            type="button"
            aria-pressed={lane === status}
            onClick={() => chooseLane(status)}
            className="relative min-h-8 min-w-0 flex-1 rounded-md text-[11px] font-medium text-muted-foreground aria-pressed:text-foreground"
          >
            {statusNames[status]}{" "}
            <span className="tabular-nums opacity-65">
              {rows.filter((row) => row.status === status).length}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-2 grid gap-2 @min-[34rem]:grid-cols-3">
        {issueStatuses.map((status) => {
          const items = rows.filter((row) => row.status === status);
          const Icon = statusIcons[status];
          return (
            <section
              key={status}
              aria-label={statusNames[status]}
              tabIndex={items.length === 0 ? 0 : undefined}
              ref={(node) => {
                if (node) columnNodes.current.set(status, node);
                else columnNodes.current.delete(status);
              }}
              onDragOver={(event) => {
                if (draggedId.current === null) return;
                event.preventDefault();
                event.dataTransfer.dropEffect = "move";
                markOver(status);
              }}
              onDrop={(event) => {
                event.preventDefault();
                const id = draggedId.current;
                if (
                  id !== null &&
                  event.dataTransfer.getData("text/plain") === instance
                ) {
                  move(id, status);
                }
                finishDrag();
              }}
              className={cn(
                "min-w-0 rounded-xl border border-transparent bg-muted/40 p-1.5 data-over:border-primary/45 data-over:bg-primary/5",
                lane === status ? "block" : "hidden @min-[34rem]:block!",
                draft !== null && lane === status
                  ? "border-primary/45"
                  : undefined,
              )}
            >
              <div className="mb-1.5 hidden items-center gap-1.5 px-1 py-1 text-xs font-medium @min-[34rem]:flex">
                <Icon size={14} />
                {statusNames[status]}
                <span className="ml-auto font-mono text-muted-foreground">
                  {items.length}
                </span>
              </div>
              <div className="grid max-h-64 gap-1.5 overflow-y-auto p-0.5">
                {items.length === 0 ? (
                  <p className="px-2 py-4 text-center text-xs text-muted-foreground">
                    Пока нет задач
                  </p>
                ) : null}
                {items.map((issue) => (
                  <IssueCard
                    key={issue.id}
                    issue={issue}
                    instance={instance}
                    pointsUnit={pointsUnit}
                    places={places}
                    onMove={move}
                    onDragId={(id) => {
                      draggedId.current = id;
                    }}
                    onDragDone={finishDrag}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </Card>
  );
}
