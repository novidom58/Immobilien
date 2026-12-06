import { NextResponse } from "next/server";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rateLimit";
import { mailMandatUnterschrieben, mandatHash, type Mandat } from "@/lib/mandat";

// Kunde unterschreibt sein Verkaufsmandat im Portal. Geschrieben wird mit dem
// Service-Key, damit niemand die Vertragspunkte selbst ändern kann.

export async function POST(request: Request) {
  const limited = rateLimit(request, "mandat", 10);
  if (limited) return limited;

  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Nicht eingerichtet." }, { status: 503 });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Bitte anmelden." }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { id?: string; name?: string; consent?: boolean; signatur?: string } | null;
  const name = String(body?.name ?? "").trim().slice(0, 120);
  const signatur = String(body?.signatur ?? "");
  if (!body?.id || !/^[0-9a-f-]{36}$/i.test(body.id)) return NextResponse.json({ error: "Mandat fehlt." }, { status: 400 });
  if (name.length < 3) return NextResponse.json({ error: "Bitte Ihren vollständigen Namen eingeben." }, { status: 400 });
  if (!body.consent) return NextResponse.json({ error: "Bitte bestätigen Sie das Häkchen." }, { status: 400 });
  if (!signatur.startsWith("data:image/png;base64,") || signatur.length > 400_000) {
    return NextResponse.json({ error: "Bitte unterschreiben Sie im Feld." }, { status: 400 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return NextResponse.json({ error: "Nicht eingerichtet." }, { status: 503 });
  const admin = createSupabaseClient(url, key);

  const { data: row } = await admin.from("mandate").select("*").eq("id", body.id).eq("user_id", user.id).maybeSingle();
  const mandat = row as Mandat | null;
  if (!mandat) return NextResponse.json({ error: "Mandat nicht gefunden." }, { status: 404 });
  if (mandat.status !== "offen") return NextResponse.json({ error: "Dieses Mandat ist nicht mehr offen." }, { status: 409 });

  const signedAt = new Date().toISOString();
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || null;
  const { error } = await admin
    .from("mandate")
    .update({
      status: "unterschrieben",
      signed_at: signedAt,
      signed_name: name,
      signed_ip: ip,
      signed_ua: (request.headers.get("user-agent") ?? "").slice(0, 300),
      signed_hash: mandatHash(mandat, name, signedAt),
      signatur_png: signatur,
    })
    .eq("id", mandat.id)
    .eq("status", "offen");
  if (error) return NextResponse.json({ error: "Speichern fehlgeschlagen. Bitte nochmals versuchen." }, { status: 500 });

  if (mandat.customer_id) {
    await admin.from("customer_activity").insert({ customer_id: mandat.customer_id, type: "notiz", text: `Verkaufsmandat im Portal unterschrieben (${name})` });
  }
  await mailMandatUnterschrieben(mandat, user.email ?? null, name, signedAt).catch(() => undefined);

  return NextResponse.json({ ok: true, signedAt });
}
