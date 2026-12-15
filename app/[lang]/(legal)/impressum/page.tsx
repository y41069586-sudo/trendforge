import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { LegalPage, OwnerAddress, OwnerEmail, Section } from "@/components/legal/LegalText";
import { legal } from "@/lib/legal";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return { title: (de ? "Impressum" : "Legal notice"), alternates: { canonical: (de ? "/de/impressum" : "/en/impressum") } };
}

export default async function ImpressumPage() {
  const locale = await getLanguage();
  const de = locale === "de";
  return (
    <LegalPage title={de ? "Impressum" : "Legal notice"}>
      <Section title={de ? "Angaben gemäß § 5 DDG" : "Information under Section 5 DDG"}>
        <OwnerAddress />
      </Section>

      <Section title={de ? "Kontakt" : "Contact"}>
        <p>
          {de ? "E-Mail:" : "Email"} <OwnerEmail />
          {legal.phone && (
            <>
              <br />
              {de ? "Telefon:" : "Phone"} {legal.phone}
            </>
          )}
        </p>
      </Section>

      {(legal.vatId || legal.register) && (
        <Section title={de ? "Register und Steuern" : "Registration and taxes"}>
          <p>
            {legal.register && <>{de ? "Registereintrag:" : "Register entry"} {legal.register}</>}
            {legal.register && legal.vatId && <br />}
            {legal.vatId && <>{de ? "Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG:" : "VAT identification number under Section 27a UStG"} {legal.vatId}</>}
          </p>
        </Section>
      )}

      <Section title={de ? "Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV" : "Responsible for content under Section 18(2) MStV"}>
        <OwnerAddress />
      </Section>

      <Section title={de ? "Verbraucherstreitbeilegung" : "Consumer dispute resolution"}>
        <p>
          {de ? "Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen." : "We are neither willing nor required to participate in dispute resolution proceedings before a consumer arbitration board."}
        </p>
      </Section>

      <Section title={de ? "Haftung für Inhalte und Links" : "Liability for content and links"}>
        <p>
          {de ? "Wir erstellen die Inhalte dieser Seite mit Sorgfalt, können für Richtigkeit, Vollständigkeit und Aktualität aber keine Gewähr übernehmen. Für eigene Inhalte sind wir nach den allgemeinen Gesetzen verantwortlich." : "We prepare this site with care but cannot guarantee that all content is accurate, complete or current. We are responsible for our own content under applicable law."}
        </p>
        <p>
          {de ? "Diese Seite verlinkt auf Seiten Dritter, etwa auf Spiele bei Roblox. Für deren Inhalte sind allein die jeweiligen Anbieter verantwortlich. Erfahren wir von Rechtsverstößen, entfernen wir den Link umgehend." : "This site links to third-party pages, including Roblox games. Their providers are solely responsible for their content. We remove links promptly if we learn of a violation."}
        </p>
      </Section>

      <Section title={de ? "Marken und Bilder" : "Trademarks and images"}>
        <p>
          {de ? "Risebrick ist ein unabhängiges Werkzeug und steht in keiner Verbindung zur Roblox Corporation. Roblox ist eine Marke der Roblox Corporation." : "Risebrick is an independent tool and is not affiliated with Roblox Corporation. Roblox is a trademark of Roblox Corporation."}
        </p>
        <p>
          {de ? "Icons und Vorschaubilder von Roblox-Spielen gehören deren Erstellern. Wir zeigen sie nur als Verweis auf das jeweilige Spiel und verlinken auf seine Seite. Bilder, die als Illustration markiert sind, zeigen keine echten Spiele." : "Roblox game icons and thumbnails belong to their creators. We show them only to identify each game and link to its page. Images marked as illustrations do not show real games."}
        </p>
      </Section>
    </LegalPage>
  );
}
