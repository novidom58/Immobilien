"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { HeroHeadline } from "./HeroHeadline";
import { HeroKeyUnlock } from "./HeroKeyUnlock";
import { LOADER_DURATION_MS } from "@/components/Loader";
import { HeroShowcase, type ShowcaseItem } from "./HeroShowcase";
import { HeroEntry } from "./HeroEntry";
import { ProvisionStar } from "./ProvisionStar";

// Die Provision steht im Band über dem Bild, hier die anderen Versprechen.
const TRUST = [
  { value: "Bankwissen", label: "Aus Bank und Versicherung", href: "#ueber-uns" },
  { value: "CHF 0", label: "Kosten, wenn nicht verkauft wird", href: "#kommission" },
  { value: "Basel & Zug", label: "Persönlich vor Ort", href: "#ueber-uns" },
];

export function Hero({ showcase = [] }: { showcase?: ShowcaseItem[] }) {
  const [showIntro, setShowIntro] = useState(true);
  const [introStart, setIntroStart] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time client-only media check, must run post-mount to stay hydration-safe
      setShowIntro(false);
      return;
    }
    // Wartet, bis der sitewide Loader fertig ist, damit die grosse
    // Schlüssel-Animation sichtbar von vorne beginnt statt verdeckt zu laufen.
    const timer = setTimeout(() => setIntroStart(true), LOADER_DURATION_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <section id="top" className="relative overflow-hidden bg-ink">
      {showIntro && <HeroKeyUnlock start={introStart} onDone={() => setShowIntro(false)} />}

      {/* Stern wie auf Türhänger und Visitenkarten, oben rechts */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 mx-auto max-w-7xl">
        <ProvisionStar className="pointer-events-auto absolute right-2 top-[66px] h-[78px] w-[78px] sm:right-6 sm:top-24 sm:h-[124px] sm:w-[124px] lg:right-10 lg:top-28 lg:h-[150px] lg:w-[150px]" />
      </div>

      <div className="relative mx-auto max-w-5xl px-6 pb-14 pt-36 text-center lg:pt-44">
        <HeroHeadline text="Ihr Zuhause verdient" accent="den besten Preis." />

        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.7 }}
          className="mx-auto mt-7 max-w-2xl text-balance text-lg leading-relaxed text-ivory-dim lg:text-xl"
        >
          Verkaufen, kaufen und umbauen. Persönlich begleitet, aus einer Hand, zu fairen Kosten.
        </motion.p>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.9 }}>
          <HeroEntry />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 1.1 }}
          className="mx-auto mt-12 grid max-w-3xl gap-px overflow-hidden rounded-3xl border border-line bg-line shadow-[0_8px_30px_rgba(41,37,27,0.05)] sm:grid-cols-3 sm:rounded-full"
        >
          {TRUST.map((item) => (
            <a
              key={item.value}
              href={item.href}
              className="flex items-center justify-center gap-3 bg-white px-5 py-4 transition-colors hover:bg-ink-2"
            >
              <span className="whitespace-nowrap font-display text-xl text-ivory">{item.value}</span>
              <span className="text-left text-xs leading-snug text-ivory-dim">{item.label}</span>
            </a>
          ))}
        </motion.div>
      </div>

      {/* Bildkarte mit den aktuellen Objekten und dem Provisions-Siegel */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, delay: 1.2, ease: [0.16, 1, 0.3, 1] }}
        className="relative mx-auto max-w-7xl px-4 pb-20 lg:px-10"
      >
        <HeroShowcase items={showcase} />
      </motion.div>
    </section>
  );
}
