// Masterplan im CRM: Phasen, Kennzahlen und die Startaufgaben aus dem
// Strategie-Review (90-Tage-Plan ab Januar 2027). Alles ist im CRM anpassbar.

export type MasterplanItem = {
  id: string;
  art: "aufgabe" | "kennzahl";
  phase: string;
  titel: string;
  details: string | null;
  verantwortlich: string | null;
  faellig: string | null;
  status: "offen" | "laeuft" | "erledigt";
  fortschritt: number;
  kennzahl: string | null;
  zielwert: number | null;
  sort: number;
};

export const PHASEN = [
  { name: "Fundament", zeit: "Woche 1 bis 2", ziel: "Preis, Rollen und Sicherheit stehen" },
  { name: "Sichtbar werden", zeit: "Woche 3 bis 6", ziel: "3 Objekte online, 20 Bewertungstermine" },
  { name: "Abschliessen", zeit: "Woche 7 bis 13", ziel: "10 Mandate, erste Reservation" },
  { name: "Sicherheit und Backup", zeit: "laufend", ziel: "Daten doppelt gesichert, 2-Faktor-Login für alle" },
  { name: "Lernen", zeit: "laufend", ziel: "Kim und Ruedi sattelfest in den Kundengesprächen" },
  { name: "Wachstum", zeit: "ab Woche 13", ziel: "Zug als Tor nach Zürich" },
] as const;

/** Kennzahlen, die das CRM selbst zählt. */
export const KENNZAHLEN = [
  { key: "mandate", label: "Mandate", hinweis: "Objekte im CRM" },
  { key: "online", label: "Objekte online", hinweis: "aktiv oder reserviert" },
  { key: "verkauft", label: "Reserviert oder verkauft", hinweis: "Objekte" },
  { key: "bewertungen", label: "Bewertungstermine", hinweis: "Erstgespräche im Kalender" },
  { key: "kaeufer", label: "Käuferkartei", hinweis: "Kunden mit Ziel Kaufen" },
  { key: "leads", label: "Leads", hinweis: "alle Anfragen" },
] as const;

export type KennzahlKey = (typeof KENNZAHLEN)[number]["key"];

type Start = Omit<MasterplanItem, "id" | "sort" | "status" | "fortschritt" | "details" | "kennzahl" | "zielwert" | "verantwortlich" | "art"> & {
  details?: string;
};

const A = (phase: string, titel: string, faellig: string | null, details?: string): Start => ({ phase, titel, faellig, details });

export const START_AUFGABEN: Start[] = [
  A("Fundament", "Preis und Mindesthonorar festlegen", "2027-01-08", "0.95 %, mindestens CHF X, alles inklusive; «ab» streichen"),
  A("Fundament", "Rollen festlegen: Basel, Zug/Zürich, Marketing, Technik", "2027-01-08", "Je eine verantwortliche Person und eine Stellvertretung"),
  A("Fundament", "Rechtstermin beim Anwalt", "2027-01-15", "Mandatsvorlage, Werbeaussagen (UWG), Reservation, Rollen NoviDom und HypoCasa, Berufshaftpflicht"),
  A("Fundament", "Festnetz und WhatsApp Business einrichten", "2027-01-15", "Nummer auf Website und Türhänger"),
  A("Fundament", "Google-Unternehmensprofil Basel und Zug", "2027-01-15"),
  A("Fundament", "Teamfotos machen", "2027-01-15"),
  A("Fundament", "Fotos und 3D-Rundgang Rheinfelden", "2027-01-10"),
  A("Sichtbar werden", "3 Objekte online", "2027-01-29"),
  A("Sichtbar werden", "Social-Media-Rhythmus starten", "2027-01-29", "Montag Wissens-Reel, Mittwoch Karussell, Freitag Objekt oder Partner"),
  A("Sichtbar werden", "Werbung für die Käuferkartei", "2027-02-05", "«Neue Objekte zuerst sehen» in Basel und Zug"),
  A("Sichtbar werden", "Türhänger in 2 bis 3 Quartieren verteilen", "2027-02-12"),
  A("Sichtbar werden", "20 Bewertungstermine", "2027-02-12"),
  A("Abschliessen", "Verhandlungen und erste Reservation", "2027-03-12"),
  A("Abschliessen", "Erste Beurkundung vorbereiten", "2027-03-26"),
  A("Abschliessen", "10 Mandate insgesamt", "2027-04-02"),
  A("Abschliessen", "Google-Bewertungen und erste Fallstudie", "2027-04-02"),
  A("Abschliessen", "Bilanz ziehen und die nächsten 90 Tage planen", "2027-04-02"),
  A("Sicherheit und Backup", "2-Faktor-Login für alle im Team einrichten", "2027-01-08", "Admin → Sicherheit, Authenticator-App aufs Handy"),
  A("Sicherheit und Backup", "Passwort-Manager für alle", "2027-01-15"),
  A("Sicherheit und Backup", "Secrets für das Wochen-Backup in GitHub setzen", "2027-01-15", "SUPABASE_DB_URL, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, BACKUP_PASSPHRASE"),
  A("Sicherheit und Backup", "Supabase-Plan und Datenstandort prüfen", "2027-01-15", "Pro-Plan mit täglichen Backups, Region Europa"),
  A("Sicherheit und Backup", "Wiederherstellung testen", "2027-03-31", "Einmal pro Quartal ein Backup probeweise zurückspielen"),
  A("Sicherheit und Backup", "Notfallplan bei Datenleck festhalten", "2027-01-29", "Wer ruft wen an, was wird gesperrt, Meldung an den EDÖB"),
  A("Lernen", "Lernguide Woche 1 bis 8 (Kim und Ruedi)", "2027-02-26", "Immobilien 1x1, mit Jana bei den laufenden Objekten mitlaufen"),
  A("Lernen", "Sachbearbeiter-Kurs Immobilienvermarktung anmelden", "2027-03-31", "SVIT School, Termine prüfen"),
  A("Wachstum", "Netzwerk Zug und Zürich aufbauen", null, "Treuhänder, Anwälte, Notare, Hausverwaltungen"),
  A("Wachstum", "Architekt als Bau-Partner gewinnen", null),
];

export const START_KENNZAHLEN: { kennzahl: KennzahlKey; titel: string; zielwert: number }[] = [
  { kennzahl: "mandate", titel: "Mandate", zielwert: 10 },
  { kennzahl: "online", titel: "Objekte online", zielwert: 3 },
  { kennzahl: "verkauft", titel: "Reserviert oder verkauft", zielwert: 1 },
  { kennzahl: "bewertungen", titel: "Bewertungstermine", zielwert: 20 },
  { kennzahl: "kaeufer", titel: "Käuferkartei", zielwert: 100 },
  { kennzahl: "leads", titel: "Leads", zielwert: 50 },
];
