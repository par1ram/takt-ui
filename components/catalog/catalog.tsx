"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { AccentPicker } from "./accent-picker";
import { Stage } from "./preview";
import {
  Moon,
  ChartNoAxesCombined,
  Columns3,
  Sun,
  TextCursorInput,
  GraduationCap,
  MessagesSquare,
  Sparkles,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  Code2,
  Grid2X2,
  Layers2,
  MousePointer2,
  Navigation,
  Search,
  SlidersHorizontal,
  Type,
  X,
} from "lucide-react";
import { allEntries, entries, taskFor, type Entry } from "@/lib/catalog";
import { useTheme } from "next-themes";
import "./catalog.css";

const DetailDialog = dynamic(() =>
  import("./detail-dialog").then((module) => module.DetailDialog),
);
function normalize(text: string) {
  return text
    .trim()
    .toLowerCase()
    .replace(/^@takt(?:-ru)?\//, "")
    .replace(/[-_\s]+/g, " ");
}

const searchIndex = new Map(
  entries.map((entry) => {
    const names = [entry.slug, entry.symbol, entry.title].map(normalize);
    const text = normalize(
      [
        ...names,
        entry.description,
        taskFor(entry),
        ...entry.useCases,
        entry.category,
        entry.gesture,
        ...entry.references.map((ref) => ref.name),
      ].join(" "),
    );
    return [entry.slug, { names, text }] as const;
  }),
);
const filters = [
  { id: "all", label: "Все", icon: Grid2X2 },
  { id: "buttons", label: "Кнопки", icon: MousePointer2 },
  { id: "cards", label: "Карточки", icon: Layers2 },
  { id: "navigation", label: "Навигация", icon: Navigation },
  { id: "text", label: "Текст", icon: Type },
  { id: "inputs", label: "Ввод", icon: TextCursorInput },
  { id: "ai", label: "AI", icon: Sparkles },
  { id: "learning", label: "Обучение", icon: GraduationCap },
  { id: "messenger", label: "Мессенджер", icon: MessagesSquare },
  { id: "metrics", label: "Метрики", icon: ChartNoAxesCombined },
  { id: "trackers", label: "Трекеры", icon: Columns3 },
];

type Selection = { query: string; category: string; savedOnly: boolean };
function selectionParams(selection: Selection, params = new URLSearchParams()) {
  const filter = filters.find((f) => f.label === selection.category);
  for (const [name, value] of Object.entries({
    q: selection.query,
    category: filter?.id === "all" ? "" : filter?.id,
    saved: selection.savedOnly ? "1" : "",
  })) {
    if (value) params.set(name, value);
    else params.delete(name);
  }
  return params;
}

// Wait for hydration before accepting search input and exposing the saved theme.
const subscribeToHydration = () => () => {};

export function Catalog({ locale = "ru" }: { locale?: "en" | "ru" }) {
  const { setTheme, theme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribeToHydration,
    () => true,
    () => false,
  );
  const [{ query, category, savedOnly }, setSelection] = useState({
    query: "",
    category: "Все",
    savedOnly: false,
  });
  const params = selectionParams({ query, category, savedOnly });
  const suffix = params.size ? "?" + params : "";
  const [saved, setSaved] = useState<string[]>([]);
  const [modal, setModal] = useState<Entry | "install" | null>(null);
  const [initialCode, setInitialCode] = useState(false);
  const [opener, setOpener] = useState<HTMLElement | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const library = useRef<HTMLElement>(null);

  useEffect(() => {
    function restore() {
      const current = new URLSearchParams(location.search);
      setSelection({
        query: current.get("q") ?? "",
        category:
          filters.find((f) => f.id === current.get("category"))?.label ?? "Все",
        savedOnly: current.get("saved") === "1",
      });
    }
    restore();
    window.addEventListener("popstate", restore);
    return () => window.removeEventListener("popstate", restore);
  }, []);

  function select(next: Partial<Selection>) {
    const selection = { query, category, savedOnly, ...next };
    setSelection(selection);
    const url = new URL(location.href);
    selectionParams(selection, url.searchParams);
    history.replaceState(null, "", url);
  }

  useEffect(() => {
    function read() {
      try {
        const parsed: unknown = JSON.parse(
          localStorage.getItem("takt:saved") ??
            localStorage.getItem("kinetik:saved") ??
            "[]",
        );
        if (Array.isArray(parsed))
          setSaved(
            parsed.filter((slug): slug is string =>
              entries.some((entry) => entry.slug === slug),
            ),
          );
      } catch {
        /* Storage is optional. */
      }
    }
    function shortcut(e: KeyboardEvent) {
      if (
        e.key === "/" &&
        !document.querySelector('[role="dialog"]:is(:not([popover]), :popover-open), dialog[open]') &&
        !(
          e.target instanceof HTMLInputElement ||
          e.target instanceof HTMLTextAreaElement
        )
      ) {
        e.preventDefault();
        search.current?.focus();
      }
    }
    read();
    window.addEventListener("storage", read);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("storage", read);
      window.removeEventListener("keydown", shortcut);
    };
  }, []);
  function bookmark(slug: string) {
    const next = saved.includes(slug)
      ? saved.filter((s) => s !== slug)
      : [...saved, slug];
    setSaved(next);
    try {
      localStorage.setItem("takt:saved", JSON.stringify(next));
    } catch {
      /* Keep bookmarks in memory. */
    }
  }
  function selectCollection(onlySaved: boolean) {
    select({ savedOnly: onlySaved, category: "Все", query: "" });
    library.current?.scrollIntoView({ behavior: "instant" });
  }
  function open(value: Entry | "install", trigger: HTMLElement, code = false) {
    setInitialCode(code);
    setOpener(trigger);
    setModal(value);
  }
  const normalized = normalize(query);
  const collection = !savedOnly && category === "Все" ? allEntries : entries;
  const visible = collection.filter(
    (e) =>
      (!savedOnly || saved.includes(e.slug)) &&
      (category === "Все" || e.category === category) &&
      (!normalized || searchIndex.get(e.slug)?.text.includes(normalized)),
  );
  if (normalized)
    visible.sort(
      (a, b) =>
        Number(searchIndex.get(b.slug)?.names.includes(normalized)) -
        Number(searchIndex.get(a.slug)?.names.includes(normalized)),
    );

  return (
    <div className="catalog-app" id="top">
      <header className="masthead">
        <div className="shell nav-inner">
          <a className="brand" href="#top" aria-label="Takt, в начало">
            <span className="takt-mark" aria-hidden>
              <i />
              <i />
              <i />
            </span>
            Takt
          </a>
          <nav aria-label="Разделы библиотеки">
            <button
              aria-pressed={!savedOnly}
              onClick={() => selectCollection(false)}
            >
              Каталог
            </button>
            <button
              aria-pressed={savedOnly}
              onClick={() => selectCollection(true)}
            >
              Избранное{saved.length > 0 && <small>{saved.length}</small>}
            </button>
          </nav>
          <div className="nav-tools">
            <div
              className="theme-picker"
              role="group"
              aria-label="Тема оформления"
            >
              <button
                className="light-choice"
                aria-pressed={mounted ? theme === "light" : undefined}
                type="button"
                aria-label="Светлая тема"
                title="Светлая тема"
                onClick={() => setTheme("light")}
              >
                <Sun size={15} />
              </button>
              <button
                className="dark-choice"
                aria-pressed={mounted ? theme === "dark" : undefined}
                type="button"
                aria-label="Тёмная тема"
                title="Тёмная тема"
                onClick={() => setTheme("dark")}
              >
                <Moon size={15} />
              </button>
            </div>
            <button
              className="install-button"
              onClick={(e) => open("install", e.currentTarget)}
            >
              <BookOpen size={15} />
              Установка
              <ArrowUpRight size={13} />
            </button>
          </div>
        </div>
      </header>
      <main className="shell">
        <section
          ref={library}
          id="library"
          className="library"
          aria-labelledby="catalog-title"
        >
          <div className="section-heading">
            <div className="section-title">
              <h1 id="catalog-title">
                {savedOnly ? "Избранное" : "Компоненты"}
              </h1>
              <span aria-live="polite" aria-atomic="true">
                <span className="sr-only">
                  {(savedOnly ? "Избранное" : "Компоненты") + " "}
                </span>
                {String(visible.length).padStart(2, "0")}
              </span>
            </div>
            <div className="catalog-controls">
              <label className="search">
                <Search size={16} />
                <input
                  ref={search}
                  aria-label="Поиск компонентов"
                  placeholder="Найти компонент"
                  value={query}
                  disabled={!mounted}
                  onChange={(e) => select({ query: e.target.value })}
                />
                {query ? (
                  <button
                    aria-label="Очистить поиск"
                    onClick={() => {
                      select({ query: "" });
                      search.current?.focus();
                    }}
                  >
                    <X size={14} />
                  </button>
                ) : (
                  <kbd>/</kbd>
                )}
              </label>
              <AccentPicker />
              <a
                className="grid h-[35px] min-w-9 place-items-center rounded-lg border text-xs font-semibold"
                href={(locale === "en" ? "/ru" : "/") + suffix}
                hrefLang={locale === "en" ? "ru" : "en"}
                aria-label={locale === "en" ? "RU · Русский" : "EN · English"}
              >
                {locale === "en" ? "RU" : "EN"}
              </a>
            </div>
          </div>
          <div className="filters" role="group" aria-label="Категории">
            {filters.map(({ label, icon: Icon }) => (
              <button
                key={label}
                aria-pressed={category === label}
                onClick={() => select({ category: label })}
              >
                <Icon size={14} />
                {label}
              </button>
            ))}
          </div>
          <div className="specimen-grid">
            {visible.map((entry) => (
              <article key={entry.slug} className="specimen">
                <Stage entry={entry} />
                <div className="specimen-caption">
                  <div>
                    <span className="category-label">{entry.category}</span>
                    <h2>
                      <a
                        href={
                          (locale === "ru" ? "/ru" : "") +
                          "/components/" +
                          entry.slug +
                          suffix
                        }
                      >
                        {entry.title}
                      </a>
                    </h2>
                  </div>
                  <button
                    className="bookmark"
                    aria-label={
                      (saved.includes(entry.slug)
                        ? "Удалить из избранного "
                        : "Сохранить ") + entry.title
                    }
                    aria-pressed={saved.includes(entry.slug)}
                    onClick={() => bookmark(entry.slug)}
                  >
                    <Bookmark
                      size={15}
                      fill={
                        saved.includes(entry.slug) ? "currentColor" : "none"
                      }
                    />
                  </button>
                  <button
                    className="code-button"
                    title="Код компонента"
                    aria-label={"Открыть код " + entry.title}
                    onClick={(e) => open(entry, e.currentTarget, true)}
                  >
                    <Code2 size={17} />
                  </button>
                </div>
                <p className="gesture">{entry.gesture}</p>
              </article>
            ))}
          </div>
          {!visible.length && (
            <div className="empty">
              <SlidersHorizontal size={25} />
              <h3>
                {savedOnly && !saved.length
                  ? "Пока ничего не сохранено"
                  : "Компоненты не найдены"}
              </h3>
              <p>
                {savedOnly && !saved.length
                  ? "Нажмите на закладку в карточке компонента."
                  : "Попробуйте другую категорию или поисковый запрос."}
              </p>
              <button onClick={() => selectCollection(false)}>
                Показать все компоненты
              </button>
            </div>
          )}
        </section>
      </main>
      <footer className="shell footer">
        <span>Takt</span>
        <span>React · Tailwind CSS · Motion</span>
      </footer>
      {modal && (
        <DetailDialog
          locale={locale}
          modal={modal}
          initialCode={initialCode}
          trigger={opener}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
