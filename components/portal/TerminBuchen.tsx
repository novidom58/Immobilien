"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, Eye, X } from "lucide-react";

// Termin mit einem Klick: Bewertung über die bestehende Online-Buchung
// (Cal.com, Name und Mail vorausgefüllt), Besichtigung direkt beim Objekt
// mit drei Wunschterminen.

export type TerminObjekt = { id: string; title: string; city: string };

export function TerminBuchen({
  calLink,
  name,
  email,
  objekte,
}: {
  calLink?: string | null;
  name: string;
  email: string;
  objekte: TerminObjekt[];
}) {
  const [offen, setOffen] = useState(false);
  const src = calLink
    ? `https://cal.com/${calLink}?theme=light&hide_landing_page_details=1&name=${encodeURIComponent(name)}&email=${encodeURIComponent(email)}`
    : null;

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="flex flex-col rounded-[24px] border border-line bg-white p-5">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink-2 text-amber">
          <CalendarDays className="h-5 w-5" strokeWidth={1.7} />
        </span>
        <div className="mt-3 text-[17px] font-semibold text-ivory">Bewertungstermin</div>
        <p className="mt-1 flex-1 text-[13px] leading-snug text-ivory-dim">Persönlich bei Ihnen vor Ort, kostenlos und unverbindlich. Termin direkt wählen.</p>
        {src ? (
          <button
            type="button"
            onClick={() => setOffen((v) => !v)}
            className="mt-4 rounded-full bg-amber px-5 py-2.5 text-[13px] font-semibold text-white transition-shadow hover:shadow-[0_0_30px_-8px_rgba(143,106,57,0.5)]"
          >
            {offen ? "Kalender schliessen" : "Termin wählen"}
          </button>
        ) : (
          <a href="#nachrichten" className="mt-4 rounded-full bg-amber px-5 py-2.5 text-center text-[13px] font-semibold text-white">
            Termin per Nachricht anfragen
          </a>
        )}
      </div>

      <div className="flex flex-col rounded-[24px] border border-line bg-white p-5">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink-2 text-amber">
          <Eye className="h-5 w-5" strokeWidth={1.7} />
        </span>
        <div className="mt-3 text-[17px] font-semibold text-ivory">Besichtigung</div>
        {objekte.length ? (
          <ul className="mt-2 flex-1 divide-y divide-line">
            {objekte.map((o) => (
              <li key={o.id}>
                <Link href={`/immobilien/${o.id}#anfragen`} className="flex items-center justify-between gap-3 py-2.5 text-[13px] hover:text-amber">
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ivory">{o.title}</span>
                    <span className="block text-ivory-dim">{o.city}</span>
                  </span>
                  <span className="shrink-0 font-semibold text-amber">Anfragen →</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-1 flex-1 text-[13px] leading-snug text-ivory-dim">Merken Sie sich Objekte als Favorit, dann buchen Sie die Besichtigung hier mit einem Klick.</p>
        )}
        <Link href="/immobilien" className="mt-3 text-[13px] font-semibold text-amber">
          Alle Objekte ansehen →
        </Link>
      </div>

      {offen && src && (
        <div className="relative overflow-hidden rounded-[24px] border border-line bg-white sm:col-span-2">
          <button
            type="button"
            onClick={() => setOffen(false)}
            aria-label="Kalender schliessen"
            className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-ivory shadow"
          >
            <X className="h-4 w-4" />
          </button>
          <iframe src={src} title="Bewertungstermin buchen" className="h-[680px] w-full" loading="lazy" />
        </div>
      )}
    </div>
  );
}
