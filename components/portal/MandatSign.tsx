"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, FileText, PenLine, RotateCcw } from "lucide-react";

// Verkaufsmandat im Kundenportal lesen und unterschreiben: Punkte, PDF,
// Name, Unterschrift mit Finger oder Maus, Häkchen.

type Props = {
  id: string;
  punkte: { label: string; value: string }[];
  status: "offen" | "unterschrieben";
  pdfUrl: string | null;
  signedAt: string | null;
  signedName: string | null;
  defaultName: string;
};

function SignaturePad({ onChange }: { onChange: (dataUrl: string | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const dirty = useRef(false);

  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    c.width = c.offsetWidth * ratio;
    c.height = c.offsetHeight * ratio;
    const ctx = c.getContext("2d")!;
    ctx.scale(ratio, ratio);
    ctx.lineWidth = 2.2;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "#191b1d";
  }, []);

  const pos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };

  return (
    <div>
      <div className="relative">
        <canvas
          ref={ref}
          aria-label="Unterschriftsfeld"
          className="h-36 w-full touch-none rounded-2xl border border-dashed border-amber/50 bg-white"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drawing.current = true;
            const ctx = e.currentTarget.getContext("2d")!;
            const [x, y] = pos(e);
            ctx.beginPath();
            ctx.moveTo(x, y);
          }}
          onPointerMove={(e) => {
            if (!drawing.current) return;
            const ctx = e.currentTarget.getContext("2d")!;
            const [x, y] = pos(e);
            ctx.lineTo(x, y);
            ctx.stroke();
            dirty.current = true;
          }}
          onPointerUp={(e) => {
            drawing.current = false;
            if (dirty.current) onChange(e.currentTarget.toDataURL("image/png"));
          }}
        />
        <span className="pointer-events-none absolute bottom-3 left-4 right-4 border-t border-line" />
      </div>
      <button
        type="button"
        onClick={() => {
          const c = ref.current;
          if (!c) return;
          c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
          dirty.current = false;
          onChange(null);
        }}
        className="mt-2 inline-flex items-center gap-1.5 text-[13px] text-ivory-dim hover:text-amber"
      >
        <RotateCcw className="h-3.5 w-3.5" /> Neu unterschreiben
      </button>
    </div>
  );
}

export function MandatSign({ id, punkte, status, pdfUrl, signedAt, signedName, defaultName }: Props) {
  const router = useRouter();
  const [name, setName] = useState(defaultName);
  const [consent, setConsent] = useState(false);
  const [signatur, setSignatur] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "sending" | "error">("idle");
  const [error, setError] = useState<string | null>(null);

  const done = status === "unterschrieben";

  async function submit() {
    setState("sending");
    setError(null);
    const res = await fetch("/api/mandat/unterschreiben", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, name, consent, signatur }),
    }).catch(() => null);
    const json = (await res?.json().catch(() => null)) as { error?: string } | null;
    if (!res?.ok) {
      setState("error");
      setError(json?.error ?? "Hat nicht geklappt. Bitte nochmals versuchen.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="rounded-[22px] border border-line bg-white p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber">{done ? "Unterschrieben" : "Zur Unterschrift"}</div>
          <div className="mt-1 font-display text-xl font-semibold text-ivory">Verkaufsmandat</div>
        </div>
        {done && (
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2f855a]/10 text-[#2f855a]">
            <Check className="h-5 w-5" />
          </span>
        )}
      </div>

      <dl className="mt-4 divide-y divide-line border-y border-line">
        {punkte.map((p) => (
          <div key={p.label} className="grid gap-0.5 py-2.5 sm:grid-cols-[170px_1fr] sm:gap-4">
            <dt className="text-[13px] text-ivory-dim">{p.label}</dt>
            <dd className="whitespace-pre-line text-[14px] font-medium text-ivory">{p.value}</dd>
          </div>
        ))}
      </dl>

      {pdfUrl && (
        <a href={pdfUrl} target="_blank" rel="noreferrer" className="mt-4 inline-flex items-center gap-2 text-[13px] font-semibold text-amber underline underline-offset-4">
          <FileText className="h-4 w-4" /> Ganzes Mandat lesen (PDF)
        </a>
      )}

      {done ? (
        <p className="mt-4 text-[13px] text-ivory-dim">
          Unterschrieben von {signedName} am {signedAt ? new Date(signedAt).toLocaleString("de-CH", { dateStyle: "long", timeStyle: "short" }) : ""}. Die
          Bestätigung haben Sie per Mail erhalten.
        </p>
      ) : (
        <div className="mt-5 grid gap-4">
          <label className="grid gap-1.5 text-[13px] text-ivory-dim">
            Vollständiger Name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              className="rounded-xl border border-line bg-white px-4 py-3 text-[15px] text-ivory outline-none focus:border-amber"
            />
          </label>
          <div>
            <div className="mb-1.5 flex items-center gap-1.5 text-[13px] text-ivory-dim">
              <PenLine className="h-3.5 w-3.5" /> Unterschrift mit Finger oder Maus
            </div>
            <SignaturePad onChange={setSignatur} />
          </div>
          <label className="flex items-start gap-2.5 text-[13px] leading-relaxed text-ivory-dim">
            <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 h-4 w-4 shrink-0 accent-amber" />
            Ich habe das Verkaufsmandat gelesen und beauftrage die NoviDom Immobilien AG zu diesen Bedingungen mit dem Verkauf meiner Immobilie. Die
            Unterschrift in diesem Feld ist verbindlich.
          </label>
          <button
            type="button"
            onClick={submit}
            disabled={state === "sending" || !consent || !signatur || name.trim().length < 3}
            className="rounded-full bg-amber px-6 py-3.5 text-sm font-semibold text-white transition-opacity disabled:opacity-40"
          >
            {state === "sending" ? "Wird gespeichert…" : "Verkaufsmandat unterschreiben"}
          </button>
          {error && <p className="text-[13px] text-[#c0392b]">{error}</p>}
          <p className="text-[12px] text-ivory-dim">Nach der Unterschrift erhalten Sie eine Bestätigung per Mail. Fragen? Rufen Sie uns vorher gerne an.</p>
        </div>
      )}
    </div>
  );
}
