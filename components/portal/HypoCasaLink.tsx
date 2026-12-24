import Link from "next/link";
import { ArrowRight, Coins, RefreshCw, ShieldCheck } from "lucide-react";

// «Direkt verbunden mit HypoCasa»: zeigt, dass Finanzierung und Versicherung
// über unseren Partner laufen und die Angaben aus dem Portal auf Wunsch direkt
// hinübergehen (Schnittstelle sendToHypoCasa, nur mit Einwilligung).

/** NoviDom und HypoCasa, dazwischen eine Linie mit laufendem Punkt. */
export function ConnectBadge({ dark = true }: { dark?: boolean }) {
  const pill = dark ? "border-white/20 bg-white/10 text-white" : "border-line bg-white text-ivory";
  return (
    <div className="flex items-center gap-2" aria-hidden>
      <span className={`rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] ${pill}`}>NoviDom</span>
      <span className={`relative h-px w-10 overflow-hidden sm:w-14 ${dark ? "bg-white/30" : "bg-amber/40"}`}>
        <span className="absolute inset-y-[-2px] left-0 w-2 rounded-full bg-amber-soft motion-safe:animate-[nd-flow_2.4s_ease-in-out_infinite]" />
      </span>
      <span className={`rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] ${pill}`}>HypoCasa</span>
    </div>
  );
}

const ACTIONS = [
  { icon: Coins, title: "Kaufkraft verbindlich prüfen", sub: "Bestätigung innert 24 Stunden", href: "#kaufkraft" },
  { icon: RefreshCw, title: "Hypothek vergleichen", sub: "Verlängerung über 50+ Anbieter", href: "#hypothek" },
  { icon: ShieldCheck, title: "Versicherung prüfen", sub: "Policen-Check für Ihr Zuhause", href: "/leistungen/versichern#kontakt" },
];

/** Grosse Karte im Kundenportal. */
export function HypoCasaLink() {
  return (
    <section className="overflow-hidden rounded-[24px] bg-night text-white">
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-white/60">Partner · Finanzierung und Versicherung</span>
          <ConnectBadge />
        </div>
        <h2 className="mt-4 font-display text-[24px] font-semibold leading-tight">Direkt verbunden mit HypoCasa</h2>
        <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-white/75">
          Hypotheken und Versicherungen macht unser langjähriger, vertrauensvoller Partner HypoCasa. Ihr Portal ist direkt verbunden: Was Sie hier erfasst haben,
          geht auf Wunsch mit einem Klick hinüber. Kein zweites Formular, keine doppelten Angaben.
        </p>
      </div>
      <div className="grid gap-px bg-white/10 sm:grid-cols-3">
        {ACTIONS.map(({ icon: Icon, title, sub, href }) => (
          <Link key={title} href={href} prefetch={false} className="group flex items-center gap-3 bg-night px-5 py-4 transition-colors hover:bg-white/[0.06]">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/10 text-amber-soft">
              <Icon className="h-4 w-4" strokeWidth={1.7} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold">{title}</span>
              <span className="block text-[12px] text-white/60">{sub}</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-white/40 transition-transform group-hover:translate-x-0.5 group-hover:text-amber-soft" />
          </Link>
        ))}
      </div>
      <p className="px-5 py-3 text-[11px] text-white/55 sm:px-6">Ihre Angaben gehen nur mit Ihrer ausdrücklichen Einwilligung an HypoCasa.</p>
    </section>
  );
}
