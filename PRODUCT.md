# Product

<!-- impeccable:product-schema 1 -->

Source: the owner's rules in `CLAUDE.md` and the plan in `PLAN.md` (no separate interview; every fact below is taken from them or from the owner's feedback in the build sessions). As of 23 December 2026.

## Platform

web

## Users

Adult Roblox developers (18+ only, enforced at waitlist and checkout): solo devs and small studios who already ship Roblox games and want to ride rising mechanics faster than they could build them by hand.

## Product Purpose

Risebrick is an AI game studio for Roblox. It spots mechanics that are rising in the Roblox charts, or takes one sentence from the developer, and builds a complete game from it: models, animation, camera, cutscene, shop. The AI designs, the developer decides, the engine builds and checks. The game goes to the developer's own Roblox experience via Roblox OAuth. Risebrick then tracks CCU and gives one recommendation per game every Monday: update, keep or shut down. Success = the developer has a game of their own that people like to play, and knows each week what to do with it.

## Positioning

The loop is the product: rising mechanic → a game of your own → published → measured → Monday verdict → update. Three things together set it apart: the whole loop, visibly better quality through several rounds of improvement and a real test, and growing knowledge of which changes keep players. Roblox's own "Build" makes starter games for players from age 9 and is free. Risebrick aims at game quality for adult developers.

Mechanic, structure and pace may come very close to a game that inspired it. Name, characters, models, texts, map details, prices and code are always new, and the developer's own twist is required.

## Operating Context

Developers work in Roblox Studio and the Roblox Creator Dashboard. Risebrick sits next to that as a web dashboard plus a Monday report email (Resend).

## Capabilities and Constraints

- Plans: Solo €49/month or €492/year (1 active game), Founding Dev €99/month or €996/year (presale), Studio €149/month or €1,500/year (5 games). The yearly price is preselected. Founding Dev scope and games per month are still open.
- Live today: the website with the waitlist. Accounts, build orders, billing, publishing and tracking are written and tested against stand-ins, no real service is connected yet. Without them the dashboard is a labelled demo.
- Trend data is a real Roblox snapshot (`lib/data/`). Growth numbers stay null until the scanner has history.
- The engine is not tied to a genre. It combines neutral building blocks and reports what it cannot build yet. No game has been seen in Roblox Studio so far.
- Never store player data. Secrets only in env vars.

## Brand Commitments

- Name: Risebrick (lowercase wordmark), domain risebrick.com, own logo mark (1×3 brick with studs rising like bars).
- Not affiliated with Roblox: no Roblox logo, badge or avatars; footer disclaimer stays.
- UI in German (informal "du") and English. Mail addresses are English.

## Evidence on Hand

- Real Roblox chart snapshot with icons and thumbnails (`lib/data/roblox-snapshot.json`), shown only as reference to the original game and linked.
- Games built by the engine exist only as local files. No gameplay clips, no published games, no customers, no testimonials yet. Do not invent any. Mock content must stay labelled as example data.

## Product Principles

1. Real data or clearly labelled examples, never fake proof.
2. Only the mechanic is taken over; the original stays with its creator.
3. One clear decision per game per week.
4. The developer approves before anything is published.
5. A game is finished when somebody has looked at it, not when the tests pass.

## Accessibility & Inclusion

WCAG AA contrast, keyboard focus, `prefers-reduced-motion` respected everywhere, Lighthouse performance ≥ 90 and accessibility 100.
