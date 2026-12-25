import Image from "next/image";
import { CalendarDays, MessageCircle, Phone } from "lucide-react";
import type { TeamMember } from "@/lib/team";

// Persönlicher Berater in der Übersicht: Foto (sobald vorhanden) oder Initialen,
// Name, Rolle, Telefon. Ohne zugeteilten Berater das NoviDom-Team.

export function BeraterCard({ berater, ungelesen = 0 }: { berater: TeamMember | null; ungelesen?: number }) {
  const name = berater?.name ?? "Ihr NoviDom-Team";
  const initials = berater ? berater.name.split(" ").map((w) => w[0]).join("") : "ND";
  const tel = berater?.phone.replace(/\s+/g, "");

  const actions = [
    { icon: MessageCircle, label: "Nachricht schreiben", href: "#nachrichten", badge: ungelesen },
    { icon: CalendarDays, label: "Termin vereinbaren", href: "#termin" },
    ...(tel ? [{ icon: Phone, label: "Anrufen", href: `tel:${tel}` }] : []),
  ];

  return (
    <section className="overflow-hidden rounded-[24px] border border-line bg-white">
      <div className="flex items-center gap-4 p-5">
        {berater?.foto ? (
          <Image src={berater.foto} alt={berater.name} width={64} height={64} className="h-16 w-16 shrink-0 rounded-full object-cover" />
        ) : (
          <span
            aria-hidden
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-amber-soft to-amber font-display text-xl font-semibold text-white shadow-[0_8px_20px_-10px_rgba(143,106,57,0.7)]"
          >
            {initials}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-blueprint">{berater ? "Ihr persönlicher Berater" : "Persönlich für Sie da"}</div>
          <div className="mt-1 text-[18px] font-semibold leading-tight text-ivory">{name}</div>
          <div className="text-[13px] text-ivory-dim">
            {berater ? berater.role : "Wir melden uns rasch"}
            {berater && (
              <>
                {" · "}
                <a href={`tel:${tel}`} className="whitespace-nowrap hover:text-amber">
                  {berater.phone}
                </a>
              </>
            )}
          </div>
        </div>
      </div>
      <div className={`grid border-t border-line ${actions.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}>
        {actions.map(({ icon: Icon, label, href, badge }, i) => (
          <a
            key={label}
            href={href}
            className={`relative flex flex-col items-center gap-1 px-2 py-3 text-center text-[12px] font-semibold text-ivory transition-colors hover:bg-ink sm:flex-row sm:justify-center sm:gap-2 sm:text-[13px] ${
              i > 0 ? "border-l border-line" : ""
            }`}
          >
            <Icon className="h-[18px] w-[18px] text-amber" strokeWidth={1.8} />
            {label}
            {badge ? (
              <span className="absolute right-3 top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#c0392b] px-1 text-[11px] text-white sm:static">{badge}</span>
            ) : null}
          </a>
        ))}
      </div>
    </section>
  );
}
