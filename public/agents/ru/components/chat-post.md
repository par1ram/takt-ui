# Chat Post

Показать сообщение в ленте или живой потоковый ответ ассистента.

Передайте post с автором, временем и текстом. Поля code и resource добавляют фрагмент кода и ссылку. Через children можно подставить действия или реакции. Для потокового ответа читайте фрагменты в приложении и обновляйте post.text с прежним post.id. Пример читает UTF-8 текст из GET /api/chat/replies/:id в вашем приложении.

## Установка

[MIT](/third-party-notices.md)

[shadcn registry item](/r/ru/chat-post.json)

## Пример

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

[Типы, доступность и альтернативы](/agents/ru/components/chat-post.json) · [Устанавливаемый пример](/r/ru/chat-post-demo.json)
