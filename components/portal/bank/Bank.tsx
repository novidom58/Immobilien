import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

// Bausteine des Kundenportals: Aufbau wie eine Bank-App (Hauptkarte, ruhige
// Listen, Punkte für den Status), Look wie die Homepage: crèmefarbener Grund,
// weisse Karten mit feiner Linie, Mono-Labels, NoviDom-Gold als Akzent.

export const STATUS_COLORS = { green: "#2f855a", gold: "#b7791f", red: "#c0392b" } as const;

type Href = string;

function Wrap({ href, className, children }: { href?: Href; className: string; children: ReactNode }) {
  if (!href) return <div className={className}>{children}</div>;
  const external = href.startsWith("/") && !href.startsWith("/dashboard");
  return (
    <Link href={href} className={className} prefetch={external ? undefined : false}>
      {children}
    </Link>
  );
}

/** Mono-Label wie auf der Homepage (Strich, Grossbuchstaben, gesperrt). */
export function PortalLabel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.28em] text-blueprint ${className}`}>
      <span className="h-px w-6 bg-blueprint/60" aria-hidden />
      {children}
    </div>
  );
}

/** Crèmefarbene Hauptkarte mit der wichtigsten Zahl. */
export function MainCard({ label, value, sub, href }: { label: string; value: string; sub?: string; href?: Href }) {
  return (
    <Wrap href={href} className="flex items-center justify-between gap-4 rounded-[24px] border border-line bg-ink-2 p-5 transition-colors hover:bg-ink-3">
      <span className="min-w-0 text-ivory">
        <span className="block font-mono text-[11px] uppercase tracking-[0.18em] text-ivory-dim">{label}</span>
        <span className="mt-2 block font-display text-[30px] font-semibold leading-tight tracking-tight tabular-nums">{value}</span>
        {sub && <span className="mt-1 block text-[13px] text-ivory-dim">{sub}</span>}
      </span>
      {href && <ChevronRight className="h-5 w-5 shrink-0 text-amber" />}
    </Wrap>
  );
}

/** Weisse Zeile mit farbigem Punkt (gold = läuft, rot = dringend, grün = erledigt). */
export function DotRow({
  title,
  sub,
  dot = "gold",
  href,
  tag,
}: {
  title: string;
  sub?: string;
  dot?: "gold" | "red" | "green" | "none";
  href?: Href;
  tag?: string;
}) {
  return (
    <Wrap href={href} className="flex min-w-0 items-center gap-3 rounded-[18px] border border-line bg-white px-4 py-3.5 transition-colors hover:border-amber/40">
      {dot !== "none" && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: STATUS_COLORS[dot] }} />}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-[15px] font-semibold text-ivory">
          {title}
          {tag && <span className="rounded-full bg-ink-2 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.15em] text-ivory-dim">{tag}</span>}
        </span>
        {sub && <span className="block truncate text-[13px] text-ivory-dim">{sub}</span>}
      </span>
      {href && <ChevronRight className="h-4 w-4 shrink-0 text-ivory-dim" />}
    </Wrap>
  );
}

/** Liste ohne Kasten: Titel und Unterzeile links, Wert rechts, feine Linie. */
export function ListRow({ title, sub, value, href }: { title: string; sub?: string; value?: string; href?: Href }) {
  return (
    <Wrap href={href} className="flex items-center justify-between gap-4 border-b border-line py-3.5 last:border-b-0">
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold text-ivory">{title}</span>
        {sub && <span className="block text-[13px] text-ivory-dim">{sub}</span>}
      </span>
      {value && <span className="shrink-0 text-[15px] font-semibold tabular-nums text-ivory">{value}</span>}
    </Wrap>
  );
}

/** Zeile der Mehr-Seite: Symbol im crèmefarbenen Quadrat, Titel, farbiger Status. */
export function MoreRow({
  icon: Icon,
  title,
  status,
  tone = "muted",
  href,
}: {
  icon: LucideIcon;
  title: string;
  status?: string;
  tone?: "muted" | "green" | "gold" | "red";
  href?: Href;
}) {
  return (
    <Wrap href={href} className="flex items-center gap-3.5 border-b border-line py-3 last:border-b-0">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-ink-2 text-amber">
        <Icon className="h-[18px] w-[18px]" strokeWidth={1.6} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold text-ivory">{title}</span>
        {status && (
          <span className="block text-[13px]" style={tone === "muted" ? undefined : { color: STATUS_COLORS[tone] }}>
            <span className={tone === "muted" ? "text-ivory-dim" : ""}>{status}</span>
          </span>
        )}
      </span>
      {href && <ChevronRight className="h-4 w-4 shrink-0 text-ivory-dim" />}
    </Wrap>
  );
}

/** Abschnittstitel als Mono-Label wie auf der Homepage, optional mit Zahl rechts. */
export function BankHead({ children, aside }: { children: ReactNode; aside?: string }) {
  return (
    <div className="mb-3 mt-8 flex items-baseline justify-between gap-3">
      <PortalLabel>{children}</PortalLabel>
      {aside && <span className="text-[13px] text-ivory-dim">{aside}</span>}
    </div>
  );
}

/** Weisse Karte mit feiner Linie für längere Inhalte (Formulare, Listen). */
export function BankCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-[24px] border border-line bg-white p-5 ${className}`}>{children}</div>;
}

/** Grosse Kachel für einen Bereich (Verkaufen, Kaufen, Grundriss) wie auf der Website. */
export function AreaTile({
  num,
  icon: Icon,
  title,
  status,
  cta,
  href,
  active,
}: {
  num: string;
  icon: LucideIcon;
  title: string;
  status: string;
  cta: string;
  href: Href;
  /** Läuft bereits etwas (z.B. Verkauf online): goldener Rahmen */
  active?: boolean;
}) {
  return (
    <Wrap
      href={href}
      className={`group relative flex flex-col overflow-hidden rounded-[24px] border bg-white p-4 transition-all sm:p-5 hover:-translate-y-0.5 hover:shadow-[0_18px_40px_-24px_rgba(143,106,57,0.45)] ${
        active ? "border-amber/50" : "border-line"
      }`}
    >
      <span aria-hidden className="absolute inset-x-0 top-0 h-[3px] origin-left scale-x-0 bg-gradient-to-r from-amber to-amber-soft transition-transform duration-300 group-hover:scale-x-100" />
      <span className="flex items-center justify-between">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink-2 sm:h-11 sm:w-11 text-amber transition-colors group-hover:bg-amber group-hover:text-white">
          <Icon className="h-5 w-5" strokeWidth={1.7} />
        </span>
        <span className="font-mono text-[11px] tracking-[0.2em] text-ivory-dim/70">{num}</span>
      </span>
      <span className="mt-3 block font-display text-[20px] font-semibold leading-tight text-ivory sm:mt-4 sm:text-[21px]">{title}</span>
      <span className="mt-1 block text-[13px] leading-snug text-ivory-dim sm:min-h-[2.6em]">{status}</span>
      <span className="mt-3 flex items-center gap-1.5 text-[13px] font-semibold text-amber sm:mt-4">
        {cta}
        <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
      </span>
    </Wrap>
  );
}

/** Fortschritts-Hinweis mit Goldstrich links und Knopf «Weiter». */
export function ProgressHint({ title, sub, href }: { title: string; sub: string; href: Href }) {
  return (
    <Wrap href={href} className="flex items-center justify-between gap-3 rounded-[18px] border border-line border-l-4 border-l-amber bg-white px-4 py-3.5">
      <span>
        <span className="block text-[15px] font-semibold text-ivory">{title}</span>
        <span className="block text-[13px] text-ivory-dim">{sub}</span>
      </span>
      <span className="shrink-0 rounded-full bg-amber px-4 py-2 font-mono text-[10px] uppercase tracking-wider text-white">Weiter →</span>
    </Wrap>
  );
}
