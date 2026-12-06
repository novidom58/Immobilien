"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";


export type ShowcaseItem = {
  id: string;
  image: string;
  place: string;
  title?: string | null;
  offer?: "kauf" | "miete";
  facts: string;
};

const SLIDE_MS = 6500;

/**
 * Grosse Bildkarte im Hero: zeigt reihum die aktuellen Objekte von NoviDom.
 * Neue Inserate erscheinen automatisch, nichts muss von Hand gewechselt
 * werden. Ohne Inserate bleibt das Holzhaus stehen.
 */
export function HeroShowcase({ items }: { items: ShowcaseItem[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (items.length < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Nach einem Klick auf einen Punkt läuft die volle Zeit neu
    const id = setTimeout(() => setIndex((i) => (i + 1) % items.length), SLIDE_MS);
    return () => clearTimeout(id);
  }, [items.length, index]);

  const current = items[index];

  return (
    <div className="relative">
      {/* Provisions-Band: ruhig und klar, führt zum Rechner weiter unten */}
      <a
        href="#kommission"
        className="group mb-4 flex flex-col items-center gap-3 rounded-2xl bg-night px-6 py-5 text-center transition-shadow hover:shadow-[0_18px_40px_-18px_rgba(25,27,29,0.6)] sm:flex-row sm:justify-between sm:px-8 sm:text-left"
      >
        <span className="flex flex-col items-center gap-1 sm:flex-row sm:items-baseline sm:gap-4">
          <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#d9b27a]">Provision</span>
          <span className="font-display text-2xl font-semibold text-ink sm:text-3xl">
            ab <span className="text-[#d9b27a]">0.95 %</span>
          </span>
          <span className="text-sm text-ink/70">
            statt üblich <span className="line-through decoration-ink/50">2 bis 3 %</span> · nur im Erfolgsfall
          </span>
        </span>
        <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#d9b27a] px-5 py-2.5 text-sm font-semibold text-night transition-colors group-hover:bg-ink">
          Ersparnis berechnen <span aria-hidden>→</span>
        </span>
      </a>
      <div className="relative aspect-[4/3] overflow-hidden rounded-[28px] bg-ink-3 shadow-[0_30px_80px_-30px_rgba(41,37,27,0.35)] sm:aspect-[16/8]">
        <AnimatePresence initial={false}>
          <motion.div
            key={current ? current.id : "fallback"}
            className="absolute inset-0"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1.1 }}
            exit={{ opacity: 0 }}
            transition={{ opacity: { duration: 1.2 }, scale: { duration: SLIDE_MS / 1000 + 1.2, ease: "linear" } }}
          >
            <Image
              src={current ? current.image : "/images/novidom-holzhaus.webp"}
              alt={current ? `Aktuelles Objekt in ${current.place}` : "Modernes Holzhaus in der Abenddämmerung, im Hintergrund das Basler Münster"}
              fill
              sizes="(min-width: 1280px) 1200px, 100vw"
              preload={index === 0}
              unoptimized={Boolean(current)}
              className="object-cover object-[60%_center]"
            />
          </motion.div>
        </AnimatePresence>

        <div className="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 bg-gradient-to-t from-black/60 to-transparent px-6 pb-6 pt-24 text-white lg:px-8 lg:pb-8">
          {current ? (
            <div>
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/80">
                {current.offer === "miete" ? "Zu vermieten" : "Zu verkaufen"} · {current.place}
              </div>
              <div className="mt-1 max-w-xl text-balance font-display text-2xl leading-tight lg:text-3xl">{current.title || current.place}</div>
              <div className="text-sm text-white/85">{current.facts}</div>
            </div>
          ) : (
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/85">Ihr Zuhause im Mittelpunkt</span>
          )}
          <div className="flex items-center gap-3">
            {items.length > 1 && (
              <div className="flex gap-1.5">
                {items.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setIndex(i)}
                    aria-label={`Objekt ${i + 1} von ${items.length} zeigen`}
                    className={`h-1.5 rounded-full transition-all ${i === index ? "w-6 bg-white" : "w-1.5 bg-white/50 hover:bg-white/80"}`}
                  />
                ))}
              </div>
            )}
            <Link
              href={current ? `/immobilien/${current.id}` : "#bewertung"}
              className="rounded-full bg-white px-6 py-3 text-sm font-semibold text-ivory shadow-lg transition-colors hover:bg-amber hover:text-white lg:px-8 lg:py-4 lg:text-base"
            >
              {current ? "Objekt ansehen →" : "Was ist Ihre Immobilie wert? →"}
            </Link>
          </div>
        </div>
      </div>

    </div>
  );
}
