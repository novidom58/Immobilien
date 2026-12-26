import type { SupabaseClient } from "@supabase/supabase-js";

// 2-Faktor-Login (TOTP über eine Authenticator-App) für das Team.
// Wer einen zweiten Faktor eingerichtet hat, muss ihn bei jeder Anmeldung
// bestätigen (Stufe «aal2»). Mit ADMIN_MFA_PFLICHT=1 muss jedes Teammitglied
// ihn zuerst einrichten, bevor es ins CRM kommt.

export type MfaStatus = { hasFactor: boolean; ok: boolean; pflicht: boolean };

export async function mfaStatus(supabase: SupabaseClient): Promise<MfaStatus> {
  const pflicht = process.env.ADMIN_MFA_PFLICHT === "1";
  const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  // Kann die Stufe nicht gelesen werden (z.B. MFA im Projekt aus), niemanden aussperren
  if (error || !data) return { hasFactor: false, ok: true, pflicht: false };
  const hasFactor = data.nextLevel === "aal2";
  return { hasFactor, ok: !hasFactor || data.currentLevel === "aal2", pflicht };
}

/** Fehlertext für Server-Aktionen und Schnittstellen, null wenn alles in Ordnung ist. */
export async function mfaBlock(supabase: SupabaseClient): Promise<string | null> {
  const s = await mfaStatus(supabase);
  if (!s.ok) return "Bitte bestätigen Sie die Anmeldung mit dem Code aus Ihrer Authenticator-App.";
  if (s.pflicht && !s.hasFactor) return "Bitte richten Sie zuerst den 2-Faktor-Login ein (Admin → Sicherheit).";
  return null;
}
