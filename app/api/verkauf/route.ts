import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { rateLimit } from "@/lib/rateLimit";
import { notifyTeam, serviceClient } from "@/lib/notify";

// Antworten des Verkäufers im Portal: Kaufangebot, Preisvorschlag, Besichtigung.
// Geprüft wird, dass das Objekt dem eingeloggten Kunden gehört; geschrieben
// wird mit dem Service-Key und nur in die Antwort-Felder.

type Body =
  | { art: "angebot"; id: string; entscheid: "angenommen" | "abgelehnt" | "gegenangebot"; gegen_chf?: number; antwort?: string }
  | { art: "preis"; id: string; entscheid: "freigegeben" | "abgelehnt"; antwort?: string }
  | { art: "termin"; id: string; entscheid: "bestaetigt" | "passt_nicht"; antwort?: string };

const chf = (n: number | null | undefined) => (n ? `CHF ${n.toLocaleString("de-CH").replace(/,/g, "'")}` : "");

export async function POST(request: Request) {
  const limited = rateLimit(request, "verkauf", 30);
  if (limited) return limited;
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Nicht eingerichtet." }, { status: 503 });
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Bitte anmelden." }, { status: 401 });
  const admin = serviceClient();
  if (!admin) return NextResponse.json({ error: "Nicht eingerichtet." }, { status: 503 });

  const body = (await request.json().catch(() => null)) as Body | null;
  if (!body?.id || !/^[0-9a-f-]{36}$/i.test(body.id)) return NextResponse.json({ error: "Ungültig." }, { status: 400 });
  const antwort = String(body.antwort ?? "").trim().slice(0, 500) || null;
  const now = new Date().toISOString();

  const table = body.art === "angebot" ? "kaufangebote" : body.art === "preis" ? "preisvorschlaege" : body.art === "termin" ? "termine" : null;
  if (!table) return NextResponse.json({ error: "Ungültig." }, { status: 400 });
  const { data: row } = await admin.from(table).select("*").eq("id", body.id).maybeSingle();
  if (!row?.listing_id) return NextResponse.json({ error: "Nicht gefunden." }, { status: 404 });
  const { data: listing } = await admin.from("listings").select("id, owner_id, address, city, price_chf").eq("id", row.listing_id).maybeSingle();
  if (!listing || listing.owner_id !== user.id) return NextResponse.json({ error: "Nicht gefunden." }, { status: 404 });
  const objekt = `${listing.address}, ${listing.city}`;

  if (body.art === "angebot") {
    if (!["neu", "gegenangebot"].includes(row.status as string)) return NextResponse.json({ error: "Dieses Angebot ist schon beantwortet." }, { status: 409 });
    if (!["angenommen", "abgelehnt", "gegenangebot"].includes(body.entscheid)) return NextResponse.json({ error: "Ungültig." }, { status: 400 });
    const gegen = body.entscheid === "gegenangebot" ? Math.round(Number(body.gegen_chf) || 0) : null;
    if (body.entscheid === "gegenangebot" && (!gegen || gegen <= 0)) return NextResponse.json({ error: "Bitte Ihren Gegenvorschlag eingeben." }, { status: 400 });
    await admin.from("kaufangebote").update({ status: body.entscheid, gegen_chf: gegen, antwort, beantwortet_at: now }).eq("id", row.id);
    const was = body.entscheid === "angenommen" ? "angenommen" : body.entscheid === "abgelehnt" ? "abgelehnt" : `Gegenangebot ${chf(gegen)}`;
    await admin.from("listing_activity").insert({ listing_id: listing.id, text: `Kaufangebot ${chf(row.betrag_chf as number)}: ${was}` });
    await notifyTeam(`Angebot ${was}: ${objekt}`, [`Der Verkäufer hat das Angebot über ${chf(row.betrag_chf as number)} im Portal beantwortet: ${was}.`, antwort ? `Bemerkung: ${antwort}` : ""]);
  } else if (body.art === "preis") {
    if (row.status !== "offen") return NextResponse.json({ error: "Dieser Vorschlag ist schon beantwortet." }, { status: 409 });
    if (!["freigegeben", "abgelehnt"].includes(body.entscheid)) return NextResponse.json({ error: "Ungültig." }, { status: 400 });
    await admin.from("preisvorschlaege").update({ status: body.entscheid, antwort, beantwortet_at: now }).eq("id", row.id);
    if (body.entscheid === "freigegeben") {
      await admin.from("listings").update({ price_chf: row.neu_chf }).eq("id", listing.id);
      await admin.from("listing_activity").insert({ listing_id: listing.id, text: `Preis angepasst auf ${chf(row.neu_chf as number)}` });
    }
    await notifyTeam(`Preis ${body.entscheid === "freigegeben" ? "freigegeben" : "abgelehnt"}: ${objekt}`, [
      `Der Verkäufer hat den neuen Preis ${chf(row.neu_chf as number)} ${body.entscheid === "freigegeben" ? "freigegeben. Das Inserat ist angepasst." : "abgelehnt."}`,
      antwort ? `Bemerkung: ${antwort}` : "",
    ]);
  } else {
    if (!["bestaetigt", "passt_nicht"].includes(body.entscheid)) return NextResponse.json({ error: "Ungültig." }, { status: 400 });
    await admin.from("termine").update({ verkaeufer_status: body.entscheid, verkaeufer_notiz: antwort, verkaeufer_at: now }).eq("id", row.id);
    if (body.entscheid === "passt_nicht") {
      const wann = new Date(row.starts_at as string).toLocaleString("de-CH", { timeZone: "Europe/Zurich", dateStyle: "full", timeStyle: "short" });
      await notifyTeam(`Besichtigung passt nicht: ${objekt}`, [`Der Verkäufer kann am ${wann} nicht.`, antwort ? `Bemerkung: ${antwort}` : ""]);
    }
  }
  return NextResponse.json({ ok: true });
}
