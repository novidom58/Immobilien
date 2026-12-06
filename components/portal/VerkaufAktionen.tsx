"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CalendarCheck, Check, Handshake, KeyRound, Landmark, TrendingDown, X } from "lucide-react";

// Was der Verkäufer im Portal beantwortet: Preisvorschlag, Kaufangebote,
// Besichtigungen. Dazu der Zeitstrahl bis zur Übergabe.

export type PortalAngebot = {
  id: string;
  betrag_chf: number;
  kaeufer: string | null;
  finanzierung: string | null;
  bedingungen: string | null;
  gueltig_bis: string | null;
  status: string;
  gegen_chf: number | null;
  created_at: string;
};
export type PortalPreis = { id: string; alt_chf: number | null; neu_chf: number; begruendung: string | null; status: string; created_at: string };
export type PortalTermin = { id: string; starts_at: string; verkaeufer_status: string | null };
export type Abschluss = { reservation?: string; notar?: string; notar_ort?: string; uebergabe?: string };

const chf = (n: number | null | undefined) => (n ? `CHF ${n.toLocaleString("de-CH").replace(/,/g, "'")}` : "–");
const datum = (d: string) => new Date(d).toLocaleDateString("de-CH", { day: "numeric", month: "long", year: "numeric" });

async function antworten(payload: Record<string, unknown>) {
  const res = await fetch("/api/verkauf", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }).catch(() => null);
  const json = (await res?.json().catch(() => null)) as { error?: string } | null;
  return res?.ok ? null : (json?.error ?? "Hat nicht geklappt. Bitte nochmals versuchen.");
}

function Card({ id, icon: Icon, label, title, children }: { id: string; icon: typeof Check; label: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6 rounded-[24px] border border-line bg-white p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-2 text-amber">
          <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
        </span>
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber">{label}</div>
          <div className="font-display text-lg font-semibold text-ivory">{title}</div>
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

export function PreisFreigabe({ vorschlag }: { vorschlag: PortalPreis }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [antwort, setAntwort] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function send(entscheid: "freigegeben" | "abgelehnt") {
    setBusy(true);
    setError(await antworten({ art: "preis", id: vorschlag.id, entscheid, antwort }));
    setBusy(false);
    router.refresh();
  }

  return (
    <Card id="preis" icon={TrendingDown} label="Ihre Freigabe" title="Vorschlag zur Preisanpassung">
      <div className="flex flex-wrap items-baseline gap-3">
        <span className="text-[15px] text-ivory-dim line-through">{chf(vorschlag.alt_chf)}</span>
        <span className="font-display text-[28px] font-semibold tabular-nums text-ivory">{chf(vorschlag.neu_chf)}</span>
      </div>
      {vorschlag.begruendung && <p className="mt-2 text-[14px] leading-relaxed text-ivory-dim">{vorschlag.begruendung}</p>}
      <textarea
        value={antwort}
        onChange={(e) => setAntwort(e.target.value)}
        rows={2}
        placeholder="Bemerkung (optional)"
        className="mt-4 w-full rounded-xl border border-line px-4 py-3 text-[14px] outline-none focus:border-amber"
      />
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" disabled={busy} onClick={() => send("abgelehnt")} className="rounded-full border border-line px-4 py-3 text-sm font-semibold text-ivory disabled:opacity-50">
          Lieber nicht
        </button>
        <button type="button" disabled={busy} onClick={() => send("freigegeben")} className="rounded-full bg-amber px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">
          Preis freigeben
        </button>
      </div>
      {error && <p className="mt-2 text-[13px] text-[#c0392b]">{error}</p>}
      <p className="mt-2 text-[12px] text-ivory-dim">Mit der Freigabe passen wir das Inserat sofort an.</p>
    </Card>
  );
}

function AngebotZeile({ a }: { a: PortalAngebot }) {
  const router = useRouter();
  const [mode, setMode] = useState<"" | "gegen">("");
  const [gegen, setGegen] = useState("");
  const [antwort, setAntwort] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const offen = a.status === "neu";

  async function send(entscheid: "angenommen" | "abgelehnt" | "gegenangebot") {
    if (entscheid === "angenommen" && !confirm(`Angebot über ${chf(a.betrag_chf)} annehmen? Wir melden uns sofort für die nächsten Schritte.`)) return;
    setBusy(true);
    setError(await antworten({ art: "angebot", id: a.id, entscheid, antwort, gegen_chf: Number(gegen.replace(/['’\s]/g, "")) || undefined }));
    setBusy(false);
    router.refresh();
  }

  const status =
    a.status === "angenommen"
      ? { t: "Angenommen", c: "text-[#2f855a]" }
      : a.status === "abgelehnt"
        ? { t: "Abgelehnt", c: "text-ivory-dim" }
        : a.status === "gegenangebot"
          ? { t: `Ihr Gegenangebot: ${chf(a.gegen_chf)}`, c: "text-amber" }
          : a.status === "zurueckgezogen"
            ? { t: "Zurückgezogen", c: "text-ivory-dim" }
            : { t: "Wartet auf Ihre Antwort", c: "text-[#c0392b]" };

  return (
    <div className="border-t border-line py-4 first:border-t-0 first:pt-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-display text-[24px] font-semibold tabular-nums text-ivory">{chf(a.betrag_chf)}</span>
        <span className={`text-[13px] font-semibold ${status.c}`}>{status.t}</span>
      </div>
      <div className="mt-1 text-[13px] text-ivory-dim">
        {[a.kaeufer, a.finanzierung ? `Finanzierung: ${a.finanzierung}` : null, a.gueltig_bis ? `gültig bis ${datum(a.gueltig_bis)}` : null].filter(Boolean).join(" · ")}
      </div>
      {a.bedingungen && <div className="mt-1 text-[13px] text-ivory-dim">{a.bedingungen}</div>}
      {offen && (
        <div className="mt-3 grid gap-2">
          {mode === "gegen" && (
            <input
              value={gegen}
              onChange={(e) => setGegen(e.target.value)}
              inputMode="numeric"
              placeholder="Ihr Gegenvorschlag in CHF"
              className="rounded-xl border border-line px-4 py-3 text-[14px] outline-none focus:border-amber"
            />
          )}
          <input
            value={antwort}
            onChange={(e) => setAntwort(e.target.value)}
            placeholder="Bemerkung (optional)"
            className="rounded-xl border border-line px-4 py-3 text-[14px] outline-none focus:border-amber"
          />
          <div className="grid grid-cols-3 gap-2">
            <button type="button" disabled={busy} onClick={() => send("abgelehnt")} className="rounded-full border border-line px-2 py-2.5 text-[12.5px] font-semibold text-ivory disabled:opacity-50">
              Ablehnen
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => (mode === "gegen" ? send("gegenangebot") : setMode("gegen"))}
              className="rounded-full border border-amber/50 px-2 py-2.5 text-[12.5px] font-semibold text-amber disabled:opacity-50"
            >
              {mode === "gegen" ? "Senden" : "Gegenangebot"}
            </button>
            <button type="button" disabled={busy} onClick={() => send("angenommen")} className="rounded-full bg-amber px-2 py-2.5 text-[12.5px] font-semibold text-white disabled:opacity-50">
              Annehmen
            </button>
          </div>
          {error && <p className="text-[13px] text-[#c0392b]">{error}</p>}
        </div>
      )}
    </div>
  );
}

export function Angebote({ angebote }: { angebote: PortalAngebot[] }) {
  const offen = angebote.filter((a) => a.status === "neu").length;
  return (
    <Card id="angebote" icon={Handshake} label={offen ? `${offen} offen` : "Kaufangebote"} title="Angebote von Käufern">
      {angebote.map((a) => (
        <AngebotZeile key={a.id} a={a} />
      ))}
      <p className="mt-3 text-[12px] text-ivory-dim">Namen der Käufer nennen wir erst, wenn Sie ein Angebot annehmen. Rechtlich verbindlich wird es mit dem Notar.</p>
    </Card>
  );
}

function TerminZeile({ t }: { t: PortalTermin }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function send(entscheid: "bestaetigt" | "passt_nicht") {
    setBusy(true);
    const notiz = entscheid === "passt_nicht" ? (prompt("Wann würde es besser passen? (optional)") ?? "") : "";
    await antworten({ art: "termin", id: t.id, entscheid, antwort: notiz });
    setBusy(false);
    router.refresh();
  }
  const d = new Date(t.starts_at);
  return (
    <div className="flex items-center gap-3 border-t border-line py-3 first:border-t-0 first:pt-0">
      <div className="w-14 shrink-0 rounded-xl bg-ink-2 py-1.5 text-center">
        <div className="font-mono text-[10px] uppercase text-ivory-dim">{d.toLocaleDateString("de-CH", { weekday: "short" })}</div>
        <div className="font-display text-lg font-semibold text-ivory">{d.getDate()}.</div>
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-semibold text-ivory">
          {d.toLocaleDateString("de-CH", { day: "numeric", month: "long" })}, {d.toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" })} Uhr
        </div>
        <div className={`text-[13px] ${t.verkaeufer_status === "passt_nicht" ? "text-[#c0392b]" : t.verkaeufer_status ? "text-[#2f855a]" : "text-ivory-dim"}`}>
          {t.verkaeufer_status === "bestaetigt" ? "Bestätigt" : t.verkaeufer_status === "passt_nicht" ? "Passt nicht, wir melden uns" : "Besichtigung durch NoviDom"}
        </div>
      </div>
      {!t.verkaeufer_status && (
        <div className="flex shrink-0 gap-1.5">
          <button type="button" disabled={busy} onClick={() => send("passt_nicht")} aria-label="Passt nicht" className="flex h-9 w-9 items-center justify-center rounded-full border border-line text-ivory-dim">
            <X className="h-4 w-4" />
          </button>
          <button type="button" disabled={busy} onClick={() => send("bestaetigt")} aria-label="Bestätigen" className="flex h-9 w-9 items-center justify-center rounded-full bg-amber text-white">
            <Check className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}

export function Besichtigungen({ termine }: { termine: PortalTermin[] }) {
  return (
    <Card id="besichtigungen" icon={CalendarCheck} label="Geplant" title="Besichtigungen">
      {termine.map((t) => (
        <TerminZeile key={t.id} t={t} />
      ))}
      <p className="mt-3 text-[12px] text-ivory-dim">Wir führen die Besichtigungen durch. Bitte kurz bestätigen, dass der Termin bei Ihnen passt.</p>
    </Card>
  );
}

export function AbschlussZeitstrahl({ abschluss }: { abschluss: Abschluss }) {
  const heute = new Date().toISOString().slice(0, 10);
  const schritte = [
    { key: "reservation", label: "Reservation", sub: "Käufer reserviert, Anzahlung geleistet", d: abschluss.reservation },
    { key: "notar", label: "Beurkundung beim Notar", sub: abschluss.notar_ort ?? "Kaufvertrag wird unterschrieben", d: abschluss.notar },
    { key: "uebergabe", label: "Übergabe", sub: "Schlüssel, Zählerstände, Protokoll", d: abschluss.uebergabe },
  ];
  return (
    <Card id="abschluss" icon={KeyRound} label="Die letzten Schritte" title="Bis zur Übergabe">
      <ol className="relative ml-2 border-l border-line">
        {schritte.map((s) => {
          const done = Boolean(s.d && s.d <= heute);
          return (
            <li key={s.key} className="relative pb-5 pl-5 last:pb-0">
              <span
                className={`absolute -left-[7px] top-1 h-3.5 w-3.5 rounded-full border-2 ${done ? "border-[#2f855a] bg-[#2f855a]" : s.d ? "border-amber bg-white" : "border-line bg-white"}`}
              />
              <div className="text-[15px] font-semibold text-ivory">{s.label}</div>
              <div className="text-[13px] text-ivory-dim">{s.d ? `${datum(s.d)} · ${s.sub}` : "Datum folgt"}</div>
            </li>
          );
        })}
      </ol>
      <Link href="/leistungen/finanzieren#kontakt" className="mt-4 inline-flex items-center gap-2 text-[13px] font-semibold text-amber">
        <Landmark className="h-4 w-4" /> Nächstes Zuhause finanzieren? Mit HypoCasa
      </Link>
    </Card>
  );
}
