import webpush from "web-push";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { createResendClient } from "@/lib/resend";

// «Es gibt Neues in Ihrem Kundenportal»: kurze Mail und, falls aktiviert,
// Push aufs Handy. Bewusst ohne Inhalt (keine Preise, keine Namen), der
// Kunde liest die Details nach dem Login. Pro Kunde höchstens alle 3 Stunden.

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://novidom-immo.ch";
const FROM = process.env.LEADS_EMAIL_FROM || "NoviDom Immobilien AG <onboarding@resend.dev>";
const PAUSE_MS = 3 * 3_600_000;

export function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createSupabaseClient(url, key) : null;
}

function pushReady() {
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails(`mailto:${process.env.LEADS_EMAIL_TO || "verkaufen@novidom-immo.ch"}`, pub, priv);
  return true;
}

/** Push an alle Geräte eines Kunden. Abgelaufene Anmeldungen werden gelöscht. */
export async function sendPush(admin: SupabaseClient, userId: string, ziel = "/dashboard") {
  if (!pushReady()) return 0;
  const { data } = await admin.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("user_id", userId);
  let sent = 0;
  for (const s of data ?? []) {
    try {
      await webpush.sendNotification(
        { endpoint: s.endpoint as string, keys: { p256dh: s.p256dh as string, auth: s.auth as string } },
        JSON.stringify({ title: "NoviDom", body: "Es gibt Neues in Ihrem Kundenportal.", url: ziel })
      );
      sent++;
    } catch (e) {
      const status = (e as { statusCode?: number }).statusCode;
      if (status === 404 || status === 410) await admin.from("push_subscriptions").delete().eq("id", s.id);
    }
  }
  return sent;
}

/**
 * Kunde benachrichtigen, dass es im Portal Neues gibt. `anker` führt direkt
 * zum passenden Bereich (z.B. «angebote»). Wirft nie.
 */
export async function notifyPortalUser(userId: string | null | undefined, anker = "", opts: { force?: boolean } = {}) {
  try {
    if (!userId) return;
    const admin = serviceClient();
    if (!admin) return;
    const { data: profile } = await admin.from("profiles").select("full_name, portal_notified_at").eq("id", userId).maybeSingle();
    const last = profile?.portal_notified_at ? new Date(profile.portal_notified_at as string).getTime() : 0;
    if (!opts.force && Date.now() - last < PAUSE_MS) return;

    const ziel = `/dashboard${anker ? `#${anker}` : ""}`;
    await sendPush(admin, userId, ziel);

    const resend = createResendClient();
    const { data: userRes } = await admin.auth.admin.getUserById(userId);
    const email = userRes?.user?.email;
    if (resend && email) {
      const name = String(profile?.full_name ?? "").trim();
      await resend.emails.send({
        from: FROM,
        to: email,
        subject: "Es gibt Neues in Ihrem Kundenportal",
        text: [
          name ? `Guten Tag ${name}` : "Guten Tag",
          "",
          "In Ihrem NoviDom-Kundenportal gibt es Neues für Sie.",
          "",
          `${SITE}${ziel}`,
          "",
          "Freundliche Grüsse",
          "NoviDom Immobilien AG",
        ].join("\n"),
      });
    }
    await admin.from("profiles").update({ portal_notified_at: new Date().toISOString() }).eq("id", userId);
  } catch {
    // Benachrichtigung ist ein Zusatz, Fehler dürfen nichts blockieren
  }
}

/** Eigentümer eines Objekts benachrichtigen. */
export async function notifyListingOwner(listingId: string, anker = "", opts: { force?: boolean } = {}) {
  const admin = serviceClient();
  if (!admin) return;
  const { data } = await admin.from("listings").select("owner_id").eq("id", listingId).maybeSingle();
  await notifyPortalUser((data?.owner_id as string | null) ?? null, anker, opts);
}

/** Kurze Meldung ans Team (z.B. Verkäufer hat ein Angebot beantwortet). */
export async function notifyTeam(subject: string, lines: string[]) {
  const resend = createResendClient();
  if (!resend) return;
  await resend.emails
    .send({ from: FROM, to: process.env.LEADS_EMAIL_TO || "verkaufen@novidom-immo.ch", subject, text: [...lines, "", `${SITE}/admin/inserate`].join("\n") })
    .catch(() => undefined);
}
