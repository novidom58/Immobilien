"use client";

import { useRef, useState, type MouseEvent } from "react";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { CORE_AREAS, areaHref, type AreaId } from "./areas";

/*
 * Der NoviDom-Schlüssel als Auswahl: drei Zacken am Bart, je ein Bereich.
 * Klick: der Schlüssel fährt ins Schloss, dreht sich, in der Tür im Griff
 * geht das Licht an, dann öffnet die Seite.
 *
 * Die Form ist in «Schlüssel-Koordinaten» gezeichnet (Griff oben, Schaft nach
 * unten, Zacken nach rechts) wie im Logo. Auf grossen Bildschirmen wird sie
 * gespiegelt (x und y getauscht): Griff links, Zacken nach unten.
 */

const HANDLE_H = 145;
const SHAFT_X0 = 67;
const SHAFT_X1 = 100;
const SHAFT_END = 860;
const TOOTH_T = 50; // Dicke einer Zacke entlang des Schafts
const TEETH = [
  { at: 330, len: 74 },
  { at: 540, len: 52 },
  { at: 750, len: 88 },
];
const LOCK_Y = 866;

// Tür im Griff wie im Logo (112×90 auf 180×145 skaliert)
const HANDLE_PATH =
  "M22 0H158A22 22 0 0 1 180 22V123A22 22 0 0 1 158 145H22A22 22 0 0 1 0 123V22A22 22 0 0 1 22 0Z" +
  "M48 39L129 16V145H93L48 129Z";
const DOOR_PATH = "M48 39L129 16V145H93L48 129Z";

type Phase = "idle" | "insert" | "turn";

function KeyArt({
  vertical,
  hovered,
  chosen,
  phase,
  onHover,
  onPick,
}: {
  vertical: boolean;
  hovered: number | null;
  chosen: number | null;
  phase: Phase;
  onHover: (i: number | null) => void;
  onPick: (i: number) => void;
}) {
  const lit = hovered !== null || chosen !== null;
  // Bewegung in Schlüssel-Koordinaten: ins Schloss = nach «unten» (+y), drehen = schmal werden (x).
  const keyTransform =
    phase === "idle" ? "translateY(0) scaleX(1)" : phase === "insert" ? "translateY(46px) scaleX(1)" : "translateY(46px) scaleX(0.14)";

  return (
    <svg
      viewBox={vertical ? "-20 -20 240 960" : "-20 -20 960 240"}
      className="h-full w-full overflow-visible"
      aria-hidden
    >
      <defs>
        <radialGradient id={`door-light-${vertical ? "v" : "h"}`} cx="60%" cy="70%" r="80%">
          <stop offset="0%" stopColor="#fff3d6" />
          <stop offset="100%" stopColor="#e9c27e" />
        </radialGradient>
      </defs>
      <g transform={vertical ? undefined : "matrix(0 1 1 0 0 0)"}>
        <g
          style={{
            transform: keyTransform,
            transformBox: "fill-box",
            transformOrigin: "50% 50%",
            transition: phase === "turn" ? "transform .42s cubic-bezier(.6,0,.3,1)" : "transform .38s cubic-bezier(.3,0,.2,1)",
          }}
        >
          {/* Schatten */}
          <g transform="translate(5 8)" opacity=".07" fill="#29251b">
            <path d={HANDLE_PATH} fillRule="evenodd" />
            <rect x={SHAFT_X0} y={HANDLE_H - 4} width={SHAFT_X1 - SHAFT_X0} height={SHAFT_END - HANDLE_H + 4} />
          </g>
          {/* Licht in der Tür */}
          <path
            d={DOOR_PATH}
            fill={`url(#door-light-${vertical ? "v" : "h"})`}
            style={{ opacity: chosen !== null ? 1 : lit ? 0.75 : 0, transition: "opacity .35s" }}
          />
          <path d={HANDLE_PATH} fillRule="evenodd" fill="#8f6a39" />
          <rect x={SHAFT_X0} y={HANDLE_H - 4} width={SHAFT_X1 - SHAFT_X0} height={SHAFT_END - HANDLE_H + 4} fill="#8f6a39" />
          {TEETH.map((t, i) => {
            const active = hovered === i || chosen === i;
            return (
              <g key={i}>
                <rect
                  x={SHAFT_X1 - 2}
                  y={t.at}
                  width={t.len + 2}
                  height={TOOTH_T}
                  rx={4}
                  fill={active ? "#a57e47" : "#8f6a39"}
                  style={{
                    transform: active ? "scaleX(1.22)" : "scaleX(1)",
                    transformBox: "fill-box",
                    transformOrigin: "0% 50%",
                    transition: "transform .3s cubic-bezier(.2,.8,.2,1), fill .3s",
                  }}
                />
                {/* grosse, unsichtbare Klickfläche um die Zacke */}
                <rect
                  x={SHAFT_X0 - 10}
                  y={t.at - 40}
                  width={t.len + 80}
                  height={TOOTH_T + 80}
                  fill="transparent"
                  className="cursor-pointer"
                  onPointerEnter={() => onHover(i)}
                  onPointerLeave={() => onHover(null)}
                  onClick={() => onPick(i)}
                />
              </g>
            );
          })}
        </g>
        {/* Schloss am Ende des Schafts */}
        <g>
          <rect x={22} y={LOCK_Y} width={136} height={58} rx={14} fill="#1f1d1a" />
          <rect x={22} y={LOCK_Y} width={136} height={58} rx={14} fill="none" stroke="#a57e47" strokeOpacity={phase === "idle" ? 0.35 : 1} strokeWidth={3} style={{ transition: "stroke-opacity .3s" }} />
          <circle cx={83.5} cy={LOCK_Y + 22} r={9} fill={phase === "turn" ? "#e9c27e" : "#3a362f"} style={{ transition: "fill .3s" }} />
          <rect x={79} y={LOCK_Y + 26} width={9} height={18} rx={2} fill={phase === "turn" ? "#e9c27e" : "#3a362f"} style={{ transition: "fill .3s" }} />
        </g>
      </g>
    </svg>
  );
}

export function KeyHub({ onSelect }: { onSelect: (id: AreaId) => void }) {
  const [hovered, setHovered] = useState<number | null>(null);
  const [chosen, setChosen] = useState<number | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const busy = useRef(false);

  function pick(i: number) {
    if (busy.current) return;
    const id = CORE_AREAS[i].id;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      onSelect(id);
      return;
    }
    busy.current = true;
    setChosen(i);
    setPhase("insert");
    window.setTimeout(() => setPhase("turn"), 380);
    window.setTimeout(() => onSelect(id), 980);
  }

  function onLink(e: MouseEvent<HTMLAnchorElement>, i: number) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    pick(i);
  }

  const label = (i: number, layout: "h" | "v") => {
    const a = CORE_AREAS[i];
    const active = hovered === i || chosen === i;
    return (
      <a
        key={a.id}
        href={areaHref(a.id)}
        onClick={(e) => onLink(e, i)}
        onPointerEnter={() => setHovered(i)}
        onPointerLeave={() => setHovered(null)}
        onFocus={() => setHovered(i)}
        onBlur={() => setHovered(null)}
        className={`group flex rounded-2xl border bg-white transition-all duration-300 ${
          active ? "border-amber shadow-[0_16px_40px_-18px_rgba(143,106,57,0.55)]" : "border-line"
        } ${layout === "h" ? "w-[196px] flex-col items-center px-4 py-4 text-center" : "w-full items-center gap-3 px-3.5 py-3 text-left"}`}
      >
        <span className={`flex shrink-0 items-center justify-center rounded-full border transition-colors ${active ? "border-amber bg-amber/10 text-amber" : "border-line text-amber-soft"} ${layout === "h" ? "h-10 w-10" : "h-9 w-9"}`}>
          <a.icon className="h-[18px] w-[18px]" strokeWidth={1.5} />
        </span>
        <span className={layout === "h" ? "mt-2" : "min-w-0 flex-1"}>
          <span className="block font-mono text-[10px] tracking-[0.2em] text-blueprint">{a.num}</span>
          <span className="block font-display text-lg font-semibold leading-tight text-ivory">{a.title}</span>
          {layout === "h" && <span className="mt-0.5 block text-[13px] leading-snug text-ivory-dim">{a.short}</span>}
        </span>
        {layout === "v" && <ArrowRight className={`h-4 w-4 shrink-0 transition-colors ${active ? "text-amber" : "text-ivory-dim/50"}`} />}
      </a>
    );
  };

  const status = chosen !== null ? `${CORE_AREAS[chosen].title} wird geöffnet …` : "Wählen Sie Ihren Schlüssel";

  return (
    <div>
      {/* Computer: Schlüssel liegt quer, Zacken zeigen nach unten, Karten darunter */}
      <motion.div
        initial={{ opacity: 0, x: -80 }}
        whileInView={{ opacity: 1, x: 0 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        className="relative mx-auto hidden max-w-[1040px] md:block"
      >
        <div className="aspect-[960/240]">
          <KeyArt vertical={false} hovered={hovered} chosen={chosen} phase={phase} onHover={setHovered} onPick={pick} />
        </div>
        <div className="relative h-[176px]">
          {TEETH.map((t, i) => (
            <div
              key={i}
              className="absolute top-2 -translate-x-1/2"
              style={{ left: `${((t.at + TOOTH_T / 2 + 20) / 960) * 100}%` }}
            >
              {label(i, "h")}
            </div>
          ))}
        </div>
      </motion.div>

      {/* Handy: Schlüssel steht senkrecht, grosse Tasten rechts neben den Zacken */}
      <motion.div
        initial={{ opacity: 0, y: -40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
        className="relative mx-auto flex max-w-md gap-2 md:hidden"
      >
        <div className="w-[112px] shrink-0">
          <div className="aspect-[240/960]">
            <KeyArt vertical hovered={hovered} chosen={chosen} phase={phase} onHover={setHovered} onPick={pick} />
          </div>
        </div>
        <div className="relative flex-1">
          {TEETH.map((t, i) => (
            <div
              key={i}
              className="absolute inset-x-0 -translate-y-1/2"
              style={{ top: `${((t.at + TOOTH_T / 2 + 20) / 960) * 100}%` }}
            >
              {label(i, "v")}
            </div>
          ))}
        </div>
      </motion.div>

      <p aria-live="polite" className="mt-4 text-center font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-dim/70">
        {status}
      </p>
    </div>
  );
}
