# Design

The visual system for trendforge.app. Owner decisions are binding and marked **(Owner)**. Everything else is our own rule, written so the generic AI/template look does not creep back in. Research behind it: `reports/Premium UI statt Vibe Coding.md`.

## World

A precise developer tool for the Roblox creator economy. Dark, calm, exact, like a well-made build tool, with exactly one playful signature: Roblox-like blocks with studs.

- **Black background stays (Owner).** `--color-bg #0a0b0d`. A light theme was tried and rejected.
- **Signature: blocks with studs (Owner).** Flat blocks with studs on top, small radii. Used for one element per section at most (hero headline build, theme cubes in the lab, verdict scale in the report). Never as decoration filler.
- **Rejected by the owner, never bring back:** mascots or builder figures, sparks/squash effects, pill badges and round boxes everywhere, the blue Roblox Studio selection frame, a white background, empty "coming soon" slot grids.

## Color

| Token | Hex | Meaning |
|---|---|---|
| `bg` | #0a0b0d | page |
| `bg-raised` | #101317 | panels |
| `fg` | #eceef1 | headings, key values (16.9:1) |
| `fg-2` | #c3c7cd | body text (11.6:1) |
| `muted` | #9ca1a9 | secondary text (7.6:1) |
| `subtle` | #7f848d | tertiary, captions only (5.2:1 on bg, ≥4.7:1 on panels) |
| `accent` | #a6ff4d | **means something**: growth, "Updaten", progress, the one primary action per view |
| `info` | #6ca8ff | "Behalten" in charts only |
| `warn` | #ffc24d | example/demo data markers only |

Lines: white at 6 % (hairline), 10 % (control), 14 % (strong). Surfaces step up by white 2–4 %, not by new boxes.

**Lime rule:** the near-black + single acid-green look is a known AI default. We keep it (Owner), so green must carry meaning. Never use it for borders of selected items, numbering tiles, icons, decoration, or more than ~4 places per view.

## Type

- **Geist Sans** for everything (brand font, kept on purpose; the detector's `overused-font` warning is waived for it). **Geist Mono only for real code**: Luau source, instance paths, generator log.
- Scale: 13 / 15 / 17 / 22 / 28 / display (clamp up to ~56). Max 5 sizes in one component. Nothing below 12px; 13px is the floor for anything a user reads.
- Weights 400 / 500 / 600. Headlines tracking -0.03 to -0.045em, body 0, small text +0.005em.
- Numbers: `tabular-nums` in every data context.
- **No eyebrow/kicker labels above headings. No ALL-CAPS labels. No " · " meta strings. No "→" glued to buttons. No gradient text. No accenting single words in headlines.**
- Unicode glyphs (✓ ↻ ▲ ↗) are not icons; use the inline SVG icons in `components/ui/icons.tsx`.

## Shape and depth

- Radii: 6px (tags, small controls), 10px (buttons, inputs, list rows), 14px (panels). Nothing else.
- Buttons: blocky, dark bottom lip (inset shadow), no scale-hover (Owner).
- Depth through light, not shadows: 1px top highlight (`inset 0 1px 0 rgb(255 255 255/0.06)`), hairline borders, fade-out masks at panel edges. One soft drop shadow per section at most. No colored glows, no zero-offset halos, no radial spotlight blobs, no `filter: blur()` on anything animated.
- **No cards inside cards.** Inside a panel, separate content with spacing, hairlines and type weight. Rows in a list are rows, not cards.

## Layout

- Left-aligned content; centered only for short section intros.
- One focus element per section (the biggest, brightest thing). Everything around it is quieter.
- Labels are sentences in sentence case ("Mechanik aus den Charts"), set in `muted` at 13–14px, weight 500.

## Motion

- **Scroll reveals stay (Owner):** sections fade and rise slightly on enter (`Reveal`). Keep them short (≤ 0.6s), one per block, never on every small element.
- Otherwise motion answers an action: tab change morphs the chart, generating shows the log.
- transform/opacity only, exponential ease-out, `usePrefersReducedMotion()` everywhere.

## Data UI

- Charts follow the dataviz skill: thin lines, recessive axes, hover tooltip, table for screen readers.
- Sparklines only inline at text height, never as decoration in a card.
- Status is a word (Updaten / Behalten / Einstellen) in its color. "Einstellen" is neutral grey, never alarm red.
- Example data is labelled once per component, as a plain caption ("Beispiel mit drei erfundenen Spielen"), not as a badge.

## Checks

- Design detector: `.claude/skills/impeccable/scripts/impeccable detect http://localhost:3100/` (in the cloud container: `IMPECCABLE_BROWSER=scripts/chromium-no-sandbox.sh`). The project hook runs it on every UI edit.
- Waived on purpose: `overused-font` for Geist (brand), `marquee` for the trend ticker and `blinking-cursor` for the hero prompt animation (both required by the spec).
