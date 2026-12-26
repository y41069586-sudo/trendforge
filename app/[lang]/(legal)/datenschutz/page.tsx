import { getLanguage } from "@/lib/server-language";
import type { Metadata } from "next";
import { connected } from "@/lib/backend/server";
import { LegalPage, OwnerAddress, OwnerEmail, Section } from "@/components/legal/LegalText";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLanguage();
  const de = locale === "de";
  return { title: (de ? "Datenschutz" : "Privacy policy"), alternates: { canonical: (de ? "/de/datenschutz" : "/en/datenschutz") } };
}

/*
 * Keep this in sync with what the site really does. Today: Netlify hosting,
 * direct waitlist signup via Resend, Roblox images loaded from the
 * Roblox CDN, one sessionStorage flag, no cookies, no analytics, fonts self-hosted.
 * With a database connected (`connected`) the sections about accounts, Roblox,
 * payments and session cookies replace the ones about the demo. Have them
 * checked before the first real customer.
 */
export default async function DatenschutzPage() {
  const locale = await getLanguage();
  const de = locale === "de";
  return (
    <LegalPage title={de ? "Datenschutz" : "Privacy policy"}>
      <Section title={de ? "Kurz gesagt" : "In brief"}>
        <p>
          {connected ? (de ? "Wir erheben so wenig Daten wie möglich. Es gibt kein Tracking und keine Analyse-Tools. Cookies setzen wir nur, damit du angemeldet bleibst. Daten von dir speichern wir, wenn du dich auf die Warteliste einträgst oder ein Konto anlegst." : "We collect as little data as possible. We use no tracking or analytics tools. We only set cookies to keep you signed in. We store your details when you join the waitlist or create an account.") : de ? "Wir erheben so wenig Daten wie möglich. Es gibt keine Cookies, kein Tracking und keine Analyse-Tools. Daten von dir speichern wir nur, wenn du dich auf die Warteliste einträgst." : "We collect as little data as possible. We use no cookies, tracking or analytics tools. We only store your details when you join the waitlist."}
        </p>
      </Section>

      <Section title={de ? "Verantwortlich" : "Data controller"}>
        <OwnerAddress />
        <p>
          {de ? "E-Mail:" : "Email"} <OwnerEmail />
        </p>
      </Section>

      <Section title={de ? "Hosting und Server-Logs" : "Hosting and server logs"}>
        <p>
          {de ? "Diese Website liegt bei" : "This website is hosted by"} <strong>Netlify</strong> {de ? "(Netlify, Inc., San Francisco, USA). Beim Aufruf einer Seite verarbeitet Netlify technisch notwendige Daten: IP-Adresse, Datum und Uhrzeit, aufgerufene Adresse, Browser und Betriebssystem. Das ist nötig, um die Seite sicher auszuliefern und Angriffe abzuwehren (Art. 6 Abs. 1 lit. f DSGVO). Netlify verarbeitet diese Daten in unserem Auftrag und löscht die Logs nach kurzer Zeit." : "(Netlify, Inc., San Francisco, USA). When you visit a page, Netlify processes your IP address, the date and time, the requested URL, your browser and your operating system. This is necessary to deliver the site securely and prevent attacks (Article 6(1)(f) GDPR). Netlify processes this data on our behalf and deletes the logs after a short time."}
        </p>
        <p>
          {de ? "Mehr dazu in der" : "Learn more in"}{" "}
          <a href="https://www.netlify.com/privacy/" target="_blank" rel="noreferrer">
            {de ? "Datenschutzerklärung von Netlify" : "Netlify’s privacy policy"}
          </a>
          .
        </p>
      </Section>

      <Section title={de ? "Warteliste und E-Mails" : "Waitlist and emails"}>
        <p>
          {de ? "Mit dem Absenden des Formulars nehmen wir deine" : "When you submit the form, we add your"}{" "}
          <strong>{de ? "E-Mail-Adresse" : "email address"}</strong>{" "}
          {de ? "direkt in die Warteliste auf und schicken dir eine E-Mail über die Anmeldung. Du musst keinen Link anklicken. Wir erfassen den Zeitpunkt der Anmeldung und prüfen, ob du angegeben hast, mindestens 18 zu sein. Dein Alter speichern wir nicht. Kommst du über einen Link mit Kennung, zum Beispiel aus einem Video, halten wir diese Kennung bei der Anmeldung fest." : "to the waitlist immediately and send you a welcome email. You don’t need to click a link. We record the signup time and check that you’ve indicated you are at least 18. We don’t store your age. If you arrive through a labelled link, for example from a video, we note that label with your signup."}
        </p>
        <p>
          {de ? "Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Wir nutzen die Adresse nur, um dich über deine Anmeldung, den Start von Risebrick und deinen Zugang zu informieren. Du kannst die Einwilligung jederzeit widerrufen: Schreib uns kurz oder nutz den Abmeldelink in unseren Mails. Dann löschen wir deine Adresse. Spätestens löschen wir sie, wenn es Risebrick nicht mehr als Warteliste gibt und du kein Konto angelegt hast." : "We rely on your consent (Article 6(1)(a) GDPR). We only use your address to email you about your signup, the Risebrick launch and your access. You can withdraw consent at any time by contacting us or using the unsubscribe link in our emails. We will then delete your address. If you have not created an account, we will delete your address when the Risebrick waitlist ends at the latest."}
        </p>
        <p>
          {de ? "Für Versand und Liste nutzen wir" : "We use"} <strong>Resend</strong> {de ? "(USA) als Auftragsverarbeiter. Die Mails werden über Server in der EU (Irland) verschickt. Resend speichert zum Versand außerdem Protokolle (Empfänger, Zeitpunkt, Zustellstatus) für begrenzte Zeit. Auch Mails, die du uns schreibst (etwa an contact@ oder support@risebrick.com), empfangen wir über Resend. Wir nutzen sie nur, um dir zu antworten (Art. 6 Abs. 1 lit. b und f DSGVO), und löschen sie, wenn die Sache erledigt ist und keine Aufbewahrungspflicht besteht. Bei einer neuen Anmeldung bekommen wir außerdem eine kurze Benachrichtigung mit deiner Adresse, dem Zeitpunkt und dem angefragten oder voreingestellten Paket in unser eigenes Postfach bei Google (Gmail). Mehr dazu in der" : "(USA) as our processor for email delivery and list management. Emails are sent through servers in Ireland (EU). Resend keeps delivery logs (recipient, time and status) for a limited time. We also receive messages you send us through Resend, including emails to contact@ or support@risebrick.com. We use these only to reply (Article 6(1)(b) and (f) GDPR) and delete them once the matter is resolved and no retention obligation applies. For each new signup, we also receive a brief notification with your address, signup time and selected or default plan in our Google (Gmail) inbox. Learn more in"}{" "}
          <a href="https://resend.com/legal/privacy-policy" target="_blank" rel="noreferrer">
            {de ? "Datenschutzerklärung von Resend" : "Resend’s privacy policy"}
          </a>
          .
        </p>
      </Section>

      <Section title={de ? "Bilder von Roblox" : "Roblox images"}>
        <p>
          {de ? "Auf der Startseite und in der Trend-Liste zeigen wir Icons und Vorschaubilder echter Roblox-Spiele. Dein Browser lädt diese Bilder direkt von Servern der" : "Our homepage and trend list show icons and thumbnails of real Roblox games. Your browser loads these images directly from servers operated by"} <strong>Roblox Corporation</strong> {de ? "(USA). Dabei erhält Roblox deine IP-Adresse und die Information, dass du ein Bild abgerufen hast. Wir haben ein berechtigtes Interesse daran, die Spiele zu zeigen, auf die sich unsere Trend-Daten beziehen (Art. 6 Abs. 1 lit. f DSGVO). Mehr dazu in der" : "(USA). Roblox receives your IP address and learns that you requested an image. We have a legitimate interest in showing the games our trend data refers to (Article 6(1)(f) GDPR). Learn more in"}{" "}
          <a href="https://www.roblox.com/info/privacy" target="_blank" rel="noreferrer">
            {de ? "Datenschutzerklärung von Roblox" : "Roblox’s privacy policy"}
          </a>
          .
        </p>
      </Section>

      {connected && (
        <>
          <Section title={de ? "Konto und Bau-Aufträge" : "Account and builds"}>
            <p>
              {de
                ? "Für dein Konto speichern wir E-Mail-Adresse, Anzeigename, Sprache und den Zeitpunkt, an dem du bestätigt hast, mindestens 18 zu sein. Meldest du dich mit Google an, bekommen wir von Google deine E-Mail-Adresse und deinen Namen. Dein Passwort liegt nur als nicht umkehrbarer Prüfwert vor. Dazu kommen deine Ideen, die daraus gebauten Spiele, Prüfberichte und Bearbeitungszeiten. Das ist nötig, um den Vertrag mit dir zu erfüllen (Art. 6 Abs. 1 lit. b DSGVO)."
                : "For your account we store your email address, display name, language and the time you confirmed that you are at least 18. If you sign in with Google, Google sends us your email address and name. Your password is only stored as an irreversible hash. We also store your ideas, the games built from them, test reports and processing times. We need this to perform our contract with you (Article 6(1)(b) GDPR)."}
            </p>
            <p>
              {de
                ? "Datenbank, Anmeldung und Dateien liegen bei Supabase als Auftragsverarbeiter. Schreib bitte keine persönlichen Daten in deine Ideen. Löschst du dein Konto, löschen wir diese Daten, soweit keine Aufbewahrungspflicht besteht. Eine kurze Mail an uns genügt."
                : "Supabase runs the database, sign-in and file storage as our processor. Please keep personal data out of your ideas. When you delete your account, we delete this data unless we have to keep it by law. A short email to us is enough."}
            </p>
          </Section>
          <Section title={de ? "Verbindung mit Roblox" : "Roblox connection"}>
            <p>
              {de
                ? "Verbindest du Roblox, erhalten wir deine Roblox-Nutzer-ID, deinen Nutzernamen und Zugriff auf die Spiele, die du bei Roblox auswählst. Die Zugangsschlüssel speichern wir verschlüsselt und nutzen sie nur, wenn du ein Spiel veröffentlichst. Trennst du die Verbindung, löschen wir sie sofort. Für veröffentlichte Spiele rufen wir öffentliche Gesamtzahlen ab (Spieler online, Besuche). Daten über einzelne Spieler erheben wir nicht."
                : "When you connect Roblox, we receive your Roblox user ID, your username and access to the games you choose at Roblox. We store the access keys encrypted and only use them when you publish a game. When you disconnect, we delete them immediately. For published games we read public totals (players online, visits). We collect no data about individual players."}
            </p>
            <p>
              {de
                ? "Jeden Montag schicken wir dir eine E-Mail mit der Empfehlung für deine Spiele. Du kannst sie über den Link in der Mail abbestellen."
                : "Every Monday we email you the recommendation for your games. You can stop this with the link in the email."}
            </p>
          </Section>
          <Section title={de ? "Bezahlung" : "Payments"}>
            <p>
              {de
                ? "Zahlungen wickelt Stripe ab. Zahlungsdaten gibst du direkt bei Stripe ein, wir sehen sie nicht. Wir speichern Kundennummer, Plan, Status und Laufzeit (Art. 6 Abs. 1 lit. b DSGVO). Rechnungen bewahren wir so lange auf, wie das Gesetz es verlangt (Art. 6 Abs. 1 lit. c DSGVO)."
                : "Stripe handles payments. You enter payment details directly with Stripe and we never see them. We store your customer number, plan, status and term (Article 6(1)(b) GDPR). We keep invoices as long as the law requires (Article 6(1)(c) GDPR)."}{" "}
              <a href="https://stripe.com/privacy" target="_blank" rel="noreferrer">
                {de ? "Datenschutzerklärung von Stripe" : "Stripe’s privacy policy"}
              </a>
              .
            </p>
          </Section>
        </>
      )}

      <Section title={de ? "Übermittlung in die USA" : "Transfers to the United States"}>
        <p>
          {de ? (connected ? "Netlify, Resend, Roblox, Google, Supabase und Stripe" : "Netlify, Resend, Roblox und Google") + " sitzen in den USA. Übermittlungen dorthin stützen sich auf das EU-US Data Privacy Framework, soweit der Anbieter dort zertifiziert ist, und sonst auf die Standardvertragsklauseln der EU-Kommission (Art. 45 und 46 DSGVO)." : (connected ? "Netlify, Resend, Roblox, Google, Supabase and Stripe" : "Netlify, Resend, Roblox and Google") + " are based in the United States. Transfers rely on the EU–US Data Privacy Framework where the provider is certified, and otherwise on the European Commission’s Standard Contractual Clauses (Articles 45 and 46 GDPR)."}
        </p>
      </Section>

      <Section title={de ? "Cookies und lokaler Speicher" : "Cookies and local storage"}>
        <p>
          {connected && (de ? "Wenn du dich anmeldest, setzen wir Cookies, die deine Sitzung enthalten. Ohne sie funktioniert das Konto nicht (§ 25 Abs. 2 Nr. 2 TDDDG). Beim Abmelden werden sie gelöscht. Andere Cookies gibt es nicht. " : "When you sign in, we set cookies that hold your session. Your account does not work without them (Section 25(2) no. 2 TDDDG). They are deleted when you log out. There are no other cookies. ")}
          {de ? (connected ? "" : "Wir setzen keine Cookies. ") + "Nach dem Eintragen merkt sich dein Browser im Sitzungsspeicher nur für diesen Tab, dass du schon eingetragen bist, damit das Formular nicht erneut erscheint. Der Eintrag verschwindet, wenn du den Tab schließt, und wird nicht an uns übertragen (§ 25 Abs. 2 Nr. 2 TDDDG)." : (connected ? "" : "We do not use cookies. ") + "After signup, your browser uses session storage in this tab to remember you have joined so the form stays hidden. This entry disappears when you close the tab and is never sent to us (Section 25(2) no. 2 TDDDG)."}
        </p>
      </Section>

      <Section title={connected ? (de ? "Schriften" : "Fonts") : de ? "Schriften und Dashboard-Vorschau" : "Fonts and dashboard preview"}>
        <p>
          {de ? "Alle Schriften liegen auf unserem eigenen Server. Es werden keine Daten an Google oder andere Font-Anbieter übertragen." : "We host all fonts ourselves. No data is sent to Google or other font providers."}
        </p>
        {!connected && <p>
          {de ? "Das Dashboard ist im Moment eine Vorschau mit Beispieldaten. Was du dort eingibst, bleibt in deinem Browser und wird weder übertragen noch gespeichert. Ein echtes Konto gibt es noch nicht." : "The dashboard is currently a preview with sample data. Your input stays in your browser and is neither sent nor saved. There are no live accounts yet."}
        </p>}
      </Section>

      <Section title={de ? "Deine Rechte" : "Your rights"}>
        <p>
          {de ? "Du hast das Recht auf Auskunft, Berichtigung, Löschung und Einschränkung der Verarbeitung deiner Daten, auf Datenübertragbarkeit und auf Widerspruch gegen Verarbeitungen, die auf berechtigtem Interesse beruhen (Art. 15 bis 21 DSGVO). Eine Einwilligung kannst du jederzeit für die Zukunft widerrufen. Schreib uns dafür einfach eine Mail." : "You have the right to access, correct and erase your data, restrict processing, request data portability and object to processing based on legitimate interests (Articles 15–21 GDPR). You may withdraw consent at any time with effect for the future. Just email us."}
        </p>
        <p>
          {de ? "Außerdem kannst du dich bei einer Datenschutz-Aufsichtsbehörde beschweren, zum Beispiel bei der Behörde deines Bundeslands." : "You may also lodge a complaint with a data protection authority, for example the authority in your federal state."}
        </p>
      </Section>
    </LegalPage>
  );
}
