"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CalendarClock, ChevronDown, Landmark, Mail, Pencil, Percent, Plus, Trash2, TrendingDown, TrendingUp } from "lucide-react";
import { saveHypotheken } from "@/app/dashboard/actions";
import { DotRow, MainCard } from "@/components/portal/bank/Bank";
import { kennzahlen, marktvergleich, monateBis, type HypothekenDaten, type Richtzins, type Tranche } from "@/lib/hypothek";

// Hypotheken-Cockpit: alle Tranchen auf einen Blick, wie ein Eigentümerportal
// für die Finanzierung. Im Portal gespeichert, auf der Website als Rechner ohne Login.

type Row = { id: string; bank: string; art: "fest" | "saron"; betrag: string; zins: string; ablauf: string; amortisation: string };

const ENTWURF = "nd-hypo-entwurf";
const chf = (n: number) => `CHF ${Math.round(n).toLocaleString("de-CH").replace(/,/g, "'")}`;
const num = (s: string) => Number(String(s).replace(/['’\s]/g, "").replace(",", ".")) || 0;
const toRow = (t: Tranche): Row => ({
  id: t.id,
  bank: t.bank,
  art: t.art,
  betrag: t.betrag ? String(t.betrag) : "",
  zins: t.zins ? String(t.zins) : "",
  ablauf: t.ablauf ?? "",
  amortisation: t.amortisation ? String(t.amortisation) : "",
});
const toTranche = (r: Row): Tranche => ({
  id: r.id,
  bank: r.bank.trim(),
  art: r.art,
  betrag: Math.round(num(r.betrag)),
  zins: num(r.zins),
  ablauf: /^\d{4}-\d{2}-\d{2}$/.test(r.ablauf) ? r.ablauf : null,
  amortisation: Math.round(num(r.amortisation)),
});
const leer = (i: number): Row => ({ id: `t${Date.now().toString(36)}${i}`, bank: "", art: "fest", betrag: "", zins: "", ablauf: "", amortisation: "" });

function Stat({ icon: Icon, label, value, sub, tone }: { icon: typeof Percent; label: string; value: string; sub?: string; tone?: "red" | "gold" | "green" }) {
  const color = tone === "red" ? "text-[#c0392b]" : tone === "gold" ? "text-[#b7791f]" : tone === "green" ? "text-[#2f855a]" : "text-ivory";
  return (
    <div className="rounded-[18px] border border-line bg-white p-4">
      <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-ivory-dim">
        <Icon className="h-3.5 w-3.5 text-amber" strokeWidth={1.75} />
        {label}
      </div>
      <div className={`mt-2 font-display text-[22px] font-semibold tabular-nums ${color}`}>{value}</div>
      {sub && <div className="text-[12px] text-ivory-dim">{sub}</div>}
    </div>
  );
}

export function HypoCockpit({
  initial,
  zinsen,
  wert,
  mode,
}: {
  initial: HypothekenDaten | null;
  zinsen: Richtzins[];
  /** Richtwert der Immobilie aus dem Wertmonitor, falls bekannt */
  wert: number | null;
  mode: "portal" | "gast";
}) {
  const [rows, setRows] = useState<Row[]>(() => (initial?.tranchen.length ? initial.tranchen.map(toRow) : [leer(0)]));
  const [bericht, setBericht] = useState(initial?.bericht ?? true);
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [saveMsg, setSaveMsg] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [kontakt, setKontakt] = useState({ name: "", email: "", phone: "" });
  const [anfrage, setAnfrage] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [anfrageMsg, setAnfrageMsg] = useState<string | null>(null);
  // Im Portal zuerst die ruhige Übersicht wie im Rest der App, Bearbeiten auf Wunsch
  const [editing, setEditing] = useState(mode === "gast" || !initial?.tranchen.length);

  // Entwurf vom öffentlichen Rechner ins Portal mitnehmen (und umgekehrt merken)
  useEffect(() => {
    if (mode !== "portal" || initial?.tranchen.length) return;
    try {
      const raw = sessionStorage.getItem(ENTWURF);
      const draft = raw ? (JSON.parse(raw) as Row[]) : null;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Entwurf ist erst im Browser bekannt
      if (draft?.length) setRows(draft);
    } catch {}
  }, [mode, initial]);
  useEffect(() => {
    if (mode !== "gast") return;
    try {
      sessionStorage.setItem(ENTWURF, JSON.stringify(rows));
    } catch {}
  }, [rows, mode]);

  const tranchen = useMemo(() => rows.map(toTranche).filter((t) => t.betrag > 0), [rows]);
  const k = useMemo(() => kennzahlen(tranchen, wert), [tranchen, wert]);

  function patch(id: string, p: Partial<Row>) {
    setRows((list) => list.map((r) => (r.id === id ? { ...r, ...p } : r)));
    setSave("idle");
  }

  async function speichern() {
    setSave("saving");
    const res = await saveHypotheken({ tranchen, bericht });
    setSave(res.error ? "error" : "saved");
    setSaveMsg(res.error);
    if (!res.error) {
      try {
        sessionStorage.removeItem(ENTWURF);
      } catch {}
      if (mode === "portal" && tranchen.length) setEditing(false);
    }
  }

  async function berichtUmschalten(v: boolean) {
    setBericht(v);
    await saveHypotheken({ tranchen, bericht: v });
  }

  async function verlaengern() {
    setAnfrage("sending");
    setAnfrageMsg(null);
    const res = await fetch("/api/hypothek/anfrage", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tranchen, hypocasaConsent: consent, ...(mode === "gast" ? kontakt : {}) }),
    }).catch(() => null);
    const json = (await res?.json().catch(() => null)) as { error?: string } | null;
    setAnfrage(res?.ok ? "done" : "error");
    if (!res?.ok) setAnfrageMsg(json?.error ?? "Hat nicht geklappt. Bitte später nochmals versuchen.");
  }

  // Verlängerung über HypoCasa, nur mit Einwilligung
  const verlaengerungBox = (
      <div className="rounded-[18px] border border-line bg-white p-4">
        <div className="flex items-center gap-2 font-display text-[15px] font-semibold text-ivory">
          <Landmark className="h-4 w-4 text-amber" /> Verlängerung vergleichen lassen
        </div>
        <p className="mt-1 text-[13px] text-ivory-dim">Unser Partner HypoCasa vergleicht über 50 Banken, Versicherungen und Pensionskassen. Persönlich und kostenlos.</p>
        {anfrage === "done" ? (
          <p className="mt-3 text-[14px] font-semibold text-[#2f855a]">Danke! HypoCasa meldet sich in den nächsten Tagen bei Ihnen.</p>
        ) : (
          <>
            {mode === "gast" && (
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {(["name", "email", "phone"] as const).map((f) => (
                  <input
                    key={f}
                    value={kontakt[f]}
                    onChange={(e) => setKontakt({ ...kontakt, [f]: e.target.value })}
                    placeholder={f === "name" ? "Vor- und Nachname" : f === "email" ? "E-Mail" : "Telefon (optional)"}
                    type={f === "email" ? "email" : "text"}
                    className="w-full min-w-0 rounded-xl border border-line px-3 py-2.5 text-[14px] text-ivory outline-none focus:border-amber"
                  />
                ))}
              </div>
            )}
            <label className="mt-3 flex items-start gap-2.5 text-[12px] leading-relaxed text-ivory-dim">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-amber" />
              Ich bin einverstanden, dass meine Angaben und die erfassten Tranchen für den Vergleich an unseren Partner HypoCasa weitergegeben werden.
            </label>
            <button
              type="button"
              onClick={verlaengern}
              disabled={!consent || !tranchen.length || anfrage === "sending"}
              className="mt-3 rounded-full bg-night px-6 py-3 text-sm font-semibold text-ink disabled:opacity-40"
            >
              {anfrage === "sending" ? "Wird gesendet…" : "Vergleich anfragen"}
            </button>
            {anfrageMsg && <p className="mt-2 text-[13px] text-[#c0392b]">{anfrageMsg}</p>}
          </>
        )}
      </div>
  );

  // Portal: Übersicht im Bank-App-Stil (Hauptkarte und Zeilen mit Punkt)
  if (mode === "portal" && !editing) {
    return (
      <div className="grid gap-2 [&>*]:min-w-0">
        <MainCard label="Hypothek total" value={chf(k.total)} sub={`Ø Zins ${k.avgZins.toFixed(2)} % · ${chf(k.zinsJahr / 12)} pro Monat`} />
        {tranchen.map((t) => {
          const m = monateBis(t.ablauf);
          const best = Math.max(0, ...marktvergleich(t, zinsen).map((o) => o.differenzJahr));
          return (
            <DotRow
              key={t.id}
              title={`${t.bank || "Tranche"} · ${t.art === "saron" ? "SARON" : "Festhypothek"}`}
              sub={`${chf(t.betrag)} · ${t.zins.toFixed(2)} %${m !== null ? (m >= 0 ? ` · noch ${m} Monate` : " · abgelaufen") : ""}`}
              tag={best > 0 ? `spart ${Math.round(best).toLocaleString("de-CH").replace(/,/g, "'")}/J.` : undefined}
              dot={m === null ? "none" : m <= 12 ? "red" : m <= 18 ? "gold" : "green"}
            />
          );
        })}
        <p className="px-1 text-[12px] text-ivory-dim">
          {[k.belehnung !== null ? `Belehnung ${Math.round(k.belehnung * 100)} %` : null, k.amortJahr ? `Amortisation ${chf(k.amortJahr)} pro Jahr` : null, `Zinskosten ${chf(k.zinsJahr)} pro Jahr`]
            .filter(Boolean)
            .join(" · ")}
        </p>
        <div className="flex items-center gap-3.5 rounded-[18px] border border-line bg-white px-4 py-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-2 text-amber">
            <Mail className="h-[18px] w-[18px]" strokeWidth={1.6} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-semibold text-ivory">Monatlicher Bericht</span>
            <span className="block text-[13px] text-ivory-dim">{bericht ? "Kommt jeden Monat per Mail." : "Ausgeschaltet."}</span>
          </span>
          <button
            type="button"
            role="switch"
            aria-checked={bericht}
            aria-label="Monatlicher Hypotheken-Bericht"
            onClick={() => berichtUmschalten(!bericht)}
            className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${bericht ? "bg-amber" : "bg-ink-3"}`}
          >
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${bericht ? "left-6" : "left-1"}`} />
          </button>
        </div>
        <details className="group rounded-[18px] border border-line bg-white px-4 py-3.5">
          <summary className="flex cursor-pointer list-none items-center gap-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-2 text-amber">
              <Landmark className="h-[18px] w-[18px]" strokeWidth={1.6} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-semibold text-ivory">Verlängerung vergleichen</span>
              <span className="block text-[13px] text-[#b7791f]">Mit HypoCasa</span>
            </span>
            <ChevronDown className="h-4 w-4 text-ivory-dim transition-transform group-open:rotate-180" />
          </summary>
          <div className="mt-3 [&>div]:border-0 [&>div]:p-0">{verlaengerungBox}</div>
        </details>
        <button
          type="button"
          onClick={() => setEditing(true)}
          className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-[10px] bg-ink-2 px-4 py-2.5 text-[13px] font-semibold text-ivory hover:bg-ink-3"
        >
          <Pencil className="h-3.5 w-3.5" /> Tranchen bearbeiten
        </button>
      </div>
    );
  }

  const naechsteTone = !k.naechste ? undefined : k.naechste.monate <= 12 ? "red" : k.naechste.monate <= 18 ? "gold" : "green";
  const belehnungTone = k.belehnung === null ? undefined : k.belehnung <= 2 / 3 ? "green" : k.belehnung <= 0.8 ? "gold" : "red";
  const jahr = new Date().getFullYear();

  return (
    <div className="grid gap-4">
      {/* Übersicht */}
      <div className="rounded-[24px] border border-line bg-ink-2 p-5">
        <div className="font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-dim">Hypothek total</div>
        <div className="mt-2 font-display text-[32px] font-semibold leading-tight tabular-nums text-ivory">{chf(k.total)}</div>
        <div className="mt-1 text-[13px] text-ivory-dim">
          Ø Zins {k.avgZins.toFixed(2)} % · Zinskosten {chf(k.zinsJahr)} pro Jahr ({chf(k.zinsJahr / 12)} pro Monat)
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        <Stat
          icon={CalendarClock}
          label="Nächster Ablauf"
          value={k.naechste ? (k.naechste.monate < 0 ? "abgelaufen" : `${k.naechste.monate} Monate`) : "offen"}
          sub={k.naechste ? `${k.naechste.t.bank || "Tranche"} · ${new Date(`${k.naechste.t.ablauf}T00:00:00`).toLocaleDateString("de-CH")}` : "Ablaufdatum erfassen"}
          tone={naechsteTone}
        />
        <Stat
          icon={Percent}
          label="Belehnung"
          value={k.belehnung === null ? "offen" : `${Math.round(k.belehnung * 100)} %`}
          sub={k.belehnung === null ? (mode === "portal" ? "Wertmonitor einrichten" : "Wert der Immobilie fehlt") : k.zweite ? `2. Hypothek ${chf(k.zweite)}` : "nur 1. Hypothek"}
          tone={belehnungTone}
        />
        <Stat icon={TrendingDown} label="Amortisation" value={k.amortJahr ? chf(k.amortJahr) : "keine"} sub="pro Jahr" />
      </div>

      {/* Zeitstrahl der Abläufe, nächste 10 Jahre */}
      {tranchen.some((t) => t.ablauf) && (
        <div className="rounded-[18px] border border-line bg-white p-4">
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-ivory-dim">Abläufe der nächsten 10 Jahre</div>
          <div className="relative mt-10 h-10">
            <div className="absolute inset-x-0 top-3 h-1.5 rounded-full bg-ink-3" />
            {[0, 2, 4, 6, 8, 10].map((y) => (
              <span key={y} className="absolute top-6 -translate-x-1/2 text-[10px] text-ivory-dim" style={{ left: `${y * 10}%` }}>
                {jahr + y}
              </span>
            ))}
            {tranchen
              .filter((t) => t.ablauf)
              .sort((a, b) => String(a.ablauf).localeCompare(String(b.ablauf)))
              .map((t, idx) => {
                const m = monateBis(t.ablauf) ?? 0;
                const left = Math.max(0, Math.min(100, (m / 120) * 100));
                const tone = m <= 12 ? "bg-[#c0392b]" : m <= 18 ? "bg-[#b7791f]" : "bg-amber";
                return (
                  <span key={t.id} className="absolute -translate-x-1/2" style={{ left: `${left}%` }} title={`${t.bank} ${t.ablauf}`}>
                    <span className={`block h-4 w-4 rounded-full border-2 border-white shadow ${tone}`} style={{ marginTop: 4 }} />
                    <span className={`absolute left-1/2 -translate-x-1/2 whitespace-nowrap text-[10px] font-semibold text-ivory ${idx % 2 ? "-top-9" : "-top-5"}`}>
                      {t.bank || "Tranche"}
                    </span>
                  </span>
                );
              })}
          </div>
        </div>
      )}

      {/* Tranchen */}
      <div className="grid gap-3">
        {rows.map((r, i) => {
          const t = toTranche(r);
          const vergleich = t.betrag && t.zins ? marktvergleich(t, zinsen) : [];
          return (
            <div key={r.id} className="rounded-[18px] border border-line bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="font-display text-[15px] font-semibold text-ivory">Tranche {i + 1}</div>
                <div className="flex rounded-full border border-line p-0.5 text-[12px]">
                  {(["fest", "saron"] as const).map((a) => (
                    <button
                      key={a}
                      type="button"
                      onClick={() => patch(r.id, { art: a })}
                      className={`rounded-full px-3 py-1 font-semibold ${r.art === a ? "bg-amber text-white" : "text-ivory-dim"}`}
                    >
                      {a === "fest" ? "Festhypothek" : "SARON"}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                <label className="col-span-2 grid min-w-0 gap-1 text-[12px] text-ivory-dim sm:col-span-1">
                  Bank
                  <input value={r.bank} onChange={(e) => patch(r.id, { bank: e.target.value })} placeholder="z.B. BKB" className="w-full min-w-0 rounded-xl border border-line px-3 py-2.5 text-[14px] text-ivory outline-none focus:border-amber" />
                </label>
                <label className="grid min-w-0 gap-1 text-[12px] text-ivory-dim">
                  Betrag CHF
                  <input value={r.betrag} onChange={(e) => patch(r.id, { betrag: e.target.value })} inputMode="numeric" placeholder="600'000" className="w-full min-w-0 rounded-xl border border-line px-3 py-2.5 text-[14px] text-ivory outline-none focus:border-amber" />
                </label>
                <label className="grid min-w-0 gap-1 text-[12px] text-ivory-dim">
                  Zins %
                  <input value={r.zins} onChange={(e) => patch(r.id, { zins: e.target.value })} inputMode="decimal" placeholder="1.35" className="w-full min-w-0 rounded-xl border border-line px-3 py-2.5 text-[14px] text-ivory outline-none focus:border-amber" />
                </label>
                <label className="grid min-w-0 gap-1 text-[12px] text-ivory-dim">
                  {r.art === "saron" ? "Vertrag bis" : "Ablauf"}
                  <input type="date" value={r.ablauf} onChange={(e) => patch(r.id, { ablauf: e.target.value })} className="w-full min-w-0 rounded-xl border border-line px-2 py-2 text-[14px] text-ivory outline-none focus:border-amber" />
                </label>
                <label className="grid min-w-0 gap-1 text-[12px] text-ivory-dim">
                  Amortisation / Jahr
                  <input value={r.amortisation} onChange={(e) => patch(r.id, { amortisation: e.target.value })} inputMode="numeric" placeholder="0" className="w-full min-w-0 rounded-xl border border-line px-3 py-2.5 text-[14px] text-ivory outline-none focus:border-amber" />
                </label>
              </div>
              {vergleich.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {vergleich.map((o) => (
                    <span
                      key={o.laufzeit}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold ${o.differenzJahr > 0 ? "bg-[#2f855a]/10 text-[#2f855a]" : "bg-ink-2 text-ivory-dim"}`}
                    >
                      {o.differenzJahr > 0 ? <TrendingDown className="h-3.5 w-3.5" /> : <TrendingUp className="h-3.5 w-3.5" />}
                      Heute {o.label} {o.zins.toFixed(2)} %
                      {o.differenzJahr > 0 ? ` · ${chf(o.differenzJahr)} pro Jahr günstiger` : o.differenzJahr < 0 ? ` · ${chf(-o.differenzJahr)} pro Jahr teurer` : ""}
                    </span>
                  ))}
                </div>
              )}
              {rows.length > 1 && (
                <button type="button" onClick={() => setRows((list) => list.filter((x) => x.id !== r.id))} className="mt-3 inline-flex items-center gap-1.5 text-[12px] text-ivory-dim hover:text-[#c0392b]">
                  <Trash2 className="h-3.5 w-3.5" /> Tranche entfernen
                </button>
              )}
            </div>
          );
        })}
        {rows.length < 8 && (
          <button type="button" onClick={() => setRows((list) => [...list, leer(list.length)])} className="inline-flex w-fit items-center gap-1.5 rounded-full border border-line bg-white px-4 py-2.5 text-[13px] font-semibold text-ivory">
            <Plus className="h-4 w-4" /> Tranche hinzufügen
          </button>
        )}
        <p className="text-[12px] text-ivory-dim">
          {zinsen.length ? "Vergleich mit den aktuellen Richtzinsen bei guter Bonität. Ihr persönlicher Zins kann abweichen." : "Der Marktvergleich erscheint, sobald die aktuellen Richtzinsen erfasst sind."}
        </p>
      </div>

      {/* Speichern und automatischer Bericht */}
      {mode === "portal" ? (
        <div className="rounded-[18px] border border-line bg-white p-4">
          <label className="flex items-start gap-3 text-[14px] text-ivory">
            <input type="checkbox" checked={bericht} onChange={(e) => setBericht(e.target.checked)} className="mt-1 h-4 w-4 shrink-0 accent-amber" />
            <span>
              <span className="font-semibold">Monatlicher Hypotheken-Bericht per Mail</span>
              <span className="block text-[13px] text-ivory-dim">Zinskosten, nächster Ablauf und Vergleich mit den aktuellen Zinsen. Kostenlos, jederzeit abstellbar.</span>
            </span>
          </label>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <button type="button" onClick={speichern} disabled={save === "saving"} className="rounded-full bg-amber px-6 py-3 text-sm font-semibold text-white disabled:opacity-50">
              {save === "saving" ? "Wird gespeichert…" : "Speichern"}
            </button>
            {initial?.tranchen.length ? (
              <button type="button" onClick={() => setEditing(false)} className="rounded-full border border-line px-5 py-3 text-sm font-semibold text-ivory">
                Abbrechen
              </button>
            ) : null}
            {save === "saved" && <span className="text-[13px] text-[#2f855a]">Gespeichert.</span>}
            {save === "error" && <span className="text-[13px] text-[#c0392b]">{saveMsg}</span>}
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-3 rounded-[18px] border border-line bg-white p-4">
          <Mail className="h-5 w-5 shrink-0 text-amber" />
          <span className="min-w-0 flex-1 text-[14px] text-ivory">
            <b>Jeden Monat Ihr Hypotheken-Bericht.</b> <span className="text-ivory-dim">Im kostenlosen Kundenkonto speichern, wir melden uns vor jedem Ablauf.</span>
          </span>
          <Link href={`/login?redirect=${encodeURIComponent("/dashboard?fokus=hypothek")}`} className="rounded-full bg-amber px-5 py-2.5 text-sm font-semibold text-white">
            Im Kundenportal speichern
          </Link>
        </div>
      )}

      {verlaengerungBox}
    </div>
  );
}
