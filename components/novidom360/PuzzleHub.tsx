"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Plus } from "lucide-react";
import { CORE_AREAS, type AreaId } from "./areas";

const C = 360;
const R_OUT = 340;
const R_IN = 160;
const R_MID = (R_OUT + R_IN) / 2;
const KNOB = 22;

function polar(r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: C + r * Math.cos(rad), y: C + r * Math.sin(rad) };
}

function pt(r: number, deg: number) {
  const p = polar(r, deg);
  return `${p.x.toFixed(2)} ${p.y.toFixed(2)}`;
}

/**
 * Ringsegment mit Puzzle-Nase an der Endkante und passender Kerbe an der
 * Startkante. Beide wölben sich im Uhrzeigersinn, dadurch greift die Nase
 * eines Teils genau in die Kerbe des nächsten.
 */
function piecePath(a0: number, a1: number) {
  return [
    `M ${pt(R_OUT, a0)}`,
    `A ${R_OUT} ${R_OUT} 0 0 1 ${pt(R_OUT, a1)}`,
    `L ${pt(R_MID + KNOB, a1)}`,
    `A ${KNOB} ${KNOB} 0 0 1 ${pt(R_MID - KNOB, a1)}`,
    `L ${pt(R_IN, a1)}`,
    `A ${R_IN} ${R_IN} 0 0 0 ${pt(R_IN, a0)}`,
    `L ${pt(R_MID - KNOB, a0)}`,
    `A ${KNOB} ${KNOB} 0 0 0 ${pt(R_MID + KNOB, a0)}`,
    "Z",
  ].join(" ");
}

// Reihenfolge wie auf der Uhr ab 12 Uhr im Uhrzeigersinn (siehe AREAS).
// Drei Kernbereiche; das erste Teil steht oben mittig.
const STEP = 360 / CORE_AREAS.length;
const OFFSET = -STEP / 2;
const PIECES = CORE_AREAS.map((area, i) => {
  const a0 = OFFSET + i * STEP;
  const a1 = a0 + STEP;
  const mid = a0 + STEP / 2;
  const rad = ((mid - 90) * Math.PI) / 180;
  return {
    area,
    d: piecePath(a0, a1),
    mid,
    label: polar(R_MID + 6, mid),
    dir: { x: Math.cos(rad), y: Math.sin(rad) },
  };
});

/** Schlüssel aus dem NoviDom-Logo als Vektor: Griff mit offener Tür, Schaft, Bart. */
function KeyMark({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return (
    <svg viewBox="0 0 112 200" fill="currentColor" aria-hidden className={className} style={style}>
      <path
        fillRule="evenodd"
        d="M14 0H98A14 14 0 0 1 112 14V76A14 14 0 0 1 98 90H14A14 14 0 0 1 0 76V14A14 14 0 0 1 14 0ZM30 24L80 10V90H58L30 80Z"
      />
      <rect x="42" y="88" width="20" height="112" />
      <rect x="42" y="150" width="50" height="20" />
    </svg>
  );
}

export function PuzzleHub({ onSelect }: { onSelect: (id: AreaId) => void }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const pieceRefs = useRef<(SVGGElement | null)[]>([]);
  const centerRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<SVGCircleElement>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  // Drehung des Schlüssels in Grad. Er zeigt mit dem Bart dorthin, wo der
  // Cursor ist. Der Wert läuft ohne Sprung weiter (kein Umweg über 360°).
  const [keyTurn, setKeyTurn] = useState(0);
  // Beim Klick dreht der Schlüssel wie im Schloss eine Vierteldrehung,
  // das gewählte Teil leuchtet auf, dann öffnet sich die Seite.
  const [unlocking, setUnlocking] = useState<number | null>(null);
  const reducedMotion = useRef(false);

  function select(i: number) {
    if (unlocking !== null) return;
    const id = PIECES[i].area.id;
    if (reducedMotion.current) {
      onSelect(id);
      return;
    }
    setUnlocking(i);
    setHovered(i);
    const target = PIECES[i].mid - 180;
    setKeyTurn((prev) => {
      const aimed = prev + ((((target - prev) % 360) + 540) % 360) - 180;
      return aimed + 90;
    });
    window.setTimeout(() => onSelect(id), 620);
  }

  function turnKeyTo(clockDeg: number | null) {
    if (reducedMotion.current || unlocking !== null) return;
    // Ruhestellung: Bart zeigt nach unten (180° auf der Uhr).
    const target = clockDeg === null ? 0 : clockDeg - 180;
    setKeyTurn((prev) => prev + ((((target - prev) % 360) + 540) % 360) - 180);
  }

  function onPointerMove(e: PointerEvent<HTMLDivElement>) {
    const box = wrapRef.current?.getBoundingClientRect();
    if (!box) return;
    const dx = e.clientX - (box.left + box.width / 2);
    const dy = e.clientY - (box.top + box.height / 2);
    if (Math.hypot(dx, dy) < box.width * 0.08) return;
    turnKeyTo((Math.atan2(dx, -dy) * 180) / Math.PI);
  }

  useEffect(() => {
    reducedMotion.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion.current) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: wrapRef.current,
          start: "top 85%",
          end: "center 55%",
          scrub: 0.6,
        },
      });

      tl.fromTo(
        pieceRefs.current,
        {
          x: (i: number) => PIECES[i].dir.x * 150,
          y: (i: number) => PIECES[i].dir.y * 150,
          rotation: (i: number) => (i % 2 === 0 ? -22 : 22),
          opacity: 0.12,
          transformOrigin: "50% 50%",
        },
        { x: 0, y: 0, rotation: 0, opacity: 1, ease: "power3.out", duration: 1, stagger: 0.08 }
      )
        .fromTo(centerRef.current, { scale: 0.7, opacity: 0.3 }, { scale: 1, opacity: 1, ease: "power2.out", duration: 1 }, 0)
        .fromTo(glowRef.current, { opacity: 0 }, { opacity: 1, duration: 0.12 }, 1.2)
        .to(glowRef.current, { opacity: 0, duration: 0.35 });
    }, wrapRef);

    return () => ctx.revert();
  }, []);

  function onKey(e: KeyboardEvent<SVGGElement>, id: AreaId) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      select(PIECES.findIndex((p) => p.area.id === id));
    }
  }

  const active = hovered !== null ? PIECES[hovered].area : null;

  return (
    <div
      ref={wrapRef}
      className="relative mx-auto aspect-square w-full max-w-[720px]"
      onPointerMove={onPointerMove}
      onPointerLeave={() => turnKeyTo(null)}
    >
      <svg viewBox="0 0 720 720" className="absolute inset-0 h-full w-full overflow-visible">
        <circle cx={C} cy={C} r={R_OUT + 14} fill="none" stroke="var(--color-line)" strokeDasharray="2 8" />
        <circle
          ref={glowRef}
          cx={C}
          cy={C}
          r={R_OUT + 4}
          fill="none"
          stroke="var(--color-amber)"
          strokeWidth={3}
          opacity={0}
          style={{ filter: "drop-shadow(0 0 18px rgba(143,106,57,0.28))" }}
        />
        <circle
          cx={C}
          cy={C}
          r={R_OUT + 4}
          fill="none"
          stroke="var(--color-amber)"
          strokeWidth={3}
          opacity={unlocking !== null ? 1 : 0}
          style={{ transition: "opacity .35s", filter: "drop-shadow(0 0 18px rgba(143,106,57,0.35))" }}
        />

        {PIECES.map((p, i) => {
          const Icon = p.area.icon;
          const isHover = hovered === i;
          return (
            <g
              key={p.area.id}
              ref={(el) => {
                pieceRefs.current[i] = el;
              }}
            >
              <g
                role="button"
                tabIndex={0}
                aria-label={`${p.area.title} ansehen`}
                onClick={() => select(i)}
                onKeyDown={(e) => onKey(e, p.area.id)}
                onPointerEnter={() => setHovered(i)}
                onPointerLeave={() => unlocking === null && setHovered(null)}
                onFocus={() => {
                  setHovered(i);
                  turnKeyTo(p.mid);
                }}
                onBlur={() => unlocking === null && setHovered(null)}
                className="cursor-pointer outline-none"
                style={{
                  transform: isHover ? `translate(${p.dir.x * 12}px, ${p.dir.y * 12}px)` : "translate(0, 0)",
                  transition: "transform .35s cubic-bezier(.2,.8,.2,1)",
                }}
              >
                <path
                  d={p.d}
                  fill={isHover ? "#efe5d3" : "#ffffff"}
                  stroke={isHover ? "var(--color-amber)" : "rgba(31,29,26,0.12)"}
                  strokeWidth={isHover ? 2 : 1.5}
                  style={{ transition: "fill .3s, stroke .3s" }}
                />
                <foreignObject x={p.label.x - 110} y={p.label.y - 80} width={220} height={160} className="pointer-events-none">
                  <div className="flex h-full flex-col items-center justify-center gap-2 text-center">
                    <span className="font-mono text-[15px] tracking-[0.2em] text-blueprint">{p.area.num}</span>
                    <span
                      className={`flex h-11 w-11 items-center justify-center rounded-full border ${
                        isHover ? "border-amber bg-amber/15 text-amber" : "border-white/15 text-amber-soft"
                      } transition-colors`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={1.5} />
                    </span>
                    <span className="font-display text-[26px] font-semibold leading-tight text-ivory">{p.area.title}</span>
                    <span className="hidden max-w-[160px] text-[14px] leading-snug text-ivory-dim sm:block">{p.area.short}</span>
                  </div>
                </foreignObject>
              </g>
            </g>
          );
        })}
      </svg>

      <div
        ref={centerRef}
        className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[42%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border-[6px] border-ink-3 shadow-[0_0_0_1px_rgba(143,106,57,0.28),0_30px_80px_-20px_rgba(41,37,27,0.35)]"
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,#2a2c2f_0%,#191b1d_70%)]" />
        <div className="absolute inset-x-0 top-[11%] flex h-[40%] items-center justify-center">
          <KeyMark
            className="h-full w-auto text-amber-soft drop-shadow-[0_6px_18px_rgba(165,126,71,0.35)] ease-out"
            style={{
              transform: `rotate(${keyTurn}deg) scale(${unlocking !== null ? 1.12 : 1})`,
              transition: unlocking !== null ? "transform .55s cubic-bezier(.5,0,.2,1)" : "transform .3s ease-out",
            }}
          />
        </div>
        <div className="absolute inset-x-0 bottom-[16%] px-4 text-center">
          <div className="hidden whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.24em] text-amber-soft sm:block">
            {unlocking !== null ? "Wird geöffnet" : active ? active.num : "Ein Ansprechpartner"}
          </div>
          <div className="mt-1 font-display text-base font-semibold leading-tight text-ink sm:text-2xl">
            {active ? active.title : "Ihre Immobilie."}
          </div>
          {active && (
            <div className="mt-1 hidden items-center justify-center gap-1 font-mono text-[10px] uppercase tracking-wider text-amber sm:flex">
              <Plus className="h-3 w-3" strokeWidth={2} /> Ansehen
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
