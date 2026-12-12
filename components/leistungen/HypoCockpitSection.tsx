import { CalendarClock, Mail, Percent } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { HypoCockpit } from "@/components/portal/HypoCockpit";
import type { Richtzins } from "@/lib/hypothek";

// Hypotheken-Cockpit auf der Finanzieren-Seite: ohne Login ausprobieren,
// im Kundenportal speichern und jeden Monat den Bericht erhalten.

const PUNKTE = [
  { icon: Percent, title: "Alle Tranchen auf einen Blick", text: "Summe, Ø Zins, Zinskosten pro Monat und Belehnung." },
  { icon: CalendarClock, title: "Kein Ablauf verpasst", text: "Zeitstrahl der Abläufe, rot ab 12 Monaten vor dem Ende." },
  { icon: Mail, title: "Jeden Monat automatisch", text: "Hypotheken-Bericht mit Marktvergleich per Mail, kostenlos." },
];

export async function HypoCockpitSection() {
  let zinsen: Richtzins[] = [];
  const supabase = await createClient();
  if (supabase) {
    const { data } = await supabase.from("zinssaetze").select("laufzeit, zins");
    zinsen = ((data ?? []) as { laufzeit: string; zins: number }[]).map((z) => ({ laufzeit: z.laufzeit, zins: Number(z.zins) }));
  }
  return (
    <section id="cockpit" className="mx-auto max-w-7xl scroll-mt-24 px-6 py-24 lg:px-10">
      <div className="grid gap-12 lg:grid-cols-[0.8fr_1.2fr]">
        <div>
          <SectionLabel>Hypotheken-Cockpit</SectionLabel>
          <h2 className="mt-6 font-display text-3xl font-semibold text-ivory lg:text-5xl">
            Ihre Hypothek. <span className="text-amber">Immer im Blick.</span>
          </h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ivory-dim">
            Tragen Sie Ihre Tranchen ein und sehen Sie sofort, was Ihre Hypothek kostet, wann sie ausläuft und wie sie zu den heutigen Zinsen steht.
          </p>
          <ul className="mt-8 grid gap-3">
            {PUNKTE.map((p) => (
              <li key={p.title} className="flex items-start gap-3 rounded-2xl border border-line bg-white p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ink-2 text-amber">
                  <p.icon className="h-4 w-4" strokeWidth={1.75} />
                </span>
                <span>
                  <span className="block font-semibold text-ivory">{p.title}</span>
                  <span className="block text-sm text-ivory-dim">{p.text}</span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-ivory-dim">Ihre Angaben bleiben bei Ihnen. An HypoCasa geht nur etwas, wenn Sie einen Vergleich anfragen und das Häkchen setzen.</p>
        </div>
        <HypoCockpit initial={null} zinsen={zinsen} wert={null} mode="gast" />
      </div>
    </section>
  );
}
