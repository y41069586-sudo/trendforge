# Übergabe an die nächste Sitzung (1.1.2027)

`CLAUDE.md` (Regeln) und `PLAN.md` (Etappen) gelten weiter, hier steht nur, was dort fehlt. Diese Datei löschen, sobald sie nicht mehr stimmt.

## Hier weitermachen (1.1.2027, sein letzter Auftrag ist abgearbeitet)
**Auftrag war:** Engine und Website grün, Testlauf mit 450 Credits, blockierte Kunden, Suche und Planer, alle fehlenden Bausteine. 0 USD, kein Deploy, keine Agenten, kein einzelnes Spiel. Als Nächstes **den Owner fragen**, nichts Neues anfangen.

**Fertig (alles nur auf dem nachgebauten Server, in Studio ungesehen):**
- **21 neue Bausteine** (jetzt 173, 67 davon spielt `play.test.ts` im exportierten Spiel, diese alle): `npc/workers`, `npc/guests`, `npc/squad`, `world/pickups`, `world/machines`, `world/growing`, `world/disasters`, `world/puzzles`, `world/anomalies`, `world/endless`, `world/fishing`, `world/canvas`, `vehicle/ride`, `vehicle/rails`, `vehicle/tuning`, `ui/map`, `camera/photos`, `core/rhythm`, `story/endings`, `story/clues`, `core/clans`. `npm run needs`: 115 von 115. Das heißt nur „es gibt einen Baustein dafür“, grob nach Stichworten gezählt, nicht „alle 500 Spiele sind baubar“.
- **Suche, Planer, Rückfragen:** `research/lexicon.json`, `systemOf`, 29 neue Suchfragen. Rückfragen schlagen jeden Satzteil einzeln nach (`readyFor`). Beim Suchen sieht die KI auch `example.json`. Der Planer **ohne** Modell baut die neuen Bausteine nicht von selbst ein, deshalb stehen sie auch nicht in den festen Fragen.
- **Testlauf 450 Credits:** `npm run trial` (`-- --rehearse` läuft mit Skript, `-- --paid` nur nach seinem Ja und mit `RISEBRICK_TRIAL_APPROVED`). Urteil blind, Studio getrennt. Beschreibung: `engine/README.md`.
- **Blockierte Kunden:** Migration `20270104000000_our_faults.sql`, nur lokal geprüft. Eigener, harter Topf für unsere Fehler, danach Gutschrift, Verlängerung oder Rückzahlung zur Wahl, ein Mensch prüft. **Die Beträge stehen auf 0, bis der Owner sie festlegt**, dann bekommt jeder Betroffene sofort die Wahl.

**Ehrliche Grenzen:** Fahrgefühl von Reiten, Booten und Schienen hängt an echter Physik, die hier fehlt. Tuning gilt für Autos und Reittiere, nicht für Flugzeuge. Clans: Namen nur aus Wortlisten, rauswerfen und übergeben geht nur, wenn beide auf demselben Server sind. Freies Malen und Foto-Teilen muss man bei Roblox vermutlich im Inhalts-Fragebogen angeben (ungeprüft). Rhythmus: Treffer misst das Gerät, der Server begrenzt nur die Punkte.

**Gemessen an Commit `8b68a12`:** `check:all -- engine` 9 von 9 (879 Tests grün, 5 übersprungen, weil Blender hier fehlt), 678 Luau-Tests, `check:all -- site` 7 von 7 samt `npm run build`. Die Engine-Prüfung dauert rund 25 Minuten.

**Neu, sein Auftrag „mit api und brain verbinden, gib mir 450 credits“ (1.1., abends):** Testzugang ohne Stripe (`open_test`, Migration `20270105000000_test_access.sql`) und ein Engine-Rechner auf GitHub (`scripts/own-worker.mjs`, `.github/workflows/engine-worker.yml`). Mit Skript statt Modell geht der ganze Weg. Es fehlen nur seine Zugänge: Supabase, Claude-API-Schlüssel als GitHub-Secret, eine eigene Netlify-Seite. Schritte: `README.md` unter „Credits“. risebrick.com bleibt, wie es ist.

**Sparmodus (2.1., sein Auftrag „Kosten komplett krass optimieren“, nach über 2 € für ein unfertiges Spiel):** gilt beim Engine-Rechner für jeden neuen Auftrag, Beschreibung in `engine/README.md` „The thrifty way“. Erster echter Lauf (2.1., Horror): 2,97 $ statt 3,42 $ ohne Spiel, Bauschritt rund 4 statt 27 Cent, Ergebnis aber nur ein **Entwurf**: Die günstige KI hörte mit 2 $ Rest auf. Seitdem übernimmt dann die starke KI, und die Website nennt einen Entwurf nicht mehr fertig, sondern bietet „Weiterbauen“ an. Das ist **nur mit Skript geprüft**, Qualität ungesehen.

**Nachgebessert (2.1. morgens, „er hört immer auf, Kosten zu hoch“):** Die starke KI blieb nach dem ersten Blick bis zum Ende dran. Jetzt nur 8 Schritte, höchstens dreimal. Warum ein Auftrag aufhört, steht ab jetzt im Protokoll des Rechners auf GitHub (`[remote] ended`), der Grund für die Abbrüche davor ist **unbekannt**. Nur mit Skript geprüft, Ersparnis und Qualität ungemessen.

**Neu (2.1., „die Map ist klein, es soll ein komplettes Game sein“, ohne Räume-Regel):** Das Konzept muss jetzt je Idee festlegen, wie groß und wie viel (`size`, `amount`), und alles davon muss im Spiel zu sehen sein. Nur mit Skript geprüft. Kostet pro Bau mehr, wie viel ist ungemessen. Ein schon angefangenes Spiel bekommt das nur, wenn die KI sein Konzept nachträgt.

**Offen, nur mit seinem Ja:** der bezahlte Lauf, die Beträge im Topf, ein Blick in Studio, Migrationen auf der echten Datenbank.

**So prüft man einen Baustein** (in `engine/`, `RISEBRICK_TYPES` gesetzt): `lune run scripts/test-luau.luau <id>`, `node scripts/play-blocks.ts <ids> --more` (fünf bis sechs je Aufruf), `selene library`. Fallen: `core/save` nimmt keine Listen, nur Schlüssel aus Text. Jeder Knopf über `S.style:Button`. Spieler versetzen mit `core/kit:Put`. `vector3` in Einstellungen kommt als Liste an. Bewegungsnamen stehen in `player/motion/shared.luau`. `t.fits(name)` in `play.luau` misst, ob etwas auf ein Handy passt. Deckung eintragen: letzte Liste der Zeile in `research/needs.json`. Alle Bausteine zusammen: `node --test src/play.test.ts` (vier Gruppen, rund acht Minuten, im Hintergrund starten). Dort laufen fremde Runden, Boni und Gäste mit: Eine Probe zählt nur, was sie selbst ausgelöst hat. Einmal behobene echte Störung: Karten für alle verdeckten eine selbst geöffnete (`ui/card`). `core/save` kann jetzt auch Geteiltes (`:Shared`, `:Look`, `:Rank`, `:Top`), dort nie Spielerdaten ablegen.

## Zuerst lesen: der Entwickler (31.12.)
Neue Vorgabe des Owners: **„STOP WORKING ON INDIVIDUAL GAMES“**. Gebaut wird der Entwickler, der dann Spiele baut. Keine Schaufenster-Spiele mehr, kein Nachbessern einzelner Spiele von Hand. Braucht ein Spiel einen Eingriff von uns, fehlt der Engine eine Fähigkeit.

- **Fertig und im Kundenweg:** Ein Modell entwickelt das Spiel selbst (`src/developer.ts`, `src/workbench.ts`, `src/project.ts`, `src/deliver.ts`), mit Projektordner, 39 Werkzeugen, Notizbuch, Versionen, eigenen Bildern und einem Prüfer, der nicht mitgebaut hat. Beschreibung: `engine/README.md`, Kapitel „The developer“.
- **„Update bauen“** öffnet das alte Projekt und ändert es. Dafür Migration `20261231000000_continue.sql`, noch auf keiner echten Datenbank.
- **Bewiesen:** der Weg, mit einem von Hand geschriebenen Skript als Modell. **Nicht bewiesen:** ob ein echtes Modell damit gute Spiele baut, was es kostet und wie lange es dauert. Das zeigt erst ein bezahlter Lauf, den der Owner freigeben muss.
- **Kreativität über den ganzen Bau (31.12., Auftrag „AUTONOMOUS CREATIVE GAME DESIGN INTELLIGENCE“ und „throughout the ENTIRE development lifecycle“):** Vor der ersten Datei erfinden fünf getrennte Gespräche, ein Zweifler nimmt alles auseinander, eine Regie macht drei wirklich verschiedene Spiele daraus, Spieler wählen (`src/imagine.ts`). Danach ist jedes Versprechen der Idee ein Teil, das vor dem Bauen durchdacht, danach gespielt und von jemand Fremdem beurteilt wird. Schwaches bleibt offen, „fertig“ geht erst, wenn die Idee im Spiel angekommen ist. **Nicht bewiesen:** dass die Ideen dadurch besser werden. Dafür gibt es `npm run inventing` (Blindvergleich, liest ein Mensch), er braucht einen bezahlten Lauf.
- **Produkt-Vision in 17 Nummern (31.12., „mach wirklich jede Nummer 1 nach 1“, Nr. 15 besonders):** Neu im Kundenweg: Kundenvision mit Trennung von Wunsch und unserer Annahme (`src/vision.ts`), Weg des Spielers vor dem Bau und danach abgelaufen (`src/journey.ts`), „was hat niemand bedacht?“ mit wechselnden Fachleuten (`src/overlooked.ts`), Störproben (`src/trouble.ts`), Abnahme in drei getrennten Antworten (`src/acceptance.ts`). Auf der Website: einzelne Entscheidungen ablehnen, eigene Worte, Ideen bis 10.000 Zeichen (Migration `20270101000000_long_ideas.sql`, noch auf keiner echten Datenbank). **Nicht bewiesen:** dass ein echtes Modell gute Fragen stellt oder wirklich Fehlendes findet. Alles lief nur mit dem Skript-Modell.
- **„Ultimate Roblox Development Intelligence“ (31.12., 32 Kapitel):** Geprüft, was es schon gab, gebaut, was fehlte: komplette Roblox-Doku zum Nachschlagen (`src/manual.ts`), Filme statt Einzelbilder, Störproben für Szenen, Alleinspieler, volle Server, Schummler und Dauerlauf, Kosten je Phase und Rolle, Lernen aus eigenen Bauten (`src/learned.ts`, nie aus Kundenspielen), Prüfer je Fachgebiet mit Beleg (`src/judging.ts`), Test-Katalog mit 24 Aufgaben. Wie weit jede Fähigkeit belegt ist, steht als Tabelle in `engine/README.md`, „The developer“. Grundsatz daraus: Einzelne Beispielspiele sind verboten, gemessen wird mit Aufgaben, die niemand kennt.
- **Credits und Kosten (31.12., Auftrag „Production Credit System“, 24 Kapitel):** Kontobuch in der Datenbank, Reservierung vor jeder KI-Anfrage, Stripe-Rechnungen und Rückzahlungen, Anzeige für Kunden, Kostenbericht für Admins, geprüfte Stände werden wiederverwendet, Vergleich A bis E vorbereitet. Beschreibung: `README.md` „Credits“, `engine/README.md`. Fünf Migrationen (ab `20261231000000_continue.sql`) sind auf **keiner echten Datenbank**, Stripe nur nachgebaut. Alle Pläne mit Credits sind ausgeschaltet, weil die vorgeschlagenen Preise (29/49/79 €) von denen auf der Website abweichen: das entscheidet der Owner. Offen: ein bezahlter Lauf mit festem Höchstbetrag, vorher ist jede Ersparnis nur gerechnet.
- **Kosten senken ohne Qualität und Starter-Testlauf (31.12., sein Auftrag „Before authorizing any paid benchmark“):** Seltene Werkzeuge werden erst bei Bedarf geladen, mehrere Schritte laufen gebündelt bei uns (`together`), Unwichtiges kann als Stapel laufen, jede Anfrage lässt sich nachprüfen (`npm run audit`), Modellwahl mit amtlichen Preisen (`npm run routes`). `npm run starter` geht den ganzen Weg eines Starter-Kunden: `-- --rehearse` mit Skript (läuft, 0 USD), `-- --check` sagt, was fehlt, `-- --paid` startet **nur**, wenn der Owner `RISEBRICK_API_KEY`, `RISEBRICK_BENCHMARK_APPROVED=starter-10-usd:<Datum>` und `RISEBRICK_BENCHMARK_IDEA` selbst in den Umgebungs-Einstellungen gesetzt **und** im Chat Ja gesagt hat. Höchstens 1.000 Credits und 10 USD. Während des Laufs nichts am Spiel anfassen, danach nur die Engine verbessern. Bericht und Archiv sofort an ihn schicken, der Rechner wird gelöscht. Beschreibung: `engine/README.md` „The developer“.
- **29 € → 20 € und die Fähigkeiten-Suche (1.1., sein Auftrag „Risebrick-Brain.zip“):** Lokale Suche nach Bausteinen (DE/EN, Ausschlüsse, Abhängigkeiten), 32 fremde Projekte geprüft und **nichts** übernommen, drei neue Bausteine (`world/rooms`, `world/placing`, `core/minigames`), Rechnung in Mikro-Euro, Grenze je Abo-Monat (Migration `20270103000000_customer_month.sql`, auf keiner echten Datenbank), Kosten je Anfrage genauer, Vergleich L und P in `src/trial.ts` vorbereitet. **Nicht bewiesen:** jede Ersparnis und ob 350 Credits für ein ganzes erstes Spiel reichen. Der Owner muss entscheiden: 450 Credits für Starter, und die Steuerfrage mit einem Steuerberater klären.
- **Als Nächstes:** (0) der Starter-Testlauf nach seinem Ja, (1) Blindvergleich und Test-Katalog, sobald Geld freigegeben ist, (2) mehrere Gespräche gleichzeitig für große Spiele, (3) nach seinem Ja ein erster bezahlter Lauf mit festem Betrag, danach nur die Engine verbessern.

## 1 von 10 (30.12., spät)
Der Owner hat „Auge des Sturms“ (`concepts/beweis/pilot`) als Erstes unserer Spiele in Studio geöffnet: Fenster ging nicht weg, ins Flugzeug kam man nicht, gleich zu Beginn eine Wolke im Bild, alles tot. „Das ist wie ein Spiel auf Steam“, „Research komplett deep, erneuere dein komplettes Brain“, „Doors machst du erst, wenn du alles verstanden hast“. **Alle Spiele sind geparkt.**

- **Befund:** Der Fehler lag in unseren eigenen Regeln. 61 von 95 Einträgen in `verdicts.json` handelten von Modellen und Einzelheiten, 6 von anderen Spielern. Einzelkritik war zu breit gemacht worden.
- **Neu:** `research/essence.json` und `src/essence.ts`: 15 Gesetze, 10 Spielformen, 6 typische Fehler. Sie stehen bei jeder Rolle ganz oben. Jedes Konzept braucht jetzt `round` (was kommt wieder, was ist jedes Mal anders, wie verliert man, was sehen andere). Das Tor hat eine neunte Bedingung („Spiel zum Wiederholen und kein Film“, `foreignIn`). Sie findet nur grobe Fälle: „Auge des Sturms“ kommt durch, obwohl es 1 von 10 war.
- **Fehler aus Studio behoben:** Knöpfe gehen auch in Ego-Sicht (`Modal`), der Titel sperrt die Figur, helleres Licht, die Prüfung drückt jetzt mit gefangener Maus. In Studio nicht nachgeprüft.
- **Fehlt in der Bibliothek:** ein Lauf aus gemischten, vorbereiteten Räumen, eine Leiste für Dinge in der Hand, Ziehen und Ablegen auf markierten Feldern, Schrift über Dingen (Name, Wert). Genre-neutral bauen, nach seinem Ja.

## Leitender Wunsch des Owners (30.12., abends)
„Ich will nicht immer Spiele bauen, sondern die Engine und die KI und die Zusammenarbeit von denen komplett 100x verbessern: wie sie Roblox-Spiele bauen, wie die herausfinden, wie sie es bauen sollen, und wie es den User Spaß macht.“ **Also an der Engine arbeiten, Spiele nur als Beweis.**

Fertig: das **Spiel-Labor** (`src/fun.ts`, `engine/README.md` unter „Playing it“) und das **Gedächtnis** (`src/lessons.ts`, `npm run learn`). Ein Spiel von Hand messen: Spec mit `writeProject` + `rojoGate` bauen, dann `playFun(<game.rbxlx>, spec, { minutes: 3 })`, dauert 1,5 bis 4 Minuten.

**Bewegung vorausdenken** (`src/motion.ts`, `world/gait`, `scripts/check-walk.luau`): fertig, Anlass war „die Ameise trampelt nur“. Ursache war größer: Der Bau schmolz jeden Körper aus Teilen zu einem starren Stück, Beine konnten sich im Spiel nie bewegen. Jetzt Glied für Glied (`craftLimbs`, `craftRolling` in `src/craft.ts`). **Wetten auf den Spaß** (`src/bets.ts`): Im Bauplan sagt die KI vorher, an welchen Zahlen man den Spaß sehen wird, das Labor legt das Ergebnis daneben. Noch kein neues Spiel wurde damit von Anfang an gebaut. **Als Nächstes:** genau das einmal tun, und die Versuche der Regie (`try`) schneller machen.

**Roblox-Wissen (30.12., nachts)**, Auftrag „Recherchier komplett alles, ganz Roblox, mach Engine und KI damit ultra optimized“: 31.000 Spiele gemessen (`research/market.json`, `src/market.ts`, neu messen mit `scripts/market.py`), je Tätigkeit ein Nachschlagewerk (`research/playbook.json`), fünf neue Regeln aus Roblox' eigener Erklärung, wie Spiele empfohlen werden. Neue Bausteine: `world/cycle` (Tag, Nacht, Wetter ändern Lohn und Gefahr), `economy/rolls` (würfeln um Seltenes, ehrliche Chancen). Als Nächstes laut Zählung in 500 Spielen: eigene Fahrzeuge und Figuren anpassen (231), Minispiel-Runden (70), Duelle (52), Abstimmen (45). Der Beweis an einem neuen Spiel fehlt, die Rückfragen dafür gehören dem Owner.

**Geparkt: Don't Wake The House.** Der Owner hat es gewählt (jedes Möbel ein Wesen, alles allein tragbar, am Laster aufwachen, Ende bei Sonnenaufgang). Der Kern liegt in `engine/concepts/beweis/haus/kern/spec.json`. Ausbau, Film und Kritiker erst, wenn er es will. Rückfragen immer **ihm** stellen, nie selbst beantworten.

**Einzigartig denken (30.12., nachts)**, Wunsch „Horror-Spiele und Throw an Egg sind alle so unique, die Engine soll krass, gut und anders denken, aber es kommt auf den User an“: Vor den Konzepten steht jetzt der Einfall (`src/spark.ts`): ein Gesetz, aus dem Gefahr, Gewinn, Klang und Licht folgen, der erste Gedanke wird verworfen, wie weit es geht, richtet sich nach dem Wunsch. Nur mit mir als Modell geprüft, kein bezahlter Lauf.

**Catch My Couch!** (`engine/concepts/beweis/umzug/spiel/`, vom Owner gewählt): Kern fertig, alle Prüfungen grün, ungesehen, Klänge ungehört. Offen: sein Urteil, dann Ausbau. Seit 31.12. englisch, mit fertiger Datei `catch-my-couch.rbxlx` daneben (vorher lag hier versehentlich eine ältere Fassung). Neu bauen: `node scripts/change.ts concepts/beweis/umzug/spiel --place --out <Ordner>`. **Für ein Video:** in `engine/film-job.json` `{"films":[{"name":"couch","spec":"engine/concepts/beweis/umzug/spiel/spec.json","minutes":2,"mode":"follow","seed":1,"friends":2,"spans":"0-54,84-104","width":1280}]}` eintragen und pushen, GitHub zeichnet den Film (Lauf „Engine film“, liegt drei Tage als `film-couch`). Gute Momente mit diesen Werten: 3 s erster Volltreffer, 15 s hoher Turm, 35 s Klavier vom Dach, 45 s Ankunft, 50 s neues Stockwerk, 51 s Lampengeschäft, 90 s zweites Klavier. Das ist eine Blender-Vorschau vom Testspiel, keine Studio-Aufnahme, und muss so heißen.

## Der laufende Auftrag
**Zuerst `AUFTRAG.md` lesen.** Fertig sind die Pakete A bis L. Offen ist nur der **Beweis**: Die vier Spiele aus je einem Satz stehen in `engine/concepts/beweis/`, jedes mit Film und einem unabhängigen Kritiker. **Alle vier Kritiker sagten „noch nicht“.** Kleine Mängel kommen auf die Liste, neu gebaut wird nur, wenn ein Spiel kaputt oder unverständlich ist. **Repariere die Engine, nie das einzelne Spiel.**

Bekannte Mängel:
- **Pilot:** steigendes Wasser nicht zu sehen, Wolken wie glänzende Felsen, Schalternamen von Knöpfen verdeckt. Der Strömungsabriss steckt in `vehicle/deck`, kein Film zeigt ihn.
- **Ameise:** „She is coming“ ohne sichtbare Gefahr, Ankunft der Beere nicht zu sehen, 586.000 Dreiecke in einem Blick (Grenze 400.000). Film noch vor Händen und Figuren.
- **Restaurant:** Takt schwer zu verstehen, fast nur Falten, das „Führen“ aus dem Satz fehlt.
- **Freizeitpark:** wenig gruselig, der Schlüssel am Gürtel ist nie zu sehen, Schriften gemischt.

Filme zeichnen 20 GitHub-Rechner: `engine/film-job.json` ändern und pushen, Ergebnis liegt drei Tage als `film-<name>` am Lauf. Danach `node scripts/keep.ts <Bauordner> concepts/beweis/<spiel> [film.mp4]`. Gratis nur, solange das Repo öffentlich ist.

`npm run check:all` ohne `RISEBRICK_EYES=1` in der Umgebung und ohne schwere Arbeit daneben starten, sonst laufen echte Testbauten in ihre Zeitgrenze.

## Wo der Stand liegt
- Branch `claude/loving-volta-3ku7o9`, am 29.12. auf GitHub hochgeladen (der Owner hat es erlaubt). Ein Bundle ist nicht mehr nötig.
- Der Standard-Branch `claude/pensive-thompson-xc1jj1` ist alt. Zusammenführen und Pull Request nur mit Ja des Owners.

## So wird ein Spiel aus einem Satz gebaut
Im Ordner `engine/`: `node scripts/desk.ts start <Ordner> "<Satz>"` baut erst den Kern, mit `--on <kern>` das ganze Spiel darum. Fragen liegen in `<Ordner>/questions/<rolle>-<id>/<n>.request.json`, die Antwort kommt als `{"final": …}` in `<n>.answer.json`. `events.log` nennt die letzte Frage, am Ende steht `END`. Mit `RISEBRICK_EYES=1` sieht jede Rolle Bilder. Danach Film vom Spielen (`scripts/stranger.luau … film`), Kritiker, `node scripts/keep.ts <Bau> concepts/beweis/<spiel> <film.mp4>`.

## Was beim Owner offen ist
1. Das Repo ist öffentlich: auf privat stellen? Künftige Commits in diesen Branch hochladen ist seit 29.12. erlaubt.
2. Darf ein Spiel **privat** zu Roblox hochgeladen werden (Konto und Schlüssel mit Rechten für Assets nötig, auch für Figuren als echte Meshes und für Klänge)? Noch kein Spiel wurde in Roblox gesehen.
3. Klänge anhören, zu jedem wichtigen liegen zwei bis drei Fassungen im Ordner `klaenge` des Baus.
4. Urteile: „Keep It Flying!“, Horrorspiel und neuer Look, „Fahne“, Ei-Spiel, fünf Ideen aus Etappe 1 (mindestens 4 von 5 „würde ich spielen“?), fünf Blind-Paare in `engine/bilder/etappe-4/blind/`. `loesung.json` erst nach seiner Antwort verraten.
5. Zusammenführen in den Standard-Branch.

## Was beim Kontowechsel nicht mitkommt
- **Cloud-Umgebung „trendforge“:** im neuen Konto neu anlegen. Einrichtung: dieselben Schritte wie `scripts/setup-tools.sh`, Variable `RISEBRICK_TYPES=/opt/roblox/globalTypes.d.luau`. Netzwerk: Paketquellen und MCP-Server erlaubt, dazu bei Bedarf `devforum.roblox.com`, `thumbnails.roblox.com`, `tr.rbxcdn.com`, `i.ytimg.com`, `www.youtube.com`, `suggestqueries.google.com`, `risebrick.com`, `trendforge-preview.netlify.app`. Ohne sie laufen Bauen und Prüfen trotzdem.
- **ElevenLabs-Zugang:** lag als Secret in der alten Umgebung. Für nichts im Repo nötig, neue Aufnahmen kosten Credits und brauchen eine Freigabe.
- **Verbindungen** (GitHub, Netlify, Resend, ElevenLabs) muss der Owner im neuen Konto neu verbinden. Nötig ist nur GitHub.
- **Arbeitsdateien der alten Sitzung** (Einzelbilder, Hilfsskripte, Python-Quellen der Karte). Sie fehlen nicht: `spec.json` enthält das ganze Spiel.

## Handgriffe, die sonst Zeit kosten
Blender und Schriften für Bilder, Figuren und Filme (rund 1 GB, gehört nicht ins Repo). `bpy` 5.3.1 lief mit Python 3.13:
```bash
pip install --target /tmp/bpyenv bpy==5.3.1
export PYTHONPATH=/tmp/bpyenv FONTS=/tmp/fonts RISEBRICK_TYPES=/opt/roblox/globalTypes.d.luau
# FONTS: FredokaOne.woff2, LuckiestGuy.woff2, SpecialElite.woff2 aus den npm-Paketen
# @fontsource/fredoka-one, @fontsource/luckiest-guy, @fontsource/special-elite
```
Fertiges Spiel aus dem Repo neu bauen (geprüft, ergibt dieselbe Datei). Mit `bpy`, sonst fehlen die Meshes. Im Ordner `engine/`:
```bash
node --input-type=module -e '
import { readFileSync } from "node:fs";
const { parseSpec } = await import(process.cwd() + "/src/spec.ts");
const { writeProject, rojoBuild } = await import(process.cwd() + "/src/build.ts");
const b = writeProject(parseSpec(JSON.parse(readFileSync("concepts/schneider/spiele/dont-get-measured/spec.json", "utf8"))), "/tmp/spiel");
rojoBuild(b); console.log(b.placeFile);'
lune run scripts/check-client.luau /tmp/spiel/game.rbxlx
lune run scripts/check-story.luau /tmp/spiel/game.rbxlx solo   # allein, ohne „solo“ zu zweit
```
Video vom Spielen: `check-story.luau <Spiel> solo film <Ordner> <von-bis,…>` schreibt Momente als JSON, `SAMPLES=3 BOUNCES=2 node scripts/frame.mjs <json> <png> 960` macht daraus je Bild rund 5 Sekunden, höchstens vier gleichzeitig, danach ffmpeg.

- `check:all` immer im Hauptordner starten, dauert 7 bis 9 Minuten. Nichts Schweres daneben laufen lassen, danach die Ausgabe wirklich lesen.
- Eine Warnung von Selene lässt mehrere Engine-Tests scheitern.
- Prettier zusätzlich nicht über: `spec.ts`, `world-plan.ts`, `pipeline.ts`, `engine.test.ts`, `exterior.ts`, `quality.test.ts`, `reference.ts`, `scene.ts`, `shapes.ts`, `story.test.ts`, `world-pictures.ts`, `world.test.ts`, `world.ts`, `engine/README.md`, `research/*.json`.
- Text auf Schildern im Spiel englisch, Texte der Engine für Nutzer deutsch und englisch, `engine/README.md` englisch.

## Nachtrag 27.12.: Horrorspiel „Don't Get Measured“
Kritik des Owners: „drinnen im Haus ist zu eng und der Monster ist über die Decke er buggt manchmal auch alles 100x mal besser krasser mehr Roblox wie andere Horror Games“.
- Erledigt: Räume rund 20 % größer, Decken 22 bis 31 statt 17 bis 28, Türen 17 hoch (das Monster ist 14,65). Neue Regel in `src/story.ts`: Wer jagt, passt durch jede Tür und unter jede Decke. Allein und zu zweit lokal durchgespielt, **ungesehen**.
- Offen: „krasser, mehr Roblox wie andere Horror-Games“ (Monster gruseliger, Verfolgung, Licht, Schreckmomente). Das „Buggen“ ist sonst nicht nachgestellt, den Owner nach Stelle oder Aufnahme fragen.
- „Gegenstände verbessern, alles sieht KI aus“: sieben Möbel (Schrank, Sofa, Heizung, Nähmaschine, Hutständer, Schaukelpferd, Spind) neu als weiche Modelle in `site.figures`, Bild `engine/bilder/dont-get-measured/moebel.jpg`. Das ist der Weg für die übrigen (Theken, Regale, Kisten, Säulen, Palme). Die einfachen Teile in `site.models` nicht vergrößern: ein Haus darf 4200 Teile haben. Monster schneller (18,5) und hartnäckiger.
- Als Nächstes in der Engine: Möbel, die oft vorkommen, gleich so modellieren lassen (heute sagt `figureHow` in `src/figures.ts`, Möbel bleiben Teile).
- Lobby neu (27.12.): Spieltitel über der Fassade, riesige Schneiderschere mit Maßband (`Shears`), Puppenreihen, mehr Laternen. Kisten, Palme, runde Theke, Kasse modelliert. Bilder `lobby.jpg` (zeigt die einfachen Ersatzteile) und `moebel-2.jpg`. Noch Teile: Regale (Schuhe, Stoffe, Spielzeug, Flaschen), Lieferwagen, Absperrungen, Tische oben. Handy-Leistung ungemessen.
