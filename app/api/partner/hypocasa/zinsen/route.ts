import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { sendSaronAlarm } from "@/lib/saronAlarm";

// Richtzinsen aus dem HypoCasa-CRM: Werden die Zinsen dort gespeichert, schickt das
// CRM sie hierher (Server zu Server, Header X-ND-Key = NOVIDOM_PARTNER_KEY). So
// pflegt man die Zinsen nur an einer Stelle und beide Webseiten zeigen dieselben.
// Nur Zinssätze, keine Personendaten.

const MAP: Record<string, string> = { SARON: "saron", "3 Jahre": "3", "5 Jahre": "5", "7 Jahre": "7", "10 Jahre": "10" };

export async function POST(request: Request) {
  const key = process.env.NOVIDOM_PARTNER_KEY;
  if (!key || request.headers.get("x-nd-key") !== key) return NextResponse.json({ error: "Nicht erlaubt." }, { status: 401 });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const service = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !service) return NextResponse.json({ error: "Datenbank nicht eingerichtet." }, { status: 503 });

  let body: { zinsen?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  }
  const input = body.zinsen && typeof body.zinsen === "object" ? body.zinsen : {};

  const admin = createSupabaseClient(url, service);
  const { data: current } = await admin.from("zinssaetze").select("laufzeit, zins");
  const previous = new Map((current ?? []).map((r) => [r.laufzeit as string, Number(r.zins)]));

  const rows: { laufzeit: string; zins: number; vorwoche: number | null; updated_at: string }[] = [];
  for (const [hc, laufzeit] of Object.entries(MAP)) {
    const raw = input[hc];
    if (raw === null || raw === undefined || raw === "") continue;
    const zins = Math.round(Number(raw) * 100) / 100;
    if (!Number.isFinite(zins) || zins < 0 || zins > 10) continue;
    const before = previous.get(laufzeit);
    if (before === zins) continue;
    rows.push({ laufzeit, zins, vorwoche: before ?? null, updated_at: new Date().toISOString() });
  }
  if (rows.length) {
    const { error } = await admin.from("zinssaetze").upsert(rows);
    if (error) return NextResponse.json({ error: "Speichern fehlgeschlagen." }, { status: 500 });
  }

  // Wie beim Speichern im NoviDom-Admin: bei deutlicher Bewegung SARON-Alarm verschicken
  const moved = rows.filter((r) => r.vorwoche !== null && Math.abs(r.zins - (r.vorwoche as number)) >= 0.1);
  let alarm = 0;
  if (moved.length) {
    const { data: all } = await admin.from("zinssaetze").select("laufzeit, zins, vorwoche");
    alarm = await sendSaronAlarm(admin, (all ?? []) as { laufzeit: string; zins: number; vorwoche: number | null }[], moved.map((m) => m.laufzeit));
  }

  revalidatePath("/admin/hypotheken");
  revalidatePath("/leistungen/finanzieren");
  return NextResponse.json({ ok: true, saved: rows.length, alarm });
}
