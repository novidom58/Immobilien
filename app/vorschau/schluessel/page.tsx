import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { DoorStory } from "@/components/keyhubs/DoorStory";
import { GoldLineKey } from "@/components/keyhubs/GoldLineKey";
import { KeyRing } from "@/components/keyhubs/KeyRing";
import { BrassKeyLazy } from "@/components/keyhubs/BrassKeyLazy";

// Interne Vorschau zum Vergleichen der Schlüssel-Varianten, nicht für Google.
export const metadata: Metadata = {
  title: "Vorschau Schlüssel-Varianten",
  robots: { index: false, follow: false },
};

function Label({ n, title, text }: { n: number; title: string; text: string }) {
  return (
    <div className="mx-auto max-w-3xl px-6 pb-10 pt-24 text-center">
      <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-blueprint">Variante {n}</div>
      <h2 className="mt-3 font-display text-3xl font-semibold text-ivory lg:text-4xl">{title}</h2>
      <p className="mx-auto mt-3 max-w-xl text-ivory-dim">{text}</p>
    </div>
  );
}

export default function KeyPreviewPage() {
  return (
    <>
      <Header />
      <main className="bg-ink pt-24">
        <div className="mx-auto max-w-3xl px-6 pt-16 text-center">
          <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-blueprint">Interne Vorschau</div>
          <h1 className="mt-3 font-display text-4xl font-semibold text-ivory lg:text-6xl">Vier Schlüssel zur Auswahl</h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-ivory-dim">
            Jede Variante ist voll klickbar. Ein Klick auf Verkaufen, Kaufen oder Umbauen spielt die Animation und öffnet die Seite.
          </p>
        </div>

        <Label n={1} title="Tür-Geschichte" text="Beim Scrollen fährt der Schlüssel ins Schloss, dreht sich, die Tür geht auf. Dahinter die drei Bereiche." />
        <DoorStory />

        <Label n={2} title="Goldlinie" text="Der Logo-Schlüssel zeichnet sich als Goldlinie, füllt sich, dann wandert der Bart zum gewählten Bereich." />
        <section className="bg-ink-2 px-6 py-16">
          <GoldLineKey />
        </section>

        <Label n={3} title="Schlüsselbund" text="Drei Logo-Schlüssel an einem Ring, einer pro Bereich. Zeigen hebt ihn an, Klick löst ihn und öffnet die Tür." />
        <section className="bg-ink-2 px-6 py-16">
          <KeyRing />
        </section>

        <Label n={4} title="Messing in 3D mit Goldlinie" text="Der Logo-Schlüssel zeichnet sich als Goldlinie, wird zum glänzenden Messing-Schlüssel, dreht sich und folgt der Maus. Echtes 3D im Browser." />
        <section className="bg-ink-2 px-6 py-16">
          <BrassKeyLazy />
        </section>
        <div className="h-24" />
      </main>
      <Footer />
    </>
  );
}
