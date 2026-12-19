# Trendforge – Build-Spec für Claude Code

Leg diese Datei als `CLAUDE.md` ins leere Repo und sag Claude Code: **„Lies CLAUDE.md und bau Phase 1. Frag mich, bevor du zur nächsten Phase gehst.“**

@AGENTS.md

## Produkt
SaaS für Roblox-Entwickler (18+). Erkennt steigende Spielmechaniken in den Roblox-Charts und baut per Claude daraus (oder aus einem freien Prompt) ein komplettes, spielbares Spiel in jedem Genre (Tycoon, Horror mit Cutscenes und Story, Obby, Fahrzeuge, Kampf …) mit eigenem Theme, veröffentlicht sie per Roblox OAuth direkt ins Spiel des Nutzers und trackt danach die Spielerzahlen (CCU) mit einer wöchentlichen Empfehlung: updaten oder einstellen.

Preise (Owner, 14.12.2026): alle monatlich – Solo €49 (1 aktives Spiel), Founding Dev €99 (Vorverkauf), Studio €149 (5 Spiele). Jährlich feste runde Preise, durch 12 teilbar: Solo €492 (= €41/Monat), Founding €996 (= €83/Monat), Studio €1.500 (= €125/Monat), je mindestens 16 % unter 12 × Monat (Ersparnis €96/€192/€288; beworben wird der kleinste echte Rabatt, abgerundet, wegen UWG). Stripe-Preise in Phase 8 genau so anlegen. Auf der Preisseite per Umschalter, jährlich vorausgewählt.

## Stack
- Next.js (App Router, TypeScript, Tailwind), Hosting auf Netlify
- Supabase: Auth (E-Mail + Google), Postgres, RLS auf allen Tabellen
- Stripe: Checkout, Kundenportal, Webhook → `subscriptions`
- Anthropic API (Claude) für Mechanik-Analyse und Code-Generierung
- Netlify Scheduled Functions für Cronjobs
- Resend für E-Mails (Wochenreport)

## Datenmodell (Supabase)
- `profiles` (id = auth.users.id, display_name, created_at)
- `subscriptions` (user_id, stripe_customer_id, stripe_subscription_id, plan, status, current_period_end)
- `trend_games` (universe_id PK, name, description, genre, creator, first_seen_at)
- `trend_snapshots` (universe_id, taken_at, playing, visits, favorites, sort_name, rank)
- `mechanics` (id, universe_id, mechanic_tag, core_loop, monetization, analyzed_at) – Ergebnis der Claude-Analyse
- `generations` (id, user_id, mechanic_id, theme, status, spec_json, rbxlx_path, error, created_at)
- `roblox_connections` (user_id, roblox_user_id, access_token_enc, refresh_token_enc, expires_at, scopes) – Tokens verschlüsselt (AES-GCM, Key in Env)
- `user_games` (id, user_id, universe_id, place_id, generation_id, published_at)
- `game_snapshots` (user_game_id, taken_at, playing, visits)
- `recommendations` (user_game_id, week_start, action [update|kill|keep], reasoning, suggested_changes)

RLS: Nutzer sehen nur eigene Zeilen. `trend_*` und `mechanics` lesbar für alle mit aktivem Abo, schreibbar nur per Service Role.

## Phasen
Reihenfolge (Owner, Dez. 2026): Frontend und Video (Phase 1–2) sind fertig. Als Nächstes kommt die Engine (Phase 5), weil dort das größte Risiko liegt. Erst danach das Backend: Phase 3 → 4 → 6 → 7 → 8.

### Phase 1 – Frontend: Landingpage + Dashboard-UI (nur Frontend, noch kein Backend)
Next.js-Projekt aufsetzen (App Router, TypeScript, Tailwind, Framer Motion, Lenis). Alles in dieser Phase läuft mit Mock-Daten aus `lib/mock/`, damit das Backend später nur noch angeschlossen werden muss.

**Teil A – Landingpage (Premium, Fokus auf Animation)**
Qualitätsniveau wie vercel.com, aber **nur als Referenz für Anspruch und Feeling, kein Nachbau**: eigene Farben, eigenes Logo, eigene Texte, eigene Layouts.

**Look**
- Dark Mode, fast schwarzer Hintergrund, feines Grid- oder Dot-Pattern, weiche Gradient-Glows in einer eigenen Akzentfarbe (z. B. Neon-Grün oder Violett, nicht Vercel-Schwarz-Weiß kopieren)
- Klare Sans-Serif (z. B. Inter oder Geist), große Headlines mit engem Tracking, viel Weißraum
- Dünne Borders, Glass-Cards, Hover-Glow auf Karten und Buttons

**Animation (das Wichtigste)**
- Framer Motion für alle UI-Animationen, Lenis für Smooth Scrolling
- Scroll-Reveals (Fade + leichtes Hochgleiten, gestaffelt), keine ruckeligen oder übertriebenen Effekte
- Nur `transform` und `opacity` animieren, 60 fps, `prefers-reduced-motion` respektieren
- Lighthouse Performance ≥ 90 trotz Animationen

**Hero: „Prompt → Spiel“**
Im Hero läuft das in Phase 2 gerenderte Launch-Video (16:9, stumm, autoplay, Loop, mit Poster-Frame). Bis das Video fertig ist, und danach als Fallback für langsame Verbindungen und `prefers-reduced-motion`, läuft diese Code-Animation:
1. Ein Eingabefeld tippt sich selbst: „Tycoon wie der Trend auf Platz 3, aber im Weltraum“ (Cursor blinkt, Tippgeräusch optional aus)
2. Animierter Enter-Druck, das Feld pulsiert
3. Pipeline-Schritte erscheinen nacheinander mit Häkchen: „Trend analysiert → Mechanik erkannt → Skripte generiert → In Roblox veröffentlicht“, mit Timer-Zähler (z. B. 8:42)
4. Das Feld morpht smooth in ein Roblox-Fenster, in dem ein echter Gameplay-Clip des generierten Spiels läuft (MP4/WebM-Loop, stumm, autoplay, mit Poster-Frame). Bis es den echten Clip gibt, steht dort ein klar erkennbarer Platzhalter.
5. Darunter steigt live ein CCU-Zähler hoch
- Die Animation läuft in Schleife und startet neu, wenn sie wieder ins Bild scrollt.

**Videos**
- Gameplay-Clips: echte Aufnahmen aus Roblox Studio von generierten Spielen (keine KI-Fake-Videos, das wäre irreführend)
- Optional ein kurzes Erklärvideo weiter unten: Bildschirmaufnahme des Dashboards plus ElevenLabs-Voiceover und Untertitel
- HeyGen nur, wenn ein sprechender Avatar gewünscht ist. Für die Hero-Animation ist es das falsche Tool, die baut man im Code.

**Sektionen**
1. Hero mit Prompt-Animation, Headline („Die KI baut das Spiel auf Platz 1 nach – in Minuten“), CTA „Founding Dev werden“
2. Live-Trend-Ticker: aktuelle Aufsteiger aus der Datenbank, horizontal laufend
3. „So funktioniert's“: 3 Schritte mit Scroll-Animation (Trend erkennen → Spiel generieren → wöchentlich optimieren)
4. Showcase: Grid mit generierten Spielen, Hover spielt den Clip ab
5. Dashboard-Preview: Screenshot oder Live-Mock mit animierten Charts
6. Preise (Solo, Studio, Founding Dev) mit hervorgehobener Empfehlung
7. FAQ (Accordion mit smoother Höhenanimation)
8. Warteliste und Footer
- Checkbox „Ich bin 18 oder älter“ ist bei Warteliste und Checkout Pflicht.
- Trend-Ticker, Showcase und Preise kommen in dieser Phase aus Mock-Daten. Showcase-Karten ohne echte Clips zeigen einen neutralen Platzhalter, keine erfundenen Spiele.

**Teil B – Dashboard-UI mit Mock-Daten**
Gleicher Look wie die Landingpage, gleiche Animationsqualität.
- Login- und Signup-Screens (nur UI)
- **Trends:** Liste der Aufsteiger mit Sparkline-Charts, Mechanik-Tag und Button „Spiel daraus bauen“
- **Generieren:** Eingabefeld für Theme, Auswahl der Mechanik, Live-Fortschritt der Pipeline-Schritte (dieselbe Animation wie im Hero)
- **Meine Spiele:** Karten mit CCU-Chart, Status und Wochenempfehlung (update/kill/keep)
- **Abo:** Plan-Übersicht und Upgrade-Buttons (noch ohne Stripe)
- Saubere Datentypen in `lib/types.ts`, die später 1:1 vom Backend befüllt werden

### Phase 2 – Launch-Video mit Remotion
Ziel: ein Video, das nicht nach Code aussieht, sondern wie ein professionell geschnittener Launch-Clip. Remotion-Projekt im Ordner `/video`. Jede Variante wird per Props gesteuert, damit täglich neue TikToks gerendert werden können.

**Szenen (ca. 15–20 s)**
1. **Typing (0–4 s):** Nachbau der echten Trendforge-UI. Die Kamera zoomt weich auf das Eingabefeld (Zoom 1 → 1,6 mit `spring()`, leichte Drift). Ein realistischer Mauszeiger gleitet auf einer Bezier-Kurve hinein. Der Prompt tippt sich mit leicht unregelmäßigem Rhythmus, dazu dezente Tastatur-Sounds.
2. **Enter (4–5 s):** Der Cursor fährt zum Button, Klick mit Ripple und kurzem Scale-Down. Kamera-Push nach vorn, Whoosh-Sound.
3. **Loading (5–9 s):** Die Kamera zoomt raus auf das Dashboard. Die Pipeline-Schritte haken sich nacheinander ab, Timer zählt bis 8:42. Kamerawechsel zwischen den Schritten mit Motion Blur (`@remotion/motion-blur`).
4. **Spawn (9–16 s):** Schneller Zoom durch den Bildschirm (Scale + Blur + Flash-Frame) direkt in echtes Roblox-Gameplay. Kamera-Flug über die Map, Spieler laufen rein, oben steigt der CCU-Zähler.
5. **End Card (16–18 s):** Logo, Claim „Vom Trend zum Spiel in Minuten“, URL.

**Technik**
- Kamera als eigene Komponente (Scale, Translate, Rotation per `interpolate` und `spring`), alle UI-Ebenen darin, damit Zooms wie echte Kamerafahrten wirken
- Cursor als SVG mit Schatten, Bewegung über Easing-Kurven, nie linear
- Übergänge mit `@remotion/transitions` und Motion Blur, Sounddesign mit Whooshes, Klicks, Riser und kurzem Musikbett
- Voiceover optional per ElevenLabs-API (Skript als Prop), Untertitel mit Wort-Timing groß und mittig
- Ausgabe in 9:16 (TikTok, Reels, Shorts) und 16:9 (Landingpage) aus derselben Komposition
- Rendern lokal per `npx remotion render`, später automatisiert

**Props pro Variante**
`prompt`, `gameTitle`, `gameplayClip` (Pfad zur MP4), `ccuStart`, `ccuEnd`, `timerEnd`, `voiceoverScript`, `format` (9:16 oder 16:9)

**Gameplay-Material**
- Nur echte Aufnahmen von Spielen, die Trendforge wirklich generiert hat (Roblox Studio Playtest, aufgenommen mit OBS in 60 fps). Kein Fake-Gameplay und keine fremden oder eigenen Spiele als KI-Ergebnis ausgeben.
- Der CCU-Zähler im Video zeigt echte Zahlen oder wird klar als Beispiel gekennzeichnet.

**Solange es noch kein generiertes Spiel gibt:** Szene 4 mit einem klar als Platzhalter erkennbaren Clip bauen (z. B. Schriftzug „Gameplay folgt“). Den echten Clip tauscht man später nur über die Prop `gameplayClip` aus.

**Lizenz:** Remotion ist für Einzelpersonen und kleine Teams kostenlos, ab einer bestimmten Firmengröße braucht es eine Company License. Vor dem Start aktuelle Bedingungen prüfen.

### Phase 3 – Backend-Gerüst
Supabase-Client (Server + Browser), echtes Login/Logout, Migrationen als SQL-Dateien unter `supabase/migrations` nach dem Datenmodell oben, `.env.example`. Dashboard von Mock-Daten auf Supabase umstellen, wo es schon Daten gibt.

### Phase 4 – Trend-Scanner
- Cron alle 3 Stunden: Top-Listen holen (Trending / Up-and-Coming) und für jede universeId Live-Daten (playing, visits) speichern.
- Endpunkte zuerst prüfen und in `lib/roblox/endpoints.ts` kapseln. Kandidaten: `games.roblox.com/v1/games?universeIds=` für Live-Daten. Die Chart-Sorts kommen aus der Explore-API, die nicht offiziell dokumentiert ist, deshalb mit Fallback und Logging bauen.
- Aufsteiger-Score: CCU-Wachstum über 24 h und 72 h, gewichtet nach Rank-Sprung.
- Für neue Aufsteiger: Claude analysiert Name, Beschreibung und Genre und liefert `mechanic_tag`, `core_loop` und `monetization` als JSON.

### Phase 5 – Engine (das „Gehirn“): selbstlernend, baut jedes Genre
Ziel (Owner): Per Prompt jede Art von Spiel – Horror mit Jumpscares, Cutscenes und Story, Tycoon, Obby, Flugzeug-Physik, alles. **Genres werden der Engine nie einzeln beigebracht** (Owner: „sonst dauert das eine Ewigkeit“). Kein Slop: Ein Spiel geht nur raus, wenn es gebaut, ausgeführt, geprüft und angeschaut wurde. Ehrlich bleiben: Was der Test-Katalog nicht belegt, wird nicht als fertig verkauft.

Vorbild: Voyager (NVIDIA u. a., NeurIPS 2023, arxiv.org/abs/2305.16291) – Agent stellt sich selbst Aufgaben, schreibt Code, führt ihn aus, repariert per Feedback und speichert geprüfte Fähigkeiten in einer Bibliothek, die er später wiederverwendet. Konkurrenz zur Einordnung: Roblox „Build“ (USA seit 08.12.2026) macht Starter-Spiele für Spieler ab 9; Trendforge zielt auf Spielqualität für erwachsene Entwickler plus Trend → Monetarisierung → Veröffentlichen → Wochenansage.

**Die sechs Teile**
1. **Grundbausteine statt Genres** (`engine/library/`, Luau, von Hand gebaut, je mit Tests): ca. 20 genre-neutrale Bausteine, aus denen jedes Spiel besteht. Genres entstehen nur durch Kombination (Horror = Gegner + Wahrnehmung + Kamera + Sound + Licht + Auslöser; Flugzeug = Physik-Kräfte + Steuerung + Kamera; Tycoon = Wirtschaft + Spawner + Förderband + Shop + Speichern; Cutscene = Kamera-Sequenz + Untertitel + Auslöser). Liste: Signale/Events, Netzwerk (Remotes, server-autoritativ), Zustandsmaschine (Runden, Kapitel, Phasen), Auslöser-Zonen, Speichern (Session-Locking), Wirtschaft/Währungen, Inventar, Spawner, Bewegte Teile/Förderbänder, Physik-Fahrzeuge (Kräfte, Steuerung), NPC-Agent (Wegfindung, Sicht/Gehör, Verhalten), Kampf/Lebenspunkte, Spieler-Fähigkeiten (Sprint, Ausdauer, Taschenlampe …), Kamera (Sequenzen, Wackeln, Modi), Sound (Ambient, 3D, Musik-Zustände), Atmosphäre/Licht, UI (HUD, Dialog, Mitteilungen, Shop), Monetarisierung (Game Passes, Developer Products mit idempotentem `ProcessReceipt`), Bestenliste.
2. **Freies Programmieren mit Nachschlagewerk:** Claude kombiniert Bausteine und schreibt eigenen Luau-Code; Wissen über jede Roblox-Klasse kommt aus dem Roblox-API-Dump (Roblox-CDN) und der Creator-Doku, nicht aus dem Gedächtnis.
3. **Bauen → Ausführen → Prüfen → Reparieren**, gleich für jedes Genre, mehrere Runden bis grün oder Abbruchlimit:
   - Lint (Selene, Roblox-Std) und Rojo-Build,
   - Logik-Tests lokal mit **Lune** (Luau-Runtime außerhalb von Roblox; Code, der Roblox-Dienste braucht, über dünne Adapter testbar halten),
   - Tests auf echtem Roblox-Server über die Open Cloud Luau Execution API (max. 5 min, nichts wird gespeichert),
   - Playtest-Farm (Roblox Studio + Studio-MCP, nur Windows/Mac): Bot-Spieler, Screenshots, Claude bewertet.
4. **Fähigkeiten-Bibliothek, die sich selbst füllt:** Jeder Code, der alle Prüfungen besteht, wird mit Beschreibung, Tests und Herkunft gespeichert und beim nächsten Spiel per Suche wiedergefunden. Übernahme in die feste Bibliothek nach Review.
5. **Nachtschicht (Selbsttraining):** Aus den echten Roblox-Charts (Scanner-Daten) erzeugt die Engine vielfältige Aufträge, baut und prüft sie und behält, was funktioniert; Gescheitertes wird Aufgabe der nächsten Nacht. Festes Token-Budget pro Nacht, Kosten pro Lauf loggen.
6. **Test-Katalog (Benchmark):** 50+ feste Prompts über alle Genres mit Abnahmekriterien; Erfolgsquote wird jede Woche gemessen. Langfristig stärkstes Signal: echte Spielerzahlen der veröffentlichten Spiele (Phase 7) fließen zurück in Design-Entscheidungen.

**Assets und Monetarisierung:** kuratierte Modelle + Creator Store (Lizenz pro Asset prüfen), Cube 3D in der Playtest-Farm testen; Sounds per Open Cloud Assets API hochladen (Moderation, Rechte, Limits). Game Passes (v1) und Developer Products (v2, Beta) per Open Cloud anlegen; vorher prüfen, ob das per OAuth im Namen des Nutzers geht; Developer Products lassen sich nicht löschen.

**Reihenfolge**
- 5.1 Grundbausteine + Lune-Testlauf als Gate (läuft ohne API-Key).
- 5.2 Agenten-Schleife (Anthropic API, eigener Trendforge-Key) mit API-Nachschlagewerk und Kostenlog; CLI `npm run engine -- "<prompt>"`.
- 5.3 Fähigkeiten-Bibliothek mit Suche + Test-Katalog.
- 5.4 Luau-Execution-Tests + Playtest-Farm.
- 5.5 Nachtschicht; Anbindung ans Dashboard („Generieren“) mit Phase 3.

**Regeln für generierte Spiele:** nur die Mechanik eines Trend-Spiels übernehmen, nie Namen, Assets oder Code des Originals. Kein DataStore-Missbrauch, keine externen HTTP-Calls im Spiel. Inhalte nach Roblox-Richtlinien (Horror ohne Gore über das erlaubte Maß). Kosten (Tokens, Laufzeit) pro Generierung loggen.

### Phase 6 – Roblox OAuth + Veröffentlichen
- Roblox OAuth 2.0 App im Creator Dashboard registrieren (Scopes: openid, profile, universe-places:write sowie die nötigen Lese-Scopes).
- Flow: Connect → Callback → Tokens verschlüsselt speichern → Refresh automatisch.
- Nutzer wählt Universe und Place → Upload der `.rbxlx` über die Open Cloud Place Publishing API (`POST /universes/v1/{universeId}/places/{placeId}/versions?versionType=Published`). Endpunkt und Scopes gegen die aktuelle Open-Cloud-Doku prüfen.

### Phase 7 – Tracker + Empfehlungen
- Cron täglich: CCU und Visits aller `user_games` speichern.
- Cron montags: Claude bekommt den Verlauf der letzten 7–14 Tage und erzeugt eine Empfehlung (update/kill/keep) mit konkreten Änderungsvorschlägen. Versand per Resend.
- Button „Update generieren“ erzeugt aus dem Vorschlag eine neue Version.

### Phase 8 – Stripe
- Checkout für Solo, Studio und Founding Dev, Webhook, Kundenportal. Feature-Gates nach Plan (Anzahl aktiver Spiele, Generierungen pro Monat).

## Regeln
- Nur Erwachsene (18+) als Kunden, keine Spielerdaten speichern.
- Kosten pro Generierung loggen (Tokens) und im Admin-Bereich anzeigen.
- Alle Secrets nur in Env-Variablen, nie im Client.
- Jede Phase mit lauffähigem `npm run build` abschließen.

## Projektstand (gepflegt von Claude Code)

- **Phase 5 • P8/P11 Raumplanung** – Fehlende Einrichtung wird auch ohne dressing erkannt. Für bekannte Raumfunktionen ergänzt ein lokaler Durchlauf geprüfte Gruppen vor dem Bau. Beabsichtigte Leere, eigene Hinweise und alte Baupläne bleiben erhalten. 88 Platzierungsfälle mit Karte und Versteck geprüft. Keine Studio-Sichtprüfung.
- **Phase 5 • 19.12.2026 • P8–P13 offline ausgebaut** – GameSpec v3, 102 neue prozedurale Modelle und Gruppen, Einrichtung mit Platzprüfung, Krankenhaus mit 15 Bereichen auf drei Höhen, Liftprüfung und zweisprachiger Kamerasequenz. Bis zu elf Fachrollen ergänzen die fünf Produktionsrollen. Simulation und Qualitätsprüfung lokal. Kosten nach Rolle und Reparaturen, Analyse von 14 hinterlegten Spielmechaniken, Wissenssuche, Wochenvergleich und separate Transferaufgaben. 63 Node- und 72 Luau-Tests, fünf Beispiel-Builds. Nur 3/60 Referenzen lokal gebaut, 4/180 Kriterien bestanden. 12 neue Aufgaben ohne Modell offen. Kein echtes Training, keine bezahlte Generierung, kein Roblox-Server oder Studio-Playtest. Qualitätswert offen, Spiele ungesehen. Details und Grenzen in engine/README.md.

- **Phase 5 • 19.12.2026** – The Ninth Pulse hat begehbare Schrankinnenräume mit Platzprüfung für Figur und Kamera, eigene Aufnahme-, Archiv- und Aufzugmodelle sowie neue Kamerafahrten. Vier Blender-Ansichten der exportierten Geometrie geprüft. Die Bibliothekssuche liefert dem Agenten getrennte Methoden und Signale für Server und Client. 48 Node- und 70 Luau-Tests grün. Kein bezahlter Modelllauf. Roblox-Server ausstehend, in Studio ungesehen.

- **Warteliste • 19.12.2026 • Direkte Anmeldung im Code** – Ersetzt den Ablauf vom 15.12. für neue Anmeldungen. Alle drei Formulare erklären den E-Mail-Zweck und prüfen 18+. `POST /api/waitlist` trägt die Adresse über `lib/email/enroll.ts` direkt im Segment „Risebrick Warteliste“ ein. Neue Mitglieder bekommen die Erfolgsmail im Risebrick-Design auf Englisch oder Deutsch. `WAITLIST_NOTIFY_TO` erhält die interne Nachricht. Bestehende Mitglieder bekommen keine zweite Mail, globale Abmeldungen bleiben erhalten. Alte Links behalten ihre ursprüngliche Gültigkeit. `WAITLIST_SECRET` dafür beibehalten. Die frühere Zusage zur Speicherung nach Klick gilt für die Altanmeldungen. Neun lokale Tests mit simuliertem Resend über `node scripts/waitlist.test.mjs`, Build und ESLint bestanden. Live-Schaltung separat prüfen.

- **Phase 5 • 18.12.2026 • P2/P5 Schreckmomente** – Der Klinik-Bau enthält zwei eigene UI-Animationen für Records und ICU. Bild- und Codepfad teilen sich Abklingzeit und Obergrenze. Lune geht über verbundene Raum-Marker und führt die exportierten Client-Handler aus. Je zwei Räume bei 1/2/4 simulierten Spielern, acht Zustellungen insgesamt. Der Test erkennt fehlende Effekte, zu lange Abklingzeit und falsche Aufräumzeit. 46 Node-Tests, 70 Luau-Tests, fünf Beispiele, drei identische Wiederholungen und Website grün. 0 USD, Testmodell, ungesehen. Ton, echte Laufzeiten, Roblox-Server und Studio bleiben offen.

- **Phase 5 • 18.12.2026 • P2 Story und Koop** – Lune führt die exportierten Server-Callbacks mit simulierten Gruppen von 1, 2 und 4 Spielern aus. Karte, Tür, Aufzug und Team-Finale werden geprüft, ebenso Schrankbelegung, Wiederbelebung und Ausstieg des Kartenträgers. Ein absichtlich unterbrochener Ausgang wurde mit Testmodell nach einer Reparaturrunde korrigiert. Acht Räume, 16 Wegweiser im Export. 43 Node- und 68 Luau-Tests, fünf Beispiele, Website und drei identische Wiederholungen grün. 4/180 Benchmark-Kriterien belegt. 0 USD, kein echter Modell- oder Roblox-Lauf. Alle Spiele ungesehen. Für P1 fehlen API-Key und Budgetfreigabe, für P3/P4 Testzugang und Studio-Rechner.

- **Phase 5 • 17.12.2026 • P6 Offline-Messung** – 60 Prompts, zwölf Genres, 3/60 Referenzfälle mit Testmodell gebaut, 4/180 Kriterien bestanden, 176 offen. Identische Eingaben im getrennten zweiten Lauf per BM25 und Prüfsumme wiedergefunden, gleiche Specs und Simulationen, 30 → 0 Testmodell-Anfragen. Kein Nachweis für neue Prompts. 37 Node- und 68 Luau-Tests, fünf Beispiele und Website grün. Kosten 0 USD, alle Spiele ungesehen. P7 wartet auf Freigabe.

- **Phase 5 • 17.12.2026 • P5 lokal** – Eigener Monitor im Krankenhaus, prozedurale Armbewegung, Maskenmotiv und zwei Klangvorschauen. Freigabe und Wiedergabe von Bild und Audio in Roblox offen. 36 Node-Tests, 68 Luau-Tests. Kein Upload, 0 USD, ungesehen.

- **Phase 5 • 17.12.2026 • P4 vorbereitet** – Studio-Plan aus installierten Werkzeugschemata, acht Aufnahmepunkte, lokale Helligkeits- und Kontrastprüfung, Konsolenstatistik. 35 Node-Tests, 68 Luau-Tests, fünf Beispiele und Website grün. 0 USD. Wartet auf Windows/Mac, echte Clients, Sichtprüfung und OBS-Clip. Ungesehen.

- **Phase 5 • 17.12.2026 • P3 vorbereitet** – Aktuelle OpenAPI-Definitionen und Speicherweg geprüft. ProcessReceipt verwendet dieselbe Entscheidungslogik wie der Test mit doppelter Zustellung und Sitzungswechsel. 33 Node-Tests, 68 Luau-Tests, fünf Beispiele und Website grün. Kein Serverlauf, keine Veröffentlichung oder Käufe, 0 USD. Wartet auf Testspiel, Schlüssel und Freigabe.

- **Phase 5 • 17.12.2026 • P2 lokal** – Lune führt Custom-Module mit beschränkter Umgebung und simulierten Diensten aus. Fehler im Batterie-Test erkannt und in einer Runde durch die Programmiererrolle repariert. Story-Reihenfolge, Fluchtwege und vier Stunden Tycoon geprüft. 33 Node-Tests, 67 Luau-Tests, fünf Beispiele und Website grün. 0 USD, kein Roblox-Lauf, ungesehen.

- **Phase 5 • 17.12.2026 • P1 offline** – Messages mit sieben Werkzeugen, fünf Rollen, Reparatur pro Rolle und Kostenprotokoll. Krankenhaus und Tycoon mit festen Testantworten lokal grün, 30 Node- und 67 Luau-Tests, fünf Place-Builds. 0 USD, kein echter Modellaufruf. Alle Spiele ungesehen.

- **Aktueller Prüfstand Phase 5, 15.12.2026 (abends)** – Branches `codex/risebrick-engine` und `codex/risebrick-languages` in `claude/pensive-thompson-xc1jj1` zusammengeführt. Baustein-Fehler behoben: Türen schwingen/gleiten per Tween und teilen Schlüssel im Team (`teamKeys`), NPC-Sicht ignoriert das eigene Modell, sieht Spieler in Lampenlicht (`world/lighting-zones:Lit`), Ducken verkürzt die Sicht, Sprint ist nur in Bewegung hörbar, Verstecken mitten in der Jagd schützt nicht mehr. Sprint per Halten, Taschenlampe folgt der Kamera, Ducken senkt die Kamera. Startbildschirm beim Join (`ui/menu.startScreen`, Join-Cutscene wartet auf „Play“). Kampf trifft auch NPCs (`player/combat:Target`, Server wählt das Ziel, Steuerung gebunden; noch ohne Animationen). Fahrzeug-Eingaben sofort statt alle 0,15 s, WASD, Flugzeug-Bodenprüfung ignoriert eigene Teile. Bestenliste mit Roblox-Namen (live, nicht gespeichert). Stand: 26 TS-Tests, 67 Luau-Tests, luau-lsp mit Roblox-Typen, fünf Place-Builds und Website-Build grün. Weiter offen (P0): echte Agenten-Schleife mit Werkzeugen, Ausführen des generierten Codes, Assets/Sound/Animationen, Studio-Lauf und Sichtprüfung. Alle Spiele ungesehen, keine bezahlten Aufrufe.

- **Phase 5 • M7 lokal** – Job-API auf Loopback, persistente Warteschlange und Abbruch getestet. Fünf Chart-Aufträge im Nachtlauf mit 0 USD vorgemerkt. Kein VPS, kein Zeitplan, keine Dashboard-Änderung.
- **Phase 5 • M6 wartet auf Owner** – Studio-MCP-Treiber für Tool-Erkennung und lokale Screenshots. Planvalidierung geprüft. Keine echten Clients, Screenshots oder Vision-Bewertung.
- **Phase 5 • M5 wartet auf Owner** – Open-Cloud-Adapter für Testversionen und Luau-Logikcheck, drei Protokolltests grün. Kein Serverlauf, keine Veröffentlichung, kein Kauf.
- **Phase 5 • M4 lokal** – BM25-Kandidaten, Wiederverwendung mit Testmodell belegt, 60 Fälle in zwölf Kategorien. Offline drei Referenz-Bauten und vier von 180 Kriterien belegt. Rest offen. Keine API-Kosten.
- **Phase 5 • M3 lokal** – Prompt-CLI, Modelladapter, Reparaturgrenzen, Kostenlog und Simulation. Krankenhaus als Referenz erneut gebaut, Reparatur mit Testmodell geprüft. 16 TS-Tests, 57 Luau-Tests, fünf Beispiele und Website grün. Keine bezahlte Generierung oder Freigabe.
- **Phase 5 • M2 lokal** – GameSpec v2, Krankenhaus The Ninth Pulse, Manifest mit eigener Geometrie, Raumgraph und Prüfung der exportierten Wege. 10 TS-Tests, fünf Beispiel-Builds und Website grün. Audio- und Bildfreigaben, echte Shop-IDs und Studio-Prüfung stehen aus. Keine API-Kosten.
- **Phase 5 • M1 lokal** – 34 Bausteine im Katalog, 57 Luau- und 8 TS-Tests grün. Selene, luau-lsp, Rojo und Lune prüfen Horror-, Tycoon- und Flugzeug-Beispiele. Website-Build grün. Alle Places ungesehen, Koop, Persistenz, Käufe und Physik warten auf echte Roblox-Tests. Keine kostenpflichtigen Aufrufe.
- **Phase 1 erledigt.** Struktur und Medien-Hooks: siehe `README.md`.
- **Phase 2 erledigt.** Remotion-Projekt in `video/` mit eigenem `package.json`, Doku in `video/README.md`. Ist von Next-tsconfig und ESLint ausgeschlossen. Sounds werden synthetisiert (`video/scripts/generate-sfx.mjs`), nicht eingecheckt. Gameplay-Szene zeigt bis zu einem echten Clip einen Platzhalter; das Video ist deshalb noch nicht im Hero eingebunden.
- **Videos:** Der Owner hat die Remotion-Videos verworfen; Videos entstehen auf anderem Weg (nicht per Claude). `video/` bleibt als Referenz liegen. Auf der Website stehen klar markierte Platzhalter (Hero-Spielfenster); echte Clips nur über `lib/config.ts` (`media`) einhängen.
- **Redesign nach Phase 2:** Hero mit Hintergrund-Szene (`HeroScene`, nur CSS), Charts nach Dataviz-Regeln (`components/ui/AreaChart`, `Sparkline`, `StatTile`, `ActionPill`), alle Dashboard-Seiten überarbeitet. Lighthouse live (nach Umstellung auf echte Roblox-Daten): Mobile 97–98, Barrierefreiheit 100.
- Performance-Regeln für die Landingpage: große statische Teile als Server-Komponenten (z. B. `HowItWorks` → nur `HowSteps` ist Client), Sektionen in eigenen `<Suspense>`-Grenzen, Marquee per CSS statt Framer. Lokale Lighthouse-Werte gegen `next start` sind zu pessimistisch; gegen die Netlify-URL messen. Nach jedem `npm run build` den laufenden `next start` neu starten, sonst fehlt das CSS.
- **Echte Roblox-Daten (vorgezogen aus Phase 4):** öffentliche Endpunkte gekapselt in `lib/roblox/endpoints.ts` (Explore-API-Sorts mit Logging/Fallback, games, votes, icons, thumbnails). `npm run snapshot:roblox` schreibt `lib/data/roblox-snapshot.json` (Up-and-Coming + Top Trending, je 30). `lib/data/roblox-mechanics.json` = Claude-Analyse von 14 echten Spielen. Zugriff über `lib/data/trends.ts`. Trends, Ticker, „So funktioniert's“, Dashboard-Preview, Hero-Kontext und Generieren nutzen diese echten Daten (Label „Echte Roblox-Daten · Stand …“). `score`/`growth_24h`/`growth_72h` sind `null`, bis der Cron Verlauf gesammelt hat.
- Neue Felder für die Phase-3-Migrationen: `trend_games.root_place_id, subgenre, icon_url, thumbnail_urls, has_preview_video, roblox_created_at`; `trend_snapshots.up_votes, down_votes`.
- Roblox-Bilder (Icons/Thumbnails) werden nur in Trend-Ansichten als Referenz zum Originalspiel gezeigt und verlinkt, nie als „generiertes Spiel“. Vorschauvideos von Roblox sind nicht öffentlich ladbar und gehören den Creators: nur auf die Spielseite verlinken.
- Platzhalter für Spielfenster: `components/pipeline/BlockScene.tsx` (isometrische Block-Illustration, als „Illustration“ markiert).
- **Roblox-Look (Owner-Wunsch):** keine Pillen/runden Kästen mehr. Formsprache blockig: Tags `rounded-[5px]`, Punkte quadratisch, Karten max. `rounded-[12px]`, Buttons `rounded-[10px]` mit dunkler Unterkante (inset shadow) statt Scale-Hover. `rounded-full` nur für Blur-Glows, Chartpunkte und Spinner.
- Hero (beruhigt): ohne Eyebrow-Zeile („Für Roblox-Entwickler · ab 18“ ist raus, 18+ steht bei Preisen/Warteliste/Footer). Headline „Die KI baut den Roblox-Hit …“ setzt sich aus kleinen flachen Blöcken mit Noppen (wo oben frei ist) Schicht für Schicht von unten nach oben zusammen (leichter Versatz links → rechts). Danach blendet der echte Text ein. Roblox-Bezug kommt über die Noppen, nicht über Figuren oder Rahmen (blauer Studio-Auswahlrahmen wurde vom Owner verworfen). **Kein Bauarbeiter/Maskottchen, keine Funken, kein Squash** (Owner: sah „nach KI“ aus). Das Balken-Chart steigt GLEICHZEITIG mit dem Headline-Bau (Owner: nicht erst danach), dann zieht die Trendlinie zu „Platz 1“: das Script setzt `data-hold` auf `.hero-scene` (CSS-Animationen pausiert, solange die Schrift lädt) und `data-built`, sobald die ersten Blöcke fallen (Sicherheits-Release nach 2 s; ohne JS läuft das Chart normal). Technik: `components/landing/headlineBuild.ts` (selbstständige Funktion) läuft als Inline-Script vor der Hydration (`HeadlineBuildScript`, Muster aus `node_modules/next/dist/docs/app/guides/preventing-flash-before-hydration.md`; bei Client-Navigation per Effect). Glyphen werden auf ein Offscreen-Canvas gezeichnet und in Blöcke gesampelt; Zeilensegmente liegen als Zellen in EINEM Atlas-Bild (`toBlob`). Alles wird einmal vorberechnet und als WAAPI-Keyframes auf transform/opacity übergeben (Compositor) – kein JS pro Frame. Nicht wieder auf rAF/Canvas-Zeichnen pro Frame umstellen. Outline-Text ist ab dem ersten Paint sichtbar (LCP), CSS-Fallback nach 3 s, Reduced Motion = sofort fertig. Bars zur Mitte per Maske ausgeblendet, Mobil ohne Trendlinie.
- Keine animierten Elemente mit `filter: blur()`/`drop-shadow` (die Hero-Aurora mit blur(110px) drückte Handys auf ~10 fps); weiche Glows über mehrstufige Gradients.
- Grain-Textur nur als Inline-SVG (`components/ui/Grain.tsx`), nie als CSS-`background-image`: sonst wird sie LCP-Element und Lighthouse simuliert ~4 s LCP.
- Landing-Aufbau: Hero → Ticker → „So funktioniert's“ (`#so-gehts`, Server: 3-Schritte-Reihe + interaktive Demo) → Wochenreport (`#dashboard`) → Preise → FAQ → Warteliste. Showcase, HowSteps, HowVisuals, TiltOnScroll sind entfernt.
- **Interaktive Demo = Mechanik-Labor** (`#labor`, `MechanicLab`): echte Tycoon-Mechanik aus dem Snapshot + Theme wählen → Pipeline läuft live (beschleunigt, als „Demo“ markiert) → Bauplan (Block-Illustration, Core Loop, Monetarisierung, generierte Instanzen). Startet einmal beim Einscrollen, bei jeder Auswahl neu. Owner will keine leeren „Spiele-Slots“; echte Spiele später als eigene Sektion (Punkt 4, noch offen: zusammen mit echten Wachstumszahlen im Ticker).
- Dashboard-Sektion der Landing = nur die Wochenempfehlung (`WeeklyReport`, Client): Tabs mit 3 Beispiel-Spielen (update/keep/kill), CCU-Chart, Warum, Vorschlag, CTA.
- Block-Bausteine: `components/blocks/iso.tsx` (IsoCube, IsoBox, IsoStuds, BrickIcon).
- Mock-Daten (nur noch eigene Spiele, Empfehlungen, Pläne) liegen in `lib/mock/`, Typen in `lib/types.ts` (snake_case = Spaltennamen). Mock-Inhalte sind im UI mit „Demodaten“/„Beispielwert“/„Platzhalter“ markiert; diese Labels entfernen, sobald echte Daten angeschlossen sind.
- Next.js 16 mit `cacheComponents` + `partialPrefetching`: Client-Komponenten mit `useSearchParams` brauchen eine `<Suspense>`-Grenze.
- Reduced Motion immer über `usePrefersReducedMotion()` (`lib/hooks`) abfragen, nicht über Framers `useReducedMotion` (Hydration-Mismatch).
- **Design-System (nach Recherche „Premium UI statt Vibe Coding“):** Regeln stehen in `DESIGN.md` (verbindlich vor jeder UI-Arbeit lesen), Produktkontext in `PRODUCT.md`. Kurz: keine Eyebrows/Kicker, keine ALL-CAPS-Labels, keine „ · “-Metazeilen, kein „→“ auf Buttons, kein Gradient-Text, keine farbigen Glows/Spotlights/Border-Beams, keine Unicode-Icons (`components/ui/icons.tsx`), Mono nur für echten Code, Text ≥ 12px, Lime nur mit Bedeutung. Scroll-Reveals bleiben (Owner). Labor (`MechanicLab`) und Wochenreport (`WeeklyReport`) danach neu gebaut.
- **Design-Skills:** `.claude/skills/frontend-design` (Anthropic) und `.claude/skills/impeccable` (+ `.claude/agents/impeccable-*`). Impeccable-Hooks in `.claude/settings.json`. Prüfen: `IMPECCABLE_BROWSER=scripts/chromium-no-sandbox.sh .claude/skills/impeccable/scripts/impeccable detect http://localhost:3100/` (71 → 16 Funde; Rest: Geist, Ticker, Tipp-Cursor sind Spec-Vorgaben, Kontrast-Funde stammen von Elementen mitten im Scroll-Reveal – axe nach vollem Scrollen ist sauber). Ausnahmen in `.impeccable/config.json`.
- **Hero neu (Owner-Mockup, Dez. 2026):** Hintergrundbild `public/hero-world.jpg` (vom Owner geliefert; Roblox-Logo am Himmel wurde wegretuschiert, damit es nicht nach offizieller Partnerschaft aussieht), Headline linksbündig in 3 Zeilen (Block-Bau bleibt), darunter „Gerade ganz oben auf Roblox“: Top 3 der echten Trending-Liste, verlinkt auf die Spielseite. `HeroScene`, `HeroParallax`, `HeroMedia` sind entfernt (CSS `.hero-floor`/`.hero-horizon` nutzt noch die Warteliste). Das Prompt-Fenster ist nicht mehr im Hero.
- **„So funktioniert's“ neu (Owner: vorher zu detailliert):** `MechanicLab` = nur noch Vorher → Nachher (echtes Chart-Spiel links, „Dein Spiel“ als Illustration rechts, einzige Interaktion = Theme). Danach „Ein Satz reicht“ mit `PromptDemo` (Prompt tippt, 4 Schritte in einer Zeile, Timer, Ergebnis + CCU als Beispielwert). `PromptToGame` wird nur noch im Dashboard (Generieren) genutzt. Keine Logs, Explorer-Bäume oder Code mehr auf der Landing.
- **Performance mit Hero-Bild:** Das Bild ist jetzt LCP. Real gemessen ca. 1 s, Lighthouse simuliert (Mobil) 3,8–4,2 s, Score 80–83 (vorher 99). `headlineBuild` wartet auf `img[data-hero-bg]`, damit das Bild vor der Glyphen-Arbeit gezeichnet wird; Hintergrund mit fester Höhe (sonst CLS 0,16); Geist Mono ohne Preload (`lib/fonts.ts`). Offen beim Owner: auf Handys ohne Foto (Score wieder ≥ 90) oder Foto behalten.
- **Gaming-Look auf der ganzen Landing (Owner, Dez. 2026, „verschmilzt nicht, tote Hose“):** ersetzt die früheren Regeln „keine Pillen/Glows/Akzentwörter“ (DESIGN.md ist aktualisiert). Bausteine: Display-Schrift Montserrat (`text-display`), EINE Karte `.card-game` (+ `-hover`, `-accent`), `.pill-glass`, Pill-Buttons mit Lime-Glow, durchgehender Hintergrund `.page-world` in `app/(marketing)/page.tsx`, Überschriften mit einer Lime-Phrase. Nav = Glas-Pille mit Icons und aktivem Anker (`#top`, `#so-gehts`, `#themes`, `#preise`, `#faq`). „So funktioniert's“ = 3 Bildkarten + Theme-Showcase (`#themes`); `PromptDemo` ist entfernt, die Prompt-Animation lebt im Dashboard (Generieren). Render-Slots `art` in `lib/config.ts` (Prompts in `docs/bild-prompts.md`, Dateien in `public/art/`, immer als „Illustration“ markiert; ohne Bild → `BlockScene`). Alle vier Renders vom Owner sind eingebaut (Weltraum, Unterwasser, Dschungel, Finale = Warteliste).
- **Vereinfachung (Owner, Dez. 2026: „zu viel Data, soll einfach, schön, minimalistisch sein“):** Hero ohne Top-Trends-Panel (Trends nur noch im Ticker und in Schritt 1), Hero füllt den Bildschirm (`min-h-[100svh]`, Inhalt vertikal mittig). Mechanik-Labor entfernt (Owner: Sniper-Spiel → Weltraum-Tycoon ergab keinen Sinn); stattdessen `ThemeShowcase` (`#themes`): großes Render + Prompt-Satz + 3 Theme-Tabs. Wochenreport-Sektion = „Jeden Montag eine klare Ansage“ als Ursache → Wirkung zum Ausprobieren (`VerdictSimulator`, Client; Daten aus `DashboardPreview`): 1 Deine Woche (Spieler steigen / bleiben gleich / hauen ab, mit Zahl + Kurve) → 2 Trendforge prüft → 3 Ansage am Montag (Urteil groß + Satz + nächste Aktion). Owner verwarf vorher: 3 gleiche Karten mit Chart (Template-Look), Fotos mehrfach (billig – jedes Render nur einmal pro Seite), 8-Wochen-Chart-Story, Frage + Montags-Nachricht. Schritt 3 in „So funktioniert's“ zeigt die 3 Urteile mit „Updaten“ aktiv. `WeeklyReport` und `MechanicLab` sind gelöscht. Mock-Spiel 3 heißt jetzt „Dschungel-Tempel“ (passend zum Render).
- **Wochenbericht (historisch, ersetzt durch „Montags-Ansage final“ unten; Owner: Karten/Widget-Versionen alle „scheiße“, „ohne selber drücken“, „beim Scrollen switchen“, „Handy ultra realistisch wie iPhone“):** `VerdictSimulator` = Scrollytelling: links Überschrift + die drei Urteile als große Schrift (je `min-h` ~70svh, ein Satz „Spieler steigen. …“), rechts ein sticky Handy (`PhoneLockScreen`: Titanrahmen `.phone-metal`, Seitentasten, Island, Statusleiste, Schloss, Datum + Uhr 9:00 in SF-Schrift, Mitteilungsstapel unten, Taschenlampe/Kamera, Home-Indikator, Glas-Reflex; generisch, kein Hersteller-Logo). Welches Urteil die Leselinie kreuzt (IntersectionObserver, Desktop 50 %, mobil 78 %), ist aktiv: Wort farbig + Balken, Handy-Hintergrund und Mitteilung wechseln. Kein Timer, keine Buttons. Mobil: Phone (scale 0.62) klebt unter der Nav in einem Band mit Seitenfarbe, Text scrollt darunter; Phone + Liste müssen dafür im selben Eltern-Element liegen (`lg:contents`). Handy-Basis 300×616 px, skaliert über `--s`.
- **Smooth Scroll (Owner, iPad: Nav-Klick „kratzt/hakt“):** Lenis nur bei `pointer: fine`; Touch = natives Scrollen + CSS `scroll-behavior: smooth`. Nav-Versatz über `scroll-padding-top: 88px` (Lenis liest das mit, kein extra Offset). Anker-Klicks fängt `SmoothScroll` selbst ab (Lenis' `anchors` verhindert den nativen Sprung nicht → Flackern). `ButtonLink` mit `#…` rendert ein normales `<a>` (Next-`Link` springt sofort). Kein `backdrop-filter` auf `.pill-glass` (viele davon im laufenden Ticker = Ruckeln); aktiver Nav-Link per IntersectionObserver statt Scroll-Handler.
- **Wow-Pass (Owner: „10x Upgrade, wow“):** Hero filmisch per CSS-Scroll-Timeline (`.hero-zoom` Bild zoomt, `.hero-out` Text gleitet weg; nur wo `animation-timeline` unterstützt wird, sonst statisch). Die Sektion `Manifesto` (gepinnter Satz, Wörter leuchten beim Scrollen auf) hat der Owner verworfen („nicht cool“) und ist gelöscht – nicht wiederbringen. Schritt-Karten in „So funktioniert's“ mit Live-Mikroanimationen beim Einscrollen (`InView` setzt `data-inview`, CSS `.iv-fan/.iv-pop/.iv-rise/.iv-type/.iv-press`). Lime-Lesefortschritt unten in der Nav (`.scroll-progress`, Scroll-Timeline). Footer mit großem Schriftzug (`.footer-mark`, Text per CSS `content: attr(data-text)`, damit axe den Deko-Kontrast nicht meldet). Hero-Inhalt oben verankert (`pt-[max(7rem,calc(50svh-17rem))]`, nicht `items-center`) und Hintergrund `h-[100svh]`: sonst CLS, weil Absatz/Buttons per Streaming nachkommen und die animierten Ebenen als Shift zählen.
- **Roblox-Vibe (Owner, Dez. 2026: „krassen Roblox-Vibe, High Quality, alle geschockt“):** die UI spricht wie ein Roblox-Spiel. Bausteine in `globals.css` und `DESIGN.md`: Panels mit harter Unterkante (`.card-game`), Spielknöpfe, die beim Drücken einsinken (`.btn-game`, `.btn-game-dark`, in `Button`), statische Minis (`.btn-mini`, `.tile-dark`), Ziegel-Schrittnummern (`.brick`), Noppen-Baseplate in `.page-world::before`, Montserrat 900 für Überschriften, Lime-Phrase mit Spielzeug-Kante (`text-shadow`, automatisch in `h1–h3 .text-accent`), Preise als Shop mit Block-Icons (`BlockPile`), Hero-Zähler als HUD mit Block-Figur, Nav als Spiel-Topbar (ohne `backdrop-filter`). Kein Roblox-Logo, keine Builder Sans.
- **Handy-Wackeln (iPad):** das klebende Handy im Wochenbericht hat keine `backdrop-filter` mehr, liegt auf eigener GPU-Ebene (`translateZ(0)`, `backface-visibility`), und kein Eltern-Element darf `overflow: clip/hidden` haben (das `overflow-x-clip` sitzt deshalb auf Wrappern um die anderen Sektionen, nicht auf `<main>`).
- **Montags-Ansage final (Owner: gepinnte Scroll-Bühne „scheiße“, Scrollen „komisch“, soll „ganz simpel und minimalistisch erklären, wie der Wochenplan geht“):** `DashboardPreview` (Server) = links Überschrift + 3 Schritte mit Ziegel-Nummern (Jeden Tag gemessen → Montag, 9 Uhr → Eine klare Ansage mit den drei Urteil-Tasten + je ein kurzer Satz), rechts EIN stehendes Handy (`PhoneLockScreen`, Updaten-Mitteilung, kommt per `InView` rein) mit „Beispiel“-Unterschrift. KEIN Sticky, kein Scroll-Wechsel, kein Pinning mehr in dieser Sektion – nicht wiederbringen. `VerdictSimulator` ist gelöscht.
- **Themes (`ThemeShowcase`):** Beim ersten Reinscrollen ist das Feld dunkel und die erste Welt baut sich aus fallenden Blöcken auf (Owner-Wunsch); danach automatischer Wechsel (Ladebalken `.theme-timer` im aktiven Tab, 8 s; Pause bei Hover/Fokus/außerhalb des Screens; Reduced Motion = kein Auto-Wechsel, kein Bau). Bei jedem Wechsel tippt der Prompt, „Bauen“ wird gedrückt, die Welt fällt Block für Block ins Bild (`.block-tile`, untere Reihe zuerst; Kacheln nutzen `currentSrc` des geladenen `next/image`, Cover-Ausschnitt in px). Lädt die Seite schon auf der Sektion, steht das erste Bild sofort.
- Offen beim Owner: URL für die End Card (`url`-Prop, aktuell leer); Remotion-Lizenz für automatisiertes Rendern klären; Umfang von „Founding Dev“ (aktive Spiele, Generierungen) in `lib/mock/plans.ts`; Impressum/Datenschutz/AGB-Links im Footer.
- **Engine (Phase 5) gestartet (Owner, Dez. 2026: „alles können, Horror mit Cutscenes und Story, Flugzeug-Physik, kein Slop“):** eigenes Paket `engine/` (wie `video/` von Next-tsconfig und ESLint ausgeschlossen), Doku in `engine/README.md`. Fertig: GameSpec-Schema (`engine/src/spec.ts`), Bibliotheksformat mit Config-Prüfung und Abhängigkeitsreihenfolge (`library.ts`), Luau-Runtime-Boot (`engine/runtime/`), Rojo-Build → `game.rbxlx` (`build.ts`), Gates Selene + Rojo (`gates.ts`), erstes System `world/atmosphere`, CLI `npm run build-game -- <spec.json>`, 7 Tests. Werkzeuge: `cargo install rojo selene --locked`. GitHub-Downloads sind in der Cloud-Umgebung gesperrt; `engine/roblox.yml` (Selene-Std) ist deshalb aus dem Roblox-CDN-API-Dump erzeugt und eingecheckt. Danach vom Owner umgestellt: keine Genre-Pakete mehr, sondern selbstlernende Engine (Grundbausteine + Schleife + Bibliothek + Nachtschicht, siehe Phase 5).
- **Engine 5.1 begonnen (selbstlernender Ansatz):** Grundbausteine `core/signal`, `core/state` (Zustandsmaschine; Server betreibt optional Runden/Kapitel aus der Config, Attribute `RoundState`/`RoundTimeLeft` an `ReplicatedStorage.Trendforge`), `camera/sequence` (Cutscenes: Kamera-Punkte aus Config oder Map, Easing, Sichtfeld, Untertitel, Ereignisse, Kinobalken, Überspringen, `playOnJoin`, `Shake`), `world/atmosphere`. Regel: `shared.luau` ist abhängigkeitsfrei (reines Luau + `task`) und wird mit **Lune** getestet (`engine/scripts/test-luau.luau`, 16 Tests); Roblox-Dienste nur in `server.luau`/`client.luau`. Gates: Spiel = Selene + Rojo + Place-Struktur (Lune liest das `.rbxlx`, `scripts/inspect-place.luau`); Bibliothek = Selene ohne Warnungen + Luau-Tests (`npm run check-library`). Beispiel `engine/examples/horror-intro.json` (Intro-Cutscene, Kapitel, Jumpscare-Kleber als Custom-Modul). Werkzeuge: `cargo install rojo selene lune --locked`. Nicht in Studio geprüft (läuft hier nicht) – erster echter Test braucht den Rechner des Owners.
- **Name jetzt Risebrick (Owner, 14.12.2026):** Domain `risebrick.com` (bei one.com, DNS: A `@` → 75.2.60.5, CNAME `www` → `trendforge-preview.netlify.app`, HTTPS über Netlify). Website, Titel, Logo (`components/ui/Logo.tsx`: 1×3-Stein, dessen Noppen wie Balken steigen; Favicon `app/icon.svg`) umbenannt. Spec-Überschrift, `video/`, `engine/` und Ordnername heißen noch Trendforge. Domains vor Empfehlungen per RDAP prüfen, nicht mit dem GoDaddy-Tool (meldet vergebene Domains als frei).
- **Sektion „Trend nachbauen oder eigene Idee“ (`#modi`, `GameModesSection`, Server):** ein Panel, zwei Hälften mit „oder“ in der Mitte, je kleines Bild + Titel + ein Satz. Eine interaktive Version mit Baustein-Turm, Trend-Liste und Eingabefeld hat der Owner als „zu viel, zu extrem“ verworfen – clean und übersichtlich halten.
- **Warteliste überall (Owner, 14.12.2026):** Hero hat statt der Buttons das kurze Formular (`WaitlistQuick`: E-Mail + „Warteliste beitreten“ + 18+). Beim Scrollen erscheint unten die Leiste `WaitlistDock` (ausgeblendet über Hero-Formular, `#warteliste` und Footer; Klick klappt das Formular auf; X blendet sie aus). Nav-CTA heißt „Warteliste beitreten“: oben fokussiert er das Hero-Feld, sonst öffnet er die Leiste (`lib/waitlist-ui.ts`, gemeinsamer „eingetragen“-Zustand pro Tab). Speichert weiterhin nichts (`lib/mock/api.ts`), bis Supabase angeschlossen ist.
- **Anmelden ausgeblendet (Owner, 15.12.2026):** Link „Anmelden“ ist aus Nav und Footer raus, bis es echte Konten gibt (`/login` existiert weiter).
- **Warteliste per Resend, Double-Opt-in (15.12.2026):** Formulare (`WaitlistQuick`, `Waitlist`, Honeypot-Feld `website`) → `POST /api/waitlist` (prüft E-Mail + 18+) schickt die Bestätigungsmail (`lib/email/waitlist-email.ts`, dunkel, aber bewusst schlicht wie eine Systemmail: R-Icon `public/email/icon.png` + Wortmarke „risebrick“ als Text (Gmail-App invertiert im Dunkelmodus Farben, aber nie Bilder), ein Satz, ein Knopf, keine Werbe-Texte – das große Banner `public/email/banner.png` ließ Gmail sie unter „Werbung“ einsortieren; Banner nur für spätere Newsletter). Der Link `GET /api/waitlist/confirm?t=` trägt E-Mail + Plan HMAC-signiert (`lib/email/token.ts`, 7 Tage gültig) – vor dem Klick wird nichts gespeichert. Nach Klick: Kontakt in Resend + Segment „Risebrick Warteliste“, Weiterleitung auf `/warteliste/bestaetigt` bzw. `/warteliste/abgelaufen`. Client `lib/email/resend.ts` (fetch, Idempotency-Key). Env: `RESEND_API_KEY`, `WAITLIST_SECRET`, `RESEND_WAITLIST_SEGMENT_ID`, `SITE_URL`, optional `WAITLIST_FROM` (Namen in `.env.example`). Resend-Domain `risebrick.com` (eu-west-1) braucht DNS-Einträge bei one.com, sonst schlägt der Versand fehl. Nach Bestätigung bekommt der Owner eine kurze Mail (`lib/email/notify-email.ts`, Reply-To = neue Adresse) an Env `WAITLIST_NOTIFY_TO` (nur auf Netlify gesetzt, nie im Code); Fehler dabei blockieren die Eintragung nicht. Später (Phase 3) zusätzlich in Supabase speichern.
- **Impressum + Datenschutz (15.12.2026):** `/impressum`, `/datenschutz` in `app/(legal)` (eigenes Layout mit Logo, „Zur Startseite“, Footer mit `home="/"`). Owner-Angaben zentral in `lib/legal.ts`; fehlende Pflichtangaben erscheinen sichtbar als „… fehlt“ – nicht deployen, solange `legalComplete` false ist. Datenschutz beschreibt den echten Stand (Netlify, Resend, Roblox-CDN-Bilder, sessionStorage, keine Cookies/Analyse) und muss bei Supabase/Stripe/OAuth ergänzt werden. Weitere Mails an die Warteliste brauchen einen Abmeldelink. AGB kommen mit Stripe.
- **E-Mail-Adressen (Owner: international, kein Deutsch):** Absender `hello@risebrick.com`, Reply-To und Impressum `contact@risebrick.com`, Kunden `support@risebrick.com`. Kein noreply@. Empfang über Resend-Inboxen (Receiving aktiv und verifiziert, MX `@` → `receive-euw1.forge.rmta.net`, Priorität 0). Inboxen: `contact@` und `support@` (Plan erlaubt nur 3 Inboxen, die dritte gehört zu einem anderen Projekt); `hello@` hat keine eigene Inbox, Antworten laufen per Reply-To in `contact@`.
- **Dashboard neu (Owner, 14.12.2026: „nach Kategorien Trend nachbauen und alleine bauen, geil, smooth, clean“):** gleicher Spiel-Look wie die Landing. Rahmen: Sidebar mit Gruppen Start / Bauen (Trend nachbauen, Eigene Idee) / Verwalten (Meine Spiele, Abo), Plan-Kachel mit Ziegel-Slots; mobil Kopfleiste + feste Tab-Leiste unten. Routen (Menüpunkt „Aus Trend bauen“, Listen-Knopf „Daraus bauen“): `/dashboard` = Start („Was baust du heute?“, zwei Wege-Karten + Spiele-Zeilen), `/dashboard/trends` (Bestenliste, „Nur bereit zum Nachbauen“ standardmäßig an) → `/dashboard/generate?mechanic=` (`TrendBuilder`, Schritte Trend wählen → Dein Dreh → Bauen: Vorbild + „Diese Mechanik übernimmst du“ (So spielt es sich, So verdient es Geld), dann Pflichtfeld „Was ist dein Dreh?“ (`TypingField` + Knopf „Vorschlag“, der einen fertigen Dreh einsetzt), darunter „Das ist anders als beim Vorbild“ (Dreh, Name, Welt und Map, Items/Preise/Menüs, Code, Icon und Thumbnails) und der Hinweis auf den Ähnlichkeits-Check vor dem Veröffentlichen. Knopf „Bauen“), `/dashboard/idea` (`IdeaBuilder`: ein Satz + Genre-Kacheln). Beispiele tippen sich selbst ins leere Feld und löschen sich wieder (`TypingField`), statt Vorschlags-Chips (Owner). Start-Karten laufen in Schleife (`ModeCardLoops`): „Trend nachbauen“ = Trend-Karussell, rückt alle 1,5 s eine Zeile hoch, das Gleiten selbst dauert 0,9 s (Owner: Wechsel langsam, Pause kurz); startet, sobald ein Pixel sichtbar ist, mittlere Zeile im Fokus; „Eigene Idee“ = Idee tippt sich, „Bauen“ wird gedrückt, Balken füllt sich, Genre leuchtet, Text löscht sich. Nur transform/opacity, Pause außerhalb des Bildschirms, Reduced Motion = Standbild. Beide Builder nutzen `BuildPanel` (Vorschau baut sich auf, Timer bis 8:42, 4 Schritte, als Demo markiert) und `BuildSteps`. Urteile zentral in `components/dashboard/verdict.ts` (`VERDICT`, `gameArt`). Meine Spiele = je Spiel Zahlen + Chart links, Montags-Ansage rechts; Abo = Plan-Panel mit Slots + Shop-Karten mit `BillingSwitch` aus `PricingPlans`. `StatTile`, `ActionPill`, `GenerateForm` sind gelöscht. Neue Klassen: `.input-game` (eingesunkenes Feld), `.dash-plate` (Noppen-Hintergrund).
- **Kein Nachbauen (Owner, 15.12.2026, nach Produktcheck `reports/Risebrick Produktcheck Trend nachbauen.md`):** Risebrick baut nie ein Spiel 1:1 oder „fast gleich“ nach. Übernommen wird nur die Mechanik, der eigene Dreh ist Pflicht, Name/Welt/Items/Preise/Menüs/Code sind immer neu, vor dem Veröffentlichen läuft ein Ähnlichkeits-Check (Titel, Bilder, Aufbau). Die Option „Fast gleich“ ist gestrichen. Wording: „Aus einem Trend bauen“, nicht „nachbauen“/„recreaten“. Offen beim Owner: Hero-Headline („… auf Platz 1 nach – in Minuten“) umformulieren, Montags-Ansage nach oben auf die Dashboard-Startseite, ein Genre (Tycoon/Simulator) als MVP.
- **Icons und Thumbnails (Owner, 15.12.2026):** fester Schritt im Bau-Ablauf, aus echten Screenshots des generierten Spiels (Playtest in Studio) plus Vorlage (Titel mit Kontur, Figur), kein Bild-KI-Abo (kein OpenAI). Roblox stuft Spiele herunter, deren Bilder mehr versprechen als das Spiel.
- **Builder-Seiten neu (Owner, 15.12.2026: „cleaner, smoother, krasser“):** `TrendBuilder` und `IdeaBuilder` = ein Eingabefeld im Composer-Stil (`TypingField` mit `bar`: Zeichenzähler, „Vorschlag“, „Bauen“ im Feld). Trend: kleine Vorbild-Leiste („Wechseln“), dann „Was ist dein Dreh?“, darunter EIN Panel „Bleibt: die Mechanik“ | „Wird neu“ (Häkchen ploppen nacheinander ein) + Ähnlichkeits-Hinweis. `BuildPanel` = Bühne: Welt im Leerlauf gedimmt und wechselt beim Tippen (`.stage-in`), beim Bauen fällt die Welt Block für Block ins Bild (gemeinsamer Helfer `components/blocks/tiles.ts`, auch von `ThemeShowcase` genutzt; ohne Render hebt sich ein Vorhang), HUD mit Timer + aktuellem Schritt + Ziegel-Fortschritt, am Ende „Fertig gebaut“. Die Landing-Sektion `#modi` bleibt wie sie war (Umbau dort wurde verworfen).
- **Als Nächstes (Owner, 15.12.2026):** Engine (Phase 5) in einer neuen Sitzung, Bauauftrag mit Prompt und Meilensteinen in `engine/HANDOFF.md`. Ziel: komplette High-End-Spiele (Shop, Cutscenes, 3D-Bewegung, Schatten, Sonne, alles), ein Bau darf auch mehrere Stunden dauern.
