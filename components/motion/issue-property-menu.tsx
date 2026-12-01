"use client";

import { useId, type ReactNode } from "react";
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
import { cn } from "@/lib/utils";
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

function Unavailable({
  label,
  className,
}: {
  label: string;
  className?: string;
}) {
  return (
    <span className={cn("px-1.5 text-[11px] text-muted-foreground", className)}>
      {label}
    </span>
  );
}

function issueLabel(issue: TrackerIssue) {
  return typeof issue.id === "string" ? issue.id.trim() : "";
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
  className,
  disabled = false,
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
  className?: string;
  disabled?: boolean;
}) {
  const captionId = useId();
  const name = [caption, issueId, valueLabel]
    .filter((part) => part.length > 0)
    .join(" · ");
  return (
    <DropdownMenu.Root modal={false}>
      <DropdownMenu.Trigger asChild disabled={disabled}>
        <Button
          size="sm"
          variant="ghost"
          aria-label={name}
          disabled={disabled}
          className={cn(
            "h-8 max-w-full justify-start gap-1 rounded-md px-1.5 text-[11px] font-medium",
            className,
          )}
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
          <DropdownMenu.Label
            id={captionId}
            className="px-2 py-1.5 text-[11px] font-medium text-muted-foreground"
          >
            {caption}
          </DropdownMenu.Label>
          <DropdownMenu.RadioGroup
            aria-labelledby={captionId}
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
  className,
  disabled = false,
}: {
  issue: TrackerIssue;
  onChange: (value: IssueStatus) => void;
  className?: string;
  disabled?: boolean;
}) {
  if (!isIssueStatus(issue.status))
    return <Unavailable label="Неизвестный статус" className={className} />;
  const value = issue.status;
  return (
    <PropertyMenu
      caption="Статус"
      issueId={issueLabel(issue)}
      value={value}
      valueLabel={statusNames[value]}
      options={issueStatuses}
      labelFor={(option) => statusNames[option]}
      mark={statusMark(value, "size-3.5 shrink-0 text-primary")}
      markFor={(option) => statusMark(option, "size-3.5")}
      accept={isIssueStatus}
      onChange={onChange}
      className={className}
      disabled={disabled || issueLabel(issue).length === 0}
    />
  );
}

function PriorityProperty({
  issue,
  onChange,
  className,
  disabled = false,
}: {
  issue: TrackerIssue;
  onChange: (value: IssuePriority) => void;
  className?: string;
  disabled?: boolean;
}) {
  if (!isIssuePriority(issue.priority))
    return <Unavailable label="Неизвестный приоритет" className={className} />;
  const value = issue.priority;
  return (
    <PropertyMenu
      caption="Приоритет"
      issueId={issueLabel(issue)}
      value={value}
      valueLabel={priorityNames[value]}
      options={issuePriorities}
      labelFor={(option) => priorityNames[option]}
      mark={priorityMark(value, "size-3.5 shrink-0 text-primary")}
      markFor={(option) => priorityMark(option, "size-3.5")}
      accept={isIssuePriority}
      onChange={onChange}
      className={className}
      disabled={disabled || issueLabel(issue).length === 0}
    />
  );
}

export function IssueProperty({
  className,
  disabled,
  ...props
}: { issue: TrackerIssue; className?: string; disabled?: boolean } & (
  | { field: "status"; onChange: (value: IssueStatus) => void }
  | { field: "priority"; onChange: (value: IssuePriority) => void }
)) {
  switch (props.field) {
    case "status":
      return (
        <StatusProperty
          issue={props.issue}
          onChange={props.onChange}
          className={className}
          disabled={disabled}
        />
      );
    case "priority":
      return (
        <PriorityProperty
          issue={props.issue}
          onChange={props.onChange}
          className={className}
          disabled={disabled}
        />
      );
    default: {
      const unexpected: never = props;
      void unexpected;
      return <Unavailable label="Неизвестное поле" className={className} />;
    }
  }
}
