import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { AdminNachrichten, type AdminNachricht } from "@/components/admin/AdminNachrichten";

export const metadata: Metadata = {
  title: "Nachrichten — Admin",
  robots: { index: false, follow: false },
};

export default async function AdminNachrichtenPage() {
  const supabase = await createClient();
  if (!supabase) return null;

  const { data, error } = await supabase
    .from("nachrichten")
    .select("id, user_id, von, text, absender, gelesen_at, created_at")
    .order("created_at", { ascending: false })
    .limit(500);
  const nachrichten = (data as AdminNachricht[] | null) ?? [];

  // Namen aus der Kundenakte (verknüpftes Portal-Konto), sonst aus der Nachricht
  const ids = [...new Set(nachrichten.map((n) => n.user_id))];
  const { data: kunden } = ids.length
    ? await supabase.from("customers").select("full_name, portal_user_id").in("portal_user_id", ids)
    : { data: [] as { full_name: string; portal_user_id: string }[] };
  const namen: Record<string, string> = {};
  for (const k of kunden ?? []) if (k.portal_user_id) namen[k.portal_user_id as string] = k.full_name as string;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">Nachrichten</div>
          <div className="page-sub">Was Kunden im Portal schreiben. Ihre Antwort erscheint im Portal, der Kunde erhält dazu eine Mail.</div>
        </div>
      </div>
      {error ? (
        <div className="card" style={{ padding: 16, fontSize: 14 }}>
          Die Tabelle «nachrichten» fehlt noch. Bitte den neuen Abschnitt am Ende von supabase/schema.sql im Supabase SQL Editor ausführen.
        </div>
      ) : (
        <AdminNachrichten initial={nachrichten} namen={namen} />
      )}
    </div>
  );
}
