"use client";
import { useState, useEffect } from "react";
import { agentDocsPath, installDocsPath } from "@/lib/agent-docs";
import { guideFor, usageExample } from "@/lib/component-guides";
import { installPrompt } from "./install-prompt";
import { registryOrigin } from "@/lib/registry-origin";
import { Dialog } from "radix-ui";
import { X } from "lucide-react";
import { entries, type Entry } from "@/lib/catalog";
import { CopyCode } from "@/components/install-command";
import { DistributionNotice } from "@/components/distribution-notice";
import licenses from "@/public/r/licenses.json";
import { blocks } from "@/lib/blocks";

function Detail({
  locale,
  entry,
  initialCode,
}: {
  locale: "en" | "ru";
  entry: Entry | null;
  initialCode: boolean;
}) {
  const registryPath = locale === "ru" ? "/r/ru/" : "/r/";
  const publicOrigin = registryOrigin(window.location.origin);
  const installBase = publicOrigin || '"$TAKT_ORIGIN"';
  const [tab, setTab] = useState(initialCode ? "source" : "install");
  const showCode = tab === "source";
  const [files, setFiles] = useState<{ path: string; content: string }[]>([]);
  const [selected, setSelected] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!entry || !showCode) return;
    const controller = new AbortController();
    fetch(registryPath + entry.slug + ".json", { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Registry unavailable");
        return response.json();
      })
      .then((item) => setFiles(item.files))
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [entry, showCode, attempt, registryPath]);
  const slug = entry?.slug ?? "takt-core";
  const install =
    "bunx shadcn@latest add " + installBase + registryPath + slug + ".json";
  return (
    <>
      <Dialog.Title className="dialog-title">
        {entry?.title ?? "Установка"}
      </Dialog.Title>
      <Dialog.Description className="dialog-description">
        {entry?.description ??
          "Добавьте компоненты Takt в проект с React и Tailwind CSS через shadcn CLI."}
      </Dialog.Description>
      {
        <div className="detail-tabs">
          <button
            aria-pressed={tab === "install"}
            onClick={() => setTab("install")}
          >
            Подключение
          </button>
          {entry && (
            <button
              aria-pressed={showCode}
              onClick={() => {
                setFailed(false);
                setTab("source");
              }}
            >
              Исходник
            </button>
          )}
          <button
            aria-pressed={tab === "agent"}
            onClick={() => setTab("agent")}
          >
            Для агента
          </button>
        </div>
      }
      {entry && (
        <DistributionNotice
          locale={locale}
          unresolved={licenses.unresolved.includes(entry.slug)}
        />
      )}
      {tab === "agent" ? (
        <>
          <h3>Задание для агента</h3>
          <div className="whitespace-pre-wrap [&_pre]:whitespace-pre-wrap [&_pre]:wrap-anywhere">
            <CopyCode
              locale={locale}
              value={installPrompt(entry, registryPath, publicOrigin)}
            />
          </div>
          <a href={agentDocsPath(locale, entry?.slug)} className="underline">
            {entry
              ? "Карточка компонента для агента"
              : "Каталог компонентов для агента"}
          </a>
        </>
      ) : showCode ? (
        files[selected] ? (
          <>
            {files.length > 1 && (
              <select
                aria-label="Файл исходника"
                className="max-w-full rounded-md border bg-background p-2 text-xs"
                value={selected}
                onChange={(event) => setSelected(Number(event.target.value))}
              >
                {files.map((file, i) => (
                  <option value={i} key={file.path}>
                    {file.path}
                  </option>
                ))}
              </select>
            )}
            <CopyCode locale={locale} value={files[selected].content} />
          </>
        ) : (
          <p role="status">
            {failed ? (
              <>
                Не удалось загрузить исходник.{" "}
                <button
                  onClick={() => {
                    setFailed(false);
                    setAttempt((n) => n + 1);
                  }}
                >
                  Повторить
                </button>
              </>
            ) : (
              "Загрузка…"
            )}
          </p>
        )
      ) : (
        <>
          <a href={installDocsPath(locale)} className="underline">
            Инструкция по установке
          </a>
          <h3>
            {entry
              ? "Установка через shadcn"
              : "Takt Core · " + licenses.core.length}
          </h3>
          {!entry && <DistributionNotice locale={locale} unresolved={false} />}
          <CopyCode locale={locale} value={install} />
          {!publicOrigin && (
            <p>
              {locale === "en"
                ? "Set TAKT_ORIGIN to your published Takt URL to use these commands."
                : "Для этих команд задайте TAKT_ORIGIN — публичный URL каталога."}
            </p>
          )}
          {!entry && (
            <>
              <h3>Готовые блоки</h3>
              {blocks.map((block) => (
                <div key={block.name} className="mb-3">
                  <p>{block.title}</p>
                  <CopyCode
                    locale={locale}
                    value={
                      "bunx shadcn@latest add " +
                      installBase +
                      registryPath +
                      block.name +
                      ".json"
                    }
                  />
                </div>
              ))}
              <h3>Установить всю библиотеку</h3>
              <DistributionNotice locale={locale} unresolved />
              <CopyCode
                locale={locale}
                value={`bunx shadcn@latest add ${installBase}${registryPath}takt.json`}
              />
              <h3>Реестр проекта</h3>
              <p>
                Скопируйте этот блок в настройки registries вашего
                components.json.
              </p>
              <CopyCode
                locale={locale}
                value={JSON.stringify(
                  {
                    "@takt":
                      (publicOrigin || "<published Takt origin>") +
                      registryPath +
                      "{name}.json",
                  },
                  null,
                  2,
                )}
              />
            </>
          )}
          <p>
            Стили соберёт Tailwind вашего проекта. Акцент берётся из темы
            shadcn, а CLI добавит нужные компоненту вспомогательные файлы.
          </p>
          {entry && (
            <>
              <h3>Сценарии использования</h3>
              <ul className="list-disc space-y-2 pl-5 text-sm">
                {entry.useCases.map((scenario) => (
                  <li key={scenario}>{scenario}</li>
                ))}
              </ul>
            </>
          )}
          <h3>Использование</h3>
          {!entry && <p>Пример из Takt Core</p>}
          {entry && guideFor(entry.slug) && (
            <p>{guideFor(entry.slug)?.behavior}</p>
          )}
          <CopyCode
            locale={locale}
            value={usageExample(
              entry ?? entries.find((item) => item.slug === "chat-composer")!,
            )}
          />
          {entry && entry.references.length > 0 && (
            <p className="source-links">
              Референсы ·{" "}
              {entry.references.map((ref, index) => (
                <span key={ref.id}>
                  {index > 0 && " · "}
                  <a
                    href={"https://designbookmark.com/motion#" + ref.id}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {ref.name}
                  </a>
                </span>
              ))}
            </p>
          )}
        </>
      )}
    </>
  );
}

export function DetailDialog({
  locale,
  modal,
  initialCode,
  trigger,
  onClose,
}: {
  locale: "en" | "ru";
  modal: Entry | "install";
  initialCode: boolean;
  trigger: HTMLElement | null;
  onClose: () => void;
}) {
  return (
    <Dialog.Root
      open
      onOpenChange={(value) => {
        if (!value) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="dialog-overlay" />
        <Dialog.Content
          className="catalog-dialog"
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            trigger?.focus();
          }}
        >
          <Dialog.Close className="dialog-close" aria-label="Закрыть">
            <X size={19} />
          </Dialog.Close>
          {modal && (
            <Detail
              locale={locale}
              key={modal === "install" ? modal : modal.slug}
              entry={modal === "install" ? null : modal}
              initialCode={initialCode}
            />
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
