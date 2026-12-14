# Trendforge Engine (Phase 5)

The engine turns a prompt or a trend into a complete Roblox game, in any genre. It works the same for horror with cutscenes and a story as for a tycoon or a flight game. The rules are in `CLAUDE.md`, Phase 5. This README covers the code.

## Idea

The engine does not generate everything from scratch. It combines **tested systems** from a library and checks the result with **gates**:

```
Prompt/Trend → agents (designer, architect, programmer, level builder, tester)
            → GameSpec (JSON, src/spec.ts)
            → Rojo project + place file (src/build.ts)
            → gates: lint, build, tests, simulation, playtest (src/gates.ts)
            → only when everything passes: publish
```

## Status

| Part | Status |
|---|---|
| GameSpec schema (genre-agnostic, monetization, custom modules) | done |
| Library format + config check + dependency order | done |
| Runtime boot (Init/Start per system, errors per system visible) | done |
| Rojo build → `game.rbxlx` | done |
| Gates: Selene lint (Roblox standard library), Rojo build | done |
| Library v1: `world/atmosphere` | done |
| Library v1: horror (enemies, jumpscares, flashlight), story (dialogue, quests, cutscenes), tycoon, flight/obby, monetization, saving, UI | open (5.2) |
| Agent loop with the Anthropic API, cost log | open (5.1) |
| Luau type check, economy simulation, Luau Execution API tests | open |
| Playtest farm (Studio + MCP, screenshots) | open (5.3) |

## Commands

```bash
cd engine
npm install
npm run build-game -- examples/horror-atmosphaere.json   # → out/<slug>/game.rbxlx
npm test
npm run check                                            # TypeScript
```

You need `rojo` (7.x) and `selene` (0.33+) on your PATH: `cargo install rojo selene --locked`. On Windows or Mac you can use Rokit/Aftman instead.

You can open `out/<slug>/game.rbxlx` directly in Roblox Studio. You can also run `rojo serve` in `out/<slug>/` and connect with the Rojo plugin.

## Writing a system

```
library/<category>/<name>/
  system.json   id, title, summary (for the agents), genres, dependsOn, config fields
  server.luau   optional
  client.luau   optional
  shared.luau   optional (both sides receive it as ctx.shared[id])
```

- Each side returns a table with `Init(self, config, ctx)` and `Start(self)`.
  - `config` is checked and filled with defaults.
  - `ctx.systems[id]` gives access to other systems on the same side, e.g. `ctx.systems["world/atmosphere"]:Apply("horror")`.
- Config field types: `number`, `integer`, `string`, `boolean`, `enum`, `color` (`#rrggbb`), `list`, `object`. Use `min`/`max`/`default` to set limits the agents cannot break.
- Use `--!strict` and tabs. Never make HTTP calls in the game. Never write to the DataStore yourself, use the save system.

## Selene and `roblox.yml`

Selene normally downloads the Roblox API from GitHub. That does not always work, so the engine includes `roblox.yml`. It was generated from Roblox's own API dump (`https://setup.rbxcdn.com/<versionQTStudio>-API-Dump.json`).

To regenerate it: use a Selene build that reads `SELENE_API_DUMP_FILE`, or run `selene generate-roblox-std` with internet access.
