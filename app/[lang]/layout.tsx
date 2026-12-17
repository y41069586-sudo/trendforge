import { getLanguage } from "@/lib/server-language";
import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { GeistMonoLazy as GeistMono } from "@/lib/fonts";
import { Providers } from "@/components/providers/Providers";
import "../globals.css";

/** One family for everything: Archivo at normal width for text, expanded (font-stretch) for headlines and numbers. */
const archivo = Archivo({ subsets: ["latin"], variable: "--font-archivo", display: "swap", axes: ["wdth"] });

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
    <html lang={locale} className={`${archivo.variable} ${GeistMono.variable} antialiased`}>
      <body className="min-h-dvh bg-bg text-fg">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

export function generateStaticParams() {
  return [{ lang: "en" }, { lang: "de" }];
}
