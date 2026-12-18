"use client";

import { useRouter } from "next/navigation";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Reveal } from "@/lib/reveal";
import { areaHref, type AreaId } from "@/components/novidom360/areas";
import { KeyHub } from "@/components/novidom360/KeyHub";
import { PartnerHypoCasa } from "@/components/sections/PartnerHypoCasa";

export function SolutionsHub() {
  const router = useRouter();
  // Jeder Bereich hat seine eigene Seite mit allen Infos und dem Ansprechpartner.
  const open = (id: AreaId) => router.push(areaHref(id));

  return (
    <section id="leistungen" className="relative bg-ink-2 py-28 lg:py-36">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <div className="flex flex-col items-center text-center">
          <SectionLabel>Ein Ansprechpartner</SectionLabel>
          <h2 className="mt-6 max-w-3xl text-balance font-display text-3xl font-semibold leading-tight text-ivory lg:text-5xl">
            Verkaufen, kaufen, umbauen. <span className="text-amber-soft">Alles aus einer Hand.</span>
          </h2>
          <p className="mt-4 max-w-xl text-balance text-lg text-ivory-dim">
            Wählen Sie, wo Sie gerade stehen. Der Schlüssel öffnet Ihnen den Weg.
          </p>
        </div>

        <div className="mt-14">
          <KeyHub onSelect={open} />
        </div>

        <PartnerHypoCasa className="mt-16 lg:mt-20" />

        <Reveal className="mt-24 text-center">
          <h3 className="mx-auto max-w-3xl text-balance font-display text-2xl font-semibold leading-tight text-ivory lg:text-4xl">
            Warum mehrere Ansprechpartner, wenn <span className="text-amber-soft">einer alles verbinden kann?</span>
          </h3>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3 font-mono text-xs text-ivory">
            <span>«Ich möchte meine Immobilie verkaufen»</span>
            <span aria-hidden className="text-amber">——————→</span>
            <span>«Ich habe mein neues Zuhause bezogen»</span>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
