"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { CORE_AREAS, areaHref } from "@/components/novidom360/areas";

/*
 * Gemeinsame Bausteine der Schlüssel-Varianten: der Schlüssel aus dem
 * NoviDom-Logo (Masse aus public/brand/novidom-logo.png) und die Auswahl
 * mit Licht und Seitenwechsel.
 */

export const KEY_W = 114;
export const KEY_H = 199;
// Griff mit offener Tür und Schaft (ohne Bart), eine einzige Kontur
export const KEY_PATH =
  "M18 0H95.9A18 18 0 0 1 113.9 18V75A18 18 0 0 1 95.9 93H80.4V11.2L30.9 24.8V81.2L65.1 91.5V196.5A2.5 2.5 0 0 1 62.6 199H45.9A2.5 2.5 0 0 1 43.4 196.5V93H18A18 18 0 0 1 0 75V18A18 18 0 0 1 18 0Z";
export const DOOR_PATH = "M30.9 24.8L80.4 11.2V93H65.1V91.5L30.9 81.2Z";
export const SHAFT_RIGHT = 65.1;
export const SHAFT_AXIS = (43.4 + 65.1) / 2;
export const TOOTH = { x: 65.1, w: 29.3, h: 20.5, y: 152.5 };

export const BRASS = { light: "#ad8650", base: "#8f6a39", dark: "#6f5129" };

/** Statischer Logo-Schlüssel (mit Bart an der Logo-Stelle) als SVG-Gruppe. */
export function LogoKey({ id, glow = 0, fill, tone = "brass" }: { id: string; glow?: number; fill?: string; tone?: "brass" | "gold" }) {
  return (
    <g>
      <defs>
        <radialGradient id={`${id}-light`} cx="55%" cy="62%" r="75%">
          <stop offset="0%" stopColor="#fff6df" />
          <stop offset="70%" stopColor="#f3d79f" />
          <stop offset="100%" stopColor="#e3b56e" />
        </radialGradient>
        <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={tone === "gold" ? "#f3dcaa" : BRASS.light} />
          <stop offset="100%" stopColor={tone === "gold" ? "#c0924f" : BRASS.base} />
        </linearGradient>
      </defs>
      <path d={DOOR_PATH} fill={`url(#${id}-light)`} style={{ opacity: glow, transition: "opacity .45s" }} />
      <path d={KEY_PATH} fill={fill ?? `url(#${id}-fill)`} />
      <rect x={TOOTH.x - 0.6} y={TOOTH.y} width={TOOTH.w + 0.6} height={TOOTH.h} rx={0.8} fill={fill ?? `url(#${id}-fill)`} />
    </g>
  );
}

/** Auswahl eines Bereichs: kurz Animation zeigen, dann Seite öffnen. */
export function useAreaPick(delay = 950) {
  const router = useRouter();
  const [chosen, setChosen] = useState<number | null>(null);
  const busy = useRef(false);

  function pick(i: number) {
    if (busy.current) return;
    const href = areaHref(CORE_AREAS[i].id);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      router.push(href);
      return;
    }
    busy.current = true;
    setChosen(i);
    window.setTimeout(() => router.push(href), delay);
    window.setTimeout(() => {
      busy.current = false;
      setChosen(null);
    }, 5000);
  }

  return { chosen, pick };
}

/** Warmes Licht, das sich von einem Punkt aus über den ganzen Bereich ausbreitet. */
export function LightFlare({ on, x, y, delay = 0.3 }: { on: boolean; x: string; y: string; delay?: number }) {
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute z-30 h-24 w-24 rounded-full bg-[radial-gradient(circle,#fff6df_0%,#f3d79f_45%,rgba(243,215,159,0)_72%)]"
      style={{ left: `calc(${x} - 48px)`, top: `calc(${y} - 48px)` }}
      initial={false}
      animate={on ? { scale: 26, opacity: [0, 1, 1] } : { scale: 0.2, opacity: 0 }}
      transition={on ? { delay, duration: 0.65, ease: [0.4, 0, 0.2, 1] } : { duration: 0.3 }}
    />
  );
}

/** Karte für einen Bereich; Klick spielt die Animation ab, Strg/Cmd-Klick öffnet normal. */
export function AreaCard({
  i,
  active,
  onPick,
  onHover,
  compact = false,
  tone = "light",
}: {
  i: number;
  active: boolean;
  onPick: (i: number) => void;
  onHover?: (i: number | null) => void;
  compact?: boolean;
  tone?: "light" | "warm";
}) {
  const a = CORE_AREAS[i];
  return (
    <a
      href={areaHref(a.id)}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        onPick(i);
      }}
      onPointerEnter={() => onHover?.(i)}
      onPointerLeave={() => onHover?.(null)}
      onFocus={() => onHover?.(i)}
      onBlur={() => onHover?.(null)}
      className={`group flex w-full items-center gap-3 rounded-2xl border px-3.5 py-2.5 text-left transition-[border-color,box-shadow,background-color] duration-300 sm:px-4 sm:py-3 ${
        tone === "warm" ? "bg-[#fffaf0]/95 backdrop-blur" : "bg-white"
      } ${active ? "border-amber shadow-[0_16px_40px_-18px_rgba(143,106,57,0.6)]" : "border-line"}`}
    >
      <span
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors sm:h-10 sm:w-10 ${
          active ? "border-amber bg-amber/10 text-amber" : "border-line text-amber-soft"
        }`}
      >
        <a.icon className="h-[18px] w-[18px]" strokeWidth={1.5} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-base font-semibold leading-tight text-ivory sm:text-lg">{a.title}</span>
        {!compact && <span className="hidden text-[13px] leading-snug text-ivory-dim sm:block">{a.short}</span>}
      </span>
      <ArrowRight className={`h-4 w-4 shrink-0 transition-all ${active ? "translate-x-0.5 text-amber" : "text-ivory-dim/40"}`} />
    </a>
  );
}

export { CORE_AREAS, areaHref };
