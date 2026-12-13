"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, Copy } from "lucide-react";
import { publishedOrigin, registryOrigin } from "@/lib/registry-origin";

const subscribe = () => () => {};
const currentOrigin = () =>
  registryOrigin(window.location.href) || publishedOrigin;
type Locale = "en" | "ru";

export function CopyCode({
  value,
  locale,
  label,
}: {
  value: string;
  locale: Locale;
  label?: string;
}) {
  const [message, setMessage] = useState<"copied" | "error" | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const en = locale === "en";
  const action = label ?? (en ? "Copy code" : "Скопировать код");
  return (
    <div className="code-box min-w-0">
      <pre tabIndex={0}>
        <code>{value}</code>
      </pre>
      <button
        type="button"
        title={action}
        aria-label={action}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setMessage("copied");
          } catch {
            setMessage("error");
          }
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setMessage(null), 2400);
        }}
      >
        {message === "copied" ? <Check size={16} /> : <Copy size={16} />}
      </button>
      <span role="status">
        {message === "copied"
          ? en
            ? "Copied"
            : "Скопировано"
          : message === "error"
            ? en
              ? "Select and copy the code"
              : "Выделите и скопируйте код"
            : null}
      </span>
    </div>
  );
}

export function InstallCommand({
  path,
  locale,
}: {
  path: string;
  locale: Locale;
}) {
  const origin = useSyncExternalStore(
    subscribe,
    currentOrigin,
    () => publishedOrigin,
  );
  return (
    <CopyCode
      locale={locale}
      label={
        locale === "en"
          ? "Copy install command"
          : "Скопировать команду установки"
      }
      value={"bunx shadcn@latest add " + origin + path}
    />
  );
}
