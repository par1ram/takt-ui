"use client";

import { useLayoutEffect, useRef } from "react";

// Only move focus for a requested action that replaces the focused control.
// A selector that matches nothing keeps focus on the action root.
export function useActionFocus<T extends HTMLElement>() {
  const root = useRef<T>(null);
  const pending = useRef<string | null>(null);
  useLayoutEffect(() => {
    const selector = pending.current;
    if (!selector) return;
    pending.current = null;
    const scope = root.current;
    if (!scope) return;
    const target = scope.querySelector<HTMLElement>(selector);
    if (target) {
      target.focus({ preventScroll: true });
      return;
    }
    if (!scope.hasAttribute("tabindex")) scope.tabIndex = -1;
    scope.focus({ preventScroll: true });
  });
  function focusAfterRender(selector: string) {
    pending.current = selector;
  }
  return { root, focusAfterRender };
}
