import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { PARTNER_AREAS, areaHref } from "@/components/novidom360/areas";

/**
 * Finanzieren und Versichern sind nicht Kern von NoviDom, sondern Angebote
 * unseres Partners HypoCasa (eigene Firma). Darum eigene Box im HypoCasa-Rot.
 */
export function PartnerHypoCasa({ className = "", compact = false }: { className?: string; compact?: boolean }) {
  return (
    <div id="partner" className={`mx-auto max-w-4xl scroll-mt-28 ${className}`}>
      <div className="rounded-3xl border border-[#f1d5d1] bg-white p-6 shadow-[0_12px_40px_rgba(41,37,27,0.06)] sm:p-8">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#c0392b]">Partnerangebot</div>
            <h3 className="mt-2 font-display text-2xl font-semibold leading-tight text-ivory">
              Finanzieren und Versichern mit <span className="text-[#c0392b]">HypoCasa</span>
            </h3>
          </div>
          {!compact && (
            <p className="max-w-xs text-sm leading-snug text-ivory-dim sm:text-right">
              Unser Partner vergleicht über 50 Anbieter, persönlich und kostenlos.
            </p>
          )}
        </div>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {PARTNER_AREAS.map((a) => (
            <Link
              key={a.id}
              href={areaHref(a.id)}
              className="group flex items-center gap-4 rounded-2xl border border-[#e2e8f0] bg-[#fdf3f2] px-5 py-4 transition-colors hover:border-[#c0392b]"
            >
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-[#c0392b]">
                <a.icon className="h-5 w-5" strokeWidth={1.5} />
              </span>
              <span className="min-w-0">
                <span className="block font-display text-lg font-semibold text-[#0f172a]">{a.title}</span>
                <span className="block text-sm leading-snug text-[#475569]">{a.short}</span>
              </span>
              <ArrowRight className="ml-auto h-4 w-4 shrink-0 text-[#c0392b] transition-transform group-hover:translate-x-1" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
