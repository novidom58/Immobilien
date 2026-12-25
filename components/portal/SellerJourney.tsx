import { Check } from "lucide-react";

// «Ihr Weg zum Verkauf»: wie der Käuferweg, Schritte aus den vorhandenen Daten
// (Bewertung, Mandat, Unterlagen, Inserat, Besichtigungen, Angebot, Notar, Übergabe).

export const SELLER_STEPS = [
  { key: "bewertung", title: "Bewertung", text: "Richtwert kennen, Marktwert persönlich besprechen.", href: "#eigentum" },
  { key: "mandat", title: "Mandat", text: "Verkaufsmandat online unterschreiben, dauert zwei Minuten.", href: "#mandat" },
  { key: "unterlagen", title: "Unterlagen", text: "Grundbuch, Pläne und Gebäudeversicherung hochladen.", href: "#unterlagen" },
  { key: "inserat", title: "Inserat online", text: "Fotos, 3D-Rundgang und Exposé, zuerst an vorgemerkte Käufer.", href: "#verkauf" },
  { key: "besichtigungen", title: "Besichti\u00adgungen", text: "Termine bestätigen, Feedback nach jeder Besichtigung lesen.", href: "#besichtigungen" },
  { key: "angebot", title: "Angebot", text: "Kaufangebote annehmen, ablehnen oder Gegenangebot machen.", href: "#angebote" },
  { key: "notar", title: "Notar", text: "Kaufvertrag beurkunden, wir begleiten Sie zum Termin.", href: "#abschluss" },
  { key: "uebergabe", title: "Übergabe", text: "Schlüssel übergeben, Protokoll erstellen, fertig.", href: "#abschluss" },
] as const;

export type SellerJourneyState = Partial<Record<(typeof SELLER_STEPS)[number]["key"], boolean>>;

/** Aktueller Schritt (1-basiert) und Titel, z.B. für die Kachel in der Übersicht. */
export function sellerStep(done: SellerJourneyState) {
  const i = SELLER_STEPS.findIndex((s) => !done[s.key]);
  if (i === -1) return { nr: SELLER_STEPS.length, title: "Verkauft", fertig: true };
  return { nr: i + 1, title: SELLER_STEPS[i].title, fertig: false };
}

export function SellerJourney({ done }: { done: SellerJourneyState }) {
  const current = SELLER_STEPS.findIndex((s) => !done[s.key]);
  const pct = Math.round(((current === -1 ? SELLER_STEPS.length : current) / SELLER_STEPS.length) * 100);
  return (
    <div>
      <div className="mb-3 flex items-center gap-3 px-1">
        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-2">
          <div className="h-full rounded-full bg-gradient-to-r from-amber to-amber-soft transition-[width] duration-700" style={{ width: `${pct}%` }} />
        </div>
        <span className="font-mono text-[11px] tabular-nums text-ivory-dim">{pct} %</span>
      </div>
      <ol className="grid gap-2 sm:grid-cols-8 sm:gap-1">
        {SELLER_STEPS.map((s, i) => {
          const isDone = Boolean(done[s.key]);
          const isCurrent = i === current;
          const body = (
            <>
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  isDone ? "bg-amber text-white" : isCurrent ? "border-2 border-amber bg-white text-amber" : "border border-line bg-white text-ivory-dim"
                }`}
              >
                {isDone ? <Check className="h-4 w-4" strokeWidth={2.5} /> : i + 1}
              </span>
              <span className="min-w-0">
                <span className={`block hyphens-auto text-sm font-semibold sm:text-[13px] ${isDone || isCurrent ? "text-ivory" : "text-ivory-dim"}`} lang="de">
                  {s.title}
                </span>
                {isCurrent && <span className="mt-0.5 block text-xs leading-snug text-ivory-dim">{s.text}</span>}
              </span>
            </>
          );
          return (
            <li key={s.key} className={`rounded-xl p-2 ${isCurrent ? "bg-white shadow-sm" : ""}`}>
              {!isDone ? (
                <a href={s.href} className="flex items-start gap-3 sm:flex-col sm:gap-2">
                  {body}
                </a>
              ) : (
                <div className="flex items-start gap-3 sm:flex-col sm:gap-2">{body}</div>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
