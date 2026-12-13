"use client";

import {
  Activity,
  Component,
  memo,
  type ReactNode,
  Suspense,
  useEffect,
  useRef,
  useState,
} from "react";
import { demos } from "./demos";
import type { Entry } from "@/lib/catalog";

type Subscription = { near: boolean; update: (active: boolean) => void };
const previews = new Map<Element, Subscription>();
let observer: IntersectionObserver | undefined;

function updateVisibility() {
  for (const preview of previews.values())
    preview.update(preview.near && !document.hidden);
}

function observe(node: Element, update: Subscription["update"]) {
  if (!observer) {
    observer = new IntersectionObserver(
      (changes) => {
        for (const change of changes) {
          const target = previews.get(change.target);
          if (target) target.near = change.isIntersecting;
        }
        updateVisibility();
      },
      { rootMargin: "24px 0px" },
    );
    document.addEventListener("visibilitychange", updateVisibility);
  }
  previews.set(node, { near: false, update });
  observer.observe(node);
  return () => {
    observer?.unobserve(node);
    previews.delete(node);
    if (!previews.size) {
      observer?.disconnect();
      observer = undefined;
      document.removeEventListener("visibilitychange", updateVisibility);
    }
  };
}

class DemoBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  render() {
    if (!this.state.error) return this.props.children;
    // React.lazy and the bundler can both cache a failed chunk. Reloading
    // starts a fresh module graph and keeps filters in the URL.
    const reload = /chunk|dynamically imported|module script/i.test(
      String(this.state.error),
    );
    return (
      <div
        role="alert"
        className="grid justify-items-center gap-3 p-4 text-center text-sm"
      >
        Не удалось открыть пример
        <button
          type="button"
          className="rounded-lg border bg-card px-3 py-2"
          onClick={() =>
            reload ? location.reload() : this.setState({ error: null })
          }
        >
          {reload ? "Перезагрузить страницу" : "Повторить"}
        </button>
      </div>
    );
  }
}

export const Stage = memo(function Stage({
  entry,
  children,
}: {
  entry: { slug: Entry["slug"]; category: string };
  children?: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [visited, setVisited] = useState(false);
  const [active, setActive] = useState(false);
  useEffect(() => {
    if (!root.current) return;
    return observe(root.current, (visible) => {
      if (visible) setVisited(true);
      setActive(visible);
    });
  }, []);
  const Demo = demos[entry.slug];
  return (
    <div
      ref={root}
      className={"demo-stage stage-" + entry.slug}
      data-category={entry.category}
      data-active={active}
    >
      {entry.slug === "magnetic-button" && (
        <div className="magnetic-field" aria-hidden>
          <i />
          <i />
          <i />
        </div>
      )}
      {visited && (
        <Activity mode={active ? "visible" : "hidden"}>
          <DemoBoundary>
            <Suspense
              fallback={
                <span
                  className="preview-placeholder"
                  role="status"
                  aria-label="Загрузка примера"
                />
              }
            >
              {children ?? <Demo />}
            </Suspense>
          </DemoBoundary>
        </Activity>
      )}
    </div>
  );
});
