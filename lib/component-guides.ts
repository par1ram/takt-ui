import type { Entry } from "./catalog";

type Guide = {
  behavior: string;
  a11y?: string;
  motion?: string;
  related?: Entry["slug"][];
  example?: string;
};

const guides: Record<Entry["slug"], Guide> = {
  "chat-composer": {
    behavior: "Для локального подтверждения достаточно формы без onSend. Для отправки верните Promise из onSend. При успехе очищается только отправленная версия черновика, при ошибке она сохраняется. Передавайте value и onChange вместе, а при смене диалога меняйте draftKey. Пример использует POST /api/messages в вашем приложении.",
    a11y: "С клавиатуры: Enter. В разметке: aria-invalid, role=\"status\".",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["message-thread", "course-messenger", "prompt-box"],
    example: `"use client";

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
}`,
  },
  "chat-post": {
    behavior: "Передайте post с автором, временем и текстом. Поля code и resource добавляют фрагмент кода и ссылку. Через children можно подставить действия или реакции. Для потокового ответа читайте фрагменты в приложении и обновляйте post.text с прежним post.id. Пример читает UTF-8 текст из GET /api/chat/replies/:id в вашем приложении.",
    a11y: "Отдельного обработчика клавиш в компоненте нет.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["streaming-reply", "message-reactions", "message-thread"],
    example: `"use client";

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
}`,
  },
  "message-thread": {
    behavior: "Без parent используется демо. Новый parent.id открывает пустую локальную ветку. При внешних replies без onReply доступно только чтение. Синхронный onReply добавляет запись сразу. Асинхронный обработчик подтверждает запись при выполнении Promise и отклоняет его при ошибке. Если лента обновится позже, верните { id } сохранённого ответа. До появления этого id повторная отправка заблокирована. Передайте draft и onDraftChange для хранения черновика ветки.",
    a11y: "Отдельного обработчика клавиш в компоненте нет.",
    motion: "Компонент не читает prefers-reduced-motion, жест выполняется и при этой настройке.",
    example: `"use client";

import { useState } from "react";
import { MessageThread, ownPost, type ChatPost } from "@/components/ui/message-thread";

const parent = { id: "review", author: "Sam", initials: "S", time: "09:00", text: "PR #24" };

export default function DelayedFeed() {
  const [replies, setReplies] = useState<ChatPost[]>([]);
  return (
    <MessageThread parent={parent} replies={replies} onReply={async (text) => {
      const saved = ownPost(text);
      // Simulate a feed update after the write has been acknowledged.
      setTimeout(() => setReplies((posts) => [...posts, saved]), 800);
      return { id: saved.id };
    }} />
  );
}`,
    related: ["chat-post", "chat-composer", "course-messenger"],
  },
  "course-messenger": {
    behavior: "initialMessages задаёт локальную ленту. Внешний список messages без onSend доступен только для чтения. Для записи сохраните сообщение в onSend(channelId, text, parentId?), обновите messages и отклоните Promise при ошибке. Реакции управляются через onToggleReaction.",
    a11y: "С клавиатуры: Escape.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["channel-list", "chat-post", "chat-composer", "message-reactions", "message-thread"],
  },
  "command-search": {
    behavior: "onSearch получает строку запроса. Маршрут и результаты поиска определяет приложение. Если приложение уже обрабатывает Ctrl/⌘+K, передайте shortcut={false}.",
    a11y: "С клавиатуры: ArrowUp, Enter, Escape. В разметке: aria-expanded.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["command-palette", "springy-input"],
  },
  "command-palette": {
    behavior: "Передайте названия действий в commands. onExecute получает выбранное название после подтверждения. Список фильтруется внутри диалога.",
    a11y: "С клавиатуры: ArrowUp, ArrowDown, Enter. В разметке: aria-expanded, aria-live, role=\"listbox\".",
    motion: "Компонент не читает prefers-reduced-motion, жест выполняется и при этой настройке.",
    related: ["command-search", "command-button"],
  },
  "receipt-printer": {
    behavior: "По умолчанию работает демо. Пока обработчик загружается, используйте mode=\"loading\". Для mode=\"live\" нужны order и onPay. Передайте order.amount в основных единицах валюты. Возвращайте { orderId } после подтверждения на сервере. При ошибке отклоните Promise. Повторная печать использует сохранённый чек этого заказа.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: role=\"status\", role=\"alert\".",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["card-field"],
  },
  "card-field": {
    behavior: "В режиме demo onChange получает тестовые цифры. Для mode=\"payment\" разместите компонент внутри настроенного Stripe Elements на HTTPS и используйте onCompleteChange для состояния заполнения.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed, aria-live, role=\"status\", role=\"alert\".",
    motion: "Компонент не читает prefers-reduced-motion, жест выполняется и при этой настройке.",
    related: ["receipt-printer"],
  },
  "latency-chart": {
    behavior: "Передайте samples в хронологическом порядке. null означает отсутствие замера, а 0 отображается как измеренное значение. Дробный index перемещает маркер между точками. Подпись и время относятся к ближайшему замеру.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed, role=\"status\".",
    motion: "Подсветка переезжает трансформацией и не двигает раскладку. При prefers-reduced-motion переход убирается, действие остаётся.",
    related: ["conversion-funnel", "cohort-retention"],
  },
  "conversion-funnel": {
    behavior: "Порядок stages задаёт последовательность воронки. Каждый count — число участников этапа.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed, aria-live.",
    motion: "Подсветка переезжает трансформацией и не двигает раскладку. При prefers-reduced-motion переход убирается, действие остаётся.",
    related: ["cohort-retention", "latency-chart"],
  },
  "cohort-retention": {
    behavior: "size задаёт размер когорты. В retained передайте число вернувшихся по каждому периоду. null обозначает будущий или неизмеренный период.",
    a11y: "С клавиатуры: ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home, End. В разметке: aria-pressed.",
    motion: "Подсветка переезжает трансформацией и не двигает раскладку. При prefers-reduced-motion переход убирается, действие остаётся.",
    related: ["conversion-funnel", "latency-chart"],
  },
  "invite-people": {
    behavior: "Передайте участников в members. Новый список заменяет людей, добавленных в форме. onInvite получает нормализованный email. При отклонении Promise форма сохраняет адрес для повторной попытки.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed, role=\"status\".",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "focus-mode": {
    behavior: "minutes задаёт продолжительность сессии. Синхронизируйте внешние уведомления через onChange, который сообщает о включении и завершении режима.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "swipe-deck": {
    behavior: "Передайте cards в порядке показа. onSwipe получает саму карточку и направление left или right. index и onIndexChange управляют верхней карточкой. Пустой список показывает «Колода пуста».",
    a11y: "ArrowRight оставляет карточку, ArrowLeft и клик пропускают её, как свайп влево. Назад — отдельная кнопка. Пустая колода объявляется как статус.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "glass-player": {
    behavior: "src задаёт аудиофайл, cover — обложку. playing, time, loop и muted вместе с onPlayingChange, onTimeChange, onLoopChange и onMutedChange отдают воспроизведение странице.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed, role=\"status\".",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "stat-card": {
    behavior: "Передайте две серии чисел в daily и weekly. period и onPeriodChange держат день или неделю, index и onIndexChange — выбранную точку. Пустая серия объявляет «Нет данных».",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed.",
    motion: "Жест ведёт пружина. При prefers-reduced-motion переход убирается, действие остаётся.",
    related: ["latency-chart"],
  },
  "magnetic-button": {
    behavior: "children задаёт подпись кнопки. Передайте действие в onClick из клиентского компонента.",
    a11y: "Отдельного обработчика клавиш в компоненте нет.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "plan-switch": {
    behavior: "options и prices должны быть одной длины и связаны по индексу: иначе цена не показывается. currency задаёт обозначение валюты, по умолчанию ₽. value и onChange держат выбранный период. Пустой список объявляет «Периодов нет».",
    a11y: "Период выбирается кнопками группы «Период оплаты». Выбранная кнопка отмечена aria-pressed. Сумма объявляется в области aria-live.",
    motion: "Подложка периода едет через transform, сумма появляется снизу. При reduced motion подложка и сумма встают на место без перехода.",
  },
  "wave-slider": {
    behavior: "Уровень задаётся числом от 0 до 100. Используйте defaultValue для начального значения или value вместе с onValueChange для внешнего управления.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed.",
    motion: "Компонент не читает prefers-reduced-motion, жест выполняется и при этой настройке.",
    related: ["jelly-slider", "detent-dial"],
  },
  "flip-counter": {
    behavior: "min и max ограничивают счётчик. defaultValue задаёт начальное число, а onValueChange передаёт следующее значение.",
    a11y: "С клавиатуры: ArrowUp, ArrowDown. В разметке: aria-live.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "hold-button": {
    behavior: "duration и resetAfter задаются в миллисекундах. Привяжите действие к onConfirm, который срабатывает после завершённого удержания.",
    a11y: "С клавиатуры: Enter, Space. В разметке: role=\"progressbar\".",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["slide-to-confirm", "hold-to-publish"],
  },
  "spring-dock": {
    behavior: "Для каждого пункта передайте label и компонент иконки Lucide. onChange возвращает индекс пункта. Собирайте список иконок в клиентском компоненте.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed.",
    motion: "Подсветка переезжает трансформацией и не двигает раскладку. При prefers-reduced-motion переход убирается, действие остаётся.",
    related: ["rubber-dock"],
  },
  "file-drop": {
    behavior: "onFiles получает текущий список объектов File. Загрузку в хранилище выполняет приложение.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["signature-pad"],
  },
  "rolling-text": {
    behavior: "Передайте непустой массив words в порядке смены надписей. При пустом массиве компонент ничего не отображает.",
    a11y: "С клавиатуры: ArrowLeft, ArrowRight.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["dynamic-text", "goo-morph"],
  },
  "spring-switch": {
    behavior: "Для локального переключателя задайте defaultChecked. Для настройки, которой владеет приложение, передайте checked и обновляйте его через onCheckedChange.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["bell-button"],
  },
  "bloom-menu": {
    behavior: "actions содержит пары label и icon. Для запуска действия сопоставьте полученную в onSelect подпись с обработчиком приложения.",
    a11y: "С клавиатуры: ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Escape, Home, End, Tab. В разметке: aria-expanded, aria-live.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "morph-tooltip": {
    behavior: "onAction получает bookmark, favorite или pin. onClick вызывается только для bookmark, если onAction не передан.",
    a11y: "С клавиатуры: Escape. В разметке: aria-pressed.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "command-button": {
    behavior: "Задайте текст в label и передайте действие в onExecute. Если обработчик возвращает Promise, счётчик и галочка появляются после успешного завершения.",
    a11y: "С клавиатуры: Enter. В разметке: role=\"dialog\".",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["command-palette"],
  },
  "loading-success": {
    behavior: "Верните Promise из onRun. Компонент показывает ожидание, успех или возможность повтора по результату операции.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-live.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "copy-button": {
    behavior: "В text передайте точную строку для буфера обмена. Компонент сам запрашивает запись и сообщает о её результате.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-live.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "like-burst": {
    behavior: "likes задаёт базовое число отметок. onChange получает новый флаг liked для текущего пользователя.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "slide-to-confirm": {
    behavior: "Отпустите бегунок в конце шкалы или нажмите «Подтвердить без жеста», затем «Подтвердить». Отпускание вне зоны или «Отмена» прерывает подтверждение. onConfirm может вернуть Promise. Успех отображается после его завершения, а при ошибке бегунок возвращается и доступна повторная попытка.",
    a11y: "Для подтверждения подходят щелчки или касания. С клавиатуры: стрелки и End на шкале, Enter или Space на кнопках, Escape для отмены. Компонент объявляет статус и ошибку.",
    motion: "Заливка идёт через scaleX, бегунок через transform. Жест выполняется и при reduced motion.",
    related: ["hold-button", "hold-to-publish"],
  },
  "cart-button": {
    behavior: "onAdd вызывается при увеличении количества, а onQuantityChange получает новое общее количество. Используйте второй обработчик для синхронизации корзины.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "undo-button": {
    behavior: "Используйте onChange для обновления видимости записи. Значение true означает удаление, false — восстановление.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: role=\"status\".",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "bell-button": {
    behavior: "value и defaultValue держат включённые оповещения. onChange передаёт новое логическое состояние подписки. Сохранение настройки между сессиями выполняет приложение.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["spring-switch"],
  },
  "unlock-face-id": {
    behavior: "Без status компонент моделирует сканирование. Для подключения своего механизма проверки запускайте его в onScan и передавайте фактическое состояние в status.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: role=\"status\".",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["otp-code"],
  },
  "spring-dropdown": {
    behavior: "options содержит строки для показа. onSelect получает выбранную строку.",
    a11y: "С клавиатуры: Escape. В разметке: aria-pressed, aria-expanded.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "morph-island": {
    behavior: "title задаёт подпись звонка. index и onIndexChange держат состояние острова. onCall получает логический результат принятия или отклонения.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed.",
    motion: "Жест ведёт пружина. При prefers-reduced-motion переход убирается, действие остаётся.",
  },
  "tab-pill": {
    behavior: "options и panels связаны по индексу. onChange получает индекс активной вкладки, начиная с нуля.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет.",
    motion: "Подсветка переезжает трансформацией и не двигает раскладку. При prefers-reduced-motion переход убирается, действие остаётся.",
    related: ["swipe-tabs", "segmented-control"],
  },
  "segmented-control": {
    behavior: "Передайте варианты в options. onChange сообщает индекс, по которому приложение может переключить набор данных или режим.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed.",
    motion: "Подсветка переезжает трансформацией и не двигает раскладку. При prefers-reduced-motion переход убирается, действие остаётся.",
    related: ["swipe-tabs", "tab-pill"],
  },
  "rubber-dock": {
    behavior: "items задаёт подписи и иконки панели. value держит выбранный индекс, onSelect сообщает его.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed.",
    motion: "Подложка едет через transform. При reduced motion переход отключается, выбор остаётся.",
    related: ["spring-dock"],
  },
  "dynamic-menu": {
    behavior: "Передайте форматы в formats и подключите экспорт через onChoose. Обработчик получает название формата.",
    a11y: "С клавиатуры: Escape. В разметке: aria-expanded.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "sidebar-collapse": {
    behavior: "sections задаёт разделы и их файлы. open и onOpenChange держат панель, index и onIndexChange — выбранный раздел. onSelect получает тот же индекс. Пустой раздел показывает «Нет файлов».",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed, aria-expanded.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "pagination-dots": {
    behavior: "pages задаёт число страниц. value — индекс с нуля, которым владеет приложение, поэтому внешний свайп двигает точки. Без value индекс хранится внутри. onChange получает выбранный индекс.",
    a11y: "Точки — кнопки «Страница N», текущая отмечена aria-current. Стрелки влево и вправо, Home и End меняют страницу. Неактивная точка рисуется цветом foreground без прозрачности, чтобы контраст к карточке оставался не ниже 3:1.",
    motion: "Активная точка растягивается через scaleX. При reduced motion масштаб сменяется сразу.",
  },
  "step-progress": {
    behavior: "Порядок steps определяет последовательность. onChange сообщает индекс шага, который можно связать с содержимым формы. Пустой список объявляет «Шагов нет».",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-current, role=\"status\".",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["agent-steps"],
  },
  "toolbar": {
    behavior: "text задаёт текст для предпросмотра. onChange возвращает список включённых стилей.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "morph-popover": {
    behavior: "onSubmit получает текст и может вернуть Promise. При ошибке отправки отклоните Promise, чтобы форма показала состояние повтора.",
    a11y: "Видимая подпись «Текст отзыва» называет поле. Клик снаружи закрывает панель и возвращает фокус на кнопку. С клавиатуры: Enter, Escape.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "letter-limit": {
    behavior: "limit задаёт максимальную длину. onChange получает уже ограниченный текст, который можно сохранить как значение поля.",
    a11y: "Отдельного обработчика клавиш в компоненте нет.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "springy-input": {
    behavior: "onChange вызывается при редактировании. Для запуска поиска передайте onSubmit, который получает запрос с удалёнными крайними пробелами.",
    a11y: "Видимая подпись «Поиск» называет поле. Подсказка в placeholder остаётся примером и не заменяет подпись.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["command-search"],
  },
  "otp-code": {
    behavior: "length задаёт число цифр. value и onChange хранят код, onComplete один раз получает полную строку и сохраняет начальные нули. Зелёная рамка только при verified. disabled блокирует ввод. invalid или текст error показывают ошибку, проверку выполняет приложение.",
    a11y: "Одно поле «Одноразовый код». Подсветка каретки обновляется и при вводе, и при выделении. При ошибке у поля aria-invalid, текст error связан с ним и объявляется как alert.",
    motion: "Появление цифры — сдвиг и проявление. При reduced motion цифра и рамка меняются без анимации.",
    related: ["unlock-face-id"],
  },
  "star-rating": {
    behavior: "value и onChange хранят оценку от 0 до 5. Повторный выбор той же звезды возвращает 0. Число вне диапазона показывается как 0 или 5.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "tag-input": {
    behavior: "initial задаёт начальный набор тегов. onChange получает полный обновлённый массив после редактирования.",
    a11y: "С клавиатуры: Backspace. В разметке: role=\"status\".",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "password-strength": {
    behavior: "Без value поле хранит пароль само, defaultValue задаёт старт. С value паролем владеет приложение. onChange получает текст и оценку от 0 до 4. Каждое правило — одна запись со своей проверкой.",
    a11y: "Поле называется «Пароль». Оставшиеся правила читаются в подсказке aria-describedby и обновляются в живой области.",
    motion: "Полосы меняют цвет. При reduced motion цвет сменяется сразу.",
  },
  "checkbox-list": {
    behavior: "items содержит подписи вариантов. onChange сообщает весь список выбранных значений.",
    a11y: "Отдельного обработчика клавиш в компоненте нет.",
    motion: "Компонент не читает prefers-reduced-motion, жест выполняется и при этой настройке.",
    related: ["task-list"],
  },
  "jelly-slider": {
    behavior: "label задаёт доступное имя. onChange получает числовое значение при перемещении бегунка.",
    a11y: "Отдельного обработчика клавиш в компоненте нет.",
    motion: "Шкала идёт через scaleX, бегунок через transform. При reduced motion пружина бегунка не включается.",
    related: ["wave-slider", "detent-dial"],
  },
  "detent-dial": {
    behavior: "Диск выбирает значение от 0 до 10. Используйте onChange для преобразования позиции в единицы приложения.",
    a11y: "Отдельного обработчика клавиш в компоненте нет.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["jelly-slider", "wave-slider"],
  },
  "exposure-slider": {
    behavior: "Передайте собственную фотографию в image. onChange сообщает поправку экспозиции от −2 до +2.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed.",
    motion: "Компонент не читает prefers-reduced-motion, жест выполняется и при этой настройке.",
  },
  "wheel-picker": {
    behavior: "Передайте варианты в items. value и onChange держат выбранную строку. Пустой список оставляет фокус и объявляет «Вариантов нет».",
    a11y: "С клавиатуры: ArrowUp, ArrowDown, Home, End. В разметке: aria-pressed.",
    motion: "Компонент не читает prefers-reduced-motion, жест выполняется и при этой настройке.",
  },
  "scrubber": {
    behavior: "frames задаёт максимальную позицию. onChange получает целое число от 0 до frames включительно.",
    a11y: "Отдельного обработчика клавиш в компоненте нет.",
    motion: "Компонент не читает prefers-reduced-motion, жест выполняется и при этой настройке.",
  },
  "signature-pad": {
    behavior: "value и onValueChange управляют текстом подписи. onSave получает PNG в виде data URL и может вернуть отклонённый Promise. disabled блокирует холст и кнопки.",
    a11y: "Холст фокусируется с клавиатуры. Ошибка сохранения объявляется в alert. Кнопки отвечают на Enter и Space.",
    motion: "Компонент не читает prefers-reduced-motion, жест выполняется и при этой настройке.",
    related: ["file-drop"],
  },
  "parallax-ticket": {
    behavior: "title, date и cover задают надпись, дату и адрес обложки. Оборот хранит сам билет. cover передаётся в src изображения и не собирается в строку url(\"…\").",
    a11y: "Кнопка с aria-pressed показывает, открыт ли оборот. Имя складывается из видимых названия и даты.",
    motion: "Наклон следует за указателем, кадр обложки сдвигается. При reduced motion наклон и поворот значка выключены, кадр сменяется сразу.",
  },
  "glass-lens": {
    behavior: "Укажите URL изображения в image. Линза использует то же изображение, а label подписывает управление.",
    a11y: "С клавиатуры: Enter, Space. В разметке: aria-pressed.",
    motion: "Компонент не читает prefers-reduced-motion, жест выполняется и при этой настройке.",
  },
  "pull-refresh": {
    behavior: "Верните Promise из onRefresh и обновите данные приложения внутри обработчика. Отклонение переводит управление в состояние ошибки.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "expand-card": {
    behavior: "Для одной карточки передайте title, body и cover. Для нескольких используйте items. open и onOpenChange держат номер открытой карточки, null закрывает все. Пустой список объявляет «Карточек нет».",
    a11y: "С клавиатуры: Escape. В разметке: aria-expanded.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "fan-cards": {
    behavior: "cards содержит подписи карточек в порядке показа. Раскрытием веера управляет сам компонент.",
    a11y: "С клавиатуры: ArrowLeft, ArrowRight, ArrowUp, ArrowDown, Home, End. В разметке: aria-expanded, aria-current.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "profile-card": {
    behavior: "followers — число подписчиков без этой подписки; включённая подписка прибавляет одного. following отдаёт подписку приложению, defaultFollowing задаёт только локальный старт. onFollow получает следующее значение. avatar подменяет портрет. Кнопка «Сообщение» открывает черновик, onMessage получает имя и текст после отправки.",
    a11y: "Шапка — кнопка с aria-expanded. Подписка — кнопка с aria-pressed. Счётчик для чтения — отдельная строка. Черновик отправляется кнопкой «Отправить» или Enter.",
    motion: "Счётчик и подпись кнопки сдвигаются, портрет кратко увеличивается. Ширина кнопок не анимируется: они стоят в сетке. При reduced motion счётчик, подпись и портрет меняются сразу.",
  },
  "boarding-pass": {
    behavior: "Передайте готовые для показа обозначения аэропортов, рейса, места и выхода. boarding содержит отображаемое время посадки.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-expanded.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "notification-stack": {
    behavior: "Если передан notifications, видимость равна этому массиву: onDismiss получает id, карточка остаётся, пока приложение не уберёт id, и снова видна, если id возвращается. Без notifications стопка сама скрывает id, пока он есть в источнике, и показывает его снова, когда id уходил и вернулся. Если onDismiss возвращает Promise, локальная карточка остаётся до resolve, а отказ пишет «Не удалось скрыть».",
    a11y: "Список называется «Уведомления». Кнопка «Скрыть», а также Delete и Backspace, запрашивают скрытие карточки в фокусе. «Показать все» раскрывает стопку.",
    motion: "Карточки раскладываются пружиной и уезжают в сторону. Высота списка меняется сразу. При reduced motion позиция и скрытие происходят без сдвига.",
  },
  "page-flip": {
    behavior: "pages задаёт страницы по порядку. index и onIndexChange отдают номер наружу. Пока лист переворачивается, очередь держит не больше одного следующего шага. Пустой список объявляет «Страниц нет».",
    a11y: "Имя кнопки включает номер, название страницы, видимый счётчик и надпись оборота. Клик листает вперёд, стрелки влево и вправо — в обе стороны. Живая область объявляет только номер и название.",
    motion: "Лист поворачивается вокруг корешка. При reduced motion страница сменяется сразу, без анимации и без очереди.",
  },
  "stack-panel": {
    behavior: "Для плоского меню передайте items и renderPanel. Для вложенных переходов задайте карту pages и начальный ключ root.",
    a11y: "С клавиатуры: Escape. В разметке: aria-pressed.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "weight-wave": {
    behavior: "text задаёт строку для анимации букв. Новая строка сбрасывает выбранную букву. Пустая строка оставляет кнопку и объявляет «Текста нет».",
    a11y: "С клавиатуры: ArrowLeft, ArrowRight.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "goo-morph": {
    behavior: "words задаёт последовательность слов для перехода по нажатию. index и onIndexChange держат номер слова. Пустой список объявляет «Надписей нет».",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-live.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["rolling-text", "dynamic-text"],
  },
  "scramble-text": {
    behavior: "Передайте в text итоговую строку. revealed показывает её сразу, onReveal вызывается когда расшифровка закончилась.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет.",
    motion: "Компонент не читает prefers-reduced-motion, жест выполняется и при этой настройке.",
  },
  "read-along": {
    behavior: "Передайте текст целиком. interval задаёт задержку между словами в миллисекундах, минимум 120. index и onIndexChange держат номер слова. Пустой текст объявляет «Текста нет».",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-current.",
    motion: "Подсветка едет через layoutId. При prefers-reduced-motion переход убирается, действие остаётся.",
  },
  "roll-links": {
    behavior: "href задаёт реальный адрес перехода, а label используется для обеих визуальных версий подписи.",
    a11y: "Отдельного обработчика клавиш в компоненте нет.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "marker-text": {
    behavior: "Передайте выделяемую фразу в text. Компонент сам переключает её выделение.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "dynamic-text": {
    behavior: "prefix остаётся постоянным. words задаёт варианты второй части надписи, которые сменяются при нажатии.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["rolling-text", "goo-morph"],
  },
  "typewriter": {
    behavior: "text задаёт строку, а interval — темп печати в миллисекундах.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "music-toggle": {
    behavior: "pressed отдаёт состояние приложению: клик вызывает onChange и не меняет pressed, пока приложение не передаст его снова. defaultOn задаёт только локальный старт. onChange получает следующее логическое значение.",
    a11y: "Кнопка с aria-pressed. Имя складывается из «Музыка» и «Включена» или «Выключена».",
    motion: "Столбики стоят на полной высоте и сжимаются через scaleY. Длительности пульсации 520, 610, 700 и 790 мс. При reduced motion пульсации нет.",
  },
  "prompt-box": {
    behavior: "Передайте подсказки в suggestions. Возвращайте Promise из onSend(text, signal). Для отдельного черновика смените draftKey. При смене черновика или отмене сигнал прерывает запрос.",
    a11y: "Enter отправляет запрос. Shift + Enter добавляет строку. Escape отменяет отправку и возвращает фокус в поле.",
    motion: "Состояния меняются без анимации.",
    related: ["chat-composer"],
  },
  "streaming-reply": {
    behavior: "Передайте готовый текст в text для воспроизведения по словам. Изменение text сбрасывает воспроизведение. Чтобы показывать ответ по мере прихода фрагментов от сервера, обновляйте post.text в ChatPostBody.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-live.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["chat-post"],
  },
  "ghost-suggestion": {
    behavior: "Передайте словарь автодополнения в options. value и onChange держат текст поля при вводе или принятии подсказки.",
    a11y: "С клавиатуры: ArrowRight, Escape, Tab.",
    motion: "Компонент не читает prefers-reduced-motion, жест выполняется и при этой настройке.",
  },
  "goo-thinking": {
    behavior: "label задаёт подпись ожидания, reply — текст ответа. Имя кнопки в ответе совпадает с видимой подписью и текстом ответа.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-expanded.",
    motion: "Ширина кнопки меняется сразу, без layout-анимации. При reduced motion фаза всё равно переключается.",
  },
  "siri-orb": {
    behavior: "Именованный экспорт — AssistantOrb. Для внешнего управления передайте state, нормализованную амплитуду звука в amplitude и showControls={false}.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed, role=\"status\".",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["voice-input"],
  },
  "agent-steps": {
    behavior: "steps задаёт порядок этапов. Подпишитесь на onStep, чтобы синхронизировать продвижение с другой частью экрана.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-current.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["step-progress"],
  },
  "tool-approval": {
    behavior: "Передайте action, resource и стабильный requestId. Смена ID сбрасывает локальную фазу и игнорирует ответ старого onDecision. Для серверного состояния передайте phase. onPhaseChange сообщает локальные переходы, а без него управляемая карточка скрывает «Сброс». В примере POST /api/tool-approvals/:id принимает выбор и возвращает подтверждённое сервером поле allowed. Приложение проверяет полномочия и выполняет операцию.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: role=\"status\".",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    example: `"use client";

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
}`,
  },
  "thinking-text": {
    behavior: "Передайте статус в label и показывайте компонент, пока операция выполняется.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "task-list": {
    behavior: "tasks принимает строки или объекты { id, label }. onChange передаёт id завершённых задач. У строки id равен её индексу. value и defaultValue принимают те же id. Новый список сбрасывает локальные отметки. Пустой список объявляет «Задач нет».",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["checkbox-list"],
  },
  "voice-input": {
    behavior: "Запись запрашивает разрешение на микрофон. value передаёт уже сохранённую запись. После остановки onRecord получает Blob, а без value запись остаётся в компоненте.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: role=\"status\".",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["siri-orb"],
  },
  "hold-to-publish": {
    behavior: "duration задаёт длительность удержания в миллисекундах. onPublish вызывается по завершении удержания. После успеха на кнопке виден текст «Опубликовано».",
    a11y: "С клавиатуры: Enter, Space. В разметке: role=\"progressbar\".",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["hold-button", "slide-to-confirm"],
  },
  "swipe-tabs": {
    behavior: "У каждого элемента есть стабильный id, title и content. Используйте defaultValue для начальной вкладки или value и onChange для управления извне.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["tab-pill", "segmented-control"],
  },
  "lesson-outline": {
    behavior: "Укажите currentId и список уроков с id. onResume получает идентификатор урока для открытия в приложении.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-current, role=\"status\".",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "code-exercise": {
    behavior: "Используйте отдельный draftKey на урок. При смене урока, исходника или тестов компонент отменяет запуск и очищает результаты. onExecute получает исходник, тесты, AbortSignal и onRunning. Верните boolean для каждого теста в исходном порядке. Встроенный исполнитель требует Web Worker.",
    a11y: "С клавиатуры: Escape, Tab. В разметке: aria-pressed.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["run-console", "test-results", "ask-tutor"],
  },
  "run-console": {
    behavior: "Для внешнего исполнителя передайте state с phase, output и duration в миллисекундах. Подключите остановку через onStop и переход к ошибке через onErrorLocation.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: role=\"status\".",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["code-exercise", "test-results", "ask-tutor"],
  },
  "test-results": {
    behavior: "Каждая запись results содержит input, expected и actual. value и onChange держат выбранный ряд. Новый results сбрасывает локальный выбор. onAsk получает выбранный тест и кнопку, к которой можно вернуть фокус.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["code-exercise", "run-console", "ask-tutor"],
  },
  "ask-tutor": {
    behavior: "onAsk получает вопрос, оставшиеся источники из context и AbortSignal. После отмены ответ не записывается. Новый context снова показывает все источники. Без обработчика отображается демонстрационный ответ.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed, aria-live.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["code-exercise", "run-console", "test-results", "lesson-citation"],
  },
  "lesson-citation": {
    behavior: "Передайте название, позицию источника, цитату и ссылку. Используйте onReturn для возврата к нужному месту в приложении.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-expanded.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["ask-tutor"],
  },
  "predict-output": {
    behavior: "Выбор хранит компонент. Смена answer или options сбрасывает выбор и сверку. onAnswer получает выбранную строку в момент сверки. explanation объясняет результат.",
    a11y: "Варианты — кнопки с aria-pressed. После сверки фокус переходит на результат. «Ещё раз» очищает выбор.",
    motion: "Результат появляется снизу. При reduced motion он показывается сразу.",
  },
  "execution-trace": {
    behavior: "code содержит строки программы. В каждом шаге line нумеруется с единицы, а variables задаёт значения для этого шага. step и onStep держат номер шага. Новая трасса сбрасывает локальный шаг. Пустой steps объявляет «Шагов нет».",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-current, aria-live.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "hint-ladder": {
    behavior: "Передайте подсказки от общей к конкретной. onReveal получает индекс только что открытой подсказки, начиная с нуля.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-live.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
  },
  "channel-list": {
    behavior: "Укажите стабильный id для каждого канала. Передайте value и обновляйте его через onSelect, чтобы связать навигацию с отображаемой перепиской.",
    a11y: "Имя кнопки совпадает с названием диалога. Тема показана рядом и не входит в имя. В разметке: aria-current.",
    motion: "Подсветка переезжает трансформацией и не двигает раскладку. При prefers-reduced-motion переход убирается, действие остаётся.",
    related: ["course-messenger"],
  },
  "message-reactions": {
    example: `"use client";

import { useState } from "react";
import { MessageReactions, toggleReaction } from "@/components/ui/message-reactions";

export default function Reactions() {
  const [reactions, setReactions] = useState([
    { emoji: "👏", label: "Bravo", count: 2, mine: false },
  ]);

  return (
    <MessageReactions
      reactions={reactions}
      onToggle={emoji => setReactions(current => toggleReaction(current, emoji))}
    />
  );
}`,
    behavior: "При переданном reactions список управляется приложением. onToggle получает emoji, а экспорт toggleReaction вычисляет новый массив для обновления состояния. Пустой список объявляет «Реакций нет».",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["chat-post"],
  },
  "issue-board": {
    behavior: "Передайте defaultIssues для локальной доски. Для синхронизации с таблицей передайте обеим один массив issues и один onIssuesChange. У каждой задачи должен быть стабильный id.",
    a11y: "С клавиатуры: Escape. В разметке: aria-pressed, aria-expanded.",
    motion: "Подсветка переезжает трансформацией и не двигает раскладку. При prefers-reduced-motion переход убирается, действие остаётся.",
    related: ["issue-table", "cycle-planner"],
  },
  "issue-table": {
    behavior: "При внешнем управлении onIssuesChange получает обновления как полный массив TrackerIssue. Передайте обновлённые issues таблице и связанным представлениям.",
    a11y: "С клавиатуры: Enter, Escape.",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["issue-board", "cycle-planner"],
  },
  "cycle-planner": {
    behavior: "cycleId связывает задачи с циклом, а capacity задаёт ёмкость в баллах. Передайте общие issues и onIssuesChange для синхронизации с доской.",
    a11y: "Кнопка отвечает на Enter и Space, отдельных стрелок в коде нет. В разметке: aria-pressed, role=\"status\".",
    motion: "Компонент читает prefers-reduced-motion и при включённой настройке сокращает переход. Действие остаётся.",
    related: ["issue-table", "issue-board"],
  },
};

export function guideFor(slug: Entry["slug"]) {
  return guides[slug];
}

export function usageExample(entry: Pick<Entry, "slug" | "symbol"> & { usage: string }) {
  const guide = guideFor(entry.slug);
  if (guide.example) return guide.example;
  const interactive = entry.usage.includes("=>") || /\bon[A-Z]\w*=/.test(entry.usage);
  return (interactive ? '"use client";\n\n' : "") +
    `import { ${entry.symbol} } from "@/components/ui/${entry.slug}";\n\nexport default function Example() {\n  return ${entry.usage};\n}`;
}
