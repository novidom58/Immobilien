import { Coins, Hammer, Home, KeyRound, ShieldCheck, type LucideIcon } from "lucide-react";

export type AreaId = "kv" | "kauf" | "fin" | "umbau" | "vers";

// Reihenfolge bestimmt die Puzzle-Positionen (ab 12 Uhr im Uhrzeigersinn):
// 01 Verkaufen, 02 Kaufen, 03 Finanzieren, 04 Versichern, 05 Umbauen.
export const AREAS: {
  id: AreaId;
  slug: string;
  num: string;
  title: string;
  short: string;
  compassLabel: string;
  kicker: string;
  icon: LucideIcon;
}[] = [
  { id: "kv", slug: "verkaufen", num: "01", title: "Verkaufen", short: "Von der Bewertung bis zum Notar.", compassLabel: "Verkaufen", kicker: "01 · Verkaufen", icon: Home },
  { id: "kauf", slug: "kaufen", num: "02", title: "Kaufen", short: "Objekte finden, Kaufkraft kennen.", compassLabel: "Kaufen", kicker: "02 · Kaufen", icon: KeyRound },
  { id: "fin", slug: "finanzieren", num: "03", title: "Finanzieren", short: "Mit HypoCasa, neutral verglichen.", compassLabel: "Finanzieren", kicker: "03 · Mit HypoCasa", icon: Coins },
  { id: "vers", slug: "versichern", num: "04", title: "Versichern", short: "Policen-Check, privat und KMU.", compassLabel: "Versichern", kicker: "04 · Rundum abgesichert", icon: ShieldCheck },
  { id: "umbau", slug: "umbauen", num: "05", title: "Umbauen", short: "Planen, rechnen, umsetzen.", compassLabel: "Umbauen", kicker: "05 · Umbauen & Aufwerten", icon: Hammer },
];

export function areaHref(id: AreaId) {
  const area = AREAS.find((a) => a.id === id);
  return `/leistungen/${area?.slug ?? ""}`;
}
