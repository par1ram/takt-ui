// Ported from Kokonut UI (https://kokonutui.com/docs/ai/ai-tool-approval).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";
import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { Check, FileText, LoaderCircle, ShieldCheck, Undo2, X } from "lucide-react";
import { useActionFocus } from "@/lib/takt-focus";
import { cn } from "@/lib/utils";
import { panel, action as primary, secondary } from "@/lib/takt-surface";

export type ApprovalPhase =
  | { kind: "prompt" }
  | { kind: "waiting"; allowed: boolean }
  | { kind: "done"; allowed: boolean }
  | { kind: "error"; allowed: boolean };

function isPromise(value: unknown): value is Promise<void> {
  return (
    typeof value === "object" &&
    value !== null &&
    "then" in value &&
    typeof value.then === "function"
  );
}

function phaseLabel(phase: ApprovalPhase) {
  switch (phase.kind) {
    case "prompt":
      return "";
    case "waiting":
      return "Проверяем действие…";
    case "done":
      return phase.allowed ? "Разрешено" : "Отклонено";
    case "error":
      return "Не удалось выполнить";
    default: {
      const unreachable: never = phase;
      return unreachable;
    }
  }
}

export function ToolApproval({
  className,
  action = "Прочитать файл?",
  resource = "project/brief.md",
  requestId,
  phase: phaseProp,
  onPhaseChange,
  onDecision,
}: {
  className?: string;
  action?: string;
  resource?: string;
  requestId?: string;
  phase?: ApprovalPhase;
  onPhaseChange?: (phase: ApprovalPhase) => void;
  onDecision?: (allowed: boolean) => void | Promise<void>;
}) {
  const { root, focusAfterRender } = useActionFocus<HTMLElement>();
  const request = useRef(0);
  const [local, setLocal] = useState<{ requestId?: string; phase: ApprovalPhase }>({
    requestId,
    phase: { kind: "prompt" },
  });
  if (local.requestId !== requestId) {
    setLocal({ requestId, phase: { kind: "prompt" } });
  }
  const phase = phaseProp ?? local.phase;
  const canReset = phaseProp === undefined || onPhaseChange !== undefined;
  useLayoutEffect(() => {
    return () => {
      request.current += 1;
    };
  }, [requestId]);

  function move(next: ApprovalPhase) {
    if (phaseProp === undefined) setLocal({ requestId, phase: next });
    onPhaseChange?.(next);
  }

  function respond(allowed: boolean) {
    const generation = ++request.current;
    let decision: void | Promise<void>;
    try {
      decision = onDecision?.(allowed);
    } catch {
      focusAfterRender("[data-retry]");
      move({ kind: "error", allowed });
      return;
    }
    if (!isPromise(decision)) {
      focusAfterRender("[data-reset]");
      move({ kind: "done", allowed });
      return;
    }
    focusAfterRender("[data-wait]");
    move({ kind: "waiting", allowed });
    decision.then(
      () => {
        if (request.current !== generation) return;
        focusAfterRender("[data-reset]");
        move({ kind: "done", allowed });
      },
      () => {
        if (request.current !== generation) return;
        focusAfterRender("[data-retry]");
        move({ kind: "error", allowed });
      },
    );
  }

  function reset() {
    request.current += 1;
    focusAfterRender("button");
    move({ kind: "prompt" });
  }

  const resetButton = canReset ? (
    <button
      type="button"
      className={cn("rounded p-1.5", phase.kind === "done" && "ml-auto")}
      aria-label="Сброс"
      data-reset
      onClick={reset}
    >
      <Undo2 size={14} />
    </button>
  ) : null;

  let decision: ReactNode;
  switch (phase.kind) {
    case "prompt":
      decision = (
        <div className="flex gap-1.5">
          <button
            type="button"
            className={secondary + " flex-1"}
            onClick={() => respond(false)}
          >
            Отклонить
          </button>
          <button
            type="button"
            className={primary + " flex-1 text-xs"}
            onClick={() => respond(true)}
          >
            Разрешить
          </button>
        </div>
      );
      break;
    case "waiting":
      decision = (
        <div
          className="flex min-h-10 items-center gap-2 rounded-xl bg-muted px-2.5 text-xs font-medium"
          role="status"
          tabIndex={-1}
          data-wait
        >
          <span className="motion-safe:animate-spin">
            <LoaderCircle size={15} />
          </span>
          {phaseLabel(phase)}
        </div>
      );
      break;
    case "done":
      decision = (
        <div
          className="flex min-h-10 items-center gap-2 rounded-xl bg-muted px-2.5 text-xs font-medium motion-safe:animate-in motion-safe:slide-in-from-bottom-1"
          role="status"
        >
          {phase.allowed ? (
            <Check size={15} className="text-emerald-600" />
          ) : (
            <X size={15} className="text-rose-600" />
          )}{" "}
          {phaseLabel(phase)}
          {resetButton}
        </div>
      );
      break;
    case "error":
      decision = (
        <div
          className="flex min-h-10 items-center gap-2 rounded-xl bg-muted px-2.5 text-xs font-medium"
          role="status"
        >
          <X size={15} className="text-rose-600" />
          {phaseLabel(phase)}
          <button
            type="button"
            className="ml-auto rounded px-2 py-1"
            data-retry
            onClick={() => respond(phase.allowed)}
          >
            Повторить
          </button>
          {resetButton}
        </div>
      );
      break;
    default: {
      const unreachable: never = phase;
      decision = unreachable;
    }
  }

  return (
    <section
      ref={root}
      tabIndex={-1}
      aria-busy={phase.kind === "waiting"}
      className={cn(panel + " grid w-64 gap-3", className)}
    >
      <header className="flex items-center gap-2">
        <ShieldCheck size={17} />
        <strong>{action}</strong>
      </header>
      <code
        title={resource}
        className="flex items-center gap-2 overflow-hidden rounded-lg border bg-muted/50 px-3 py-2.5 font-mono text-xs"
      >
        <FileText size={14} />
        <span className="truncate">{resource}</span>
      </code>
      {decision}
    </section>
  );
}
