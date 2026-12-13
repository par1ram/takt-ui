# Tool Approval

Запрос разрешения на действие с успехом, отказом и ошибкой.

Передайте action, resource и стабильный requestId. Смена ID сбрасывает локальную фазу и игнорирует ответ старого onDecision. Для серверного состояния передайте phase. onPhaseChange сообщает локальные переходы, а без него управляемая карточка скрывает «Сброс». В примере POST /api/tool-approvals/:id принимает выбор и возвращает подтверждённое сервером поле allowed. Приложение проверяет полномочия и выполняет операцию.

## Установка

[MIT](/third-party-notices.md)

[shadcn registry item](/r/ru/tool-approval.json)

## Пример

```tsx
"use client";

import { useState } from "react";
import { ToolApproval, type ApprovalPhase } from "@/components/ui/tool-approval";

type ApprovalRequest = {
  id: string;
  action: string;
  resource: string;
  phase: Extract<ApprovalPhase, { kind: "prompt" | "done" }>;
};

export default function ApprovalCard({ request }: { request: ApprovalRequest }) {
  const [attempt, setAttempt] = useState<{ id: string; phase: ApprovalPhase }>();
  const phase = request.phase.kind === "prompt" && attempt?.id === request.id
    ? attempt.phase
    : request.phase;

  async function decide(allowed: boolean) {
    const id = request.id;
    const pending = { id, phase: { kind: "waiting", allowed } } as const;
    setAttempt(pending);
    try {
      const response = await fetch("/api/tool-approvals/" + encodeURIComponent(id), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ allowed }),
      });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const { allowed: confirmed } = await response.json();
      if (typeof confirmed !== "boolean") throw new Error("Missing confirmed decision");
      setAttempt((current) => current === pending ? { id, phase: { kind: "done", allowed: confirmed } } : current);
    } catch (error) {
      setAttempt((current) => current === pending ? { id, phase: { kind: "error", allowed } } : current);
      throw error;
    }
  }

  return (
    <ToolApproval
      requestId={request.id}
      action={request.action}
      resource={request.resource}
      phase={phase}
      onDecision={decide}
    />
  );
}
```

[Типы, доступность и альтернативы](/agents/ru/components/tool-approval.json) · [Устанавливаемый пример](/r/ru/tool-approval-demo.json)
