// Ported from Kokonut UI (https://kokonutui.com/docs/inputs/card-field).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";

import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Check, CreditCard, LockKeyhole, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

const HostedPaymentElement = lazy(() =>
  import("@stripe/react-stripe-js").then(({ PaymentElement }) => ({
    default: PaymentElement,
  })),
);
const subscribe = () => () => {};
const securePage = () =>
  window.isSecureContext && location.protocol === "https:";
const serverSnapshot = () => null;
const testCard = "4242424242424242";
type Props = { className?: string } & (
  | {
      mode?: "demo";
      value?: string;
      defaultValue?: string;
      onChange?: (testDigits: string) => void | Promise<void>;
    }
  | { mode: "payment"; onCompleteChange?: (complete: boolean) => void }
);

function isPromise(value: unknown): value is Promise<unknown> {
  if (typeof value !== "object" || value === null || !("then" in value)) return false;
  return typeof value.then === "function";
}

function PaymentAlert({ onRetry }: { onRetry: () => void }) {
  const retry = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    retry.current?.focus();
  }, []);
  return (
    <div role="alert" className="grid gap-2 text-sm">
      Не удалось загрузить платёжную форму.
      <button
        ref={retry}
        type="button"
        className="justify-self-start rounded-md border px-3 py-1"
        onClick={onRetry}
      >
        Повторить
      </button>
    </div>
  );
}

class PaymentBoundary extends Component<
  { children: ReactNode; onError: () => void; onRetry: () => void },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(): void {
    this.props.onError();
  }

  render() {
    if (this.state.failed) return <PaymentAlert onRetry={this.props.onRetry} />;
    return this.props.children;
  }
}

function HostedField({
  onCompleteChange,
}: {
  onCompleteChange?: (complete: boolean) => void;
}) {
  const secure = useSyncExternalStore<boolean | null>(
    subscribe,
    securePage,
    serverSnapshot,
  );
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  function fail() {
    onCompleteChange?.(false);
    setError(true);
  }
  function retry() {
    setError(false);
    setAttempt((current) => current + 1);
  }
  if (secure === null)
    return (
      <p role="status" className="text-sm">
        Загрузка платёжной формы…
      </p>
    );
  if (!secure)
    return (
      <p role="status" className="text-sm text-muted-foreground">
        Для ввода карты откройте страницу по HTTPS.
      </p>
    );
  if (error) return <PaymentAlert onRetry={retry} />;
  return (
    <PaymentBoundary onError={fail} onRetry={retry}>
      <Suspense
        fallback={
          <p role="status" className="text-sm">
            Загрузка платёжной формы…
          </p>
        }
      >
        <HostedPaymentElement
          key={attempt}
          onChange={(event) => {
            onCompleteChange?.(event.complete);
          }}
          onLoadError={fail}
        />
      </Suspense>
    </PaymentBoundary>
  );
}

export function CardField(props: Props) {
  const payment = props.mode === "payment";
  const valueProp = props.mode === "payment" ? undefined : props.value;
  const [internal, setInternal] = useState(() =>
    props.mode === "payment" ? "" : (props.defaultValue ?? ""),
  );
  const [pending, setPending] = useState(false);
  const value = valueProp ?? internal;
  const selected = value === testCard;
  async function commit(next: string) {
    if (props.mode === "payment" || pending) return;
    let result: void | Promise<unknown>;
    try {
      result = props.onChange?.(next);
    } catch {
      return;
    }
    if (isPromise(result)) {
      setPending(true);
      try {
        await result;
      } catch {
        return;
      } finally {
        setPending(false);
      }
    }
    if (props.value === undefined) setInternal(next);
  }
  return (
    <section
      className={cn(
        "grid w-full max-w-[290px] gap-4 rounded-2xl border bg-card p-4 text-card-foreground shadow-sm",
        payment ? "max-w-md" : undefined,
        props.className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <CreditCard size={17} />
          Способ оплаты
        </span>
        <span className="flex items-center gap-1 text-[11px] text-muted-foreground">
          {payment ? (
            <>
              <LockKeyhole size={12} />
              Stripe
            </>
          ) : (
            "Демо"
          )}
        </span>
      </div>
      {props.mode === "payment" ? (
        <HostedField onCompleteChange={props.onCompleteChange} />
      ) : (
        <>
          <div className="rounded-xl bg-muted/65 px-3 py-3">
            <div className="mb-1 text-[11px] text-muted-foreground">
              {selected ? "Visa · тестовая карта" : "Номер тестовой карты"}
            </div>
            <output
              aria-live="polite"
              className="font-mono text-base tracking-[.07em] tabular-nums"
            >
              <span>•••• •••• •••• </span>
              {selected ? "4242" : "••••"}
            </output>
          </div>
          <button
            type="button"
            aria-pressed={selected}
            aria-disabled={pending ? true : undefined}
            onClick={() => {
              void commit(selected ? "" : testCard);
            }}
            className="flex min-h-9 items-center justify-center gap-2 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground"
          >
            {selected ? <RotateCcw size={13} /> : <Check size={14} />}
            {selected ? "Сбросить" : "Подставить тестовую карту"}
          </button>
        </>
      )}
    </section>
  );
}
