# Übergabe an die nächste Sitzung (27.12.2026)

Für den Wechsel auf ein anderes Claude-Konto. `CLAUDE.md` (Regeln) und `PLAN.md` (Etappen) gelten weiter, hier steht nur, was dort fehlt. Diese Datei löschen, sobald sie nicht mehr stimmt.

## Wo der Stand liegt
- Branch `claude/loving-volta-3ku7o9`. Auf GitHub lag dort zuletzt der Stand vom 26.12. (rund 18 Commits zurück), weil der Owner das Hochladen noch nicht erlaubt hatte. Der ganze neue Stand steckt in der Datei `risebrick-stand.bundle`, die der Owner bekommen hat. Einspielen:
  ```bash
  git fetch origin claude/loving-volta-3ku7o9 && git checkout -B claude/loving-volta-3ku7o9 FETCH_HEAD
  git fetch <Pfad>/risebrick-stand.bundle claude/loving-volta-3ku7o9 && git merge --ff-only FETCH_HEAD
  ```
  Steht `engine/src/fitting.ts` schon auf GitHub, wurde inzwischen hochgeladen und das Bundle ist nicht nötig.
- Der Standard-Branch `claude/pensive-thompson-xc1jj1` ist alt. Zusammenführen und Pull Request nur mit Ja des Owners.
- **Offene Frage an ihn:** Darf der Stand in diesen Branch auf GitHub, wo ihn jeder öffentlich sehen kann?

## Letzter Auftrag des Owners
> „Ich habe dir jetzt 1000 Prompts gegeben, damit du alles verbesserst. Aber das sollte natürlich nicht so sein. Wenn jetzt einer zum Beispiel die Risebrick benutzen will, will er ja nur einen Prompt eingeben oder nur ein paar, damit das richtig gut rauskommt. Aber bei uns ist halt Flop. Was wir machen, das fixen.“

Ursachen und was gebaut wurde (Einzelheiten in `engine/README.md`, „One sentence“, „Trying on“, „Mending“, „Draft or done“):
1. Ein bloßer Satz landete auf dem alten, einfachen Bauweg. Jetzt: Satz → echte Spiele ansehen → 3 Konzepte → stärkstes → Bauplan (`src/sentence.ts`).
2. Niemand sah wichtige Dinge aus der Nähe an. Jetzt Anprobe mit blindem ersten Blick und bis zu drei Runden, auch Fahrzeuge im Ganzen von außen (`src/fitting.ts`).
3. Jede Kritik ging an den Kartenbauer. Jetzt an die Rolle, die es kann (`src/mend.ts`).
4. Spiele galten trotz offener Fehler als fertig. Jetzt „Entwurf“ mit Gründen, auch wenn ein Wunsch aus dem Satz fehlt (`unmet`).

**Probelauf:** Flugzeug-Satz ganz durch, Claude in allen Rollen, ein Teil der Antworten aus einem früheren Bau. Geprüft: Anprobe, Kritik, gezieltes Nachbessern, Bilder, alle Spielprüfungen. Vorher und nachher in `engine/bilder/anprobe/`. Das Ergebnis selbst ist nur der Kern (Flug mit Pannen), Auto, Check-in, Lobby und Stufen fehlen darin, deshalb heißt es jetzt Entwurf. Der zweite Anlauf mit freier Konzeptwahl wurde nicht zu Ende geführt.

**Prüfstand 27.12.:** `check:all` 14 von 14 grün, 480 von 480 Engine-Tests. Danach kam nur noch die Entwurf-Regel für fehlende Wünsche dazu, dafür liefen die betroffenen Tests einzeln, nicht noch einmal alles.

## Nächster Schritt
1. Den Owner um **einen neuen Satz** bitten, der nichts mit dem Flugzeug zu tun hat, und ihn mit `npm run desk` ganz durchbauen. Das ist der echte Test. Jeden Fehler in der Engine beheben, nicht im Spiel.
2. Größte Lücke: Aus einem Satz entsteht zuerst nur der Kern. Der Ausbau (Story, Lobby, Stufen) muss ohne weitere Prompts folgen, solange `unmet` noch etwas meldet.
3. Kleinere Funde: Die Flugprüfung ist wackelig (1 von 4 Läufen stürzte ab, obwohl alles repariert war, Zufall im Spiel ohne festen Startwert). Der Fotodienst von Wikimedia ist oft überlastet, dann fehlen Fotos.

## Was beim Owner offen ist
1. Urteil zum Cockpit und Flugzeug in „Keep It Flying!“ (`engine/bilder/keep-it-flying/`), zum Horrorspiel und zum neuen Look, zur „Fahne“ und zum Ei-Spiel.
2. Fünf Ideen aus Etappe 1: mindestens 4 von 5 „würde ich spielen“?
3. Fünf Blind-Paare in `engine/bilder/etappe-4/blind/`. `loesung.json` erst nach seiner Antwort verraten.
4. Darf ein Spiel privat zu Roblox hochgeladen werden (PLAN, Etappe 5)? Noch kein Spiel wurde in Roblox gesehen.
5. Zusammenführen in den Standard-Branch. Repo auf privat stellen, es ist öffentlich.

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
