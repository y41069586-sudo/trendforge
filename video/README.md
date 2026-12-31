# Trendforge Launch-Video (Remotion)

18-Sekunden-Launch-Clip, gesteuert über Props. Dieselbe Komposition rendert 16:9 (Landingpage) und 9:16 (TikTok, Reels, Shorts).

```bash
cd video
npm install            # erzeugt dabei auch die Sounds (public/sfx)
npm run studio         # Remotion Studio zum Ansehen/Anpassen
npm run render:all     # out/launch-16x9.mp4 + out/launch-9x16.mp4
```

## Szenen (30 fps)

| Zeit | Szene | Was passiert |
| --- | --- | --- |
| 0–4 s | Typing | Nachbau der „Generieren“-Seite, Kamera fährt per `spring()` auf das Eingabefeld (Zoom 1 → 1,6 mit leichter Handkamera-Drift), Mauszeiger gleitet auf einer Bezier-Kurve rein, Prompt tippt sich unregelmäßig, Tastengeräusche |
| 4–5 s | Enter | Cursor zum Button, Klick mit Ripple und Scale-Down, Kamera-Push, Whoosh |
| 5–9 s | Loading | Zoom raus aufs Dashboard, Pipeline hakt sich ab, Timer bis `timerEnd`, schnelle Kameraschnitte zwischen den Schritten mit Motion Blur, Riser |
| 9–16 s | Spawn | Zoom durch den Bildschirm (Scale + Blur + Flash-Frame) ins Gameplay, langsamer Kameraflug, CCU-Zähler oben |
| 16–18 s | End Card | Logo, Claim, URL (Fade über `@remotion/transitions`) |

Zeiten zentral in `src/timeline.ts`, Kamera-Keyframes in `src/scenes/UiScene.tsx`. Für 9:16 hat jeder Keyframe einen eigenen Zoom (`zv`), damit das Hochformat gefüllt ist.

## Props pro Variante

Schema in `src/schema.ts` (Zod, in Remotion Studio editierbar). Beispiele in `variants/`.

| Prop | Bedeutung |
| --- | --- |
| `prompt` | Text, der in Szene 1 getippt wird |
| `gameTitle` | Name des Spiels (Gameplay-HUD) |
| `gameplayClip` | Pfad relativ zu `public/` (z. B. `clips/space-tycoon.mp4`) oder https-URL. Leer = klar markierter Platzhalter „Gameplay folgt“ |
| `ccuStart`, `ccuEnd` | CCU-Zähler in Szene 4 |
| `ccuIsExample` | `true` = Label „Beispielwert“. Nur bei echten Zahlen auf `false` setzen |
| `timerEnd` | Endwert des Pipeline-Timers, `"m:ss"` |
| `voiceoverScript` | Sprechertext. Leer = kein Voiceover, keine Untertitel |
| `voiceoverAudio`, `voiceoverCaptions` | Werden von `npm run voiceover` gesetzt |
| `format` | `"16:9"` oder `"9:16"` |
| `claim`, `url` | End Card. `url` leer = ausgeblendet |

```bash
npm run render:variant -- variants/space-tycoon.json              # beide Formate
npm run render:variant -- variants/space-tycoon.json --format=9:16
```

## Gameplay-Clip

Nur echte Aufnahmen von Spielen, die Trendforge wirklich generiert hat (Roblox Studio Playtest, OBS, 60 fps). MP4 nach `public/clips/` legen und `gameplayClip` setzen. Der Clip wird stumm, bildfüllend (`cover`) und mit leichtem Kameraflug gezeigt; mindestens ~7 s Länge.

## Voiceover (optional, ElevenLabs)

```bash
ELEVENLABS_API_KEY=… ELEVENLABS_VOICE_ID=… npm run voiceover -- variants/space-tycoon-voiceover.json
```

Erzeugt `public/voiceover/<variante>.mp3` und Wort-Timings (`.json`) aus dem Character-Alignment des Endpunkts `text-to-speech/{voice}/with-timestamps` und trägt beides in die Variante ein. Untertitel erscheinen groß und mittig mit Hervorhebung des gesprochenen Worts. Ohne generierte Timings werden die Untertitel gleichmäßig über das Video verteilt (für Vorschau ohne Audio). Das Skript ist gegen die API-Doku geschrieben, aber noch nicht mit einem echten Key gelaufen.

Das Musikbett wird bei Voiceover automatisch leiser.

## Sounds

Alle Sounds (Tasten, Klick, Whoosh, Riser, Impact, Check-Ton, Musikbett) werden von `scripts/generate-sfx.mjs` synthetisiert, keine fremden Samples, keine Lizenzfragen. Sie liegen nicht im Git und entstehen bei `npm install` bzw. `npm run sfx`.

## Video auf die Landingpage bringen

Erst sinnvoll, wenn `gameplayClip` eine echte Aufnahme ist:

```bash
npm run render:16x9 && npm run publish:web
```

Kopiert Video + Poster nach `../public/video/`. Danach `heroVideo` und `heroPoster` in `../lib/config.ts` setzen.

## Rendern ohne Internet

Remotion lädt beim ersten Rendern eine Chrome Headless Shell. Wo das nicht geht, eine vorhandene angeben:

```bash
REMOTION_BROWSER_EXECUTABLE=/pfad/zu/chrome-headless-shell npm run render:all
```

## TikTok-Waitlist-Ad (`WaitlistAd`, 1080×1920, 60 fps, 47 s)

Englischer Werbeclip für die Warteliste: schwarz/lime, Roblox-Look (Bausteine, Noppen, Spielknöpfe), Untertitel Wort für Wort im Takt der Stimme.

- Code: `src/ad/` (`WaitlistAd.tsx` Szenen, `kit.tsx` Bausteine, `Caption.tsx` Untertitel, `words.ts` Wort-Timings der Stimme).
- Stimme: ElevenLabs-Bibliotheksstimme „Liberty X – Transatlantic Global Narration“ (`eleven_v4`), Datei `public/voiceover/waitlist-risebrick-cta.mp3` (nicht eingecheckt, bezahlte API-Ausgabe): Take 1 plus neu gesprochener Satz „…building Risebrick.“ (`rb-take1.mp3`, per ffmpeg an 15,76 s eingesetzt) und neuer Schluss „Join the waitlist at risebrick.com. Or just comment tool and I'll send you the link.“ (`rb-cta-a.mp3`, ab 42,84 s in der Pause vor „Join“ angesetzt; früher wurde mitten im „J“ geschnitten, das knackte). Neue Stimme = neue Wort-Timings (Whisper) in `words.ts`.
- Musik: selbst synthetisiert (`scripts/generate-ad-beat.mjs` → `public/sfx/ad-beat.wav`), Drop auf „Risebrick“ (17,28 s).
- Alle Grafiken sind Illustrationen; Diagramme sind als „Example“ markiert, kein Fake-Gameplay.
- Rendern: `npm run render:ad` (URL unter dem CTA: `--props '{"url":"trendforge.gg"}'`). Danach Lautheit für TikTok angleichen:
  `ffmpeg -i out/waitlist-ad.mp4 -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:a aac -b:a 192k out/waitlist-ad-tiktok.mp4`
- Standbilder zum Prüfen: `node scripts/ad-stills.mjs <ordner> 1.5 12.6 …` (Sekunden).

## Blender-Version von MonsterTown (`MonsterTownBlender`)

Dieselbe Szene wie `MonsterTown`, aber in Blender (EEVEE) gerendert: Remotion legt nur noch Untertitel, Pause-Karte, Blitze und Ton darüber.

1. Animation exportieren: `node blender/export-monster.mjs` (Chromium spielt die three.js-Szene Bild für Bild ab, schreibt `blender/out/frames.jsonl` + `assets.json`; ca. 1 min).
2. Szene bauen: `blender -b --python blender/build_scene.py` → `blender/out/monster.blend` (Farben, Stadt-Hintergrund und Wolken kommen erst hier dazu).
3. Rendern: `blender -b blender/out/monster.blend -a` (1080×1920, 60 fps; ohne GPU ca. 6 s pro Bild bei 1 Sample, also ca. 4 h). Mit `use_overwrite = False` lässt sich ein abgebrochener Lauf fortsetzen (vorher leere Platzhalter-Dateien löschen).
4. Bilder zu `public/blender/monster-plate.mp4` kodieren (`ffmpeg -framerate 60 -i f_%04d.png -c:v libx264 -crf 14 -pix_fmt yuv420p`) und `MonsterTownBlender` rendern.

`blender/out/` und `public/blender/` sind nicht eingecheckt.

## Money-Serie mit Maskottchen (`MoneyEp1`, 1080×1920, 60 fps)

Eine Folge = Stimme (ElevenLabs) + Wort-Timings + `src/money/epN.ts` + Beat-Cues (`epN-beat.json`) + Maskottchen-Cues (`epN-mascot.json`: Layout groß/Ecke, Gesten, Gesichter, jeweils ab einem gesprochenen Wort).

Maskottchen (eigene Geometrie, keine Roblox-Assets), Skripte in `mascot/`:
1. `blender -b -P mascot/build.py -- <dir>/mascot.blend`: Figur, Rig mit Ellbogen, Licht, Kamera (960×1200, Alpha).
2. `python3 mascot/gen_anim.py --words … --voice … --cues … --vo 0.08 --end <s> --fps 30 --out <dir>`: Mund aus der Lautstärke der Stimme, Blinzeln, Nicken, Gesten über Federn (Schulter führt, Ellbogen und Hand folgen weicher); schreibt `anim.json` und ein Gesicht pro Bild.
3. `blender -b <dir>/mascot.blend -P mascot/anim.py -- <dir> <frames-out> 1 <n> 100 12`: Render (CPU, ca. 3 s pro Bild).
4. Bilder nach `public/mascot/epN/m_0001.png …` (nicht eingecheckt); `MoneyShort` setzt sie pro Szene groß oder in die Ecke.

## Lizenz

Remotion ist frei für Einzelpersonen und Firmen mit bis zu 3 Mitarbeitern (Stand der Lizenzseite am 12.12.2026). Darüber braucht es eine Company License. Ob automatisiertes Massen-Rendern (tägliche TikToks per Skript) unter „Remotion for Automators“ fällt, ist auf der Lizenzseite nicht eindeutig: vor der Automatisierung bei Remotion klären. Die Schrift Geist liegt unter der SIL Open Font License bei (`public/fonts`).

## „Two things“ (`TwoThings`, 1080×1920, 60 fps, 40 s)

Claude ist das Gehirn, Risebrick der Builder: App laden, MCP verbinden, ein Satz, Warteliste. Format wie die How-to-Shorts (weißes, animiertes Grid, Schritt-Leiste, Zahlen-Stein, Slab-Captions, Maskottchen unten), Motion Graphics neu (`src/two/`). Alle UI-Szenen und das Mond-Diorama sind Illustrationen und so markiert.

1. Stimme: `public/voiceover/two-things.mp3` (ElevenLabs, nicht eingecheckt), Wortzeiten in `src/two/words.json`.
2. Gesten: `python3 src/two/cues.py` schreibt `cues.json`, danach `mascot/gen_anim.py … --fps 60` und `mascot/anim.py` (Bilder nach `public/mascot/two/m_####.webp`). Schnell und kostenlos: `anim.json` nach `src/two/` kopieren und pushen, dann rendert `.github/workflows/mascot-render.yml` die Bilder auf bis zu 20 GitHub-Rechnern (`mascot/render_shard.py`, Größen in `src/two/segments.json`) und legt sie als Artefakte ab. `--tips` exportiert Finger-, Handflächen- und Kopfpositionen nach `src/two/tips.json`. Posen: `mascot/poses.py`, Kontaktbogen: `mascot/posesheet.py`.
3. Requisiten: `mascot/props.py -- logo|claude|moon <out> <start> <end> <pct> <samples>` und `mascot/hands.py` nach `public/props/…`; `props.py -- moon --track src/two/moon.json` exportiert die Blueprint-Linien. Zusätzlich `../public/hero-world.jpg` nach `public/props/` kopieren. Hook: acht Thumbnails echter Roblox-Spiele aus `lib/data/roblox-snapshot.json` als `public/props/games/0–7.jpg` (720×405, nicht eingecheckt, Rechte liegen bei den Creators).
4. Musik: `node scripts/generate-short-beat.mjs src/two/beat.json`. Standbilder: `node scripts/two-stills.mjs <out> 0.33 24 104 …`.
5. `npx remotion render TwoThings out/two-things.mp4`, danach Lautheit auf −14 LUFS.

## „One sentence“ (`OneSentence`, 1080×1920, 60 fps, 33,5 s)

Hook: ein getippter Satz zerfällt in Steine und wird zum Spuk-Hotel, danach Idee, Plan, Bau, Warteliste. Gleiches Format und gleicher Ablauf wie „Two things“, alles in `src/one/` (`words.json`, `cues.py`, `layout.json`, `segments.json`, `beat.json`). `episode()` in `src/two/kit.tsx` liefert Wortzeiten, Figur und Untertitel für eine Aufnahme.

- Requisiten: `mascot/props.py -- hotel <out> 1 460 100 8` nach `public/props/hotel`, `-- plan <out> 1 246 100 5` nach `public/props/plan`, `-- hotel --track src/one/hotel.json` für die Beschriftungen. Beides sind Illustrationen und im Video so markiert.
- Figur und Hotel rendert `.github/workflows/mascot-render.yml` nach einem Push von `src/one/anim.json`.
- Standbilder: `COMP=OneSentence node scripts/two-stills.mjs <out> 0.33 1 60 …`. Video: `node scripts/two-render.mjs <out> OneSentence one 15`, danach zusammenfügen und auf −14 LUFS bringen.

## „Create Roblox games with AI“ (`CreateWithAi`, 1080×1920, 60 fps, 33,6 s)

Look und Bausteine vom erfolgreichsten Clip (`src/guide/Guide.tsx`), neue Geschichte in `src/ai/` (`words.json`, `cues.py`, `layout.json`, `segments.json`, `beat.json`). Stimme `public/voiceover/create-with-ai.mp3` und Thumbnails `public/props/thumbs`, `public/props/games` sind nicht eingecheckt.

- Figur: `python3 src/ai/cues.py`, danach `mascot/gen_anim.py … --vo 0.1 --end 33.6 --fps 60`, `src/ai/anim.json` pushen, der Workflow `mascot-render.yml` rendert die Bilder.
- Video: `node scripts/two-render.mjs <out> CreateWithAi ai 28`, danach zusammenfügen und auf −14 LUFS bringen.

## „How to make a Roblox game with AI“ (`LavaObby`, 1080×1920, 60 fps, 46,8 s)

Gleiche Bausteine wie `CreateWithAi`, eigene Geschichte in `src/lava/`. Stimme `public/voiceover/lava-obby.mp3` (nicht eingecheckt), keine Musik. Figur: `python3 src/lava/cues.py`, danach `mascot/gen_anim.py … --presets src/money/mascot-presets.json --vo 0.1 --end 46.8 --fps 60`. Video mit `node scripts/two-render.mjs <out> LavaObby lava 36`.

## „How to make a Roblox horror game with AI“ (`HorrorGame`, 1080×1920, 60 fps, 31,8 s)

Eigene Geschichte in `src/horror/`, Studio-Klicks kommen aus `StudioClicks` (`src/lava/LavaObby.tsx`). Stimme `public/voiceover/horror-game.mp3` (nicht eingecheckt), keine Musik. Grusel-Geräusche: `python3 src/horror/sfx.py`. Figur: `python3 src/horror/cues.py`, danach `mascot/gen_anim.py … --presets src/money/mascot-presets.json --vo 0.1 --end 31.8 --fps 60`. Video mit `node scripts/two-render.mjs <out> HorrorGame horror 6`.

## „How to make Roblox games with Claude“ (`StealDragon`, 1080×1920, 60 fps, 34,5 s)

Eigene Geschichte in `src/steal/`, Titelwörter und Bildreihen kommen aus `src/horror/HorrorGame.tsx`, Studio-Klicks aus `src/lava/LavaObby.tsx`. Stimme `public/voiceover/steal-dragon.mp3` (nicht eingecheckt), keine Musik. Figur wie beim Horror-Clip mit `--end 34.5`. `anim.json` ist aus mehreren Läufen zusammengesetzt (Einstieg und Risebrick-Teil neu, der Rest vom ersten Lauf); nach einem neuen Lauf von `gen_anim.py` alle Bilder neu rendern. Video mit `node scripts/two-render.mjs <out> StealDragon steal 6`.

## „How to make your first Roblox game with AI“ (`FirstGame`, 1080×1920, 60 fps, 29,8 s)

Eigene Geschichte in `src/first/`. Laden, Pizza und Theke sind SVG im Code, die Blockfiguren kommen aus `src/steal/StealDragon.tsx` (`Guy`). Stimme `public/voiceover/first-game.mp3` (nicht eingecheckt), keine Musik. Figur mit `--end 29.8`. Video mit `node scripts/two-render.mjs <out> FirstGame first 6`.

## „How to create a Roblox game with AI“ (`TrainGame`, 1080×1920, 60 fps, 31,4 s)

Wüstenzug in `src/train/`, Zeichnungen (Zug, Gleise, Wüste, Kalender, Code-Wand) in `art.tsx`. Stimme `public/voiceover/train-game.mp3` (nicht eingecheckt), keine Musik. Figur mit `--end 32.4`. Video mit `node scripts/two-render.mjs <out> TrainGame train 6`.

## YouTube-Langvideo „How to make Roblox games with AI“ (`Volcano`, 1920×1080, 60 fps, 5:34)

Eigene Geschichte in `src/volcano/`: `island.ts` zeichnet die Insel auf Canvas, `actors.ts` die Figuren, `kit.tsx` die eine große Fläche mit Kamerafahrt (statt Schnitten), `scene*.tsx` die Szenen, `Sound.tsx` Stimme und Geräusche (keine Musik). Vor der langen Tonspur läuft 2,8 s der gesprochene Titel (`Title`, `LEAD`, `TITLE` in `sceneHook.tsx`, Stimme `voiceover/volcano-title.mp3`): Zeit 0 ist der Start der Tonspur, der Titel liegt in negativer Zeit, darum bleiben alle anderen Teile gleich. Alle Zeiten hängen an `words.json`; `Line` und die Szenenliste brechen ab, wenn eine Wortzeit falsch gewählt ist. Stimme `public/voiceover/volcano.mp3` ist nicht eingecheckt. `shows.json` ist von Hand nachgebessert, nicht neu mit `cues.py` erzeugen.

- Figur: 40 Teile über `mascot-render.yml` (`src/volcano/anim.json`, `segments.json`), Bilder nach `public/mascot/volcano`.
- Video: `node scripts/volcano-render.mjs <out> 60`, Ton mit `… 60 sound`, danach zusammenfügen und auf −14 LUFS bringen.
- Thumbnails: `COMP=VolcanoThumb node scripts/two-stills.mjs <out> 1 1 2`. Bild 2 („FREE PROMPTS“) und Bild 3 („NO CODE“) schnell rendern: `npx remotion bundle --public-dir=<Ordner nur mit fonts und den genutzten m_*.webp>` (sonst werden über 7 GB `public/` kopiert), dann `npx remotion still <bundle> VolcanoThumb out.png --frame=2`.

## YouTube-Video „Keyboard Empire“ (`KeyboardEmpire`, 1920×1080, 60 fps, 2:35)

Bewusst anderer Stil als alle Clips davor: himmelblaues Studio, eine 3D-Tastatur, eine Sache pro Bild, Instrument Sans, eine durchgehende Kamera.

- `mascot/keyboard.py` baut Tastatur und danach die Insel-Map mit Berg, Häusern, Schloss, Shop, Fabrik und Tastenfeld (bpy, Cycles). Jedes Bild hängt nur von der Zeit ab, Teile lassen sich beliebig verteilen. Kamera: `CAMK`/`CAMK2` (Winkel, Höhe, Abstand, Ziel), Spline und Glättung in `cam_at`.
- `src/keys/words.json` = Wortzeiten der Stimme, Zeitbasis für 3D **und** Schnitt. Die Tippzeiten stehen in `kit.ts` (`TYPED`) und gleich in `keyboard.py` (`typing`).
- `scripts/keys-capture.cjs` fotografiert die echte Website Buchstabe für Buchstabe (`public/keysui`, nicht eingecheckt) und schreibt `src/keys/ui.json`.
- 3D-Bilder: `.github/workflows/keyboard-render.yml` startet beim Push von `keyboard.py` und rendert die Bilder ab 2056 (Teile 4–119 von 120; Teile 0–3 lokal: `python mascot/keyboard.py <ordner> <2056 + teil> 9330 120`). Danach als JPG nach `public/props/keys/k_0000.jpg`.
- Die Stunde (ab Sekunde 36): Zeiten über `b2()` (zählt Wörter ab „now.“) in `kit.ts` und `keyboard.py`, Einblendungen in `src/keys/Hour.tsx`. `show(o, t, s, b, out)` = Objekt wächst bei `t`, verschwindet zu Beginn der Stunde, kommt bei `b` wieder und geht bei `out`.
- Warteliste: `node scripts/keys-waitlist.cjs` fotografiert die echte Startseite mit getippter Beispieladresse (schickt nichts ab).
- Stimme: `public/voiceover/keyboard.mp3` (ElevenLabs, nicht eingecheckt).

## YouTube-Video „How to Make Roblox Games With Claude“ (`CakeStreet`, 1920×1080, 60 fps, 5:26)

Kein Umschnitt der alten Videos: Bonbonfarben, Instrument Sans plus ein kursives Serifenwort, 3D-Objekte statt Kästchen, eine Bewegung nach der anderen. Der 3D-Film läuft nur in fünf kurzen Stellen.

- `src/cake/words.json` = Wortzeiten der Stimme. Jede Szene holt ihre Zeit mit `say("gesprochene wörter", k)`; `mascot/cake.py` benutzt dieselbe Regel, so passen 3D und Schnitt immer zusammen.
- `kit.tsx` (Bühne mit Übergängen, `Say` = Text Wort für Wort zur Stimme, `Toy` = 3D-Objekt, `SkillFile`, `Chat`), Szenen in `partOne.tsx` bis `partFour.tsx`, Reihenfolge in den Listen `ONE` bis `FOUR`.
- 3D-Objekte: `mascot/toys.py` → `public/props/toys/*.webp`; `src/cake/toys.json` = wo das Objekt im Bild steht (für den Schatten).
- Nur ein Stück neu rendern: `node scripts/cake-render.mjs <ordner> public 4800-6101`. Am 26.12. kam bei 1:25 „Or click the link in my bio.“ dazu, alles danach liegt 102 Frames später. Schon gerenderte 3D-Bilder tragen noch die alten Nummern.
- 3D-Film: `.github/workflows/cake-render.yml` startet beim Push von `mascot/cake.py`, Artefakte nach `public/props/cake/`.
- Seite im Bild: echte Fotos von `/skill` in `public/props/site/`.
- Testbilder: `node scripts/cake-stills.mjs <ordner> public 0.5 12,30.5`; Rendern in Teilen: `node scripts/cake-render.mjs <ordner> public no3d` und `… 3d`.
- Ton: `node scripts/cake-sound.mjs > events.json`, dann `python3 scripts/cake-mix.py events.json ton.wav` (Stimme `public/voiceover/cake.wav`, keine Musik).
- Thumbnails: `CakeThumb`, Bild 0 bis 2.

## YouTube-Video „How to Make Roblox Games With Claude (FREE SKILL)“, neue Fassung (`Host`, 1920×1080, 60 fps, 5:14)

- Zeitbasis ist die Stimme: `scripts/host-voice.py` setzt die Pausen und schreibt `src/host/words.json`. `say("gesprochene wörter")` holt überall die Filmzeit (Schnitt, 3D, Ton).
- `src/host/kit.tsx` (Bausteine), `partA.tsx` (Anfang bis Schritt 2), `partB.tsx` (Schritt 3 bis Ende), `Host.tsx` (Flächen, Bewegungsunschärfe: `blur` Teilbilder pro Bild).
- 3D: `mascot/host.py`, Mund aus `scripts/host-mouth.py`. `mascot/host-job.json` ändern und pushen startet `.github/workflows/host-render.yml` (40 Rechner, Bilder als Artefakte, 3 Tage).
- Film: die Lauf-Nummer in `src/host/film-job.json` eintragen und pushen startet `.github/workflows/host-film.yml`. Ergebnis ist das Artefakt `host-film` ohne Ton.
- Ton: `python3 scripts/host-mix.py stimme48k.wav ton.wav` (Stimme und leise Geräusche, keine Musik). Untertitel: `python3 scripts/host-srt.py out.srt`.
- Testbilder: `node scripts/host-stills.mjs <ordner> <public> 0.5 12,30.5`. Bildschirme aus der Roblox-Doku in `public/props/dog/` (Quellen dort).

### Katzen-Film (`Cat`, 5:30)
- Look, Schrift und Schnitt kommen vom Kuchen-Film (`src/cake/kit.tsx`: Bühnen, Text Wort für Wort, Übergänge). Eigene Teile in `src/cat/kit.tsx`, Szenen in `partOne.tsx` (Anfang bis Inhalt der Datei), `partTwo.tsx` (Schritt 2 bis Lieblingsstelle), `partThree.tsx` (Schritt 5 bis Ende). Alle Skripte kennen den Film: `FILM=cat` (srt), `COMP=Cat` (stills, render).
- Anfang mit drei echten Spielen (Aufrufe vom 15.12.2026): eigene Aufnahme, `scripts/cat-open.py` setzt sie 19,8 s vor die alte Stimme und schreibt `src/cat/words.json`. `shots.json` zählt weiter ab dem alten Anfang (`OFF` in `kit.tsx`), deshalb `LIST=1` in `mascot/garden.py` nicht neu laufen lassen.
- Ton: `python3 scripts/cat-mix.py stimme48k.wav ton.wav`, die Schnitte holt es sich über `scripts/cat-cuts.mjs` aus den Szenen.
- 3D: `mascot/garden.py` baut die Karte aus `src/cat/place.json` und `none.json` nach, freigestellte Dinge `mascot/garden-toys.py` → `public/props/cattoys/` (im Repo, sonst fehlen sie beim Render).
- Render: Nummer des 3D-Laufs steht in `src/cat/film-job.json`, `take` erhöhen und pushen. Ergebnis: Artefakt `cat-film` ohne Ton, etwa 15 Minuten. Neue 3D-Bilder nur über `mascot/garden-job.json`.

## YouTube-Video „How to Make Roblox Games With Claude (FREE SKILL)“ (`Dog`, 1920×1080, 60 fps, 3:57)

Ruhige, sonnige Flächen, Instrument Sans, ein Gedanke pro Bild. Der Hund wächst nach jedem Schritt, die nächste Größe bleibt „???“.

- `scripts/dog-voice.py` setzt die Pausen und schreibt `src/dog/words.json` (Wortzeiten). `say("gesprochene wörter", k)` in Schnitt, 3D und Ton benutzt dieselben Zeiten.
- `src/dog/kit.tsx` (Bausteine: `Say`, `Block`, `Pup`, `Plate`, `Reveal`, `Scene`), Szenen in `partA.tsx` (Hook, Risebrick, Schritt 1 und 2) und `partB.tsx` (Schritt 3 bis Ende).
- 3D: `mascot/dog.py`. Was gerendert wird, steht in `mascot/dog-job.json`, ein Push dieser Datei startet `.github/workflows/dog-render.yml`. Die Artefakte `dog-*` nach `public/props/dog3d/`. `half` „0“ sind die geraden Bilder (30 pro Sekunde), „1“ die ungeraden, leer alle. `EVERY` in `kit.tsx` ist 2, solange nur gerade da sind, sonst 1.
- Einzelne Objekte und Hundeschleife: `SPRITES=1 python mascot/dog.py <ordner>` → `public/props/dog/`.
- Testbilder: `node scripts/dog-stills.mjs <ordner> <public> 0.4 12,30.5`. Schnelle Übersicht über alles: `node scripts/dog-render.mjs <ordner> <public> 0-23 15 0.25`, danach mit ffmpeg `tile` zusammenlegen. Fertig rendern: ohne die letzten beiden Zahlen.
- Ton: `python3 scripts/dog-mix.py ton.wav 0.24 1.1`. Musik und die meisten Geräusche entstehen dort im Code, also ohne fremde Lizenz. Die Musik hält beim Fehler und bei „And the dog?“ an.
- Look: sonniger Spaziergang (Himmelblau, Butter, Apricot, Minze, Creme), blaue Leine als roter Faden, Limette nur bei Risebrick und Hoodie, Rot nur beim Fehler. Die erste Fassung (Schwarz, Creme, Limette, Blöcke) fand der Owner „ki und vibe coded“, eine durchgehend animierte Fassung „wie ein Film“. Deshalb zeigen die Schritte echte Bildschirme, die stehen bleiben, mit Mauszeiger und Zoom (`Cam`, `Real` in `kit.tsx`).
- Echte Bildschirme in `public/props/dog/real/` und `page0.jpg`/`page1.jpg` (nicht eingecheckt). `page*` sind Aufnahmen von risebrick.com/en/skill. `real/` stammt aus Roblox/creator-docs (Lizenz CC BY 4.0), teils zugeschnitten und bearbeitet. Im Film steht „Screen: Roblox docs“, die Quelle samt Lizenz gehört in die Videobeschreibung.
- Stimme: `public/voiceover/dog.wav` (ElevenLabs, nicht eingecheckt).

## TikTok „How to create Roblox games with AI“ mit dem Sofa-Spiel (`CatchMyCouch`, 1080×1920, 60 fps, 47 s)
Anfang wie sein bester Clip (372.700 Aufrufe): großer Titel, zwei Bildreihen, Figur mittig, „Save this“, „Bro, you can’t even code“. In den Reihen stehen nur Spiele aus unserer Engine (`public/film/couch/own/`, aus `engine/concepts` und `engine/examples`, nicht eingecheckt), nie fremde. Dann drei Schritte durch Risebrick, dann unser Spiel „Catch My Couch!“, am Ende „Not out yet, join the waitlist“. Dateien in `src/couch/`. **Ruhig halten (Owner, 31.12.: „alles passiert Ultra schnell“):** immer nur eine Sache auf einmal, weiche Wege ohne Wackeln und Zoom-Stöße, kurzes Atemholen statt langer Pausen („zu starke Pausen“), das Spiel mit höchstens einem weichen Schnitt.
- **Stimme:** ElevenLabs „James“ (eleven_v4), langer Take plus neuer Anfang, der Zweifler ist „Liam“. `python3 src/couch/voice.py <take.mp3> <anfang.mp3> <zweifler.mp3>` lässt ihm sein Tempo, setzt kurze Pausen, wo das Bild sie braucht, und schreibt `words.json`. Für den Mund der Figur `couch.mouth.mp3` nehmen (ohne den Zweifler). Kostenloses Konto: keine kommerzielle Lizenz, vor dem Posten klären.
- **Spielszenen:** `engine/film-job.json` (Seed 2, 60 Bilder/s, Hochformat) → GitHub zeichnet → die Bilder nach `public/film/couch/g/#####.jpg`. Blender-Vorschau, nie Studio, steht so im Bild. Möbel, Laster, Karte, Codezeilen und Klänge stammen aus demselben Spiel.
- **Website:** echte Klicks und Tippen im lokalen Build (Demo-Konto `player@example.com`), Bild für Bild nach `public/film/couch/site/`. Das Spiel entstand aus derselben Idee über die Engine, nicht über genau diese Klicks, deshalb „Sneak peek“.
- **Figur:** `cues.py` → `anim.json` → `mascot-render.yml`. Rendern: `PARTS="0 1 … 11" node scripts/two-render.mjs <out> CatchMyCouch couch 12`, Ton einzeln mit `node scripts/two-sound.mjs <out.wav> CatchMyCouch`.
