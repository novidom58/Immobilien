// Ansprechpersonen für Exposé und Flyer. Name muss mit «Berater» im CRM übereinstimmen.
// foto: Pfad unter /public (z.B. "/images/team/gregor-jud.webp"), sobald Teamfotos da sind.
// alias: Kurznamen aus dem CRM (Tabelle berater), z.B. «Ruedi» oder «Gregy».
export const TEAM: readonly { name: string; role: string; phone: string; email: string; foto?: string; alias: readonly string[] }[] = [
  { name: "Gregor Jud", role: "Managing Partner", phone: "+41 79 958 95 01", email: "gregor.jud@novidom-immo.ch", alias: ["gregor", "gregy", "greg"] },
  { name: "Rudolf Schnuderl", role: "Senior Partner", phone: "+41 79 541 21 12", email: "rudolf.schnuderl@novidom-immo.ch", alias: ["rudolf", "ruedi", "rudi"] },
  { name: "Kim Brunner", role: "Senior Partner", phone: "+41 79 961 46 29", email: "kim.brunner@novidom-immo.ch", alias: ["kim"] },
  { name: "Jana Schnuderl", role: "Immobilienmaklerin", phone: "+41 79 605 31 43", email: "jana.schnuderl@novidom-immo.ch", alias: ["jana"] },
];

export type TeamMember = (typeof TEAM)[number];

export const COMPANY = {
  name: "NoviDom Immobilien AG",
  street: "Gotthardstrasse 30",
  city: "6300 Zug",
  email: "verkaufen@novidom-immo.ch",
  web: "www.novidom-immo.ch",
};

export function contactFor(berater: string | null | undefined): TeamMember | null {
  const wanted = (berater ?? "").trim().toLowerCase();
  if (!wanted) return null;
  // Erst der volle Name, dann Vor- oder Kurzname, zuletzt der Nachname
  // (Rudolf und Jana heissen beide Schnuderl, darum nicht zuerst)
  const words = wanted.split(/\s+/);
  return (
    TEAM.find((t) => t.name.toLowerCase() === wanted) ??
    TEAM.find((t) => t.alias.some((a) => words.includes(a))) ??
    TEAM.find((t) => wanted.includes(t.name.split(" ")[1].toLowerCase())) ??
    null
  );
}
