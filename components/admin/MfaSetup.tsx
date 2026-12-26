"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Phase = "laden" | "aktiv" | "aus" | "scannen" | "fertig";

/**
 * 2-Faktor-Login einrichten: QR-Code mit der Authenticator-App scannen,
 * Code eingeben, fertig. Zeigt auch, ob er schon aktiv ist.
 */
export function MfaSetup() {
  const supabase = createClient();
  const [phase, setPhase] = useState<Phase>("laden");
  const [factorId, setFactorId] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.mfa.listFactors().then(({ data }) => {
      setPhase(data?.totp.some((f) => f.status === "verified") ? "aktiv" : "aus");
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- einmal beim Öffnen
  }, []);

  if (!supabase) return <p className="text-ivory-dim">Supabase ist nicht eingerichtet.</p>;

  async function starten() {
    if (!supabase) return;
    setBusy(true);
    setError(null);
    // Angefangene, nie bestätigte Einrichtungen aufräumen
    const { data: list } = await supabase.auth.mfa.listFactors();
    for (const f of list?.all ?? []) {
      if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error: enrollError } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      issuer: "NoviDom",
      friendlyName: `NoviDom ${new Date().toISOString().slice(0, 16)}`,
    });
    setBusy(false);
    if (enrollError || !data) {
      setError("Einrichten hat nicht geklappt. Ist der 2-Faktor-Login (TOTP) im Supabase-Projekt eingeschaltet?");
      return;
    }
    setFactorId(data.id);
    setQr(data.totp.qr_code);
    setSecret(data.totp.secret);
    setPhase("scannen");
  }

  async function bestaetigen(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase || !factorId) return;
    setBusy(true);
    setError(null);
    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId, code: code.replace(/\s+/g, "") });
    setBusy(false);
    if (verifyError) {
      setError("Der Code stimmt nicht. Bitte den aktuellen 6-stelligen Code aus der App eingeben.");
      setCode("");
      return;
    }
    setPhase("fertig");
  }

  const box = "rounded-2xl border border-line bg-white p-6";

  if (phase === "laden") return <p className="text-center text-ivory-dim">Einen Moment…</p>;

  if (phase === "aktiv" || phase === "fertig") {
    return (
      <div className={box}>
        <p className="font-semibold text-[#2f855a]">{phase === "fertig" ? "Eingerichtet!" : "Der 2-Faktor-Login ist aktiv."}</p>
        <p className="mt-2 text-sm text-ivory-dim">
          Ab jetzt fragt der Login nach dem Passwort zusätzlich den Code aus Ihrer App. Ohne Ihr Handy kommt niemand ins CRM, auch nicht mit Ihrem Passwort.
        </p>
        <p className="mt-2 text-sm text-ivory-dim">Neues Handy? Melden Sie sich bei einem Partner: Er kann den alten Faktor in Supabase entfernen, dann richten Sie ihn hier neu ein.</p>
        <Link href="/admin" className="mt-5 inline-block rounded-full bg-amber px-6 py-3 text-sm font-semibold text-white">
          Zum CRM
        </Link>
      </div>
    );
  }

  if (phase === "scannen") {
    return (
      <form onSubmit={bestaetigen} className={box}>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-ivory-dim">
          <li>Authenticator-App öffnen (z.B. Google Authenticator, Microsoft Authenticator oder 1Password).</li>
          <li>Neues Konto hinzufügen und diesen QR-Code scannen.</li>
          <li>Den 6-stelligen Code unten eingeben.</li>
        </ol>
        {qr && (
          // eslint-disable-next-line @next/next/no-img-element -- QR kommt als Daten-URL von Supabase
          <img src={qr} alt="QR-Code für die Authenticator-App" className="mx-auto mt-5 h-48 w-48 rounded-xl border border-line bg-white p-2" />
        )}
        {secret && (
          <p className="mt-3 text-center text-xs text-ivory-dim">
            Scannen geht nicht? Diesen Schlüssel von Hand eingeben:
            <span className="mt-1 block select-all break-all font-mono text-sm text-ivory">{secret}</span>
          </p>
        )}
        <label htmlFor="mfa-neu" className="mt-5 block font-mono text-xs uppercase tracking-wide text-ivory-dim">
          Code aus der App
        </label>
        <input
          id="mfa-neu"
          required
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="123 456"
          className="mt-1.5 w-full rounded-xl border border-line bg-ink-2 px-4 py-3 text-center font-mono text-2xl tracking-[0.3em] text-ivory focus:border-amber focus:outline-none"
        />
        {error && <p className="mt-3 text-sm text-[#c0392b]">{error}</p>}
        <button type="submit" disabled={busy} className="mt-4 w-full rounded-full bg-amber px-6 py-3 text-sm font-semibold text-white disabled:opacity-60">
          {busy ? "Einen Moment…" : "Bestätigen und aktivieren"}
        </button>
      </form>
    );
  }

  return (
    <div className={box}>
      <p className="font-semibold text-ivory">Noch nicht eingerichtet</p>
      <p className="mt-2 text-sm text-ivory-dim">
        Mit dem 2-Faktor-Login braucht es zum Anmelden das Passwort und einen Code vom eigenen Handy. Ein gestohlenes Passwort allein reicht dann nicht mehr. Dauert zwei
        Minuten.
      </p>
      {error && <p className="mt-3 text-sm text-[#c0392b]">{error}</p>}
      <button type="button" onClick={starten} disabled={busy} className="mt-5 w-full rounded-full bg-amber px-6 py-3 text-sm font-semibold text-white disabled:opacity-60">
        {busy ? "Einen Moment…" : "Jetzt einrichten"}
      </button>
    </div>
  );
}
