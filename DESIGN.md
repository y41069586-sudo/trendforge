# Design

The visual system for trendforge.app. Owner decisions are binding and marked **(Owner)**. Everything else is our own rule, written so the generic AI/template look does not creep back in. Research behind it: `reports/Premium UI statt Vibe Coding.md`.

## World

A premium gaming tool for the Roblox creator economy. **Gaming-Look across the whole page (Owner, Dec. 2026)**, based on the owner's hero mockup: large rendered block worlds, glass navigation with icons, strong lime with glow, a bold rounded display font, game cards with images and badges. Every section uses the same few building blocks so the page reads as one piece, not as separate widgets.

- **Black background stays (Owner).** `--color-bg #0a0b0d`. One continuous backdrop for the whole landing: `.page-world` (static lime/teal light pools + a faint grid), never a new background per section.
- **Renders:** the hero world (`public/hero-world.jpg`) and the art slots in `lib/config.ts` (`art`). Prompts for new renders: `docs/bild-prompts.md`. Every render shown as "dein Spiel" is labelled "Illustration". No Roblox logo, no real game's assets.
- **Rejected by the owner, never bring back:** mascots or builder figures, sparks/squash effects, the blue Roblox Studio selection frame, a white background, empty "coming soon" slot grids.
- The Dec. 2026 Gaming-Look **replaces** the earlier rules "no pills", "no glows" and "no accented words in headlines".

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

- **Display: Montserrat 600–800** (`text-display`, `--font-display`) for all headings, card titles, prices and big numbers. Tracking -0.035em.
- **Body: Geist Sans.** **Geist Mono only for real code** (dashboard generator).
- Scale: 13 / 15 / 17 / 22 / 28 / display (h2 2.2–3.1rem, h1 up to 4.4rem). Nothing below 12px.
- Section headings: max two lines, one phrase in `text-accent` (`<span className="text-accent">`). No gradient text.
- Numbers: `tabular-nums` in every data context.
- No ALL-CAPS labels, no " · " meta strings. Unicode glyphs are not icons; use `components/ui/icons.tsx`.

## Shape and depth

- **One card for everything:** `.card-game` (radius 20px, white/9 border, soft top-lit gradient, inset highlight, drop shadow). Variants: `.card-game-hover` (lift 3px + lime border/glow on hover, put it on an inner div if the outer one is a framer `RevealItem`) and `.card-game-accent` (the one highlighted card per section). Radius overrides: 16px small cards, 18px FAQ rows, 24–28px big panels.
- **Pills:** buttons, nav, tags, badges, ticker items are `rounded-full`. Glass pill = `.pill-glass`.
- Buttons (`components/ui/Button`): primary lime pill with a lime glow shadow, secondary glass pill. Big CTA `size="lg"` (52px).
- Glows only as `box-shadow` or static gradients, never `filter: blur()`/`drop-shadow` on anything animated.
- Images inside cards are fine (game thumbnails, renders); avoid a full bordered card inside another card.

## Layout

- Hero, step cards and lab are left-aligned; section intros are centered.
- One focus element per section (the biggest, brightest thing).
- Labels are short sentences in sentence case, `muted`, 13–14px, often with a small icon.

## Motion

- **Scroll reveals stay (Owner):** sections fade and rise slightly on enter (`Reveal`). ≤ 0.6s, one per block.
- Card hover: translate + border + shadow, 200–300ms.
- transform/opacity only, exponential ease-out, `usePrefersReducedMotion()` everywhere.

## Data UI

- Charts follow the dataviz skill: thin lines, recessive axes, hover tooltip, table for screen readers.
- Sparklines inline or as the visual of a step card, always with a caption when the data is an example.
- Status is a word (Updaten / Behalten / Einstellen) in its color. "Einstellen" is neutral grey, never alarm red.
- Example data is labelled once per component, as a plain caption ("Beispiel mit drei erfundenen Spielen"), not as a badge.

## Checks

- Design detector: `.claude/skills/impeccable/scripts/impeccable detect http://localhost:3100/` (in the cloud container: `IMPECCABLE_BROWSER=scripts/chromium-no-sandbox.sh`). The project hook runs it on every UI edit.
- Waived on purpose: `overused-font` for Geist/Montserrat (brand), `marquee` for the trend ticker and `blinking-cursor` for the hero prompt animation (both required by the spec).
