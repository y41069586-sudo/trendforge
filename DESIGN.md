# Design

The visual system for risebrick.com. Owner decisions are binding and marked **(Owner)**. Everything else is our own rule, written so the generic AI/template look does not creep back in. Research behind it: `reports/Premium UI statt Vibe Coding.md`.

## UI-Finish (Owner, 1.1.2027, Testbranch)
Geist für UI-Schrift, Buttons und Überschriften mit moderaten Gewichten; Montserrat bleibt am unveränderten Wortlogo. Kompakte flache Aktionsbuttons in Risebrick-Lime, dezente Hover- und Fokusringe. Dashboard und Anmeldung erhalten ruhigere Flächen, Eingaben und eine klare Profilnavigation mit Initialen und Icons. Die Regeln zu schweren Schlagschatten, extrudierter Schrift und Button-Kanten sind für diese Oberflächen entsprechend überholt. Landing-Artwork, Aufbau, Farben und alle Funktionen bleiben erhalten.

## World

A premium gaming tool for the Roblox creator economy. **Gaming-Look across the whole page (Owner, Dec. 2026)**, based on the owner's hero mockup: large rendered block worlds, glass navigation with icons, strong lime with glow, a bold rounded display font, game cards with images and badges. Every section uses the same few building blocks so the page reads as one piece, not as separate widgets.

- **Black background stays (Owner).** `--color-bg #0a0b0d`. One continuous backdrop for the whole landing: `.page-world` (static lime/teal light pools + a studded baseplate), never a new background per section.
- **Logo (Owner):** the R from bricks with the rising arrow, `components/ui/Logo.tsx` with the measures in `components/ui/mark.ts`. In the nav, footer, waitlist bar, sidebar, login, phone notification, favicon (`app/icon.svg`), `app/apple-icon.png`, mails and on the chest of the stage figure, **not in the hero**. The old three steps are gone. In the word it stands for the R (`Wordmark`), there without studs and side edges so it stays clear when small.
- **Renders:** the hero world (`public/hero-world.jpg`) and the art slots in `lib/config.ts` (`art`). Prompts for new renders: `docs/bild-prompts.md`. Every render shown as "dein Spiel" is labelled "Illustration". No Roblox logo, no real game's assets.
- **Rejected by the owner, never bring back:** mascots or builder figures, sparks/squash effects, the blue Roblox Studio selection frame, a white background (tried and taken back on 31.12.2026, with a living grid behind it), empty "coming soon" slot grids.
- The Dec. 2026 Gaming-Look **replaces** the earlier rules "no pills", "no glows" and "no accented words in headlines".
- **Roblox-Vibe (Owner, Dec. 2026: "krassen Roblox-Vibe"):** the UI talks like the UI of a Roblox game, not like a SaaS. Panels with a hard bottom edge, chunky buttons that sink when pressed, a studded baseplate behind the page, brick step numbers, shop-style pricing, toy-block lettering on the lime phrase. Built from the generic language of building games (studs, bricks, game UI): no Roblox logo, no Builder Sans, nothing that looks like an official Roblox product.

## Color

| Token | Hex | Meaning |
|---|---|---|
| `bg` | #0a0b0d | page |
| `bg-raised` | #101317 | panels |
| `fg` | #eceef1 | headings, key values (16.9:1) |
| `fg-2` | #c3c7cd | body text (11.6:1) |
| `muted` | #9ca1a9 | secondary text (7.6:1) |
| `subtle` | #7f848d | tertiary, captions only (5.2:1 on bg, ≥4.7:1 on panels) |
| `accent` | #a6ff4d | primary action, growth, "Updaten", active nav/selection, one accent phrase per section heading |
| `info` | #6ca8ff | "Behalten" in charts only |
| `warn` | #ffc24d | example/demo data markers only |

Lines: white at 6 % (hairline), 9–12 % (cards, controls), 14 % (strong).

**Lime rule:** lime is the brand energy. Allowed: primary buttons (with glow), the accent phrase in each section heading, active/selected states, the highlighted card (`card-game-accent`), growth numbers and badges. Not for body text, not for plain icons in neutral places.

## Type

- **Display: Montserrat 600–900** (`text-display`, `--font-display`) for all headings, card titles, prices, buttons and big numbers. Section headings and the hero are **900 (black)**, the classic heavy game-UI weight. Tracking -0.035em to -0.045em.
- **Toy lettering:** the lime phrase in every `h1`–`h3` automatically gets a solid extruded edge (`:is(h1,h2,h3) .text-accent` in `globals.css`). Elsewhere: `.text-toy`, `.text-toy-info`, `.text-toy-grey` (the big verdict words). Static `text-shadow` only.
- **Body: Geist Sans.** **Geist Mono only for real code** (dashboard generator).
- Scale: 13 / 15 / 17 / 22 / 28 / display (h2 2.2–3.1rem, h1 up to 4.4rem). Nothing below 12px.
- Section headings: max two lines, one phrase in `text-accent` (`<span className="text-accent">`). No gradient text.
- Numbers: `tabular-nums` in every data context.
- No ALL-CAPS labels, no " · " meta strings. Unicode glyphs are not icons; use `components/ui/icons.tsx`.

## Shape and depth

Everything is a solid block with a **hard bottom edge** (box-shadow `0 Npx 0 <darker>`), like in-game UI. No floating glass.

- **Panel:** `.card-game` (radius 16px, 1.5px border, slate gradient, inset top light, 6px black edge). `.card-game-hover` lifts 4px and the edge grows to 10px. `.card-game-accent` = lime rim and dark-green edge (one per section). Radius overrides: 18–20px for big panels, never pills.
- **Buttons** (`components/ui/Button`): `.btn-game` (lime face, 5px green edge, lifts on hover, sinks to 1px when pressed) and `.btn-game-dark` (slate face, black edge). Radius 14px, Montserrat extrabold. Toggles and tabs use the same two classes (selected = lime).
- **Static minis inside visuals:** `.btn-mini` (small lime key, 3px edge: "Bauen", rank tags, badges, the open FAQ toggle) and `.tile-dark` (small slate tile, 3px edge: prompt bars, ticker items, HUD counter).
- **Bricks:** `.brick` = lime 1×2 brick with two studs (step numbers). Isometric blocks from `components/blocks/iso.tsx` (`BlockPile` for the plan icons: one brick per active game). Brick colours (grey, blue, lime) are decoration only.
- **Inputs and app surfaces:** `.input-game` = sunken field (12px radius, inset top shadow, lime focus ring) for every text input and textarea in the dashboard and auth. `.dash-plate` = faint stud baseplate behind the auth and waitlist pages. Verdicts always come from `components/dashboard/verdict.ts` (Einstellen stays grey). The builder field is its own solid slab, `.composer`.
- **Inputs:** sunken (inset dark top shadow), 12px radius. Checkbox = chunky 20px square.
- `.pill-glass` is now a 12px tile (small labels like "Illustration"). `rounded-full` only for glows, chart dots, the phone and spinners.
- Glows only as `box-shadow` or static gradients, never `filter: blur()`/`drop-shadow`/`backdrop-filter` on anything animated, sticky or inside the ticker.

## Layout

- Hero, step cards and lab are left-aligned; section intros are centered.
- One focus element per section (the biggest, brightest thing).
- Labels are short sentences in sentence case, `muted`, 13–14px, often with a small icon.

## Motion

- **Scroll reveals stay (Owner):** sections fade and rise slightly the moment their first edge comes in, so they appear while one scrolls (`Reveal`). ≤ 0.6s, one per block.
- Card hover: translate + border + edge, 250ms. Buttons: lift 2px on hover, sink 4px on press (60ms).
- transform/opacity only, exponential ease-out, `usePrefersReducedMotion()` everywhere.

## Data UI

- Charts follow the dataviz skill: thin lines, recessive axes, hover tooltip, table for screen readers.
- Sparklines inline or as the visual of a step card, always with a caption when the data is an example.
- Status is a word (Updaten / Behalten / Einstellen) in its color. "Einstellen" is neutral grey, never alarm red.
- Example data is labelled once per component, as a plain caption ("Beispiel mit drei erfundenen Spielen"), not as a badge.

## How the pages are built

Moved here from the project log in `CLAUDE.md`. What the owner rejected is listed there under "Verworfen".

**Hero**
- Left-aligned headline in three lines. `components/landing/headlineBuild.ts` runs as an inline script before hydration (`HeadlineBuildScript`, on client navigation as an effect), drops small studded blocks layer by layer from the bottom up, slightly offset from left to right, then fades in the real text. The blocks sit as cells in one atlas image and move through precomputed WAAPI keyframes.
- The outline text is visible from the first paint (LCP). CSS fallback after 3 s, reduced motion shows the finished state at once. The build waits for `img[data-hero-bg]`, so the picture is painted first.
- The picture zooms and the text slides away through CSS scroll timelines (`.hero-zoom`, `.hero-out`), static where `animation-timeline` is missing.
- Content is anchored to the top (`pt-[max(7rem,calc(50svh-17rem))]`, not `items-center`), the background has a fixed `h-[100svh]`. Otherwise streamed content counts as layout shift.
- Geist Mono is not preloaded (`lib/fonts.ts`).

**Navigation and scrolling**
- The nav is a game top bar with icons, an active anchor by IntersectionObserver and a lime reading progress line (`.scroll-progress`).
- `SmoothScroll` handles anchor clicks itself, the `anchors` option of Lenis flickers. The offset comes from `scroll-padding-top: 88px`, Lenis reads it too. `ButtonLink` with `#…` renders a plain `<a>`, because Next's `Link` jumps.
- The phone in the Monday section has its own GPU layer and no `backdrop-filter`. No parent of it may have `overflow: clip/hidden`, so `overflow-x-clip` sits on wrappers around the other sections.

**Sections**
- Step cards play small loops once in view (`InView` sets `data-inview`, CSS `.iv-*`). Step 3 shows the three verdicts with "Updaten" active.
- Themes (Owner: "wie echte Roblox map, nicht so slop"): a real Roblox map runs live in one big window (`components/landing/world/`, plain WebGL 2, no library, no picture files): studded field, high walls, a tycoon with droppers and belt, stall, pets, other players, camera behind the own player. `map.ts` holds the parts of the three themes, `people.ts` everything that walks, `world.ts` camera and drawing, `shaders.ts` light, studs and sky. "Bauen" makes the player jump on the button, then the next theme runs over the map in whole studs while the game itself stays. The first map builds with the scrolling: it starts just before the window comes in and stands when most of it is in sight (Owner: never start only once one is there). Next theme after 9 s, paused on hover, focus and off screen; dragging turns the camera. The display (`.hud`) is a picture, not a control. With reduced motion or without WebGL the same maps change as stills (`public/art/theme-*.jpg`, taken from this map). **Never** tiny cubes everywhere (that is Minecraft), never AI renders here.
- Monday section (`DashboardPreview`): daily measuring → Monday, 9 o'clock → one clear verdict with one short sentence each, next to one standing phone (`PhoneLockScreen`).
- Pricing looks like a shop with block icons, one plan is highlighted. The FAQ animates its height, the only exception to transform/opacity.
- Waitlist: the hero has the short form (`WaitlistQuick`). `WaitlistDock` appears at the bottom while scrolling, hides over the hero form, `#warteliste` and the footer, opens the form on click and can be closed. The nav button focuses the hero field at the top of the page, elsewhere it opens the dock. "Signed up" is shared per tab (`lib/waitlist-ui.ts`).
- The footer lettering comes from CSS `content`, so contrast checks skip the decoration.
- `components/pipeline/BlockScene.tsx` is the stand-in where a render or clip is missing, always marked as an illustration.

**Dashboard**
- Start asks "Was baust du heute?" with two way cards and the rows of the user's games. The trend carousel moves up one row every 1.5 s and glides for 0.9 s (Owner: slow change, short pause). The idea card types an idea, presses "Bauen", fills the bar and clears the text. Both pause off screen.
- Trends is a ranked list with "Nur bereit" on by default and the button "Daraus bauen", leading to `/dashboard/generate?mechanic=`.
- Building a game happens on one **stage** (`components/dashboard/stage`), not in boxes: the title, the player on an empty black plate, and the one thing to do right now. Owner rejected two columns of cards ("AI slop") and a still picture in a frame ("tot").
- The stage is live 3D (three.js, loaded when the page is idle; figure from `scripts/art/player.py`): `scene.ts` light, camera, loop, `player.ts` the figure (gravity and one spring per joint, never a straight ease), `floor.ts` the studs, `tile.ts` the original. It answers the person: he looks at the pointer, typing sends lime waves through the studs, a click lands where it hits. While a build runs, bricks rise around him as far as the build really is; when it is done he jumps. It never stands for the customer's game.
- **From a trend** he holds the original as a picture of 144 bricks. He holds it with real hands (Owner): the fingers close round both edges, and the bricks under them never leave. No block just stands beside a thing he carries. The arrows beside the name turn every brick to the next trend. The longer the own twist gets, the more bricks leave the picture, lose the foreign colours and form a ring around him. In the build exactly these bricks fly off and become the new world. The icon appears only here, as a reference to the original.
- **60 pictures a second:** a wave always runs to its end and waves keep their distance (Owner: the light on the floor "buggt"). Heights are worked out once per stud, not per corner. At most 2.3 million pixels, coarser in steps only if that helps. Everything goes to the graphics card before the first picture. A resized canvas is redrawn at once. React hears about a build ten times a second, not per picture.
- Moods: `idle` (centred, field at the bottom), `ask` (questions left on plain black, player right, hidden on phones), `build` and `done` (slab at the bottom). Text never lies on the studs: it is on black or on the slab (`.composer`, `SLAB`).
- One lime light from behind, one cold edge, one neutral lamp. No bloom, no blur. With reduced motion one still picture, without WebGL plain black, on slow machines a lower resolution.
- `TrendBuilder`: name and players of the original above the title, between two arrows, "Alle" leads to the list, "Was ist dein Dreh?", what stays and what is new behind one line. `IdeaBuilder`: one sentence, genre as a quiet select in the field. `BuildPanel`: current step, time, thin bar, then the file.
- My games: numbers and chart on the left, the Monday verdict on the right. Billing: plan panel with brick slots and shop cards.

## Checks

- Contrast findings on elements in the middle of a scroll reveal are false alarms. Run axe after scrolling the whole page.

- Design detector: `.claude/skills/impeccable/scripts/impeccable detect http://localhost:3100/` (in the cloud container: `IMPECCABLE_BROWSER=scripts/chromium-no-sandbox.sh`). The project hook runs it on every UI edit.
- Waived on purpose: `overused-font` for Geist/Montserrat (brand), `marquee` for the trend ticker and `blinking-cursor` for the hero prompt animation (both required by the spec).
