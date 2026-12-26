import type { ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { mfaStatus } from "@/lib/mfa";
import { AdminShell } from "@/components/admin/AdminShell";
import { getLeadsWithActivity, getListingsForAdmin } from "@/lib/admin-data";
import { saleDeadlineProgress } from "@/lib/dates";
import "../admin-crm.css";

export default async function AdminDashboardLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();

  if (!supabase) {
    return (
      <main className="flex min-h-svh flex-col items-center justify-center bg-ink px-6 text-center">
        <p className="text-ivory">Admin-Bereich ist noch nicht eingerichtet.</p>
        <Link href="/" className="mt-4 font-mono text-xs uppercase tracking-wide text-amber underline underline-offset-4">
          Zurück zur Startseite
        </Link>
      </main>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login?redirect=/admin");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  const role = profile?.role === "admin" ? "admin" : profile?.role === "mitarbeiter" ? "mitarbeiter" : null;
  if (!role) redirect("/admin/login");

  // 2-Faktor-Login: eingerichtet, aber noch nicht bestätigt → Code abfragen;
  // nicht eingerichtet und Pflicht → zuerst einrichten
  const mfa = await mfaStatus(supabase);
  if (!mfa.ok) redirect("/admin/login?mfa=1");
  if (mfa.pflicht && !mfa.hasFactor) redirect("/admin/sicherheit");

  const [leads, listings] = await Promise.all([getLeadsWithActivity(supabase), getListingsForAdmin(supabase)]);

  const fristenCount = listings.filter((l) => {
    if (!l.activated_at || (l.status !== "active" && l.status !== "reserved")) return false;
    return saleDeadlineProgress(l.activated_at, l.sale_deadline_months).remainingDays <= 30;
  }).length;

  // Partner: offene Versicherungs-/Hypothekar-Meldungen zum Prüfen
  const { count: zurPruefung } =
    role === "admin" ? await supabase.from("staff_ertraege").select("id", { count: "exact", head: true }).is("bestaetigt_am", null) : { count: 0 };

  // Ungelesene Nachrichten aus dem Kundenportal (fehlt die Tabelle noch: 0)
  const { count: ungelesen } = await supabase.from("nachrichten").select("id", { count: "exact", head: true }).eq("von", "kunde").is("gelesen_at", null);

  const counts = {
    leads: leads.length,
    fristen: fristenCount,
    pruefen: zurPruefung ?? 0,
    nachrichten: ungelesen ?? 0,
  };

  return (
    <AdminShell userEmail={user.email ?? ""} counts={counts} role={role} mfaFehlt={!mfa.hasFactor}>
      {children}
    </AdminShell>
  );
}
