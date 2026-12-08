# Chat Composer

Send a message from an existing page and keep the draft on failure.

Without onSend the form shows a local confirmation. Return a Promise from onSend to persist a message. The editor prevents duplicate sends while pending, clears the text on success and keeps it for retry on error. Supply value and onChange together for a controlled draft. This example expects your application to handle POST /api/messages.

## Install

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
