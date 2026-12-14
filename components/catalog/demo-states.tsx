"use client";

import { lazy, useRef, useState } from "react";
import type { Entry } from "@/lib/catalog";
import { Stage } from "./preview";

// Stage already provides Suspense and a retry boundary for each demo.
const ChatComposer = lazy(() =>
  import("@/components/motion/chat-composer").then(({ ChatComposer }) => ({ default: ChatComposer })),
);
const ToolApproval = lazy(() =>
  import("@/components/motion/tool-approval").then(({ ToolApproval }) => ({ default: ToolApproval })),
);
const ReceiptPrinter = lazy(() =>
  import("@/components/motion/receipt-printer").then(({ ReceiptPrinter }) => ({ default: ReceiptPrinter })),
);

const choices = [
  ["success", "Успех"],
  ["slow", "Ожидание"],
  ["failure", "Ошибка и повтор"],
  ["disabled", "Недоступно"],
] as const;
type Scenario = (typeof choices)[number][0];

function Simulation({ slug, scenario }: { slug: string; scenario: Scenario }) {
  const failed = useRef(false);
  const [draft, setDraft] = useState("Привет!");
  const disabled = scenario === "disabled";
  async function respond() {
    await new Promise((resolve) =>
      setTimeout(resolve, scenario === "slow" ? 5000 : 450),
    );
    if (scenario === "failure" && !failed.current) {
      failed.current = true;
      throw new Error("Demo error");
    }
  }
  if (slug === "chat-composer")
    return (
      <ChatComposer
        className="max-w-sm"
        value={draft}
        onChange={setDraft}
        onSend={respond}
        disabled={disabled}
      />
    );
  if (slug === "tool-approval")
    return (
      <fieldset disabled={disabled} className="min-w-0">
        <ToolApproval className="max-w-full" onDecision={respond} />
      </fieldset>
    );
  return (
    <ReceiptPrinter
      merchant="Takt · Demo"
      disabled={disabled}
      mode="live"
      order={{
        id: "sample",
        description: "Takt Studio",
        currency: "EUR",
        amount: 24,
      }}
      onPay={async () => {
        await respond();
        return { orderId: "DEMO-024" };
      }}
    />
  );
}

export function DemoStates({
  entry,
}: {
  entry: { slug: Entry["slug"]; category: string };
}) {
  const [scenario, setScenario] = useState<Scenario>("success");
  const [restart, setRestart] = useState(0);
  return (
    <div className="grid gap-3">
      <div
        role="group"
        aria-label="Результат действия"
        className="flex flex-wrap gap-1"
      >
        {choices.map(([id, label]) => (
          <button
            type="button"
            className="rounded-lg border px-3 py-2 text-xs font-medium aria-pressed:bg-primary aria-pressed:text-primary-foreground"
            key={id}
            aria-pressed={id === scenario}
            onClick={() => {
              setScenario(id);
              setRestart((n) => n + 1);
            }}
          >
            {label}
          </button>
        ))}
      </div>
      <Stage entry={entry}>
        <Simulation key={restart} slug={entry.slug} scenario={scenario} />
      </Stage>
      <p className="text-sm text-muted-foreground" role="status">
        Демо без сетевых запросов.{" "}
        {scenario === "failure"
          ? "Первое действие завершится ошибкой. Повторите его для успеха."
          : scenario === "slow"
            ? "Выполните действие и подождите пять секунд."
            : scenario === "disabled"
              ? "Действия заблокированы."
              : "Выполните действие для подтверждения."}
      </p>
    </div>
  );
}
