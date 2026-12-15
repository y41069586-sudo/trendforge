import type { Metadata } from "next";
import { LegalPage, OwnerAddress, OwnerEmail, Section } from "@/components/legal/LegalText";

export const metadata: Metadata = { title: "Datenschutz", alternates: { canonical: "/datenschutz" } };

/*
 * Keep this in sync with what the site really does. Today: Netlify hosting,
 * waitlist mail via Resend (double opt-in), Roblox images loaded from the
 * Roblox CDN, one sessionStorage flag, no cookies, no analytics, fonts self-hosted.
 * Supabase, Stripe and Roblox OAuth need new sections when they go live.
 */
export default function DatenschutzPage() {
  return (
    <LegalPage title="Datenschutz">
      <Section title="Kurz gesagt">
        <p>
          Wir erheben so wenig Daten wie möglich. Es gibt keine Cookies, kein Tracking und keine Analyse-Tools. Daten
          von dir speichern wir nur, wenn du dich auf die Warteliste einträgst und das per Klick in der Mail bestätigst.
        </p>
      </Section>

      <Section title="Verantwortlich">
        <OwnerAddress />
        <p>
          E-Mail: <OwnerEmail />
        </p>
      </Section>

      <Section title="Hosting und Server-Logs">
        <p>
          Diese Website liegt bei <strong>Netlify</strong> (Netlify, Inc., San Francisco, USA). Beim Aufruf einer Seite
          verarbeitet Netlify technisch notwendige Daten: IP-Adresse, Datum und Uhrzeit, aufgerufene Adresse,
          Browser und Betriebssystem. Das ist nötig, um die Seite sicher auszuliefern und Angriffe abzuwehren
          (Art. 6 Abs. 1 lit. f DSGVO). Netlify verarbeitet diese Daten in unserem Auftrag und löscht die Logs nach
          kurzer Zeit.
        </p>
        <p>
          Mehr dazu in der{" "}
          <a href="https://www.netlify.com/privacy/" target="_blank" rel="noreferrer">
            Datenschutzerklärung von Netlify
          </a>
          .
        </p>
      </Section>

      <Section title="Warteliste und E-Mails">
        <p>
          Wenn du dich auf die Warteliste einträgst, schicken wir dir eine Mail mit einem Bestätigungslink
          (Double-Opt-in). Vor deinem Klick speichern wir nichts. Erst nach der Bestätigung landet deine{" "}
          <strong>E-Mail-Adresse</strong> mit dem Zeitpunkt der Bestätigung auf unserer Liste. Dein angeklicktes
          Paket und die Bestätigung, dass du 18 oder älter bist, prüfen wir nur beim Eintragen und speichern sie nicht.
        </p>
        <p>
          Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Wir nutzen die Adresse nur, um dich über
          den Start von Risebrick und deinen Zugang zu informieren. Du kannst die Einwilligung jederzeit widerrufen:
          Schreib uns kurz oder nutz den Abmeldelink in unseren Mails. Dann löschen wir deine Adresse. Spätestens
          löschen wir sie, wenn es Risebrick nicht mehr als Warteliste gibt und du kein Konto angelegt hast.
        </p>
        <p>
          Für Versand und Liste nutzen wir <strong>Resend</strong> (USA) als Auftragsverarbeiter. Die Mails werden über
          Server in der EU (Irland) verschickt. Resend speichert zum Versand außerdem Protokolle (Empfänger, Zeitpunkt,
          Zustellstatus) für begrenzte Zeit. Auch Mails, die du uns schreibst (etwa an contact@ oder support@risebrick.com),
          empfangen wir über Resend. Wir nutzen sie nur, um dir zu antworten (Art. 6 Abs. 1 lit. b und f DSGVO), und
          löschen sie, wenn die Sache erledigt ist und keine Aufbewahrungspflicht besteht. Nach jeder Bestätigung
          bekommen wir außerdem eine kurze Benachrichtigung mit deiner Adresse in unser eigenes Postfach bei Google
          (Gmail). Mehr dazu in der{" "}
          <a href="https://resend.com/legal/privacy-policy" target="_blank" rel="noreferrer">
            Datenschutzerklärung von Resend
          </a>
          .
        </p>
      </Section>

      <Section title="Bilder von Roblox">
        <p>
          Auf der Startseite und in der Trend-Liste zeigen wir Icons und Vorschaubilder echter Roblox-Spiele. Dein Browser lädt diese Bilder
          direkt von Servern der <strong>Roblox Corporation</strong> (USA). Dabei erhält Roblox deine IP-Adresse und
          die Information, dass du ein Bild abgerufen hast. Wir haben ein berechtigtes Interesse daran, die Spiele
          zu zeigen, auf die sich unsere Trend-Daten beziehen (Art. 6 Abs. 1 lit. f DSGVO). Mehr dazu in der{" "}
          <a href="https://www.roblox.com/info/privacy" target="_blank" rel="noreferrer">
            Datenschutzerklärung von Roblox
          </a>
          .
        </p>
      </Section>

      <Section title="Übermittlung in die USA">
        <p>
          Netlify, Resend, Roblox und Google sitzen in den USA. Übermittlungen dorthin stützen sich auf das EU-US Data Privacy
          Framework, soweit der Anbieter dort zertifiziert ist, und sonst auf die Standardvertragsklauseln der
          EU-Kommission (Art. 45 und 46 DSGVO).
        </p>
      </Section>

      <Section title="Cookies und lokaler Speicher">
        <p>
          Wir setzen keine Cookies. Nach dem Eintragen merkt sich dein Browser im Sitzungsspeicher nur für diesen Tab,
          dass du schon eingetragen bist, damit das Formular nicht erneut erscheint. Der Eintrag verschwindet, wenn du
          den Tab schließt, und wird nicht an uns übertragen (§ 25 Abs. 2 Nr. 2 TDDDG).
        </p>
      </Section>

      <Section title="Schriften und Dashboard-Vorschau">
        <p>
          Alle Schriften liegen auf unserem eigenen Server. Es werden keine Daten an Google oder andere Font-Anbieter
          übertragen.
        </p>
        <p>
          Das Dashboard ist im Moment eine Vorschau mit Beispieldaten. Was du dort eingibst, bleibt in deinem Browser
          und wird weder übertragen noch gespeichert. Ein echtes Konto gibt es noch nicht.
        </p>
      </Section>

      <Section title="Deine Rechte">
        <p>
          Du hast das Recht auf Auskunft, Berichtigung, Löschung und Einschränkung der Verarbeitung deiner Daten, auf
          Datenübertragbarkeit und auf Widerspruch gegen Verarbeitungen, die auf berechtigtem Interesse beruhen
          (Art. 15 bis 21 DSGVO). Eine Einwilligung kannst du jederzeit für die Zukunft widerrufen. Schreib uns dafür
          einfach eine Mail.
        </p>
        <p>
          Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel bei der Behörde
          deines Bundeslands.
        </p>
      </Section>
    </LegalPage>
  );
}
