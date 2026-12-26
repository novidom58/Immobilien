import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { mfaBlock } from "@/lib/mfa";
import { notifyPortalUser, serviceClient } from "@/lib/notify";

// Antwort des Teams auf eine Portal-Nachricht. Nur Admin oder Mitarbeitende.
// Der Kunde bekommt «Es gibt Neues» per Mail und Push (Link zu #nachrichten).
// Mit { gelesen: true } werden die Nachrichten des Kunden als gelesen markiert.

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Nicht eingerichtet." }, { status: 503 });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Bitte anmelden." }, { status: 401 });
  const { data: profile } = await supabase.from("profiles").select("role, full_name, berater_name").eq("id", user.id).maybeSingle();
  if (!profile || !["admin", "mitarbeiter"].includes(String(profile.role))) return NextResponse.json({ error: "Keine Berechtigung." }, { status: 403 });
  const mfaFehler = await mfaBlock(supabase);
  if (mfaFehler) return NextResponse.json({ error: mfaFehler }, { status: 403 });
  const admin = serviceClient();
  if (!admin) return NextResponse.json({ error: "Nicht eingerichtet." }, { status: 503 });

  const body = (await request.json().catch(() => null)) as { userId?: string; text?: string; gelesen?: boolean } | null;
  const userId = String(body?.userId ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return NextResponse.json({ error: "Ungültig." }, { status: 400 });

  if (body?.gelesen) {
    await admin.from("nachrichten").update({ gelesen_at: new Date().toISOString() }).eq("user_id", userId).eq("von", "kunde").is("gelesen_at", null);
    return NextResponse.json({ ok: true });
  }

  const text = String(body?.text ?? "").trim().slice(0, 4000);
  if (!text) return NextResponse.json({ error: "Bitte eine Antwort schreiben." }, { status: 400 });
  const absender = String(profile.full_name || profile.berater_name || "NoviDom-Team").trim();
  const { data, error } = await admin
    .from("nachrichten")
    .insert({ user_id: userId, von: "team", text, absender })
    .select("id, user_id, von, text, absender, gelesen_at, created_at")
    .single();
  if (error) return NextResponse.json({ error: "Konnte nicht senden." }, { status: 500 });
  await admin.from("nachrichten").update({ gelesen_at: new Date().toISOString() }).eq("user_id", userId).eq("von", "kunde").is("gelesen_at", null);
  await notifyPortalUser(userId, "nachrichten", { force: true });
  return NextResponse.json({ ok: true, nachricht: data });
}
