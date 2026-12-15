import type { Metadata } from "next";
import { LegalPage, OwnerAddress, OwnerEmail, Section } from "@/components/legal/LegalText";
import { legal } from "@/lib/legal";

export const metadata: Metadata = { title: "Impressum", alternates: { canonical: "/impressum" } };

export default function ImpressumPage() {
  return (
    <LegalPage title="Impressum">
      <Section title="Angaben gemäß § 5 DDG">
        <OwnerAddress />
      </Section>

      <Section title="Kontakt">
        <p>
          E-Mail: <OwnerEmail />
          {legal.phone && (
            <>
              <br />
              Telefon: {legal.phone}
            </>
          )}
        </p>
      </Section>

      {(legal.vatId || legal.register) && (
        <Section title="Register und Steuern">
          <p>
            {legal.register && <>Registereintrag: {legal.register}</>}
            {legal.register && legal.vatId && <br />}
            {legal.vatId && <>Umsatzsteuer-Identifikationsnummer gemäß § 27a UStG: {legal.vatId}</>}
          </p>
        </Section>
      )}

      <Section title="Verantwortlich für den Inhalt nach § 18 Abs. 2 MStV">
        <OwnerAddress />
      </Section>

      <Section title="Verbraucherstreitbeilegung">
        <p>
          Wir sind nicht bereit und nicht verpflichtet, an Streitbeilegungsverfahren vor einer
          Verbraucherschlichtungsstelle teilzunehmen.
        </p>
      </Section>

      <Section title="Haftung für Inhalte und Links">
        <p>
          Wir erstellen die Inhalte dieser Seite mit Sorgfalt, können für Richtigkeit, Vollständigkeit und Aktualität
          aber keine Gewähr übernehmen. Für eigene Inhalte sind wir nach den allgemeinen Gesetzen verantwortlich.
        </p>
        <p>
          Diese Seite verlinkt auf Seiten Dritter, etwa auf Spiele bei Roblox. Für deren Inhalte sind allein die
          jeweiligen Anbieter verantwortlich. Erfahren wir von Rechtsverstößen, entfernen wir den Link umgehend.
        </p>
      </Section>

      <Section title="Marken und Bilder">
        <p>
          Risebrick ist ein unabhängiges Werkzeug und steht in keiner Verbindung zur Roblox Corporation. Roblox ist eine
          Marke der Roblox Corporation.
        </p>
        <p>
          Icons und Vorschaubilder von Roblox-Spielen gehören deren Erstellern. Wir zeigen sie nur als Verweis auf das
          jeweilige Spiel und verlinken auf seine Seite. Bilder, die als Illustration markiert sind, zeigen keine echten
          Spiele.
        </p>
      </Section>
    </LegalPage>
  );
}
