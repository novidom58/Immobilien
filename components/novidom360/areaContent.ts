import type { AreaId } from "./areas";

/**
 * Verantwortliche Person pro Bereich. Foto als Datei unter public/team/
 * ablegen (z.B. public/team/kim.jpg) und hier als "/team/kim.jpg" eintragen.
 * Solange name leer ist, zeigt die Seite einen neutralen Team-Kontakt.
 */
export type AreaContact = {
  name: string;
  role: string;
  photo?: string;
  /** Kürzel im Bildfeld, solange kein Foto da ist (sonst die Initialen) */
  monogram?: string;
  phone?: string;
  email?: string;
};

export const AREA_CONTACTS: Record<AreaId, AreaContact> = {
  kv: { name: "", role: "Verkauf", email: "verkaufen@novidom-immo.ch" },
  kauf: { name: "", role: "Kauf", email: "verkaufen@novidom-immo.ch" },
  fin: { name: "", role: "Finanzierung", email: "verkaufen@novidom-immo.ch" },
  umbau: { name: "", role: "Umbau & Renovation", email: "verkaufen@novidom-immo.ch" },
  // Versicherungen schliessen Kunden über den Partner HypoCasa ab
  vers: { name: "HypoCasa", role: "Versicherung · Partner", monogram: "HC", phone: "+41 61 543 29 53", email: "anfrage@hypocasa.ch" },
};

export type AreaContent = {
  headline: string;
  accent: string;
  intro: string;
  image: string;
  benefits: { title: string; text: string }[];
  faq: { q: string; a: string }[];
  cta: string;
  /** Kurze Vertrauenspunkte unter den Buttons */
  badges?: string[];
  /** Bereichsseite im Look unseres Partners (Finanzieren und Versichern laufen über HypoCasa) */
  theme?: "hypocasa";
  /** Abschluss-Formular am Seitenende */
  closing: { title: string; text: string };
};

export const AREA_CONTENT: Record<AreaId, AreaContent> = {
  kv: {
    headline: "Ihre Immobilie verkaufen.",
    accent: "Mit Bankwissen, persönlich begleitet.",
    intro:
      "Von der bankanerkannten Bewertung über die Vermarktung bis zum Notartermin: ein persönlicher Ansprechpartner, ein klarer Ablauf und eine faire Provision ab 0.95 %.",
    image: "/images/novidom-holzhaus.webp",
    benefits: [
      { title: "Bankanerkannte Bewertung", text: "Marktwert nach IAZI- und WUP-Modell, abgeglichen mit aktuellen Transaktionspreisen in Ihrer Region." },
      { title: "Vermarktung, die auffällt", text: "Profi-Fotos, 360°-Rundgang, Grundrisse, eigene Objektseite und die passenden Portale." },
      { title: "Geprüfte Käufer", text: "Interessenten werden vor der Besichtigung auf ihre Finanzierbarkeit geprüft. Kein Zeitverlust." },
      { title: "Fair bezahlt", text: "Provision ab 0.95 %, nur im Erfolgsfall. Kein Verkauf, keine Kosten." },
    ],
    faq: [
      { q: "Wie lange dauert ein Verkauf?", a: "Je nach Objekt und Lage meist zwei bis sechs Monate. Mit einer realistischen Bewertung und guter Vermarktung oft schneller." },
      { q: "Muss ich bei Besichtigungen dabei sein?", a: "Nein. Wir führen die Besichtigungen durch und berichten Ihnen danach persönlich." },
      { q: "Sehe ich, wo mein Verkauf steht?", a: "Ja. Im Kundenportal sehen Sie jederzeit den aktuellen Schritt, Anfragen und Besichtigungen." },
    ],
    cta: "Gratis-Bewertung anfragen",
    closing: { title: "Starten wir Ihren Verkauf.", text: "Ein persönliches Bewertungsgespräch mit unserem Team, unverbindlich und kostenlos." },
  },
  kauf: {
    headline: "Ihr neues Zuhause finden.",
    accent: "Und wissen, was drinliegt.",
    intro:
      "Passende Objekte oft vor den Portalen sehen, die eigene Kaufkraft vorab kennen und bei der Besichtigung schon wissen, ob die Finanzierung steht.",
    image: "/images/novidom-holzhaus.webp",
    benefits: [],
    faq: [
      { q: "Was kostet mich das Kundenkonto?", a: "Nichts. Das Konto ist kostenlos und jederzeit löschbar." },
      { q: "Muss ich auch über NoviDom finanzieren?", a: "Nein. Wir prüfen auf Wunsch Ihre Kaufkraft. Wo Sie finanzieren, entscheiden Sie." },
    ],
    cta: "Suchprofil anlegen",
    closing: { title: "Sagen Sie uns, was Sie suchen.", text: "Wir melden uns, sobald ein passendes Objekt kommt, oft bevor es auf den Portalen erscheint." },
  },
  fin: {
    headline: "Ihre beste Hypothek.",
    accent: "Persönlich.",
    intro:
      "Dank dem unabhängigen Vergleich von über 50 Banken, Versicherungen und Pensionskassen findet unser Partner HypoCasa für Sie die beste Lösung. Von der ersten Anfrage bis zum Notartermin. Persönlich, neutral und kostenlos.",
    theme: "hypocasa",
    image: "/images/novidom-holzhaus.webp",
    benefits: [
      { title: "Viele Anbieter, ein Vergleich", text: "Statt bei jeder Bank einzeln anzufragen, holen wir die Offerten für Sie ein und vergleichen sie verständlich." },
      { title: "Tragbarkeit vorab geprüft", text: "Sie wissen vor der Besichtigung, was realistisch ist. Das stärkt Ihre Position beim Kauf." },
      { title: "Verlängerung im Blick", text: "Läuft Ihre Hypothek aus, melden wir uns rechtzeitig und prüfen bessere Konditionen." },
      { title: "Finanzierung für den Umbau", text: "Renovation oder energetische Sanierung? Wir klären, wie sich der Umbau finanzieren lässt." },
    ],
    faq: [
      { q: "Wie viel Eigenkapital brauche ich?", a: "In der Regel mindestens 20 % des Kaufpreises. Davon müssen mindestens 10 % aus «harten» Eigenmitteln stammen, also nicht aus der Pensionskasse." },
      { q: "Wie wird die Tragbarkeit berechnet?", a: "Banken rechnen mit einem kalkulatorischen Zins von rund 5 % plus Nebenkosten und Amortisation. Diese Kosten sollten höchstens etwa einen Drittel des Bruttoeinkommens ausmachen." },
      { q: "Welche Unterlagen braucht es?", a: "Lohnausweis, Steuererklärung, Betreibungsauszug, Pensionskassenausweis, Nachweis der Eigenmittel und die Objektunterlagen. Wir sagen Ihnen genau, was fehlt." },
      { q: "Was bedeutet die Finanzierungsbestätigung innert 24 Stunden?", a: "Nach dem Erstgespräch und mit den nötigen Unterlagen erhalten Sie innert eines Werktages eine verbindliche Finanzierungsbestätigung. So können Sie sofort ein Angebot machen." },
      { q: "Was kostet die Beratung?", a: "Die Beratung ist für Sie kostenlos. HypoCasa wird von Banken und Versicherungen entschädigt, wenn erfolgreich vermittelt wird. Kein Abschluss, keine Kosten." },
      { q: "Was ist der SARON-Alarm?", a: "Ein kostenloser Service von HypoCasa: Sie legen eine Zinsgrenze fest, zum Beispiel für eine Festhypothek über 10 Jahre. Wird sie erreicht, erhalten Sie eine Meldung per E-Mail und aufs Handy." },
      { q: "Helfen Sie auch bei Pensionskasse und 3. Säule?", a: "Ja. PK-Vorbezug oder Verpfändung, 3a-Optimierung und die steuerliche Planung koordinieren wir von Anfang an mit." },
    ],
    cta: "Kostenlose Beratung anfragen",
    closing: { title: "Klären wir Ihre Finanzierung.", text: "Ein kurzes Gespräch genügt für eine erste Einschätzung, unverbindlich und kostenlos." },
  },
  umbau: {
    headline: "Umbauen mit Plan.",
    accent: "Ein Ansprechpartner statt fünf Firmen.",
    intro:
      "Ob Küche, Bad, Dachausbau oder energetische Sanierung: Wir koordinieren geprüfte Fachpartner, behalten Budget und Termine im Blick und denken an den Wert Ihrer Immobilie.",
    image: "/images/novidom-holzhaus.webp",
    benefits: [
      { title: "Analyse vor Ort", text: "Wir schauen uns Ihr Zuhause an und zeigen, welche Massnahmen sich lohnen und welche nicht." },
      { title: "Geprüfte Fachpartner", text: "Handwerker und Planer aus unserem Netzwerk, mit vergleichbaren Offerten statt Überraschungen." },
      { title: "Wertsteigerung im Blick", text: "Wir wissen aus dem Verkauf, welche Umbauten sich später im Preis auszahlen." },
      { title: "Finanzierung inklusive", text: "Aufstockung der Hypothek oder Förderbeiträge für energetische Sanierungen klären wir gleich mit." },
    ],
    faq: [
      { q: "Lohnt sich ein Umbau vor dem Verkauf?", a: "Manchmal. Kleine Auffrischungen bringen oft mehr als grosse Umbauten. Wir rechnen es Ihnen vorher ehrlich durch." },
      { q: "Wer haftet für die Arbeiten?", a: "Die ausführenden Fachpartner. Wir koordinieren und achten auf saubere Offerten und Abnahmen." },
      { q: "Gibt es Förderbeiträge?", a: "Für energetische Sanierungen oft ja, je nach Kanton und Massnahme. Wichtig: Das Gesuch muss vor Baubeginn eingereicht werden. Wir prüfen das im Rahmen der Planung." },
      { q: "Brauche ich eine Baubewilligung?", a: "Für Arbeiten im Innern oft nicht, für Fassade, Dach, Fenster mit anderem Aussehen oder eine Wärmepumpe im Aussenbereich meist schon. Wir klären das mit der Gemeinde." },
      { q: "Kann ich während des Umbaus wohnen bleiben?", a: "Bei Küche oder Bad meist ja, mit ein paar Tagen Einschränkung. Bei grösseren Sanierungen planen wir die Etappen so, dass es möglichst angenehm bleibt." },
      { q: "Kann ich den Umbau über die Hypothek finanzieren?", a: "Oft ja. Wertvermehrende Investitionen lassen sich in vielen Fällen über eine Aufstockung finanzieren. Wir prüfen die Tragbarkeit mit unserem Partner HypoCasa." },
    ],
    cta: "Umbau-Beratung anfragen",
    closing: { title: "Planen wir Ihren Umbau.", text: "Erzählen Sie uns, was Sie vorhaben. Wir melden uns mit einer ersten Einschätzung." },
  },
  vers: {
    headline: "Rundum abgesichert.",
    accent: "Passend zu Ihrem Zuhause.",
    intro:
      "Beim Kauf, beim Umbau und im Besitz entstehen neue Risiken. Wir prüfen, was Ihr Zuhause wirklich braucht. Abgeschlossen wird über unseren Partner HypoCasa, mit Vergleich über viele Versicherer. Ohne Standardpaket.",
    theme: "hypocasa",
    image: "/images/novidom-holzhaus.webp",
    benefits: [
      { title: "Gebäude & Naturgefahren", text: "Je nach Kanton über die Gebäudeversicherung geregelt. Wir zeigen, wo Lücken bestehen." },
      { title: "Hausrat & Haftpflicht", text: "Neu bewertet beim Umzug, damit die Versicherungssumme zum neuen Zuhause passt." },
      { title: "Bauzeit absichern", text: "Bauherrenhaftpflicht und Bauwesenversicherung beim Umbau, damit nichts an Ihnen hängen bleibt." },
      { title: "Rechtsschutz", text: "Für Streitigkeiten mit Nachbarn, dem Vermieter oder rund um den Kaufvertrag." },
    ],
    faq: [
      { q: "Wann sollte ich meine Versicherungen prüfen?", a: "Beim Kauf, vor einem Umbau und bei jedem grösseren Lebensereignis. Spätestens alle paar Jahre lohnt sich ein Check." },
      { q: "Kostet die Beratung etwas?", a: "Die Erstberatung ist für Sie kostenlos und unverbindlich." },
      { q: "Muss ich meine bestehenden Policen kündigen?", a: "Nein. Wir prüfen zuerst, was Sie haben, und empfehlen nur Änderungen, die sich lohnen." },
      { q: "Was passiert mit der Gebäudeversicherung beim Kauf?", a: "Sie geht mit dem Eigentum auf Sie über. Zusatzdeckungen wie Gebäudewasser oder Glas laufen beim Verkäufer und müssen neu abgeschlossen werden." },
      { q: "Was ist Unterversicherung?", a: "Ist die Versicherungssumme zu tief, zahlt die Versicherung im Schadenfall nur anteilig. Nach Umzug oder Umbau sollten Sie die Summen deshalb anpassen." },
      { q: "Braucht es eine Lebensversicherung für die Hypothek?", a: "Nicht zwingend, aber sie schützt Ihre Familie, wenn ein Einkommen wegfällt und die Hypothek sonst nicht mehr tragbar wäre." },
    ],
    cta: "Versicherung besprechen",
    closing: { title: "Sichern wir Ihr Zuhause ab.", text: "Wir prüfen Ihre bestehenden Policen und zeigen, wo Lücken sind, unverbindlich und kostenlos." },
  },
};
