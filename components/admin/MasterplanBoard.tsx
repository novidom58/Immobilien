"use client";

import { useState, useTransition, type KeyboardEvent } from "react";
import Link from "next/link";
import { KENNZAHLEN, PHASEN, type KennzahlKey, type MasterplanItem } from "@/lib/masterplan";
import { deleteMasterplanItem, saveMasterplanItem, seedMasterplan } from "@/app/admin/(dashboard)/masterplan/actions";

const STATUS = {
  offen: { label: "Offen", cls: "badge badge-muted" },
  laeuft: { label: "Läuft", cls: "badge badge-gold" },
  erledigt: { label: "Erledigt", cls: "badge badge-green" },
} as const;
const NEXT = { offen: "laeuft", laeuft: "erledigt", erledigt: "offen" } as const;

function Balken({ pct, farbe = "#8f6a39" }: { pct: number; farbe?: string }) {
  return (
    <div style={{ height: 8, borderRadius: 99, background: "rgba(127,127,127,.18)", overflow: "hidden" }}>
      <div style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: "100%", background: farbe, borderRadius: 99, transition: "width .4s" }} />
    </div>
  );
}

const heute = () => new Date().toISOString().slice(0, 10);
const datum = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("de-CH", { day: "numeric", month: "short" });

/** Masterplan: Gesamtfortschritt, Kennzahlen mit Ziel, Aufgaben je Phase, Backup-Plan. */
export function MasterplanBoard({
  initial,
  werte,
  team,
  istPartner,
}: {
  initial: MasterplanItem[];
  werte: Record<KennzahlKey, number>;
  team: string[];
  istPartner: boolean;
}) {
  const [items, setItems] = useState(initial);
  const [fehler, setFehler] = useState<string | null>(null);
  const [neu, setNeu] = useState<Record<string, string>>({});
  const [offen, setOffen] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const aufgaben = items.filter((i) => i.art === "aufgabe");
  const kennzahlen = items.filter((i) => i.art === "kennzahl");
  const gesamt = aufgaben.length ? Math.round(aufgaben.reduce((s, a) => s + a.fortschritt, 0) / aufgaben.length) : 0;
  const erledigt = aufgaben.filter((a) => a.status === "erledigt").length;
  const phasen: string[] = [...PHASEN.map((p) => p.name as string), ...new Set(aufgaben.map((a) => a.phase).filter((p) => !PHASEN.some((x) => x.name === p)))];

  function speichern(id: string, felder: Partial<MasterplanItem>) {
    const vorher = items;
    setItems((l) =>
      l.map((i) => {
        if (i.id !== id) return i;
        const n = { ...i, ...felder };
        if (felder.status === "erledigt") n.fortschritt = 100;
        if (felder.fortschritt === 100 && !felder.status) n.status = "erledigt";
        if (felder.fortschritt !== undefined && felder.fortschritt < 100 && i.status === "erledigt") n.status = "laeuft";
        return n;
      }),
    );
    const extra = felder.fortschritt !== undefined && felder.fortschritt < 100 && vorher.find((i) => i.id === id)?.status === "erledigt" ? { status: "laeuft" as const } : {};
    start(async () => {
      const r = await saveMasterplanItem(id, { ...felder, ...extra });
      if (r.error) {
        setFehler(r.error);
        setItems(vorher);
      } else setFehler(null);
    });
  }

  function hinzufuegen(phase: string) {
    const titel = (neu[phase] ?? "").trim();
    if (!titel) return;
    setNeu((n) => ({ ...n, [phase]: "" }));
    start(async () => {
      const r = await saveMasterplanItem(null, { phase, titel, sort: aufgaben.length + 1 });
      if (r.error || !r.item) setFehler(r.error ?? "Konnte nicht speichern.");
      else setItems((l) => [...l, r.item!]);
    });
  }

  function loeschen(id: string) {
    if (!window.confirm("Diesen Eintrag löschen?")) return;
    const vorher = items;
    setItems((l) => l.filter((i) => i.id !== id));
    start(async () => {
      const r = await deleteMasterplanItem(id);
      if (r.error) {
        setFehler(r.error);
        setItems(vorher);
      }
    });
  }

  if (items.length === 0) {
    return (
      <div className="card empty">
        <div className="empty-icon">🗺️</div>
        <div className="empty-text">Noch kein Masterplan</div>
        <div className="empty-sub">Übernehmen Sie den 90-Tage-Plan aus dem Strategie-Review: 6 Kennzahlen und 27 Aufgaben, danach frei anpassbar.</div>
        <button
          type="button"
          className="btn btn-gold"
          style={{ marginTop: 16 }}
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await seedMasterplan();
              if (r.error) setFehler(r.error);
              else window.location.reload();
            })
          }
        >
          {pending ? "Wird angelegt…" : "90-Tage-Plan übernehmen"}
        </button>
        {fehler && <p style={{ color: "#c0392b", fontSize: 13, marginTop: 10 }}>{fehler}</p>}
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      {fehler && (
        <div className="card" style={{ padding: "10px 14px", color: "#c0392b", fontSize: 13 }}>
          {fehler}
        </div>
      )}

      {/* Gesamtfortschritt */}
      <div className="card" style={{ padding: 18 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
          <div>
            <div className="card-title">Gesamtfortschritt</div>
            <div className="card-sub">
              {erledigt} von {aufgaben.length} Aufgaben erledigt
            </div>
          </div>
          <div style={{ fontSize: 32, fontWeight: 700 }}>{gesamt} %</div>
        </div>
        <div style={{ marginTop: 12 }}>
          <Balken pct={gesamt} />
        </div>
      </div>

      {/* Kennzahlen */}
      <div className="kpi-grid">
        {kennzahlen.map((k) => {
          const def = KENNZAHLEN.find((d) => d.key === k.kennzahl);
          const ist = k.kennzahl ? (werte[k.kennzahl as KennzahlKey] ?? 0) : 0;
          const ziel = k.zielwert ?? 0;
          const pct = ziel ? Math.round((ist / ziel) * 100) : 0;
          return (
            <div key={k.id} className="kpi">
              <div className="kpi-label">{k.titel}</div>
              <div className="kpi-num">
                {ist}
                <span style={{ fontSize: 14, fontWeight: 500, opacity: 0.6 }}>
                  {" "}
                  /{" "}
                  <input
                    aria-label={`Ziel ${k.titel}`}
                    type="number"
                    min={0}
                    defaultValue={ziel}
                    onBlur={(e) => Number(e.target.value) !== ziel && speichern(k.id, { zielwert: Number(e.target.value) })}
                    style={{ width: 56, background: "transparent", border: "1px dashed rgba(127,127,127,.4)", borderRadius: 6, padding: "1px 4px", font: "inherit" }}
                  />
                </span>
              </div>
              <div style={{ margin: "8px 0 4px" }}>
                <Balken pct={pct} farbe={pct >= 100 ? "#2f855a" : "#8f6a39"} />
              </div>
              <div className="kpi-sub">
                {def?.hinweis ?? ""} · {pct} %
              </div>
            </div>
          );
        })}
      </div>

      {/* Phasen */}
      {phasen.map((name) => {
        const info = PHASEN.find((p) => p.name === name);
        const liste = aufgaben.filter((a) => a.phase === name).sort((a, b) => a.sort - b.sort);
        const pct = liste.length ? Math.round(liste.reduce((s, a) => s + a.fortschritt, 0) / liste.length) : 0;
        return (
          <div key={name} className="card" style={{ padding: 0, overflow: "hidden" }}>
            <div style={{ padding: "14px 18px", borderBottom: "1px solid rgba(127,127,127,.15)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
                <div>
                  <div className="card-title">{name}</div>
                  {info && (
                    <div className="card-sub">
                      {info.zeit} · Ziel: {info.ziel}
                    </div>
                  )}
                </div>
                <div style={{ fontWeight: 700 }}>{pct} %</div>
              </div>
              <div style={{ marginTop: 10 }}>
                <Balken pct={pct} farbe={pct === 100 ? "#2f855a" : "#8f6a39"} />
              </div>
            </div>

            {liste.map((a) => {
              const ueberfaellig = a.faellig && a.status !== "erledigt" && a.faellig < heute();
              return (
                <div key={a.id} style={{ padding: "10px 18px", borderBottom: "1px solid rgba(127,127,127,.1)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                    <button
                      type="button"
                      className={STATUS[a.status].cls}
                      style={{ cursor: "pointer", border: 0, minWidth: 74 }}
                      onClick={() => speichern(a.id, { status: NEXT[a.status] })}
                      title="Status wechseln"
                    >
                      {STATUS[a.status].label}
                    </button>
                    <button
                      type="button"
                      onClick={() => setOffen(offen === a.id ? null : a.id)}
                      style={{
                        flex: "1 1 220px",
                        textAlign: "left",
                        background: "none",
                        border: 0,
                        padding: 0,
                        fontSize: 14,
                        fontWeight: 600,
                        cursor: "pointer",
                        textDecoration: a.status === "erledigt" ? "line-through" : "none",
                        opacity: a.status === "erledigt" ? 0.6 : 1,
                      }}
                    >
                      {a.titel}
                    </button>
                    <select
                      aria-label="Verantwortlich"
                      className="filter-select"
                      value={a.verantwortlich ?? ""}
                      onChange={(e) => speichern(a.id, { verantwortlich: e.target.value || null })}
                      style={{ fontSize: 12 }}
                    >
                      <option value="">Wer?</option>
                      {team.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                      <option value="Alle">Alle</option>
                    </select>
                    <span style={{ fontSize: 12, minWidth: 64, color: ueberfaellig ? "#c0392b" : undefined, opacity: ueberfaellig ? 1 : 0.7 }}>
                      {a.faellig ? datum(a.faellig) : "kein Termin"}
                    </span>
                    <input
                      aria-label="Fortschritt"
                      type="range"
                      min={0}
                      max={100}
                      step={10}
                      value={a.fortschritt}
                      onChange={(e) => setItems((l) => l.map((i) => (i.id === a.id ? { ...i, fortschritt: Number(e.target.value) } : i)))}
                      onPointerUp={(e) => speichern(a.id, { fortschritt: Number((e.target as HTMLInputElement).value) })}
                      onKeyUp={(e) => speichern(a.id, { fortschritt: Number((e.target as HTMLInputElement).value) })}
                      style={{ width: 110, accentColor: "#8f6a39" }}
                    />
                    <span style={{ fontSize: 12, width: 36, textAlign: "right" }}>{a.fortschritt} %</span>
                  </div>
                  {offen === a.id && (
                    <div style={{ display: "grid", gap: 8, marginTop: 10, paddingLeft: 84 }}>
                      <input
                        className="field-input"
                        defaultValue={a.titel}
                        aria-label="Titel"
                        onBlur={(e) => e.target.value.trim() && e.target.value !== a.titel && speichern(a.id, { titel: e.target.value })}
                      />
                      <textarea
                        className="field-textarea"
                        rows={2}
                        defaultValue={a.details ?? ""}
                        placeholder="Details, Notizen"
                        aria-label="Details"
                        onBlur={(e) => e.target.value !== (a.details ?? "") && speichern(a.id, { details: e.target.value })}
                      />
                      <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                        <label style={{ fontSize: 12 }}>
                          Fällig{" "}
                          <input
                            type="date"
                            className="field-input"
                            style={{ width: "auto", display: "inline-block" }}
                            defaultValue={a.faellig ?? ""}
                            onBlur={(e) => e.target.value !== (a.faellig ?? "") && speichern(a.id, { faellig: e.target.value || null })}
                          />
                        </label>
                        <label style={{ fontSize: 12 }}>
                          Phase{" "}
                          <select className="filter-select" value={a.phase} onChange={(e) => speichern(a.id, { phase: e.target.value })}>
                            {phasen.map((p) => (
                              <option key={p} value={p}>
                                {p}
                              </option>
                            ))}
                          </select>
                        </label>
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => loeschen(a.id)} style={{ marginLeft: "auto" }}>
                          Löschen
                        </button>
                      </div>
                    </div>
                  )}
                  {offen !== a.id && a.details && <div style={{ fontSize: 12, opacity: 0.65, marginTop: 4, paddingLeft: 84 }}>{a.details}</div>}
                </div>
              );
            })}

            <div style={{ display: "flex", gap: 8, padding: "10px 18px" }}>
              <input
                className="field-input"
                placeholder="Neue Aufgabe…"
                value={neu[name] ?? ""}
                onChange={(e) => setNeu((n) => ({ ...n, [name]: e.target.value }))}
                onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => e.key === "Enter" && hinzufuegen(name)}
              />
              <button type="button" className="btn btn-sm" onClick={() => hinzufuegen(name)} disabled={pending}>
                Hinzufügen
              </button>
            </div>
          </div>
        );
      })}

      {/* Backup-Plan */}
      <div className="card" style={{ padding: 18 }}>
        <div className="card-title">Backup-Plan (Regel 3-2-1)</div>
        <ol style={{ margin: "10px 0 0", paddingLeft: 20, fontSize: 13, lineHeight: 1.7 }}>
          <li>
            <strong>Supabase:</strong> tägliche Backups im Pro-Plan (7 Tage). Enthält die Dokumente nicht.
          </li>
          <li>
            <strong>Wöchentlich ausserhalb:</strong> Datenbank und alle Dokumente, verschlüsselt, als GitHub-Artefakt (90 Tage) und optional in einem Schweizer Speicher. Läuft
            sonntags automatisch, sobald die Secrets gesetzt sind.
          </li>
          <li>
            <strong>Eigene Kopie:</strong> einmal im Monat die Datensicherung herunterladen und verschlüsselt auf einem eigenen Laufwerk ablegen.
          </li>
          <li>
            <strong>Test:</strong> einmal pro Quartal ein Backup probeweise zurückspielen.
          </li>
        </ol>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 14 }}>
          {istPartner && (
            <a href="/api/admin/backup" className="btn btn-gold">
              Datensicherung herunterladen
            </a>
          )}
          <Link href="/admin/sicherheit" className="btn">
            2-Faktor-Login
          </Link>
        </div>
        <p style={{ fontSize: 12, opacity: 0.65, marginTop: 10 }}>Die Datensicherung enthält Personendaten: nur verschlüsselt speichern, nie per Mail verschicken.</p>
      </div>
    </div>
  );
}
