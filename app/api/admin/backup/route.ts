import { createClient } from "@/lib/supabase/server";
import { mfaBlock } from "@/lib/mfa";
import { serviceClient } from "@/lib/notify";
import { BACKUP_BUCKETS, BACKUP_TABLES } from "@/lib/backup";

// Datensicherung zum Herunterladen: alle Tabellen als JSON und die Liste der
// gespeicherten Dateien. Nur für Partner (role admin), mit 2-Faktor-Login falls
// eingerichtet. Die Datei enthält Personendaten: nur verschlüsselt ablegen.

export const maxDuration = 60;

type Admin = NonNullable<ReturnType<typeof serviceClient>>;

async function alleZeilen(admin: Admin, table: string) {
  const rows: unknown[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin.from(table).select("*").range(from, from + 999);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) return rows;
  }
}

async function dateien(admin: Admin, bucket: string, prefix = "", tiefe = 0): Promise<string[]> {
  if (tiefe > 4) return [];
  const { data, error } = await admin.storage.from(bucket).list(prefix, { limit: 1000 });
  if (error) throw new Error(error.message);
  const out: string[] = [];
  for (const f of data ?? []) {
    const pfad = prefix ? `${prefix}/${f.name}` : f.name;
    // Ordner haben keine id
    if (f.id) out.push(pfad);
    else out.push(...(await dateien(admin, bucket, pfad, tiefe + 1)));
  }
  return out;
}

export async function GET() {
  const supabase = await createClient();
  if (!supabase) return new Response("Nicht eingerichtet.", { status: 503 });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("Bitte anmelden.", { status: 401 });
  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
  if (profile?.role !== "admin") return new Response("Nur für Partner.", { status: 403 });
  if (await mfaBlock(supabase)) return new Response("2-Faktor-Login nötig.", { status: 403 });
  const admin = serviceClient();
  if (!admin) return new Response("Nicht eingerichtet.", { status: 503 });

  const tabellen: Record<string, unknown[]> = {};
  const fehler: Record<string, string> = {};
  for (const t of BACKUP_TABLES) {
    try {
      tabellen[t] = await alleZeilen(admin, t);
    } catch (e) {
      fehler[t] = (e as Error).message;
    }
  }
  const speicher: Record<string, string[]> = {};
  for (const b of BACKUP_BUCKETS) {
    try {
      speicher[b] = await dateien(admin, b);
    } catch (e) {
      fehler[`speicher:${b}`] = (e as Error).message;
    }
  }

  const heute = new Date().toISOString().slice(0, 10);
  const body = JSON.stringify(
    {
      erstellt: new Date().toISOString(),
      erstellt_von: user.email,
      hinweis: "Datensicherung NoviDom. Enthält Personendaten: nur verschlüsselt aufbewahren. Dateien selbst sichert das wöchentliche Backup.",
      tabellen,
      speicher,
      fehler,
    },
    null,
    1,
  );
  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="novidom-datensicherung-${heute}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
