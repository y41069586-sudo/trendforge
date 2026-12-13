import localFont from "next/font/local";

/**
 * Geist Mono without preload: it only appears below the fold (code, logs),
 * so it must not compete with the hero image and Geist Sans for bandwidth.
 */
export const GeistMonoLazy = localFont({
  src: "../node_modules/geist/dist/fonts/geist-mono/GeistMono-Variable.woff2",
  variable: "--font-geist-mono",
  preload: false,
  display: "swap",
  adjustFontFallback: false,
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"],
  weight: "100 900",
});
