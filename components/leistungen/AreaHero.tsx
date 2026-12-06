import Link from "next/link";
import { ArrowRight, Home as HomeIcon, type LucideIcon } from "lucide-react";

export type AreaTile = { icon: LucideIcon; title: string; text: string; href: string };

/**
 * Kopf jeder Leistungsseite: Titel, ein Satz, darunter die Anliegen als
 * Kacheln (wie auf der Startseite). Ein Klick führt direkt zum passenden Teil.
 */
export function AreaHero({
  headline,
  accent,
  intro,
  tiles,
  hypo = false,
}: {
  headline: string;
  accent: string;
  intro: string;
  tiles: AreaTile[];
  hypo?: boolean;
}) {
  return (
    <section className="mx-auto max-w-5xl px-6 pb-16 pt-36 text-center lg:pt-44">
      <Link href="/#leistungen" className="block font-mono text-[11px] uppercase tracking-[0.2em] text-ivory-dim hover:text-ivory">
        ← Alle Leistungen
      </Link>
      {hypo && (
        <div className="mx-auto mt-6 inline-flex items-center gap-2.5 rounded-full border border-line bg-white px-4 py-2 text-sm text-ivory-dim shadow-sm">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-amber text-white">
            <HomeIcon className="h-3.5 w-3.5" strokeWidth={2.5} />
          </span>
          <span>
            In Partnerschaft mit{" "}
            <span className="font-extrabold tracking-tight text-ivory">
              Hypo<span className="text-amber">Casa</span>
            </span>
          </span>
        </div>
      )}
      <h1 className="mt-8 text-balance font-display text-[clamp(2.4rem,5.5vw,4.8rem)] font-normal leading-[1.05] tracking-[-0.03em] text-ivory">
        {headline}
        <br />
        <em>{accent}</em>
      </h1>
      <p className="mx-auto mt-6 max-w-2xl text-balance text-lg leading-relaxed text-ivory-dim">{intro}</p>

      <div className={`mx-auto mt-10 grid gap-3 ${tiles.length === 4 ? "max-w-4xl grid-cols-2 lg:grid-cols-4" : "max-w-4xl sm:grid-cols-3"}`}>
        {tiles.map((t) =>
          tiles.length === 4 ? (
            <Link
              key={t.title}
              href={t.href}
              className="group flex flex-col items-center gap-2 rounded-2xl border border-line bg-white px-3 py-5 text-center transition-all hover:-translate-y-0.5 hover:border-amber/60"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-full border border-line text-amber transition-colors group-hover:border-amber">
                <t.icon className="h-5 w-5" strokeWidth={1.5} />
              </span>
              <span className="font-display text-base font-semibold text-ivory">{t.title}</span>
              <span className="text-xs leading-snug text-ivory-dim">{t.text}</span>
            </Link>
          ) : (
            <Link
              key={t.title}
              href={t.href}
              className="group flex items-center gap-4 rounded-2xl border border-line bg-white p-5 text-left transition-all hover:-translate-y-0.5 hover:border-amber/60"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-line text-amber transition-colors group-hover:border-amber">
                <t.icon className="h-5 w-5" strokeWidth={1.5} />
              </span>
              <span className="flex-1">
                <span className="block font-display text-base font-semibold text-ivory">{t.title}</span>
                <span className="block text-xs leading-snug text-ivory-dim">{t.text}</span>
              </span>
              <ArrowRight className="h-4 w-4 shrink-0 text-ivory-dim transition-transform group-hover:translate-x-1" />
            </Link>
          )
        )}
      </div>
    </section>
  );
}
