"use client";

import localFont from "next/font/local";
import { motion } from "motion/react";

// Nur «0.95%» in Fraunces wie auf den Drucksachen (Subset, 1.5 KB).
const starFont = localFont({ src: "../../app/fonts/fraunces-star-600.woff2", weight: "600", display: "block", preload: false });

// Stern wie auf Türhänger und Visitenkarten: Wiedererkennung über alle Kanäle.
const SPIKES = 26;
const R_OUT = 50;
const R_IN = 44.5;
const STAR = (() => {
  const pts: string[] = [];
  for (let i = 0; i < SPIKES * 2; i++) {
    const r = i % 2 === 0 ? R_OUT : R_IN;
    const a = (Math.PI * i) / SPIKES - Math.PI / 2;
    pts.push(`${(r * Math.cos(a)).toFixed(2)},${(r * Math.sin(a)).toFixed(2)}`);
  }
  return `M${pts.join("L")}Z`;
})();

/** «Ab nur 0.95% Provision» als Stern oben rechts im Hero, führt zum Provisionsrechner. */
export function ProvisionStar({ className = "" }: { className?: string }) {
  return (
    <motion.a
      href="#kommission"
      aria-label="Ab nur 0.95 Prozent Provision, Ersparnis berechnen"
      initial={{ opacity: 0, scale: 0.4, rotate: -40 }}
      animate={{ opacity: 1, scale: 1, rotate: -8 }}
      whileHover={{ scale: 1.06, rotate: -2 }}
      transition={{ type: "spring", stiffness: 160, damping: 13, delay: 1.3 }}
      className={`group block drop-shadow-[0_14px_24px_rgba(41,37,27,0.28)] ${className}`}
    >
      <svg viewBox="-52 -52 104 104" className="h-full w-full overflow-visible">
        <path d={STAR} fill="#8f6a39" />
        <circle r="38.5" fill="none" stroke="#faf9f6" strokeOpacity=".55" strokeWidth=".9" strokeDasharray="2.2 2.4" />
        <text y="-13" textAnchor="middle" fill="#f3e6d2" fontFamily="var(--font-mono), monospace" fontWeight="500" fontSize="7.4" letterSpacing="2.2">
          AB NUR
        </text>
        <text y="9" textAnchor="middle" fill="#faf9f6" fontFamily={`${starFont.style.fontFamily}, Georgia, serif`} fontWeight="600" fontSize="25" letterSpacing="-.6">
          0.95%
        </text>
        <text y="22" textAnchor="middle" fill="#f3e6d2" fontFamily="var(--font-mono), monospace" fontWeight="500" fontSize="7.4" letterSpacing="2.2">
          PROVISION
        </text>
      </svg>
    </motion.a>
  );
}
