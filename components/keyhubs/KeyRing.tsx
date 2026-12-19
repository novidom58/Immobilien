"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { AreaCard, CORE_AREAS, KEY_H, KEY_W, LightFlare, LogoKey, SHAFT_AXIS, useAreaPick } from "./shared";

/*
 * Variante 3 · Schlüsselbund: drei Logo-Schlüssel hängen an einem Ring,
 * einer pro Bereich. Sie schwingen leicht; beim Zeigen hebt sich der
 * passende Schlüssel, beim Klick löst er sich, dreht im Schloss und die
 * Tür geht auf.
 */

const STAGE_W = 640;
const STAGE_H = 440;
const RING = { x: STAGE_W / 2, y: 52, r: 34 };
const SCALE = 1.1;
// Jeder Schlüssel hängt an einer eigenen Kette, fächerförmig vom Ring weg
const CHAINS = [
  { a: 46, len: 140, tilt: 6 },
  { a: 0, len: 92, tilt: 0 },
  { a: -46, len: 140, tilt: -6 },
].map((c) => {
  const rad = (c.a * Math.PI) / 180;
  const sx = RING.x - Math.sin(rad) * RING.r;
  const sy = RING.y + Math.cos(rad) * RING.r;
  return { ...c, sx, sy, ex: sx - Math.sin(rad) * c.len, ey: sy + Math.cos(rad) * c.len };
});

export function KeyRing() {
  const boxRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  const [hovered, setHovered] = useState<number | null>(null);
  const { chosen, pick } = useAreaPick(1050);

  // Bühne mit fester Grösse, wird auf schmalen Bildschirmen verkleinert
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setFit(Math.min(1, el.clientWidth / STAGE_W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const keyW = KEY_W * SCALE;
  const keyH = KEY_H * SCALE;

  return (
    <div className="mx-auto max-w-3xl">
      <div ref={boxRef} className="relative w-full" style={{ height: STAGE_H * fit }}>
        <div className="absolute left-1/2 top-0 origin-top" style={{ width: STAGE_W, height: STAGE_H, transform: `translateX(-50%) scale(${fit})` }}>
          {CORE_AREAS.map((a, i) => {
            const active = hovered === i || chosen === i;
            const dim = (hovered !== null || chosen !== null) && !active;
            const lifted = chosen === i;
            return (
              <motion.div
                key={a.id}
                className="absolute cursor-pointer"
                style={{
                  left: CHAINS[i].ex - keyW / 2,
                  top: CHAINS[i].ey - 4,
                  width: keyW,
                  height: keyH + 24,
                  transformOrigin: "50% 0%",
                  zIndex: active ? 10 : 1,
                }}
                initial={{ rotate: CHAINS[i].tilt }}
                animate={
                  lifted
                    ? { rotate: 0, y: 30, scale: 1.1, opacity: 1 }
                    : active
                      ? { rotate: 0, y: -8, scale: 1.08, opacity: 1 }
                      : { rotate: [CHAINS[i].tilt - 3, CHAINS[i].tilt + 3, CHAINS[i].tilt - 3], y: 0, scale: 1, opacity: dim ? 0.45 : 1 }
                }
                transition={
                  lifted || active
                    ? { type: "spring", stiffness: 170, damping: 14 }
                    : { rotate: { duration: 3.2 + i * 0.6, repeat: Infinity, ease: "easeInOut" }, default: { duration: 0.4 } }
                }
                onPointerEnter={() => setHovered(i)}
                onPointerLeave={() => setHovered(null)}
                onClick={() => pick(i)}
                aria-hidden
              >
                {/* Kettenglied am Griff */}
                <svg className="absolute left-1/2 top-0 -translate-x-1/2 overflow-visible" width="20" height="30" viewBox="0 0 20 30">
                  <ellipse cx="10" cy="14" rx="5.5" ry="11" fill="none" stroke="#b78a4b" strokeWidth="3.2" />
                </svg>
                <motion.div
                  className="absolute left-0 top-6"
                  style={{ width: keyW, height: keyH, transformOrigin: `${(SHAFT_AXIS / KEY_W) * 100}% 50%`, transformPerspective: 900, filter: "drop-shadow(0 16px 20px rgba(41,37,27,0.25))" }}
                  animate={lifted ? { rotateY: [0, 0, 80] } : { rotateY: 0 }}
                  transition={lifted ? { duration: 0.7, times: [0, 0.45, 1], ease: "easeInOut" } : { duration: 0.3 }}
                >
                  <svg viewBox={`0 0 ${KEY_W} ${KEY_H}`} className="h-full w-full overflow-visible">
                    <LogoKey id={`ring-key-${i}`} glow={active ? 0.9 : 0.3} />
                  </svg>
                  <span className="absolute left-1/2 top-[68%] -translate-x-1/2 whitespace-nowrap rounded-full bg-white/90 px-2.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-ivory shadow-sm">
                    {a.title}
                  </span>
                </motion.div>
              </motion.div>
            );
          })}

          {/* Der Ring */}
          <svg className="absolute left-0 top-0 overflow-visible" width={STAGE_W} height={STAGE_H} aria-hidden>
            <defs>
              <linearGradient id="ring-brass" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ecd3a0" />
                <stop offset="100%" stopColor="#a57e47" />
              </linearGradient>
            </defs>
            {CHAINS.map((c, i) => (
              <line key={i} x1={c.sx} y1={c.sy} x2={c.ex} y2={c.ey} stroke="#b78a4b" strokeWidth="4" strokeDasharray="7 4" strokeLinecap="round" />
            ))}
            <circle cx={RING.x} cy={RING.y} r={RING.r} fill="none" stroke="url(#ring-brass)" strokeWidth="7" />
            <circle cx={RING.x} cy={RING.y} r={RING.r} fill="none" stroke="rgba(0,0,0,0.12)" strokeWidth="1" />
          </svg>

          <LightFlare on={chosen !== null} x={`${chosen !== null ? CHAINS[chosen].ex : RING.x}px`} y="260px" delay={0.45} />
        </div>
      </div>

      <div className="mx-auto mt-6 grid max-w-3xl gap-2 sm:grid-cols-3 sm:gap-3">
        {CORE_AREAS.map((a, i) => (
          <AreaCard key={a.id} i={i} active={hovered === i || chosen === i} onPick={pick} onHover={setHovered} />
        ))}
      </div>
      <p className="mt-5 text-center font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-dim/70" aria-live="polite">
        {chosen !== null ? `${CORE_AREAS[chosen].title} wird geöffnet …` : "Welchen Schlüssel brauchen Sie?"}
      </p>
    </div>
  );
}
