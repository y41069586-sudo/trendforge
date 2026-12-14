# Bild-Prompts für die Landingpage

Vier Renders im Stil des Hero-Bilds (`public/hero-world.jpg`). Für Midjourney, Ideogram, Flux, GPT-Image oder Leonardo. Die Prompts sind auf Englisch, weil die Bildmodelle damit am besten arbeiten.

**So kommen sie auf die Seite:**
1. Bild als `.jpg` (Qualität ~85, max. 2400 px breit) nach `public/art/` legen, z. B. `public/art/theme-space.jpg`.
2. In `lib/config.ts` bei `art` den Pfad eintragen, z. B. `themeSpace: "/art/theme-space.jpg"`.
3. Fertig. Solange ein Slot `null` ist, zeigt die Seite die Block-Illustration.

**Wichtig für alle Bilder:**
- Kein Roblox-Logo, kein Schriftzug, keine echten Spiele oder bekannten Figuren. Sonst sieht es nach offizieller Partnerschaft oder Kopie aus.
- Die Bilder werden auf der Seite als „Illustration“ markiert. Echte Gameplay-Clips kommen später separat (siehe CLAUDE.md).
- Links unten etwas ruhige, dunkle Fläche lassen: Dort liegen Text und Labels.

## Gemeinsamer Stil (an jeden Prompt anhängen)

```
stylized blocky voxel 3D world, chunky low-poly blocks with soft bevels, Roblox-inspired blocky avatar style, cinematic lighting, soft volumetric light, rich but not oversaturated colors, high detail, octane render, depth of field, dark moody shadows, premium game key art, no text, no logos, no watermark, no UI
```

Negativ-Prompt (falls das Tool einen hat):

```
text, letters, logo, watermark, roblox logo, minecraft, UI, HUD, signature, blurry, deformed hands, extra limbs, photo-realistic human, cartoon flat 2D
```

## 1. Weltraum-Tycoon (`art.themeSpace`)

Format 16:9 (`--ar 16:9`). Wird in „So funktioniert's“ (Schritt 2) und im Labor bei „Weltraum“ gezeigt.

```
A blocky tycoon factory on a small floating asteroid platform in deep space, conveyor belts and block droppers producing glowing lime-green ore cubes, a small blocky avatar standing next to an upgrade button pad, a ringed planet and nebula in the background, purple and teal space light with lime-green glow from the ore, isometric three-quarter view from slightly above, calm dark space around the edges, [gemeinsamer Stil]
```

## 2. Unterwasser-Tycoon (`art.themeOcean`)

Format 16:9. Labor bei „Unterwasser“.

```
A blocky underwater research base tycoon on a coral reef, glass dome blocks, conveyor belts carrying glowing pearls and sea crystals, schools of blocky fish, a small blocky avatar in a diving helmet next to a machine, god rays from the surface, deep teal and blue water with lime-green bioluminescent accents, isometric three-quarter view from slightly above, dark deep water at the edges, [gemeinsamer Stil]
```

## 3. Dschungel-Tycoon (`art.themeJungle`)

Format 16:9. Labor bei „Dschungel“.

```
A blocky jungle temple ruin turned into a tycoon, stone block steps overgrown with vines, mine carts on rails carrying golden relic blocks, a small waterfall made of blocks, a small blocky avatar with an explorer hat, warm golden sunset light through the canopy, mist between the trees, emerald and amber colors with a few glowing lime-green crystals, isometric three-quarter view from slightly above, darker foliage at the edges, [gemeinsamer Stil]
```

## 4. Finale / Warteliste (`art.finale`)

Format 21:9 (`--ar 21:9`). Hintergrund der Warteliste, Text liegt links darauf.

```
A wide panoramic view over a huge blocky voxel world at night, many small tycoon islands and buildings glowing in the distance, a large cluster of glowing lime-green crystals on the right side, a blocky avatar seen from behind on a hill looking over the world, starry sky with soft aurora, the left half of the image calm, dark and empty for text, cinematic wide shot, [gemeinsamer Stil]
```

## Tipps

- Pro Prompt 4 Varianten erzeugen und die mit der ruhigsten linken Bildhälfte nehmen.
- Wenn das Modell Schrift ins Bild malt: „no text“ an den Anfang ziehen oder mit Inpainting entfernen.
- Alle vier Bilder mit demselben Seed oder derselben Style-Referenz (z. B. Midjourney `--sref` mit dem Hero-Bild) erzeugen, dann passen sie zusammen.

## 5. Logo Risebrick (App-Icon, Social-Profil, Hero-Variante)

Ziel: Man sieht sofort „Bau-Spiel aus Blöcken“ (Roblox-Welt) und „Risebrick“, ohne Roblox-Marke. Erlaubt sind generische Bauklotz-Formen und die Wörter „for Roblox developers“ als beschreibender Text auf der Website. **Nicht erlaubt:** Roblox-Logo, das gekippte Quadrat („Tilt“), das „O“-Quadrat, die Roblox-Schrift, Roblox-Rot, die Wörter „Roblox“, „Blox“ oder „Robux“ im Logo selbst. Sonst sieht es nach offizieller Partnerschaft aus (Roblox-Markenrichtlinien).

Grundform = das Zeichen auf der Website (`components/ui/Logo.tsx`): ein flacher 1×3-Baustein, dessen drei Noppen von links nach rechts höher werden wie Balken eines Charts.

**A. Bildmarke als 3D-Icon (1:1, `--ar 1:1`)**

```
App icon for a game-dev tool called "Risebrick": a single chunky toy building brick, 1 by 3 studs, glossy lime green (#A6FF4D) plastic with soft bevels, the three studs on top rise from left to right like the bars of a growth chart, the tallest stud on the right slightly glowing, centered on a near-black rounded-square background (#0A0B0D), subtle rim light, soft shadow under the brick, blocky voxel game aesthetic, premium 3D render, octane, clean, minimal, high detail, no text
```

**B. Logo mit Schriftzug (Querformat, `--ar 3:1`, am besten Ideogram oder GPT-Image, die Schrift sauber setzen)**

```
Horizontal logo lockup on a near-black background: on the left a small chunky lime-green toy building brick (1 by 3 studs) whose three studs rise left to right like chart bars; on the right the word "risebrick" in a heavy, rounded geometric sans-serif, all lowercase, white, tight letter spacing, with a subtle blocky 3D extrusion in dark green underneath like a toy brick edge, playful but premium game-studio branding, flat vector style, crisp edges, centered, plenty of empty space around, only the single word "risebrick", no other text
```

**C. Hero-Variante (16:9, `--ar 16:9`, für Social-Banner)**

```
The word "risebrick" built from chunky lime-green and white toy building bricks with studs, standing on a dark studded baseplate, a few loose bricks falling into place from above, behind it a faint rising bar chart made of stacked blocks, night scene, soft lime glow from below, cinematic lighting, blocky voxel game world style, premium game key art, only the single word "risebrick", no other text
```

Negativ-Prompt für alle drei:

```
roblox logo, roblox, blox, robux, tilted square, red, lego logo, minecraft, letters other than risebrick, watermark, signature, misspelled text, extra words, cartoon mascot, character, blurry
```

Hinweise:
- Schrift aus Bildmodellen ist oft leicht falsch. Für die Website den echten Schriftzug als Text bzw. SVG verwenden, das Render nur für Icon und Banner.
- Keine LEGO-Anmutung übertreiben (Noppen mit Schriftzug, LEGO-Rot/Gelb): auch das ist eine geschützte Marke.
- Der Roblox-Bezug entsteht über den Text daneben („KI-Spiele für Roblox-Entwickler“), das ist als beschreibende Nennung zulässig.
