"use client";

import { useId, useState } from "react";
import { cn } from "@/lib/utils";
import {
  panel as surfacePanel,
  field as surfaceField,
} from "@/lib/takt-surface";

const passwordRules = [
  {
    id: "length",
    label: "8 символов",
    met: (value: string) => Array.from(value).length >= 8,
  },
  {
    id: "upper",
    label: "Заглавная буква",
    met: (value: string) => /\p{Lu}/u.test(value),
  },
  {
    id: "digit",
    label: "Цифра",
    met: (value: string) => /[0-9]/.test(value),
  },
  {
    id: "symbol",
    label: "Спецсимвол",
    met: (value: string) => /[^\p{L}\d]/u.test(value),
  },
] as const;

function assessPassword(value: string) {
  const rules = passwordRules.map((rule) => ({
    id: rule.id,
    label: rule.label,
    met: rule.met(value),
  }));
  let score = 0;
  for (const rule of rules) if (rule.met) score += 1;
  return { score, rules };
}

export function PasswordStrength({
  className,
  value,
  defaultValue = "",
  disabled = false,
  error,
  onChange,
}: {
  className?: string;
  value?: string;
  defaultValue?: string;
  disabled?: boolean;
  error?: string;
  onChange?: (value: string, score: number) => void;
}) {
  const [internal, setInternal] = useState(defaultValue);
  const hint = useId();
  const text = value ?? internal;
  const { score, rules } = assessPassword(text);
  const pending = rules.filter((rule) => !rule.met);
  const rejected = Boolean(error);
  const hintText = rejected
    ? error
    : score === rules.length
      ? "Все критерии выполнены"
      : (text ? "Осталось: " : "") + pending.map((rule) => rule.label).join(" · ");
  return (
    <label
      className={cn(surfacePanel + " grid w-60 max-w-full gap-2.5", className)}
    >
      Пароль
      <input
        className={surfaceField}
        aria-label="Пароль"
        aria-describedby={hint}
        aria-invalid={rejected || undefined}
        disabled={disabled}
        type="password"
        autoComplete="new-password"
        value={text}
        onChange={(event) => {
          if (disabled) return;
          const next = event.target.value;
          if (value === undefined) setInternal(next);
          const assessment = assessPassword(next);
          onChange?.(next, assessment.score);
        }}
      />
      <span
        role="meter"
        aria-valuemin={0}
        aria-valuemax={rules.length}
        aria-valuenow={rejected ? 0 : score}
        aria-labelledby={hint}
        className="flex gap-1"
      >
        {rules.map((rule) => (
          <i
            key={rule.id}
            aria-hidden
            className={
              "h-1 flex-1 rounded motion-safe:transition-colors motion-reduce:transition-none " +
              (!rejected && rule.met
                ? "bg-emerald-600 dark:bg-emerald-400"
                : "bg-muted")
            }
          />
        ))}
      </span>
      <small
        id={hint}
        role={rejected ? "alert" : undefined}
        aria-live={rejected ? undefined : "polite"}
        className="min-h-8 text-xs leading-4 text-muted-foreground"
      >
        {hintText}
      </small>
    </label>
  );
}
