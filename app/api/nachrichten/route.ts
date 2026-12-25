import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rateLimit";
import { notifyTeam, serviceClient } from "@/lib/notify";

// Nachrichten aus dem Kundenportal: der eingeloggte Kunde schreibt seinem
// Berater (Einfügen über RLS, nur eigene und nur als «kunde»). Mit
// { gelesen: true } werden die Antworten des Teams als gelesen markiert.

export async function POST(request: Request) {
  const limited = rateLimit(request, "nachrichten", 20);
  if (limited) return limited;
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Nicht eingerichtet." }, { status: 503 });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Bitte anmelden." }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { text?: string; gelesen?: boolean } | null;

  if (body?.gelesen) {
    const admin = serviceClient();
    if (admin) {
      await admin.from("nachrichten").update({ gelesen_at: new Date().toISOString() }).eq("user_id", user.id).eq("von", "team").is("gelesen_at", null);
    }
    return NextResponse.json({ ok: true });
  }

  const text = String(body?.text ?? "").trim().slice(0, 4000);
  if (!text) return NextResponse.json({ error: "Bitte schreiben Sie eine Nachricht." }, { status: 400 });

  const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
  const name = String(profile?.full_name ?? "").trim() || user.email || "Kunde";
  const { data, error } = await supabase
    .from("nachrichten")
    .insert({ user_id: user.id, von: "kunde", text, absender: name })
    .select("id, von, text, absender, created_at")
    .single();
  if (error) return NextResponse.json({ error: "Die Nachricht konnte nicht gesendet werden. Bitte versuchen Sie es später nochmals." }, { status: 500 });

  await notifyTeam(`Neue Nachricht im Portal: ${name}`, [
    `${name}${user.email ? ` (${user.email})` : ""} hat im Kundenportal geschrieben:`,
    "",
    text,
    "",
    "Antworten unter Admin → Nachrichten.",
  ]);
  return NextResponse.json({ ok: true, nachricht: data });
}
