"use client";

import { useSyncExternalStore, type ComponentProps } from "react";

function subscribe(update: () => void) {
  window.addEventListener("popstate", update);
  return () => window.removeEventListener("popstate", update);
}

function filters() {
  const params = new URLSearchParams(location.search);
  const next = new URLSearchParams();
  for (const key of ["q", "category", "saved"]) {
    const value = params.get(key);
    if (value) next.set(key, value);
  }
  return next.size ? "?" + next : "";
}

// Retain the reader's selection without making static detail pages request-dependent.
export function CatalogLink({
  href,
  ...props
}: ComponentProps<"a"> & { href: string }) {
  const suffix = useSyncExternalStore(subscribe, filters, () => "");
  return <a href={href + suffix} {...props} />;
}
