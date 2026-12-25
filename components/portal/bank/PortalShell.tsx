"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Home, LayoutGrid, MoreHorizontal, Search, Sofa } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { LogoutButton } from "@/components/ui/LogoutButton";

// Rahmen des Kundenportals wie eine Bank-App: auf dem Handy grosser Titel,
// Initialen rechts und feste Menüleiste unten; auf dem Computer links eine
// Seitenleiste. Die Inhalte der Reiter kommen fertig vom Server.

export type PortalTabId = "uebersicht" | "immobilie" | "kaufen" | "planer" | "mehr";

export type PortalTab = { id: PortalTabId; label: string; title: string; intro?: string; badge?: number; content?: ReactNode };

const ICONS = { uebersicht: LayoutGrid, immobilie: Home, kaufen: Search, planer: Sofa, mehr: MoreHorizontal } as const;

// Frühere Sprungmarken (Mails, Formulare, Wegweiser) führen zum passenden Reiter
const SECTION_TAB: Record<string, PortalTabId> = {
  mandat: "immobilie",
  angebote: "immobilie",
  preis: "immobilie",
  besichtigungen: "immobilie",
  abschluss: "immobilie",
  unterlagen: "immobilie",
  verkauf: "immobilie",
  eigentum: "immobilie",
  hypothek: "immobilie",
  verkaufen: "immobilie",
  "weg-verkauf": "immobilie",
  weg: "kaufen",
  suchprofil: "kaufen",
  objekte: "kaufen",
  finanzierung: "kaufen",
  kaufkraft: "kaufen",
  planer: "planer",
  versicherung: "mehr",
  policen: "mehr",
  umbau: "mehr",
  dokumente: "mehr",
  profil: "mehr",
  nachrichten: "mehr",
  termin: "mehr",
};

// Alte Sprungmarken, deren Abschnitt heute anders heisst
const SECTION_ALIAS: Record<string, string> = { finanzierung: "kaufkraft", versicherung: "t-mehr", policen: "t-mehr", umbau: "t-mehr" };

// ?fokus=… aus Formularen und Login: passender Bereich im Portal
const FOKUS: Record<string, string> = {
  verkaufen: "eigentum",
  eigentum: "eigentum",
  hypothek: "hypothek",
  kaufen: "suchprofil",
  finanzieren: "kaufkraft",
  versichern: "t-mehr",
  umbauen: "t-planer",
};

function tabFromHash(hash: string, ids: PortalTabId[]): { tab: PortalTabId; section?: string } | null {
  const raw = hash.replace(/^#/, "");
  const h = SECTION_ALIAS[raw] ?? raw;
  if (!h) return null;
  if (h.startsWith("t-")) {
    const id = h.slice(2) as PortalTabId;
    return ids.includes(id) ? { tab: id } : null;
  }
  const key = h.replace(/^mehr-/, "");
  const tab = SECTION_TAB[key];
  return tab && ids.includes(tab) ? { tab, section: h } : null;
}

export function PortalShell({
  tabs,
  initials,
  email,
  standaloneActive,
  standaloneTitle,
  children,
}: {
  tabs: PortalTab[];
  initials: string;
  email?: string;
  /** Eigene Seite (z.B. Grundriss-Planer): Menüpunkte führen zurück ins Portal */
  standaloneActive?: PortalTabId;
  standaloneTitle?: string;
  children?: ReactNode;
}) {
  const ids = tabs.map((t) => t.id);
  const [active, setActive] = useState<PortalTabId>(standaloneActive ?? tabs[0].id);

  const applyHash = useCallback(() => {
    if (standaloneActive) return;
    const fokus = new URLSearchParams(window.location.search).get("fokus") ?? "";
    const found = tabFromHash(window.location.hash || (FOKUS[fokus] ? `#${FOKUS[fokus]}` : ""), ids);
    if (!found) return;
    setActive(found.tab);
    if (found.section) {
      // Nach dem Umschalten zum gewünschten Abschnitt scrollen
      requestAnimationFrame(() => document.getElementById(found.section!)?.scrollIntoView({ block: "start" }));
    } else {
      window.scrollTo({ top: 0 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ids ändern sich nicht
  }, [standaloneActive]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Reiter aus der Adresse übernehmen (erst im Browser bekannt)
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, [applyHash]);

  const current = tabs.find((t) => t.id === active) ?? tabs[0];

  function navProps(id: PortalTabId) {
    if (standaloneActive) return { href: `/dashboard#t-${id}` };
    return { href: `#t-${id}` };
  }

  return (
    <div className="min-h-svh bg-ink text-ivory">
      {/* Kopfzeile Computer */}
      <header className="hidden border-b border-line bg-ink/90 backdrop-blur-md min-[860px]:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-8 py-4">
          <div className="flex items-center gap-4">
            <Link href="/" aria-label="NoviDom Startseite">
              <Logo className="h-9 w-auto" />
            </Link>
            <span className="border-l border-line pl-4 font-mono text-xs uppercase tracking-[0.25em] text-ivory-dim">Kundenportal</span>
          </div>
          <div className="flex items-center gap-5 font-mono text-xs uppercase tracking-wider text-ivory-dim">
            {email && <span className="normal-case tracking-normal">{email}</span>}
            <LogoutButton />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl min-[860px]:grid min-[860px]:grid-cols-[230px_1fr] min-[860px]:gap-8 min-[860px]:px-8 min-[860px]:py-8">
        {/* Seitenleiste Computer */}
        <nav className="hidden min-[860px]:block">
          <div className="sticky top-8 rounded-[24px] border border-line bg-white p-2">
            {tabs.map((t) => {
              const Icon = ICONS[t.id];
              const on = t.id === active;
              return (
                <a
                  key={t.id}
                  {...navProps(t.id)}
                  className={`flex items-center gap-3 rounded-full px-4 py-2.5 text-sm font-semibold transition-colors ${
                    on ? "bg-ink-2 text-amber" : "text-ivory hover:bg-ink"
                  }`}
                >
                  <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
                  <span className="flex-1">{t.label}</span>
                  {t.badge ? <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-[#c0392b] px-1 text-[11px] text-white">{t.badge}</span> : null}
                </a>
              );
            })}
          </div>
        </nav>

        <main className="px-4 pb-28 pt-6 min-[860px]:px-0 min-[860px]:pb-10 min-[860px]:pt-0">
          {/* Titel wie auf der Homepage: Mono-Label, darunter grosse Schrift; am Handy Initialen rechts */}
          <div className="flex items-center justify-between gap-4 min-[860px]:hidden">
            <Link href="/" aria-label="NoviDom Startseite">
              <Logo className="h-7 w-auto" />
            </Link>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line bg-white text-sm font-semibold text-ivory">
              {initials}
            </span>
          </div>
          <div className="mt-6 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.28em] text-blueprint min-[860px]:mt-0">
            <span className="h-px w-6 bg-blueprint/60" aria-hidden />
            {(standaloneActive ? tabs.find((t) => t.id === standaloneActive)?.label : current.label) ?? "Kundenportal"}
          </div>
          <h1 className="mt-3 font-display text-[30px] font-semibold leading-tight tracking-tight lg:text-[36px]">{standaloneTitle ?? current.title}</h1>
          {!standaloneActive && current.intro && <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-ivory-dim">{current.intro}</p>}
          <div className="mt-5">{standaloneActive ? children : current.content}</div>
        </main>
      </div>

      {/* Untere Menüleiste Handy */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-ink/95 backdrop-blur-md min-[860px]:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="grid grid-cols-5">
          {tabs.map((t) => {
            const Icon = ICONS[t.id];
            const on = t.id === active;
            return (
              <a key={t.id} {...navProps(t.id)} className={`relative flex flex-col items-center gap-1 py-2.5 ${on ? "text-amber" : "text-ivory-dim"}`}>
                <Icon className="h-[22px] w-[22px]" strokeWidth={on ? 2 : 1.6} />
                <span className={`text-[11px] ${on ? "font-semibold" : ""}`}>{t.label}</span>
                {t.badge ? (
                  <span className="absolute right-[calc(50%-20px)] top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#c0392b] px-1 text-[10px] text-white">
                    {t.badge}
                  </span>
                ) : null}
              </a>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
