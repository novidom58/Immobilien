"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { SectionLabel } from "@/components/ui/SectionLabel";
import { Reveal } from "@/lib/reveal";
import { CORE_AREAS, areaHref, type AreaId } from "@/components/novidom360/areas";
import { PuzzleHub } from "@/components/novidom360/PuzzleHub";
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

        <div className="mt-12">
          <PuzzleHub onSelect={open} />
          <p className="mt-6 hidden text-center font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-dim/60 sm:block">
            Ein Teil wählen, um mehr zu erfahren
          </p>
        </div>

        <div className="mt-10 grid gap-2 sm:hidden">
          {CORE_AREAS.map((a) => (
            <Link
              key={a.id}
              href={areaHref(a.id)}
              className="flex items-center gap-3 rounded-xl border border-line bg-white px-4 py-4 text-left"
            >
              <span className="font-mono text-[10px] tracking-[0.2em] text-blueprint">{a.num}</span>
              <a.icon className="h-5 w-5 shrink-0 text-amber-soft" strokeWidth={1.5} />
              <span className="min-w-0">
                <span className="block font-display text-lg font-semibold text-ivory">{a.title}</span>
                <span className="block text-sm text-ivory-dim">{a.short}</span>
              </span>
              <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-amber" />
            </Link>
          ))}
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
