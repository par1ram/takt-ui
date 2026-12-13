# Chat Composer

Send a message from an existing page and keep the draft on failure.

Without onSend the form confirms locally. Return a promise from onSend to submit. Success clears only the submitted draft revision. Failure keeps it for retry. Pass value with onChange and change draftKey when switching conversations. This example uses POST /api/messages in your app.

## Install

[MIT](/third-party-notices.md)

[shadcn registry item](/r/chat-composer.json)

## Example

```tsx
"use client";

import { useState } from "react";
import { ChatComposer } from "@/components/ui/chat-composer";

export default function TeamMessage() {
  const [draft, setDraft] = useState("");

  async function send(text: string) {
    const response = await fetch("/api/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    });
    if (!response.ok) throw new Error("HTTP " + response.status);
  }

  return <ChatComposer value={draft} onChange={setDraft} onSend={send} />;
}
```

[Types, accessibility and alternatives](/agents/components/chat-composer.json) · [Installable example](/r/chat-composer-demo.json)
