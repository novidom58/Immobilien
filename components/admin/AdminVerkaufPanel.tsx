"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import {
  addBesichtigung,
  addKaufangebot,
  addPreisvorschlag,
  listVerkauf,
  setAbschluss,
  withdrawKaufangebot,
  withdrawPreisvorschlag,
} from "@/app/admin/actions";

// Was der Verkäufer im Kundenportal sieht und beantwortet: Kaufangebote,
// Preisvorschläge, Besichtigungen und die Daten bis zur Übergabe.

type Angebot = {
  id: string;
  betrag_chf: number;
  kaeufer: string | null;
  finanzierung: string | null;
  status: string;
  gegen_chf: number | null;
  antwort: string | null;
  created_at: string;
};
type Vorschlag = { id: string; alt_chf: number | null; neu_chf: number; status: string; antwort: string | null; created_at: string };
type Termin = { id: string; starts_at: string; type: string; verkaeufer_status: string | null; verkaeufer_notiz: string | null };

const chf = (n: number | null | undefined) => (n ? `CHF ${n.toLocaleString("de-CH").replace(/,/g, "'")}` : "–");
const ANGEBOT_STATUS: Record<string, string> = {
  neu: "wartet auf Verkäufer",
  angenommen: "angenommen",
  abgelehnt: "abgelehnt",
  gegenangebot: "Gegenangebot",
  zurueckgezogen: "zurückgezogen",
};
const PREIS_STATUS: Record<string, string> = { offen: "wartet auf Freigabe", freigegeben: "freigegeben", abgelehnt: "abgelehnt", zurueckgezogen: "zurückgezogen" };

export function AdminVerkaufPanel({
  listingId,
  hasOwner,
  abschluss,
}: {
  listingId: string;
  hasOwner: boolean;
  abschluss?: { reservation?: string; notar?: string; notar_ort?: string; uebergabe?: string };
}) {
  const [open, setOpen] = useState(false);
  const [angebote, setAngebote] = useState<Angebot[]>([]);
  const [vorschlaege, setVorschlaege] = useState<Vorschlag[]>([]);
  const [termine, setTermine] = useState<Termin[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const load = useCallback(async () => {
    const res = await listVerkauf(listingId);
    setAngebote(res.angebote as Angebot[]);
    setVorschlaege(res.vorschlaege as Vorschlag[]);
    setTermine(res.termine as Termin[]);
    setError(res.error);
  }, [listingId]);

  useEffect(() => {
    if (!open) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Daten erst beim Aufklappen laden
    load();
  }, [open, load]);

  function run(fn: () => Promise<{ error: string | null }>, ok: string) {
    start(async () => {
      setError(null);
      setNote(null);
      const res = await fn();
      if (res.error) setError(res.error);
      else {
        setNote(hasOwner ? `${ok} Der Verkäufer wurde benachrichtigt.` : `${ok} (Kein Kunde zugewiesen, darum keine Benachrichtigung.)`);
        await load();
      }
    });
  }

  const grid = { display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))" } as const;

  return (
    <div className="mt-4" style={{ borderTop: "1px solid var(--border)", paddingTop: 16 }}>
      <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen((o) => !o)}>
        {open ? "▾" : "▸"} Verkauf im Kundenportal (Angebote, Preis, Besichtigungen, Abschluss)
      </button>
      {open && (
        <div style={{ display: "grid", gap: 18, marginTop: 12, fontSize: 13 }}>
          {!hasOwner && <p className="td-light">Hinweis: Diesem Objekt ist noch kein Kunde zugewiesen. Der Verkäufer sieht es erst nach der Zuweisung.</p>}

          {/* Kaufangebote */}
          <section>
            <div className="detail-label" style={{ marginBottom: 6 }}>
              Kaufangebote
            </div>
            {angebote.map((a) => (
              <div key={a.id} className="flex flex-wrap items-center gap-2" style={{ marginBottom: 4 }}>
                <b>{chf(a.betrag_chf)}</b>
                <span className="td-light">
                  {a.kaeufer ?? "Interessent"} · {ANGEBOT_STATUS[a.status] ?? a.status}
                  {a.gegen_chf ? ` (${chf(a.gegen_chf)})` : ""}
                  {a.antwort ? ` · «${a.antwort}»` : ""}
                </span>
                {(a.status === "neu" || a.status === "gegenangebot") && (
                  <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => run(() => withdrawKaufangebot(a.id), "Angebot zurückgezogen.")}>
                    Zurückziehen
                  </button>
                )}
              </div>
            ))}
            <form action={(fd) => run(() => addKaufangebot(listingId, fd), "Angebot ins Portal gelegt.")} style={grid}>
              <input name="betrag_chf" className="field-input" placeholder="Angebot CHF *" inputMode="numeric" required />
              <input name="kaeufer" className="field-input" placeholder="Käufer ohne Namen, z.B. Paar aus Basel" />
              <select name="finanzierung" className="field-select" defaultValue="">
                <option value="">Finanzierung</option>
                <option value="Bestätigt">Bestätigt</option>
                <option value="In Prüfung">In Prüfung</option>
                <option value="Eigenmittel bar">Ohne Hypothek</option>
                <option value="Offen">Offen</option>
              </select>
              <input name="gueltig_bis" type="date" className="field-input" aria-label="Gültig bis" />
              <input name="bedingungen" className="field-input" placeholder="Bedingungen, z.B. Übergabe ab 1.4." style={{ gridColumn: "1 / -1" }} />
              <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
                Angebot ins Portal
              </button>
            </form>
          </section>

          {/* Preisvorschlag */}
          <section>
            <div className="detail-label" style={{ marginBottom: 6 }}>
              Preisanpassung zur Freigabe
            </div>
            {vorschlaege.slice(0, 4).map((v) => (
              <div key={v.id} className="flex flex-wrap items-center gap-2" style={{ marginBottom: 4 }}>
                {chf(v.alt_chf)} → <b>{chf(v.neu_chf)}</b>
                <span className="td-light">
                  · {PREIS_STATUS[v.status] ?? v.status}
                  {v.antwort ? ` · «${v.antwort}»` : ""}
                </span>
                {v.status === "offen" && (
                  <button type="button" className="btn btn-ghost btn-sm" disabled={pending} onClick={() => run(() => withdrawPreisvorschlag(v.id), "Vorschlag zurückgezogen.")}>
                    Zurückziehen
                  </button>
                )}
              </div>
            ))}
            <form action={(fd) => run(() => addPreisvorschlag(listingId, fd), "Preisvorschlag ins Portal gelegt.")} style={grid}>
              <input name="neu_chf" className="field-input" placeholder="Neuer Preis CHF *" inputMode="numeric" required />
              <input name="begruendung" className="field-input" placeholder="Begründung (Feedback, Markt)" style={{ gridColumn: "span 2" }} />
              <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
                Zur Freigabe senden
              </button>
            </form>
            <p className="td-light" style={{ marginTop: 4 }}>
              Gibt der Verkäufer frei, wird der Preis im Inserat automatisch angepasst.
            </p>
          </section>

          {/* Besichtigungen */}
          <section>
            <div className="detail-label" style={{ marginBottom: 6 }}>
              Besichtigungen (Verkäufer sieht nur Datum und Zeit)
            </div>
            {termine.map((t) => (
              <div key={t.id} style={{ marginBottom: 4 }}>
                {new Date(t.starts_at).toLocaleString("de-CH", { weekday: "short", day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}{" "}
                <span className="td-light">
                  · {t.verkaeufer_status === "bestaetigt" ? "vom Verkäufer bestätigt" : t.verkaeufer_status === "passt_nicht" ? "passt dem Verkäufer nicht" : "noch nicht bestätigt"}
                  {t.verkaeufer_notiz ? ` · «${t.verkaeufer_notiz}»` : ""}
                </span>
              </div>
            ))}
            <form action={(fd) => run(() => addBesichtigung(listingId, fd), "Besichtigung eingetragen.")} style={grid}>
              <input name="date" type="date" className="field-input" required aria-label="Datum" />
              <input name="time" type="time" className="field-input" defaultValue="10:00" aria-label="Zeit" />
              <input name="notes" className="field-input" placeholder="Interne Notiz (Verkäufer sieht sie nicht)" />
              <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
                Besichtigung eintragen
              </button>
            </form>
          </section>

          {/* Abschluss */}
          <section>
            <div className="detail-label" style={{ marginBottom: 6 }}>
              Reservation, Notar, Übergabe
            </div>
            <form action={(fd) => run(() => setAbschluss(listingId, fd), "Daten gespeichert.")} style={grid}>
              <label>
                Reservation
                <input name="reservation" type="date" className="field-input" defaultValue={abschluss?.reservation} style={{ width: "100%" }} />
              </label>
              <label>
                Notartermin
                <input name="notar" type="date" className="field-input" defaultValue={abschluss?.notar} style={{ width: "100%" }} />
              </label>
              <label>
                Notariat / Ort
                <input name="notar_ort" className="field-input" defaultValue={abschluss?.notar_ort} style={{ width: "100%" }} />
              </label>
              <label>
                Übergabe
                <input name="uebergabe" type="date" className="field-input" defaultValue={abschluss?.uebergabe} style={{ width: "100%" }} />
              </label>
              <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
                Speichern
              </button>
            </form>
          </section>

          {note && <p>{note}</p>}
          {error && <p style={{ color: "var(--red)" }}>{error}</p>}
        </div>
      )}
    </div>
  );
}
