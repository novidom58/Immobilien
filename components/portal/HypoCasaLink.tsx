import Link from "next/link";
import { ArrowRight, Coins, RefreshCw, ShieldCheck } from "lucide-react";

// «Direkt verbunden mit HypoCasa»: zeigt, dass Finanzierung und Versicherung
// über unseren Partner laufen und die Angaben aus dem Portal auf Wunsch direkt
// hinübergehen (Schnittstelle sendToHypoCasa, nur mit Einwilligung).
// Farben wie auf den Seiten Finanzieren und Versichern: HypoCasa-Rot und Weiss.

export const HC_RED = "#c0392b";

/** NoviDom und HypoCasa, dazwischen eine Linie mit laufendem Punkt. */
export function ConnectBadge({ onRed = false }: { onRed?: boolean }) {
  return (
    <div className="flex items-center gap-2" aria-hidden>
      <span
        className={`rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] ${
          onRed ? "border-white/40 bg-white/15 text-white" : "border-line bg-white text-ivory"
        }`}
      >
        NoviDom
      </span>
      <span className={`relative h-px w-10 overflow-hidden sm:w-14 ${onRed ? "bg-white/50" : "bg-[#c0392b]/35"}`}>
        <span
          className={`absolute inset-y-[-2px] left-0 w-2 rounded-full motion-safe:animate-[nd-flow_2.4s_ease-in-out_infinite] ${onRed ? "bg-white" : "bg-[#c0392b]"}`}
        />
      </span>
      <span
        className={`rounded-full border px-3 py-1 font-mono text-[10px] uppercase tracking-[0.18em] ${
          onRed ? "border-white bg-white text-[#c0392b]" : "border-[#c0392b] bg-[#c0392b] text-white"
        }`}
      >
        HypoCasa
      </span>
    </div>
  );
}

const ACTIONS = [
  { icon: Coins, title: "Kaufkraft verbindlich prüfen", sub: "Bestätigung innert 24 Stunden", href: "#kaufkraft" },
  { icon: RefreshCw, title: "Hypothek vergleichen", sub: "Verlängerung über 50+ Anbieter", href: "#hypothek" },
  { icon: ShieldCheck, title: "Versicherung prüfen", sub: "Policen-Check für Ihr Zuhause", href: "/leistungen/versichern#kontakt" },
];

/** Grosse Karte im Kundenportal: roter Kopf, weisse Aktionen. */
export function HypoCasaLink() {
  return (
    <section className="overflow-hidden rounded-[24px] border border-[#c0392b]/25 bg-white">
      <div className="bg-[#c0392b] p-5 text-white sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.25em] text-white/80">Partner · Finanzierung und Versicherung</span>
          <ConnectBadge onRed />
        </div>
        <h2 className="mt-4 font-display text-[24px] font-semibold leading-tight">Direkt verbunden mit HypoCasa</h2>
        <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-white/90">
          Hypotheken und Versicherungen macht unser langjähriger, vertrauensvoller Partner HypoCasa. Ihr Portal ist direkt verbunden: Was Sie hier erfasst haben,
          geht auf Wunsch mit einem Klick hinüber. Kein zweites Formular, keine doppelten Angaben.
        </p>
      </div>
      <div className="grid sm:grid-cols-3">
        {ACTIONS.map(({ icon: Icon, title, sub, href }, i) => (
          <Link
            key={title}
            href={href}
            prefetch={false}
            className={`group flex items-center gap-3 px-5 py-4 transition-colors hover:bg-[#fdf3f2] ${i > 0 ? "border-t border-[#c0392b]/15 sm:border-l sm:border-t-0" : ""}`}
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fdf3f2] text-[#c0392b] transition-colors group-hover:bg-[#c0392b] group-hover:text-white">
              <Icon className="h-4 w-4" strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold text-ivory">{title}</span>
              <span className="block text-[12px] text-ivory-dim">{sub}</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-[#c0392b]/50 transition-transform group-hover:translate-x-0.5 group-hover:text-[#c0392b]" />
          </Link>
        ))}
      </div>
      <p className="border-t border-[#c0392b]/15 bg-[#fdf3f2] px-5 py-3 text-[11px] text-ivory-dim sm:px-6">
        Ihre Angaben gehen nur mit Ihrer ausdrücklichen Einwilligung an HypoCasa.
      </p>
    </section>
  );
}
