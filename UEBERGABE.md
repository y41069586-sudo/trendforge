# Übergabe an die nächste Sitzung (26.12.2026)

Für den Wechsel auf ein anderes Claude-Konto. `CLAUDE.md` (Regeln) und `PLAN.md` (Etappen) gelten weiter, hier steht nur, was dort fehlt. Diese Datei löschen, sobald sie nicht mehr stimmt.

## Wo der Stand liegt
- **Alles liegt auf `claude/loving-volta-3ku7o9`.** Der Standard-Branch `claude/pensive-thompson-xc1jj1` ist rund 30 Commits älter und hat nichts, was hier fehlt. Eine neue Sitzung startet oft auf dem alten Stand, deshalb zuerst:
  ```bash
  git fetch origin claude/loving-volta-3ku7o9 && git merge --ff-only FETCH_HEAD
  ```
- Zusammenführen in den Standard-Branch hat der Owner noch nicht erlaubt. Kein Pull Request ohne Auftrag.
- Prüfstand: `check:all` lief einmal ganz, 13 von 14 grün, 1 Engine-Test rot. Der Test wurde an das neue Verhalten angepasst (`src/words.test.ts`: eine Holzkiste wird jetzt gearbeitet), danach lief der Engine-Teil ganz durch: 9 von 9, 436 von 436 Tests. Der Website-Teil war im ersten Lauf grün und wurde seitdem nicht geändert.

## Letzter Auftrag des Owners
> „Fix das das Blöcke Wände Boden Gegenstände einfach alles wenn man geht alles Schrank Regal alles sieht zu ki und blockig aus man checkt das ist vibecoded“

Gebaut für jedes Spiel (`src/craft.ts`, `src/building.ts`, `library/world/studs`) und an „Don't Get Measured“ gezeigt. Geliefert: `engine/bilder/dont-get-measured/spielen.mp4`, `vorher-nachher.jpg` und die Spieldatei. **Sein Urteil steht aus**, die letzte Frage an ihn war: „Sieht das für dich jetzt nach einem richtigen Spiel aus, oder stört dich noch etwas Bestimmtes?“

Bekannt und ihm gesagt:
- In Roblox ungesehen. Aussehen der Materialien auf den Meshes, Ladezeit und Handy-Leistung unbekannt. Die Datei hat rund 23 MB. `CreateDataModelContentAsync` steht im API-Dump, das Verhalten in Roblox ist ungeprüft.
- Im Video haben einige Schneiderpuppen noch die alte kugelige Form, in der Spieldatei nicht.
- Ältere fertige Spiele bekommen den neuen Look erst beim Neubau.
- Stimme und Klänge hat noch niemand angehört.

## Was beim Owner offen ist
1. Urteil zum Horrorspiel und zum neuen Look, zum Film `engine/bilder/etappe-6/`, zum Look der „Fahne“ und zum Ei-Spiel.
2. Fünf Ideen aus Etappe 1: mindestens 4 von 5 „würde ich spielen“?
3. Fünf Blind-Paare in `engine/bilder/etappe-4/blind/`. `loesung.json` erst nach seiner Antwort verraten.
4. Darf ein Spiel privat zu Roblox hochgeladen werden (Weg ohne PC: PLAN, Etappe 5)? Das ist der wichtigste nächste Schritt, weil noch kein Spiel in Roblox gesehen wurde. Nur mit ausdrücklichem Ja.
5. Zusammenführen in den Standard-Branch. Repo auf privat stellen, es ist öffentlich.

Danach, erst nach Rückfrage: Etappe 8 weiter (Timer und Runden, Verstecken mit Runden, Fangen, Zufallsrollen, Anpassen).

## Was beim Kontowechsel nicht mitkommt
- **Cloud-Umgebung „trendforge“:** im neuen Konto neu anlegen. Einrichtung: dieselben Schritte wie `scripts/setup-tools.sh`, Variable `RISEBRICK_TYPES=/opt/roblox/globalTypes.d.luau`. Netzwerk: Paketquellen und MCP-Server erlaubt, dazu bei Bedarf `devforum.roblox.com`, `thumbnails.roblox.com`, `tr.rbxcdn.com`, `i.ytimg.com`, `www.youtube.com`, `suggestqueries.google.com`, `risebrick.com`, `trendforge-preview.netlify.app`. Ohne sie laufen Bauen und Prüfen trotzdem.
- **ElevenLabs-Zugang:** lag als Secret in der alten Umgebung. Für nichts im Repo nötig, neue Aufnahmen kosten Credits und brauchen eine Freigabe.
- **Verbindungen** (GitHub, Netlify, Resend, ElevenLabs) muss der Owner im neuen Konto neu verbinden. Nötig ist nur GitHub.
- **Arbeitsdateien der alten Sitzung** (Einzelbilder, Hilfsskripte, Python-Quellen der Karte). Sie fehlen nicht: `spec.json` enthält das ganze Spiel.

## Handgriffe, die sonst Zeit kosten
Blender und Schriften für Bilder, Figuren und Filme (rund 1 GB, gehört nicht ins Repo). `bpy` 5.3.1 lief mit Python 3.13:
```bash
pip install --target /tmp/bpyenv bpy==5.3.1
export PYTHONPATH=/tmp/bpyenv RISEBRICK_EYES=1 FONTS=/tmp/fonts RISEBRICK_TYPES=/opt/roblox/globalTypes.d.luau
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
