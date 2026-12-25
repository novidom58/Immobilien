"use client";

import { useMemo, useState, type FormEvent } from "react";

export type AdminNachricht = {
  id: string;
  user_id: string;
  von: "kunde" | "team";
  text: string;
  absender: string | null;
  gelesen_at: string | null;
  created_at: string;
};

const zeit = (iso: string) => new Date(iso).toLocaleString("de-CH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Posteingang: links die Gespräche (ungelesene zuerst), rechts Verlauf und Antwort. */
export function AdminNachrichten({ initial, namen }: { initial: AdminNachricht[]; namen: Record<string, string> }) {
  const [list, setList] = useState(initial);
  const gespraeche = useMemo(() => {
    const map = new Map<string, AdminNachricht[]>();
    for (const n of list) map.set(n.user_id, [...(map.get(n.user_id) ?? []), n]);
    return [...map.entries()]
      .map(([userId, msgs]) => {
        const sorted = msgs.sort((a, b) => a.created_at.localeCompare(b.created_at));
        const kunde = sorted.filter((m) => m.von === "kunde");
        return {
          userId,
          msgs: sorted,
          name: namen[userId] || kunde.at(-1)?.absender || "Kunde",
          offen: kunde.filter((m) => !m.gelesen_at).length,
          letzte: sorted.at(-1)!,
        };
      })
      .sort((a, b) => Number(b.offen > 0) - Number(a.offen > 0) || b.letzte.created_at.localeCompare(a.letzte.created_at));
  }, [list, namen]);

  const [aktiv, setAktiv] = useState<string | null>(gespraeche[0]?.userId ?? null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const g = gespraeche.find((x) => x.userId === aktiv) ?? null;

  async function oeffnen(userId: string) {
    setAktiv(userId);
    setError(null);
    const offen = list.some((n) => n.user_id === userId && n.von === "kunde" && !n.gelesen_at);
    if (!offen) return;
    const now = new Date().toISOString();
    setList((l) => l.map((n) => (n.user_id === userId && n.von === "kunde" && !n.gelesen_at ? { ...n, gelesen_at: now } : n)));
    await fetch("/api/admin/nachrichten", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ userId, gelesen: true }) }).catch(() => undefined);
  }

  async function antworten(e: FormEvent) {
    e.preventDefault();
    if (!g || !text.trim() || busy) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/nachrichten", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: g.userId, text: text.trim() }),
    }).catch(() => null);
    const json = (await res?.json().catch(() => null)) as { nachricht?: AdminNachricht; error?: string } | null;
    setBusy(false);
    if (!res?.ok || !json?.nachricht) {
      setError(json?.error ?? "Konnte nicht senden.");
      return;
    }
    const now = new Date().toISOString();
    setList((l) => [...l.map((n) => (n.user_id === g.userId && n.von === "kunde" && !n.gelesen_at ? { ...n, gelesen_at: now } : n)), json.nachricht!]);
    setText("");
  }

  if (gespraeche.length === 0) {
    return (
      <div className="card empty">
        <div className="empty-icon">💬</div>
        <div className="empty-text">Noch keine Nachrichten</div>
        <div className="empty-sub">Sobald ein Kunde im Portal schreibt, erscheint das Gespräch hier und Sie erhalten eine Mail.</div>
      </div>
    );
  }

  return (
    <div style={{ display: "grid", gap: 16, gridTemplateColumns: "minmax(220px, 300px) 1fr", alignItems: "start" }} className="nachrichten-grid">
      <div className="card" style={{ padding: 6 }}>
        {gespraeche.map((x) => (
          <button
            key={x.userId}
            type="button"
            onClick={() => oeffnen(x.userId)}
            style={{
              display: "block",
              width: "100%",
              textAlign: "left",
              padding: "10px 12px",
              borderRadius: 10,
              background: x.userId === aktiv ? "rgba(199,138,58,.12)" : "transparent",
              border: 0,
              cursor: "pointer",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontWeight: 600, fontSize: 14 }}>
              <span>{x.name}</span>
              {x.offen > 0 && <span className="badge badge-red">{x.offen}</span>}
            </div>
            <div style={{ fontSize: 12, opacity: 0.7, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              {x.letzte.von === "team" ? "Sie: " : ""}
              {x.letzte.text}
            </div>
            <div style={{ fontSize: 11, opacity: 0.5 }}>{zeit(x.letzte.created_at)}</div>
          </button>
        ))}
      </div>

      {g && (
        <div className="card">
          <div className="card-header">
            <div>
              <div className="card-title">{g.name}</div>
              <div className="card-sub">Antwort erscheint im Kundenportal, der Kunde erhält eine Mail «Es gibt Neues».</div>
            </div>
          </div>
          <div style={{ display: "grid", gap: 10, maxHeight: 460, overflowY: "auto", padding: "4px 2px 12px" }}>
            {g.msgs.map((n) => (
              <div key={n.id} style={{ display: "flex", justifyContent: n.von === "team" ? "flex-end" : "flex-start" }}>
                <div
                  style={{
                    maxWidth: "80%",
                    padding: "8px 12px",
                    borderRadius: 14,
                    background: n.von === "team" ? "rgba(199,138,58,.16)" : "rgba(127,127,127,.12)",
                    fontSize: 14,
                    whiteSpace: "pre-line",
                  }}
                >
                  <div style={{ fontSize: 11, fontWeight: 600, opacity: 0.7, marginBottom: 2 }}>{n.von === "team" ? n.absender || "Team" : g.name}</div>
                  {n.text}
                  <div style={{ fontSize: 10, opacity: 0.55, textAlign: "right", marginTop: 4 }}>{zeit(n.created_at)}</div>
                </div>
              </div>
            ))}
          </div>
          <form onSubmit={antworten} style={{ display: "grid", gap: 8 }}>
            <textarea className="field-textarea" rows={3} value={text} onChange={(e) => setText(e.target.value)} placeholder={`Antwort an ${g.name}…`} maxLength={4000} />
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <button type="submit" className="btn btn-gold" disabled={busy || !text.trim()}>
                {busy ? "Sendet…" : "Antwort senden"}
              </button>
              {error && <span style={{ color: "#c0392b", fontSize: 13 }}>{error}</span>}
            </div>
          </form>
        </div>
      )}
      <style>{`@media (max-width: 760px) { .nachrichten-grid { grid-template-columns: 1fr !important; } }`}</style>
    </div>
  );
}
