import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { OwnerSection } from "@/components/sections/BuyerAndOwnerSections";

// Eigene Seite für Eigentümer, die (noch) nicht verkaufen. Ziel der QR-Codes (/wert).
export const metadata: Metadata = { title: "Wertmonitor | NoviDom", alternates: { canonical: "/wertmonitor" } };

export default function WertmonitorPage() {
  return (
    <>
      <Header />
      <main className="bg-ink pt-24">
        <OwnerSection />
      </main>
      <Footer />
    </>
  );
}
