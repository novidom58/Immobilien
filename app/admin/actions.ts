"use server";

import { readDetails, type ListingDetails } from "@/lib/listingDetails";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { mfaBlock } from "@/lib/mfa";
import { geocodeAddress } from "@/lib/geocode";
import { createResendClient } from "@/lib/resend";
import { STARTER_TEMPLATES } from "@/lib/emailTemplates";
import { CUSTOMER_ROLES } from "@/lib/constants";
import { OFFMARKET_HOURS } from "@/lib/offmarket";
import { sendBuyerAlerts } from "@/lib/buyerAlert";
import { sendSaronAlarm } from "@/lib/saronAlarm";
import { authErrorText } from "@/lib/authErrors";
import { mailMandatBereit } from "@/lib/mandat";
import { notifyListingOwner, sendPush, serviceClient as notifyClient } from "@/lib/notify";

const VALID_STATUS = ["active", "reserved", "sold", "draft"] as const;
const VALID_TYPES = ["Haus", "Wohnung", "Stockwerkeigentum", "Rendite", "Andere"] as const;

async function requireAdmin() {
  const supabase = await createClient();
  if (!supabase) return { supabase: null, error: "Supabase ist nicht eingerichtet." };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase: null, error: "Nicht angemeldet." };

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profileError) return { supabase: null, error: `Profil nicht lesbar: ${profileError.message}` };
  if (profile?.role !== "admin") return { supabase: null, error: "Keine Admin-Rechte." };
  const mfaFehler = await mfaBlock(supabase);
  if (mfaFehler) return { supabase: null, error: mfaFehler };

  return { supabase, error: null };
}

/**
 * Partner (role admin) und Mitarbeitende (role mitarbeiter). Was Mitarbeitende
 * sehen und ändern dürfen, regelt die Datenbank (RLS nach Zuteilung «Berater»);
 * hier wird nur geprüft, dass jemand zum Team gehört.
 */
async function requireStaff() {
  const supabase = await createClient();
  if (!supabase) return { supabase: null, error: "Supabase ist nicht eingerichtet.", role: null, berater: null };

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase: null, error: "Nicht angemeldet.", role: null, berater: null };

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  const role = (profile?.role as string | undefined) ?? null;
  if (role !== "admin" && role !== "mitarbeiter") return { supabase: null, error: "Keine Berechtigung.", role: null, berater: null };
  const mfaFehler = await mfaBlock(supabase);
  if (mfaFehler) return { supabase: null, error: mfaFehler, role: null, berater: null };
  const berater = role === "mitarbeiter" ? ((profile?.berater_name as string | null) ?? null) : null;
  if (role === "mitarbeiter" && !berater) {
    return { supabase: null, error: "Ihrem Login ist noch kein Berater zugeordnet. Bitte bei einem Partner melden.", role, berater };
  }
  return { supabase, error: null, role, berater };
}

/**
 * offer_type (Verkauf/Miete) gibt es erst nach dem SQL-Update. Fehlt die
 * Spalte noch, wird ein Verkaufsobjekt ohne das Feld gespeichert.
 */
async function saveWithOfferType(offerType: string, run: (extra: { offer_type?: string }) => PromiseLike<{ error: { message: string } | null }>) {
  const res = await run({ offer_type: offerType });
  if (res.error?.message.includes("offer_type")) {
    if (offerType === "kauf") return run({});
    return { error: { message: "Für Mietobjekte bitte zuerst das SQL «Mietobjekte» in Supabase ausführen." } };
  }
  return res;
}

function readOfferType(formData: FormData) {
  return formData.get("offer_type") === "miete" ? "miete" : "kauf";
}

/**
 * Speichert ein Inserat inkl. Eckdaten (Spalte details). Fehlt die Spalte noch,
 * wird ohne Eckdaten gespeichert und ein Hinweis aufs SQL zurückgegeben.
 */
async function saveListingRow(
  formData: FormData,
  run: (extra: { offer_type?: string; details?: ListingDetails }) => PromiseLike<{ error: { message: string } | null }>,
  current?: ListingDetails | null
) {
  const offerType = readOfferType(formData);
  // Grundriss für den Planer wird unter «Fotos & Titelbild» gesetzt und hier nicht überschrieben
  const details: ListingDetails = {
    ...(current?.grundriss ? { grundriss: current.grundriss } : {}),
    ...(current?.startseite ? { startseite: true } : {}),
    ...readDetails(formData),
  };
  const res = await saveWithOfferType(offerType, (extra) => run({ ...extra, details }));
  if (res.error?.message.includes("details")) {
    const retry = await saveWithOfferType(offerType, (extra) => run(extra));
    if (retry.error) return retry;
    return { error: { message: "Gespeichert, aber ohne Eckdaten. Bitte in Supabase das SQL «Objekt-Eckdaten» ausführen." }, saved: true };
  }
  return res;
}

/** Rundgang-Link aus Giraffe360 & Co. ohne «https://» kopiert? Dann ergänzen. */
function normalizeTourUrl(raw: string) {
  const url = raw.trim();
  if (!url) return "";
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

export async function createListing(formData: FormData) {
  const { supabase, error: authError, berater: staffBerater } = await requireStaff();
  if (!supabase) return { error: authError };

  const address = String(formData.get("address") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const postalCode = String(formData.get("postal_code") || "").trim();
  const priceRaw = String(formData.get("price_chf") || "").replace(/[^\d]/g, "");
  const title = String(formData.get("title") || "").trim();
  const typeRaw = String(formData.get("property_type") || "Haus");
  const roomsRaw = String(formData.get("rooms") || "").trim().replace(",", ".");
  const areaRaw = String(formData.get("living_area") || "").replace(/[^\d]/g, "");
  const description = String(formData.get("description") || "").trim();
  const tourUrl = normalizeTourUrl(String(formData.get("tour_url") || ""));
  const beraterRaw = staffBerater ?? String(formData.get("berater") || "").trim();
  const postedPortals = formData.getAll("posted_portals").map(String).filter(Boolean);

  if (!address || !city) return { error: "Adresse und Ort sind Pflichtfelder." };

  const propertyType = (VALID_TYPES as readonly string[]).includes(typeRaw) ? typeRaw : "Haus";

  // Best-effort: Pin für die Karte automatisch setzen; schlägt das fehl,
  // wird das Inserat trotzdem gespeichert.
  const coords = await geocodeAddress(address, city);

  const { error } = await saveListingRow(formData, (extra) => supabase.from("listings").insert({
    ...extra,
    address,
    city,
    postal_code: postalCode || null,
    price_chf: priceRaw ? Number(priceRaw) : null,
    title: title || null,
    property_type: propertyType,
    rooms: roomsRaw ? Number(roomsRaw) : null,
    living_area: areaRaw ? Number(areaRaw) : null,
    description: description || null,
    tour_url: tourUrl || null,
    berater: beraterRaw || null,
    posted_portals: postedPortals,
    lat: coords?.lat ?? null,
    lng: coords?.lng ?? null,
  }));

  if (error) return { error: `Speichern fehlgeschlagen: ${error.message}` };

  revalidatePath("/admin", "layout");
  revalidatePath("/");
  revalidatePath("/immobilien");
  return { error: null };
}

export async function updateListing(listingId: string, formData: FormData) {
  const { supabase, error: authError, berater: staffBerater } = await requireStaff();
  if (!supabase) return { error: authError };

  const address = String(formData.get("address") || "").trim();
  const city = String(formData.get("city") || "").trim();
  const postalCode = String(formData.get("postal_code") || "").trim();
  const priceRaw = String(formData.get("price_chf") || "").replace(/[^\d]/g, "");
  const title = String(formData.get("title") || "").trim();
  const typeRaw = String(formData.get("property_type") || "Haus");
  const roomsRaw = String(formData.get("rooms") || "").trim().replace(",", ".");
  const areaRaw = String(formData.get("living_area") || "").replace(/[^\d]/g, "");
  const description = String(formData.get("description") || "").trim();
  const tourUrl = normalizeTourUrl(String(formData.get("tour_url") || ""));
  const beraterRaw = staffBerater ?? String(formData.get("berater") || "").trim();
  const postedPortals = formData.getAll("posted_portals").map(String).filter(Boolean);

  if (!address || !city) return { error: "Adresse und Ort sind Pflichtfelder." };

  const propertyType = (VALID_TYPES as readonly string[]).includes(typeRaw) ? typeRaw : "Haus";

  // Bei Adress-/Ortsänderung erneut geocodieren, damit der Karten-Pin stimmt.
  const coords = await geocodeAddress(address, city);

  const { data: currentRow } = await supabase.from("listings").select("*").eq("id", listingId).maybeSingle();
  const currentDetails = (currentRow?.details as ListingDetails | null) ?? null;

  const { error } = await saveListingRow(formData, (extra) => supabase
    .from("listings")
    .update({
      ...extra,
      address,
      city,
      postal_code: postalCode || null,
      price_chf: priceRaw ? Number(priceRaw) : null,
      title: title || null,
      property_type: propertyType,
      rooms: roomsRaw ? Number(roomsRaw) : null,
      living_area: areaRaw ? Number(areaRaw) : null,
      description: description || null,
      tour_url: tourUrl || null,
      berater: beraterRaw || null,
      posted_portals: postedPortals,
      ...(coords ? { lat: coords.lat, lng: coords.lng } : {}),
    })
    .eq("id", listingId), currentDetails);

  if (error) return { error: `Speichern fehlgeschlagen: ${error.message}` };

  revalidatePath("/admin", "layout");
  revalidatePath("/");
  revalidatePath("/immobilien");
  revalidatePath(`/immobilien/${listingId}`);
  return { error: null };
}

/** Verkauf oder Vermietung direkt auf der Inseratskarte umstellen. */
export async function updateListingOffer(listingId: string, offer: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };
  if (offer !== "kauf" && offer !== "miete") return { error: "Ungültige Angebotsart." };

  const { error } = await supabase.from("listings").update({ offer_type: offer }).eq("id", listingId);
  if (error) {
    return { error: error.message.includes("offer_type") ? "Bitte zuerst das SQL «Leads archivieren und Mietobjekte» in Supabase ausführen." : error.message };
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/");
  revalidatePath("/immobilien");
  revalidatePath(`/immobilien/${listingId}`);
  return { error: null };
}

export async function updateListingStatus(listingId: string, status: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  if (!(VALID_STATUS as readonly string[]).includes(status)) {
    return { error: "Ungültiger Status." };
  }

  const { data: before } = await supabase
    .from("listings")
    .select("title, address, city, price_chf, status, activated_at")
    .eq("id", listingId)
    .single();

  const updatePayload: Record<string, unknown> = { status };
  if (before && before.status !== "active" && status === "active" && !before.activated_at) {
    updatePayload.activated_at = new Date().toISOString();
  }

  const { error } = await supabase.from("listings").update(updatePayload).eq("id", listingId);
  if (error) return { error: error.message };

  // Bei Erstaktivierung: Newsletter-Abonnenten über das neue Objekt informieren.
  if (before && before.status !== "active" && status === "active") {
    await notifyNewsletterSubscribers(supabase, listingId, before);
  }

  revalidatePath("/admin", "layout");
  revalidatePath("/");
  revalidatePath("/immobilien");
  return { error: null };
}

async function notifyNewsletterSubscribers(
  supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>,
  listingId: string,
  listing: { title: string | null; address: string; city: string; price_chf: number | null }
) {
  const resend = createResendClient();
  if (!resend) return;

  const { data: subscribers } = await supabase.from("newsletter_subscribers").select("email").limit(1000);
  if (!subscribers || subscribers.length === 0) return;

  const name = listing.title || `${listing.address}, ${listing.city}`;
  const price = listing.price_chf
    ? `CHF ${listing.price_chf.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "'")}`
    : "Preis auf Anfrage";
  const url = `${process.env.NEXT_PUBLIC_SITE_URL || "https://novidom-immo.ch"}/immobilien/${listingId}`;
  const from = process.env.LEADS_EMAIL_FROM || "NoviDom Immobilien AG <onboarding@resend.dev>";

  await Promise.allSettled(
    subscribers.map((s) =>
      resend.emails.send({
        from,
        to: s.email,
        subject: `Neu bei NoviDom: ${name}`,
        text: `Hallo\n\nEin neues Objekt ist bei NoviDom Immobilien AG online:\n\n${name}\n${price}\n\nAnsehen: ${url}\n\nFreundliche Grüsse\nNoviDom Immobilien AG`,
      })
    )
  );
}

const VALID_LEAD_STATUS = ["neu", "kontaktiert", "termin", "abgeschlossen", "irrelevant"] as const;

export async function updateLeadStatus(leadId: string, status: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  if (!(VALID_LEAD_STATUS as readonly string[]).includes(status)) {
    return { error: "Ungültiger Status." };
  }

  const { error } = await supabase.from("leads").update({ status }).eq("id", leadId);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

/** Lead archivieren (Fake, Test, anderweitig erledigt) oder zurückholen. */
export async function archiveLead(leadId: string, archive: boolean) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const { error } = await supabase
    .from("leads")
    .update({ archived_at: archive ? new Date().toISOString() : null })
    .eq("id", leadId);
  if (error) {
    return { error: error.message.includes("archived_at") ? "Bitte zuerst das SQL «Leads archivieren» in Supabase ausführen." : error.message };
  }

  revalidatePath("/admin", "layout");
  return { error: null };
}

/** Lead endgültig löschen, inkl. Kontakthistorie. */
export async function deleteLead(leadId: string) {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const { data, error } = await supabase.from("leads").delete().eq("id", leadId).select("id");
  if (error) return { error: error.message };
  // Ohne Lösch-Policy meldet Supabase keinen Fehler, löscht aber nichts
  if (!data?.length) return { error: "Nicht gelöscht. Bitte zuerst das SQL «Leads archivieren» in Supabase ausführen." };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function updateLeadNote(leadId: string, note: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const { error } = await supabase
    .from("leads")
    .update({ admin_note: note.trim() || null })
    .eq("id", leadId);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function updateLeadFollowUp(leadId: string, followUpAt: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const { error } = await supabase
    .from("leads")
    .update({ follow_up_at: followUpAt || null })
    .eq("id", leadId);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

const VALID_ACTIVITY_TYPES = ["email", "anruf", "besuch", "notiz"] as const;

export async function addLeadActivity(leadId: string, formData: FormData) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const text = String(formData.get("text") || "").trim();
  const typeRaw = String(formData.get("type") || "notiz");
  if (!text) return { error: "Text darf nicht leer sein." };

  const type = (VALID_ACTIVITY_TYPES as readonly string[]).includes(typeRaw) ? typeRaw : "notiz";

  const { error } = await supabase.from("lead_activity").insert({ lead_id: leadId, type, text });
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function deleteLeadActivity(activityId: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const { error } = await supabase.from("lead_activity").delete().eq("id", activityId);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function assignListingOwner(listingId: string, email: string) {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const trimmedEmail = email.trim();
  if (!trimmedEmail) return { error: "E-Mail-Adresse erforderlich." };

  const { error } = await supabase.rpc("admin_assign_listing_owner", {
    p_listing_id: listingId,
    p_customer_email: trimmedEmail,
  });
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function unassignListingOwner(listingId: string) {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const { error } = await supabase.from("listings").update({ owner_id: null }).eq("id", listingId);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function deleteListing(listingId: string) {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const { error } = await supabase.from("listings").delete().eq("id", listingId);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  revalidatePath("/");
  revalidatePath("/immobilien");
  return { error: null };
}

export async function updateCustomerDetails(customerId: string, formData: FormData) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const fullName = String(formData.get("full_name") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const birthdate = String(formData.get("birthdate") || "").trim();

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: fullName || null,
      phone: phone || null,
      birthdate: birthdate || null,
    })
    .eq("id", customerId);

  if (error) return { error: `Speichern fehlgeschlagen: ${error.message}` };

  revalidatePath("/admin", "layout");
  return { error: null };
}

const VALID_LEAD_TYPES = ["contact", "valuation", "access_request"] as const;

export async function createLeadManually(formData: FormData) {
  const { supabase, error: authError, berater: staffBerater } = await requireStaff();
  if (!supabase) return { error: authError };

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const message = String(formData.get("message") || "").trim();
  const typeRaw = String(formData.get("type") || "contact");
  const listingId = String(formData.get("listing_id") || "").trim();
  const source = String(formData.get("source") || "").trim();

  if (!name || !email) return { error: "Name und E-Mail sind Pflichtfelder." };

  const type = (VALID_LEAD_TYPES as readonly string[]).includes(typeRaw) ? typeRaw : "contact";

  const { error } = await supabase.from("leads").insert({
    ...(staffBerater ? { berater: staffBerater } : {}),
    type,
    name,
    email,
    phone: phone || null,
    message: message || null,
    listing_id: listingId || null,
    source: source || null,
  });

  if (error) return { error: `Speichern fehlgeschlagen: ${error.message}` };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function createBerater(formData: FormData) {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const name = String(formData.get("name") || "").trim();
  if (!name) return { error: "Name erforderlich." };

  const { error } = await supabase.from("berater").insert({ name });
  if (error) return { error: error.message.includes("duplicate") ? "Dieser Name existiert bereits." : error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function deleteBerater(id: string) {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const { error } = await supabase.from("berater").delete().eq("id", id);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

function getServiceRoleClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createSupabaseClient(url, serviceKey);
}

/**
 * Legt eine neue Kundenakte an (ohne Portal-Login - der kommt erst über
 * invitePortalAccess dazu, falls gewünscht). Ersetzt "Lead erfassen":
 * jeder manuell erfasste Kontakt landet direkt im Kundenstamm.
 */
export async function createCustomer(formData: FormData) {
  const { supabase, error: authError, berater: staffBerater } = await requireStaff();
  if (!supabase) return { error: authError };

  const vorname = String(formData.get("vorname") || "").trim();
  const nachname = String(formData.get("nachname") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const address = String(formData.get("address") || "").trim();
  const ziel = String(formData.get("ziel") || "").trim();
  const berater = staffBerater ?? String(formData.get("berater") || "").trim();
  const notes = String(formData.get("notes") || "").trim();
  const rollen = cleanRoles(formData.getAll("rollen").map(String));
  const quelle = String(formData.get("quelle") || "").trim().slice(0, 60);

  if (!nachname) return { error: "Nachname ist Pflichtfeld." };
  const fullName = [vorname, nachname].filter(Boolean).join(" ");

  const { error } = await supabase.from("customers").insert({
    full_name: fullName,
    email: email || null,
    phone: phone || null,
    address: address || null,
    ziel: ziel || null,
    berater: berater || null,
    notes: notes || null,
    ...(rollen.length ? { rollen } : {}),
    ...(quelle ? { quelle } : {}),
  });

  if (error) return { error: `Speichern fehlgeschlagen: ${error.message}` };

  revalidatePath("/admin", "layout");
  redirect("/admin/kunden");
}

export async function updateCustomer(customerId: string, formData: FormData) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const fullName = String(formData.get("full_name") || "").trim();
  const email = String(formData.get("email") || "").trim();
  const phone = String(formData.get("phone") || "").trim();
  const address = String(formData.get("address") || "").trim();
  const language = String(formData.get("language") || "Deutsch").trim();
  const ziel = String(formData.get("ziel") || "").trim();
  const berater = String(formData.get("berater") || "").trim();
  const notes = String(formData.get("notes") || "").trim();
  const budgetMinRaw = String(formData.get("budget_min") || "").replace(/[^\d]/g, "");
  const budgetMaxRaw = String(formData.get("budget_max") || "").replace(/[^\d]/g, "");
  const wunschOrt = String(formData.get("wunsch_ort") || "").trim();
  const objektTyp = String(formData.get("objekt_typ") || "").trim();
  const zimmerMinRaw = String(formData.get("zimmer_min") || "").trim().replace(",", ".");
  const wohnflaecheMinRaw = String(formData.get("wohnflaeche_min") || "").replace(/[^\d]/g, "");

  if (!fullName) return { error: "Name ist Pflichtfeld." };

  const { error } = await supabase
    .from("customers")
    .update({
      full_name: fullName,
      email: email || null,
      phone: phone || null,
      address: address || null,
      language: language || "Deutsch",
      ziel: ziel || null,
      berater: berater || null,
      notes: notes || null,
      budget_min: budgetMinRaw ? Number(budgetMinRaw) : null,
      budget_max: budgetMaxRaw ? Number(budgetMaxRaw) : null,
      wunsch_ort: wunschOrt || null,
      objekt_typ: objektTyp || null,
      zimmer_min: zimmerMinRaw ? Number(zimmerMinRaw) : null,
      wohnflaeche_min: wohnflaecheMinRaw ? Number(wohnflaecheMinRaw) : null,
    })
    .eq("id", customerId);

  if (error) return { error: `Speichern fehlgeschlagen: ${error.message}` };

  revalidatePath("/admin", "layout");
  return { error: null };
}

const VALID_ROLES = CUSTOMER_ROLES.map((r) => r.value) as string[];

function cleanRoles(roles: string[]) {
  return [...new Set(roles.filter((r) => VALID_ROLES.includes(r)))];
}

/**
 * Übernimmt einen Lead in den Kundenstamm. Gibt es die E-Mail schon als
 * Kunde, werden nur die Rollen ergänzt, damit keine Doppelakte entsteht.
 * Nachricht und Kontakthistorie des Leads wandern als Notizen mit.
 */
export async function convertLeadToCustomer(leadId: string, roles: string[]) {
  const { supabase, error: authError, berater: staffBerater } = await requireStaff();
  if (!supabase) return { error: authError, customerId: null };

  const { data: lead } = await supabase
    .from("leads")
    .select("*")
    .eq("id", leadId)
    .maybeSingle();
  if (!lead) return { error: "Lead nicht gefunden.", customerId: null };

  const rollen = cleanRoles(roles);
  const ziel = rollen.includes("verkaeufer") ? "verkaufen" : rollen.includes("kaeufer") || rollen.includes("interessent") ? "kaufen" : null;

  let customerId: string | null = null;
  if (lead.email) {
    const { data: existing } = await supabase.from("customers").select("id, rollen").ilike("email", lead.email).limit(1).maybeSingle();
    if (existing) {
      customerId = existing.id;
      const merged = cleanRoles([...((existing.rollen as string[] | null) ?? []), ...rollen]);
      const { error } = await supabase.from("customers").update({ rollen: merged }).eq("id", existing.id);
      if (error) return { error: `Rollen speichern fehlgeschlagen: ${error.message}`, customerId };
    }
  }

  if (!customerId) {
    const { data: created, error } = await supabase
      .from("customers")
      .insert({
        full_name: lead.name,
        email: lead.email || null,
        phone: lead.phone || null,
        ziel,
        listing_id: lead.listing_id ?? null,
        notes: lead.message || null,
        rollen,
        quelle: lead.source || "Website",
        source_lead_id: lead.id,
        berater: staffBerater ?? ((lead.berater as string | null) || null),
      })
      .select("id")
      .single();
    if (error || !created) return { error: `Kunde anlegen fehlgeschlagen: ${error?.message ?? "unbekannt"}`, customerId: null };
    customerId = created.id;
  }

  const { data: history } = await supabase.from("lead_activity").select("type, text, created_at").eq("lead_id", leadId);
  const roleLabels = rollen.map((r) => CUSTOMER_ROLES.find((c) => c.value === r)?.label ?? r).join(", ");
  await supabase.from("customer_activity").insert([
    { customer_id: customerId, type: "notiz", text: `Aus Lead übernommen (${lead.source || lead.type})${roleLabels ? ` als ${roleLabels}` : ""}` },
    ...(history ?? []).map((h) => ({ customer_id: customerId, type: h.type, text: h.text, created_at: h.created_at })),
  ]);
  await supabase.from("leads").update({ status: "kontaktiert" }).eq("id", leadId).eq("status", "neu");

  revalidatePath("/admin", "layout");
  return { error: null, customerId };
}

export async function setCustomerRoles(customerId: string, roles: string[]) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const { error } = await supabase.from("customers").update({ rollen: cleanRoles(roles) }).eq("id", customerId);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function setCustomerFinanzStatus(customerId: string, status: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };
  const value = status === "vorgeprueft" || status === "bestaetigt" ? status : null;

  const { error } = await supabase.from("customers").update({ finanz_status: value }).eq("id", customerId);
  if (error) return { error: error.message };
  if (value === "bestaetigt") {
    await supabase.from("customer_activity").insert({ customer_id: customerId, type: "notiz", text: "Finanzierung durch HypoCasa bestätigt" });
  }

  revalidatePath("/admin", "layout");
  return { error: null };
}

/** Hypothekenwächter: Eckdaten der laufenden Hypothek in der Kundenakte. */
export async function updateCustomerHypo(customerId: string, formData: FormData) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const ablauf = String(formData.get("hypo_ablauf") || "").trim();
  const betrag = String(formData.get("hypo_betrag") || "").replace(/[^\d]/g, "");
  const zins = String(formData.get("hypo_zins") || "").replace(",", ".").replace(/[^\d.]/g, "");
  const bank = String(formData.get("hypo_bank") || "").trim().slice(0, 80);

  const { error } = await supabase
    .from("customers")
    .update({
      hypo_ablauf: /^\d{4}-\d{2}-\d{2}$/.test(ablauf) ? ablauf : null,
      hypo_betrag: betrag ? Number(betrag) : null,
      hypo_zins: zins ? Number(zins) : null,
      hypo_bank: bank || null,
      hypo_erinnert_at: null,
    })
    .eq("id", customerId);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function markHypoContacted(customerId: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const { error } = await supabase.from("customers").update({ hypo_erinnert_at: new Date().toISOString() }).eq("id", customerId);
  if (error) return { error: error.message };
  await supabase.from("customer_activity").insert({ customer_id: customerId, type: "notiz", text: "Hypothekenwächter: wegen Verlängerung kontaktiert" });

  revalidatePath("/admin", "layout");
  return { error: null };
}

const VALID_CUSTOMER_TYPES = ["neukunde", "bestand", "ex"] as const;

export async function setCustomerTyp(customerId: string, typ: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  if (!(VALID_CUSTOMER_TYPES as readonly string[]).includes(typ)) {
    return { error: "Ungültiger Typ." };
  }

  const { error } = await supabase.from("customers").update({ typ }).eq("id", customerId);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function updateCustomerFollowUp(customerId: string, followUpAt: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const { error } = await supabase
    .from("customers")
    .update({ follow_up_at: followUpAt || null })
    .eq("id", customerId);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function deleteCustomer(customerId: string) {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const { error } = await supabase.from("customers").delete().eq("id", customerId);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function addCustomerActivity(customerId: string, formData: FormData) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const text = String(formData.get("text") || "").trim();
  const typeRaw = String(formData.get("type") || "notiz");
  const dateRaw = String(formData.get("date") || "").trim();
  if (!text) return { error: "Text darf nicht leer sein." };

  const type = (VALID_ACTIVITY_TYPES as readonly string[]).includes(typeRaw) ? typeRaw : "notiz";
  const createdAt = dateRaw ? new Date(dateRaw).toISOString() : undefined;

  const { error } = await supabase
    .from("customer_activity")
    .insert({ customer_id: customerId, type, text, ...(createdAt ? { created_at: createdAt } : {}) });
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

/**
 * Leichtgewichtiger Logger für die Mailvorlagen-Tools (Akquise, Nachfassen,
 * Unterlagen anfordern) - wird aufgerufen, sobald der Text kopiert oder im
 * E-Mail-Programm geöffnet wird, nicht erst beim tatsächlichen Versand
 * (den sehen wir ja nicht, da die Mail extern verschickt wird).
 */
export async function logCustomerEmailActivity(customerId: string, text: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const { error } = await supabase.from("customer_activity").insert({ customer_id: customerId, type: "email", text });
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function deleteCustomerActivity(activityId: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const { error } = await supabase.from("customer_activity").delete().eq("id", activityId);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

/**
 * Verknüpft/löst ein Inserat mit der Kundenakte. Hat der Kunde bereits
 * einen Portal-Login, wird listings.owner_id gleich mitgesetzt, damit
 * das Verkaufs-Cockpit (/dashboard) weiterhin funktioniert - das läuft
 * weiterhin über owner_id, customers.listing_id ist die admin-seitige
 * Sicht darauf.
 */
export async function assignCustomerListing(customerId: string, listingId: string | null) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const { data: customer, error: fetchError } = await supabase
    .from("customers")
    .select("portal_user_id, listing_id")
    .eq("id", customerId)
    .single();
  if (fetchError) return { error: fetchError.message };

  const { error } = await supabase.from("customers").update({ listing_id: listingId }).eq("id", customerId);
  if (error) return { error: error.message };

  if (customer?.portal_user_id) {
    const previousListingId = customer.listing_id as string | null;
    if (previousListingId && previousListingId !== listingId) {
      await supabase.from("listings").update({ owner_id: null }).eq("id", previousListingId);
    }
    if (listingId) {
      await supabase.from("listings").update({ owner_id: customer.portal_user_id }).eq("id", listingId);
    }
  }

  revalidatePath("/admin", "layout");
  return { error: null };
}

/**
 * Lädt eine bestehende Kundenakte zum Portal-Login ein (Supabase-Einladung
 * per E-Mail) und verknüpft die neue Auth-User-ID zurück mit der Akte.
 * Braucht SUPABASE_SERVICE_ROLE_KEY - ohne den Key meldet die Funktion
 * sauber einen Fehler statt zu crashen.
 */
export async function invitePortalAccess(customerId: string) {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const { data: customer, error: fetchError } = await supabase
    .from("customers")
    .select("full_name, email, listing_id")
    .eq("id", customerId)
    .single();
  if (fetchError || !customer) return { error: fetchError?.message || "Kunde nicht gefunden." };
  if (!customer.email) return { error: "Diese Kundenakte hat keine E-Mail-Adresse hinterlegt." };

  const adminClient = getServiceRoleClient();
  if (!adminClient) {
    return { error: "SUPABASE_SERVICE_ROLE_KEY ist nicht gesetzt - Einladungen sind serverseitig noch nicht eingerichtet." };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://novidom-immo.ch";
  const { data, error } = await adminClient.auth.admin.inviteUserByEmail(customer.email, {
    data: { full_name: customer.full_name },
    redirectTo: `${siteUrl}/reset-password`,
  });
  if (error) return { error: authErrorText(error, "admin") };

  const newUserId = data.user?.id;
  if (newUserId) {
    await supabase.from("customers").update({ portal_user_id: newUserId }).eq("id", customerId);
    if (customer.listing_id) {
      await supabase.from("listings").update({ owner_id: newUserId }).eq("id", customer.listing_id);
    }
  }

  revalidatePath("/admin", "layout");
  return { error: null };
}

/**
 * Für Gregy/Ruedi: legt einen Admin-Login an (nicht im Kundenstamm,
 * separate Einladung mit role=admin). Braucht SUPABASE_SERVICE_ROLE_KEY.
 */
export async function inviteAdmin(formData: FormData) {
  const { error: authError } = await requireAdmin();
  if (authError) return { error: authError, success: false };

  const email = String(formData.get("email") || "").trim();
  const fullName = String(formData.get("full_name") || "").trim();
  const role = formData.get("role") === "mitarbeiter" ? "mitarbeiter" : "admin";
  const beraterName = String(formData.get("berater_name") || "").trim();
  if (!email) return { error: "E-Mail-Adresse erforderlich.", success: false };
  if (role === "mitarbeiter" && !beraterName) {
    return { error: "Für Mitarbeitende bitte einen Berater-Namen wählen (zuerst oben als Berater anlegen).", success: false };
  }

  const adminClient = getServiceRoleClient();
  if (!adminClient) {
    return { error: "SUPABASE_SERVICE_ROLE_KEY ist nicht gesetzt - Einladungen sind serverseitig noch nicht eingerichtet.", success: false };
  }

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://novidom-immo.ch";
  const { data, error } = await adminClient.auth.admin.inviteUserByEmail(email, {
    data: fullName ? { full_name: fullName } : undefined,
    redirectTo: `${siteUrl}/reset-password`,
  });

  let userId = data?.user?.id ?? null;
  let existing = false;
  if (error) {
    // Konto gibt es schon (z.B. selbst registriert oder in Supabase angelegt):
    // dann einfach die Admin-Rolle vergeben, ohne neue Einladung.
    const alreadyThere = error.code === "email_exists" || /already|registered|exists/i.test(error.message ?? "");
    if (!alreadyThere) return { error: authErrorText(error, "admin"), success: false };
    userId = await findUserIdByEmail(adminClient, email);
    if (!userId) return { error: authErrorText(error, "admin"), success: false };
    existing = true;
  }
  if (!userId) return { error: "Benutzer konnte nicht angelegt werden.", success: false };

  const { error: roleError } = await adminClient
    .from("profiles")
    .upsert(
      { id: userId, role, ...(fullName ? { full_name: fullName } : {}), ...(beraterName ? { berater_name: beraterName } : {}) },
      { onConflict: "id" }
    );
  if (roleError) {
    const needsSql = /berater_name|profiles_role_check|violates check/i.test(roleError.message);
    return {
      error: needsSql
        ? "Für Mitarbeitende bitte zuerst in Supabase das SQL «Rollen und Mitarbeitende» ausführen."
        : `Rolle konnte nicht gesetzt werden: ${roleError.message}`,
      success: false,
    };
  }

  revalidatePath("/admin", "layout");
  return {
    error: null,
    success: true,
    message: existing
      ? `Das Konto bestand schon und ist jetzt ${role === "admin" ? "Partner" : `Mitarbeiter/in (${beraterName})`}. Login unter /admin/login.`
      : `Einladung verschickt. Nach dem Setzen des Passworts ist der Zugang als ${role === "admin" ? "Partner" : "Mitarbeiter/in"} aktiv.`,
  };
}

async function findUserIdByEmail(adminClient: NonNullable<ReturnType<typeof getServiceRoleClient>>, email: string) {
  const wanted = email.toLowerCase();
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await adminClient.auth.admin.listUsers({ page, perPage: 200 });
    if (error || !data) return null;
    const hit = data.users.find((u) => u.email?.toLowerCase() === wanted);
    if (hit) return hit.id;
    if (data.users.length < 200) return null;
  }
  return null;
}

type ImportRow = { name: string; email: string; phone: string; message: string };

export async function bulkImportCustomers(rows: ImportRow[]) {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError, count: 0, skipped: 0 };

  // Wer schon im CRM ist (gleiche E-Mail), wird nicht doppelt angelegt.
  const { data: existing } = await supabase.from("customers").select("email").not("email", "is", null);
  const known = new Set((existing ?? []).map((c) => String(c.email).trim().toLowerCase()));
  let skipped = 0;

  const payload = rows
    .filter((r) => r.name.trim())
    .filter((r) => {
      const email = r.email.trim().toLowerCase();
      if (!email) return true;
      if (known.has(email)) {
        skipped++;
        return false;
      }
      known.add(email);
      return true;
    })
    .map((r) => ({
      full_name: r.name.trim(),
      email: r.email.trim() || null,
      phone: r.phone.trim() || null,
      notes: r.message.trim() || null,
      typ: "bestand" as const,
      quelle: "Import",
    }));

  if (payload.length === 0)
    return skipped ? { error: null, count: 0, skipped } : { error: "Keine gültigen Zeilen (Name ist Pflicht).", count: 0, skipped: 0 };

  const { error } = await supabase.from("customers").insert(payload);
  if (error) return { error: error.message, count: 0, skipped: 0 };

  revalidatePath("/admin", "layout");
  return { error: null, count: payload.length, skipped };
}

/**
 * Schickt dem Kunden den Exposé-Link des verknüpften Inserats per E-Mail -
 * Ersatz für "Bankdossier senden" aus der Vorlage, angepasst auf unseren
 * Verkaufsfall. Braucht RESEND_API_KEY, meldet sonst sauber einen Fehler.
 */
export async function sendExposeEmail(customerId: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const { data: customer, error: fetchError } = await supabase
    .from("customers")
    .select("full_name, email, listing_id, listings!customers_listing_id_fkey(address, city, title)")
    .eq("id", customerId)
    .single();
  if (fetchError || !customer) return { error: fetchError?.message || "Kunde nicht gefunden." };
  if (!customer.email) return { error: "Diese Kundenakte hat keine E-Mail-Adresse hinterlegt." };
  if (!customer.listing_id) return { error: "Keine Immobilie verknüpft." };

  const resend = createResendClient();
  if (!resend) return { error: "RESEND_API_KEY ist nicht gesetzt - E-Mail-Versand ist noch nicht eingerichtet." };

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://novidom-immo.ch";
  const from = process.env.LEADS_EMAIL_FROM || "NoviDom Immobilien AG <onboarding@resend.dev>";
  const listing = customer.listings as unknown as { address: string; city: string; title: string | null } | null;
  const name = listing?.title || `${listing?.address ?? ""}, ${listing?.city ?? ""}`;
  const url = `${siteUrl}/immobilien/${customer.listing_id}/expose`;
  const firstName = customer.full_name.split(" ")[0];

  const { error } = await resend.emails.send({
    from,
    to: customer.email,
    subject: `Ihr Exposé: ${name}`,
    text: `Hallo ${firstName}\n\nHier ist der Link zu Ihrem Exposé:\n\n${url}\n\nFreundliche Grüsse\nIhr Team von NoviDom Immobilien AG`,
  });
  if (error) return { error: error.message };

  await supabase.from("customer_activity").insert({ customer_id: customerId, type: "email", text: "Exposé per E-Mail verschickt" });

  revalidatePath("/admin", "layout");
  return { error: null };
}

const REQUIRED_DOCUMENTS = [
  "Grundbuchauszug",
  "Grundrisspläne",
  "Gebäudeversicherungsausweis (GVB/GVZ)",
  "Energieausweis (GEAK), falls vorhanden",
  "Ausweiskopie",
];

/**
 * Warme Wiedervorlage-Mail an einen Bestandskunden, der länger nichts
 * mehr gehört hat - Gegenstück zur kalten Akquise-E-Mail.
 */
export async function sendFollowUpEmail(customerId: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const { data: customer, error: fetchError } = await supabase
    .from("customers")
    .select("full_name, email, berater")
    .eq("id", customerId)
    .single();
  if (fetchError || !customer) return { error: fetchError?.message || "Kunde nicht gefunden." };
  if (!customer.email) return { error: "Diese Kundenakte hat keine E-Mail-Adresse hinterlegt." };

  const resend = createResendClient();
  if (!resend) return { error: "RESEND_API_KEY ist nicht gesetzt - E-Mail-Versand ist noch nicht eingerichtet." };

  const from = process.env.LEADS_EMAIL_FROM || "NoviDom Immobilien AG <onboarding@resend.dev>";
  const firstName = customer.full_name.split(" ")[0];
  const berater = customer.berater || "Ihr Team von NoviDom Immobilien AG";

  const { error } = await resend.emails.send({
    from,
    to: customer.email,
    subject: "Kurzes Update zu Ihrem Anliegen",
    text: `Hallo ${firstName}\n\nWir wollten kurz nachfragen, ob sich bei Ihnen in der Zwischenzeit etwas getan hat oder ob noch Fragen offen sind. Gerne melden wir uns auch telefonisch, wenn Ihnen das lieber ist.\n\nFreundliche Grüsse\n${berater}\nNoviDom Immobilien AG`,
  });
  if (error) return { error: error.message };

  await supabase.from("customer_activity").insert({ customer_id: customerId, type: "email", text: "Nachfass-Mail verschickt" });

  revalidatePath("/admin", "layout");
  return { error: null };
}

/**
 * Fordert die üblichen Verkaufsunterlagen per E-Mail an.
 */
export async function sendDocumentRequestEmail(customerId: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const { data: customer, error: fetchError } = await supabase
    .from("customers")
    .select("full_name, email, berater")
    .eq("id", customerId)
    .single();
  if (fetchError || !customer) return { error: fetchError?.message || "Kunde nicht gefunden." };
  if (!customer.email) return { error: "Diese Kundenakte hat keine E-Mail-Adresse hinterlegt." };

  const resend = createResendClient();
  if (!resend) return { error: "RESEND_API_KEY ist nicht gesetzt - E-Mail-Versand ist noch nicht eingerichtet." };

  const from = process.env.LEADS_EMAIL_FROM || "NoviDom Immobilien AG <onboarding@resend.dev>";
  const firstName = customer.full_name.split(" ")[0];
  const berater = customer.berater || "Ihr Team von NoviDom Immobilien AG";
  const docList = REQUIRED_DOCUMENTS.map((d) => `• ${d}`).join("\n");

  const { error } = await resend.emails.send({
    from,
    to: customer.email,
    subject: "Unterlagen für den Verkauf",
    text: `Hallo ${firstName}\n\nDamit wir mit dem Verkauf weiterkommen, benötigen wir noch folgende Unterlagen von Ihnen:\n\n${docList}\n\nSie können uns diese einfach per E-Mail zurücksenden. Vielen Dank!\n\nFreundliche Grüsse\n${berater}\nNoviDom Immobilien AG`,
  });
  if (error) return { error: error.message };

  await supabase.from("customer_activity").insert({ customer_id: customerId, type: "email", text: "Unterlagen angefordert" });

  revalidatePath("/admin", "layout");
  return { error: null };
}

const VALID_TERMIN_TYPES = ["erstgespraech", "besichtigung", "notartermin", "sonstiges"] as const;

export async function createTermin(formData: FormData) {
  const { supabase, error: authError, berater: staffBerater } = await requireStaff();
  if (!supabase) return { error: authError };

  const title = String(formData.get("title") || "").trim();
  const typeRaw = String(formData.get("type") || "besichtigung");
  const date = String(formData.get("date") || "").trim();
  const time = String(formData.get("time") || "09:00").trim();
  const customerId = String(formData.get("customer_id") || "").trim();
  const berater = staffBerater ?? String(formData.get("berater") || "").trim();
  const notes = String(formData.get("notes") || "").trim();

  if (!title || !date) return { error: "Titel und Datum sind Pflichtfelder." };

  const type = (VALID_TERMIN_TYPES as readonly string[]).includes(typeRaw) ? typeRaw : "besichtigung";
  const startsAt = new Date(`${date}T${time || "09:00"}:00`);
  if (Number.isNaN(startsAt.getTime())) return { error: "Ungültiges Datum/Zeit." };

  const { error } = await supabase.from("termine").insert({
    title,
    type,
    starts_at: startsAt.toISOString(),
    customer_id: customerId || null,
    listing_id: String(formData.get("listing_id") || "").trim() || null,
    berater: berater || null,
    notes: notes || null,
  });

  if (error) return { error: error.message };
  const terminListing = String(formData.get("listing_id") || "").trim();
  if (terminListing && type === "besichtigung") await notifyListingOwner(terminListing, "besichtigungen");

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function deleteTermin(terminId: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const { error } = await supabase.from("termine").delete().eq("id", terminId);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

// ---------------------------------------------------------------------
// Mailvorlagen
// ---------------------------------------------------------------------

function readTemplateForm(formData: FormData) {
  const name = String(formData.get("name") || "").trim();
  const category = String(formData.get("category") || "Allgemein").trim() || "Allgemein";
  const subject = String(formData.get("subject") || "").trim();
  const body = String(formData.get("body") || "").trim();
  const daysRaw = Number(formData.get("follow_up_days"));
  const followUpDays = Number.isInteger(daysRaw) && daysRaw >= 1 && daysRaw <= 365 ? daysRaw : null;
  return { name, category, subject, body, follow_up_days: followUpDays };
}

export async function createEmailTemplate(formData: FormData) {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const template = readTemplateForm(formData);
  if (!template.name || !template.subject || !template.body) return { error: "Name, Betreff und Text sind Pflichtfelder." };

  const { error } = await supabase.from("email_templates").insert(template);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function updateEmailTemplate(templateId: string, formData: FormData) {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const template = readTemplateForm(formData);
  if (!template.name || !template.subject || !template.body) return { error: "Name, Betreff und Text sind Pflichtfelder." };

  const { error } = await supabase
    .from("email_templates")
    .update({ ...template, updated_at: new Date().toISOString() })
    .eq("id", templateId);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function deleteEmailTemplate(templateId: string) {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const { error } = await supabase.from("email_templates").delete().eq("id", templateId);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function seedStarterTemplates() {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const { data: existing, error: readError } = await supabase.from("email_templates").select("name");
  if (readError) return { error: readError.message };
  const names = new Set((existing ?? []).map((t) => t.name));
  const missing = STARTER_TEMPLATES.filter((t) => !names.has(t.name));
  if (missing.length === 0) return { error: null };

  const { error } = await supabase.from("email_templates").insert(missing);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  return { error: null };
}

type MailTarget = { kind: "customer" | "lead"; id: string };

/**
 * Hält fest, dass eine Vorlagen-Mail rausging: Eintrag in der
 * Kontakthistorie, optional neue Wiedervorlage, und ein neuer Lead
 * rückt auf "kontaktiert".
 */
async function recordMail(
  supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>,
  target: MailTarget,
  label: string,
  followUpAt: string | null
) {
  if (target.kind === "customer") {
    const { error } = await supabase.from("customer_activity").insert({ customer_id: target.id, type: "email", text: label });
    if (error) return error.message;
    if (followUpAt) {
      const { error: fuError } = await supabase.from("customers").update({ follow_up_at: followUpAt }).eq("id", target.id);
      if (fuError) return fuError.message;
    }
  } else {
    const { error } = await supabase.from("lead_activity").insert({ lead_id: target.id, type: "email", text: label });
    if (error) return error.message;
    const update: Record<string, string> = {};
    if (followUpAt) update.follow_up_at = followUpAt;
    const { data: lead } = await supabase.from("leads").select("status").eq("id", target.id).single();
    if (lead?.status === "neu") update.status = "kontaktiert";
    if (Object.keys(update).length > 0) {
      const { error: updError } = await supabase.from("leads").update(update).eq("id", target.id);
      if (updError) return updError.message;
    }
  }
  return null;
}

function isValidDate(value: string | null): value is string {
  return Boolean(value && /^\d{4}-\d{2}-\d{2}$/.test(value));
}

export async function logTemplateMail(target: MailTarget, label: string, followUpAt: string | null) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const error = await recordMail(supabase, target, label.slice(0, 200), isValidDate(followUpAt) ? followUpAt : null);
  if (error) return { error };

  revalidatePath("/admin", "layout");
  return { error: null };
}

export async function sendTemplateMail(
  target: MailTarget,
  mail: { to: string; subject: string; body: string; label: string },
  followUpAt: string | null
) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const to = mail.to.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) return { error: "Ungültige E-Mail-Adresse." };
  if (!mail.subject.trim() || !mail.body.trim()) return { error: "Betreff und Text dürfen nicht leer sein." };

  const resend = createResendClient();
  if (!resend) {
    return { error: "Direktversand ist noch nicht eingerichtet (RESEND_API_KEY fehlt). Bitte über das E-Mail-Programm senden." };
  }

  const from = process.env.LEADS_EMAIL_FROM || "NoviDom Immobilien AG <onboarding@resend.dev>";
  const replyTo = process.env.LEADS_EMAIL_TO || undefined;
  const { error: sendError } = await resend.emails.send({
    from,
    to,
    subject: mail.subject.trim(),
    text: mail.body,
    ...(replyTo ? { replyTo } : {}),
  });
  if (sendError) return { error: sendError.message };

  const error = await recordMail(supabase, target, mail.label.slice(0, 200), isValidDate(followUpAt) ? followUpAt : null);
  if (error) return { error: `Mail verschickt, aber nicht protokolliert: ${error}` };

  revalidatePath("/admin", "layout");
  return { error: null };
}

// ---------------------------------------------------------------------
// Off-Market-Vorverkauf: 48 Stunden nur für angemeldete Käufer
// ---------------------------------------------------------------------

export async function startOffMarket(listingId: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError, sent: 0 };

  const { data: before } = await supabase.from("listings").select("status, activated_at").eq("id", listingId).single();
  if (!before) return { error: "Inserat nicht gefunden.", sent: 0 };
  if (before.status !== "draft" && before.status !== "active") return { error: "Nur Entwürfe oder aktive Inserate.", sent: 0 };

  const until = new Date(Date.now() + OFFMARKET_HOURS * 3_600_000).toISOString();
  // Newsletter bewusst nicht: der geht an die Öffentlichkeit, erst nach der Exklusivphase.
  const { error } = await supabase
    .from("listings")
    .update({ status: "active", offmarket_until: until, ...(before.activated_at ? {} : { activated_at: new Date().toISOString() }) })
    .eq("id", listingId);
  if (error) return { error: error.message, sent: 0 };

  const alert = await notifyMatchingBuyers(listingId, false);
  revalidatePath("/admin", "layout");
  revalidatePath("/");
  revalidatePath("/immobilien");
  return { error: alert.error, sent: alert.sent };
}

export async function endOffMarket(listingId: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };

  const { error } = await supabase.from("listings").update({ offmarket_until: null }).eq("id", listingId);
  if (error) return { error: error.message };

  revalidatePath("/admin", "layout");
  revalidatePath("/");
  revalidatePath("/immobilien");
  return { error: null };
}

// ---------------------------------------------------------------------
// Käufer-Alarm: passende vorgemerkte Käufer über ein Objekt informieren
// ---------------------------------------------------------------------

export async function notifyMatchingBuyers(listingId: string, dryRun: boolean) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError, matches: 0, sent: 0 };
  const result = await sendBuyerAlerts(supabase, listingId, dryRun);
  if (!dryRun) revalidatePath("/admin", "layout");
  return result;
}

const ZINS_LAUFZEITEN = ["saron", "3", "5", "7", "10"] as const;

/** Richtzinsen fürs Zinsbarometer speichern; der bisherige Wert wird zur Vorwoche. */
export async function saveZinssaetze(formData: FormData) {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const { data: current } = await supabase.from("zinssaetze").select("laufzeit, zins");
  const previous = new Map((current ?? []).map((r) => [r.laufzeit as string, Number(r.zins)]));

  const rows = [];
  for (const laufzeit of ZINS_LAUFZEITEN) {
    const raw = String(formData.get(laufzeit) ?? "").replace(",", ".").trim();
    if (!raw) continue;
    const zins = Number(raw);
    if (!Number.isFinite(zins) || zins < 0 || zins > 10) return { error: `Ungültiger Zins bei ${laufzeit}.` };
    const before = previous.get(laufzeit);
    // Unveränderte Werte nicht als neue Woche zählen
    if (before === zins) continue;
    rows.push({ laufzeit, zins, vorwoche: before ?? null, updated_at: new Date().toISOString() });
  }
  if (rows.length) {
    const { error } = await supabase.from("zinssaetze").upsert(rows);
    if (error) return { error: `Speichern fehlgeschlagen: ${error.message}` };
  }

  // SARON-Alarm: bei einer deutlichen Bewegung (ab 0.10 Prozentpunkten) alle Abonnenten informieren
  const moved = rows.filter((r) => r.vorwoche !== null && Math.abs(r.zins - (r.vorwoche as number)) >= 0.1);
  let alarm = 0;
  if (moved.length) {
    const { data: all } = await supabase.from("zinssaetze").select("laufzeit, zins, vorwoche");
    alarm = await sendSaronAlarm(supabase, (all ?? []) as { laufzeit: string; zins: number; vorwoche: number | null }[], moved.map((m) => m.laufzeit));
  }

  revalidatePath("/admin/hypotheken");
  revalidatePath("/leistungen/finanzieren");
  return { error: null, saved: rows.length, alarm };
}

/**
 * Registriertes Website-Konto (Kundenlogin) ins CRM übernehmen. Gibt es den
 * Kunden mit dieser E-Mail schon, wird nur das Konto verknüpft.
 */
export async function adoptPortalAccount(userId: string) {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };

  const { data: accounts } = await supabase.rpc("admin_list_customers");
  const account = ((accounts ?? []) as { id: string; email: string; full_name: string | null; phone: string | null }[]).find(
    (a) => a.id === userId
  );
  if (!account) return { error: "Konto nicht gefunden." };

  const { data: existing } = await supabase.from("customers").select("id").ilike("email", account.email).limit(1).maybeSingle();
  const { error } = existing
    ? await supabase.from("customers").update({ portal_user_id: account.id }).eq("id", existing.id)
    : await supabase.from("customers").insert({
        full_name: account.full_name?.trim() || account.email,
        email: account.email,
        phone: account.phone || null,
        portal_user_id: account.id,
        quelle: "Website-Konto",
      });
  if (error) return { error: `Übernahme fehlgeschlagen: ${error.message}` };

  revalidatePath("/admin/kunden");
  return { error: null };
}

export type PortalSnapshot = {
  linked: boolean;
  email: string | null;
  profile: { full_name: string | null; phone: string | null; birthdate: string | null } | null;
  plan: {
    wunsch_ort: string | null;
    objekt_typ: string | null;
    zimmer_min: number | null;
    budget_max: number | null;
    kauf_zeitpunkt: string | null;
    alarm_opt_in: boolean;
    finanz: Record<string, unknown> | null;
    versicherung: Record<string, unknown> | null;
    eigentum: Record<string, unknown> | null;
    updated_at: string | null;
  } | null;
  favorites: { id: string; label: string }[];
  policies: { id: string; sparte: string; versicherer: string | null; policennummer: string | null; praemie_jahr: number | null; ablauf: string | null; kuendigungsfrist_monate: number | null; deckung: string | null; storage_path: string | null }[];
};

/**
 * Alles, was der Kunde selbst im Kundenportal eingegeben hat, live aus den
 * Portal-Tabellen gelesen. So sieht das Team immer genau dasselbe wie der Kunde.
 */
export async function getPortalSnapshot(customerId: string): Promise<{ error: string | null; data: PortalSnapshot | null }> {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError, data: null };

  const { data: customer } = await supabase.from("customers").select("portal_user_id, email").eq("id", customerId).maybeSingle();
  if (!customer) return { error: "Kunde nicht gefunden.", data: null };

  let userId = (customer.portal_user_id as string | null) ?? null;
  let email = (customer.email as string | null) ?? null;
  const { data: accounts } = await supabase.rpc("admin_list_customers");
  const list = (accounts ?? []) as { id: string; email: string; full_name: string | null; phone: string | null; birthdate: string | null }[];
  if (!userId && email) {
    const match = list.find((a) => a.email.toLowerCase() === email!.toLowerCase());
    if (match) {
      userId = match.id;
      // Gleich verknüpfen, damit Portal und CRM ab jetzt zusammengehören
      await supabase.from("customers").update({ portal_user_id: match.id }).eq("id", customerId);
    }
  }
  if (!userId) return { error: null, data: { linked: false, email, profile: null, plan: null, favorites: [], policies: [] } };

  const account = list.find((a) => a.id === userId) ?? null;
  email = account?.email ?? email;
  const { data: plan } = await supabase.from("customer_plans").select("*").eq("user_id", userId).maybeSingle();
  const { data: policyRows } = await supabase.from("customer_policies").select("*").eq("user_id", userId).order("sparte");

  const favIds = ((plan?.favorites as string[] | null) ?? []).slice(0, 30);
  const { data: favListings } = favIds.length
    ? await supabase.from("listings").select("id, title, address, city").in("id", favIds)
    : { data: [] as { id: string; title: string | null; address: string; city: string }[] };

  return {
    error: null,
    data: {
      linked: true,
      email,
      profile: account ? { full_name: account.full_name, phone: account.phone, birthdate: account.birthdate } : null,
      plan: plan
        ? {
            wunsch_ort: plan.wunsch_ort ?? null,
            objekt_typ: plan.objekt_typ ?? null,
            zimmer_min: plan.zimmer_min ?? null,
            budget_max: plan.budget_max ?? null,
            kauf_zeitpunkt: plan.kauf_zeitpunkt ?? null,
            alarm_opt_in: Boolean(plan.alarm_opt_in),
            finanz: (plan.finanz as Record<string, unknown> | null) ?? null,
            versicherung: (plan.versicherung as Record<string, unknown> | null) ?? null,
            eigentum: (plan.eigentum as Record<string, unknown> | null) ?? null,
            updated_at: plan.updated_at ?? null,
          }
        : null,
      favorites: (favListings ?? []).map((l) => ({ id: l.id, label: l.title || `${l.address}, ${l.city}` })),
      policies: (policyRows ?? []) as PortalSnapshot["policies"],
    },
  };
}


/** Lead einer Person zuteilen (nur Partner). Mitarbeitende sehen danach nur ihre Leads. */
export async function assignLead(leadId: string, berater: string) {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };
  const { error } = await supabase.from("leads").update({ berater: berater.trim() || null }).eq("id", leadId);
  if (error) {
    return {
      error: error.message.includes("berater")
        ? "Bitte zuerst in Supabase das SQL «Rollen und Mitarbeitende» ausführen."
        : `Zuteilen fehlgeschlagen: ${error.message}`,
    };
  }
  revalidatePath("/admin", "layout");
  return { error: null };
}

/**
 * Ein Objekt zuerst auf der Startseite zeigen (Hero und «Aktuelle Objekte»).
 * Es kann immer nur eines zuerst stehen; die Markierung der anderen fällt weg.
 */
export async function setStartseiteZuerst(listingId: string, on: boolean) {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };
  const { data: rows, error } = await supabase.from("listings").select("id, details");
  if (error) return { error: error.message };
  for (const row of rows ?? []) {
    const details = { ...((row.details as Record<string, unknown> | null) ?? {}) };
    const want = on && row.id === listingId;
    if (Boolean(details.startseite) === want) continue;
    if (want) details.startseite = true;
    else delete details.startseite;
    const { error: upError } = await supabase.from("listings").update({ details }).eq("id", row.id);
    if (upError) return { error: upError.message.includes("details") ? "Bitte zuerst in Supabase das SQL «Objekt-Eckdaten» ausführen." : upError.message };
  }
  revalidatePath("/");
  revalidatePath("/immobilien");
  revalidatePath("/admin/inserate");
  return { error: null };
}

/**
 * Police für einen Kunden ins Kundenportal legen (z.B. nach Brokermandat).
 * Mitarbeitende nur bei eigenen Kunden (RLS beim Lesen der Kundenakte);
 * geschrieben wird mit dem Service-Key, weil die Policen dem Portal-Konto
 * des Kunden gehören.
 */
export async function addCustomerPolicy(customerId: string, formData: FormData) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };
  const { data: customer } = await supabase.from("customers").select("id, portal_user_id").eq("id", customerId).maybeSingle();
  if (!customer) return { error: "Kunde nicht gefunden oder keine Berechtigung." };
  const userId = customer.portal_user_id as string | null;
  if (!userId) return { error: "Der Kunde hat noch kein Portal-Konto. Zuerst ein Konto anlegen oder verknüpfen." };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return { error: "Service-Key fehlt." };
  const admin = createSupabaseClient(url, key);

  const text = (k: string) => String(formData.get(k) ?? "").trim();
  const sparte = text("sparte") || "andere";
  let storagePath: string | null = null;
  const file = formData.get("file");
  if (file instanceof File && file.size > 0) {
    if (file.size > 15 * 1024 * 1024) return { error: "Datei grösser als 15 MB." };
    storagePath = `${userId}/police-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
    const { error: upError } = await admin.storage.from("kunden-dokumente").upload(storagePath, file, { contentType: file.type || undefined });
    if (upError) return { error: `Upload fehlgeschlagen: ${upError.message}` };
  }
  const praemie = Number(text("praemie_jahr").replace(/[^\d.]/g, ""));
  const { error } = await admin.from("customer_policies").insert({
    user_id: userId,
    sparte,
    versicherer: text("versicherer") || null,
    policennummer: text("policennummer") || null,
    praemie_jahr: praemie > 0 ? praemie : null,
    ablauf: text("ablauf") || null,
    kuendigungsfrist_monate: Number(text("kuendigungsfrist_monate")) || 3,
    deckung: text("deckung") || null,
    storage_path: storagePath,
  });
  if (error) return { error: error.message };
  await supabase.from("customer_activity").insert({ customer_id: customerId, type: "notiz", text: `Police erfasst (${sparte}${text("versicherer") ? `, ${text("versicherer")}` : ""})` });
  return { error: null };
}

/**
 * Zwei Kunden zu einem zusammenführen (nur Partner). «keep» bleibt bestehen
 * und übernimmt alle Felder, die bei ihm leer sind, die Rollen beider, die
 * Notizen und den Verlauf, die Termine und die Käufer-Alarme. «remove» wird
 * danach gelöscht.
 */
export async function mergeCustomers(keepId: string, removeId: string): Promise<{ error: string | null }> {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };
  if (!keepId || !removeId || keepId === removeId) return { error: "Bitte zwei verschiedene Kunden wählen." };

  const { data: rows, error: loadError } = await supabase.from("customers").select("*").in("id", [keepId, removeId]);
  if (loadError) return { error: loadError.message };
  const keep = rows?.find((r) => r.id === keepId) as Record<string, unknown> | undefined;
  const remove = rows?.find((r) => r.id === removeId) as Record<string, unknown> | undefined;
  if (!keep || !remove) return { error: "Kunde nicht gefunden." };

  const empty = (v: unknown) => v === null || v === undefined || v === "" || (Array.isArray(v) && v.length === 0);
  const patch: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(remove)) {
    if (["id", "created_at", "notes", "rollen"].includes(key)) continue;
    if (empty(keep[key]) && !empty(value)) patch[key] = value;
  }
  const rollen = Array.from(new Set([...((keep.rollen as string[] | null) ?? []), ...((remove.rollen as string[] | null) ?? [])]));
  if (rollen.length) patch.rollen = rollen;
  const notes = [keep.notes, remove.notes].filter((n) => typeof n === "string" && n.trim()) as string[];
  if (notes.length > 1 && notes[0] !== notes[1]) patch.notes = notes.join("\n\n");
  else if (notes.length === 1 && empty(keep.notes)) patch.notes = notes[0];
  // Der ältere Eintrag zählt als «Kunde seit»
  if (String(remove.created_at) < String(keep.created_at)) patch.created_at = remove.created_at;

  // Verknüpfte Daten umhängen (Verlauf, Termine, Käufer-Alarme)
  const steps = await Promise.all([
    supabase.from("customer_activity").update({ customer_id: keepId }).eq("customer_id", removeId),
    supabase.from("termine").update({ customer_id: keepId }).eq("customer_id", removeId),
  ]);
  const stepError = steps.find((s) => s.error)?.error;
  if (stepError) return { error: stepError.message };

  const { data: alerts } = await supabase.from("listing_alerts").select("*").eq("customer_id", removeId);
  if (alerts?.length) {
    await supabase
      .from("listing_alerts")
      .upsert(
        alerts.map((a) => ({ ...a, customer_id: keepId })),
        { onConflict: "listing_id,customer_id", ignoreDuplicates: true }
      );
  }

  // Erst löschen, dann aktualisieren: sonst kollidieren eindeutige Felder (z.B. Portal-Konto)
  const { error: deleteError } = await supabase.from("customers").delete().eq("id", removeId);
  if (deleteError) return { error: deleteError.message };
  if (Object.keys(patch).length) {
    const { error: updateError } = await supabase.from("customers").update(patch).eq("id", keepId);
    if (updateError) return { error: updateError.message };
  }
  await supabase.from("customer_activity").insert({
    customer_id: keepId,
    type: "notiz",
    text: `Zusammengeführt mit «${remove.full_name as string}»${remove.email ? ` (${remove.email as string})` : ""}`,
  });

  revalidatePath("/admin/kunden");
  revalidatePath("/admin/kunden/doppelte");
  return { error: null };
}

/**
 * Verkaufsmandat ins Kundenportal legen. Der Kunde bekommt eine Mail und
 * unterschreibt im Portal. Mitarbeitende nur bei eigenen Kunden.
 */
export async function createMandat(customerId: string, formData: FormData) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };
  const { data: customer } = await supabase
    .from("customers")
    .select("id, full_name, email, berater, listing_id, portal_user_id")
    .eq("id", customerId)
    .maybeSingle();
  if (!customer) return { error: "Kunde nicht gefunden oder keine Berechtigung." };
  const userId = customer.portal_user_id as string | null;
  if (!userId) return { error: "Der Kunde hat noch kein Portal-Konto. Zuerst ein Konto anlegen oder verknüpfen." };

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return { error: "Service-Key fehlt." };
  const admin = createSupabaseClient(url, key);

  const text = (k: string) => String(formData.get(k) ?? "").trim();
  const num = (k: string) => {
    const n = Number(text(k).replace(/['’\s]/g, "").replace(",", "."));
    return Number.isFinite(n) && n > 0 ? n : null;
  };
  const objekt = text("objekt");
  if (!objekt) return { error: "Bitte das Objekt angeben." };

  let storagePath: string | null = null;
  const file = formData.get("file");
  if (file instanceof File && file.size > 0) {
    if (file.size > 15 * 1024 * 1024) return { error: "Datei grösser als 15 MB." };
    if (file.type && file.type !== "application/pdf") return { error: "Bitte das Mandat als PDF hochladen." };
    storagePath = `mandate/${userId}/mandat-${Date.now()}.pdf`;
    const { error: upError } = await admin.storage.from("kunden-dokumente").upload(storagePath, file, { contentType: "application/pdf" });
    if (upError) return { error: `Upload fehlgeschlagen: ${upError.message}` };
  }

  const preis = num("preis_chf");
  const minimum = num("provision_min_chf");
  const { error } = await admin.from("mandate").insert({
    user_id: userId,
    customer_id: customer.id,
    listing_id: (customer.listing_id as string | null) ?? null,
    berater: (customer.berater as string | null) ?? null,
    objekt,
    preis_chf: preis ? Math.round(preis) : null,
    provision_pct: num("provision_pct"),
    provision_min_chf: minimum ? Math.round(minimum) : null,
    laufzeit_monate: Math.round(num("laufzeit_monate") ?? 6),
    exklusiv: formData.get("exklusiv") === "on",
    vereinbarungen: text("vereinbarungen") || null,
    storage_path: storagePath,
  });
  if (error) return { error: error.message.includes("mandate") ? "Bitte zuerst in Supabase das SQL «Verkaufsmandat online» ausführen." : error.message };

  const pushAdmin = notifyClient();
  if (pushAdmin) await sendPush(pushAdmin, userId, "/dashboard#mandat").catch(() => 0);
  const mailed = customer.email ? await mailMandatBereit(customer.email as string, (customer.full_name as string | null) ?? null) : false;
  await supabase
    .from("customer_activity")
    .insert({ customer_id: customerId, type: "notiz", text: `Verkaufsmandat ins Portal gelegt${mailed ? ", Kunde per Mail benachrichtigt" : " (keine Mail verschickt)"}` });
  return { error: null, mailed };
}

/** Offenes Mandat zurückziehen (z.B. falsche Angaben). Unterschriebene bleiben. */
export async function withdrawMandat(mandatId: string) {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError };
  const { error } = await supabase.from("mandate").update({ status: "zurueckgezogen" }).eq("id", mandatId).eq("status", "offen");
  return { error: error?.message ?? null };
}

/** Mandate eines Kunden für die Kundenakte (Status, Unterschrift). */
export async function listMandate(customerId: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError, rows: [] };
  const { data, error } = await supabase
    .from("mandate")
    .select("id, objekt, status, created_at, signed_at, signed_name, provision_pct, laufzeit_monate")
    .eq("customer_id", customerId)
    .order("created_at", { ascending: false });
  if (error) return { error: error.message.includes("mandate") ? "SQL «Verkaufsmandat online» noch nicht ausgeführt." : error.message, rows: [] };
  return { error: null, rows: data ?? [] };
}

/** Einmalig: Schlüsselpaar für Push-Mitteilungen erzeugen (nur Partner, nur solange keins eingerichtet ist). */
export async function generatePushKeys() {
  const { supabase, error: authError } = await requireAdmin();
  if (!supabase) return { error: authError, publicKey: null, privateKey: null };
  if (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return { error: "Push ist bereits eingerichtet.", publicKey: null, privateKey: null };
  }
  const webpush = (await import("web-push")).default;
  const keys = webpush.generateVAPIDKeys();
  return { error: null, publicKey: keys.publicKey, privateKey: keys.privateKey };
}


// ---------------------------------------------------------------------
// Verkauf im Portal: Angebote, Preisvorschläge, Besichtigungen, Abschluss.
// Geschrieben mit dem Login des Teams (RLS: Partner alle, Mitarbeitende
// eigene Objekte). Der Verkäufer wird danach benachrichtigt.
// ---------------------------------------------------------------------
function chfInput(value: FormDataEntryValue | null) {
  const n = Number(String(value ?? "").replace(/['’\s]/g, "").replace(",", "."));
  return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
}

export async function listVerkauf(listingId: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError, angebote: [], vorschlaege: [], termine: [] };
  const [a, v, t] = await Promise.all([
    supabase.from("kaufangebote").select("*").eq("listing_id", listingId).order("created_at", { ascending: false }),
    supabase.from("preisvorschlaege").select("*").eq("listing_id", listingId).order("created_at", { ascending: false }),
    supabase
      .from("termine")
      .select("id, starts_at, type, verkaeufer_status, verkaeufer_notiz")
      .eq("listing_id", listingId)
      .gte("starts_at", new Date(Date.now() - 14 * 86_400_000).toISOString())
      .order("starts_at"),
  ]);
  const missing = [a.error, v.error].some((e) => e && /kaufangebote|preisvorschlaege/.test(e.message));
  return {
    error: missing ? "Bitte zuerst in Supabase das SQL «Verkauf im Portal» ausführen." : null,
    angebote: a.data ?? [],
    vorschlaege: v.data ?? [],
    termine: t.data ?? [],
  };
}

export async function addKaufangebot(listingId: string, formData: FormData) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };
  const betrag = chfInput(formData.get("betrag_chf"));
  if (!betrag) return { error: "Bitte den Betrag angeben." };
  const text = (k: string) => String(formData.get(k) ?? "").trim() || null;
  const { error } = await supabase.from("kaufangebote").insert({
    listing_id: listingId,
    betrag_chf: betrag,
    kaeufer: text("kaeufer"),
    finanzierung: text("finanzierung"),
    bedingungen: text("bedingungen"),
    gueltig_bis: text("gueltig_bis"),
  });
  if (error) return { error: error.message };
  await supabase.from("listing_activity").insert({ listing_id: listingId, text: "Neues Kaufangebot erhalten" });
  await notifyListingOwner(listingId, "angebote", { force: true });
  return { error: null };
}

export async function withdrawKaufangebot(id: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };
  const { error } = await supabase.from("kaufangebote").update({ status: "zurueckgezogen" }).eq("id", id).in("status", ["neu", "gegenangebot"]);
  return { error: error?.message ?? null };
}

export async function addPreisvorschlag(listingId: string, formData: FormData) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };
  const neu = chfInput(formData.get("neu_chf"));
  if (!neu) return { error: "Bitte den neuen Preis angeben." };
  const { data: listing } = await supabase.from("listings").select("price_chf").eq("id", listingId).maybeSingle();
  await supabase.from("preisvorschlaege").update({ status: "zurueckgezogen" }).eq("listing_id", listingId).eq("status", "offen");
  const { error } = await supabase.from("preisvorschlaege").insert({
    listing_id: listingId,
    alt_chf: (listing?.price_chf as number | null) ?? null,
    neu_chf: neu,
    begruendung: String(formData.get("begruendung") ?? "").trim() || null,
  });
  if (error) return { error: error.message };
  await notifyListingOwner(listingId, "preis", { force: true });
  return { error: null };
}

export async function withdrawPreisvorschlag(id: string) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };
  const { error } = await supabase.from("preisvorschlaege").update({ status: "zurueckgezogen" }).eq("id", id).eq("status", "offen");
  return { error: error?.message ?? null };
}

/** Besichtigung für ein Objekt eintragen. Der Verkäufer sieht nur Datum und Zeit. */
export async function addBesichtigung(listingId: string, formData: FormData) {
  const { supabase, error: authError, berater } = await requireStaff();
  if (!supabase) return { error: authError };
  const date = String(formData.get("date") ?? "").trim();
  const time = String(formData.get("time") ?? "").trim() || "10:00";
  const startsAt = new Date(`${date}T${time}:00`);
  if (!date || Number.isNaN(startsAt.getTime())) return { error: "Bitte Datum und Zeit angeben." };
  const { data: listing } = await supabase.from("listings").select("address, city, berater").eq("id", listingId).maybeSingle();
  const { error } = await supabase.from("termine").insert({
    title: `Besichtigung ${listing?.address ?? ""}${listing?.city ? `, ${listing.city}` : ""}`.trim(),
    type: "besichtigung",
    starts_at: startsAt.toISOString(),
    listing_id: listingId,
    berater: berater ?? ((listing?.berater as string | null) || null),
    notes: String(formData.get("notes") ?? "").trim() || null,
  });
  if (error) return { error: error.message };
  await notifyListingOwner(listingId, "besichtigungen");
  revalidatePath("/admin", "layout");
  return { error: null };
}

/** Reservation, Notartermin und Übergabe (Zeitstrahl im Portal). */
export async function setAbschluss(listingId: string, formData: FormData) {
  const { supabase, error: authError } = await requireStaff();
  if (!supabase) return { error: authError };
  const { data: row } = await supabase.from("listings").select("details").eq("id", listingId).maybeSingle();
  const details = { ...((row?.details as Record<string, unknown> | null) ?? {}) };
  const v = (k: string) => String(formData.get(k) ?? "").trim() || undefined;
  const abschluss = { reservation: v("reservation"), notar: v("notar"), notar_ort: v("notar_ort"), uebergabe: v("uebergabe") };
  if (Object.values(abschluss).some(Boolean)) details.abschluss = abschluss;
  else delete details.abschluss;
  const { error } = await supabase.from("listings").update({ details }).eq("id", listingId);
  if (error) return { error: error.message.includes("details") ? "Bitte zuerst in Supabase das SQL «Objekt-Eckdaten» ausführen." : error.message };
  await notifyListingOwner(listingId, "abschluss", { force: true });
  revalidatePath("/admin/inserate");
  return { error: null };
}

/** Nach dem Hochladen von Dokumenten zum Objekt: Verkäufer benachrichtigen. */
export async function notifyOwnerDocuments(listingId: string) {
  const { supabase } = await requireStaff();
  if (!supabase) return;
  await notifyListingOwner(listingId, "verkauf");
}
