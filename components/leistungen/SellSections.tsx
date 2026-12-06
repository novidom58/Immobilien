import Link from "next/link";
import { ArrowRight, User, Users } from "lucide-react";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { ValuationField } from "@/components/hero/HeroEntry";
import { PEOPLE } from "@/components/sections/AboutJana";


/** Einstieg der Verkaufsseite: nur für Verkäufer, mit Bewertungsfeld. */
export function SellHero() {
  return (
    <section className="mx-auto max-w-5xl px-6 pb-16 pt-36 text-center lg:pt-44">
      <Link href="/#leistungen" className="block font-mono text-[11px] uppercase tracking-[0.2em] text-ivory-dim hover:text-ivory">
        ← Alle Leistungen
      </Link>
      <h1 className="mt-8 text-balance font-display text-[clamp(2.4rem,5.5vw,4.8rem)] font-normal leading-[1.05] tracking-[-0.03em] text-ivory">
        Ihre Immobilie verkaufen.
        <br />
        <em>Mit Bankwissen, persönlich begleitet.</em>
      </h1>
      <p className="mx-auto mt-6 max-w-2xl text-balance text-lg leading-relaxed text-ivory-dim">
        Von der Bewertung bis zum Notar: ein fester Ansprechpartner, geprüfte Käufer und eine faire Provision ab 0.95 %, nur im Erfolgsfall.
      </p>

      <div className="mx-auto mt-9 max-w-3xl">
        <ValuationField />
      </div>

    </section>
  );
}

const NICHE = [
  {
    icon: Users,
    title: "Erbengemeinschaften",
    text: "Mehrere Erben, unterschiedliche Wünsche, oft Zeitdruck. Wir sorgen für Ruhe und Klarheit.",
    points: [
      "Alle Erben erhalten jede Information gleichzeitig",
      "Neutrale Bewertung als gemeinsame Grundlage",
      "Bestehende Hypothek prüfen, Vorfälligkeit vermeiden",
      "Netzwerk zu Notaren, Steuer- und Erbrechtsfachleuten",
    ],
  },
  {
    icon: User,
    title: "Verkauf im Alter",
    text: "Das Haus wird zu gross, die Treppe zu steil. Wir nehmen uns Zeit und beziehen die Familie mit ein.",
    points: [
      "Behalten, übertragen oder verkaufen? Wir rechnen es durch",
      "Tragbarkeit nach der Pensionierung und Erbvorbezug",
      "Angehörige auf Wunsch bei jedem Schritt dabei",
      "Begleitung bis zum Umzug und beim Erlös",
    ],
  },
];

/** Unsere Nische: Erbengemeinschaften und Verkauf im Alter. */
export function SellNiche() {
  return (
    <section className="bg-ink py-28 lg:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <SectionLabel>Unsere Spezialität</SectionLabel>
        <h2 className="mt-6 max-w-3xl text-balance font-display text-3xl text-ivory lg:text-5xl">
          Erbengemeinschaften und <em>Verkauf im Alter.</em>
        </h2>
        <p className="mt-5 max-w-2xl text-lg text-ivory-dim">
          Hier zählt mehr als ein Inserat: Finanzierung, Steuern, Familie. Genau dafür bringen wir unser Wissen aus Bank und Versicherung mit.
        </p>
        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          {NICHE.map((n) => (
            <div key={n.title} className="rounded-3xl border border-line bg-white p-8">
              <n.icon className="h-7 w-7 text-amber" strokeWidth={1.5} />
              <h3 className="mt-5 font-display text-2xl text-ivory">{n.title}</h3>
              <p className="mt-2 text-ivory-dim">{n.text}</p>
              <ul className="mt-5 grid gap-2.5">
                {n.points.map((p) => (
                  <li key={p} className="flex items-start gap-2.5 text-sm text-ivory-dim">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber" />
                    {p}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Team. Kundenstimmen kommen dazu, sobald es echte Google-Bewertungen gibt. */
export function SellTeam() {
  return (
    <section className="bg-ink-2 py-28 lg:py-32">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <SectionLabel>Unser Team</SectionLabel>
        <h2 className="mt-6 max-w-3xl text-balance font-display text-3xl text-ivory lg:text-5xl">
          Menschen, <em>keine Hotline.</em>
        </h2>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PEOPLE.map((p) => (
            <div key={p.name} className="rounded-2xl border border-line bg-white p-5">
              <div className="flex aspect-[4/5] items-center justify-center rounded-xl bg-ink-3 font-display text-4xl text-ivory/25">
                {p.name
                  .split(" ")
                  .map((w) => w[0])
                  .join("")}
              </div>
              <div className="mt-4 font-display text-lg text-ivory">{p.name}</div>
              <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-amber">{p.role}</div>
            </div>
          ))}
        </div>

        <Link href="/immobilien" className="mt-8 inline-flex items-center gap-2 text-sm font-semibold text-ivory hover:text-amber">
          Unsere Objekte ansehen <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  );
}
