const numberFormat = new Intl.NumberFormat("es-ES");

export function formatNumber(n: number): string {
  return numberFormat.format(n);
}

/** Puntos de un tipo para un jugador; "—" si la API no los trae. */
export function formatPoints(p: { cp: number | null; playPoints: number | null }, type: "championship" | "play"): string {
  const n = type === "championship" ? p.cp : p.playPoints;
  return n === null ? "—" : numberFormat.format(n);
}

/** Emoji de bandera a partir de un código ISO-2 (indicadores regionales). */
export function flagEmoji(iso2: string): string {
  if (!/^[A-Z]{2}$/.test(iso2)) return "🏳️";
  return String.fromCodePoint(...[...iso2].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

let regionNames: Intl.DisplayNames | null = null;

export function countryName(iso2: string): string {
  if (!iso2) return "Sin país";
  regionNames ??= new Intl.DisplayNames(["es"], { type: "region" });
  try {
    return regionNames.of(iso2) ?? iso2;
  } catch {
    return iso2;
  }
}

/** "21 de noviembre de 2026, 10:49" (hora de Madrid, igual en servidor y cliente). */
export function formatDate(iso: string): string | null {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return new Intl.DateTimeFormat("es-ES", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Europe/Madrid",
  }).format(d);
}
