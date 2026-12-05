// Echte Wohnkosten von Eigentum.
// Alles Richtwerte für die Beratung, keine Offerte. Steuern (Eigenmietwert,
// Abzüge) sind bewusst nicht eingerechnet.

export const DEFAULT_RATE = 0.015; // aktueller Mischzins (Annahme)
export const MAINTENANCE = 0.01; // Unterhalt und Nebenkosten pro Jahr, vom Kaufpreis
const FIRST_MORTGAGE = 2 / 3;
const AMORT_YEARS = 15;

export function monthlyOwnerCost(price: number, equityShare: number, rate = DEFAULT_RATE) {
  const mortgage = Math.max(0, price * (1 - equityShare));
  const interest = (mortgage * rate) / 12;
  const amortisation = Math.max(0, mortgage - price * FIRST_MORTGAGE) / AMORT_YEARS / 12;
  const maintenance = (price * MAINTENANCE) / 12;
  return { mortgage, interest, amortisation, maintenance, total: interest + amortisation + maintenance };
}

export function chf(value: number) {
  const sign = value < 0 ? "−" : "";
  return `${sign}CHF ${Math.round(Math.abs(value)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, "'")}`;
}
