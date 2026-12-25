import type { Metadata } from "next";
import { PORTAL_WEGWEISER } from "@/lib/wegweiser";
import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { Eye, Scan, FileDown, CalendarCheck, FileText, Hammer, Heart, Home, KeyRound, Landmark, MessageSquare, Sofa, ShieldCheck, BookOpen, Users } from "lucide-react";
import { PortalShell, type PortalTab } from "@/components/portal/bank/PortalShell";
import { AreaTile, BankCard, BankHead, DotRow, MainCard, MoreRow, ProgressHint } from "@/components/portal/bank/Bank";
import { HypoCasaLink } from "@/components/portal/HypoCasaLink";
import { BeraterCard } from "@/components/portal/BeraterCard";
import { Nachrichten, type PortalNachricht } from "@/components/portal/Nachrichten";
import { TerminBuchen } from "@/components/portal/TerminBuchen";
import { SellerJourney, sellerStep } from "@/components/portal/SellerJourney";
import { AppInstallHint } from "@/components/portal/AppInstallHint";
import { contactFor } from "@/lib/team";
import { sendWelcomeOnce } from "@/lib/welcomeMail";
import { greetingFor, zurichHour } from "@/lib/greeting";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { LogoutButton } from "@/components/ui/LogoutButton";
import { PasswordSettingsToggle } from "@/components/ui/PasswordSettingsToggle";
import { MyDocuments } from "@/components/MyDocuments";
import { SaleStepper } from "@/components/SaleStepper";
import { SearchProfileForm, type SearchProfile } from "@/components/portal/SearchProfileForm";
import { FinanceCheck } from "@/components/portal/FinanceCheck";
import { MatchList, type PortalListing } from "@/components/portal/MatchList";
import { matchesPlan } from "@/lib/planMatching";
import { FinancePass } from "@/components/portal/FinancePass";
import { PriceCheck } from "@/components/portal/PriceCheck";
import { BuyerJourney } from "@/components/portal/BuyerJourney";
import { FeedbackSummary } from "@/components/FeedbackSummary";
import { WertmonitorForm } from "@/components/sections/WertmonitorForm";
import { summarizeFeedback, type ViewingFeedback } from "@/lib/feedback";
import { regionFromPostal } from "@/lib/region";
import { formatChf } from "@/lib/valuation";
import { mandatPunkte, type Mandat } from "@/lib/mandat";
import { MandatSign } from "@/components/portal/MandatSign";
import { AbschlussZeitstrahl, Angebote, Besichtigungen, PreisFreigabe, type PortalAngebot, type PortalPreis, type PortalTermin } from "@/components/portal/VerkaufAktionen";
import { DocChecklist } from "@/components/DocChecklist";
import { verkaufUnterlagen } from "@/lib/checklists";
import { PushToggle } from "@/components/portal/PushToggle";
import { HypoCockpit } from "@/components/portal/HypoCockpit";
import { kennzahlen, sanitizeHypotheken } from "@/lib/hypothek";
import { asDetails } from "@/lib/listingDetails";

export const metadata: Metadata = {
  title: "Kundenportal",
  robots: { index: false, follow: false },
};

type Listing = {
  id: string;
  address: string;
  city: string;
  status: string;
  views: number;
  tour_views: number;
  expose_downloads: number;
  viewing_requests: number;
  price_chf: number | null;
  rooms: number | null;
  property_type: string | null;
  living_area: number | null;
  postal_code: string | null;
  details: unknown;
  berater?: string | null;
};

/**
 * Wie viele vorgemerkte Käufer passen zum Objekt des Verkäufers? Es wird nur
 * die Anzahl gezeigt, nie wer. Liest mit dem Service-Role-Key, weil
 * Verkäufer die CRM-Tabelle nicht sehen dürfen.
 */
/** Termine ab gestern (Besichtigungen im Portal). */
function sinceYesterday() {
  return new Date(Date.now() - 86_400_000).toISOString();
}

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createSupabaseClient(url, key) : null;
}

async function countMatchingBuyers(listing: Listing) {
  const admin = serviceClient();
  if (!admin) return null;
  const { data } = await admin
    .from("customers")
    .select("wunsch_ort, objekt_typ, zimmer_min, budget_max, finanz_status, finanz_max")
    .eq("ziel", "kaufen")
    .neq("typ", "ex");
  const matching = (data ?? []).filter((c) => matchesPlan(c, listing));
  const withPass = matching.filter((c) => c.finanz_status && (!listing.price_chf || !c.finanz_max || c.finanz_max >= listing.price_chf * 0.95));
  return { total: matching.length, withPass: withPass.length };
}

/** Finanzierungs-Pass und Rollen aus der CRM-Kundenakte des Portal-Users. */
async function getCrmProfile(userId: string, email: string | undefined) {
  const admin = serviceClient();
  if (!admin) return null;
  const { data: linked } = await admin.from("customers").select("finanz_status, rollen, berater").eq("portal_user_id", userId).maybeSingle();
  const data =
    linked ??
    (email ? (await admin.from("customers").select("finanz_status, rollen, berater").ilike("email", email).limit(1).maybeSingle()).data : null);
  if (!data) return null;
  return {
    finanz_status: (data.finanz_status as "vorgeprueft" | "bestaetigt" | null) ?? null,
    rollen: (data.rollen as string[] | null) ?? [],
    berater: (data.berater as string | null) ?? null,
  };
}


export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ preis?: string }> }) {
  const { preis } = await searchParams;
  const supabase = await createClient();

  if (!supabase) {
    return (
      <NotConfigured />
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login?redirect=/dashboard");

  // Alles, was nicht voneinander abhängt, gleichzeitig laden (schnellerer Einstieg)
  // Willkommens-Mail beim ersten Besuch (einmal, nur neue Konten), nach der Antwort
  after(() => sendWelcomeOnce(user));

  const [listingsRes, planRes, profileRes, publicRes, crm, nachrichtenRes] = await Promise.all([
    supabase
      .from("listings")
      .select("id, address, city, status, views, tour_views, expose_downloads, viewing_requests, price_chf, rooms, property_type, living_area, postal_code, details, berater")
      .eq("owner_id", user.id)
      .order("created_at", { ascending: false }),
    supabase.from("customer_plans").select("*").eq("user_id", user.id).maybeSingle(),
    supabase.from("profiles").select("full_name").eq("id", user.id).maybeSingle(),
    supabase
      .from("listings")
      .select("*, listing_photos(url, sort_order)")
      .in("status", ["active", "reserved"])
      .order("created_at", { ascending: false })
      .limit(40),
    getCrmProfile(user.id, user.email),
    supabase.from("nachrichten").select("id, von, text, absender, gelesen_at, created_at").eq("user_id", user.id).order("created_at", { ascending: true }).limit(200),
  ]);
  // Fehlt die Tabelle noch (Schema nicht eingespielt), bleibt die Liste leer
  const nachrichten = ((nachrichtenRes.data as (PortalNachricht & { gelesen_at: string | null })[] | null) ?? []);
  const ungelesen = nachrichten.filter((n) => n.von === "team" && !n.gelesen_at).length;
  const listing = (listingsRes.data as Listing[] | null)?.[0];

  let activity: { text: string; created_at: string }[] = [];
  let documents: { name: string; url: string }[] = [];
  let photos: { url: string }[] = [];
  let matchingBuyers: { total: number; withPass: number } | null = null;
  let feedback: ViewingFeedback[] = [];
  let angebote: PortalAngebot[] = [];
  let preisVorschlag: PortalPreis | null = null;
  let besichtigungen: PortalTermin[] = [];

  if (listing) {
    const [buyers, feedbackRes, activityRes, documentsRes, photosRes] = await Promise.all([
      countMatchingBuyers(listing),
      supabase.from("viewing_feedback").select("*").eq("listing_id", listing.id).order("created_at", { ascending: false }),
      supabase
        .from("listing_activity")
        .select("text, created_at")
        .eq("listing_id", listing.id)
        .order("created_at", { ascending: false })
        .limit(6),
      supabase.from("listing_documents").select("name, url").eq("listing_id", listing.id),
      supabase
        .from("listing_photos")
        .select("url")
        .eq("listing_id", listing.id)
        .order("sort_order", { ascending: true }),
    ]);
    // Angebote und Preisvorschläge liest der Verkäufer selbst (RLS), Termine nur
    // über den Server und ohne Namen oder Notizen der Interessenten.
    const [angeboteRes, preisRes, termineRes] = await Promise.all([
      supabase.from("kaufangebote").select("id, betrag_chf, kaeufer, finanzierung, bedingungen, gueltig_bis, status, gegen_chf, created_at").eq("listing_id", listing.id).neq("status", "zurueckgezogen").order("created_at", { ascending: false }),
      supabase.from("preisvorschlaege").select("id, alt_chf, neu_chf, begruendung, status, created_at").eq("listing_id", listing.id).eq("status", "offen").order("created_at", { ascending: false }).limit(1),
      serviceClient()
        ?.from("termine")
        .select("id, starts_at, verkaeufer_status")
        .eq("listing_id", listing.id)
        .eq("type", "besichtigung")
        .gte("starts_at", sinceYesterday())
        .order("starts_at")
        .limit(12) ?? Promise.resolve({ data: null }),
    ]);
    angebote = (angeboteRes.data as PortalAngebot[] | null) ?? [];
    preisVorschlag = (preisRes.data as PortalPreis[] | null)?.[0] ?? null;
    besichtigungen = (termineRes.data as PortalTermin[] | null) ?? [];
    matchingBuyers = buyers;
    feedback = (feedbackRes.data as ViewingFeedback[] | null) ?? [];
    activity = activityRes.data ?? [];
    photos = photosRes.data ?? [];

    // Dokumente aus dem privaten "listing-dokumente"-Bucket liegen als
    // Storage-Pfad in `url` (nicht als direkt aufrufbarer Link) und
    // brauchen eine signierte, zeitlich begrenzte URL zum Anzeigen.
    const rawDocuments = documentsRes.data ?? [];
    documents = await Promise.all(
      rawDocuments.map(async (doc) => {
        if (doc.url.startsWith("http")) return doc;
        const { data: signed } = await supabase.storage
          .from("listing-dokumente")
          .createSignedUrl(doc.url, 300);
        return { name: doc.name, url: signed?.signedUrl ?? "" };
      })
    );
    documents = documents.filter((doc) => doc.url);
  }

  // «Mein Immobilienplan»: Suchprofil, Finanzierung, Versicherung, Favoriten
  const plan = planRes.data as
    | (SearchProfile & {
        finanz: { income: number; savings: number; pension: number; price: number; max_price?: number; saved_at?: string } | null;
        eigentum: {
          region: string;
          typ: string;
          flaeche: number;
          baujahr: number | null;
          adresse: string | null;
          hypo_ablauf: string | null;
          hypo_betrag: number | null;
          wert: { low: number; mid: number; high: number };
          saved_at: string;
        } | null;
        versicherung: Record<string, string | boolean> | null;
        favorites: string[];
      })
    | null;
  const portalUser = { name: profileRes.data?.full_name || user.email || "Kunde", email: user.email ?? "" };
  const favorites = new Set(plan?.favorites ?? []);
  // Objekte mit hinterlegtem Grundriss: im Planer massstabsgetreu einrichten
  const planOptions = (publicRes.data ?? [])
    .filter((l) => (l.details as { grundriss?: { url?: string } } | null)?.grundriss?.url)
    .map((l) => ({
      id: l.id as string,
      title: ((l.title as string | null) || `${l.address}, ${l.city}`) as string,
      city: l.city as string,
      rooms: (l.rooms as number | null) ?? null,
      favorite: favorites.has(l.id as string),
    }))
    // Favoriten zuerst
    .sort((a, b) => Number(b.favorite) - Number(a.favorite));
  const portalListings: PortalListing[] = (publicRes.data ?? [])
    .map((l) => {
      const photos = ((l.listing_photos as { url: string; sort_order: number }[] | null) ?? []).sort((a, b) => a.sort_order - b.sort_order);
      return {
        id: l.id as string,
        title: (l.title as string | null) || (l.address as string),
        city: l.city as string,
        price_chf: (l.price_chf as number | null) ?? null,
        rooms: (l.rooms as number | null) ?? null,
        living_area: (l.living_area as number | null) ?? null,
        cover: photos[0]?.url ?? null,
        tour_url: (l.tour_url as string | null) ?? null,
        offmarket_until: (l.offmarket_until as string | null) ?? null,
        favorite: favorites.has(l.id as string),
        hasPlan: Boolean((l.details as { grundriss?: { url?: string } } | null)?.grundriss?.url),
        match: matchesPlan(plan, {
          city: l.city as string,
          property_type: (l.property_type as string | null) ?? null,
          rooms: (l.rooms as number | null) ?? null,
          price_chf: (l.price_chf as number | null) ?? null,
        }),
      };
    })
    .filter((l) => l.match || l.favorite);
  const preisParam = Number(preis);
  const financeInitial = {
    ...(plan?.finanz ?? {}),
    ...(Number.isFinite(preisParam) && preisParam > 0 ? { price: preisParam } : {}),
  };
  const priceOptions = portalListings
    .filter((l) => l.price_chf)
    .slice(0, 4)
    .map((l) => ({ label: `${l.city}: CHF ${l.price_chf!.toString().replace(/\B(?=(\d{3})+(?!\d))/g, "'")}`, price: l.price_chf! }));

  const journey = {
    profil: Boolean(plan?.wunsch_ort || plan?.budget_max || plan?.objekt_typ),
    pass: Boolean(plan?.finanz?.max_price),
    objekt: (plan?.favorites ?? []).length > 0,
    bestaetigt: crm?.finanz_status === "bestaetigt",
  };
  const feedbackSummary = summarizeFeedback(feedback);
  const eigentum = plan?.eigentum ?? null;
  // Hypotheken-Cockpit: eigene Angaben des Kunden (Zinsen und Offerten macht HypoCasa)
  const hypotheken = sanitizeHypotheken((planRes.data as { hypotheken?: unknown } | null)?.hypotheken);
  const hypoKz = hypotheken.tranchen.length ? kennzahlen(hypotheken.tranchen, eigentum?.wert.mid ?? null) : null;
  const hypoMonths = eigentum?.hypo_ablauf
    ? Math.round((new Date(eigentum.hypo_ablauf).getTime() - new Date().getTime()) / (30.44 * 24 * 3_600_000))
    : null;

  // Verkaufsmandat: offenes zur Unterschrift oder das zuletzt unterschriebene
  const { data: mandatRows } = await supabase
    .from("mandate")
    .select("*")
    .eq("user_id", user.id)
    .in("status", ["offen", "unterschrieben"])
    .order("created_at", { ascending: false })
    .limit(5);
  const mandate = (mandatRows as Mandat[] | null) ?? [];
  const mandat = mandate.find((m) => m.status === "offen") ?? mandate[0] ?? null;
  let mandatPdf: string | null = null;
  if (mandat?.storage_path) {
    const { data: signed } = (await serviceClient()?.storage.from("kunden-dokumente").createSignedUrl(mandat.storage_path, 900)) ?? { data: null };
    mandatPdf = signed?.signedUrl ?? null;
  }
  const mandatOffen = mandat?.status === "offen";
  const angeboteOffen = angebote.filter((a) => a.status === "neu").length;
  const termineOffen = besichtigungen.filter((t) => !t.verkaeufer_status && new Date(t.starts_at) > new Date()).length;
  const abschluss = listing ? asDetails(listing.details).abschluss : undefined;
  const todo = (mandatOffen ? 1 : 0) + (preisVorschlag ? 1 : 0) + angeboteOffen + termineOffen;

  const sectionClass = "mt-8 scroll-mt-6";
  const sectionHead = "font-display text-xl font-semibold text-ivory";
  const sectionIntro = "mt-1 max-w-2xl text-[13px] leading-relaxed text-ivory-dim";

  const statusLabel = ({ draft: "In Vorbereitung", active: "Online", reserved: "Reserviert", sold: "Verkauft" } as Record<string, string>)[listing?.status ?? ""] ?? "";
  const matchCount = portalListings.filter((l) => l.match).length;
  const nameWords: string[] = (profileRes.data?.full_name ?? "").trim().split(/\s+/).filter(Boolean);
  const firstName = nameWords[0] ?? "";
  const gruss = greetingFor(zurichHour());
  const initials = (nameWords.length ? nameWords.slice(0, 2).map((w: string) => w[0]) : [(user.email ?? "N")[0]]).join("").toUpperCase();

  // Persönlicher Berater: aus der Kundenakte, sonst aus Mandat oder Inserat
  const berater = contactFor(crm?.berater ?? mandat?.berater ?? listing?.berater ?? null);
  const beraterCard = <BeraterCard berater={berater} ungelesen={ungelesen} />;

  // «Ihr Weg zum Verkauf» aus den vorhandenen Daten
  const isSeller = Boolean(listing || mandat || eigentum);
  const heute = new Date();
  const vorbei = (d?: string) => Boolean(d && new Date(d) <= heute);
  const online = Boolean(listing && listing.status !== "draft");
  const verkauft = listing?.status === "sold";
  const sellerDone = {
    bewertung: Boolean(eigentum || mandat || listing),
    mandat: mandat?.status === "unterschrieben",
    unterlagen: documents.length > 0 || online,
    inserat: online,
    besichtigungen: feedbackSummary.total > 0 || verkauft || listing?.status === "reserved",
    angebot: angebote.some((a) => a.status === "angenommen") || Boolean(abschluss?.reservation) || listing?.status === "reserved" || verkauft,
    notar: vorbei(abschluss?.notar) || verkauft,
    uebergabe: vorbei(abschluss?.uebergabe),
  };
  const schritt = sellerStep(sellerDone);

  // ---------- Reiter «Übersicht» ----------
  const overview = (
    <>
      <AppInstallHint />
      {todo > 0 && (
        <div className="mb-3 grid gap-2">
          {mandatOffen && <ProgressHint title="Verkaufsmandat unterschreiben" sub="Liegt für Sie bereit, dauert zwei Minuten" href="#mandat" />}
          {angeboteOffen > 0 && (
            <ProgressHint title={angeboteOffen === 1 ? "Neues Kaufangebot" : `${angeboteOffen} neue Kaufangebote`} sub="Annehmen, ablehnen oder Gegenangebot" href="#angebote" />
          )}
          {preisVorschlag && <ProgressHint title="Preisanpassung freigeben" sub={`Vorschlag: ${formatChf(preisVorschlag.neu_chf)}`} href="#preis" />}
          {termineOffen > 0 && (
            <ProgressHint title={termineOffen === 1 ? "Besichtigung bestätigen" : `${termineOffen} Besichtigungen bestätigen`} sub="Kurz bestätigen, dass es passt" href="#besichtigungen" />
          )}
        </div>
      )}
      {listing ? (
        <MainCard
          label={`Mein Verkauf · ${listing.address}, ${listing.city}`}
          value={`${listing.views} Aufrufe`}
          sub={`${listing.viewing_requests} Besichtigungsanfragen · ${statusLabel}`}
          href="#verkauf"
        />
      ) : eigentum ? (
        <MainCard
          label="Richtwert Ihrer Immobilie"
          value={formatChf(eigentum.wert.mid)}
          sub={`${eigentum.typ}, ${eigentum.flaeche} m² · Spanne ${formatChf(eigentum.wert.low)} bis ${formatChf(eigentum.wert.high)}`}
          href="#eigentum"
        />
      ) : plan?.finanz?.max_price ? (
        <MainCard label="Ihre Kaufkraft" value={formatChf(plan.finanz.max_price)} sub="Finanzierungs-Pass, vorgeprüft" href="#kaufkraft" />
      ) : (
        <MainCard label="Ihr Start bei NoviDom" value="Schön, dass Sie da sind" sub="Verkaufen, kaufen oder im Grundriss einrichten: Wählen Sie unten Ihren Bereich." />
      )}

      <BankHead>Ihre Bereiche</BankHead>
      <div className="grid gap-3 sm:grid-cols-3">
        <AreaTile
          num="01"
          icon={Home}
          title="Verkaufen"
          active={Boolean(listing)}
          status={
            listing
              ? listing.status === "sold"
                ? "Verkauft"
                : listing.status === "draft"
                  ? "Fotos und Inserat in Vorbereitung"
                  : `Schritt ${schritt.nr} von 8: ${schritt.title} · ${listing.views} Aufrufe`
              : eigentum
                ? `Richtwert ${formatChf(eigentum.wert.mid)}`
                : "Was ist Ihre Immobilie wert? Kostenlos bewerten."
          }
          cta={listing ? "Zum Verkauf" : "Wert prüfen"}
          href={listing ? "#verkauf" : "#eigentum"}
        />
        <AreaTile
          num="02"
          icon={KeyRound}
          title="Kaufen"
          active={journey.profil}
          status={
            journey.profil
              ? `${matchCount} passende Objekte · ${favorites.size} Favoriten${plan?.finanz?.max_price ? ` · Kaufkraft ${formatChf(plan.finanz.max_price)}` : ""}`
              : "Suchprofil anlegen und neue Objekte zuerst erhalten."
          }
          cta={journey.profil ? "Objekte ansehen" : "Suchprofil anlegen"}
          href={journey.profil ? "#objekte" : "#suchprofil"}
        />
        <AreaTile
          num="03"
          icon={Sofa}
          title="Grundriss-Planer"
          status={`${planOptions.length} ${planOptions.length === 1 ? "Grundriss" : "Grundrisse"} zum Einrichten, Möbel massstabsgetreu.`}
          cta="Jetzt einrichten"
          href="#t-planer"
        />
      </div>

      <BankHead>Ihr Kontakt</BankHead>
      {beraterCard}

      <BankHead>Auf einen Blick</BankHead>
      <div className="grid gap-2">
        {matchingBuyers !== null && matchingBuyers.total > 0 && (
          <DotRow
            title="Vorgemerkte Käufer"
            sub={`${matchingBuyers.total} passen${matchingBuyers.withPass ? `, ${matchingBuyers.withPass} mit Finanzierungs-Pass` : ""}`}
            dot="green"
            href="#verkauf"
          />
        )}
        {mandat && !mandatOffen && (
          <DotRow
            title="Verkaufsmandat"
            sub={`Unterschrieben am ${mandat.signed_at ? new Date(mandat.signed_at).toLocaleDateString("de-CH") : ""}`}
            dot="green"
            href="#mandat"
          />
        )}
        <DotRow
          title={hypoKz ? "Meine Hypothek" : eigentum ? "Hypothek" : "Wertmonitor"}
          sub={
            hypoKz
              ? `${formatChf(hypoKz.total)} · Ø ${hypoKz.avgZins.toFixed(2)} %${hypoKz.naechste ? ` · nächster Ablauf in ${hypoKz.naechste.monate} Monaten` : ""}`
              : eigentum
              ? hypoMonths !== null
                ? hypoMonths > 0
                  ? `Läuft noch ${hypoMonths} Monate`
                  : "Abgelaufen, jetzt vergleichen"
                : `Richtwert ${formatChf(eigentum.wert.mid)}`
              : "Wert Ihrer Immobilie jedes Quartal per Mail"
          }
          dot={
            hypoKz
              ? hypoKz.naechste && hypoKz.naechste.monate <= 12
                ? "red"
                : "green"
              : eigentum
                ? hypoMonths !== null && hypoMonths <= 12
                  ? "red"
                  : "green"
                : "gold"
          }
          href={hypoKz || eigentum ? "#hypothek" : "#eigentum"}
        />
        <DotRow
          title="Suchprofil und Käufer-Alarm"
          sub={plan?.wunsch_ort ? `${plan.wunsch_ort}${plan.budget_max ? ` · bis ${formatChf(plan.budget_max)}` : ""}` : "Noch nicht ausgefüllt"}
          dot={plan?.wunsch_ort ? "green" : "gold"}
          href="#suchprofil"
        />
      </div>

      <div className="mt-8">
        <HypoCasaLink />
      </div>

      <BankHead>Schnellzugriff</BankHead>
      <div className="grid grid-cols-2 gap-2">
        {[
          { label: "Unterlagen hochladen", href: "#dokumente" },
          { label: "Immobilie bewerten", href: "#eigentum" },
          { label: "Suchprofil anpassen", href: "#suchprofil" },
          { label: "Nachricht schreiben", href: "#nachrichten" },
        ].map((b) => (
          <a
            key={b.label}
            href={b.href}
            className="rounded-[10px] bg-ink-2 px-3 py-3 text-center text-[13px] font-semibold text-ivory hover:bg-ink-3"
          >
            {b.label}
          </a>
        ))}
      </div>

    </>
  );

  // ---------- Reiter «Immobilie» ----------
  const verkaufSection = listing && (
    <section id="verkauf" className="scroll-mt-6">
      <h2 className={sectionHead}>Inserat und Zahlen</h2>
      <BankCard className="mt-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-[13px] text-ivory-dim">
            {listing.address}, {listing.city}
            <span className="rounded-full bg-ink-2 px-2 py-0.5 text-[11px] font-semibold text-amber">{statusLabel}</span>
          </div>
          {listing.status !== "draft" && (
            <Link href={`/immobilien/${listing.id}`} target="_blank" className="text-[13px] font-semibold text-amber underline underline-offset-4">
              Inserat ansehen →
            </Link>
          )}
        </div>

        <div className="mt-5">
          <SaleStepper
            hasPhotos={photos.length > 0}
            isOnline={listing.status !== "draft"}
            hasViewingRequests={listing.viewing_requests > 0}
            isSold={listing.status === "sold"}
          />
        </div>

        {photos.length > 0 && (
          <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-5">
            {photos.slice(0, 5).map((photo, i) => (
              <div key={photo.url} className="relative aspect-square overflow-hidden rounded-lg bg-ink-2">
                <Image src={photo.url} alt="" fill sizes="150px" className="object-cover" />
                {i === 4 && photos.length > 5 && (
                  <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-xs font-semibold text-white">+{photos.length - 5}</div>
                )}
              </div>
            ))}
          </div>
        )}

        {matchingBuyers !== null && (
          <div className="mt-5 flex items-center gap-3 rounded-xl bg-ink-2 p-4">
            <Users className="h-6 w-6 shrink-0 text-amber" strokeWidth={1.5} />
            <div>
              <div className="text-[15px] font-semibold">
                {matchingBuyers.total === 1 ? "1 vorgemerkter Käufer passt" : `${matchingBuyers.total} vorgemerkte Käufer passen`} zu Ihrem Objekt
              </div>
              <div className="text-[13px] text-ivory-dim">
                {matchingBuyers.withPass > 0 ? `Davon ${matchingBuyers.withPass} mit Finanzierungs-Pass. ` : ""}
                Sie erhalten das Objekt im Off-Market-Vorverkauf zuerst.
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { icon: Eye, value: listing.views, label: "Inseratsaufrufe" },
            { icon: Scan, value: listing.tour_views, label: "3D-Rundgang" },
            { icon: FileDown, value: listing.expose_downloads, label: "Exposé-Downloads" },
            { icon: CalendarCheck, value: listing.viewing_requests, label: "Besichtigungsanfragen" },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-line p-3.5">
              <stat.icon className="h-4 w-4 text-amber" strokeWidth={1.5} />
              <div className="mt-2 text-2xl font-bold tabular-nums">{stat.value}</div>
              <div className="text-[12px] text-ivory-dim">{stat.label}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <PriceCheck
            price={listing.price_chf}
            area={listing.living_area}
            type={listing.property_type}
            region={regionFromPostal(listing.postal_code, listing.city)}
            feedback={feedbackSummary.preis}
          />
          <div className="rounded-xl border border-line p-4">
            <div className="text-[13px] text-ivory-dim">Besichtigungen</div>
            <div className="mt-1 text-3xl font-bold tabular-nums">{feedbackSummary.total}</div>
            <div className="text-[12px] text-ivory-dim">Feedbacks, {feedbackSummary.interesse.ja} mit klarem Interesse</div>
            {feedbackSummary.avg && <div className="mt-2 text-sm font-semibold text-amber">Ø {feedbackSummary.avg.toFixed(1)} von 5 Sternen</div>}
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-line p-4">
          <div className="mb-3 text-[13px] text-ivory-dim">Feedback nach Besichtigungen</div>
          <FeedbackSummary items={feedback} />
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-line p-4">
            <div className="mb-3 flex items-center gap-2 text-[13px] text-ivory-dim">
              <MessageSquare className="h-3.5 w-3.5" strokeWidth={1.5} />
              Aktivitäten
            </div>
            {activity.length === 0 ? (
              <p className="text-[13px] text-ivory-dim">Noch keine Aktivitäten.</p>
            ) : (
              <ul className="space-y-3">
                {activity.map((item, i) => (
                  <li key={i} className="text-[13px]">
                    <span className="font-semibold">{item.text}</span>
                    <div className="text-ivory-dim">{new Date(item.created_at).toLocaleDateString("de-CH")}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-xl border border-line p-4">
            <div className="mb-3 flex items-center gap-2 text-[13px] text-ivory-dim">
              <FileText className="h-3.5 w-3.5" strokeWidth={1.5} />
              Dokumente zum Verkauf
            </div>
            {documents.length === 0 ? (
              <p className="text-[13px] text-ivory-dim">Noch keine Dokumente.</p>
            ) : (
              <ul className="space-y-2.5">
                {documents.map((doc) => (
                  <li key={doc.name}>
                    <a href={doc.url} target="_blank" rel="noreferrer" className="text-[13px] font-semibold hover:text-amber">
                      {doc.name}
                    </a>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </BankCard>
    </section>
  );

  const verkaufAktionen = listing && (preisVorschlag || angebote.length > 0 || besichtigungen.length > 0 || abschluss) && (
    <div className="mb-8 grid gap-4">
      {preisVorschlag && <PreisFreigabe vorschlag={preisVorschlag} />}
      {angebote.length > 0 && <Angebote angebote={angebote} />}
      {besichtigungen.length > 0 && <Besichtigungen termine={besichtigungen} />}
      {abschluss && <AbschlussZeitstrahl abschluss={abschluss} />}
    </div>
  );

  const unterlagenSection = (listing || mandat) && listing?.status !== "sold" && (
    <section id="unterlagen" className={sectionClass}>
      <h2 className={sectionHead}>Unterlagen für den Verkauf</h2>
      <p className={sectionIntro}>Was Käufer und Banken sehen wollen. Laden Sie hoch, was Sie haben, den Rest besorgen wir gemeinsam.</p>
      <div className="mt-3">
        <DocChecklist title="Checkliste" items={verkaufUnterlagen(listing?.property_type === "Wohnung")} />
      </div>
    </section>
  );

  const mandatSection = mandat && (
    <section id="mandat" className="mb-8 scroll-mt-6">
      <MandatSign
        id={mandat.id}
        punkte={mandatPunkte(mandat)}
        status={mandat.status === "unterschrieben" ? "unterschrieben" : "offen"}
        pdfUrl={mandatPdf}
        signedAt={mandat.signed_at}
        signedName={mandat.signed_name}
        defaultName={profileRes.data?.full_name ?? ""}
      />
    </section>
  );

  const eigentumSection = (
    <section id="eigentum" className={listing ? sectionClass : "scroll-mt-6"}>
      <h2 className={sectionHead}>Wertmonitor und Hypothek</h2>
      <p className={sectionIntro}>Jedes Quartal der Richtwert Ihrer Immobilie per Mail. Und wir erinnern Sie rechtzeitig vor dem Ablauf Ihrer Hypothek.</p>
      {eigentum && (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <MainCard label="Richtwert heute" value={formatChf(eigentum.wert.mid)} sub={`${eigentum.typ}, ${eigentum.flaeche} m²`} />
          <MainCard
            label="Hypothek"
            value={hypoMonths !== null ? (hypoMonths > 0 ? `${hypoMonths} Monate` : "abgelaufen") : "offen"}
            sub={
              hypoMonths !== null
                ? `Ablauf ${new Date(eigentum.hypo_ablauf!).toLocaleDateString("de-CH")}${hypoMonths <= 12 && hypoMonths > 0 ? " · jetzt vergleichen" : ""}`
                : "Noch kein Ablaufdatum hinterlegt"
            }
          />
        </div>
      )}
      {eigentum ? (
        <details className="group mt-3 rounded-[24px] border border-line bg-white p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between text-[15px] font-semibold text-ivory">
            Angaben zur Immobilie ändern
            <span aria-hidden className="text-2xl leading-none text-amber transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <div className="mt-4">
            <WertmonitorForm portal initial={eigentum} />
          </div>
        </details>
      ) : (
        <BankCard className="mt-3">
          <WertmonitorForm portal initial={eigentum} />
        </BankCard>
      )}
    </section>
  );

  const hypothekSection = (
    <section id="hypothek" className={sectionClass}>
      <h2 className={sectionHead}>Meine Hypothek</h2>
      <p className={sectionIntro}>
        Alle Tranchen auf einen Blick: Zinskosten, Ablauf und Belehnung. Auf Wunsch jeden Monat als Bericht per Mail. Aktuelle Zinsen und Offerten macht unser Partner HypoCasa.
      </p>
      <div className="mt-3">
        <HypoCockpit initial={hypotheken.tranchen.length ? hypotheken : null} wert={eigentum?.wert.mid ?? null} mode="portal" />
      </div>
    </section>
  );

  const verkaufenCta = !listing && (
    <section id="verkaufen" className={sectionClass}>
      <h2 className={sectionHead}>Verkaufen</h2>
      <div className="mt-3 grid gap-2">
        <DotRow title="Kostenlose Bewertung" sub="Persönlich, mit bankanerkanntem Marktwert" dot="none" href="/leistungen/verkaufen#kontakt" />
        <DotRow title="Beispiel-Exposé" sub="So präsentieren wir Ihr Objekt" dot="none" href="/expose-beispiel" />
      </div>
      <p className="mt-2 text-[12px] text-ivory-dim">Sobald Ihr Objekt bei uns online ist, sehen Sie hier Aufrufe, Anfragen und Dokumente.</p>
    </section>
  );

  // ---------- Reiter «Kaufen» ----------
  const kaufen = (
    <>
      <section id="weg" className="scroll-mt-6">
        <h2 className={sectionHead}>Ihr Weg zum Eigenheim</h2>
        <BankCard className="mt-3 !p-3">
          <BuyerJourney done={journey} />
        </BankCard>
      </section>
      <section id="suchprofil" className={sectionClass}>
        <h2 className={sectionHead}>Was suchen Sie?</h2>
        <BankCard className="mt-3">
          <SearchProfileForm profile={plan} />
        </BankCard>
      </section>
      <section id="objekte" className={sectionClass}>
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className={sectionHead}>Passende Objekte und Favoriten</h2>
          <a href="#t-planer" className="text-[13px] font-semibold text-amber">
            Im Grundriss einrichten →
          </a>
        </div>
        <div className="mt-3">
          <MatchList listings={portalListings} onCheckPrice="kaufkraft" />
        </div>
      </section>
      <section id="kaufkraft" className={sectionClass}>
        <h2 className={sectionHead}>Kaufkraft</h2>
        <p className={sectionIntro}>
          Eine erste Einschätzung nach den Regeln der Schweizer Banken. Verbindlich prüft unser Partner HypoCasa, nur wenn Sie das möchten.
        </p>
        <div className="mt-3">
          <FinancePass
            name={portalUser.name}
            maxPrice={plan?.finanz?.max_price ?? null}
            status={crm?.finanz_status ?? (plan?.finanz?.max_price ? "vorgeprueft" : null)}
            savedAt={plan?.finanz?.saved_at ?? null}
          />
        </div>
        <div className="mt-3">
          <FinanceCheck key={preis ?? "plan"} initial={financeInitial} user={portalUser} priceOptions={priceOptions} />
        </div>
      </section>
    </>
  );

  // ---------- Reiter «Planer» ----------
  const planer = (
    <section id="planer" className="scroll-mt-6">
      <p className={sectionIntro}>
        Möbel massstabsgetreu im echten Grundriss verschieben, am Handy oder Computer. Ihre Einrichtung wird pro Objekt gespeichert. Favoriten stehen zuoberst.
      </p>
      {planOptions.length === 0 ? (
        <BankCard className="mt-3">
          <p className="text-[13px] text-ivory-dim">Sobald ein Objekt mit Grundriss online ist, können Sie es hier einrichten.</p>
        </BankCard>
      ) : (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {planOptions.map((o) => (
            <Link
              key={o.id}
              href={`/dashboard/planer/${o.id}`}
              className={`flex items-center gap-3 rounded-2xl border bg-white px-4 py-3.5 hover:bg-ink ${o.favorite ? "border-amber/60" : "border-line"}`}
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-2">
                <Sofa className="h-[18px] w-[18px]" strokeWidth={1.75} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold">{o.title}</span>
                <span className="block text-[13px] text-ivory-dim">{[o.city, o.rooms ? `${o.rooms} Zimmer` : null].filter(Boolean).join(" · ")}</span>
              </span>
              {o.favorite && <Heart className="h-4 w-4 shrink-0 fill-amber text-amber" strokeWidth={1.75} aria-label="Favorit" />}
            </Link>
          ))}
        </div>
      )}
      <Link href="/dashboard/planer/demo" className="mt-3 inline-block text-[13px] font-semibold text-amber">
        Mit der Beispielwohnung ausprobieren →
      </Link>
    </section>
  );

  // ---------- Reiter «Mehr» ----------
  const terminObjekte = portalListings
    .filter((l) => l.id !== listing?.id)
    .sort((a, b) => Number(b.favorite) - Number(a.favorite))
    .slice(0, 3)
    .map((l) => ({ id: l.id, title: l.title, city: l.city }));
  const mehr = (
    <>
      {beraterCard}

      <section id="nachrichten" className={sectionClass}>
        <h2 className={sectionHead}>Nachrichten</h2>
        <p className={sectionIntro}>Schreiben Sie {berater ? berater.name.split(" ")[0] : "uns"} direkt hier. Sobald die Antwort da ist, erhalten Sie eine Mail.</p>
        <div className="mt-3">
          <Nachrichten initial={nachrichten} ungelesen={ungelesen} beraterName={berater ? berater.name.split(" ")[0] : "Ihr NoviDom-Team"} />
        </div>
      </section>

      <section id="termin" className={sectionClass}>
        <h2 className={sectionHead}>Termin vereinbaren</h2>
        <p className={sectionIntro}>Bewertung bei Ihnen vor Ort oder Besichtigung eines Objekts, mit einem Klick.</p>
        <div className="mt-3">
          <TerminBuchen calLink={process.env.NEXT_PUBLIC_CAL_LINK ?? null} name={profileRes.data?.full_name ?? ""} email={user.email ?? ""} objekte={terminObjekte} />
        </div>
      </section>

      <div className="mt-8 rounded-2xl border border-line bg-white px-4">
        <MoreRow icon={FileText} title="Dokumente" status="Unterlagen hochladen und ansehen" href="#dokumente" />
        <MoreRow icon={Landmark} title="Finanzierung" status="Direkt verbunden mit HypoCasa" tone="red" href="/leistungen/finanzieren#kontakt" />
        <MoreRow icon={ShieldCheck} title="Versicherung" status="Direkt verbunden mit HypoCasa" tone="red" href="/leistungen/versichern#kontakt" />
        <MoreRow icon={Hammer} title="Umbau" status="Richtpreise, Förderung, Anfrage" href="/leistungen/umbauen" />
        <MoreRow icon={BookOpen} title="Ratgeber" status="Kurz gelesen, besser entschieden" href="/ratgeber" />
      </div>

      <div className="mt-4">
        <PushToggle />
      </div>

      <section id="dokumente" className={sectionClass}>
        <h2 className={sectionHead}>Dokumente</h2>
        <p className={sectionIntro}>Laden Sie Ihre Unterlagen hier hoch. Ihr NoviDom-Team sieht sie sofort.</p>
        <BankCard className="mt-3 !p-2">
          <MyDocuments />
        </BankCard>
      </section>

      <section id="profil" className={sectionClass}>
        <h2 className={sectionHead}>Profil und Sicherheit</h2>
        <BankCard className="mt-3">
          <div className="text-[13px] text-ivory-dim">Angemeldet als</div>
          <div className="text-[15px] font-semibold">{user.email}</div>
          <div className="mt-4">
            <PasswordSettingsToggle />
          </div>
          <div className="mt-4 border-t border-line pt-4">
            <LogoutButton />
          </div>
        </BankCard>
      </section>

      <details className="group mt-8 rounded-2xl border border-line bg-white px-4 py-3.5 open:pb-5">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
          <span>
            <span className="block text-[15px] font-semibold">Wo finde ich was?</span>
            <span className="block text-[13px] text-ivory-dim">Kurze Antworten zu Ihrem Kundenportal</span>
          </span>
          <span aria-hidden className="text-2xl leading-none text-amber transition-transform group-open:rotate-45">
            +
          </span>
        </summary>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          {PORTAL_WEGWEISER.map((w) => (
            <div key={w.frage}>
              <dt className="text-[14px] font-semibold">{w.frage}</dt>
              <dd className="mt-1 text-[13px] leading-relaxed text-ivory-dim">{w.antwort}</dd>
            </div>
          ))}
        </dl>
      </details>

    </>
  );

  const tabs: PortalTab[] = [
    {
      id: "uebersicht",
      label: "Übersicht",
      title: firstName ? `${gruss} ${firstName}` : gruss,
      intro: "Willkommen zurück in Ihrem Kundenportal. Hier sehen Sie, wo Ihr Verkauf und Ihre Suche stehen.",
      content: overview,
    },
    {
      id: "immobilie",
      label: "Immobilie",
      badge: todo || undefined,
      title: listing ? "Mein Verkauf" : "Meine Immobilie",
      content: (
        <>
          {isSeller && (
            <section id="weg-verkauf" className="mb-8 scroll-mt-6">
              <h2 className={sectionHead}>Ihr Weg zum Verkauf</h2>
              <BankCard className="mt-3 !p-3">
                <SellerJourney done={sellerDone} />
              </BankCard>
            </section>
          )}
          {mandatSection}
          {verkaufAktionen}
          {verkaufSection}
          {unterlagenSection}
          {eigentumSection}
          {hypothekSection}
          {verkaufenCta}
        </>
      ),
    },
    { id: "kaufen", label: "Kaufen", title: "Kaufen", content: kaufen },
    { id: "planer", label: "Planer", title: "Grundriss-Planer", content: planer },
    { id: "mehr", label: "Mehr", title: "Kontakt und mehr", badge: ungelesen || undefined, content: mehr },
  ];

  return <PortalShell tabs={tabs} initials={initials} email={user.email} />;
}

function NotConfigured() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center bg-white px-6 text-center">
      <p className="text-ivory">Das Kundenportal ist noch nicht eingerichtet.</p>
      <Link href="/" className="mt-4 text-[13px] font-semibold text-amber underline underline-offset-4">
        Zurück zur Startseite
      </Link>
    </main>
  );
}
