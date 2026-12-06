import Link from "next/link";
import { ChevronRight, type LucideIcon } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

// Bausteine des Kundenportals im Bank-App-Stil (Vorlage HypoCasa-Portal):
// weisser Grund, crèmefarbene Hauptkarte, ruhige Listen mit feinen Linien.
// Akzent ist das NoviDom-Gold, sparsam eingesetzt.

export const BANK = {
  creme: "#f3f0ea",
  text: "#1c2832",
  muted: "#66717d",
  line: "#e3e0d9",
  green: "#2f855a",
  gold: "#b7791f",
  red: "#c0392b",
} as const;

type Href = string;

function Wrap({ href, className, style, children }: { href?: Href; className: string; style?: CSSProperties; children: ReactNode }) {
  if (!href)
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  const external = href.startsWith("/") && !href.startsWith("/dashboard");
  return (
    <Link href={href} className={className} style={style} prefetch={external ? undefined : false}>
      {children}
    </Link>
  );
}

/** Crèmefarbene Hauptkarte mit der wichtigsten Zahl. */
export function MainCard({ label, value, sub, href }: { label: string; value: string; sub?: string; href?: Href }) {
  return (
    <Wrap href={href} className="flex items-center justify-between gap-4 rounded-[18px] p-5 transition-opacity hover:opacity-95" style={{ background: BANK.creme }}>
      <span className="min-w-0" style={{ color: BANK.text }}>
        <span className="block text-[13px]" style={{ color: BANK.muted }}>
          {label}
        </span>
        <span className="mt-1 block text-[30px] font-bold leading-tight tracking-tight tabular-nums">{value}</span>
        {sub && (
          <span className="mt-1 block text-[13px]" style={{ color: BANK.muted }}>
            {sub}
          </span>
        )}
      </span>
      {href && <ChevronRight className="h-5 w-5 shrink-0" style={{ color: BANK.muted }} />}
    </Wrap>
  );
}

/** Weisse Zeile mit farbigem Punkt (gold = läuft, rot = neu, grün = erledigt). */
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
  const color = dot === "red" ? BANK.red : dot === "green" ? BANK.green : dot === "gold" ? BANK.gold : "transparent";
  return (
    <Wrap
      href={href}
      className="flex items-center gap-3 rounded-2xl border border-[#e3e0d9] bg-white px-4 py-3.5 transition-colors hover:bg-[#faf9f7]"
    >
      {dot !== "none" && <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: color }} />}
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-[15px] font-semibold" style={{ color: BANK.text }}>
          {title}
          {tag && (
            <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide" style={{ background: BANK.creme, color: BANK.muted }}>
              {tag}
            </span>
          )}
        </span>
        {sub && (
          <span className="block truncate text-[13px]" style={{ color: BANK.muted }}>
            {sub}
          </span>
        )}
      </span>
      {href && <ChevronRight className="h-4 w-4 shrink-0" style={{ color: BANK.muted }} />}
    </Wrap>
  );
}

/** Liste ohne Kasten: Titel und Unterzeile links, Wert rechts, feine Linie. */
export function ListRow({ title, sub, value, href }: { title: string; sub?: string; value?: string; href?: Href }) {
  return (
    <Wrap href={href} className="flex items-center justify-between gap-4 border-b border-[#e3e0d9] py-3.5 last:border-b-0">
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold" style={{ color: BANK.text }}>
          {title}
        </span>
        {sub && (
          <span className="block text-[13px]" style={{ color: BANK.muted }}>
            {sub}
          </span>
        )}
      </span>
      {value && (
        <span className="shrink-0 text-[15px] font-semibold tabular-nums" style={{ color: BANK.text }}>
          {value}
        </span>
      )}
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
  const color = tone === "green" ? BANK.green : tone === "gold" ? BANK.gold : tone === "red" ? BANK.red : BANK.muted;
  return (
    <Wrap href={href} className="flex items-center gap-3.5 border-b border-[#e3e0d9] py-3 last:border-b-0">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl" style={{ background: BANK.creme, color: BANK.text }}>
        <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-semibold" style={{ color: BANK.text }}>
          {title}
        </span>
        {status && (
          <span className="block text-[13px]" style={{ color }}>
            {status}
          </span>
        )}
      </span>
      {href && <ChevronRight className="h-4 w-4 shrink-0" style={{ color: BANK.muted }} />}
    </Wrap>
  );
}

/** Abschnittstitel (17 px fett) mit optionaler Zahl rechts. */
export function BankHead({ children, aside }: { children: ReactNode; aside?: string }) {
  return (
    <div className="mb-2 mt-7 flex items-baseline justify-between gap-3">
      <h2 className="text-[17px] font-bold" style={{ color: BANK.text }}>
        {children}
      </h2>
      {aside && (
        <span className="text-[13px]" style={{ color: BANK.muted }}>
          {aside}
        </span>
      )}
    </div>
  );
}

/** Weisse Karte mit Rahmen für längere Inhalte (Formulare, Planer-Liste). */
export function BankCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-[#e3e0d9] bg-white p-5 ${className}`}>{children}</div>;
}

/** Fortschritts-Hinweis mit Strich links und Knopf «Weiter». */
export function ProgressHint({ title, sub, href }: { title: string; sub: string; href: Href }) {
  return (
    <Wrap href={href} className="flex items-center justify-between gap-3 rounded-2xl border border-[#e3e0d9] border-l-4 border-l-amber bg-white px-4 py-3.5">
      <span>
        <span className="block text-[15px] font-semibold" style={{ color: BANK.text }}>
          {title}
        </span>
        <span className="block text-[13px]" style={{ color: BANK.muted }}>
          {sub}
        </span>
      </span>
      <span className="shrink-0 rounded-[10px] bg-amber px-3 py-1.5 text-xs font-semibold text-white">Weiter →</span>
    </Wrap>
  );
}
