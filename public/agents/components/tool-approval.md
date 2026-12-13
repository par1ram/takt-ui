# Tool Approval

An action approval with success, rejection, and an error.

Pass action, resource, and a stable requestId. Changing the ID resets local state and discards completion of the previous onDecision. Pass phase to display server state. onPhaseChange reports local transitions. Omitting it hides Reset when phase is external. The example posts the choice to /api/tool-approvals/:id and uses the server’s confirmed allowed field. The app checks permission and performs the operation.

## Install

[MIT](/third-party-notices.md)

[shadcn registry item](/r/tool-approval.json)

## Example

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

[Types, accessibility and alternatives](/agents/components/tool-approval.json) · [Installable example](/r/tool-approval-demo.json)
