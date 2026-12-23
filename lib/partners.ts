/**
 * Feste Partner von NoviDom auf der Startseite (Abschnitt «Unsere Partner»).
 *
 * Bau-Partner: Namen hier eintragen, sobald sie bestätigt sind. Solange
 * `name` leer ist, zeigt die Webseite nur das Fachgebiet und «Partnerbetrieb
 * aus der Region», ohne erfundene Angaben.
 */
export type BauPartner = {
  /** Fachgebiet, z.B. «Architektur» */
  fach: string;
  /** Name der Person oder Firma, leer lassen bis bestätigt */
  name: string;
  /** Optional: Ort, z.B. «Basel» */
  ort?: string;
  /** Optional: Webseite mit https:// */
  web?: string;
};

export const BAU_PARTNER: BauPartner[] = [
  { fach: "Architektur", name: "" },
  { fach: "Sanitär", name: "" },
];

export const BAU_KOORDINATOR = {
  name: "Nicolaj Saric",
  rolle: "Leiter Bauabteilung, koordiniert Ihr Projekt",
};
