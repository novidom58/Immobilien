import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MfaSetup } from "@/components/admin/MfaSetup";

export const metadata: Metadata = {
  title: "Sicherheit — Admin",
  robots: { index: false, follow: false },
};

// Ausserhalb des CRM-Rahmens, damit man auch hierher kommt, solange der
// 2-Faktor-Login noch fehlt (sonst würde das CRM zurück hierher leiten).
export default async function AdminSicherheitPage() {
  const supabase = await createClient();
  if (!supabase) redirect("/admin/login");
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/admin/login?redirect=/admin/sicherheit");
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin" && profile?.role !== "mitarbeiter") redirect("/admin/login");

  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-ink px-6 py-16">
      <Link href="/admin" className="mb-8 font-display text-lg font-semibold tracking-tight text-ivory">
        Novi<span className="text-amber">Dom</span>
      </Link>
      <div className="w-full max-w-md">
        <h1 className="text-center font-display text-2xl font-semibold text-ivory">2-Faktor-Login</h1>
        <p className="mt-2 text-center text-sm text-ivory-dim">Angemeldet als {user.email}</p>
        <div className="mt-8">
          <MfaSetup />
        </div>
      </div>
    </main>
  );
}
