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

export type PortalTab = { id: PortalTabId; label: string; title: string; badge?: number; content?: ReactNode };

const ICONS = { uebersicht: LayoutGrid, immobilie: Home, kaufen: Search, planer: Sofa, mehr: MoreHorizontal } as const;

// Frühere Sprungmarken (Mails, Formulare, Wegweiser) führen zum passenden Reiter
const SECTION_TAB: Record<string, PortalTabId> = {
  verkauf: "immobilie",
  eigentum: "immobilie",
  verkaufen: "immobilie",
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
};

function tabFromHash(hash: string, ids: PortalTabId[]): { tab: PortalTabId; section?: string } | null {
  const h = hash.replace(/^#/, "");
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
    const found = tabFromHash(window.location.hash, ids);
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
    <div className="min-h-svh bg-white text-[#1c2832] min-[860px]:bg-[#f5f4f1]">
      {/* Kopfzeile Computer */}
      <header className="hidden border-b border-[#e3e0d9] bg-white min-[860px]:block">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-8 py-4">
          <div className="flex items-center gap-4">
            <Link href="/" aria-label="NoviDom Startseite">
              <Logo className="h-8 w-auto" />
            </Link>
            <span className="border-l border-[#e3e0d9] pl-4 text-sm text-[#66717d]">Kundenportal</span>
          </div>
          <div className="flex items-center gap-5 text-sm text-[#66717d]">
            {email && <span>{email}</span>}
            <LogoutButton />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-6xl min-[860px]:grid min-[860px]:grid-cols-[230px_1fr] min-[860px]:gap-8 min-[860px]:px-8 min-[860px]:py-8">
        {/* Seitenleiste Computer */}
        <nav className="hidden min-[860px]:block">
          <div className="sticky top-8 rounded-2xl border border-[#e3e0d9] bg-white p-2">
            {tabs.map((t) => {
              const Icon = ICONS[t.id];
              const on = t.id === active;
              return (
                <a
                  key={t.id}
                  {...navProps(t.id)}
                  className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${
                    on ? "bg-[#f3f0ea] text-amber" : "text-[#1c2832] hover:bg-[#faf9f7]"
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
          {/* Titel: Handy gross mit Initialen, Computer etwas ruhiger */}
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-[30px] font-bold leading-tight tracking-tight min-[860px]:text-[28px]">{standaloneTitle ?? current.title}</h1>
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#f3f0ea] text-sm font-semibold text-[#1c2832] min-[860px]:hidden">
              {initials}
            </span>
          </div>
          <div className="mt-4">{standaloneActive ? children : current.content}</div>
        </main>
      </div>

      {/* Untere Menüleiste Handy */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e3e0d9] bg-white/90 backdrop-blur-md min-[860px]:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="grid grid-cols-5">
          {tabs.map((t) => {
            const Icon = ICONS[t.id];
            const on = t.id === active;
            return (
              <a key={t.id} {...navProps(t.id)} className={`relative flex flex-col items-center gap-1 py-2.5 ${on ? "text-amber" : "text-[#66717d]"}`}>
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
