import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/hero/Hero";
import { SolutionsHub } from "@/components/sections/SolutionsHub";
import { BuyerRadar } from "@/components/sections/BuyerRadar";
import { FeaturedListings } from "@/components/sections/FeaturedListings";
import { PropertyValuationLead } from "@/components/sections/PropertyValuationLead";
import { AboutJana } from "@/components/sections/AboutJana";
import { Faq } from "@/components/sections/Faq";
import { RatgeberHome } from "@/components/sections/RatgeberHome";
import { BookingSection } from "@/components/sections/BookingSection";
import { FinalCta } from "@/components/sections/FinalCta";
import { getShowcase } from "@/lib/showcase";
import { buyerCount, RADAR_MIN_KAEUFER } from "@/lib/buyerCount";
import { ProvisionsRechner } from "@/components/sections/ProvisionsRechner";
import { Giraffe360Showcase } from "@/components/leistungen/Giraffe360Showcase";
import { AppSection } from "@/components/sections/AppSection";
import { PartnerSection } from "@/components/sections/PartnerSection";

export default async function Home() {
  const [showcase, kaeufer] = await Promise.all([getShowcase(), buyerCount()]);

  return (
    <>
      <Header />
      <main>
        <Hero showcase={showcase} />
        <SolutionsHub />
        <PartnerSection />
        {kaeufer >= RADAR_MIN_KAEUFER && <BuyerRadar />}
        <FeaturedListings />
        <AppSection />
        <ProvisionsRechner />
        <Giraffe360Showcase />
        <PropertyValuationLead />
        <AboutJana />
        <RatgeberHome />
        <Faq />
        <BookingSection />
        <FinalCta />
      </main>
      <Footer />
    </>
  );
}
