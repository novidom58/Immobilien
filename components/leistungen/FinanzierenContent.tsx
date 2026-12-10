import { ArrowRight, BadgeCheck, BellRing, Calculator, Check, Home, KeyRound, Leaf, PiggyBank, RefreshCw, TrendingUp } from "lucide-react";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { SaronAlarm } from "./SaronAlarm";

// Aufbau und Inhalte wie hypocasa.ch/hypotheken, damit beide Seiten gleich
// aufgebaut sind. Zahlen und Fallbeispiele sind Angaben von HypoCasa.

const SERVICES = [
  { icon: Home, tag: "Kernleistung", title: "Kauf", text: "Tragbarkeit, Eigenmittel, Vergleich über 50+ Anbieter und Finanzierungsbestätigung innert 24 Stunden." },
  { icon: RefreshCw, title: "Verlängerung", text: "Nicht einfach die Offerte der Hausbank unterschreiben: bis zu 18 Monate im Voraus bessere Konditionen holen." },
  { icon: TrendingUp, title: "Aufstockung", text: "Mehr Hypothek für Umbau oder energetische Sanierung, mit geprüfter Belehnung und Tragbarkeit." },
  { icon: BellRing, tag: "Von HypoCasa entwickelt", title: "SARON-Alarm", text: "Sie bestimmen die Zinsgrenze, wir überwachen die Festhypothekarzinsen. Sie entscheiden, wann Sie wechseln." },
  { icon: PiggyBank, title: "Pensionskasse & 3a", text: "Vorbezug oder Verpfändung, indirekte Amortisation über die Säule 3a: steuerlich durchdacht." },
  { icon: Calculator, title: "Kaufpreis-Check", text: "Banken belehnen nur bis zum Schätzwert. Der Preis wird geprüft, bevor Sie ein Angebot machen." },
  { icon: KeyRound, title: "Immobilie gleich mit dabei", text: "Suchen oder verkaufen mit NoviDom: Finanzierung und Immobilie aus einer Hand, ohne Umwege." },
  { icon: Leaf, tag: "Neu", title: "Nachhaltig finanzieren", text: "Grüne Hypothek, Sanierung, Fördergelder und Steuern: Beratung auch zur Energieeffizienz Ihres Eigenheims." },
];

const CHECKS = [
  { title: "Einkommen & Tragbarkeit", text: "Gerechnet mit den banküblichen Vorgaben, realistisch statt geschönt." },
  { title: "Eigenkapital & Belehnung", text: "Wie viel Eigenmittel nötig sind und was sich über die Pensionskasse abdecken lässt." },
  { title: "PK-Vorbezug & 3. Säule", text: "Wie Sie Vorsorgegelder optimal und steuerschonend einsetzen." },
  { title: "Kaufpreis & Schätzwert", text: "Ihr Wunschpreis abgeglichen mit dem, was Banken tatsächlich finanzieren." },
];

const STEPS = [
  { title: "Analyse", text: "Kurz anfragen, HypoCasa ruft zurück. Im Gespräch klären Sie Einkommen, Eigenmittel und Pläne." },
  { title: "Strategie", text: "Festhypothek, SARON oder Mix, PK und 3a von Anfang an mitgeplant." },
  { title: "Vergleich", text: "50+ Anbieter, mindestens drei Offerten nebeneinander." },
  { title: "Bestätigung", text: "Innert 24 Stunden, damit Sie sofort handeln können." },
  { title: "Begleitung", text: "Notar, Auszahlung und danach SARON-Alarm und Ablauf-Wächter." },
];

const ENERGY = [
  {
    title: "Grüne Hypothek",
    text: "Viele Banken und Versicherungen gewähren für energieeffiziente Gebäude, zum Beispiel mit Minergie-Label oder guter GEAK-Klasse, eine Zinsvergünstigung.",
  },
  {
    title: "Sanierung finanzieren",
    text: "Heizungsersatz, Dämmung, neue Fenster oder Photovoltaik: Lässt sich die Investition über eine Aufstockung finanzieren, und wie verändert sich die Tragbarkeit?",
  },
  {
    title: "Fördergelder & Steuern",
    text: "Bund, Kantone und Gemeinden unterstützen energetische Sanierungen, etwa über das Gebäudeprogramm. Gesuche meist vor Baubeginn einreichen.",
  },
  {
    title: "Wert & Tragbarkeit",
    text: "Tiefere Energiekosten entlasten Ihr Budget, und energieeffiziente Liegenschaften gelten als wertbeständiger.",
  },
];

const CASES = [
  {
    name: "Familie B.",
    meta: "Erstkäufer · Deutschschweiz",
    big: "CHF 22'000",
    bigLabel: "Ersparnis über 10 Jahre",
    steps: [
      "Angebot der Hausbank, aber kein Marktüberblick.",
      "Vergleich von 12 Anbietern, Verhandlung, 3a-Optimierung für indirekte Amortisation.",
      "0.42 % tieferer Zins plus Steuerersparnis von CHF 2'400 pro Jahr.",
    ],
  },
  {
    name: "Herr S.",
    meta: "Selbständig · Aarau",
    big: "48 h",
    bigLabel: "bis zur Finanzierungsbestätigung",
    steps: [
      "Zwei Banken lehnten ab, das Traumobjekt drohte verloren zu gehen.",
      "Dossier mit den richtigen Kennzahlen aufbereitet, gezielt an spezialisierte Partner.",
      "Bestätigung innert 48 Stunden, Objekt reserviert.",
    ],
  },
];

const card = "rounded-[24px] border border-line bg-white p-6 shadow-[0_15px_70px_rgba(61,53,34,0.06)] lg:p-8";

export function FinanzierenContent() {
  return (
    <>
      {/* 3. Leistungen */}
      <section id="leistungen" className="mx-auto max-w-7xl scroll-mt-24 px-6 py-24 lg:px-10">
        <SectionLabel>Leistungen</SectionLabel>
        <h2 className="mt-6 max-w-3xl font-display text-3xl text-ivory lg:text-5xl">
          Für jede Situation <em>die passende Hypothek.</em>
        </h2>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s, i) => (
            <div key={s.title} className={`rounded-[22px] border p-6 ${i === 0 ? "border-amber/40 bg-ink-2" : "border-line bg-white"}`}>
              <s.icon className="h-6 w-6 text-amber" strokeWidth={1.5} />
              {s.tag && <div className="mt-4 font-mono text-[10px] uppercase tracking-[0.18em] text-amber">{s.tag}</div>}
              <h3 className={`font-display text-xl text-ivory ${s.tag ? "mt-1" : "mt-4"}`}>{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ivory-dim">{s.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Individuelle Prüfung */}
      <section id="analyse" className="scroll-mt-24 bg-ink-2 py-24">
        <div className="mx-auto grid max-w-7xl gap-10 px-6 lg:grid-cols-[1.2fr_1fr] lg:px-10">
          <div>
            <SectionLabel>Individuelle Prüfung</SectionLabel>
            <h2 className="mt-6 font-display text-3xl text-ivory lg:text-5xl">
              Wie viel Eigenheim <em>ist möglich?</em>
            </h2>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-ivory-dim">
              Statt eines anonymen Online-Rechners eine echte, individuelle Tragbarkeitsprüfung, abgestimmt auf Ihre Situation. Genauer, ehrlicher und mit
              allem, was ein Schieberegler nicht kennt.
            </p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {CHECKS.map((c) => (
                <li key={c.title} className="flex gap-3">
                  <Check className="mt-0.5 h-5 w-5 shrink-0 text-amber" strokeWidth={2} />
                  <span>
                    <span className="block font-semibold text-ivory">{c.title}</span>
                    <span className="text-sm text-ivory-dim">{c.text}</span>
                  </span>
                </li>
              ))}
            </ul>
            <a href="#kontakt" className="mt-8 inline-flex items-center gap-2 rounded-full bg-night px-7 py-4 text-sm font-semibold text-ink hover:bg-amber">
              Persönliche Prüfung anfragen <ArrowRight className="h-4 w-4" />
            </a>
          </div>
          <div className={`${card} self-start`}>
            <BadgeCheck className="h-8 w-8 text-amber" strokeWidth={1.5} />
            <h3 className="mt-5 font-display text-2xl text-ivory">Finanzierungsbestätigung</h3>
            <p className="mt-3 text-ivory-dim">
              Nach Ihrem Erstgespräch erhalten Sie innert eines Werktages eine verbindliche Bestätigung, damit Sie sofort handeln können, wenn die richtige
              Immobilie auftaucht.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3 border-t border-line pt-6">
              <div>
                <div className="font-display text-3xl text-ivory">50+</div>
                <div className="text-xs text-ivory-dim">Banken, Versicherungen, Pensionskassen</div>
              </div>
              <div>
                <div className="font-display text-3xl text-ivory">24 h</div>
                <div className="text-xs text-ivory-dim">bis zur Bestätigung</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Ablauf */}
      <section className="mx-auto max-w-7xl px-6 py-24 lg:px-10">
        <SectionLabel>Ablauf</SectionLabel>
        <h2 className="mt-6 font-display text-3xl text-ivory lg:text-5xl">
          Von der Anfrage <em>bis zum Schlüssel.</em>
        </h2>
        <ol className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {STEPS.map((s, i) => (
            <li key={s.title} className="border-t-2 border-amber pt-5">
              <span className="font-mono text-xs tracking-[0.2em] text-amber">{String(i + 1).padStart(2, "0")}</span>
              <h3 className="mt-2 font-display text-xl text-ivory">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ivory-dim">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* 6. Energieeffizient */}
      <section className="bg-ink-2 py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <SectionLabel>Nachhaltig finanzieren</SectionLabel>
          <h2 className="mt-6 max-w-3xl font-display text-3xl text-ivory lg:text-5xl">
            Energieeffizient wohnen. <em>Klüger finanzieren.</em>
          </h2>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {ENERGY.map((e) => (
              <div key={e.title} className="rounded-[22px] border border-line bg-white p-6">
                <Leaf className="h-6 w-6 text-amber" strokeWidth={1.5} />
                <h3 className="mt-4 font-display text-xl text-ivory">{e.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-ivory-dim">{e.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href="#kontakt" className="inline-flex items-center gap-2 rounded-full bg-night px-7 py-4 text-sm font-semibold text-ink hover:bg-amber">
              Nachhaltige Finanzierung besprechen <ArrowRight className="h-4 w-4" />
            </a>
            <p className="max-w-xl text-xs text-ivory-dim">
              Zinsvergünstigungen, Förderbeiträge und Steuerabzüge unterscheiden sich je nach Anbieter, Kanton und Objekt. Die Möglichkeiten für Ihre Situation
              klären wir im Gespräch.
            </p>
          </div>
        </div>
      </section>

      {/* 7. SARON-Alarm mit Handy-Animation */}
      <SaronAlarm />

      {/* Fallbeispiele */}
      <section className="mx-auto max-w-7xl px-6 py-24 lg:px-10">
        <SectionLabel>Fallbeispiele</SectionLabel>
        <h2 className="mt-6 font-display text-3xl text-ivory lg:text-5xl">
          Echte Situationen. <em>Echte Lösungen.</em>
        </h2>
        <div className="mt-12 grid gap-5 lg:grid-cols-2">
          {CASES.map((c) => (
            <div key={c.name} className={card}>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <div className="font-display text-2xl text-ivory">{c.name}</div>
                  <div className="text-sm text-ivory-dim">{c.meta}</div>
                </div>
                <div className="text-right">
                  <div className="font-display text-3xl text-amber">{c.big}</div>
                  <div className="text-xs text-ivory-dim">{c.bigLabel}</div>
                </div>
              </div>
              <ol className="mt-6 space-y-3 border-t border-line pt-5">
                {["Ausgangslage", "Lösung", "Ergebnis"].map((label, i) => (
                  <li key={label} className="grid grid-cols-[110px_1fr] gap-3 text-sm">
                    <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-amber">{label}</span>
                    <span className="text-ivory-dim">{c.steps[i]}</span>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-ivory-dim/70">Fallbeispiele von HypoCasa, Namen gekürzt.</p>
      </section>
    </>
  );
}
