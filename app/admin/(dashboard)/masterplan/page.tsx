import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { MasterplanBoard } from "@/components/admin/MasterplanBoard";
import type { KennzahlKey, MasterplanItem } from "@/lib/masterplan";
import { TEAM } from "@/lib/team";

export const metadata: Metadata = {
  title: "Masterplan — Admin",
  robots: { index: false, follow: false },
};

export default async function AdminMasterplanPage() {
  const supabase = await createClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = user ? await supabase.from("profiles").select("role").eq("id", user.id).single() : { data: null };

  const { data, error } = await supabase.from("masterplan").select("*").order("sort").order("created_at");

  // Kennzahlen, die das CRM selbst zählt
  const zaehle = async (q: PromiseLike<{ count: number | null }>) => (await q).count ?? 0;
  const [mandate, online, verkauft, bewertungen, kaeufer, leads] = await Promise.all([
    zaehle(supabase.from("listings").select("id", { count: "exact", head: true })),
    zaehle(supabase.from("listings").select("id", { count: "exact", head: true }).in("status", ["active", "reserved"])),
    zaehle(supabase.from("listings").select("id", { count: "exact", head: true }).in("status", ["reserved", "sold"])),
    zaehle(supabase.from("termine").select("id", { count: "exact", head: true }).eq("type", "erstgespraech")),
    zaehle(supabase.from("customers").select("id", { count: "exact", head: true }).eq("ziel", "kaufen")),
    zaehle(supabase.from("leads").select("id", { count: "exact", head: true })),
  ]);
  const werte: Record<KennzahlKey, number> = { mandate, online, verkauft, bewertungen, kaeufer, leads };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Masterplan</div>
          <div className="page-sub">Ziele, Aufgaben und Fortschritt der nächsten 90 Tage. Alles lässt sich hier anpassen; die Kennzahlen zählt das CRM selbst.</div>
        </div>
      </div>
      {error ? (
        <div className="card" style={{ padding: 16, fontSize: 14 }}>
          Die Tabelle «masterplan» fehlt noch. Bitte den neuen Abschnitt am Ende von supabase/schema.sql im Supabase SQL Editor ausführen.
        </div>
      ) : (
        <MasterplanBoard
          initial={(data as MasterplanItem[] | null) ?? []}
          werte={werte}
          team={TEAM.map((t) => t.name.split(" ")[0])}
          istPartner={profile?.role === "admin"}
        />
      )}
    </div>
  );
}
