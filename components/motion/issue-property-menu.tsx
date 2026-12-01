"use client";

import type { ReactNode } from "react";
import {
  Check,
  Circle,
  CircleCheck,
  CircleDot,
  SignalHigh,
  SignalLow,
  SignalMedium,
} from "lucide-react";
import { DropdownMenu } from "radix-ui";
import { Button } from "@/components/ui/button";
import {
  isIssuePriority,
  isIssueStatus,
  issuePriorities,
  issueStatuses,
  priorityNames,
  statusNames,
  type IssuePriority,
  type IssueStatus,
  type TrackerIssue,
} from "./tracker-issues";

export const statusIcons = {
  backlog: Circle,
  active: CircleDot,
  done: CircleCheck,
};

function statusMark(status: IssueStatus, className: string): ReactNode {
  switch (status) {
    case "backlog":
      return <Circle className={className} />;
    case "active":
      return <CircleDot className={className} />;
    case "done":
      return <CircleCheck className={className} />;
    default: {
      const unexpected: never = status;
      return unexpected;
    }
  }
}

function priorityMark(priority: IssuePriority, className: string): ReactNode {
  switch (priority) {
    case "high":
      return <SignalHigh className={className} />;
    case "medium":
      return <SignalMedium className={className} />;
    case "low":
      return <SignalLow className={className} />;
    default: {
      const unexpected: never = priority;
      return unexpected;
    }
  }
}

function Unavailable({ label }: { label: string }) {
  return (
    <span className="px-1.5 text-[11px] text-muted-foreground">{label}</span>
  );
}

function PropertyMenu<T extends string>({
  caption,
  issueId,
  value,
  valueLabel,
  options,
  labelFor,
  mark,
  markFor,
  accept,
  onChange,
}: {
  caption: string;
  issueId: string;
  value: T;
  valueLabel: string;
  options: readonly T[];
  labelFor: (option: T) => string;
  mark: ReactNode;
  markFor: (option: T) => ReactNode;
  accept: (value: string) => value is T;
  onChange: (value: T) => void;
}) {
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild>
        <Button
          size="sm"
          variant="ghost"
          aria-label={[caption, issueId, valueLabel].join(" · ")}
          className="h-8 max-w-full justify-start gap-1 rounded-md px-1.5 text-[11px] font-medium"
        >
          {mark}
          <span className="truncate">{valueLabel}</span>
        </Button>
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={4}
          collisionPadding={8}
          className="z-50 min-w-36 rounded-xl border bg-popover p-1 text-popover-foreground shadow-md motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95"
        >
          <DropdownMenu.RadioGroup
            value={value}
            onValueChange={(next) => {
              if (accept(next)) onChange(next);
            }}
          >
            {options.map((option) => (
              <DropdownMenu.RadioItem
                key={option}
                value={option}
                className="flex min-h-9 cursor-pointer items-center gap-2 rounded-lg px-2 text-xs outline-none data-highlighted:bg-muted"
              >
                {markFor(option)}
                {labelFor(option)}
                <DropdownMenu.ItemIndicator className="ml-auto">
                  <Check size={13} />
                </DropdownMenu.ItemIndicator>
              </DropdownMenu.RadioItem>
            ))}
          </DropdownMenu.RadioGroup>
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  );
}

function StatusProperty({
  issue,
  onChange,
}: {
  issue: TrackerIssue;
  onChange: (value: IssueStatus) => void;
}) {
  if (!isIssueStatus(issue.status))
    return <Unavailable label="Неизвестный статус" />;
  const value = issue.status;
  return (
    <PropertyMenu
      caption="Статус"
      issueId={issue.id}
      value={value}
      valueLabel={statusNames[value]}
      options={issueStatuses}
      labelFor={(option) => statusNames[option]}
      mark={statusMark(value, "size-3.5 shrink-0 text-primary")}
      markFor={(option) => statusMark(option, "size-3.5")}
      accept={isIssueStatus}
      onChange={onChange}
    />
  );
}

function PriorityProperty({
  issue,
  onChange,
}: {
  issue: TrackerIssue;
  onChange: (value: IssuePriority) => void;
}) {
  if (!isIssuePriority(issue.priority))
    return <Unavailable label="Неизвестный приоритет" />;
  const value = issue.priority;
  return (
    <PropertyMenu
      caption="Приоритет"
      issueId={issue.id}
      value={value}
      valueLabel={priorityNames[value]}
      options={issuePriorities}
      labelFor={(option) => priorityNames[option]}
      mark={priorityMark(value, "size-3.5 shrink-0 text-primary")}
      markFor={(option) => priorityMark(option, "size-3.5")}
      accept={isIssuePriority}
      onChange={onChange}
    />
  );
}

export function IssueProperty(
  props: { issue: TrackerIssue } & (
    | { field: "status"; onChange: (value: IssueStatus) => void }
    | { field: "priority"; onChange: (value: IssuePriority) => void }
  ),
) {
  switch (props.field) {
    case "status":
      return <StatusProperty issue={props.issue} onChange={props.onChange} />;
    case "priority":
      return (
        <PriorityProperty issue={props.issue} onChange={props.onChange} />
      );
    default: {
      const unexpected: never = props;
      void unexpected;
      return <Unavailable label="Неизвестное поле" />;
    }
  }
}
