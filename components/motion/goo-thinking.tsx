"use client";

import { useId, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export type GooPhase = "thinking" | "merging" | "reply";

function safeId(prefix: string, id: string) {
  return prefix + id.replace(/:/g, "");
}

export function GooThinking({
  className,
  label = "Обработка…",
  reply = "Макет готов. Можно переходить к прототипу.",
  phase: phaseProp,
  onPhaseChange,
}: {
  className?: string;
  label?: string;
  reply?: string;
  phase?: GooPhase;
  onPhaseChange?: (phase: GooPhase) => void;
}) {
  const [demoPhase, setDemoPhase] = useState<GooPhase>("thinking");
  const filter = safeId("goo", useId());
  const reduced = useReducedMotion() === true;
  const phase = phaseProp ?? demoPhase;
  const thinking = phase === "thinking";
  const answered = phase === "reply";
  const demonstrated = phaseProp === undefined;
  function activate() {
    const next: GooPhase = phase === "reply" ? "thinking" : "reply";
    if (phaseProp === undefined)
      setDemoPhase((current) => (current === "reply" ? "thinking" : "reply"));
    onPhaseChange?.(next);
  }
  return (
    <motion.button
      type="button"
      layout
      initial={false}
      transition={
        reduced
          ? { duration: 0 }
          : { type: "spring", stiffness: 240, damping: 24 }
      }
      style={{ borderRadius: answered ? 18 : 28 }}
      aria-label={answered ? "Повторить обработку" : label}
      aria-describedby={answered ? filter + "-reply" : undefined}
      aria-expanded={answered}
      onClick={activate}
      className={cn(
        "relative max-w-full overflow-hidden border bg-card text-card-foreground shadow-sm",
        answered
          ? "w-[255px] px-4 py-3 text-left"
          : "flex min-h-12 items-center gap-1.5 px-3.5",
        className,
      )}
    >
      {answered ? (
        <motion.span
          initial={{ opacity: reduced ? 1 : 0 }}
          animate={{ opacity: 1 }}
          className="grid gap-1"
        >
          <span className="flex items-center gap-1.5 text-[11px] font-semibold text-primary">
            <Check size={13} />
            {demonstrated ? "Демоответ" : "Ответ готов"}
          </span>
          <span id={filter + "-reply"} className="text-sm leading-5">
            {reply}
          </span>
        </motion.span>
      ) : (
        <>
          <div className="h-7 w-[54px] shrink-0 text-primary">
            <svg aria-hidden className="h-full w-full" viewBox="0 0 54 32">
              <defs>
                <filter
                  id={filter}
                  x="-30%"
                  y="-50%"
                  width="160%"
                  height="200%"
                  colorInterpolationFilters="sRGB"
                >
                  <feGaussianBlur stdDeviation="2.8" />
                  <feColorMatrix
                    type="matrix"
                    values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 21 -8"
                  />
                </filter>
              </defs>
              <g filter={`url(#${filter})`} fill="currentColor">
                {[0, 1, 2].map((i) => (
                  <motion.circle
                    key={i}
                    initial={false}
                    cy={18}
                    r={6}
                    animate={{
                      cx: thinking ? 13 + i * 13 : 27,
                      r: thinking ? 6 : 8.5,
                    }}
                    transition={{
                      cx: reduced
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 300, damping: 22 },
                      r: { duration: reduced ? 0 : 0.28 },
                    }}
                  >
                    {thinking && !reduced ? (
                      <>
                        <animate
                          attributeName="cy"
                          values="18;19;8;19;18;18"
                          keyTimes="0;.12;.3;.5;.63;1"
                          dur="1.5s"
                          begin={-1.5 + i * 0.16 + "s"}
                          repeatCount="indefinite"
                        />
                        <animate
                          attributeName="r"
                          values="6;6.5;5.5;6.5;6;6"
                          keyTimes="0;.12;.3;.5;.63;1"
                          dur="1.5s"
                          begin={-1.5 + i * 0.16 + "s"}
                          repeatCount="indefinite"
                        />
                      </>
                    ) : null}
                  </motion.circle>
                ))}
              </g>
            </svg>
          </div>
          <span className="pr-1 text-xs font-semibold">{label}</span>
        </>
      )}
    </motion.button>
  );
}
