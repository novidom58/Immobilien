import { NextResponse } from "next/server";
import { rateLimit } from "@/lib/rateLimit";
import { sendToHypoCasa } from "@/lib/hypocasa";
import { createClient } from "@/lib/supabase/server";
import { kennzahlen, sanitizeHypotheken } from "@/lib/hypothek";

// Verlängerung aus dem Hypotheken-Cockpit: geht NUR mit Häkchen an HypoCasa
// (sendToHypoCasa, Rückfall Mail). NoviDom speichert dazu keine HypoCasa-Daten.

export async function POST(request: Request) {
  const limited = rateLimit(request, "hypothek-anfrage", 6);
  if (limited) return limited;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });
  if (body.hypocasaConsent !== true) return NextResponse.json({ error: "Bitte bestätigen Sie die Weitergabe an HypoCasa." }, { status: 400 });

  // Angemeldete Kunden: Name und E-Mail aus dem Konto
  let name = String(body.name ?? "").trim().slice(0, 120);
  let email = String(body.email ?? "").trim().slice(0, 200);
  const phone = String(body.phone ?? "").trim().slice(0, 40);
  const supabase = await createClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user?.email) {
      email = user.email;
      if (!name) {
        const { data: profile } = await supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle();
        name = String(profile?.full_name ?? "").trim() || email;
      }
    }
  }
  if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return NextResponse.json({ error: "Bitte Name und E-Mail angeben." }, { status: 400 });

  const daten = sanitizeHypotheken({ tranchen: body.tranchen });
  if (!daten.tranchen.length) return NextResponse.json({ error: "Bitte mindestens eine Tranche erfassen." }, { status: 400 });
  const k = kennzahlen(daten.tranchen, null);
  const ablauf = daten.tranchen.map((t) => t.ablauf).filter(Boolean).sort()[0] ?? null;
  const message = [
    "Verlängerung aus dem Hypotheken-Cockpit von NoviDom:",
    ...daten.tranchen.map(
      (t) => `- ${t.bank || "Tranche"}: ${t.art === "saron" ? "SARON" : "fest"}, CHF ${t.betrag.toLocaleString("de-CH")}, ${t.zins.toFixed(2)} %${t.ablauf ? `, Ablauf ${t.ablauf}` : ""}`
    ),
    `Total CHF ${k.total.toLocaleString("de-CH")}, Ø ${k.avgZins.toFixed(2)} %`,
    String(body.notiz ?? "").trim().slice(0, 500),
  ]
    .filter(Boolean)
    .join("\n");

  await sendToHypoCasa({ thema: "verlaengerung", name, email, phone, message, quelle: "hypotheken-cockpit", ablauf, betrag: k.total });
  return NextResponse.json({ ok: true });
}
