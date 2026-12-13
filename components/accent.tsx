"use client";

import { useEffect, useSyncExternalStore } from "react";

const key = "takt:accent";
const eventName = "takt:accent-change";

function apply(value: string) {
  const color = /^#[\da-f]{6}$/i.test(value) ? value.toLowerCase() : "";
  const root = document.documentElement;
  root.toggleAttribute("data-takt-accent", Boolean(color));
  if (color) root.style.setProperty("--takt-accent", color);
  else root.style.removeProperty("--takt-accent");
  window.dispatchEvent(new Event(eventName));
}

export function setAccent(value: string) {
  apply(value);
  try {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
  } catch {
    /* The selection still applies to this page. */
  }
}

function subscribe(update: () => void) {
  window.addEventListener(eventName, update);
  return () => window.removeEventListener(eventName, update);
}

export function useAccent() {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.style.getPropertyValue("--takt-accent"),
    () => "",
  );
}

export function AccentTheme() {
  useEffect(() => {
    function restore(event?: StorageEvent) {
      if (event?.key && event.key !== key) return;
      try {
        apply(localStorage.getItem(key) ?? "");
      } catch {
        /* Storage is optional. */
      }
    }
    restore();
    window.addEventListener("storage", restore);
    return () => window.removeEventListener("storage", restore);
  }, []);
  return null;
}
