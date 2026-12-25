"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Send } from "lucide-react";

export type PortalNachricht = { id: string; von: "kunde" | "team"; text: string; absender: string | null; created_at: string };

const zeit = (iso: string) =>
  new Date(iso).toLocaleString("de-CH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/**
 * Nachrichten an den Berater, wie ein kurzer Chat. Antworten des Teams kommen
 * zusätzlich per Mail («Es gibt Neues») und werden beim Öffnen als gelesen markiert.
 */
export function Nachrichten({ initial, ungelesen, beraterName }: { initial: PortalNachricht[]; ungelesen: number; beraterName: string }) {
  const [list, setList] = useState(initial);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (ungelesen > 0) fetch("/api/nachrichten", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ gelesen: true }) }).catch(() => undefined);
  }, [ungelesen]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "nearest" });
  }, [list.length]);

  async function send(e: FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t || busy) return;
    setBusy(true);
    setError(null);
    const res = await fetch("/api/nachrichten", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: t }) }).catch(() => null);
    const json = (await res?.json().catch(() => null)) as { nachricht?: PortalNachricht; error?: string } | null;
    setBusy(false);
    if (!res?.ok || !json?.nachricht) {
      setError(json?.error ?? "Die Nachricht konnte nicht gesendet werden.");
      return;
    }
    setList((l) => [...l, json.nachricht!]);
    setText("");
  }

  return (
    <div className="rounded-[24px] border border-line bg-white">
      <div className="max-h-[420px] min-h-[140px] space-y-3 overflow-y-auto p-4 sm:p-5">
        {list.length === 0 ? (
          <p className="py-6 text-center text-[13px] text-ivory-dim">
            Noch keine Nachrichten. Schreiben Sie {beraterName} direkt hier, wir antworten rasch und Sie erhalten eine Mail, sobald die Antwort da ist.
          </p>
        ) : (
          list.map((n) => {
            const mine = n.von === "kunde";
            return (
              <div key={n.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-[18px] px-4 py-2.5 ${mine ? "rounded-br-md bg-amber text-white" : "rounded-bl-md bg-ink-2 text-ivory"}`}>
                  {!mine && <div className="mb-0.5 text-[11px] font-semibold text-amber">{n.absender || "NoviDom"}</div>}
                  <p className="whitespace-pre-line text-[14px] leading-snug">{n.text}</p>
                  <div className={`mt-1 text-right text-[10px] ${mine ? "text-white/70" : "text-ivory-dim"}`}>{zeit(n.created_at)}</div>
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>
      <form onSubmit={send} className="flex items-end gap-2 border-t border-line p-3">
        <label htmlFor="nachricht-text" className="sr-only">
          Ihre Nachricht
        </label>
        <textarea
          id="nachricht-text"
          rows={2}
          value={text}
          maxLength={4000}
          onChange={(e) => setText(e.target.value)}
          placeholder={`Nachricht an ${beraterName}…`}
          className="min-h-[44px] flex-1 resize-none rounded-2xl border border-line bg-ink px-4 py-2.5 text-[14px] text-ivory placeholder:text-ivory-dim/60 focus:border-amber focus:outline-none"
        />
        <button
          type="submit"
          disabled={busy || !text.trim()}
          aria-label="Senden"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber text-white transition-opacity disabled:opacity-40"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
      {error && <p className="px-4 pb-3 text-[13px] text-[#c0392b]">{error}</p>}
    </div>
  );
}
