export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

const nf = new Intl.NumberFormat("de-DE");
export const formatNumber = (n: number) => nf.format(Math.round(n));

const compact = new Intl.NumberFormat("de-DE", { notation: "compact", maximumFractionDigits: 1 });
export const formatCompact = (n: number) => compact.format(n);

export function formatPercent(ratio: number, digits = 0) {
  const v = ratio * 100;
  // Narrow no-break space before % (DIN 5008), typographic minus.
  return `${v >= 0 ? "+" : "\u2212"}${Math.abs(v).toFixed(digits).replace(".", ",")}\u202F%`;
}

/** "49 €", or with cents when there are any: "41,65 €". */
export function formatEuro(n: number) {
  const digits = Number.isInteger(n) ? 0 : 2;
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
}

/** Seconds → "m:ss" */
export function formatTimer(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("de-DE", { day: "2-digit", month: "short", timeZone: "UTC" }).format(new Date(iso));
}

/** Deterministic PRNG so mock data is identical on server and client. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** "13. Dez., 07:14 Uhr" in German time (fixed zone so SSR and client agree). */
export function formatStand(iso: string) {
  const d = new Date(iso);
  const day = new Intl.DateTimeFormat("de-DE", { day: "numeric", month: "short", timeZone: "Europe/Berlin" }).format(d);
  const time = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" }).format(d);
  return `${day}, ${time} Uhr`;
}

/** Compact German number: 1,2 Mio., 45,8 Mrd., 12.345 */
export function formatShort(n: number) {
  if (n >= 1e9) return `${(n / 1e9).toFixed(1).replace(".", ",")} Mrd.`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace(".", ",")} Mio.`;
  return formatNumber(n);
}

/** "Nov. 2026" */
export function formatMonthYear(iso: string) {
  return new Intl.DateTimeFormat("de-DE", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
}
