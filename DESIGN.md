# Design

The visual system for risebrick.com. Owner decisions are binding and marked **(Owner)**. Everything else is our own rule, written so the generic AI/template look does not creep back in. Research behind it: `reports/Premium UI statt Vibe Coding.md` and the "KI-Look" pass of 17.12.2026 (below).

## Why the page looked AI-made (Owner, 17.12.2026: "jeder sagt, es sieht aus wie KI")

No single detail gives it away. The tell is a stack of defaults: a lime word in every heading, glow on every button and card, centered heading + subline in every section, a pill badge above the hero headline, icons in every nav link and above every card title, three identical cards, a dot pattern behind everything, a giant faded wordmark in the footer, Title Case buttons, em dashes, Geist/Montserrat. The 17.12. pass removed all of these. **Do not bring any of them back.** Before adding UI, check it against this list (sources: utsubo.com "Built with AI" signals, pixelslop slop catalogue, Laith0003 anti-slop ban list, Kosta Canatselis "Spot the slop", 21st.dev).

## World

A tool for adult Roblox developers, built from the language of building games (bricks, studs, game UI) without imitating Roblox. Calm surfaces, one strong accent, real data.

- **Black background stays (Owner).** `--color-bg #0a0b0d`, plain. No light pools, no dot/stud pattern behind the landing (`.page-world` is now empty).
- **Renders:** the hero world (`public/hero-world.jpg`) and the art slots in `lib/config.ts` (`art`). Each render appears once per page and is labelled "Illustration". No Roblox logo, no real game's assets.
- **Rejected by the owner, never bring back:** mascots or builder figures on the site, sparks/squash effects, the blue Roblox Studio selection frame, a white background, empty "coming soon" slot grids, the pinned Manifesto section, sticky scroll stages in the Monday section.

## Color

| Token | Hex | Meaning |
|---|---|---|
| `bg` | #0a0b0d | page |
| `bg-raised` | #101317 | panels |
| `fg` | #eceef1 | headings, key values (16.9:1) |
| `fg-2` | #c3c7cd | body text (11.6:1) |
| `muted` | #9ca1a9 | secondary text (7.6:1) |
| `subtle` | #7f848d | tertiary, captions, step numbers (5.2:1 on bg) |
| `accent` | #a6ff4d | primary action, growth, "Updaten", active nav underline, selection |
| `info` | #6ca8ff | "Behalten" only |
| `warn` | #ffc24d | example/demo data markers only |

**Lime rule:** lime means "do this" or "this grows". Allowed: primary buttons, the one accent phrase in the hero headline, selected states, the recommended plan's rim, growth numbers. **Not** in section headings, not as glow, not as background light, not for decoration.

## Type

- **One family: Archivo** (`next/font/google`, variable with `wdth`). Body at normal width. Headlines, prices, buttons and big numbers use `text-display` = Archivo **expanded** (`font-stretch: 118%`), weight 800, tracking -0.025em.
- Geist Mono only for real code (dashboard generator).
- Scale: 13 / 15 / 17 / 22 / 28 / display (h2 2.2–3.1rem, h1 up to 4.4rem). Nothing below 12px.
- **Headings:** sentence case, white, max two lines, a concrete sentence only Risebrick could say ("Every Monday at 9: update, keep or retire"), no lime word, no gradient text, no extruded "toy" shadow. The hero keeps its single lime phrase.
- Buttons and labels in sentence case ("Join the waitlist", not "Join Waitlist"). No em dashes in copy. No ALL-CAPS labels, no " · " meta strings, no Unicode glyphs as icons.
- Numbers: `tabular-nums`; a number on the page names its date or source ("On December 15, 2.1M people were playing …").

## Shape and depth

Solid blocks with a hard bottom edge, like in-game UI, but no glow.

- **Panel:** `.card-game` (radius 16px, 1.5px border, slate gradient, 6px black edge). Hover lifts 3px, border to 20 % white. `.card-game-accent` (lime rim, green edge, no glow) only for the recommended plan.
- **Buttons:** `.btn-game` (lime face, green edge, sinks when pressed, no outer glow) and `.btn-game-dark`.
- **Minis inside visuals:** `.btn-mini`, `.tile-dark`. Step numbers are plain `subtle` numerals next to the title, not lime bricks.
- `BlockPile` stays on pricing because it means something (one brick per active game).
- Glass (`backdrop-filter`) nowhere on the landing.

## Layout

- Everything left-aligned, including section intros (`SectionHeading` defaults to `align="left"`).
- Vary the grid by content: the three steps are 7 + 5 columns (one big card, two stacked), not three equal cards.
- Nav: logo, plain text links (no icons, no pill container, no "Home" link), active section = 2px lime underline, one CTA.
- Hero: no badge or eyebrow above the headline.
- Footer: brand block + link columns + legal line. No giant wordmark.
- Never put an icon tile above or before every card title.

## Motion

- **Scroll reveals stay (Owner):** sections fade and rise slightly on enter (`Reveal`). ≤ 0.6s, one per block.
- Card hover: translate + border, 250ms. Buttons: lift 2px, sink 4px on press (60ms).
- transform/opacity only, exponential ease-out, `usePrefersReducedMotion()` everywhere.

## Data UI

- Charts follow the dataviz skill: thin lines, recessive axes, hover tooltip, table for screen readers.
- Status is a word (Updaten / Behalten / Einstellen) in its color. "Einstellen" is neutral grey.
- Example data is labelled once per component as a plain caption, not as a badge.

## Checks

- Design detector: `.claude/skills/impeccable/scripts/impeccable detect http://localhost:3100/` (in the cloud container: `IMPECCABLE_BROWSER=scripts/chromium-no-sandbox.sh`).
- Waived on purpose: `marquee` for the trend ticker and `blinking-cursor` for the prompt animation (both required by the spec).
