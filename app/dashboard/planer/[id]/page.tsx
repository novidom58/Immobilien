import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { FloorPlanner } from "@/components/portal/FloorPlanner";
import { PortalShell, type PortalTab } from "@/components/portal/bank/PortalShell";
import { planFor, planFromImage, sanitizeItems, type FloorPlan } from "@/lib/floorplan";
import { asDetails } from "@/lib/listingDetails";

export const metadata: Metadata = {
  title: "Grundriss-Planer",
  robots: { index: false, follow: false },
};

export default async function PlanerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (id !== "demo" && id !== "rundgang" && !/^[0-9a-f-]{36}$/i.test(id)) notFound();

  const supabase = await createClient();
  if (!supabase) notFound();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?redirect=/dashboard/planer/${id}`);

  let listing = {
    id,
    title: id === "rundgang" ? "Wohnung 3.5 Zimmer mit Balkon" : "Beispielwohnung 5.5 Zimmer",
    price: null as number | null,
    isDemo: true,
  };
  let floorPlan: FloorPlan = planFor(id);
  let realPlan = false;
  if (id !== "demo" && id !== "rundgang") {
    const { data } = await supabase
      .from("listings")
      .select("*")
      .eq("id", id)
      .in("status", ["active", "reserved"])
      .maybeSingle();
    if (!data) notFound();
    listing = { id, title: data.title || `${data.address}, ${data.city}`, price: data.price_chf ?? null, isDemo: false };
    const g = asDetails(data.details).grundriss;
    if (g?.url && g.breite_m > 0 && g.ratio > 0) {
      floorPlan = planFromImage(g.url, g.breite_m, g.ratio);
      realPlan = true;
    }
  }

  const { data: plan } = await supabase.from("customer_plans").select("layouts").eq("user_id", user.id).maybeSingle();
  const saved = (plan?.layouts as Record<string, { items?: unknown }> | null)?.[id]?.items;

  const tabs: PortalTab[] = [
    { id: "uebersicht", label: "Übersicht", title: "Übersicht" },
    { id: "immobilie", label: "Immobilie", title: "Meine Immobilie" },
    { id: "kaufen", label: "Kaufen", title: "Kaufen" },
    { id: "planer", label: "Planer", title: "Grundriss-Planer" },
    { id: "mehr", label: "Mehr", title: "Mehr" },
  ];
  const fullName = String(user.user_metadata?.full_name ?? "").trim();
  const initials = (fullName ? fullName.split(/\s+/).slice(0, 2).map((w) => w[0]).join("") : (user.email ?? "N")[0]).toUpperCase();

  return (
    <PortalShell tabs={tabs} initials={initials} email={user.email} standaloneActive="planer" standaloneTitle={`${listing.title} einrichten`}>
      <Link href="/dashboard#t-planer" className="text-[13px] font-semibold text-amber">
        ← Alle Grundrisse
      </Link>
      <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-[#66717d]">
        Alle Masse stimmen. Ziehen Sie Möbel an ihren Platz und sehen Sie, wie Ihr Leben hier aussehen würde.
        {realPlan ? " Massstabsgetreu auf dem echten Grundriss des Objekts." : " Dies ist ein Beispielplan."}
      </p>
      <div className="mt-4 rounded-2xl border border-[#e3e0d9] bg-white p-3 sm:p-4">
        <FloorPlanner plan={floorPlan} listing={listing} initialItems={sanitizeItems(saved)} />
      </div>
    </PortalShell>
  );
}
