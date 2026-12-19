"use client";

import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useTransform } from "motion/react";
import { AreaCard, CORE_AREAS, KEY_H, KEY_W, LightFlare, LogoKey, useAreaPick } from "./shared";

/*
 * Variante 1 · Tür-Geschichte: Beim Scrollen fährt der Logo-Schlüssel ins
 * Schloss einer Haustür, dreht sich, die Tür schwingt auf und dahinter
 * warten die drei Bereiche im warmen Licht.
 */

// Lage im Türblatt (Anteile der Türbreite/-höhe)
const HOLE_X = 0.8;
const HOLE_Y = 0.54;
const KEY_LEN = 0.74; // Schlüssellänge im Verhältnis zur Türbreite
const SHAFT_MID = (KEY_W - (43.4 + 65.1) / 2) / KEY_W; // Lage des Schafts in der liegenden Grafik (0..1 von oben)

// Werte direkt aus dem Scroll-Fortschritt berechnen (eine Funktion statt
// Zahlenbereich): so nutzt motion keine native Scroll-Timeline, die in
// Chrome gegenüber der Tür abweichen kann.
function map(v: number, inp: number[], out: number[]) {
  if (v <= inp[0]) return out[0];
  for (let k = 1; k < inp.length; k++) {
    if (v <= inp[k]) {
      const t = (v - inp[k - 1]) / (inp[k] - inp[k - 1]);
      return out[k - 1] + (out[k] - out[k - 1]) * t;
    }
  }
  return out[out.length - 1];
}

export function DoorStory() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [open, setOpen] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const { chosen, pick } = useAreaPick();
  useMotionValueEvent(p, "change", (v) => setOpen(v > 0.66));

  const keyX = useTransform(p, (v) => map(v, [0.02, 0.26], [-420, 0]));
  const keyOpacity = useTransform(p, (v) => map(v, [0.02, 0.1], [0, 1]));
  // Drehen und zurück, wie ein echter Schlüssel im Schloss
  const keyTurn = useTransform(p, (v) => map(v, [0.28, 0.35, 0.42], [0, 85, 0]));
  const doorAngle = useTransform(p, (v) => map(v, [0.44, 0.7], [0, -112]));
  const lightOpacity = useTransform(p, (v) => map(v, [0.4, 0.62], [0.15, 1]));
  const spill = useTransform(p, (v) => map(v, [0.45, 0.75], [0, 1]));
  const cardsOpacity = useTransform(p, (v) => map(v, [0.6, 0.76], [0, 1]));
  const cardsY = useTransform(p, (v) => map(v, [0.6, 0.76], [24, 0]));
  const titleA = useTransform(p, (v) => map(v, [0.36, 0.48], [1, 0]));
  const titleB = useTransform(p, (v) => map(v, [0.56, 0.68], [0, 1]));
  const hint = useTransform(p, (v) => map(v, [0, 0.12], [1, 0]));

  return (
    <section ref={ref} className="relative h-[300vh] bg-ink-2">
      <div className="sticky top-0 flex h-screen flex-col items-center justify-center overflow-hidden px-6 pt-16 [--dw:230px] sm:[--dw:300px] lg:[--dw:330px]">
        {/* Überschrift wechselt, sobald die Tür offen ist */}
        <div className="relative mb-8 h-[4.5rem] w-full max-w-2xl text-center sm:mb-10 lg:h-[6.5rem]">
          <motion.h2 style={{ opacity: titleA }} className="absolute inset-x-0 text-balance font-display text-3xl font-semibold leading-tight text-ivory lg:text-5xl">
            Ihr Schlüssel <span className="text-amber-soft">zum Zuhause.</span>
          </motion.h2>
          <motion.h2 style={{ opacity: titleB }} className="absolute inset-x-0 text-balance font-display text-3xl font-semibold leading-tight text-ivory lg:text-5xl">
            Willkommen. <span className="text-amber-soft">Wohin möchten Sie?</span>
          </motion.h2>
        </div>

        <div className="relative" style={{ width: "var(--dw)", height: "calc(var(--dw) * 1.62)", perspective: "1400px" }}>
          {/* Türrahmen */}
          <div className="absolute -inset-3 rounded-t-[14px] bg-[#e7dfd2] shadow-[0_30px_60px_-30px_rgba(41,37,27,0.45)]" />
          {/* Dahinter: warmes Licht und die drei Bereiche */}
          <motion.div
            className="absolute inset-0 overflow-hidden rounded-t-[6px] bg-[radial-gradient(ellipse_at_50%_40%,#fff7e4_0%,#f6dca8_55%,#e2b46c_100%)]"
            style={{ opacity: lightOpacity }}
          />
          <motion.div
            aria-hidden
            className="pointer-events-none absolute -inset-24 rounded-full bg-[radial-gradient(circle,rgba(246,220,168,0.55)_0%,rgba(246,220,168,0)_65%)]"
            style={{ opacity: spill }}
          />
          <div className={`absolute inset-x-3 top-1/2 -translate-y-1/2 sm:inset-x-4 ${open ? "" : "pointer-events-none"}`}>
            <motion.div className="grid gap-2" style={{ opacity: cardsOpacity, y: cardsY }}>
              {CORE_AREAS.map((a, i) => (
                <AreaCard key={a.id} i={i} active={hovered === i || chosen === i} onPick={pick} onHover={setHovered} compact tone="warm" />
              ))}
            </motion.div>
          </div>

          {/* Das Türblatt mit Schloss; der Schlüssel steckt darin und schwingt mit */}
          <motion.div
            className="absolute inset-0 rounded-t-[6px] bg-[linear-gradient(135deg,#9a7445_0%,#7c5a31_100%)] shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)]"
            style={{ rotateY: doorAngle, transformOrigin: "0% 50%", transformStyle: "preserve-3d" }}
          >
            {/* Füllungen */}
            <div className="absolute inset-x-[14%] top-[8%] h-[36%] rounded-md border border-black/15 shadow-[inset_0_2px_6px_rgba(0,0,0,0.15)]" />
            <div className="absolute inset-x-[14%] bottom-[8%] h-[36%] rounded-md border border-black/15 shadow-[inset_0_2px_6px_rgba(0,0,0,0.15)]" />

            {/* Schlüssel liegt quer: Griff links, Spitze im Schloss */}
            <motion.div
              className="absolute z-10"
              style={{
                width: `calc(var(--dw) * ${KEY_LEN})`,
                height: `calc(var(--dw) * ${KEY_LEN} * ${KEY_W / KEY_H})`,
                left: `calc(var(--dw) * ${HOLE_X - KEY_LEN + 0.03})`,
                top: `calc(var(--dw) * 1.62 * ${HOLE_Y} - var(--dw) * ${KEY_LEN} * ${KEY_W / KEY_H} * ${SHAFT_MID})`,
                x: keyX,
                opacity: keyOpacity,
                rotateX: keyTurn,
                transformOrigin: `50% ${SHAFT_MID * 100}%`,
                filter: "drop-shadow(0 10px 14px rgba(0,0,0,0.35))",
              }}
            >
              <svg viewBox={`0 0 ${KEY_H} ${KEY_W}`} className="h-full w-full overflow-visible" aria-hidden>
                <g transform={`translate(0 ${KEY_W}) rotate(-90)`}>
                  <LogoKey id="door-key" glow={0.6} tone="gold" />
                </g>
              </svg>
            </motion.div>

            {/* Schlossblech aus Messing */}
            <div
              className="absolute z-20 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-full bg-[linear-gradient(160deg,#e9cf98,#b78a4b)] shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
              style={{ left: `${HOLE_X * 100}%`, top: `${HOLE_Y * 100}%`, width: "calc(var(--dw) * 0.075)", height: "calc(var(--dw) * 0.2)" }}
            >
              <span className="h-[18%] w-[42%] rounded-full bg-[#3a2a16]" />
              <span className="-mt-px h-[22%] w-[18%] rounded-b-sm bg-[#3a2a16]" />
            </div>
            {/* Türgriff */}
            <div
              className="absolute z-20 h-[3%] rounded-full bg-[linear-gradient(180deg,#f0d9a6,#b78a4b)] shadow-[0_3px_6px_rgba(0,0,0,0.35)]"
              style={{ left: `${(HOLE_X - 0.2) * 100}%`, top: `${(HOLE_Y - 0.11) * 100}%`, width: "24%" }}
            />
          </motion.div>

          <LightFlare on={chosen !== null} x="50%" y="50%" delay={0.1} />
        </div>

        <motion.p style={{ opacity: hint }} className="mt-10 font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-dim/70">
          Scrollen, um die Tür zu öffnen ↓
        </motion.p>
        <p className="mt-6 h-4 font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-dim/70" aria-live="polite">
          {chosen !== null ? `${CORE_AREAS[chosen].title} wird geöffnet …` : ""}
        </p>
      </div>
    </section>
  );
}
