// Ported from Kokonut UI (https://kokonutui.com/docs/buttons/cart-button).
// Copyright (c) 2025 kokonutUI. Licensed under the MIT License.
// Full license text: https://github.com/par1ram/takt-ui/blob/main/THIRD_PARTY_NOTICES.md
"use client";

import { useState } from "react";
import { ShoppingBag, Minus, Plus } from "lucide-react";
import { useActionFocus } from "@/lib/takt-focus";
import { orbitCover } from "@/lib/takt-art-orbit";
import { panel, action } from "@/lib/takt-surface";
import { cn } from "@/lib/utils";

const moneyFormats = new Map<string, Intl.NumberFormat>();

function roundedMoney(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.round(amount * 100) / 100;
}

function formatMoney(amount: number, locale: string, currency: string): string {
  const value = roundedMoney(amount);
  const fraction = Number.isInteger(value) ? 0 : 2;
  const key = locale + "\0" + currency + "\0" + fraction;
  const cached = moneyFormats.get(key);
  if (cached) return cached.format(value);
  try {
    const formatter = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      minimumFractionDigits: fraction,
      maximumFractionDigits: fraction,
    });
    moneyFormats.set(key, formatter);
    return formatter.format(value);
  } catch {
    try {
      return value.toLocaleString(locale) + " " + currency;
    } catch {
      return String(value) + " " + currency;
    }
  }
}

function isSafeDataImage(image: string): boolean {
  const marker = ";base64,";
  const splitAt = image.toLowerCase().indexOf(marker);
  if (splitAt < 0) return false;
  const header = image.slice(0, splitAt).toLowerCase();
  switch (header) {
    case "data:image/avif":
    case "data:image/gif":
    case "data:image/jpeg":
    case "data:image/jpg":
    case "data:image/png":
    case "data:image/webp":
      break;
    default:
      return false;
  }
  const payload = image.slice(splitAt + marker.length);
  return payload.length > 0 && !/[^a-z0-9+/=]/i.test(payload);
}

function safeCoverUrl(image: string): string | undefined {
  const trimmed = image.trim();
  if (!trimmed || /[()"\\\s]/.test(trimmed)) return undefined;
  if (trimmed.startsWith("data:")) {
    return isSafeDataImage(trimmed) ? 'url("' + trimmed + '")' : undefined;
  }
  if (trimmed.startsWith("/")) {
    if (trimmed.startsWith("//")) return undefined;
    return 'url("' + trimmed + '")';
  }
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "http:" && url.protocol !== "https:") return undefined;
    if (url.username || url.password) return undefined;
    return 'url("' + trimmed + '")';
  } catch {
    return undefined;
  }
}

function normalizeQuantity(amount: number): number {
  if (!Number.isFinite(amount)) return 0;
  return Math.max(0, Math.trunc(amount));
}

function isPromise(value: unknown): value is Promise<unknown> {
  if (typeof value !== "object" || value === null || !("then" in value)) return false;
  return typeof value.then === "function";
}

export function CartButton({
  className,
  onAdd,
  onQuantityChange,
  title = "Постер Orbit",
  price = 1800,
  cover = orbitCover,
  currency = "RUB",
  locale = "ru-RU",
  value: valueProp,
  defaultValue = 0,
}: {
  className?: string;
  onAdd?: () => void | Promise<void>;
  onQuantityChange?: (n: number) => void;
  title?: string;
  price?: number;
  cover?: string;
  currency?: string;
  locale?: string;
  value?: number;
  defaultValue?: number;
}) {
  const { root, focusAfterRender } = useActionFocus<HTMLDivElement>();
  const [internal, setInternal] = useState(() => normalizeQuantity(defaultValue));
  const [pending, setPending] = useState(false);
  const quantity = normalizeQuantity(valueProp ?? internal);
  const image = safeCoverUrl(cover);
  const unit = formatMoney(price, locale, currency);
  async function change(delta: number) {
    if (pending) return;
    const next = normalizeQuantity(quantity + delta);
    if (delta > 0) {
      let result: void | Promise<unknown>;
      try {
        result = onAdd?.();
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
    }
    if (!quantity || !next) focusAfterRender(next ? "[data-increase]" : "[data-add]");
    if (valueProp === undefined) setInternal(next);
    onQuantityChange?.(next);
  }
  return (
    <div ref={root} className={cn(panel + " w-60", className)}>
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="size-14 shrink-0 grayscale rounded-lg border border-black/10 bg-cover bg-center shadow-sm"
          style={image ? { backgroundImage: image } : undefined}
        />
        <span className="grid gap-0.5">
          <strong>{title}</strong>
          <small className="text-muted-foreground">{unit}</small>
        </span>
      </div>
      <div className="mt-3 border-t pt-3">
        {quantity === 0 ? (
          <button
            type="button"
            data-add
            aria-disabled={pending ? true : undefined}
            className={action + " w-full"}
            onClick={() => {
              void change(1);
            }}
          >
            <ShoppingBag size={15} />В корзину
          </button>
        ) : (
          <div className="flex h-10 items-center justify-between motion-safe:animate-in motion-safe:slide-in-from-bottom-1">
            <div className="inline-flex h-9 items-center rounded-xl bg-muted">
              <button
                type="button"
                aria-label="Убрать один"
                aria-disabled={pending ? true : undefined}
                className="grid size-8 place-items-center"
                onClick={() => {
                  void change(-1);
                }}
              >
                <Minus size={14} />
              </button>
              <output className="w-5 text-center font-mono">{quantity}</output>
              <button
                type="button"
                data-increase
                aria-label="Добавить один"
                aria-disabled={pending ? true : undefined}
                className="grid size-8 place-items-center"
                onClick={() => {
                  void change(1);
                }}
              >
                <Plus size={14} />
              </button>
            </div>
            <output className="font-semibold tabular-nums">
              {formatMoney(quantity * price, locale, currency)}
            </output>
          </div>
        )}
      </div>
    </div>
  );
}
