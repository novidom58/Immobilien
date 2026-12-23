/**
 * Feste Partner von NoviDom auf der Startseite (Abschnitt «Unsere Partner»).
 *
 * Bau-Partner: Namen hier eintragen, sobald sie bestätigt sind. Solange
 * `name` leer ist, zeigt die Webseite nur das Fachgebiet und «Partnerbetrieb
 * aus der Region», ohne erfundene Angaben.
 */
export type BauPartner = {
  /** Fachgebiet, z.B. «Sanitär und Pool» */
  fach: string;
  /** Name der Person oder Firma, leer lassen bis bestätigt */
  name: string;
  /** Kurzer Satz auf der Karte */
  text?: string;
  /** Optional: Ort, z.B. «Allschwil» */
  ort?: string;
  /** Optional: Webseite mit https:// */
  web?: string;
  /** Langjähriger Partner: kleines Abzeichen auf der Karte */
  langjaehrig?: boolean;
};

export const BAU_PARTNER: BauPartner[] = [
  {
    fach: "Sanitär und Pool",
    name: "Muchenberger AG",
    text: "Unser langjähriger, vertrauensvoller Partner für alles rund um Sanitär und Pool.",
    web: "https://muchenberger.ch/",
    langjaehrig: true,
  },
  {
    fach: "Malerarbeiten",
    name: "Malergeschäft Ravalli",
    ort: "Allschwil",
    text: "Das Malergeschäft aus Allschwil für Ihre Malerarbeiten.",
  },
  { fach: "Architektur", name: "" },
];

export const BAU_KOORDINATOR = {
  name: "Nicolaj Saric",
  rolle: "Leiter Bauabteilung, koordiniert Ihr Projekt",
};
