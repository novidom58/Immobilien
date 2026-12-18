import { CalendarCheck, Eye, FileDown, Heart, Home, LayoutGrid, MoreHorizontal, Scan, Search, Sofa, Users } from "lucide-react";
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

export function Phone({ title, active, children, className = "", initials = "AM" }: { title: string; active: (typeof NAV)[number]["id"]; children: React.ReactNode; className?: string; initials?: string }) {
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
            <span className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-white text-[10px] font-semibold">{initials}</span>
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

// Beispielobjekte für die Käufer-Ansicht (Platzhalter, keine echten Inserate)
const BUYER_OBJECTS = [
  { title: "4.5-Zimmer-Wohnung", place: "Riehen", price: "CHF 1'190'000", tone: "from-[#c9b291] to-[#8f6a39]", neu: true },
  { title: "Reihenhaus mit Garten", place: "Allschwil", price: "CHF 1'350'000", tone: "from-[#a9b7a3] to-[#5f6f57]", neu: true },
  { title: "3.5-Zimmer-Wohnung", place: "Zug", price: "CHF 1'480'000", tone: "from-[#b8c2cc] to-[#5f6b78]", neu: false },
];

/** Zwei Handys mit Beispielzahlen: so sieht das Kundenportal für Käufer aus. */
export function BuyerPhoneMock() {
  return (
    <div className="relative mx-auto flex max-w-[560px] justify-center" aria-label="Beispielansicht des Kundenportals für Käufer">
      <span className="absolute -top-8 right-0 rounded-full bg-white/80 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-ivory-dim">
        Beispielansicht
      </span>

      <Phone title="Hallo Marco" active="uebersicht" initials="MK" className="relative z-10">
        <MainCard label="Mein Suchprofil · Allschwil" value="3 neue Objekte" sub="passen zu Ihrem Suchprofil" />
        <div className="mt-2 grid gap-1.5">
          <DotRow title="Merkliste" sub="5 Objekte gemerkt" dot="gold" />
          <DotRow title="Besichtigung" sub="Samstag, 10.30 Uhr · Riehen" dot="green" />
          <DotRow title="Finanzierungs-Pass" sub="Mit HypoCasa prüfen" dot="none" />
          <DotRow title="Grundriss-Planer" sub="Möbel probestellen" dot="none" />
        </div>
      </Phone>

      <Phone title="Für Sie gefunden" active="kaufen" initials="MK" className="-ml-5 mt-14 hidden sm:block">
        <div className="grid gap-2">
          {BUYER_OBJECTS.map((o) => (
            <div key={o.title + o.place} className="overflow-hidden rounded-xl border border-line bg-white">
              <div className={`relative h-[62px] bg-gradient-to-br ${o.tone}`}>
                {o.neu && (
                  <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 font-mono text-[8px] uppercase tracking-[0.15em] text-ivory">Neu</span>
                )}
                <Heart className="absolute right-2 top-2 h-3.5 w-3.5 text-white" strokeWidth={2} />
              </div>
              <div className="px-2.5 py-2">
                <div className="text-[11px] font-semibold leading-tight">{o.title}</div>
                <div className="flex justify-between text-[10px] text-ivory-dim">
                  <span>{o.place}</span>
                  <span className="font-semibold text-ivory">{o.price}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Phone>
    </div>
  );
}
