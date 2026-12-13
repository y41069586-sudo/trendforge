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
