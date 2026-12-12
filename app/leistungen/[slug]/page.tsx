import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { BadgeCheck, Gauge, Building2, Calculator, Coins, Flame, Hammer, KeyRound, LifeBuoy, RefreshCw, Search, ShieldCheck, TrendingUp, User } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { FinalCta } from "@/components/sections/FinalCta";
import { Process } from "@/components/sections/Process";
import { ProvisionsRechner } from "@/components/sections/ProvisionsRechner";
import { SalesCockpit } from "@/components/sections/SalesCockpit";
import { AREAS } from "@/components/novidom360/areas";
import { AREA_CONTENT } from "@/components/novidom360/areaContent";
import { AreaFaq, OtherAreas } from "@/components/leistungen/AreaParts";
import { FinanzierenContent } from "@/components/leistungen/FinanzierenContent";
import { Giraffe360Showcase } from "@/components/leistungen/Giraffe360Showcase";
import { UmbauContent } from "@/components/leistungen/UmbauContent";
import { ZinsBarometer } from "@/components/leistungen/ZinsBarometer";
import { HypoCockpitSection } from "@/components/leistungen/HypoCockpitSection";
import { RenovationHero } from "@/components/leistungen/RenovationHero";
import { ProtectionVisual } from "@/components/leistungen/ProtectionVisual";
import { VersicherungContent } from "@/components/leistungen/VersicherungContent";
import { SellHero, SellNiche } from "@/components/leistungen/SellSections";
import { AreaHero, type AreaTile } from "@/components/leistungen/AreaHero";
import { BuyerSection } from "@/components/sections/BuyerAndOwnerSections";
import { FeaturedListings } from "@/components/sections/FeaturedListings";

const HYPOCASA_THEME = {
  "--color-amber": "#c0392b",
  "--color-amber-soft": "#c0392b",
  "--color-ink": "#ffffff",
  "--color-ink-2": "#fdf3f2",
  "--color-ink-3": "#f8e3e0",
  "--color-ivory": "#0f172a",
  "--color-ivory-dim": "#475569",
  "--color-line": "#e2e8f0",
  "--color-night": "#0f172a",
  "--color-blueprint": "#c0392b",
};

// Anliegen-Kacheln im Kopf jeder Seite: ein Klick führt direkt zum passenden Teil.
const TILES: Record<"kauf" | "fin" | "vers" | "umbau", AreaTile[]> = {
  kauf: [
    { icon: Search, title: "Objekte ansehen", text: "Zum Kauf und zur Miete", href: "#objekte" },
    { icon: Calculator, title: "Kaufkraft prüfen", text: "Was liegt drin?", href: "/leistungen/finanzieren#analyse" },
    { icon: KeyRound, title: "Suchprofil anlegen", text: "Passende Objekte früher sehen", href: "/login?redirect=/dashboard" },
  ],
  fin: [
    { icon: Calculator, title: "Analyse starten", text: "Kostenlos, Rückruf innert 24 Stunden", href: "#kontakt" },
    { icon: TrendingUp, title: "Zinsbarometer", text: "Aktuelle Richtzinsen", href: "#zinsen" },
    { icon: RefreshCw, title: "SARON-Alarm", text: "Meldung, wenn Ihre Grenze erreicht ist", href: "#saron" },
    { icon: Gauge, title: "Hypotheken-Cockpit", text: "Alle Tranchen auf einen Blick", href: "#cockpit" },
  ],
  vers: [
    { icon: User, title: "Privatperson", text: "Hausrat, Haftpflicht, Vorsorge", href: "#ringe" },
    { icon: ShieldCheck, title: "Eigentümer", text: "Gebäude und Bauherren", href: "#deckungen" },
    { icon: Building2, title: "KMU", text: "Betrieb und Geschäftsliegenschaft", href: "#kmu" },
    { icon: LifeBuoy, title: "Schaden melden", text: "Wir helfen sofort", href: "#schaden" },
  ],
  umbau: [
    { icon: Hammer, title: "Küche und Bad", text: "Typische Projekte und Kosten", href: "#projekte" },
    { icon: Flame, title: "Heizung und Energie", text: "Förderung und Steuern", href: "#foerderung" },
    { icon: BadgeCheck, title: "Ganzes Haus", text: "So läuft eine Sanierung ab", href: "#ablauf" },
    { icon: Coins, title: "Umbau finanzieren", text: "Aufstockung der Hypothek", href: "/leistungen/finanzieren#analyse" },
  ],
};

export function generateStaticParams() {
  return AREAS.map((a) => ({ slug: a.slug }));
}

export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const area = AREAS.find((a) => a.slug === slug);
  if (!area) return { title: "Nicht gefunden" };
  const content = AREA_CONTENT[area.id];
  return {
    title: `${area.title} | NoviDom`,
    description: content.intro,
    alternates: { canonical: `/leistungen/${area.slug}` },
  };
}

export default async function AreaPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const area = AREAS.find((a) => a.slug === slug);
  if (!area) notFound();

  const content = AREA_CONTENT[area.id];
  // Finanzieren und Versichern laufen über HypoCasa und erscheinen in deren
  // Look: weiss, HypoCasa-Rot, dunkle Schiefer-Schrift. Die Farben sind
  // Theme-Variablen, darum färbt sich alles darunter automatisch um.
  const hypo = content.theme === "hypocasa";

  // Verkaufen: nur für Verkäufer, kurz und mit unserer Nische.
  // Kaufen: Objekte, Käufer-Vorteile, Kontakt.
  if (area.id === "kauf") {
    return (
      <>
        <Header />
        <main className="bg-ink">
          <AreaHero headline={content.headline} accent={content.accent} intro={content.intro} tiles={TILES.kauf} />
          <div id="objekte" className="scroll-mt-24">
            <FeaturedListings limit={9} title="Diese Objekte vermarkten" accent="wir gerade." />
          </div>
          <BuyerSection />
          <section className="mx-auto max-w-4xl px-6 py-24 lg:px-10">
            <SectionLabel>Häufige Fragen</SectionLabel>
            <h2 className="mb-8 mt-6 font-display text-3xl text-ivory lg:text-4xl">Gut zu wissen.</h2>
            <AreaFaq items={content.faq} />
          </section>
          <FinalCta title={content.closing.title} text={content.closing.text} topic={area.title} />
        </main>
        <Footer />
      </>
    );
  }

  if (area.id === "kv") {
    return (
      <>
        <Header />
        <main className="bg-ink">
          <SellHero />
          <Process />
          <ProvisionsRechner />
          <Giraffe360Showcase />
          <SalesCockpit />
          <SellNiche />
          <FinalCta title={content.closing.title} text={content.closing.text} topic={area.title} />
        </main>
        <Footer />
      </>
    );
  }
  const themeStyle = hypo ? (HYPOCASA_THEME as React.CSSProperties) : undefined;

  return (
    <>
      <Header />
      <main className="bg-ink" style={themeStyle}>
        <AreaHero headline={content.headline} accent={content.accent} intro={content.intro} tiles={TILES[area.id]} hypo={hypo} />

        {/* Bild pro Bereich: Finanzieren mit Basel und Schnell-Check, Umbau als Sanierung eines bestehenden Hauses, Versicherung als Schutzschichten, Verkaufen als Flug übers Quartier */}
        {area.id === "fin" ? (
          <>
            <ZinsBarometer />
            <HypoCockpitSection />
          </>
        ) : area.id === "umbau" ? (
          <RenovationHero />
        ) : area.id === "vers" ? (
          <ProtectionVisual />
        ) : (
          <section className="mx-auto max-w-7xl px-4 lg:px-10">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[28px] shadow-[0_30px_80px_-30px_rgba(41,37,27,0.35)] sm:aspect-[16/7]">
              <Image src={content.image} alt="" fill sizes="(min-width: 1280px) 1200px, 100vw" preload className="object-cover object-[60%_center]" />
            </div>
          </section>
        )}

        {area.id === "fin" && <FinanzierenContent />}
        {area.id === "umbau" && <UmbauContent />}
        {area.id === "vers" && <VersicherungContent />}




        <section className="mx-auto max-w-4xl px-6 pb-24 lg:px-10">
          <SectionLabel>Häufige Fragen</SectionLabel>
          <h2 className="mb-8 mt-6 font-display text-3xl text-ivory lg:text-4xl">Gut zu wissen.</h2>
          <AreaFaq items={content.faq} />
        </section>

        <section className="mx-auto max-w-7xl px-6 pb-24 lg:px-10">
          <SectionLabel>Alles aus einer Hand</SectionLabel>
          <h2 className="mb-10 mt-6 font-display text-3xl text-ivory lg:text-4xl">
            Der nächste Schritt <em>gleich mit dabei.</em>
          </h2>
          <OtherAreas current={area.id} />
        </section>

        <FinalCta title={content.closing.title} text={content.closing.text} topic={area.title} />
      </main>
      <Footer />
    </>
  );
}
