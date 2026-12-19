"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Bell, CalendarCheck, FileSignature, Gauge, Heart, Landmark, LineChart, Search, Sofa } from "lucide-react";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { BuyerPhoneMock, PortalPhoneMock } from "@/components/portal/bank/PortalPhoneMock";

// Die NoviDom-App (Kundenportal) auf der Startseite: für Käufer und für
// Eigentümer. Kostenlos, im Look einer Bank-App.
const TABS = {
  kaufen: {
    label: "Für Käufer",
    title: "Ihr Zuhause finden.",
    accent: "Alles in einer App.",
    text: "Suchprofil anlegen und passende Objekte zuerst erfahren. Merkliste, Besichtigungen und Ihr Grundriss-Planer an einem Ort.",
    features: [
      { icon: Search, title: "Suchprofil", text: "Neue passende Objekte per Mail und Push." },
      { icon: Heart, title: "Merkliste", text: "Favoriten sammeln und vergleichen." },
      { icon: CalendarCheck, title: "Besichtigungen", text: "Termine anfragen und im Blick behalten." },
      { icon: Sofa, title: "Grundriss-Planer", text: "Möbel massstabgetreu probestellen." },
      { icon: Landmark, title: "Finanzierungs-Pass", text: "Kaufkraft prüfen mit unserem Partner HypoCasa." },
      { icon: Bell, title: "Immer informiert", text: "Kurze Nachricht, sobald es Neues gibt." },
    ],
    cta: { href: "/login?neu=1&fokus=kaufen", label: "Kostenlos registrieren" },
  },
  verkaufen: {
    label: "Für Eigentümer",
    title: "Ihr Verkauf.",
    accent: "Jederzeit im Überblick.",
    text: "Aufrufe, Anfragen und Angebote live verfolgen. Dazu der Wertmonitor: jedes Quartal der aktuelle Richtwert Ihres Zuhauses.",
    features: [
      { icon: Gauge, title: "Verkaufs-Cockpit", text: "Aufrufe, 3D-Rundgang und Anfragen live." },
      { icon: CalendarCheck, title: "Besichtigungen und Angebote", text: "Alles transparent an einem Ort." },
      { icon: FileSignature, title: "Mandat online", text: "Verkaufsmandat direkt im Portal unterschreiben." },
      { icon: LineChart, title: "Wertmonitor", text: "Jedes Quartal der Wert Ihres Zuhauses. Gratis." },
      { icon: Landmark, title: "Hypotheken-Cockpit", text: "Laufzeiten im Blick, rechtzeitig erinnert." },
      { icon: Bell, title: "Immer informiert", text: "Kurze Nachricht, sobald es Neues gibt." },
    ],
    cta: { href: "/login?neu=1&fokus=eigentum", label: "Kostenlos registrieren" },
  },
} as const;

type Tab = keyof typeof TABS;

export function AppSection() {
  const [tab, setTab] = useState<Tab>("kaufen");
  const t = TABS[tab];

  return (
    <section id="app" className="relative scroll-mt-24 bg-ink py-28 lg:py-36">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <SectionLabel>Die NoviDom App</SectionLabel>

        <div className="mt-10 grid gap-14 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-16">
          <div>
            <div role="tablist" aria-label="App für" className="inline-flex rounded-full border border-line bg-white p-1">
              {(Object.keys(TABS) as Tab[]).map((k) => (
                <button
                  key={k}
                  role="tab"
                  type="button"
                  aria-selected={tab === k}
                  onClick={() => setTab(k)}
                  className={`rounded-full px-5 py-2 text-sm font-semibold transition-colors ${
                    tab === k ? "bg-night text-ink" : "text-ivory-dim hover:text-ivory"
                  }`}
                >
                  {TABS[k].label}
                </button>
              ))}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.3 }}
              >
                <h2 className="mt-8 text-balance font-display text-3xl font-semibold leading-tight text-ivory lg:text-5xl">
                  {t.title}
                  <br />
                  <span className="text-amber-soft">{t.accent}</span>
                </h2>
                <p className="mt-5 max-w-md text-balance text-lg text-ivory-dim">{t.text}</p>

                <ul className="mt-8 grid gap-x-6 gap-y-4 sm:grid-cols-2">
                  {t.features.map((f) => (
                    <li key={f.title} className="flex gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-white text-amber">
                        <f.icon className="h-4 w-4" strokeWidth={1.6} />
                      </span>
                      <span>
                        <span className="block font-semibold text-ivory">{f.title}</span>
                        <span className="block text-sm leading-snug text-ivory-dim">{f.text}</span>
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="mt-9 flex flex-wrap items-center gap-4">
                  <Link
                    href={t.cta.href}
                    className="inline-flex items-center gap-2 rounded-full bg-night px-6 py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-amber"
                  >
                    {t.cta.label} <span aria-hidden>→</span>
                  </Link>
                  <Link href="/login" className="text-sm font-semibold text-ivory underline decoration-amber/40 underline-offset-4 hover:text-amber">
                    Schon dabei? Anmelden
                  </Link>
                </div>
                <p className="mt-3 text-xs text-ivory-dim">Kostenlos, ohne Verpflichtung. Läuft im Browser auf Handy und Computer.</p>
              </motion.div>
            </AnimatePresence>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="pt-8 lg:pt-0"
            >
              {tab === "kaufen" ? <BuyerPhoneMock /> : <PortalPhoneMock />}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
