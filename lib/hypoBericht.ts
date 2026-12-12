import type { SupabaseClient } from "@supabase/supabase-js";
import type { Resend } from "resend";
import { berichtZeilen, sanitizeHypotheken, type Richtzins } from "@/lib/hypothek";

// Monatlicher Hypotheken-Bericht an Kunden, die ihn im Cockpit eingeschaltet
// haben. Pro Lauf höchstens LIMIT Mails, damit das Tageslimit von Resend
// (Gratis-Plan 100 pro Tag) nicht überschritten wird; der Rest folgt am Tag danach.

const LIMIT = 40;
const ABSTAND_TAGE = 28;
const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://www.novidom-immo.ch";
const FROM = process.env.LEADS_EMAIL_FROM || "NoviDom Immobilien AG <onboarding@resend.dev>";

export async function sendHypoBerichte(admin: SupabaseClient, resend: Resend, now = new Date()) {
  const { data: rows, error } = await admin.from("customer_plans").select("user_id, hypotheken, eigentum").not("hypotheken", "is", null);
  if (error) return { fehler: error.message.includes("hypotheken") ? "SQL «Hypotheken-Cockpit» fehlt" : error.message };
  const { data: zinsRows } = await admin.from("zinssaetze").select("laufzeit, zins");
  const zinsen: Richtzins[] = ((zinsRows ?? []) as { laufzeit: string; zins: number }[]).map((z) => ({ laufzeit: z.laufzeit, zins: Number(z.zins) }));
  const monat = now.toLocaleDateString("de-CH", { month: "long", year: "numeric", timeZone: "Europe/Zurich" });

  let sent = 0;
  for (const row of rows ?? []) {
    if (sent >= LIMIT) break;
    const daten = sanitizeHypotheken(row.hypotheken);
    if (!daten.bericht || !daten.tranchen.length) continue;
    if (daten.bericht_at && now.getTime() - new Date(daten.bericht_at).getTime() < ABSTAND_TAGE * 86_400_000) continue;
    const { data: u } = await admin.auth.admin.getUserById(row.user_id as string);
    const email = u?.user?.email;
    if (!email) continue;
    const { data: profile } = await admin.from("profiles").select("full_name").eq("id", row.user_id).maybeSingle();
    const wert = (row.eigentum as { wert?: { mid?: number } } | null)?.wert?.mid ?? null;
    const name = String(profile?.full_name ?? "").trim();
    const { error: mailError } = await resend.emails.send({
      from: FROM,
      to: email,
      subject: `Ihr Hypotheken-Bericht ${monat}`,
      text: [
        name ? `Guten Tag ${name}` : "Guten Tag",
        "",
        `Hier Ihr Hypotheken-Bericht für ${monat}:`,
        "",
        ...berichtZeilen(daten, zinsen, wert, now),
        "",
        `Alle Details und Anpassungen im Kundenportal: ${SITE}/dashboard#hypothek`,
        "Einen Vergleich für die Verlängerung macht unser Partner HypoCasa, kostenlos und nur wenn Sie ihn im Portal anfragen.",
        "",
        "Richtzinsen sind unverbindlich; Ihr persönlicher Zins hängt von Objekt und Tragbarkeit ab.",
        "Keinen Bericht mehr? Im Kundenportal unter «Meine Hypothek» abstellen.",
        "",
        "Freundliche Grüsse",
        "NoviDom Immobilien AG",
      ].join("\n"),
    });
    if (mailError) continue;
    sent++;
    await admin
      .from("customer_plans")
      .update({ hypotheken: { ...daten, bericht_at: now.toISOString() } })
      .eq("user_id", row.user_id);
  }
  return { gesendet: sent };
}
