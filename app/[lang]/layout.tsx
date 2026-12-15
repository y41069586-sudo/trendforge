import { getLanguage } from "@/lib/server-language";
import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import { Montserrat } from "next/font/google";
import { GeistMonoLazy as GeistMono } from "@/lib/fonts";
import { Providers } from "@/components/providers/Providers";
import "../globals.css";

/** Display face for headlines and big numbers (Gaming-Look, Owner-Mockup). */
const display = Montserrat({ subsets: ["latin"], variable: "--font-montserrat", display: "swap", weight: ["600", "700", "800", "900"] });

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return {
    metadataBase: new URL("https://risebrick.com"),
    title: {
      default: (de ? "Risebrick – Vom Trend zum Spiel in Minuten" : "Risebrick – From trend to game in minutes"),
      template: "%s · Risebrick",
    },
    description:
      (de ? "Risebrick erkennt steigende Mechaniken in den Roblox-Charts, generiert daraus ein spielbares Spiel mit deinem Theme und veröffentlicht es direkt in dein Universe. Für Entwickler ab 18." : "Risebrick spots rising mechanics on the Roblox charts, builds a playable game with your theme and publishes it to your universe. For developers aged 18 and up."),
  };
}

export const viewport: Viewport = {
  themeColor: "#0a0b0d",
  colorScheme: "dark",
};

export default async function RootLayout({ children }: LayoutProps<"/[lang]">) {
  const locale = await getLanguage();
  return (
    <html lang={locale} className={`${GeistSans.variable} ${GeistMono.variable} ${display.variable} antialiased`}>
      <body className="min-h-dvh bg-bg text-fg">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

export function generateStaticParams() {
  return [{ lang: "en" }, { lang: "de" }];
}
