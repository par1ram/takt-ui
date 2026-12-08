# Chat Composer

Отправить сообщение из существующей страницы и сохранить черновик при ошибке.

Без onSend форма показывает локальное подтверждение. Для отправки верните Promise из onSend. Пока он выполняется, редактор блокирует повторную отправку. При успехе он очищает текст, при ошибке сохраняет его для повтора. В управляемом режиме передайте value и onChange вместе. Пример ожидает POST /api/messages в вашем приложении.

## Установка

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
