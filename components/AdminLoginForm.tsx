"use client";

import { PasswordInput } from "@/components/ui/PasswordInput";
import { useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ForgotPassword } from "@/components/ForgotPassword";
import { authErrorText } from "@/lib/authErrors";

export function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = createClient();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Zweiter Schritt: Code aus der Authenticator-App (?mfa=1 kommt vom CRM, wenn er fehlt)
  const [step, setStep] = useState<"login" | "code">(() => (searchParams.get("mfa") ? "code" : "login"));
  const [code, setCode] = useState("");

  if (!supabase) {
    return (
      <p className="rounded-xl border border-amber/30 bg-amber/10 p-6 text-center text-ivory-dim">
        Admin-Login ist noch nicht eingerichtet.
      </p>
    );
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setLoading(true);

    const { data, error: signInError } = await supabase.auth.signInWithPassword(
      { email, password },
    );
    if (signInError || !data.user) {
      setLoading(false);
      setError(
        signInError
          ? authErrorText(signInError, "admin")
          : "E-Mail oder Passwort ist falsch.",
      );
      return;
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", data.user.id)
      .single();

    if (profile?.role !== "admin" && profile?.role !== "mitarbeiter") {
      await supabase.auth.signOut();
      setLoading(false);
      setError(
        `Anmeldung hat geklappt, aber ${data.user.email ?? "dieses Konto"} hat noch keine Admin-Rechte. Ein Admin kann sie im CRM unter «Admin-Zugang einladen» vergeben (oder in Supabase per SQL).`,
      );
      return;
    }

    // 2-Faktor-Login eingerichtet? Dann zuerst den Code abfragen
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    setLoading(false);
    if (aal?.nextLevel === "aal2" && aal.currentLevel !== "aal2") {
      setStep("code");
      return;
    }
    weiter();
  }

  function weiter() {
    const wanted = searchParams.get("redirect") ?? "";
    // Nur Admin-Seiten dieser Website zulassen
    router.push(wanted.startsWith("/admin") ? wanted : "/admin");
    router.refresh();
  }

  async function handleCode(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!supabase) return;
    setError(null);
    setLoading(true);
    const { data: factors, error: listError } = await supabase.auth.mfa.listFactors();
    const factor = factors?.totp.find((f) => f.status === "verified");
    if (listError || !factor) {
      setLoading(false);
      setStep("login");
      setError("Bitte melden Sie sich zuerst mit E-Mail und Passwort an.");
      return;
    }
    const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({ factorId: factor.id, code: code.replace(/\s+/g, "") });
    setLoading(false);
    if (verifyError) {
      setError("Der Code stimmt nicht oder ist abgelaufen. Bitte den aktuellen Code aus der App eingeben.");
      setCode("");
      return;
    }
    weiter();
  }

  if (step === "code") {
    return (
      <form onSubmit={handleCode} className="flex flex-col gap-4">
        <div className="rounded-xl border border-line bg-ink-2 p-4 text-sm text-ivory-dim">
          <span className="block font-semibold text-ivory">2-Faktor-Login</span>
          Öffnen Sie Ihre Authenticator-App und geben Sie den 6-stelligen Code für NoviDom ein.
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="mfa-code" className="font-mono text-xs uppercase tracking-wide text-ivory-dim">
            Code
          </label>
          <input
            id="mfa-code"
            required
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,7}"
            maxLength={7}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="123 456"
            className="rounded-xl border border-line bg-ink-2 px-4 py-3 text-center font-mono text-2xl tracking-[0.3em] text-ivory placeholder:text-ivory-dim/30 focus:border-amber focus:outline-none"
          />
        </div>
        {error && <p className="text-sm text-red-400">{error}</p>}
        <button
          type="submit"
          disabled={loading}
          className="rounded-full bg-amber px-6 py-3 font-sans text-sm font-semibold uppercase tracking-wide text-ink disabled:opacity-60"
        >
          {loading ? "Einen Moment…" : "Bestätigen"}
        </button>
        <button
          type="button"
          onClick={async () => {
            await supabase.auth.signOut();
            setStep("login");
            setError(null);
          }}
          className="font-mono text-xs uppercase tracking-wide text-ivory-dim hover:text-ivory"
        >
          Mit anderem Konto anmelden
        </button>
      </form>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="email"
            className="font-mono text-xs uppercase tracking-wide text-ivory-dim"
          >
            E-Mail-Adresse
          </label>
          <input
            id="email"
            required
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded-xl border border-line bg-ink-2 px-4 py-3 text-ivory placeholder:text-ivory-dim/40 focus:border-amber focus:outline-none"
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="password"
            className="font-mono text-xs uppercase tracking-wide text-ivory-dim"
          >
            Passwort
          </label>
          <PasswordInput
            id="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="rounded-xl border border-line bg-ink-2 px-4 py-3 text-ivory placeholder:text-ivory-dim/40 focus:border-amber focus:outline-none"
            autoComplete="current-password"
          />
        </div>

        {error && <p className="text-sm text-red-400">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 rounded-full bg-amber px-6 py-3 font-sans text-sm font-semibold uppercase tracking-wide text-ink transition-shadow hover:shadow-[0_0_40px_-8px_rgba(143,106,57,0.28)] disabled:opacity-60"
        >
          {loading ? "Einen Moment…" : "Anmelden"}
        </button>
      </form>
      {/* Ausserhalb des Login-Formulars: verschachtelte Formulare lösen sonst beide Submits aus */}
      <div className="mt-1">
        <ForgotPassword initialEmail={email} />
      </div>
    </div>
  );
}
