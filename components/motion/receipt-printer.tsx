"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
  Check,
  CreditCard,
  LoaderCircle,
  Printer,
  RotateCcw,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "@/lib/utils";

export type ReceiptOrder = {
  id?: string;
  description: string;
  amount: number;
  currency: string;
};
export type PaymentReceipt = { orderId: string };
const sample: ReceiptOrder = {
  description: "Takt Studio",
  amount: 24,
  currency: "EUR",
};
type PrintedReceipt = {
  mode: "demo" | "live";
  merchant: string;
  description: string;
  total: string;
  orderId: string;
};
type Phase = "idle" | "processing" | "printing" | "complete" | "error";
type Failure = "none" | "rejected" | "cancelled";

function formatAmount(order: ReceiptOrder, locale: string) {
  const amount = Number.isFinite(order.amount) ? order.amount : 0;
  const code = order.currency;
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: code,
    }).format(amount);
  } catch {
    return amount.toLocaleString(locale) + (code ? " " + code : "");
  }
}

function phaseStatus(phase: Phase, total: string): string {
  switch (phase) {
    case "idle":
      return "Оплатить " + total;
    case "processing":
      return "Обрабатываем заказ";
    case "printing":
      return "Печатаем чек";
    case "complete":
      return "Заказ оплачен";
    case "error":
      return "Повторить оплату";
    default: {
      const unreachable: never = phase;
      return unreachable;
    }
  }
}

function phaseLocked(phase: Phase): boolean {
  switch (phase) {
    case "processing":
    case "printing":
    case "complete":
      return true;
    case "idle":
    case "error":
      return false;
    default: {
      const unreachable: never = phase;
      return unreachable;
    }
  }
}

function phaseIcon(phase: Phase): ReactNode {
  switch (phase) {
    case "processing":
    case "printing":
      return (
        <span className="motion-safe:animate-spin">
          <LoaderCircle size={14} />
        </span>
      );
    case "complete":
      return (
        <Check size={14} className="text-emerald-700 dark:text-emerald-300" />
      );
    case "idle":
    case "error":
      return <CreditCard size={14} />;
    default: {
      const unreachable: never = phase;
      return unreachable;
    }
  }
}

function failureText(failure: Failure): string | null {
  switch (failure) {
    case "none":
      return null;
    case "rejected":
      return "Оплата не подтверждена";
    case "cancelled":
      return "Отмена";
    default: {
      const unreachable: never = failure;
      return unreachable;
    }
  }
}

type PrinterProps = {
  className?: string;
  merchant?: string;
  locale?: string;
  disabled?: boolean;
} & (
  | { mode?: "demo"; order?: ReceiptOrder; onPay?: never }
  | { mode: "loading"; order?: ReceiptOrder; onPay?: never }
  | {
      mode?: "live";
      order: ReceiptOrder;
      /** Resolve only after confirmation. The amount is in major currency units. */
      onPay: (
        order: ReceiptOrder,
        signal: AbortSignal,
      ) => Promise<PaymentReceipt>;
    }
);
export function ReceiptPrinter(props: PrinterProps) {
  const { order = sample, merchant = "Takt", locale = "ru-RU" } = props;
  // JavaScript hosts can attach the payment adapter after the first render.
  const mode = props.mode ?? (props.onPay ? "live" : "demo");
  const ready =
    mode === "demo"
      ? !props.onPay
      : mode === "live" && !!props.order && typeof props.onPay === "function";
  return (
    <PrinterView
      key={JSON.stringify([
        ready ? mode : "loading",
        merchant,
        order.id,
        order.description,
        order.amount,
        order.currency,
      ])}
      {...props}
      locale={locale}
      source={ready ? mode : "loading"}
    />
  );
}
function PrinterView({
  className,
  merchant = "Takt",
  locale = "ru-RU",
  order = sample,
  onPay,
  source,
  disabled = false,
}: PrinterProps & { source: "live" | "loading" | "demo" }) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [failure, setFailure] = useState<Failure>("none");
  const [receipt, setReceipt] = useState<PrintedReceipt | null>(null);
  const [print, setPrint] = useState(0);
  const pending = useRef(false);
  const flight = useRef(0);
  const abort = useRef<AbortController | null>(null);
  const demo = source === "demo";
  useEffect(
    () => () => {
      if (!abort.current) return;
      abort.current.abort();
      abort.current = null;
      pending.current = false;
      setFailure("cancelled");
      setPhase("error");
    },
    [],
  );
  const reduced = useReducedMotion() === true;
  const titleId = useId();
  const statusId = useId();
  const total = formatAmount(order, locale);
  // The demo simulates processing. Live checkout waits for the merchant's confirmation.
  useEffect(() => {
    if (phase !== "processing" || !receipt) return;
    const timer = setTimeout(
      () =>
        setPhase((current) =>
          current === "processing" ? "printing" : current,
        ),
      demo ? 1050 : 0,
    );
    return () => clearTimeout(timer);
  }, [phase, receipt, demo]);
  function cancel() {
    flight.current += 1;
    abort.current?.abort();
    abort.current = null;
    pending.current = false;
    setReceipt(null);
    setFailure("cancelled");
    setPhase("error");
  }
  async function pay() {
    if (
      source === "loading" ||
      disabled ||
      pending.current ||
      phase === "printing" ||
      phase === "processing"
    )
      return;
    if (receipt?.mode === source && phase === "complete") {
      setPrint((n) => n + 1);
      setPhase("printing");
      return;
    }
    const controller = new AbortController();
    const id = flight.current + 1;
    flight.current = id;
    abort.current = controller;
    pending.current = true;
    setFailure("none");
    setReceipt(null);
    setPhase("processing");
    try {
      const result = onPay
        ? await onPay({ ...order }, controller.signal)
        : { orderId: "DEMO-024" };
      if (flight.current !== id || controller.signal.aborted) return;
      if (!result.orderId?.trim()) throw new Error("Missing order ID");
      setReceipt({
        mode: source,
        merchant,
        description: order.description,
        total,
        orderId: result.orderId,
      });
    } catch {
      if (flight.current !== id || controller.signal.aborted) return;
      setFailure("rejected");
      setPhase("error");
    } finally {
      if (flight.current === id) {
        pending.current = false;
        abort.current = null;
      }
    }
  }
  const status =
    source === "loading" ? "Загрузка оплаты…" : phaseStatus(phase, total);
  const alert = failureText(failure);
  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        "relative isolate h-[274px] w-[254px] max-w-full",
        className,
      )}
    >
      <div className="relative z-10 rounded-[19px] border border-[#bcbfbb] bg-[linear-gradient(158deg,#e4e5e1,#c4c7c2)] px-3 pb-2 pt-2.5 text-[#1a1d1a] shadow-[inset_0_1px_0_#fff,0_4px_12px_#0002] dark:border-zinc-700 dark:bg-[linear-gradient(158deg,#393b3b,#222425)] dark:text-zinc-100 dark:shadow-[inset_0_1px_0_#ffffff18,0_4px_12px_#0006]">
        <div className="mb-2 flex h-5 items-center justify-between gap-2">
          <span
            id={titleId}
            className="flex min-w-0 items-center gap-1.5 truncate text-[12px] font-bold"
          >
            <Printer className="shrink-0" size={15} />
            {receipt?.merchant ?? merchant}
          </span>
          <span className="flex items-center gap-1.5">
            {demo ? (
              <span className="rounded-full bg-white/60 dark:bg-white/10 px-2 py-0.5 text-[10px] font-medium">
                Демо
              </span>
            ) : null}
            {phase === "processing" ? (
              <button
                type="button"
                onClick={cancel}
                className="rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-medium dark:bg-white/10"
              >
                Отмена
              </button>
            ) : null}
            {phase === "complete" ? (
              <button
                type="button"
                onClick={pay}
                disabled={disabled}
                className="relative grid size-6 place-items-center rounded-full bg-white/70 dark:bg-white/10"
              >
                <RotateCcw aria-hidden size={12} />
                <span className="sr-only">Напечатать ещё раз</span>
              </button>
            ) : null}
          </span>
        </div>
        <button
          type="button"
          aria-labelledby={statusId}
          disabled={disabled || source === "loading" || phaseLocked(phase)}
          onClick={pay}
          className="flex min-h-9 w-full items-center justify-center gap-2 rounded-[9px] bg-[#fafbf8] px-2 text-[12px] font-medium shadow-[inset_0_0_0_1px_#ffffffb0] dark:bg-zinc-800 dark:shadow-[inset_0_0_0_1px_#ffffff25]"
        >
          {phaseIcon(phase)}
          <span id={statusId} role="status">
            {status}
          </span>
        </button>
        {alert !== null ? (
          <p role="alert" className="mt-2 text-center text-xs text-destructive">
            {alert}
          </p>
        ) : null}
        <div className="relative mx-1 mt-2 h-[5px] rounded-full bg-[#363d37] shadow-[0_1px_0_#fff9,inset_0_2px_3px_#101510] dark:bg-zinc-950 dark:shadow-[0_1px_0_#ffffff20,inset_0_2px_3px_#000]">
          {receipt && (phase === "printing" || phase === "complete") ? (
            <div className="pointer-events-none absolute inset-x-1.5 top-1/2 overflow-hidden pb-1.5">
              <motion.div
                key={print}
                initial={{ y: reduced ? "0%" : "-100%" }}
                animate={{ y: "0%" }}
                transition={
                  reduced
                    ? { duration: 0 }
                    : { duration: 1.64, ease: [0.36, 0.02, 0.32, 1] }
                }
                onAnimationComplete={() =>
                  setPhase((current) =>
                    current === "printing" ? "complete" : current,
                  )
                }
                className="pb-[4px]"
              >
                <div className="relative min-h-[177px] bg-white px-3.5 pb-8 pt-4 font-mono text-[11px] leading-relaxed text-[#222720] shadow-[0_4px_8px_#0002]">
                  <p className="truncate font-sans text-base font-bold tracking-tight">
                    {receipt.merchant}
                  </p>
                  <p className="truncate text-[9px] text-[#62685f]">
                    Заказ № {receipt.orderId}
                  </p>
                  <div className="mt-3 flex justify-between gap-2">
                    <span className="min-w-0 break-words">
                      {receipt.description}
                    </span>
                    <span className="shrink-0">{receipt.total}</span>
                  </div>
                  <div className="mt-2 flex justify-between gap-2 border-t border-dashed border-[#c6c8be] pt-2 font-bold">
                    <span>Итого</span>
                    <span>{receipt.total}</span>
                  </div>
                  <p className="mt-3 text-center text-[9px] text-[#62685f]">
                    Спасибо за заказ!
                  </p>
                  <span
                    aria-hidden
                    className="absolute inset-x-0 top-full h-[4px] bg-white [mask-image:linear-gradient(135deg,#000_25%,transparent_25%),linear-gradient(225deg,#000_25%,transparent_25%)] [mask-size:7px_8px]"
                  />
                </div>
              </motion.div>
              <i
                aria-hidden
                className="absolute inset-x-0 top-0 h-2 bg-linear-to-b from-black/15 to-transparent"
              />
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
