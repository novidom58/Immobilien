// Begrüssung nach Tageszeit (Schweizer Zeit), für Login und Kundenportal.

export function greetingFor(hour: number) {
  if (hour >= 5 && hour < 11) return "Guten Morgen";
  if (hour >= 11 && hour < 18) return "Guten Tag";
  return "Guten Abend";
}

/** Aktuelle Stunde in Zürich, unabhängig von der Zeitzone des Servers. */
export function zurichHour(date = new Date()) {
  const h = new Intl.DateTimeFormat("de-CH", { hour: "numeric", hourCycle: "h23", timeZone: "Europe/Zurich" }).format(date);
  return Number.parseInt(h, 10) || 0;
}
