# Risebrick (Repo-Ordner heißt noch trendforge)

@AGENTS.md

Diese Datei wird in jeder Sitzung geladen: nur Regeln, Entscheidungen des Owners und Fallen, unter 25 KB halten. Ausführliche Fassung bis 23.12.2026: `git show 4eb4cd5:CLAUDE.md` (bei flachem Klon vorher `git fetch --unshallow`).

## Hier weitermachen
- **Zuerst `UEBERGABE.md`, dann `AUFTRAG.md` lesen** (28.12., läuft): Pakete A bis L und vier Spiele als Beweis, Haken oben in der Datei. Stand auf `claude/loving-volta-3ku7o9`.
- **Plan danach:** `PLAN.md`. Pro Sitzung **eine** Etappe, vor der nächsten den Owner fragen (gilt nicht für den Auftrag). Reihenfolge 1 → 2 → 3 → 4 → 7, Studio (5) sofort, sobald ein PC da ist.
- **Richtung (Owner, 23.12.):** KI-Entwicklerstudio. Claude entwirft, der Nutzer entscheidet, die Engine baut und prüft. Roblox besteht „aus Gedanken, Intelligenz und Design und dass den User gefällt“.
- **Größte Lücke:** Noch kein Spiel wurde in Roblox Studio gesehen, kein bezahlter KI-Lauf, keine echten Dienste angeschlossen.
- **Nachschlagen:** Engine `engine/README.md`, Oberfläche `DESIGN.md` (vor jeder UI-Arbeit Pflicht), Produkt `PRODUCT.md`, Einrichtung `README.md`.
- **Prüfen:** `npm run check:all` (oder `-- engine` / `-- site`). Fehlen Werkzeuge: `bash scripts/setup-tools.sh`.

## Arbeitsregeln
- Budget **0 USD**. Kein API-Key vorhanden, nicht danach fragen, stattdessen `npm run desk`. Sparsam arbeiten, Agenten nur auf ausdrücklichen Wunsch des Owners.
- Keine Kosten, Veröffentlichung, E-Mail oder Bestellung ohne Freigabe. Fragen, bevor vom Plan abgewichen wird.
- Ehrlich berichten, in einfachem Deutsch: was geprüft ist, was nicht, was fehlt, was es gekostet hat. „Tests grün“ heißt nicht „gut“. Was niemand in Studio gesehen hat, heißt „ungesehen“.
- Tests nie löschen, abschwächen oder still überspringen, um grün zu werden. Kein Force-Push.
- Jede Etappe endet mit grünen Prüfungen samt `npm run build`, kurzem Eintrag hier, Commit, Push.
- Secrets nur in Env-Variablen (Namen in `.env.example`), nie im Client, Code oder Log.
- Alte Phasennummern in Code und Commits: 1 Frontend, 2 Video, 3 Backend, 4 Scanner, 5 Engine, 6 Veröffentlichen, 7 Tracker, 8 Stripe.

## Produkt
SaaS für erwachsene Roblox-Entwickler (18+). Erkennt steigende Mechaniken in den Roblox-Charts, baut daraus oder aus einem freien Satz ein komplettes Spiel in jedem Genre mit eigenem Theme, veröffentlicht es per Roblox OAuth ins Spiel des Nutzers, misst die Spielerzahlen (CCU) und sagt jeden Montag: updaten, behalten oder einstellen.

**Preise (Owner, 14.12.2026):**

| Plan | Monat | Jahr | Ersparnis |
|---|---|---|---|
| Solo (1 aktives Spiel) | €49 | €492 (= €41/Monat) | €96 |
| Founding Dev (Vorverkauf) | €99 | €996 (= €83/Monat) | €192 |
| Studio (5 Spiele) | €149 | €1.500 (= €125/Monat) | €288 |

Jahrespreise sind feste runde Beträge, durch 12 teilbar, mindestens 16 % unter 12 × Monat. Beworben wird der kleinste echte Rabatt, abgerundet (UWG). Umschalter auf der Preisseite, jährlich vorausgewählt. Stripe-Preise genau so anlegen.

- Nur Kunden ab 18: Checkbox „Ich bin 18 oder älter“ ist bei Warteliste, Registrierung und Checkout Pflicht. Keine Spielerdaten speichern.
- Kosten je Generierung (Tokens) loggen und im Admin-Bereich zeigen. Limits nach Plan: aktive Spiele, Generierungen pro Monat.

## Nähe zum Vorbild (Owner, 15.12. und 23.12.)
- Mechanik, Aufbau, Tempo, Kamera, Kartenprinzip, Fensterarten und Fortschritt dürfen dem Vorbild „so nah wie möglich“ kommen, „aber halt ein bisschen abändern“. Nie 1:1.
- **Immer eigen:** Name, Figuren, Modelle, Texte, Welt und Karte im Detail, Items, Preise, Menüs, Code, Icon. Keine Assets von Trend-Spielen, nie.
- Der eigene Dreh ist Pflicht. „Fast gleich“ gibt es nicht. Vor dem Veröffentlichen läuft ein Ähnlichkeits-Check (Titel, Bilder, Aufbau, heute nur der Name).
- Wording: „Aus einem Trend bauen“, nicht „nachbauen“ oder „recreaten“.
- Den Kunden **nie** fragen, ob er ein eigenes Spiel oder ein „recreate“ will.

## Engine
**Ziel (Owner):** Per Satz jede Art von Spiel, „nicht einfach so ein Prototyp, sondern ein komplettes Spiel. Mit Modellen, mit Animationen, mit Kameras, mit Cutscene, mit Shop, alles“. High-End, „kein Slop“, ein Bau darf mehrere Stunden dauern. Die Engine ist das Produkt, nicht das Krankenhaus oder ein anderes Beispiel.

**Aufbau**
- **Genres nie einzeln beibringen** (Owner: „sonst dauert das eine Ewigkeit“), keine Genre-Pakete, keine Sonderlösung für ein Spiel. Genre-neutrale Bausteine in `engine/library/`, Spiele entstehen durch Kombination plus eigenen Code.
- Schleife nach Voyager (arxiv.org/abs/2305.16291): bauen → ausführen → prüfen → reparieren, bis grün oder Abbruchlimit. Was besteht, wird mit Tests und Herkunft gespeichert und wiederverwendet. In die feste Bibliothek erst nach Review.
- Wissen über Roblox kommt aus API-Dump und Creator-Doku, nicht aus dem Gedächtnis. Unbelegtes als „ungeprüft“ markieren.
- Fertig ist ein Spiel erst, wenn es gebaut, ausgeführt, geprüft **und angeschaut** wurde. Was der Test-Katalog nicht belegt, wird nicht als fertig verkauft. Stärkstes Signal sind später echte Spielerzahlen.
- `shared.luau` bleibt frei von Abhängigkeiten (reines Luau + `task`, Test mit Lune). Roblox-Dienste nur in `server.luau`/`client.luau`.
- Eigenes Paket, von Next-tsconfig und ESLint ausgeschlossen (wie `video/`).

**Regeln im Spiel**
- Server entscheidet alles. Keine HTTP-Aufrufe. DataStore nur über den Speicher-Baustein. `ProcessReceipt` idempotent. Inhalte nach Roblox-Richtlinien, Horror ohne Gore über das erlaubte Maß.
- Kundenspiele enthalten nie Testcode (`studio-check` schreibt eine Kopie `check.rbxlx`).
- Pässe ohne echte Roblox-ID stehen als „noch nicht im Verkauf“ da. Developer Products lassen sich nicht löschen. Kein Pay-to-win: Shop-Tempo öffnet bei „+1 Speed“ keine Etappe.
- Codes sind für Spieler auslesbar.

**Verstehen und fragen**
- Vor jedem Bau echte Spiele ansehen, danach kurze Rückfragen mit Vorschlägen, eigenen Worten und „Entscheide du“. Jede Antwort muss den Bau wirklich ändern. Deutsch und Englisch.
- Nur belegte Befunde ändern den Bau. Nach außen gehen nur Suchwörter. Als „gebaut“ gilt nur, was wirklich im Plan steckt.
- Nutzerwünsche und Ausschlüsse („ohne Shop“, „ohne Tutorial“, „ohne Horror“, „minimales HUD“) schlagen jede Regel.
- Unklare oder nicht abgedeckte Wünsche als offen melden. Fehlt das Hauptspiel in der Bibliothek, mit „braucht ein Modell“ abbrechen, nie heimlich etwas anderes bauen. Spiele mit eigenen Regeln (Golf, Fangen …) gelten als offen. „recreate X“ liest Quellen und nimmt nur die Mechanik, unbekannte Titel werden gemeldet.
- `engine/research/games.json` (500 echte Spiele, eigene Worte, nur angesehen, nicht gespielt): Modelle bekommen die Lehren ohne Spielnamen. Nur allgemeine Regeln übernehmen.

**Aussehen und Gefühl**
- Jede Idee bekommt ihren Stil (Owner: „wenn Horror ist, dann wollen wir keine buntere Anzeige, es ist immer anders“). Aussehen kommt nur aus `ui/style`, Fenster und Knöpfe aus `ui/dock`. Das gilt auch für Läden, Knöpfe und Klicks.
- Horror bekommt keine Events, Codes, Ziele oder Pässe. Ruhige Spiele bekommen keine Events.
- Läden wie in echten Hits: bunte Spiele mit hohen Karten, Horror dunkel und knapp, dazu ein Stand mit Verkäufer in der Welt. Jede Welt verkauft eigene Ware.
- Räume als ganze Bereiche einrichten, nicht Möbel verstreuen (Owner: Krankenhaus wirkte leer und zufällig). Karten: kurze Wege, ruhiger Boden, Farbe bei Funden und Geräten, sehr große Dinge am Rand.
- **Roblox-Gefühl statt Geometrie (Owner, 24.12.):** Karten waren „voll, aber trotzdem noch so leer“, Häuser „einfach da hin platziert“, am Riesenrad Kugeln statt Sitze. Jedes Ding zeigt, wofür es da ist. Bunte Spiele: Noppen (Material `Plastic`), gestapelte Blöcke, kräftige Farben, Leute, Schilder. Keine kahlen Wände, kein einsames Gebäude (`src/plain.ts` lehnt ab). Bilder für den Owner mit `scripts/look.py`, nicht mit der flachen Geometrie-Vorschau.
- **Nichts Wichtiges bleibt Prototyp (Owner, 26.12.):** Worin man sitzt, was man lenkt, trägt oder benutzt, wird „komplett detailliert“, innen wie außen. `src/detail.ts` misst das in jedem Spiel, Rohes fällt durch.
- **Figuren sind Roblox-Charaktere (Owner, 30.12.):** alle Menschen im Spiel, „nicht so kugelig überall“, auch die eigenen Hände. Nur Monster und Tiere dürfen anders aussehen.
- **Einen Schritt vorausdenken (Owner, 30.12.):** Was probieren Spieler hier noch, was macht die echte Welt dann (zu steil und zu langsam → Strömungsabriss → Absturz), wie warnt das Ding, wie fängt man es ab? Nie zufällig, nie als Strafe für nichts. Aufgaben brauchen Sinn, eine Entscheidung und ein Vorbild aus echten Spielen. Pflichtfelder `play` und `ahead` in `src/steps.ts`.
- **Ideen müssen sofort einleuchten:** Titel und Icon sagen, was man tut und bekommt. „Das Sofa muss ans Meer“ kam nicht an.
- Jede Benutzung bekommt eine Antwort, jede Ablehnung nennt den Grund. Die Klänge hat noch **niemand angehört**.

**Prüfen**
- Der nachgebaute Server hat keine echte Physik, Kollision oder Grafik, er ersetzt Studio nicht. Vorschaubilder heißen Geometrie- oder Blender-Vorschau, nie Studio-Screenshot. „Keine Befunde“ heißt nicht „schön“.
- Reparaturen dürfen Erwartungen nicht ändern. Jedes Szenario muss ohne das geprüfte Modul scheitern. Geprüfte Fähigkeiten nicht von Hand ändern.
- `RISEBRICK_TYPES` muss gesetzt sein, sonst werden viele Tests still übersprungen und Modell-Bauten brechen ab. `check:all` setzt es selbst.
- Glatte Figuren (`world/skin`) brauchen im Spiel „Allow Mesh / Image APIs“. Große Karten haben bis rund 12.000 Teile, Handy-Leistung ungemessen.
- Test-Katalog (`npm run benchmark`): 50+ feste Aufgaben über alle Genres mit Abnahmekriterien, Quote wöchentlich messen.
- Nachtschicht (`npm run night`): vielfältige Aufträge aus echten Charts, behalten was besteht, Gescheitertes ist in der nächsten Nacht zuerst dran. Kein Zeitplan aktiv.
- Festes Budget pro Bau und Nacht, Tokens, Laufzeit und Reparaturen pro Lauf loggen. Die Credits im Worker sind Testwerte, keine Tarife.

**Assets**
- Nur mit geprüfter Lizenz, Herkunft pro Asset festhalten, keine fremden Skripte. Cube 3D erst testen. Uploads (Sounds, Animationen) per Open Cloud nur nach Prüfung von Rechten, Besitz, Moderation und Limits.
- **Icons und Thumbnails (Owner, 15.12.):** fester Schritt im Bau, aus echten Screenshots des Spiels plus Vorlage (Titel mit Kontur, Figur). Kein Bild-KI-Abo, kein OpenAI. Roblox stuft Spiele herunter, deren Bilder mehr versprechen als das Spiel.

## Stack und Backend
- Next.js 16 (App Router, TypeScript, Tailwind, Framer Motion, Lenis) auf Netlify, Supabase (Auth, Postgres), Stripe, Anthropic API, Resend. Seite unter `/de` und `/en`, neue Texte immer in beiden Sprachen, Deutsch mit „du“.
- Typen in `lib/types.ts` in snake_case wie die Spalten. Datenmodell in `supabase/migrations/`. RLS auf allen Tabellen: Nutzer sehen nur eigene Zeilen, `trend_*` und `mechanics` nur mit aktivem Abo lesbar und nur per Service Role schreibbar. Zugriff nur über SQL-Funktionen.
- Ohne Env bleibt das Dashboard die gekennzeichnete Demo. Demo und verbundene Seite sind zwei Builds. Labels „Demodaten“, „Beispielwert“, „Platzhalter“ erst entfernen, wenn echte Daten da sind.
- Bauten laufen auf dem Engine-Rechner (`npm run remote`), Netlify-Funktionen sind zu kurz. Hochgeladen wird nur, was alle lokalen Prüfungen besteht. Datei nur für den Besitzer, Link gilt 60 Sekunden. Kosten unter `/dashboard/costs` (`ADMIN_USER_IDS`). Ohne Zahl in `plan_limits` lehnt die Datenbank Aufträge ab.
- **Charts:** Roblox-Endpunkte nur in `lib/roblox/endpoints.ts`. Die Explore-API ist nicht offiziell, deshalb Fallback und Logging. Scan alle 3 Stunden. Aufsteiger-Score = CCU-Wachstum über 24 und 72 Stunden, gewichtet nach Rangsprung, bis zu genug Verlauf `null`. Bis dahin echte Momentaufnahme: `npm run snapshot:roblox` → `lib/data/`, Zugriff über `lib/data/trends.ts`, mit Label „Echte Roblox-Daten“ und Stand. Neue Aufsteiger bekommen `mechanic_tag`, `core_loop`, `monetization` erst mit API-Key.
- **Veröffentlichen:** OAuth mit PKCE, Scopes openid, profile, universe:publish, Tokens AES-GCM-verschlüsselt. Upload über die Assets API, weil die Place Publishing API kein OAuth annimmt. Erst nach dem Häkchen „in Studio gespielt“ und dem Namensvergleich.
- **Montags-Ansage:** 9 Uhr Berlin, feste Regeln aus gemessenen Zahlen, kein Modell, Mail mit Abmeldelink. „Update generieren“ nimmt Idee und Vorschläge mit.
- Next-Falle: `cacheComponents` + `partialPrefetching`, Client-Komponenten mit `useSearchParams` brauchen `<Suspense>`.
- Nach jedem `npm run build` den laufenden `next start` neu starten, sonst fehlt das CSS.

## Website
Anspruch wie vercel.com, aber kein Nachbau. Umsetzung im Detail steht in `DESIGN.md`.

**Entscheidungen des Owners**
- „Soll einfach, schön, minimalistisch sein“, clean, smooth, wenig Text, nichts, das „nach KI“ aussieht. Trotzdem Wow und „krassen Roblox-Vibe“: Spiel-UI mit harten Unterkanten, Noppen, Ziegeln, durchgehend dunkler Hintergrund, Lime. Kein Roblox-Logo, keine Builder Sans, nichts, das nach offizieller Partnerschaft aussieht.
- Scroll-Reveals bleiben. Bestehendes Design nicht ungefragt umwerfen.
- **Aufbau:** Hero → Trend-Ticker → „So funktioniert's“ (`#so-gehts`, 3 Bildkarten, `#themes`) → „Trend oder eigene Idee“ (`#modi`, ein Panel, zwei Hälften, „oder“) → Montags-Ansage (`#dashboard`) → Preise → FAQ → Warteliste → Footer.
- **Hero:** Owner-Bild `public/hero-world.jpg` (Roblox-Logo wegretuschiert), Headline baut sich aus Blöcken von unten nach oben, darunter das kurze Wartelisten-Formular. Kein Eyebrow, kein Trend-Panel, kein Prompt-Fenster.
- **Themes:** Die erste Welt baut sich beim Reinscrollen aus fallenden Blöcken, danach automatischer Wechsel. Jedes Render nur einmal pro Seite, immer als „Illustration“ markiert.
- **Montags-Ansage:** links Überschrift und 3 Schritte, rechts ein stehendes, realistisches Handy ohne Hersteller-Logo, mit „Beispiel“.
- **Warteliste überall:** Hero, Leiste `WaitlistDock`, Abschnitt unten, Nav-Knopf „Warteliste beitreten“. „Anmelden“ ist aus Nav und Footer raus, bis es echte Konten gibt (`/login` existiert).
- **Dashboard:** gleicher Spiel-Look. Menü Start / Bauen (Aus Trend bauen, Eigene Idee) / Verwalten (Meine Spiele, Abo), mobil Tab-Leiste unten. Zwei Wege-Karten in Schleife (Wechsel langsam, Pause kurz). Beispiele tippen sich selbst ins leere Feld, keine Vorschlags-Chips. Ein Eingabefeld im Composer-Stil, beim Bauen fällt die Welt Block für Block ins Bild. Die Zeit 8:42 ist Demo, nie echte Dauer.
- Echte Spiele kommen später als eigene Sektion, zusammen mit echten Wachstumszahlen im Ticker.

**Verworfen, nicht wiederbringen**
- Maskottchen oder Bauarbeiter, Funken, Squash, blauer Studio-Auswahlrahmen, weißer Hintergrund.
- Leere „Spiele-Slots“ oder erfundene Spiele, Mechanik-Labor (Sniper-Spiel → Weltraum-Tycoon ergab keinen Sinn: Theme muss zur Mechanik passen), Logs, Explorer-Bäume und Code auf der Landing.
- `Manifesto` (gepinnter Satz), jedes Sticky, Pinning oder Scroll-Wechseln in der Montags-Ansage, drei gleiche Karten mit Chart, 8-Wochen-Chart, `VerdictSimulator`, mehrfach verwendete Fotos.
- Interaktive Version von `#modi` mit Turm, Liste und Eingabefeld („zu viel, zu extrem“).
- Eyebrows, ALL-CAPS-Labels, „ · “-Metazeilen, „→“ auf Buttons, Gradient-Text, Unicode-Icons, Border-Beams, Spotlights.
- Werbe-Texte in Systemmails, Remotion-Videos (siehe Videos).

**Fallen**
- Nur `transform` und `opacity` animieren (Ausnahme FAQ-Höhe), 60 fps. Reduced Motion immer über `usePrefersReducedMotion()` (`lib/hooks`), nicht Framers `useReducedMotion` (Hydration-Fehler).
- Kein `filter: blur()`, `drop-shadow` oder `backdrop-filter` auf Animiertem, Klebendem oder im Ticker (Handys fielen auf rund 10 fps).
- Headline-Bau: einmal vorberechnet, dann WAAPI. Nie auf rAF oder Canvas pro Frame umstellen.
- Grain nur als Inline-SVG, sonst wird es LCP-Element. Hero oben verankert und Hintergrund mit fester Höhe, sonst CLS.
- Lenis nur bei `pointer: fine`, auf Touch natives Scrollen (iPad „hakt“). Nav-Versatz über `scroll-padding-top`. `overflow-x-clip` nie auf `<main>` und nie über dem Handy (iPad wackelt).
- Große statische Teile als Server-Komponenten, Sektionen in eigenen `<Suspense>`-Grenzen, Marquee per CSS.
- Ziel Lighthouse Performance ≥ 90, Barrierefreiheit 100. Gegen die Netlify-URL messen, lokal ist zu pessimistisch.
- Roblox-Icons und -Thumbnails nur in Trend-Ansichten als Verweis auf das Original, verlinkt, nie als „generiertes Spiel“. Vorschauvideos gehören den Creators: nur verlinken.

## Videos und Bilder
- Die Remotion-Videos hat der Owner verworfen, Videos entstehen **nicht per Claude**. `video/` bleibt als Referenz. Remotion braucht ab einer Firmengröße eine Lizenz, vor Nutzung prüfen.
- Gameplay nur als echte Aufnahme aus Studio von Spielen, die Risebrick wirklich gebaut hat. Kein Fake-Gameplay, keine fremden Spiele als Ergebnis ausgeben. Spielerzahlen echt oder klar als Beispiel. Platzhalter klar erkennbar.
- Clips nur über `lib/config.ts` (`media`) einhängen, Renders über `art` (Prompts in `docs/bild-prompts.md`). HeyGen nur für einen sprechenden Avatar. Möglich bleibt ein kurzes Erklärvideo: Aufnahme des Dashboards, ElevenLabs-Stimme, Untertitel.

## Name, Warteliste, E-Mail, Recht
- **Name Risebrick** (Owner, 14.12.), Domain `risebrick.com` bei one.com: A `@` → 75.2.60.5, CNAME `www` → `trendforge-preview.netlify.app`. Neue Domains per RDAP prüfen, das GoDaddy-Tool meldet vergebene als frei.
- **Anmeldung direkt (19.12.):** alle drei Formulare → `POST /api/waitlist` (18+, Honeypot `website`) → Resend-Segment „Risebrick Warteliste“. Neue Mitglieder bekommen eine Erfolgsmail (DE/EN), der Owner eine Notiz an `WAITLIST_NOTIFY_TO` (nur auf Netlify, nie im Code, Fehler dabei blockieren nichts). Bestehende bekommen keine zweite Mail, globale Abmeldungen bleiben. Alte Bestätigungslinks gelten weiter, dafür `WAITLIST_SECRET` behalten. Für Altanmeldungen gilt die frühere Zusage: gespeichert wird erst nach dem Klick. Später zusätzlich in Supabase speichern.
- **Mails schlicht halten** wie eine Systemmail: Icon (`public/email/icon.png`), Wortmarke als Text, ein Satz, ein Knopf. Das große Banner (`banner.png`) landete bei Gmail unter „Werbung“, nur für Newsletter. Gmail invertiert im Dunkelmodus Farben, aber keine Bilder. Weitere Mails an die Warteliste brauchen einen Abmeldelink und einen Auftrag des Owners.
- **Adressen (Owner: international, kein Deutsch):** Absender `hello@`, Antworten und Impressum `contact@`, Kunden `support@risebrick.com`. Kein noreply@. Empfang über Resend (MX `@` → `receive-euw1.forge.rmta.net`, Priorität 0), Inboxen nur `contact@` und `support@`, die dritte gehört einem anderen Projekt.
- **Impressum und Datenschutz:** Angaben zentral in `lib/legal.ts`, nicht deployen, solange `legalComplete` false ist. Der Text beschreibt den echten Stand (keine Cookies, keine Analyse). Abschnitte zu Konto, Roblox und Zahlung erscheinen nur auf der verbundenen Seite. Vor dem Start rechtlich prüfen lassen, AGB kommen mit Stripe.

## Stand (23.12.2026)
- **Live:** risebrick.com mit Warteliste. **Fertig, nur gegen nachgebaute Dienste geprüft:** Konten, Bau-Aufträge, Stripe, Roblox-Login, Veröffentlichen, Scanner, Montags-Mail.
- **Engine:** baut ohne Modell, was die Wortregeln verstehen: 24 von 60 Katalog-Aufgaben. Lernt fehlende Mechaniken über ein Modell (`engine/abilities/`). Alles nur lokal geprüft, 0 USD.
- **Etappe 1 gebaut (23.12.):** `npm run concepts` macht aus einer Idee drei Konzepte mit Prüfungen, Selbstkritik und Auswahl. Fünf Ideen liegen in `engine/concepts/`. **Es fehlt das Urteil des Owners** (mindestens 4 von 5 „würde ich spielen“).
- **Etappe 2 gebaut (24.12.):** Konzept → Bauplan von Claude mit Begründung und Zahlen → Karte → fehlende Fähigkeit → Prüfungen → Abgleich mit dem Konzept (`src/blueprint.ts`, `src/pace.ts`). Fehlt Kern oder Besonderes, gilt der Bau als nicht fertig. Beispiele: `engine/concepts/wurf/spiele/`, **ungesehen**. Urteil zum Look der „Fahne“ fehlt.
- **„Throw An Egg“ als Kundenauftrag (24.12.):** „Egg Up! Throw & Catch“ in `engine/concepts/wurf-ei/spiele/egg-up/`, lokal grün, **ungesehen**. Kritik des Owners: „blank und eklig“, Treffer müssen je nach Stärke „komplett krass“ sein, und ein Kunde will „nicht die ganze Zeit diese Änderung vornehmen“: es muss **beim ersten Mal** sitzen.
- **Darauf gebaut:** Zonen sind echte Orte. Vor dem Zeichnen sieht die KI Bilder der meistgespielten Spiele dieser Art, danach legt der Kritiker jedes eigene Bild daneben und bessert nach (`src/bar.ts`, `src/eyes.ts`, nur mit `RISEBRICK_EYES=1`). Effekte in fünf Stärken (`fx/spectacle`), Riesen für seltene Funde (`src/titans.ts`), kräftiges Licht (`vivid`). **Kritik des Owners, die auch für andere Spiele gilt, immer in `engine/research/verdicts.json` eintragen**, sie gilt dann für jeden Bau. Vor jedem Zeigen Bilder mit `scripts/live.luau` + `scripts/frame.mjs`.

- **„Build a Keyboard Castle“ (24.12., dritte Fassung):** in `engine/concepts/tastatur/spiele/keyboard-castle/`. Haus → Empire → begehbares Riesenschloss aus kleinen Tasten. **Urteil des Owners: „Ja, das passt“** (nach Vorschaubildern, **ungesehen**). Regeln daraus für jedes Spiel: nichts Ungefragtes erfinden (keine Tiere, keine Figuren), Wachstum muss dastehen, das Endziel ist riesig und begehbar, Bausteine behalten ihre kleine Größe, Upgrades gibt es innen **und** außen mit sichtbaren Dingen.
- **Brain (24.12., Auftrag „mach was in dem Video steht“):** `engine/research/techniques.json` hält 18 Regeln über gute Spiele (erste Minute, Schleife, Upgrades, Preise, Wiederkommen, Gefühl, Menüs, Verkauf) mit Quelle, jede Rolle bekommt sie bei jedem Spiel (`src/techniques.ts`). Neues dort eintragen, mit Link und Sicherheit.
- **Etappe 3 gebaut (24.12.):** Erst der Kern (`desk --core`), dann Ausbau um den freigegebenen Kern (`--on`), Wünsche in eigenen Worten mit `npm run change`: kleine Änderungsliste am fertigen Spiel, jede Änderung eine Version, „zurück“ geht immer, Gelobtes ist geschützt, „langweilig“ bekommt gemessene Gründe mit Vorschlägen. Beispiel `concepts/wurf/spiele/fahne-kern/`, **ungesehen**. Fehlt auf der Website.
- **Etappe 4 gebaut (24.12.):** Claude sieht sich fertige Spiele an und bessert nach (`npm run change -- <Spiel> --look`), Icon und Thumbnail kommen aus einem echten Moment des Spiels (`--cover`). Neue Prüfung für jedes Spiel: freier erster Blick, nichts unter Stick und Sprungknopf am Handy. **Es fehlt das Blind-Urteil des Owners:** fünf Paare in `engine/bilder/etappe-4/blind/` (Lösung in `loesung.json`, erst danach verraten), fertig ab 4 von 5.
- **Etappe 7 begonnen (25.12.):** Der Owner hat keinen PC. Ein Test-Spieler spielt jedes Spiel zehn Minuten (`--play`, `src/stranger.ts`). Als Nächstes echte Fremde mit `docs/testbogen.md` (braucht Freigabe).
- **Etappe 8 begonnen (25.12.):** Neu in jedem Spiel, wo es passt: Level, Abzeichen, Bestenliste, versteckte Funde. Neue Spielarten, auch gemischt: **Erkunden**, **Kämpfen** und **Verfolgen**. Verfolger ohne eigenen Körper (Hai, Lava) gelten als offen. 250 von 500 echten Hauptspielen planbar. **Ungesehen**. Was fehlt: PLAN, Etappe 8.
- **Etappe 6, Figuren und Szenen (25.12., Owner: „krasse 3D-Modelle“, „Ultra-Animations“, „Ja Bau das“):** Nach dem Bau entwirft die KI für jedes Spiel neu, wer darin lebt (`sculptor`) und wie die großen Momente laufen (`animator`), beides nur, wo die Idee es braucht (`engine/src/cast.ts`). **Nie fertige Figuren, die in jedes Spiel kommen** (Owner); Vorrat nur beim Bau ohne KI. Beispiel `engine/concepts/waschsalon/`, Film `engine/bilder/etappe-6/`. **Ungesehen**. Braucht Blender auf dem Engine-Rechner (`bpy`), sonst bleiben einfache Teile.
- **Ganzes Horrorspiel „Don't Get Measured“ (25.12.):** in `engine/concepts/schneider/spiele/dont-get-measured/`, Video `engine/bilder/dont-get-measured/spielen.mp4`. Lobby, Stimme, 3 Kapitel, Ende. **Ungesehen**, Stimme ungehört. Videos zeigen immer das Spielen (`check-story film`), nicht nur Szenen. **Es fehlt sein Urteil.**
- **Nichts sieht nach Klötzen aus (26.12., Owner: „alles sieht zu ki und blockig aus, man checkt das ist vibecoded“):** `src/craft.ts` arbeitet Möbel, Wände, Türen und Leisten jedes Spiels aus ihrem Material, `world/studs` zeichnet Böden, Pflaster und Tapeten. In Roblox **ungesehen**, Ladezeit ungemessen.
- **Pilotenspiel „Keep It Flying!“ (26./27.12.):** in `engine/concepts/pilot/spiele/keep-it-flying/`: Aufwachen, Auto, Stadt, Flughafen, Flug aus der Ich-Sicht, Notlandung, Lobby mit drei Stufen. Film `engine/bilder/keep-it-flying/`. Kritik „wie ein Kampfjet, blockig“ → Cockpit und Kabine als weiche Formen, 40 anfassbare Knöpfe (`vehicle/controls`), Autopilot, `src/detail.ts` lehnt Zielglas und tote Knöpfe ab. **Ungesehen**. **Es fehlt sein Urteil.**
- **Ein Satz muss reichen (27.12., Owner: „nur einen Prompt … das fixen“):** Fehler immer in der Engine beheben, nicht im Spiel. Neu: `src/sentence.ts`, `src/fitting.ts`, `src/mend.ts`, „Entwurf“ statt „fertig“. PLAN vor Etappe 7.

## Offen beim Owner
Entscheidungen und Aufgaben stehen in `PLAN.md`, Kapitel 7 und 8. Dazu: Hero-Foto auf Handys behalten oder weglassen (drückt Lighthouse mobil auf rund 80).
