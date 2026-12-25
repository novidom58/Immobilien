import { serviceClient } from "@/lib/notify";
import { createResendClient } from "@/lib/resend";
import { OPERATOR } from "@/lib/legal";

// Willkommens-Mail nach der Registrierung: Begrüssung und drei Startknöpfe
// (Verkaufen, Kaufen, Grundriss). Wird beim ersten Besuch im Portal einmal
// verschickt (profiles.welcome_sent_at), nur für Konten der letzten 14 Tage,
// damit bestehende Kunden keine Willkommens-Mail bekommen.

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://novidom-immo.ch";
const FROM = process.env.LEADS_EMAIL_FROM || "NoviDom Immobilien AG <onboarding@resend.dev>";
const NEU_MS = 14 * 86_400_000;

const START = [
  { title: "Verkaufen", text: "Was ist Ihre Immobilie wert? Richtwert, Verkauf live und Mandat online.", href: "/dashboard#eigentum" },
  { title: "Kaufen", text: "Suchprofil anlegen und neue Objekte vor allen anderen erhalten.", href: "/dashboard#suchprofil" },
  { title: "Grundriss", text: "Möbel massstabsgetreu im echten Grundriss platzieren.", href: "/dashboard#t-planer" },
];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function welcomeMail(vorname: string) {
  const gruss = vorname ? `Guten Tag ${vorname}` : "Guten Tag";
  const subject = "Willkommen bei NoviDom";
  const text = [
    gruss,
    "",
    "Willkommen bei NoviDom, schön, dass Sie da sind. Ihr Kundenportal ist bereit. Womit möchten Sie starten?",
    "",
    ...START.flatMap((s) => [`${s.title}: ${s.text}`, `${SITE}${s.href}`, ""]),
    "Finanzierung und Versicherung: direkt verbunden mit unserem langjährigen Partner HypoCasa, nur mit Ihrer Einwilligung.",
    "",
    "Fragen? Antworten Sie einfach auf diese Mail.",
    "",
    "Freundliche Grüsse",
    "Ihr NoviDom-Team",
    "",
    `${OPERATOR.name} · ${OPERATOR.street} · ${OPERATOR.postalCode} ${OPERATOR.city}`,
  ].join("\n");

  const buttons = START.map(
    (s, i) => `
      <tr><td style="padding:0 0 10px">
        <a href="${SITE}${s.href}" style="display:block;text-decoration:none;border:1px solid #e6dfd3;border-radius:16px;background:#ffffff;padding:16px 18px">
          <span style="display:inline-block;font:600 11px/1 'Courier New',monospace;letter-spacing:2px;color:#8f6a39">0${i + 1}</span>
          <span style="display:block;margin-top:6px;font:700 18px/1.2 Helvetica,Arial,sans-serif;color:#191b1d">${esc(s.title)} &rarr;</span>
          <span style="display:block;margin-top:4px;font:400 14px/1.45 Helvetica,Arial,sans-serif;color:#5f6b78">${esc(s.text)}</span>
        </a>
      </td></tr>`,
  ).join("");

  const html = `<!doctype html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${subject}</title></head>
<body style="margin:0;background:#faf9f6">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#faf9f6"><tr><td align="center" style="padding:28px 14px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
      <tr><td style="padding:0 4px 20px"><img src="${SITE}/brand/novidom-logo.png" width="150" alt="NoviDom Immobilien &amp; Beratung" style="display:block;border:0;height:auto"></td></tr>
      <tr><td style="background:#191b1d;border-radius:24px 24px 0 0;padding:28px 26px">
        <div style="font:600 11px/1 'Courier New',monospace;letter-spacing:3px;color:#a57e47;text-transform:uppercase">Schön, dass Sie da sind</div>
        <div style="margin-top:10px;font:700 30px/1.1 Helvetica,Arial,sans-serif;color:#ffffff">${esc(gruss)}</div>
        <div style="margin-top:12px;font:400 15px/1.55 Helvetica,Arial,sans-serif;color:#d9d6cf">Willkommen bei NoviDom. Ihr Kundenportal ist bereit. Womit möchten Sie starten?</div>
      </td></tr>
      <tr><td style="background:#f3f0ea;border-radius:0 0 24px 24px;padding:20px 18px 12px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${buttons}</table>
      </td></tr>
      <tr><td style="padding:16px 4px 0">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-left:4px solid #c0392b;background:#ffffff;border-radius:12px"><tr><td style="padding:12px 14px;font:400 13px/1.5 Helvetica,Arial,sans-serif;color:#5f6b78">
          Finanzierung und Versicherung: <strong style="color:#c0392b">direkt verbunden</strong> mit unserem langjährigen Partner HypoCasa. Ihre Angaben gehen nur mit Ihrer Einwilligung hinüber.
        </td></tr></table>
      </td></tr>
      <tr><td style="padding:22px 4px 0;font:400 14px/1.55 Helvetica,Arial,sans-serif;color:#191b1d">
        Fragen? Antworten Sie einfach auf diese Mail.<br><br>Freundliche Grüsse<br>Ihr NoviDom-Team
      </td></tr>
      <tr><td style="padding:24px 4px 0;font:400 11px/1.5 Helvetica,Arial,sans-serif;color:#8a94a0">
        ${esc(OPERATOR.name)} · ${esc(OPERATOR.street)} · ${esc(OPERATOR.postalCode)} ${esc(OPERATOR.city)}<br>
        Sie erhalten diese Mail, weil Sie ein Konto im NoviDom-Kundenportal erstellt haben.
      </td></tr>
    </table>
  </td></tr></table>
</body></html>`;

  return { subject, text, html };
}

/**
 * Beim ersten Portal-Besuch einmal verschicken. Setzt zuerst welcome_sent_at
 * (nur wenn noch leer), damit zwei gleichzeitige Aufrufe nicht doppelt senden.
 * Fehlt die Spalte in der Datenbank, passiert nichts. Wirft nie.
 */
export async function sendWelcomeOnce(user: { id: string; email?: string | null; created_at?: string | null }) {
  try {
    if (!user.email || !user.created_at) return;
    if (Date.now() - new Date(user.created_at).getTime() > NEU_MS) return;
    const admin = serviceClient();
    const resend = createResendClient();
    if (!admin || !resend) return;
    const { data, error } = await admin
      .from("profiles")
      .update({ welcome_sent_at: new Date().toISOString() })
      .eq("id", user.id)
      .is("welcome_sent_at", null)
      .select("full_name");
    if (error || !data?.length) return;
    const vorname = String(data[0].full_name ?? "").trim().split(/\s+/)[0] ?? "";
    const mail = welcomeMail(vorname);
    await resend.emails.send({ from: FROM, to: user.email, replyTo: OPERATOR.email, ...mail });
  } catch {
    // Willkommens-Mail ist ein Zusatz
  }
}
