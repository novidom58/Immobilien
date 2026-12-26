"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AdminLogoutButton } from "@/components/admin/AdminLogoutButton";
import { AdminPasswordChange } from "@/components/admin/AdminPasswordChange";
import { PARTNER_ONLY } from "@/lib/roles";

type NavItem = {
  href: string;
  label: string;
  icon: string;
  badge?: number;
  badgeTone?: "red" | "gold";
  external?: boolean;
};

type NavSection = {
  title: string;
  items: NavItem[];
};

export function AdminShell({
  children,
  userEmail,
  counts,
  role = "admin",
  mfaFehlt = false,
}: {
  /** Hinweis oben im CRM, solange der 2-Faktor-Login fehlt */
  mfaFehlt?: boolean;
  children: ReactNode;
  userEmail: string;
  role?: "admin" | "mitarbeiter";
  counts: {
    leads: number;
    fristen: number;
    /** Offene Versicherungs-/Hypothekar-Meldungen (nur Partner) */
    pruefen?: number;
    /** Ungelesene Nachrichten aus dem Kundenportal */
    nachrichten?: number;
  };
}) {
  const pathname = usePathname();
  const [navOpen, setNavOpen] = useState(false);
  const [prevPathname, setPrevPathname] = useState(pathname);

  if (pathname !== prevPathname) {
    setPrevPathname(pathname);
    setNavOpen(false);
  }

  const sections: NavSection[] = [
    {
      title: "Übersicht",
      items: [
        { href: "/admin", label: "Heute", icon: "☀️" },
        { href: "/admin/masterplan", label: "Masterplan", icon: "🗺️" },
        { href: "/admin/hilfe", label: "Wo finde ich was?", icon: "🧭" },
        { href: "/admin/karriere", label: "Karriere", icon: "🏆", badge: counts.pruefen, badgeTone: "gold" },
        { href: "/admin/provisionen", label: "Provisionen", icon: "💰" },
        { href: "/admin/dashboard", label: "Dashboard", icon: "📊" },
        { href: "/admin/mitarbeiter", label: "Mitarbeitende", icon: "📈" },
        { href: "/admin/leads", label: "Leads", icon: "⚡", badge: counts.leads, badgeTone: "red" },
        { href: "/admin/kanaele", label: "Was bringt was", icon: "📶" },
      ],
    },
    {
      title: "Kunden",
      items: [
        { href: "/admin/kunden", label: "Alle Kunden", icon: "👤" },
        { href: "/admin/nachrichten", label: "Nachrichten", icon: "💬", badge: counts.nachrichten, badgeTone: "red" },
        { href: "/admin/nachfassen", label: "Nachfassen", icon: "📌" },
        { href: "/admin/fristen", label: "Ablaufende Fristen", icon: "⏰", badge: counts.fristen, badgeTone: "gold" },
        { href: "/admin/inserate", label: "Alle Inserate", icon: "🏠" },
        { href: "/admin/hypotheken", label: "Hypothekenwächter", icon: "🏦" },
        { href: "/admin/unterlagen", label: "Unterlagen", icon: "📁" },
        { href: "/admin/feedback", label: "Besichtigungsfeedback", icon: "💬" },
        { href: "/admin/social", label: "Social Media", icon: "📣" },
      ],
    },
    {
      title: "Erfassen",
      items: [
        { href: "/admin/kunde-erfassen", label: "Kunde erfassen", icon: "➕" },
        { href: "/admin/erfassen", label: "Lead erfassen (Telefon)", icon: "☎️" },
        { href: "/admin/akquise", label: "Akquise-E-Mail", icon: "✍️" },
        { href: "/admin/import", label: "Excel-Import", icon: "📥" },
      ],
    },
    {
      title: "Einstellungen",
      items: [
        { href: "/admin/sicherheit", label: "Sicherheit (2-Faktor)", icon: "🔐" },
        { href: "/admin/kalender", label: "Kalender", icon: "🗓️" },
        { href: "/admin/berater", label: "Berater", icon: "🧑‍💼" },
        { href: "/admin/mailvorlagen", label: "Mailvorlagen", icon: "✉️" },
        { href: "/admin/newsletter", label: "Newsletter", icon: "📰" },
      ],
    },
    {
      title: "Links",
      items: [{ href: "/dashboard", label: "Kundenportal", icon: "🔗", external: true }],
    },
  ];

  // Mitarbeitende sehen Firmenzahlen und Einstellungen nicht
  const visibleSections =
    role === "admin"
      ? sections
      : sections
          .map((sec) => ({ ...sec, items: sec.items.filter((it) => !PARTNER_ONLY.includes(it.href)) }))
          .filter((sec) => sec.items.length > 0);

  function isActive(href: string) {
    return href === "/admin" ? pathname === "/admin" : pathname.startsWith(href);
  }

  return (
    <div className="crm-theme" style={{ background: "var(--bg)", color: "var(--ink)" }}>
      <div className="crm-topbar">
        <button className="crm-burger" type="button" onClick={() => setNavOpen((v) => !v)} aria-label="Menü">
          {navOpen ? "✕" : "☰"}
        </button>
        <div className="crm-topbar-logo">
          Novi<span>Dom</span>
        </div>
        <div className="crm-topbar-sep" />
        <div className="crm-topbar-title">Admin-CRM</div>
        <div className="crm-topbar-user">{userEmail}</div>
        <AdminLogoutButton />
      </div>

      <div className="crm-layout">
        <nav className={`crm-sidebar ${navOpen ? "open" : ""}`}>
          {visibleSections.map((section) => (
            <div key={section.title}>
              <div className="crm-sidebar-section">{section.title}</div>
              {section.items.map((item) => {
                const active = !item.external && isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    target={item.external ? "_blank" : undefined}
                    rel={item.external ? "noopener noreferrer" : undefined}
                    className={`crm-nav-item ${active ? "active" : ""}`}
                  >
                    <span aria-hidden>{item.icon}</span>
                    {item.label}
                    {typeof item.badge === "number" && item.badge > 0 && (
                      <span className={`crm-nav-badge ${item.badgeTone === "gold" ? "gold" : ""}`}>{item.badge}</span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
          <div style={{ marginTop: 16, borderTop: "1px solid var(--border)", paddingTop: 8 }}>
            <AdminPasswordChange />
          </div>
        </nav>

        <div className={`crm-schatten ${navOpen ? "open" : ""}`} onClick={() => setNavOpen(false)} />

        <main className="crm-main">
          {mfaFehlt && (
            <Link href="/admin/sicherheit" className="card" style={{ display: "block", padding: "12px 16px", marginBottom: 16, fontSize: 13, borderColor: "rgba(192,57,43,.45)" }}>
              🔐 Ihr 2-Faktor-Login ist noch nicht eingerichtet. <strong>Jetzt in 2 Minuten einrichten →</strong>
            </Link>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
