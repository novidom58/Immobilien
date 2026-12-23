import Link from "next/link";
import { ArrowRight, Coins, Compass, Droplets, Handshake, HardHat, ShieldCheck } from "lucide-react";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Reveal } from "@/lib/reveal";
import { BAU_KOORDINATOR, BAU_PARTNER } from "@/lib/partners";

/**
 * Unsere Partner: Finanzieren und Versichern über den langjährigen Partner
 * HypoCasa (eigene Firma, Weitergabe nur mit Einwilligung im Formular),
 * Umbauen koordiniert durch NoviDom mit festen Bau-Partnern, und ein Aufruf,
 * selbst Partner zu werden.
 */

const FACH_ICON: Record<string, typeof Compass> = { Architektur: Compass, Sanitär: Droplets };

export function PartnerSection() {
  return (
    <section id="partner" className="relative scroll-mt-24 bg-ink-2 py-28 lg:py-36">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-col items-center text-center">
          <SectionLabel>Unsere Partner</SectionLabel>
          <h2 className="mt-6 max-w-3xl text-balance font-display text-3xl font-semibold leading-tight text-ivory lg:text-5xl">
            Ein Ansprechpartner. <span className="text-amber-soft">Starke Partner im Rücken.</span>
          </h2>
          <p className="mt-4 max-w-2xl text-balance text-lg text-ivory-dim">
            Wo es Spezialisten braucht, arbeiten wir mit festen Partnern, die wir seit Jahren kennen und denen wir vertrauen. Für Sie bleibt es
            einfach: ein Ansprechpartner, und wir koordinieren den Rest.
          </p>
        </div>

        <div className="mt-14 grid gap-6 lg:grid-cols-5">
          {/* Finanzieren und Versichern */}
          <Reveal className="lg:col-span-2">
            <div className="flex h-full flex-col rounded-3xl border border-line bg-white p-7 shadow-[0_12px_40px_rgba(41,37,27,0.06)] sm:p-8">
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-blueprint">Finanzieren und Versichern</div>
              <h3 className="mt-3 font-display text-2xl font-semibold leading-tight text-ivory">Die passende Finanzierung, neutral gesucht.</h3>
              <p className="mt-4 leading-relaxed text-ivory-dim">
                Für Hypotheken und Versicherungen arbeiten wir mit unserem langjährigen Partner <b className="text-ivory">HypoCasa</b> zusammen.
                Erfahrungsgemäss ist das für Sie ein echter Mehrwert: Die Spezialisten kennen den Markt genau, vergleichen über 50 Banken,
                Versicherungen und Pensionskassen und suchen für Sie die besten Konditionen heraus.
              </p>
              <p className="mt-3 leading-relaxed text-ivory-dim">
                Von der ersten Tragbarkeitsrechnung bis zur Unterschrift bei der Bank. Persönlich, unabhängig und für Sie kostenlos.
              </p>
              <div className="mt-auto grid gap-2 pt-7">
                {[
                  { href: "/leistungen/finanzieren", icon: Coins, title: "Finanzieren", text: "Neu, Verlängerung, Umbau" },
                  { href: "/leistungen/versichern", icon: ShieldCheck, title: "Versichern", text: "Policen-Check, privat und KMU" },
                ].map((t) => (
                  <Link
                    key={t.href}
                    href={t.href}
                    className="group flex items-center gap-3 rounded-2xl border border-line bg-ink-2 px-4 py-3 transition-colors hover:border-amber"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-white text-amber">
                      <t.icon className="h-4 w-4" strokeWidth={1.6} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold text-ivory">{t.title}</span>
                      <span className="block text-sm text-ivory-dim">{t.text}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0 text-amber transition-transform group-hover:translate-x-1" />
                  </Link>
                ))}
              </div>
            </div>
          </Reveal>

          {/* Umbauen: grösser, mit Koordinator und Bau-Partnern */}
          <Reveal delay={0.08} className="lg:col-span-3">
            <div className="flex h-full flex-col rounded-3xl bg-night p-7 text-ink shadow-[0_30px_70px_-30px_rgba(25,27,29,0.55)] sm:p-10">
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#d9b27a]">Umbauen</div>
              <h3 className="mt-3 text-balance font-display text-3xl font-semibold leading-tight lg:text-4xl">
                Ihr Umbau, <span className="text-[#d9b27a]">aus einer Hand koordiniert.</span>
              </h3>
              <p className="mt-5 max-w-xl text-lg leading-relaxed text-ink/75">
                {BAU_KOORDINATOR.name}, unser Leiter Bauabteilung, kümmert sich um alles: Er holt Offerten ein, bietet die Handwerker auf, plant
                die Termine und behält die Kosten im Griff. Sie haben einen Ansprechpartner vom ersten Gespräch bis zur Übergabe.
              </p>
              <p className="mt-3 max-w-xl leading-relaxed text-ink/75">
                Für Planung und Ausführung arbeiten wir mit festen Partnern aus der Region, die unsere Qualitätsansprüche teilen.
              </p>

              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-[#d9b27a]/50 bg-white/[0.06] p-4">
                  <HardHat className="h-5 w-5 text-[#d9b27a]" strokeWidth={1.5} />
                  <div className="mt-3 font-semibold">{BAU_KOORDINATOR.name}</div>
                  <div className="text-sm text-ink/65">Koordination und Bauleitung · NoviDom</div>
                </div>
                {BAU_PARTNER.map((p) => {
                  const Icon = FACH_ICON[p.fach] ?? Handshake;
                  const inner = (
                    <>
                      <Icon className="h-5 w-5 text-[#d9b27a]" strokeWidth={1.5} />
                      <div className="mt-3 font-semibold">{p.name || p.fach}</div>
                      <div className="text-sm text-ink/65">
                        {p.name ? `${p.fach} · Partner${p.ort ? `, ${p.ort}` : ""}` : "Partnerbetrieb aus der Region"}
                      </div>
                    </>
                  );
                  return p.web ? (
                    <a key={p.fach} href={p.web} target="_blank" rel="noreferrer" className="rounded-2xl border border-white/15 bg-white/[0.04] p-4 transition-colors hover:border-[#d9b27a]">
                      {inner}
                    </a>
                  ) : (
                    <div key={p.fach} className="rounded-2xl border border-white/15 bg-white/[0.04] p-4">
                      {inner}
                    </div>
                  );
                })}
              </div>

              <div className="mt-auto pt-8">
                <Link
                  href="/leistungen/umbauen"
                  className="inline-flex items-center gap-2 rounded-full bg-[#d9b27a] px-6 py-3.5 text-sm font-semibold text-night transition-colors hover:bg-ink"
                >
                  Umbau besprechen <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          </Reveal>
        </div>

        {/* Partner werden */}
        <Reveal className="mt-6">
          <div className="flex flex-col gap-5 rounded-3xl border border-dashed border-amber/50 bg-ink p-7 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="max-w-2xl">
              <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-blueprint">Partner werden</div>
              <h3 className="mt-2 font-display text-2xl font-semibold leading-tight text-ivory">Gute Arbeit verdient gute Partner.</h3>
              <p className="mt-2 text-ivory-dim">
                Sie sind Handwerkerin, Planer oder Fachperson rund ums Wohnen und stehen für Qualität, Zuverlässigkeit und faire Preise? Dann
                lernen wir Sie gern kennen und erweitern unser Netzwerk mit Ihnen.
              </p>
            </div>
            <a
              href="mailto:verkaufen@novidom-immo.ch?subject=Partner%20werden%20bei%20NoviDom"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-night px-6 py-3.5 text-sm font-semibold text-ink transition-colors hover:bg-amber"
            >
              <Handshake className="h-4 w-4" /> Partner werden
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
