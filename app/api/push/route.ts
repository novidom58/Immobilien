import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Push-Anmeldung eines Geräts speichern oder entfernen (nur eigene).

async function currentUser() {
  const supabase = await createClient();
  if (!supabase) return { supabase: null, user: null };
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function POST(request: Request) {
  const { supabase, user } = await currentUser();
  if (!supabase || !user) return NextResponse.json({ error: "Bitte anmelden." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { endpoint?: string; keys?: { p256dh?: string; auth?: string } } | null;
  const endpoint = String(body?.endpoint ?? "");
  if (!endpoint.startsWith("https://") || !body?.keys?.p256dh || !body.keys.auth) return NextResponse.json({ error: "Ungültig." }, { status: 400 });
  await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
  const { error } = await supabase.from("push_subscriptions").insert({ user_id: user.id, endpoint, p256dh: body.keys.p256dh, auth: body.keys.auth });
  if (error) return NextResponse.json({ error: error.message.includes("push_subscriptions") ? "Noch nicht eingerichtet." : "Speichern fehlgeschlagen." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(request: Request) {
  const { supabase, user } = await currentUser();
  if (!supabase || !user) return NextResponse.json({ error: "Bitte anmelden." }, { status: 401 });
  const body = (await request.json().catch(() => null)) as { endpoint?: string } | null;
  if (body?.endpoint) await supabase.from("push_subscriptions").delete().eq("endpoint", body.endpoint);
  return NextResponse.json({ ok: true });
}
