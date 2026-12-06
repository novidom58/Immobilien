import { CalendarCheck, Eye, FileDown, Home, LayoutGrid, MoreHorizontal, Scan, Search, Sofa, Users } from "lucide-react";
import { DotRow, MainCard } from "@/components/portal/bank/Bank";
import { Logo } from "@/components/ui/Logo";

// Zwei Handys mit Beispielzahlen: so sieht das Kundenportal für Verkäufer aus.
// Gebaut aus denselben Bausteinen wie das echte Portal (components/portal/bank).

const NAV = [
  { id: "uebersicht", label: "Übersicht", icon: LayoutGrid },
  { id: "immobilie", label: "Immobilie", icon: Home },
  { id: "kaufen", label: "Kaufen", icon: Search },
  { id: "planer", label: "Planer", icon: Sofa },
  { id: "mehr", label: "Mehr", icon: MoreHorizontal },
] as const;

function Phone({ title, active, children, className = "" }: { title: string; active: (typeof NAV)[number]["id"]; children: React.ReactNode; className?: string }) {
  return (
    <div className={`w-[260px] shrink-0 self-start rounded-[44px] bg-[#16181b] p-[9px] shadow-[0_40px_80px_-30px_rgba(15,23,42,0.45)] ${className}`}>
      <div className="relative flex h-[560px] flex-col overflow-hidden rounded-[36px] bg-ink text-ivory">
        {/* Statusleiste */}
        <div className="flex items-center justify-between px-6 pt-3 text-[11px] font-semibold">
          <span>9:41</span>
          <span className="h-5 w-20 rounded-full bg-black" />
          <span>100 %</span>
        </div>
        <div className="flex-1 overflow-hidden px-4 pt-4">
          <div className="flex items-center justify-between">
            <Logo className="h-5 w-auto" />
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-white text-[10px] font-semibold">AM</span>
          </div>
          <div className="mt-3 flex items-center gap-2 font-mono text-[8px] uppercase tracking-[0.28em] text-blueprint">
            <span className="h-px w-4 bg-blueprint/60" aria-hidden />
            Kundenportal
          </div>
          <div className="mt-1 font-display text-[22px] font-semibold leading-tight tracking-tight">{title}</div>
          <div className="mt-3 [&_.text-\[15px\]]:text-[13px] [&_.text-\[30px\]]:text-[24px]">{children}</div>
        </div>
        {/* Menüleiste */}
        <div className="grid grid-cols-5 border-t border-line bg-ink pb-4 pt-2">
          {NAV.map((n) => (
            <span key={n.id} className={`flex flex-col items-center gap-0.5 ${n.id === active ? "text-amber" : "text-ivory-dim"}`}>
              <n.icon className="h-[18px] w-[18px]" strokeWidth={n.id === active ? 2 : 1.6} />
              <span className={`text-[9px] ${n.id === active ? "font-semibold" : ""}`}>{n.label}</span>
            </span>
          ))}
        </div>
        <div className="absolute bottom-1.5 left-1/2 h-1 w-24 -translate-x-1/2 rounded-full bg-night/80" />
      </div>
    </div>
  );
}

export function PortalPhoneMock() {
  return (
    <div className="relative mx-auto flex max-w-[560px] justify-center" aria-label="Beispielansicht des Kundenportals auf dem Handy">
      <span className="absolute -top-8 right-0 rounded-full bg-white/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-ivory-dim">
        Beispielansicht
      </span>

      <Phone title="Hallo Anna" active="uebersicht" className="relative z-10">
        <MainCard label="Mein Verkauf · Basel" value="128 Aufrufe" sub="6 Besichtigungsanfragen · Online" />
        <div className="mt-2 grid gap-1.5">
          <DotRow title="Verkauf" sub="Besichtigungen laufen" dot="gold" />
          <DotRow title="Vorgemerkte Käufer" sub="4 passen, 2 mit Pass" dot="green" />
          <DotRow title="Hypothek" sub="Läuft noch 9 Monate" dot="red" />
          <DotRow title="Dokumente" sub="3 neue Unterlagen" dot="none" />
        </div>
      </Phone>

      <Phone title="Mein Verkauf" active="immobilie" className="-ml-5 mt-14 hidden sm:block">
        <div className="grid grid-cols-2 gap-1.5">
          {[
            { icon: Eye, value: 128, label: "Aufrufe" },
            { icon: Scan, value: 42, label: "3D-Rundgang" },
            { icon: FileDown, value: 18, label: "Exposés" },
            { icon: CalendarCheck, value: 6, label: "Anfragen" },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-line p-2.5">
              <s.icon className="h-3.5 w-3.5 text-amber" strokeWidth={1.6} />
              <div className="mt-1 text-[20px] font-bold tabular-nums">{s.value}</div>
              <div className="text-[10px] text-ivory-dim">{s.label}</div>
            </div>
          ))}
        </div>
        <div className="mt-2 flex items-center gap-2 rounded-xl bg-ink-2 p-3">
          <Users className="h-5 w-5 shrink-0 text-amber" strokeWidth={1.5} />
          <div className="text-[11px] leading-snug">
            <b>4 vorgemerkte Käufer</b> passen zu Ihrem Objekt
          </div>
        </div>
        <div className="mt-3 text-[13px] font-bold">Aktivitäten</div>
        <ul className="mt-1">
          {[
            ["Neue Besichtigungsanfrage", "heute"],
            ["Feedback: Preis passt", "gestern"],
            ["Exposé heruntergeladen", "vor 2 Tagen"],
          ].map(([t, d]) => (
            <li key={t} className="flex items-center justify-between border-b border-line py-2 text-[11px] last:border-b-0">
              <span className="font-semibold">{t}</span>
              <span className="text-ivory-dim">{d}</span>
            </li>
          ))}
        </ul>
      </Phone>
    </div>
  );
}
