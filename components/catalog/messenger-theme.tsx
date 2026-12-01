"use client";

import { useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

const subscribeHydration = () => () => {};

export function MessengerTheme() {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribeHydration,
    () => true,
    () => false,
  );
  const name =
    !mounted || !resolvedTheme
      ? "Сменить тему"
      : resolvedTheme === "dark"
        ? "Тёмная тема"
        : "Светлая тема";
  return (
    <button
      type="button"
      className="grid size-9 place-items-center rounded-lg border"
      aria-label={name}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Sun size={16} className="hidden dark:block" />
      <Moon size={16} className="dark:hidden" />
    </button>
  );
}
