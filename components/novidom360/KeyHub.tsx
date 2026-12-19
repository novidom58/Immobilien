"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";
import { motion, useInView } from "motion/react";
import { ArrowRight } from "lucide-react";
import { CORE_AREAS, areaHref, type AreaId } from "./areas";

/*
 * Der Schlüssel aus dem NoviDom-Logo, 1:1 nachgezeichnet (Masse aus
 * public/brand/novidom-logo.png): Griff mit offener Tür, Schaft, ein Bart.
 * Der Bart gleitet zum Bereich, den man ansieht. Beim Klick dreht der
 * Schlüssel wie im Schloss, aus der Tür fällt warmes Licht, dann öffnet die Seite.
 */

// Koordinaten wie im Logo (Ursprung oben links am Griff), Einheit = Logo-Pixel
const KEY_W = 114;
const KEY_H = 199;
const KEY_PATH =
  "M18 0H95.9A18 18 0 0 1 113.9 18V75A18 18 0 0 1 95.9 93H80.4V11.2L30.9 24.8V81.2L65.1 91.5V196.5A2.5 2.5 0 0 1 62.6 199H45.9A2.5 2.5 0 0 1 43.4 196.5V93H18A18 18 0 0 1 0 75V18A18 18 0 0 1 18 0Z";
const DOOR_PATH = "M30.9 24.8L80.4 11.2V93H65.1V91.5L30.9 81.2Z";
const SHAFT_RIGHT = 65.1;
const SHAFT_AXIS = (43.4 + 65.1) / 2;
const TOOTH_W = 29.3;
const TOOTH_H = 20.5;
// Drei Bart-Stellungen am Schaft (im Logo sitzt der Bart bei 152.5)
const TOOTH_Y = [100, 138, 176];

type Draw = "off" | "wait" | "run";

function KeyArt({ toothY, glow, draw = "off" }: { toothY: number; glow: number; draw?: Draw }) {
  // Goldlinie: Kontur zeichnet sich zuerst, danach füllt sich der Schlüssel
  const drawing = draw !== "off";
  const run = draw === "run";
  const fillAnim = drawing ? { initial: { opacity: 0 }, animate: { opacity: run ? 1 : 0 }, transition: { delay: run ? 1.7 : 0, duration: 0.8 } } : {};
  return (
    <svg viewBox={`-2 -2 ${KEY_W + 4} ${KEY_H + 4}`} className="h-full w-full overflow-visible" aria-hidden>
      <defs>
        <radialGradient id="nd-door-light" cx="55%" cy="62%" r="75%">
          <stop offset="0%" stopColor="#fff6df" />
          <stop offset="70%" stopColor="#f3d79f" />
          <stop offset="100%" stopColor="#e3b56e" />
        </radialGradient>
        <linearGradient id="nd-key-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ad8650" />
          <stop offset="100%" stopColor="#8f6a39" />
        </linearGradient>
      </defs>
      {/* Licht in der Tür */}
      <path d={DOOR_PATH} fill="url(#nd-door-light)" style={{ opacity: drawing && !run ? 0 : glow, transition: `opacity .45s ${drawing ? "2.2s" : "0s"}` }} />
      <motion.path d={KEY_PATH} fill="url(#nd-key-fill)" {...fillAnim} />
      {drawing && (
        <>
          <motion.path
            d={KEY_PATH}
            fill="none"
            stroke="#c9a063"
            strokeWidth={1.1}
            strokeLinejoin="round"
            initial={{ pathLength: 0, opacity: 1 }}
            animate={run ? { pathLength: 1, opacity: [1, 1, 0] } : { pathLength: 0 }}
            transition={{ pathLength: { duration: 1.9, ease: "easeInOut" }, opacity: { duration: 3, times: [0, 0.8, 1] } }}
          />
          <motion.rect
            x={SHAFT_RIGHT}
            y={TOOTH_Y[0]}
            width={TOOTH_W}
            height={TOOTH_H}
            fill="none"
            stroke="#c9a063"
            strokeWidth={1.1}
            initial={{ pathLength: 0, opacity: 1 }}
            animate={run ? { pathLength: 1, opacity: [1, 1, 0] } : { pathLength: 0 }}
            transition={{ pathLength: { delay: 1.2, duration: 0.6 }, opacity: { duration: 3, times: [0, 0.8, 1] } }}
          />
        </>
      )}
      <motion.rect
        x={SHAFT_RIGHT - 0.6}
        width={TOOTH_W + 0.6}
        height={TOOTH_H}
        rx={0.8}
        fill="url(#nd-key-fill)"
        initial={drawing ? { opacity: 0, y: toothY } : false}
        animate={drawing ? { y: toothY, opacity: run ? 1 : 0 } : { y: toothY }}
        transition={{ type: "spring", stiffness: 260, damping: 22 }}
      />
    </svg>
  );
}

export function KeyHub({ onSelect, drawIntro = false }: { onSelect: (id: AreaId) => void; drawIntro?: boolean }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const inView = useInView(wrapRef, { amount: 0.45 });
  const seen = useInView(wrapRef, { amount: 0.45, once: true });
  const draw: Draw = drawIntro ? (seen ? "run" : "wait") : "off";
  const [hovered, setHovered] = useState<number | null>(null);
  const [auto, setAuto] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const busy = useRef(false);

  // Solange niemand wählt, wandert der Bart langsam durch die drei Bereiche.
  useEffect(() => {
    if (!inView || hovered !== null || chosen !== null) return;
    if (drawIntro && !seen) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setAuto((a) => (a + 1) % TOOTH_Y.length), 2400);
    return () => window.clearInterval(id);
  }, [inView, hovered, chosen, drawIntro, seen]);

  const active = chosen ?? hovered ?? auto;
  const engaged = chosen !== null || hovered !== null;

  function pick(i: number) {
    if (busy.current) return;
    const id = CORE_AREAS[i].id;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onSelect(id);
      return;
    }
    busy.current = true;
    setChosen(i);
    window.setTimeout(() => onSelect(id), 950);
    // Falls die Seite nicht wechselt (z.B. sehr langsames Netz), Licht nach einer Weile wieder ausblenden
    window.setTimeout(() => {
      busy.current = false;
      setChosen(null);
    }, 5000);
  }

  function onLink(e: MouseEvent<HTMLAnchorElement>, i: number) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    pick(i);
  }

  const turning = chosen !== null;

  return (
    <div ref={wrapRef} className="relative mx-auto w-full max-w-[720px] [--s:1.4] sm:[--s:2.2] lg:[--s:2.75]">
      {/* Licht aus der Tür, das beim Öffnen den Bereich füllt */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute z-20 h-24 w-24 rounded-full bg-[radial-gradient(circle,#fff6df_0%,#f3d79f_45%,rgba(243,215,159,0)_72%)]"
        style={{ left: "calc(57px * var(--s) - 48px)", top: "calc(54px * var(--s) - 48px)" }}
        initial={false}
        animate={turning ? { scale: 22, opacity: [0, 1, 1] } : { scale: 0.2, opacity: 0 }}
        transition={turning ? { delay: 0.32, duration: 0.65, ease: [0.4, 0, 0.2, 1] } : { duration: 0.3 }}
      />

      <div className="relative" style={{ height: `calc(${KEY_H + 4}px * var(--s))` }}>
        {/* Der Schlüssel: aussen Einblenden beim Scrollen, innen Drehen im Schloss */}
        <motion.div
          className="absolute left-0 top-0"
          initial={drawIntro ? false : { opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        >
        <motion.div
          style={{
            width: `calc(${KEY_W + 4}px * var(--s))`,
            height: `calc(${KEY_H + 4}px * var(--s))`,
            transformOrigin: `${((SHAFT_AXIS + 2) / (KEY_W + 4)) * 100}% 50%`,
            transformPerspective: 900,
            filter: "drop-shadow(0 18px 26px rgba(41,37,27,0.22))",
          }}
          initial={false}
          animate={turning ? { y: [0, 14, 14], rotateY: [0, 0, 78] } : { y: 0, rotateY: 0 }}
          transition={turning ? { duration: 0.6, times: [0, 0.35, 1], ease: "easeInOut" } : { duration: 0.3 }}
        >
          <KeyArt toothY={TOOTH_Y[active]} glow={turning ? 1 : engaged ? 0.85 : 0.35} draw={draw} />
        </motion.div>
        </motion.div>

        {/* Verbindung vom Bart zur Karte */}
        <motion.div
          aria-hidden
          className="absolute h-px border-t border-dashed border-amber/70"
          style={{
            left: `calc(${SHAFT_RIGHT + TOOTH_W + 2 + 4}px * var(--s))`,
            width: `calc(18px * var(--s))`,
          }}
          initial={false}
          animate={{ top: `calc(${TOOTH_Y[active] + TOOTH_H / 2 + 2}px * var(--s))` }}
          transition={{ type: "spring", stiffness: 260, damping: 22 }}
        />

        {/* Karten auf Höhe der drei Bart-Stellungen */}
        {CORE_AREAS.map((a, i) => {
          const on = active === i;
          return (
            <a
              key={a.id}
              href={areaHref(a.id)}
              onClick={(e) => onLink(e, i)}
              onPointerEnter={() => setHovered(i)}
              onPointerLeave={() => setHovered(null)}
              onFocus={() => setHovered(i)}
              onBlur={() => setHovered(null)}
              className={`group absolute right-0 flex -translate-y-1/2 items-center gap-2.5 rounded-2xl border bg-white px-2.5 py-1.5 transition-[border-color,box-shadow,transform] duration-300 sm:px-4 sm:py-3 ${
                on
                  ? `border-amber shadow-[0_16px_40px_-18px_rgba(143,106,57,0.6)] ${engaged ? "sm:translate-x-1" : ""}`
                  : "border-line"
              }`}
              style={{
                top: `calc(${TOOTH_Y[i] + TOOTH_H / 2 + 2}px * var(--s))`,
                left: `calc(${SHAFT_RIGHT + TOOTH_W + 2 + 24}px * var(--s))`,
              }}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors sm:h-10 sm:w-10 ${
                  on ? "border-amber bg-amber/10 text-amber" : "border-line text-amber-soft"
                }`}
              >
                <a.icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" strokeWidth={1.5} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-base font-semibold leading-tight text-ivory sm:text-lg">{a.title}</span>
                <span className="hidden text-[13px] leading-snug text-ivory-dim sm:block">{a.short}</span>
              </span>
              <ArrowRight className={`h-4 w-4 shrink-0 transition-all ${on ? "translate-x-0.5 text-amber" : "text-ivory-dim/40"}`} />
            </a>
          );
        })}

        {/* Hinweis neben dem Griff */}
        <div
          className="absolute right-0 hidden font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-dim/70 sm:block"
          style={{ top: `calc(36px * var(--s))`, left: `calc(${KEY_W + 4 + 24}px * var(--s))` }}
          aria-live="polite"
        >
          {turning ? `${CORE_AREAS[chosen].title} wird geöffnet …` : "Wählen Sie Ihren Schlüssel"}
          <div className="mt-2 font-sans text-sm normal-case tracking-normal text-ivory-dim">
            Der Bart zeigt auf Ihren Weg. Ein Klick, und die Tür geht auf.
          </div>
        </div>
      </div>

      <p className="mt-6 text-center font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-dim/70 sm:hidden" aria-live="polite">
        {turning ? `${CORE_AREAS[chosen].title} wird geöffnet …` : "Wählen Sie Ihren Schlüssel"}
      </p>
    </div>
  );
}
