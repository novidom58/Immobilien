"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Hammer, Home, KeyRound, MapPin } from "lucide-react";

// Einstieg über das Anliegen statt zwei Buttons.
// Oben das Bewertungsfeld (bringt Verkäufer-Leads), darunter die drei
// Kernbereiche. Finanzieren und Versichern laufen über unseren Partner HypoCasa.

const TILES = [
  { icon: Home, title: "Verkaufen", text: "Bewertung bis Notar", href: "/leistungen/verkaufen" },
  { icon: KeyRound, title: "Kaufen", text: "Objekte und Suchprofil", href: "/immobilien" },
  { icon: Hammer, title: "Umbauen", text: "Planen, rechnen, umsetzen", href: "/leistungen/umbauen" },
];

export function ValuationField({ label = "Was ist Ihre Immobilie wert?" }: { label?: string }) {
  const [address, setAddress] = useState("");

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    try {
      sessionStorage.setItem("nd-bewertung-adresse", address.trim());
    } catch {
      // ohne Speicher geht es trotzdem weiter zur Bewertung
    }
    const target = document.getElementById("bewertung");
    // Adresse gleich ins Bewertungsformular übernehmen
    const field = target?.querySelector<HTMLInputElement>('input[name="address"]');
    if (field && address.trim()) field.value = address.trim();
    if (target) target.scrollIntoView({ behavior: "smooth" });
    else window.location.href = "/#bewertung";
  }

  return (
      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-2 rounded-3xl border border-line bg-white p-2 shadow-[0_12px_40px_rgba(41,37,27,0.08)] sm:flex-row sm:items-center sm:rounded-full"
      >
        <label className="flex flex-1 items-center gap-3 px-4 py-2 text-left">
          <MapPin className="h-5 w-5 shrink-0 text-amber" strokeWidth={1.5} />
          <span className="flex-1">
            <span className="block text-[11px] font-semibold uppercase tracking-[0.14em] text-ivory-dim">{label}</span>
            <input
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Strasse und Ort"
              className="mt-0.5 w-full bg-transparent text-base text-ivory outline-none placeholder:text-ivory-dim/60"
            />
          </span>
        </label>
        <button
          type="submit"
          className="flex items-center justify-center gap-2 rounded-full bg-night px-6 py-4 text-sm font-semibold text-ink transition-colors hover:bg-amber"
        >
          Kostenlos bewerten <ArrowRight className="h-4 w-4" />
        </button>
      </form>
  );
}

export function HeroEntry() {
  return (
    <div className="mx-auto mt-9 max-w-3xl">
      <ValuationField />

      <div className="mt-6 grid grid-cols-3 gap-2">
        {TILES.map((t) => (
          <Link
            key={t.title}
            href={t.href}
            className="group flex flex-col items-center gap-2 rounded-2xl border border-line bg-white px-2 py-4 text-center transition-all hover:-translate-y-0.5 hover:border-amber/50 hover:bg-ink-2 sm:px-3"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-amber transition-colors group-hover:border-amber">
              <t.icon className="h-5 w-5" strokeWidth={1.5} />
            </span>
            <span className="font-display text-base font-semibold text-ivory">{t.title}</span>
            <span className="text-[11px] leading-snug text-ivory-dim">{t.text}</span>
          </Link>
        ))}
      </div>
      <p className="mt-4 text-sm text-ivory-dim">
        Finanzieren und Versichern mit unserem Partner{" "}
        <Link href="/#partner" className="font-semibold text-ivory underline decoration-[#c0392b]/40 underline-offset-4 hover:text-[#c0392b]">
          HypoCasa
        </Link>
      </p>
    </div>
  );
}
