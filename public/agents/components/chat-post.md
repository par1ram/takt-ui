# Chat Post

Render a chat message or a live streamed assistant reply.

Pass post with the author, time, and text. code and resource add a snippet and a link. Use children for actions or reactions. For a live reply, read chunks in your app and update post.text with the same post.id. The example reads UTF-8 text from your app’s GET /api/chat/replies/:id endpoint.

## Install

[MIT](/third-party-notices.md)

[shadcn registry item](/r/chat-post.json)

## Example

```tsx
"use client";

import { useEffect, useState } from "react";
import { ChatPostBody } from "@/components/ui/chat-post";

type Reply = { id: string; time: string };

export default function AssistantMessage({ reply }: { reply: Reply }) {
  return <StreamedMessage key={reply.id} reply={reply} />;
}

function StreamedMessage({ reply }: { reply: Reply }) {
  const [text, setText] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function readReply() {
      try {
        const response = await fetch("/api/chat/replies/" + encodeURIComponent(reply.id), { signal });
        if (!response.ok || !response.body) throw new Error("Missing reply stream");
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        try {
          while (!signal.aborted) {
            const { value, done } = await reader.read();
            if (done || signal.aborted) break;
            setText((current) => current + value);
          }
        } finally {
          reader.releaseLock();
        }
      } catch {
        if (!signal.aborted) setFailed(true);
      }
    }

    void readReply();
    return () => controller.abort();
  }, [reply.id]);

  return (
    <>
      <ChatPostBody post={{ ...reply, author: "Assistant", initials: "A", text }} />
      {failed ? <p role="status">Could not finish loading the reply.</p> : null}
    </>
  );
}
```

[Types, accessibility and alternatives](/agents/components/chat-post.json) · [Installable example](/r/chat-post-demo.json)
