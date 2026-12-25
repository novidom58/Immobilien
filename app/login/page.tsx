import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, HeartHandshake, Home, KeyRound, Lock, Sofa, type LucideIcon } from "lucide-react";
import { LoginForm } from "@/components/LoginForm";
import { Logo } from "@/components/ui/Logo";
import { TimeGreeting } from "@/components/ui/TimeGreeting";
import { LogoKey } from "@/components/keyhubs/shared";
import { ConnectBadge } from "@/components/portal/HypoCasaLink";

export const metadata: Metadata = {
  title: "Kundenlogin",
  description: "Login zu Ihrem persönlichen Kundenportal bei NoviDom Immobilien AG: verkaufen, kaufen und im Grundriss einrichten.",
  robots: { index: false, follow: false },
};

// Die drei Dinge, für die man das Portal öffnet: wie auf der Website
const AREAS: { num: string; icon: LucideIcon; title: string; points: string[] }[] = [
  { num: "01", icon: Home, title: "Verkaufen", points: ["Aufrufe, Anfragen und Feedback live", "Kaufangebote direkt beantworten", "Mandat online unterschreiben"] },
  { num: "02", icon: KeyRound, title: "Kaufen", points: ["Käufer-Alarm: neue Objekte zuerst", "Kaufkraft nach den Regeln der Banken", "Favoriten und 3D-Rundgänge"] },
  { num: "03", icon: Sofa, title: "Grundriss-Planer", points: ["Möbel massstabsgetreu platzieren", "Am Handy und am Computer", "Pro Objekt gespeichert"] },
];

const TRUST: { icon: LucideIcon; text: string }[] = [
  { icon: Check, text: "Kostenlos und unverbindlich" },
  { icon: Lock, text: "Keine Weitergabe ohne Ihre Einwilligung" },
  { icon: HeartHandshake, text: "Persönlich betreut von Ihrem NoviDom-Team" },
];

/**
 * Kundenlogin: links Verkaufen, Kaufen und Grundriss (wie auf der Website)
 * und der Hinweis auf HypoCasa, rechts Begrüssung nach Tageszeit und Formular.
 */
export default function LoginPage() {
  return (
    <main className="grid min-h-svh bg-ink lg:grid-cols-[1.15fr_1fr]">
      {/* Bildseite */}
      <section className="relative isolate overflow-hidden bg-night">
        <Image
          src="/images/ki/hf_20261020_211922_655cc7b3-9f47-4d64-8be3-d30a2dd67b41.webp"
          alt=""
          fill
          priority
          sizes="(min-width: 1024px) 55vw, 100vw"
          className="-z-10 object-cover opacity-60"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-black/80 via-black/55 to-black/75" />

        <div className="flex h-full flex-col justify-between gap-8 px-6 pb-7 pt-6 text-white lg:px-14 lg:py-12">
          <Link href="/" aria-label="NoviDom Startseite" className="w-fit rounded-xl bg-white/90 px-3 py-2 backdrop-blur-sm">
            <Logo className="h-8 w-auto lg:h-9" />
          </Link>

          <div>
            <p className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.3em] text-white/70">
              <span className="h-px w-6 bg-amber-soft" aria-hidden />
              Kundenportal
            </p>
            <h1 className="mt-3 max-w-xl text-balance font-display text-[34px] leading-[1.05] sm:text-5xl lg:text-6xl">
              Willkommen <em className="text-amber-soft">zu Hause.</em>
            </h1>
            <p className="mt-4 hidden max-w-md text-white/80 sm:block lg:text-lg">
              Ihr persönlicher Zugang zu NoviDom: Sie sehen jederzeit, wo Ihr Verkauf oder Ihre Suche steht, und richten Ihr neues Zuhause schon vor dem Einzug ein.
            </p>

            <ul className="mt-8 hidden max-w-3xl gap-3 sm:grid sm:grid-cols-3">
              {AREAS.map(({ num, icon: Icon, title, points }) => (
                <li key={title} className="rounded-[22px] border border-white/15 bg-white/[0.07] p-4 backdrop-blur-md">
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber/90 text-white">
                      <Icon className="h-4 w-4" strokeWidth={1.8} />
                    </span>
                    <span className="font-mono text-[11px] text-white/50">{num}</span>
                  </div>
                  <div className="mt-3 font-display text-lg font-semibold">{title}</div>
                  <ul className="mt-2 space-y-1.5">
                    {points.map((p) => (
                      <li key={p} className="flex gap-2 text-[12.5px] leading-snug text-white/75">
                        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-soft" strokeWidth={2.2} />
                        {p}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>

            <div className="mt-4 hidden max-w-3xl flex-wrap items-center gap-x-4 gap-y-2 rounded-[18px] border-l-4 border-[#c0392b] bg-white px-4 py-3 shadow-[0_12px_30px_-18px_rgba(0,0,0,0.6)] sm:flex">
              <ConnectBadge />
              <p className="min-w-0 flex-1 text-[12.5px] leading-snug text-ivory-dim">
                Finanzierung und Versicherung über unseren Partner HypoCasa, <span className="font-semibold text-[#c0392b]">direkt verbunden</span>. Nur mit Ihrer Einwilligung.
              </p>
            </div>
          </div>

          <p className="text-[11px] text-white/45">Bild: Visualisierung</p>
        </div>
      </section>

      {/* Formularseite */}
      <section className="flex items-center justify-center px-5 py-10 sm:px-6 lg:px-16 lg:py-12">
        <div className="w-full max-w-md">
          <div className="flex items-center gap-4">
            <svg viewBox="0 0 114 199" className="h-14 w-auto shrink-0 drop-shadow-[0_6px_14px_rgba(143,106,57,0.35)]" aria-hidden>
              <LogoKey id="login-key" />
            </svg>
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.28em] text-blueprint">Schön, dass Sie da sind</p>
              <h2 className="mt-1 font-display text-[34px] leading-tight text-ivory">
                <TimeGreeting />
              </h2>
            </div>
          </div>
          <p className="mt-3 text-[15px] leading-relaxed text-ivory-dim">
            Melden Sie sich an oder erstellen Sie in einer Minute Ihr kostenloses Konto.
          </p>

          <div className="mt-7 rounded-[28px] border border-line bg-white p-6 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.25)] sm:p-8">
            <Suspense fallback={null}>
              <LoginForm />
            </Suspense>
          </div>

          <ul className="mt-6 grid gap-2">
            {TRUST.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-2.5 text-[13px] text-ivory-dim">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-ink-2 text-amber">
                  <Icon className="h-3.5 w-3.5" strokeWidth={2} />
                </span>
                {text}
              </li>
            ))}
          </ul>

          {/* Bereiche kompakt auf dem Handy */}
          <div className="mt-8 sm:hidden">
            <div className="grid grid-cols-3 gap-2">
              {AREAS.map(({ icon: Icon, title }) => (
                <div key={title} className="flex flex-col items-center gap-1.5 rounded-2xl border border-line bg-white px-2 py-3 text-center text-[12px] font-semibold text-ivory">
                  <Icon className="h-4.5 w-4.5 text-amber" strokeWidth={1.7} />
                  {title === "Grundriss-Planer" ? "Grundriss" : title}
                </div>
              ))}
            </div>
            <div className="mt-2 flex flex-col items-start gap-2 rounded-2xl bg-[#c0392b] px-4 py-3.5 text-white">
              <ConnectBadge onRed />
              <span className="text-[12.5px] leading-snug text-white/90">Finanzierung und Versicherung über unseren Partner HypoCasa, direkt verbunden. Nur mit Ihrer Einwilligung.</span>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 text-xs text-ivory-dim">
            <Link href="/" className="hover:text-ivory">
              ← Zurück zur Startseite
            </Link>
            <span>
              Fragen?{" "}
              <Link href="/#kontakt" className="text-amber hover:underline">
                Schreiben Sie uns
              </Link>
            </span>
          </div>
          <Link href="/admin/login" className="mt-6 block text-center font-mono text-[10px] uppercase tracking-wide text-ivory-dim/40 hover:text-amber">
            Team-Login →
          </Link>
        </div>
      </section>
    </main>
  );
}
