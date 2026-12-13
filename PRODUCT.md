# Product

<!-- impeccable:product-schema 1 -->

Source: the owner's build spec in `CLAUDE.md` (no separate interview; every fact below is taken from it or from the owner's feedback in the build sessions).

## Platform

web

## Users

Adult Roblox developers (18+ only, enforced at waitlist and checkout): solo devs and small studios who already ship Roblox games and want to ride rising mechanics faster than they could build them by hand.

## Product Purpose

Trendforge spots game mechanics that are rising in the Roblox charts, has Claude generate a playable variant with the developer's own theme, publishes it to the developer's own Roblox place via Roblox OAuth, then tracks CCU and gives one recommendation per game every Monday: update, keep or shut down. Success = a developer goes from a chart riser to their own live game in minutes and knows each week what to do with it.

## Positioning

The loop is the product: real chart data → mechanic analysis → generated, published game → weekly verdict on that game. Only the mechanic is taken over, never names, assets or code of the original.

## Operating Context

Developers work in Roblox Studio and the Roblox Creator Dashboard; Trendforge sits next to that as a web dashboard plus a Monday report email (Resend).

## Capabilities and Constraints

- Plans: Solo €49/month (1 active game), Studio €149/month (5 games), Founding Dev €99/year presale. Founding Dev scope is still open.
- Phase 1 (frontend) runs on mock data in `lib/mock/`; trend data is a real Roblox snapshot (`lib/data/`). Growth numbers stay null until the scanner has history.
- Generator starts with one genre: Tycoon.
- Never store player data. Secrets only in env vars.

## Brand Commitments

- Name: Trendforge (lowercase wordmark), own logo mark (rising line in a rounded square).
- Not affiliated with Roblox: no Roblox logo, badge or avatars; footer disclaimer stays.
- German UI copy, informal "du".

## Evidence on Hand

- Real Roblox chart snapshot with icons and thumbnails (`lib/data/roblox-snapshot.json`), shown only as reference to the original game and linked.
- No real generated games, no gameplay clips, no customers, no testimonials yet. Do not invent any. Mock content must stay labelled as example data.

## Product Principles

1. Real data or clearly labelled examples, never fake proof.
2. Only the mechanic is copied; the original stays with its creator.
3. One clear decision per game per week.
4. The developer approves before anything is published.

## Accessibility & Inclusion

WCAG AA contrast, keyboard focus, `prefers-reduced-motion` respected everywhere, Lighthouse performance ≥ 90 and accessibility 100.
