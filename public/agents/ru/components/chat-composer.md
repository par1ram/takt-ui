# Chat Composer

Отправить сообщение из существующей страницы и сохранить черновик при ошибке.

Для локального подтверждения достаточно формы без onSend. Для отправки верните Promise из onSend. При успехе очищается только отправленная версия черновика, при ошибке она сохраняется. Передавайте value и onChange вместе, а при смене диалога меняйте draftKey. Пример использует POST /api/messages в вашем приложении.

## Установка

[MIT](/third-party-notices.md)

[shadcn registry item](/r/ru/chat-composer.json)

## Пример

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

[Типы, доступность и альтернативы](/agents/ru/components/chat-composer.json) · [Устанавливаемый пример](/r/ru/chat-composer-demo.json)
