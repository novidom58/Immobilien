import { Coins, Hammer, Home, KeyRound, ShieldCheck, type LucideIcon } from "lucide-react";

export type AreaId = "kv" | "kauf" | "fin" | "umbau" | "vers";

export type Area = {
  id: AreaId;
  slug: string;
  num: string;
  title: string;
  short: string;
  compassLabel: string;
  kicker: string;
  icon: LucideIcon;
  /** Angebot unseres Partners HypoCasa, nicht Kernbereich von NoviDom. */
  partner?: boolean;
};

// Kern von NoviDom: Verkaufen, Kaufen, Umbauen (Reihenfolge = Kreis ab 12 Uhr
// im Uhrzeigersinn). Finanzieren und Versichern laufen über HypoCasa.
export const AREAS: Area[] = [
  { id: "kv", slug: "verkaufen", num: "01", title: "Verkaufen", short: "Von der Bewertung bis zum Notar.", compassLabel: "Verkaufen", kicker: "01 · Verkaufen", icon: Home },
  { id: "kauf", slug: "kaufen", num: "02", title: "Kaufen", short: "Objekte finden, Kaufkraft kennen.", compassLabel: "Kaufen", kicker: "02 · Kaufen", icon: KeyRound },
  { id: "umbau", slug: "umbauen", num: "03", title: "Umbauen", short: "Planen, rechnen, umsetzen.", compassLabel: "Umbauen", kicker: "03 · Umbauen & Aufwerten", icon: Hammer },
  { id: "fin", slug: "finanzieren", num: "", title: "Finanzieren", short: "Neu, Verlängerung, Umbau. Neutral verglichen.", compassLabel: "Finanzieren", kicker: "Partnerangebot · HypoCasa", icon: Coins, partner: true },
  { id: "vers", slug: "versichern", num: "", title: "Versichern", short: "Policen-Check, privat und KMU.", compassLabel: "Versichern", kicker: "Partnerangebot · HypoCasa", icon: ShieldCheck, partner: true },
];

export const CORE_AREAS = AREAS.filter((a) => !a.partner);
export const PARTNER_AREAS = AREAS.filter((a) => a.partner);

export function areaHref(id: AreaId) {
  const area = AREAS.find((a) => a.id === id);
  return `/leistungen/${area?.slug ?? ""}`;
}
