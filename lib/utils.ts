import { localized } from "./language";

export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(" ");
}

/** Seconds → "m:ss" */
export function formatTimer(totalSeconds: number) {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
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

const formats = localized(de => {
  const locale = de ? "de-DE" : "en-US";
  const nf = new Intl.NumberFormat(locale);
  const formatNumber = (n: number) => nf.format(Math.round(n));

  const compact = new Intl.NumberFormat(locale, { notation: "compact", maximumFractionDigits: 1 });
  const formatCompact = (n: number) => compact.format(n);

  function formatPercent(ratio: number, digits = 0) {
    if (!de) return new Intl.NumberFormat(locale, { style: "percent", signDisplay: "always", minimumFractionDigits: digits }).format(ratio);
    const v = ratio * 100;
    // Narrow no-break space before % (DIN 5008), typographic minus.
    return `${v >= 0 ? "+" : "\u2212"}${Math.abs(v).toFixed(digits).replace(".", ",")}\u202F%`;
  }

  /** "49 €", or with cents when there are any: "41,65 €". */
  function formatEuro(n: number) {
    const digits = Number.isInteger(n) ? 0 : 2;
    return new Intl.NumberFormat(locale, { style: "currency", currency: "EUR", minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
  }

  function formatDate(iso: string) {
    return new Intl.DateTimeFormat(locale, { day: "2-digit", month: "short", timeZone: "UTC" }).format(new Date(iso));
  }

  /** "13. Dez., 07:14 Uhr" in German time (fixed zone so SSR and client agree). */
  function formatStand(iso: string) {
    if (!de) return new Intl.DateTimeFormat(locale, {day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Europe/Berlin", timeZoneName: "short"}).format(new Date(iso));
    const d = new Date(iso);
    const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "Europe/Berlin" }).format(d);
    const time = new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" }).format(d);
    return `${day}, ${time} Uhr`;
  }

  /** Compact German number: 1,2 Mio., 45,8 Mrd., 12.345 */
  function formatShort(n: number) {
    if (!de) return n >= 1e6 ? formatCompact(n) : formatNumber(n);
    if (n >= 1e9) return `${(n / 1e9).toFixed(1).replace(".", ",")} Mrd.`;
    if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace(".", ",")} Mio.`;
    return formatNumber(n);
  }

  /** "Nov. 2026" */
  function formatMonthYear(iso: string) {
    return new Intl.DateTimeFormat(locale, { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(iso));
  }
  return { formatNumber, formatCompact, formatEuro, formatPercent, formatStand, formatDate, formatMonthYear, formatShort };
});

export const formatNumber = { en: formats.en.formatNumber, de: formats.de.formatNumber };
export const formatCompact = { en: formats.en.formatCompact, de: formats.de.formatCompact };
export const formatEuro = { en: formats.en.formatEuro, de: formats.de.formatEuro };
export const formatPercent = { en: formats.en.formatPercent, de: formats.de.formatPercent };
export const formatStand = { en: formats.en.formatStand, de: formats.de.formatStand };
export const formatDate = { en: formats.en.formatDate, de: formats.de.formatDate };
export const formatMonthYear = { en: formats.en.formatMonthYear, de: formats.de.formatMonthYear };
export const formatShort = { en: formats.en.formatShort, de: formats.de.formatShort };
