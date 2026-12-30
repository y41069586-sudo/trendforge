# Übergabe an die nächste Sitzung (29.12.2026)

`CLAUDE.md` (Regeln) und `PLAN.md` (Etappen) gelten weiter, hier steht nur, was dort fehlt. Diese Datei löschen, sobald sie nicht mehr stimmt.

## Neuer Wunsch des Owners (30.12.)
Ein neues Spiel „komplett krass“: drei Ideen zur Auswahl, dann mit der Engine bauen. Zahlen aus den Charts vom 30.12. Vorgeschlagen:
1. **Don't Wake The House**: Umzugsfirma räumt nachts zu viert ein Haus leer, jedes Möbel hielt etwas wach oder fest.
2. **Too Close!**: Sturmjäger im Panzerwagen, je näher am Tornado, desto mehr Geld.
3. **Don't Move, Toy!**: Einer ist das Riesenkind mit riesigen Händen, die anderen Spielzeuge, die erstarren müssen.

Vor dem Bau in der Engine nötig: Figuren und Hände als Roblox-Charaktere (heute macht `scripts/human.py` runde Menschen).

## Der laufende Auftrag
**Zuerst `AUFTRAG.md` lesen.** Der Owner hat ihn am 28.12. gegeben: „KI und Engine bauen als Team richtige Spiele“, Pakete A bis L, danach der Beweis mit vier Spielen aus je einem Satz. „Eine Etappe pro Sitzung, dann fragen“ gilt dafür nicht. **Repariere die Engine, nie das einzelne Spiel.** Fertig sind A, B, C, D, F, G, H, K, L. Offen:
- **E:** es fehlt das Bild mit drei Spielen nebeneinander (`engine/bilder/auftrag-e/`).
- **I:** es fehlt die Entscheidung, ob echte gemeinfreie Aufnahmen dazukommen (`commons.wikimedia.org` ist im Netzwerk gesperrt). Alle Klänge sind ungehört.
- **J:** es fehlt das Bild mit fünf Ladebildschirmen und Lobbys.
- **Beweis:** vier Spiele, Stand 29.12., alle halbfertig. Weiterführen mit `engine/concepts/beweis/werkzeug/LIESMICH.md`:

| Spiel | Bau | Wo es steht | Als Nächstes |
|---|---|---|---|
| Freizeitpark | b1 | letzte Bildkritik offen (`critic-b28934`: vorher oder nachher besser) | Antwort, Vergleich mit dem Kern, Ende |
| Restaurant | r2 | alle Fähigkeiten neu, dazu ein Fisch, der ab dem zweiten Abend durch die Küche springt. 16 von 16 Szenarien bestanden, Bild und langer Test-Spieler damit noch nicht gelaufen | Bau neu starten, die Antworten sind schon eingetragen |
| Pilot | p2 | scheiterte nur an der alten 10-Minuten-Grenze des Test-Spielers (jetzt 30) | Bau neu starten |
| Ameise | a5 | fertiger Entwurf, Startbild fast nur ein Farbton | mit der neuen Engine neu bauen |

Danach je Spiel: Film vom Spielen, **ein** unabhängiger Kritiker als eigener Agent (nur dafür erlaubt, er sieht nur Satz, Bilder, Film), schwere Fehler in der Engine beheben, neu bauen, mit `scripts/keep.ts` ablegen. Zum Schluss `npm run check:all`, seit dem 28.12. nicht mehr ganz gelaufen.

Was die Engine nach jedem Bau gelernt hat, steht in `engine/concepts/beweis/gelernt.md`, jede Kritik als Regel mit Prüfung in `engine/research/verdicts.json`.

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
