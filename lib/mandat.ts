import { createHash } from "node:crypto";
import { createResendClient } from "@/lib/resend";

// Verkaufsmandat online: gemeinsame Typen, Prüfsumme und Mails.
// Ein Maklervertrag ist in der Schweiz formfrei (OR 412 ff.). Die Unterschrift
// im Portal (Name, gezeichnete Unterschrift, Häkchen, Zeit, IP) dient als Beweis.

export type Mandat = {
  id: string;
  user_id: string;
  customer_id: string | null;
  listing_id: string | null;
  berater: string | null;
  objekt: string;
  preis_chf: number | null;
  provision_pct: number | null;
  provision_min_chf: number | null;
  laufzeit_monate: number;
  exklusiv: boolean;
  vereinbarungen: string | null;
  storage_path: string | null;
  status: "offen" | "unterschrieben" | "zurueckgezogen";
  created_at: string;
  signed_at: string | null;
  signed_name: string | null;
};

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "https://novidom-immo.ch";
const FROM = process.env.LEADS_EMAIL_FROM || "NoviDom Immobilien AG <onboarding@resend.dev>";
const TEAM = process.env.LEADS_EMAIL_TO || "verkaufen@novidom-immo.ch";

const chf = (n: number) => `CHF ${n.toLocaleString("de-CH").replace(/,/g, "'")}`;

/** Die vereinbarten Punkte als Zeilen, gleich im Portal, in der Mail und für die Prüfsumme. */
export function mandatPunkte(m: Pick<Mandat, "objekt" | "preis_chf" | "provision_pct" | "provision_min_chf" | "laufzeit_monate" | "exklusiv" | "vereinbarungen">) {
  return [
    { label: "Objekt", value: m.objekt },
    m.preis_chf ? { label: "Angebotspreis", value: chf(m.preis_chf) } : null,
    m.provision_pct
      ? {
          label: "Provision",
          value: `${m.provision_pct} % des Verkaufspreises${m.provision_min_chf ? `, mindestens ${chf(m.provision_min_chf)}` : ""}, nur im Erfolgsfall`,
        }
      : null,
    { label: "Laufzeit", value: `${m.laufzeit_monate} Monate, danach monatlich kündbar` },
    { label: "Art", value: m.exklusiv ? "Exklusives Verkaufsmandat" : "Nicht exklusives Verkaufsmandat" },
    m.vereinbarungen ? { label: "Besondere Vereinbarungen", value: m.vereinbarungen } : null,
  ].filter((x): x is { label: string; value: string } => x !== null);
}

/** Prüfsumme über den Inhalt, damit sich später zeigen lässt, was unterschrieben wurde. */
export function mandatHash(m: Mandat, signedName: string, signedAt: string) {
  const text = JSON.stringify({ id: m.id, punkte: mandatPunkte(m), pdf: m.storage_path, signedName, signedAt });
  return createHash("sha256").update(text).digest("hex");
}

/** Mail an den Kunden: Mandat liegt bereit. Bewusst ohne Vertragsinhalt. */
export async function mailMandatBereit(to: string, name: string | null) {
  const resend = createResendClient();
  if (!resend || !to) return false;
  const { error } = await resend.emails.send({
    from: FROM,
    to,
    subject: "Ihr Verkaufsmandat liegt zur Unterschrift bereit",
    text: [
      name ? `Guten Tag ${name}` : "Guten Tag",
      "",
      "Ihr Verkaufsmandat liegt in Ihrem Kundenportal bereit. Sie können es dort in Ruhe lesen und mit wenigen Klicks unterschreiben.",
      "",
      `${SITE}/dashboard#mandat`,
      "",
      "Fragen dazu? Antworten Sie einfach auf diese Mail oder rufen Sie uns an.",
      "",
      "Freundliche Grüsse",
      "NoviDom Immobilien AG",
    ].join("\n"),
  });
  return !error;
}

/** Nach der Unterschrift: Bestätigung an den Kunden und Meldung ans Team. */
export async function mailMandatUnterschrieben(m: Mandat, kundeEmail: string | null, signedName: string, signedAt: string) {
  const resend = createResendClient();
  if (!resend) return;
  const when = new Date(signedAt).toLocaleString("de-CH", { timeZone: "Europe/Zurich" });
  const punkte = mandatPunkte(m).map((p) => `${p.label}: ${p.value}`);
  if (kundeEmail) {
    await resend.emails.send({
      from: FROM,
      to: kundeEmail,
      subject: "Bestätigung: Verkaufsmandat unterschrieben",
      text: [
        `Guten Tag ${signedName}`,
        "",
        `Vielen Dank für Ihr Vertrauen. Sie haben Ihr Verkaufsmandat am ${when} im Kundenportal unterschrieben.`,
        "",
        ...punkte,
        "",
        `Das Mandat finden Sie jederzeit im Kundenportal: ${SITE}/dashboard#mandat`,
        "",
        "Wir melden uns in den nächsten Tagen mit den nächsten Schritten (Fotos, Unterlagen, Vermarktung).",
        "",
        "Freundliche Grüsse",
        "NoviDom Immobilien AG",
      ].join("\n"),
    });
  }
  await resend.emails.send({
    from: FROM,
    to: TEAM,
    subject: `Mandat unterschrieben: ${m.objekt}`,
    text: [`${signedName} hat das Verkaufsmandat am ${when} im Kundenportal unterschrieben.`, "", ...punkte, m.berater ? `Berater: ${m.berater}` : "", "", `${SITE}/admin/kunden`]
      .filter((l) => l !== undefined)
      .join("\n"),
  });
}
