"use client";

import { useEffect, useState, useTransition } from "react";
import { createMandat, listMandate, withdrawMandat } from "@/app/admin/actions";

type Row = {
  id: string;
  objekt: string;
  status: string;
  created_at: string;
  signed_at: string | null;
  signed_name: string | null;
  provision_pct: number | null;
  laufzeit_monate: number;
};

const STATUS: Record<string, string> = { offen: "Zur Unterschrift im Portal", unterschrieben: "Unterschrieben", zurueckgezogen: "Zurückgezogen" };

/** Verkaufsmandat zur Unterschrift ins Kundenportal legen und Status sehen. */
export function AdminMandatePanel({ customerId, defaultObjekt }: { customerId: string; defaultObjekt?: string }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [pending, start] = useTransition();

  useEffect(() => {
    let alive = true;
    listMandate(customerId).then((res) => {
      if (!alive) return;
      setRows(res.rows as Row[]);
      if (res.error) setError(res.error);
    });
    return () => {
      alive = false;
    };
  }, [customerId, reload]);

  return (
    <div style={{ marginTop: 10 }}>
      {rows.length > 0 && (
        <ul style={{ display: "grid", gap: 4, fontSize: 12, marginBottom: 6 }}>
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-2">
              <b>Mandat</b> {r.objekt}
              <span className="td-light">
                · {STATUS[r.status] ?? r.status}
                {r.signed_at ? ` am ${new Date(r.signed_at).toLocaleDateString("de-CH")} (${r.signed_name})` : ` seit ${new Date(r.created_at).toLocaleDateString("de-CH")}`}
              </span>
              {r.status === "offen" && (
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      if (!confirm("Mandat zurückziehen? Der Kunde kann es dann nicht mehr unterschreiben.")) return;
                      const res = await withdrawMandat(r.id);
                      if (res.error) setError(res.error);
                      setReload((k) => k + 1);
                    })
                  }
                >
                  Zurückziehen
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!open ? (
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}>
          + Verkaufsmandat zur Unterschrift ins Portal
        </button>
      ) : (
        <form
          action={(fd) =>
            start(async () => {
              setError(null);
              const res = await createMandat(customerId, fd);
              if (res.error) setError(res.error);
              else {
                setOpen(false);
                setNote(res.mailed ? "Mandat bereit, der Kunde wurde per Mail benachrichtigt." : "Mandat bereit. Keine Mail verschickt (E-Mail oder Mail-Dienst fehlt).");
                setReload((k) => k + 1);
              }
            })
          }
          style={{ display: "grid", gap: 8, gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", marginTop: 8 }}
        >
          <input name="objekt" className="field-input" placeholder="Objekt (Adresse)" defaultValue={defaultObjekt} required style={{ gridColumn: "1 / -1" }} />
          <input name="preis_chf" className="field-input" placeholder="Angebotspreis CHF" inputMode="numeric" />
          <input name="provision_pct" className="field-input" placeholder="Provision % (z.B. 0.95)" inputMode="decimal" />
          <input name="provision_min_chf" className="field-input" placeholder="Mindestprovision CHF (optional)" inputMode="numeric" />
          <input name="laufzeit_monate" className="field-input" placeholder="Laufzeit Monate" defaultValue="6" inputMode="numeric" />
          <label style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 6 }}>
            <input type="checkbox" name="exklusiv" defaultChecked /> Exklusiv
          </label>
          <textarea name="vereinbarungen" className="field-input" placeholder="Besondere Vereinbarungen (optional)" rows={2} style={{ gridColumn: "1 / -1" }} />
          <label style={{ fontSize: 11, gridColumn: "1 / -1" }}>
            Mandat als PDF (optional, wird dem Kunden zum Lesen gezeigt)
            <input name="file" type="file" accept="application/pdf" className="field-input" style={{ width: "100%" }} />
          </label>
          <div className="flex gap-2" style={{ gridColumn: "1 / -1" }}>
            <button type="submit" className="btn btn-primary btn-sm" disabled={pending}>
              {pending ? "Wird gespeichert…" : "Ins Portal legen und Kunde benachrichtigen"}
            </button>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setOpen(false)}>
              Abbrechen
            </button>
          </div>
        </form>
      )}
      {note && <p style={{ fontSize: 12, marginTop: 6 }}>{note}</p>}
      {error && <p style={{ fontSize: 12, marginTop: 6, color: "#b91c1c" }}>{error}</p>}
    </div>
  );
}
