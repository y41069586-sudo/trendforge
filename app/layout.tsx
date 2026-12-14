import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { Montserrat } from "next/font/google";
import { GeistMonoLazy as GeistMono } from "@/lib/fonts";
import { Providers } from "@/components/providers/Providers";
import "./globals.css";

/** Display face for headlines and big numbers (Gaming-Look, Owner-Mockup). */
const display = Montserrat({ subsets: ["latin"], variable: "--font-montserrat", display: "swap", weight: ["600", "700", "800", "900"] });

export const metadata: Metadata = {
  metadataBase: new URL("https://risebrick.com"),
  title: {
    default: "Risebrick – Vom Trend zum Spiel in Minuten",
    template: "%s · Risebrick",
  },
  description:
    "Risebrick erkennt steigende Mechaniken in den Roblox-Charts, generiert daraus ein spielbares Spiel mit deinem Theme und veröffentlicht es direkt in dein Universe. Für Entwickler ab 18.",
};

export const viewport: Viewport = {
  themeColor: "#0a0b0d",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="de" className={`${GeistSans.variable} ${GeistMono.variable} ${display.variable} antialiased`}>
      <body className="min-h-dvh bg-bg text-fg">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
