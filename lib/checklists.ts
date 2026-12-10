// Checklisten für Unterlagen. Bewusst ohne "use client", damit Server-Seiten
// (z.B. das Kundenportal) die Listen direkt verwenden können.

export type ChecklistItem = { key: string; label: string; hint?: string };

/** Unterlagen für den Verkauf. Bei Stockwerkeigentum kommen die STWEG-Punkte dazu. */
export function verkaufUnterlagen(stockwerk: boolean): ChecklistItem[] {
  return [
    { key: "Grundbuchauszug", label: "Grundbuchauszug", hint: "nicht älter als 3 Monate, wir können ihn auch bestellen" },
    { key: "Pläne", label: "Grundrisse und Pläne", hint: "Grundrisse, Schnitte, Situationsplan" },
    { key: "Gebäudeversicherung", label: "Police der Gebäudeversicherung", hint: "mit Versicherungswert" },
    { key: "Nebenkosten", label: "Nebenkosten", hint: "Abrechnungen der letzten 1 bis 2 Jahre" },
    { key: "Renovationen", label: "Renovationen und Unterhalt", hint: "Liste oder Rechnungen der letzten 10 Jahre" },
    { key: "Energie", label: "Heizung und Energie", hint: "Heizungsart, GEAK falls vorhanden" },
    ...(stockwerk
      ? [
          { key: "STWEG-Reglement", label: "Reglement der Stockwerkeigentümer" },
          { key: "STWEG-Protokolle", label: "Protokolle der letzten Versammlungen", hint: "die letzten 2 bis 3" },
          { key: "Erneuerungsfonds", label: "Stand Erneuerungsfonds", hint: "aktuelle Jahresrechnung" },
        ]
      : [{ key: "Katasterplan", label: "Katasterplan", hint: "falls vorhanden" }]),
  ];
}

