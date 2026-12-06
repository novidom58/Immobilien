// Eckdaten eines Inserats, gespeichert als jsonb-Spalte listings.details.
// Alles optional: was leer bleibt, erscheint auf der Webseite nicht.

export type ListingDetails = {
  verfuegbar?: string;
  badezimmer?: string;
  etage?: string;
  baujahr?: string;
  renoviert?: string;
  grundstueck?: string;
  // Angaben, die Banken für die Finanzierung verlangen
  kubatur?: string;
  gvw?: string;
  parzelle?: string;
  heizung?: string;
  parkplaetze?: string;
  nebenkosten?: string;
  wertquote?: string;
  erneuerungsfonds?: string;
  zustand?: string;
  /** Nur bei verkauften Objekten: kurze Zeile auf der Referenz-Kachel */
  referenz?: string;
  /** Wird auf der Startseite und in der Übersicht zuerst gezeigt (im CRM gesetzt) */
  startseite?: boolean;
  /** Objekt-Film (scrollgesteuert), Link auf die MP4-Datei */
  film?: string;
  /** Grundriss für den Planer im Kundenportal (im CRM unter «Fotos & Titelbild» gesetzt) */
  grundriss?: { url: string; breite_m: number; ratio: number };
  highlights?: string[];
  merkmale?: string[];
  /** Letzte Schritte des Verkaufs (Datum JJJJ-MM-TT), im Portal als Zeitstrahl */
  abschluss?: { reservation?: string; notar?: string; notar_ort?: string; uebergabe?: string };
};

export const DETAIL_FIELDS = [
  { key: "verfuegbar", label: "Verfügbar ab", placeholder: "z.B. sofort oder 1.4.2027" },
  { key: "badezimmer", label: "Badezimmer", placeholder: "z.B. 1" },
  { key: "etage", label: "Etage", placeholder: "z.B. EG" },
  { key: "baujahr", label: "Baujahr", placeholder: "z.B. 1965" },
  { key: "renoviert", label: "Letzte Renovation", placeholder: "z.B. 2025" },
  { key: "grundstueck", label: "Grundstücksfläche m²", placeholder: "z.B. 180" },
  { key: "kubatur", label: "Kubatur m³ (SIA 416)", placeholder: "z.B. 620" },
  { key: "gvw", label: "Gebäudeversicherungswert CHF", placeholder: "z.B. 980000" },
  { key: "parzelle", label: "Parzelle / Grundbuch-Nr.", placeholder: "z.B. Allschwil 1234" },
  { key: "heizung", label: "Heizung / Energieträger", placeholder: "z.B. Wärmepumpe" },
  { key: "parkplaetze", label: "Parkplätze / Garage", placeholder: "z.B. 1 Einstellhallenplatz" },
  { key: "nebenkosten", label: "Nebenkosten CHF / Monat", placeholder: "z.B. 350" },
  { key: "wertquote", label: "Wertquote ‰ (Stockwerkeigentum)", placeholder: "z.B. 145" },
  { key: "erneuerungsfonds", label: "Erneuerungsfonds CHF (Stockwerkeigentum)", placeholder: "z.B. 85000" },
  { key: "zustand", label: "Zustand", placeholder: "z.B. sehr gut, 2022 renoviert" },
  { key: "film", label: "Objekt-Film (Link)", placeholder: "z.B. /videos/objektfilm/allschwil-1280.mp4" },
  { key: "referenz", label: "Referenz-Zeile (nur bei Verkauft)", placeholder: "z.B. 2024 · in 6 Wochen verkauft" },
] as const;

function clean(value: FormDataEntryValue | null) {
  return String(value ?? "").trim();
}

function list(value: FormDataEntryValue | null, separator: RegExp) {
  return clean(value)
    .split(separator)
    .map((s) => s.replace(/^[\s·•\-*]+/, "").trim())
    .filter(Boolean);
}

export function readDetails(formData: FormData): ListingDetails {
  const details: ListingDetails = {};
  for (const f of DETAIL_FIELDS) {
    const v = clean(formData.get(`d_${f.key}`));
    if (v) details[f.key] = v;
  }
  const highlights = list(formData.get("d_highlights"), /\n/);
  const merkmale = list(formData.get("d_merkmale"), /[,\n]/);
  if (highlights.length) details.highlights = highlights;
  if (merkmale.length) details.merkmale = merkmale;
  return details;
}

export function asDetails(value: unknown): ListingDetails {
  return value && typeof value === "object" ? (value as ListingDetails) : {};
}

/** Markierte Objekte zuerst, sonst Reihenfolge beibehalten. */
export function startseiteZuerst<T extends { details?: unknown }>(list: T[]): T[] {
  return [...list].sort((a, b) => Number(Boolean(asDetails(b.details).startseite)) - Number(Boolean(asDetails(a.details).startseite)));
}
