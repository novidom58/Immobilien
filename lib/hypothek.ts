// Hypotheken-Cockpit: Tranchen, Kennzahlen und Marktvergleich. Reine Logik
// ohne Server- oder Browser-Abhängigkeit, damit Portal, öffentlicher Rechner
// und der monatliche Bericht dasselbe rechnen.

export type Tranche = {
  id: string;
  bank: string;
  art: "fest" | "saron";
  betrag: number;
  /** Zins in Prozent, z.B. 1.35 */
  zins: number;
  /** Ablauf (JJJJ-MM-TT); bei SARON das Ende des Rahmenvertrags, falls bekannt */
  ablauf: string | null;
  /** Amortisation pro Jahr in CHF (direkt oder indirekt über die Säule 3a) */
  amortisation: number;
};

export type HypothekenDaten = { tranchen: Tranche[]; bericht: boolean; bericht_at?: string | null };

export type Richtzins = { laufzeit: string; zins: number };

const MAX_TRANCHEN = 8;

/** Prüft Daten aus Formularen oder der Datenbank. */
export function sanitizeHypotheken(value: unknown): HypothekenDaten {
  const v = (value && typeof value === "object" ? value : {}) as Partial<HypothekenDaten>;
  const tranchen = (Array.isArray(v.tranchen) ? v.tranchen : [])
    .slice(0, MAX_TRANCHEN)
    .map((t, i) => {
      const r = (t ?? {}) as Partial<Tranche>;
      const betrag = Math.round(Number(r.betrag) || 0);
      const zins = Number(r.zins);
      const ablauf = typeof r.ablauf === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.ablauf) ? r.ablauf : null;
      return {
        id: String(r.id || `t${i + 1}`).slice(0, 20),
        bank: String(r.bank ?? "").trim().slice(0, 60),
        art: r.art === "saron" ? "saron" : "fest",
        betrag: betrag > 0 && betrag < 1e8 ? betrag : 0,
        zins: Number.isFinite(zins) && zins >= 0 && zins < 15 ? Math.round(zins * 1000) / 1000 : 0,
        ablauf,
        amortisation: Math.max(0, Math.min(1e6, Math.round(Number(r.amortisation) || 0))),
      } satisfies Tranche;
    })
    .filter((t) => t.betrag > 0);
  return { tranchen, bericht: v.bericht === true, bericht_at: typeof v.bericht_at === "string" ? v.bericht_at : null };
}

export function monateBis(datum: string | null, heute = new Date()) {
  if (!datum) return null;
  const d = new Date(`${datum}T00:00:00`);
  return Math.round((d.getTime() - heute.getTime()) / (30.44 * 86_400_000));
}

/** Kennzahlen über alle Tranchen. `wert` = Richtwert der Immobilie (Wertmonitor), falls bekannt. */
export function kennzahlen(tranchen: Tranche[], wert: number | null, heute = new Date()) {
  const total = tranchen.reduce((s, t) => s + t.betrag, 0);
  const zinsJahr = tranchen.reduce((s, t) => s + (t.betrag * t.zins) / 100, 0);
  const amortJahr = tranchen.reduce((s, t) => s + t.amortisation, 0);
  const avgZins = total > 0 ? (zinsJahr / total) * 100 : 0;
  const belehnung = wert && wert > 0 && total > 0 ? total / wert : null;
  const naechste = tranchen
    .filter((t) => t.ablauf)
    .map((t) => ({ t, monate: monateBis(t.ablauf, heute) ?? 999 }))
    .sort((a, b) => a.monate - b.monate)[0] ?? null;
  // Zweite Hypothek: der Teil über 2/3 des Werts muss in 15 Jahren (spätestens bis 65) weg
  const zweite = wert && total > wert * (2 / 3) ? Math.round(total - wert * (2 / 3)) : 0;
  return { total, zinsJahr, amortJahr, avgZins, belehnung, naechste, zweite };
}

/** Passender Richtzins bei einer Verlängerung: SARON bleibt SARON, fest wird mit 5 und 10 Jahren verglichen. */
export function marktvergleich(t: Tranche, zinsen: Richtzins[]) {
  const find = (l: string) => zinsen.find((z) => z.laufzeit === l)?.zins ?? null;
  const optionen = (t.art === "saron" ? [["saron", "SARON"]] : [["5", "5 Jahre fest"], ["10", "10 Jahre fest"]])
    .map(([l, label]) => ({ laufzeit: l, label, zins: find(l) }))
    .filter((o): o is { laufzeit: string; label: string; zins: number } => o.zins !== null)
    .map((o) => ({ ...o, differenzJahr: Math.round((t.betrag * (t.zins - o.zins)) / 100) }));
  return optionen;
}

const chf = (n: number) => `CHF ${Math.round(n).toLocaleString("de-CH").replace(/,/g, "'")}`;
const pct = (n: number) => `${n.toFixed(2)} %`;
const datum = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("de-CH", { day: "numeric", month: "long", year: "numeric" });

/** Text für den monatlichen Hypotheken-Bericht per Mail. */
export function berichtZeilen(daten: HypothekenDaten, zinsen: Richtzins[], wert: number | null, heute = new Date()) {
  const k = kennzahlen(daten.tranchen, wert, heute);
  const zeilen = [
    `Hypothek total: ${chf(k.total)} · Ø Zins ${pct(k.avgZins)}`,
    `Zinskosten: ${chf(k.zinsJahr)} pro Jahr (${chf(k.zinsJahr / 12)} pro Monat)`,
  ];
  if (k.amortJahr) zeilen.push(`Amortisation: ${chf(k.amortJahr)} pro Jahr`);
  if (k.belehnung !== null) zeilen.push(`Belehnung: ${Math.round(k.belehnung * 100)} % des Richtwerts`);
  zeilen.push("");
  for (const t of daten.tranchen) {
    const m = monateBis(t.ablauf, heute);
    zeilen.push(
      `${t.bank || "Tranche"} · ${t.art === "saron" ? "SARON" : "fest"} · ${chf(t.betrag)} zu ${pct(t.zins)}${t.ablauf ? ` · Ablauf ${datum(t.ablauf)}${m !== null && m >= 0 ? ` (in ${m} Monaten)` : ""}` : ""}`
    );
    for (const o of marktvergleich(t, zinsen)) {
      zeilen.push(
        `   Heute ${o.label}: ${pct(o.zins)}, ${o.differenzJahr > 0 ? `rund ${chf(o.differenzJahr)} pro Jahr günstiger` : o.differenzJahr < 0 ? `rund ${chf(-o.differenzJahr)} pro Jahr teurer` : "gleich teuer"}`
      );
    }
  }
  if (k.naechste && k.naechste.monate <= 18 && k.naechste.monate >= 0) {
    zeilen.push("", `Ihre nächste Tranche läuft in ${k.naechste.monate} Monaten aus. Jetzt ist ein guter Zeitpunkt für einen Vergleich.`);
  }
  return zeilen;
}
