# Risebrick Engine (Phase 5)

The engine builds Roblox places from validated specs. General generation and publishable game quality are still under evaluation. The rules are in `CLAUDE.md` under "Engine", the next steps in `PLAN.md`. This README covers the code.

## Idea

The engine combines reusable systems from a library. The target workflow includes local checks, server tests and Studio review.

```
Prompt/Trend → agents (designer, architect, programmer, level builder, tester)
            → GameSpec (JSON, src/spec.ts)
            → Rojo project + place file (src/build.ts)
            → gates: lint, build, tests, simulation, playtest (src/gates.ts)
            → only when everything passes: publish
```

## Status

The design uses five shared components.
- hand-built, genre-neutral building blocks,
- a loop of build → run → check → repair,
- a skill library that fills itself,
- a night shift,
- a test catalogue.

| Part | Status |
|---|---|
| GameSpec schema (genre-agnostic, monetization, custom modules) | done |
| Library format + config check (incl. `vector3`) + dependency order | done |
| Runtime boot (Init/Start per system, errors per system visible) | done |
| Rojo build → `game.rbxlx` | done |
| Game gates: Selene, Rojo, place structure (Lune reads the place) | done |
| Library gates: Selene without warnings + Luau tests with Lune | done |
| M1 • 34 systems of the first catalogue | 70 shared-logic tests, Selene and offline Luau analysis passed. Runtime behavior, multiplayer, devices, persistence, receipts and physics are unseen in Studio. |
| M1 • example builds | Three horror examples including The Ninth Pulse, Prism Works (tycoon) and Tangerine Runway (flight) pass local gates. These are engineering fixtures. |
| M2 • v3 spec and modular level | Hospital with 15 areas across three elevations passes graph, key, spawn, exported clearance and 30 destination sign checks. Original monitor, procedural arm motion and two code-driven overlays. Audio, scare image and Studio navigation await owner validation. |
| M2 • hospital staging | Hollow lockers with avatar and camera clearance checks. Original reception, archive and lift models. Four offline camera previews inspected. Studio pending. |
| M3 • system lookup | Exact IDs expose side-specific method declarations and signals from conventional library source. Tested locally, live model usage pending. |
| M3 • prompt CLI, limited repairs, local references and costs | Five-role Messages loop, seven tools and offline fixtures tested. Lune runs custom checks and replays server interactions and client cue callbacks for simulated parties of 1, 2 and 4. Paid generation unverified. |
| M4 • BM25 and benchmark | 3 of 60 prompts rebuilt twice. 4 of 180 criteria passed, 176 pending. No live token measurements. |
| P8/P9 • architecture | Four footprint options and three roof styles. Furnished wings open onto the forecourt. Export checks include the side entrance and floor alignment. |
| P8/P11 • seating and sightlines | Paired chair placement and local export checks for desk and café groups, primary workbench and station visibility. Studio pending. |
| P8–P10 • activity interiors | Five activity profiles, fitted furniture groups, wall details and signs. Optional shared objective with export checks and a simulated server interaction test. Studio pending. |
| P8/P9 • outdoor districts | Optional curved roads, coastal outcrops and three configurable building types. Lune checks segments and entrances. Blender preview only, Roblox Studio pending. |
| B • open worlds | Areas and routes with offline planning for five combinable activities. 48 briefs give valid, different layouts. Exported server code played in a stand-in. Physics and Studio pending. |
| P8 • open landscapes | Seeded road networks, branching and loop budgets, elevated junctions, flat expansion sites, terraced coastal or floating scenery. Lune inspects deck alignment in Rojo exports. |
| P11–12 • mechanic implementation | Architect call contracts, bounded local ownership synthesis, model source generation, server integration checks and exact contract reuse. Verified offline only. |
| P11 • mechanic planning | 32 bilingual rules, role-specific hints, dependency resolution, suggested playtests and an abstract resource search. Matched systems are unverified until individually tested. |
| Gameplay • shared production | Five stations compose generated batch pricing and a one-time revenue upgrade. Four sale strategies replayed per export. Local simulation only. |
| Runtime • repeated rounds | Optional timed production and delivery contracts. The server controls phase, score and resets. Exported code tested locally with simulated time. Studio pending. |
| Runtime • team entry | Party and lobby plans generate server-controlled readiness at spawn. Direct boot stays available. Exported entry wrappers tested with Lune service doubles. Live timing and UI pending. |
| Pickup visibility | Opt-in Blender checks on exported indoor card geometry. A single furniture placement retry is compared from three fixed viewpoints. Studio pending. |
| Experience review | Local text checks with targeted Messages repairs. Repetition cues for a Studio playtester. No automatic fun or visual rating. |
| Credit System | Optional private worker mode with monthly allowances, persistent holds, idempotency, capped settlement and refunds. Tested locally with fictional credits. No Stripe or live accounts. |
| Adaptive Agents | Deterministic routing for eleven specialties. Separate calls, local checklists and omissions share one plan with the estimator. Recorded Messages test verifies dispatch. |
| Cost Controller | Read-only CLI estimates for local, recorded and potential model paths. Scenario estimates and remaining budget logged. Offline checks only. |
| Knowledge Memory | Local, structured recall of shared actions, system combinations and changes between failed and passing revisions. Role-specific hints tested with recorded responses. |
| Game Director | Local pacing, visual motif, decision, consequence, retry and playtest plan. Existing designer turn can refine the treatment. Offline handoff verified, live generation and Studio pending. |
| Game understanding • genre fit | German and English action cues rank up to two candidate genres. First interaction and staging suggestions use local description counts. Offline routing tested, real play pending. |
| P11–12 • session planning | 80 linked public Roblox descriptions across 12 study categories. Original flow suggestions reach design, architecture and level planning. No gameplay verification. |
| Mechanics • session balances | Local inference of interacting earn, spend and unlock commands from ordered examples. TeamPower fixture and separate Lune checks passed. No Studio or persistence evidence. |
| Mechanics • integer formulas | Offline bounded expression search, counterexamples and executable Luau. Delivery scoring runs in the exported server module under Lune. Studio pending. |
| Gameplay • delivery circuits | Additional economy/logistics system. Offline prompt compiler, shared server progress, optional and required processing, one upgrade and an exported-code replay gate. Studio pending. |
| P8 / P10 • offline route | Opt-in composition of 3–10 connected rooms with shared access cards, locked doors and team objectives. Lune replay exercises the exported server module. No language model. |
| P8 / P9 • work areas | Ten functional sets for previously bare rooms in plans up to ten rooms, without a dedicated prop or hiding spot. Paired seating or storage, supported objects and a reserved approach to the card. The standard part limit still applies. |
| P8 / P11 • functional room planning | Generated v3 rooms with fewer than three distinct models get one deterministic furnishing pass on recognized purposes. See `room-plan-<round>.json` for model changes and positions. Unresolved rooms block local acceptance. Explicit empty space is preserved. |
| P8–P9 • scene composition | 102 original procedural entries in the in-memory manifest alongside the JSON catalog. Cluster placement in three example games. Indoor cells span 32 studs. Outdoor spacing is configurable. |
| P10 • direction | English and German cutscene captions, shared time and majority skip. Hospital relay, arrival rain and journals await Studio review. |
| P11 • quality | Up to eleven specialist briefs feed five production roles. Simulation and review run locally. The score stays empty until external evidence is available. |
| P12–P13 • learning | BM25 design notes, repair history, weekly snapshots and rotating briefs. Twelve extra prompts with 24 pending checks. No training or paid schedule. |
| M5 • Open Cloud | Shared receipt handler, isolated ledger and three mock protocol tests. Waiting for owner and real server. |
| M6 • Studio | MCP discovery, route drafts and local contrast checks tested. Studio and image review await owner. |
| M7 • worker and night shift | Local queue, API, cancellation, per-build limits and zero-budget night tested. No paid schedule or hosted deployment. |

Examples:
- `examples/horror-intro.json`: horror with an intro cutscene (camera moves, subtitles, a jumpscare event), chapter flow, dark atmosphere, and a glue module (`custom/IntroScare`) that turns the cutscene event into a camera shake.
- `examples/horror-atmosphaere.json`: atmosphere only.

- `examples/tycoon.json` (Prism Works) and `examples/flight.json` (Tangerine Runway) are unedited output of the local world compiler plus test limits, not hand-built scenes. Plots are production lines: each of seven upgrades adds another machine that visibly changes the goods. Flights carry cargo between two fields and pay for gentle landings. Persistence needs a separate published test experience with Studio API access.
- `vehicle/flights` is checked in the emulator with ground contact but without flight physics. Handling, take-off distance and network ownership need Studio.

## The developer: one model makes the whole game

With a model, a customer's order is no longer filled into a fixed row of roles. `src/deliver.ts` opens a project and hands it to one model that decides every next step itself (`src/developer.ts`). The planner, the library and the gates are tools it may use, not the limit of what it can make.

```
order → understands the customer, asks only what is open, reads real games meanwhile
      → invents what the game is → the customer reads it, refuses single decisions
      → the way of a player, walked by somebody on paper → what did nobody think of?
      → look, plan, write, run, watch, judge, repair … (as long as the budget allows)
      → every part: thought about before, played and judged by others after, open until it carries
      → every moment of the way walked in the game, players die, fall, leave and come late
      → finish: is it theirs? is it good? does all of it work? Three answers, not one
      → game.rbxlx + project.json, kept for the next wish
```

- **Project** (`src/project.ts`): files, vision, tasks, decisions, problems with every attempt, criteria with proof, versions, conversation. Stored after every turn, so an interrupted build goes on where it stopped. `pack()` makes one file of it, stored privately next to the game.
- **The customer** (`src/vision.ts`): their words stay as they wrote them. Next to them a list of points, each marked `said`, `picked`, `confirmed` or `assumed`. An assumption of ours only becomes theirs with a yes, showing it is not enough, and it is never held against the game as their wish. How much is asked depends on what is missing: a whole page gets no question, a sentence up to four rounds that follow from the last answer. Every question can be answered with own words, "surprise me" or "something completely different". Whoever leaves a round to us is asked nothing more. The engine refuses quotes that are not in their words, sentences nobody kept anything of, contradictions nobody asks about, and questions asked or refused before. Then they read the idea and can refuse single decisions without starting again.
- **The way of a player** (`src/journey.ts`): 4 to 40 moments with what one sees, understands, wants and does, what answers, where it leads and how it is told, plus the beginning, story (or why none) and end this game needs, and ten mishaps from dying to coming late. The engine follows every way out: dead ends, moments nobody reaches and promised parts nobody meets are refused. Somebody who only knows what a player sees walks it on paper before the first file. Later each moment has to be walked in the running game.
- **What nobody thought of** (`src/overlooked.ts`): a producer says what this game stands or falls with and invites three to six people who look after one thing each. `research/disciplines.json` holds 26 of them, at least one invited person must not be on it, because every list is incomplete. They look alone. The creative director throws most of it away again, with a reason. Once about the plan, once about the finished game, and whenever the model asks. Every finding needs an answer: done, or left out and why.
- **Disturbances** (`src/trouble.ts`): the built game runs in fresh servers in which somebody dies, falls out of the world, all die, one leaves, comes late, lets go too early. What breaks blocks the end. What only looks odd needs a reason. Also: dying in the middle of a scene (camera, movement and screen have to come back), one alone on the server, a full server, a cheater whose messages are bent, repeated and sent in floods, and a long run that counts what piles up. A cheater who moves their own body is not covered, and there is no real network.
- **Three answers at the end** (`src/acceptance.ts`): somebody who knows only the customer's words says whether it is theirs, a stranger, the creative director and a reviewer whether it is good, the engine counts whether all of it works. The report says with each game that decisions, server, pictures and players were no Roblox Studio and no people.
- **Inventing** (`src/imagine.ts`), before the first file. Five conversations that do not hear each other each begin from another ordinary life and another starting point (`research/lives.json`), put aside what everybody would say and write three ideas. A skeptic takes all of them apart without knowing whose they are. A creative director makes three really different games out of that, or sends everybody out once more. Three players choose between them in pairs, each pair in both orders, no marks. The result is the **direction**: idea, joy, one rule, voice, moments, beings, places, how they touch, choices, what is left out, what would make it ordinary, and what has to be proven first. Resumes without paying twice.
- **The idea during the building.** Everything the direction promises is a **part** with a state, and the model adds its own: a place, being, encounter, mechanic, handling, movement, sequence, screen, sound. `part` makes it think before it builds (what does it serve, how does everybody do it, what does ours do, what does it touch) and answers with neighbours, look-alikes and knowledge. `judge_part` plays it, takes pictures and shows them to somebody who did not make it. Weak stays open, and the same look at unchanged files is refused. After three looks it may be let through, which the customer is told. `fresh_eyes` lets in a stranger who is not told what was meant, then the creative director compares: what arrived, what became ordinary, what turned out better than planned. The direction may change, with a reason that is kept. A part that was there and got lost is opened again.
- **Knowledge about inventing** (`research/invention.json`): 35 rows, each with source, how much of it was read, and whether makers said it, a study measured it or it is only an opinion. `research/tried.json` holds what people said about whole ideas of ours, new ones with `npm run learn -- --idea "…" --said "…" --so "…" [--good]`, never from a game of a customer.
- **Tools** (`src/workbench.ts`): read, search and change files, `connections` (who writes and who reads which event or attribute), `check`, `play` with pictures, `test_players`, `versions`, `compare`, `restore`, Roblox API and docs, the library, `knowledge`, `direction`, `journey`, `overlooked`, `trouble`, `part`, `judge_part`, `fresh_eyes`, `ideas`, `study_games`, `engine_draft`, `add_ability`, `finish`. The model never gets a shell, a key or a free line to the internet, only search words go out through `study_games`. Its Luau runs in Lune without the keys of the engine.
- **Finish is refused** while checks fail, a wish has no proof, nobody decided what is extraordinary, a promised part was not seen or is weak, a file serves no part, a blocking problem is open or the game has no name. Then a second conversation judges files and pictures and knows nothing of the reasons of the first. After four rejections it is a draft with its flaws listed.
- **New mechanics** are written as own modules (`modules/server|client|shared`) with own scenarios. No library block has to exist for them.
- **Long work**: near the end of its context a new shift starts from the notebook, not from a summary somebody else wrote.
- **Looking things up** (`src/manual.ts`): the whole creator documentation of Roblox (text CC BY 4.0, code MIT) lies beside the types, not in this repository. `search_docs` finds passages by words and by meaning, `read_docs` opens a page. Every answer carries its page, its date and its kind, and says which words it knows nothing about. The first use of a Roblox class that neither the library proves nor anybody looked up gets a hint. For 14 questions it was never tuned on, the right page was among the first three 8 times and among the first eight 11 times, so it misses things.
- **Seeing movement**: the step `film` in `play` and `judge_part` puts three to nine moments into one picture and tells in numbers how far each thing had moved. A being, a movement or a sequence cannot be judged from a single picture. Estimated load on a phone comes with every picture (`src/phone.ts`), it was never measured on one.
- **The reviewer** (`src/judging.ts`) goes through the fields this game lives from (the 26 of `research/disciplines.json`), says for each strong, holds, weak or unseen, and by what. The engine refuses what cannot be known that way: movement from one picture, praise for sound nobody heard, a yes to a game whose first minute or most frequent action is weak. What was unseen is kept in the acceptance.
- **Learning from its own builds** (`src/learned.ts`): refused calls, failed checks, what broke, what the reviewer refused and what was corrected are counted in the notebook. After one of our own builds, one role asks what lay behind it (nine kinds of cause) and writes at most four lessons in general words, checked by the engine for names and sentences of that game. They wait beside the build until `npm run learn -- <folder> --keep`. From then on whoever runs into the same error is told once, it is counted whether that helped, and what does not help is dropped. Nothing is learned from orders of customers or from tasks kept back. The model itself learns nothing by this.
- **Nothing twice** (`src/gates.ts`, `engineMark`): a full check is kept with its version. The same files on the same engine are not played through again, also after a restart or on another machine. One changed letter, another engine or a failed check, and it is done again. The last check before delivery is always a fresh one.
- **Milestones**: whoever builds knows what was agreed. A wish that is bigger gets a whole, playable first part, and what is missing stays an open criterion. It is in the report as `open`, the customer sees it and goes on from there.
- **Money**: one purse per order (`src/meter.ts`). Every request is reserved at its highest price before it is sent. Several at once wait for what the others give back, so a build only ends when the money is really gone. An empty account of ours at the service is told apart from credits of the customer that are used up, and costs them nothing. An interrupted order goes on with what was already spent. `report.json` tells the cost by phase (understand, invent, build, judge, learn) and by role.

| Variable | Meaning |
|---|---|
| `RISEBRICK_JOB_USD` | most a customer build may cost. Default 0: no model, the planner builds |
| `RISEBRICK_JOB_TOKENS`, `RISEBRICK_JOB_HOURS` | further limits, default 5,000,000 and 4 |
| `RISEBRICK_BUILDER=blueprint` | the old way with fixed roles |
| `RISEBRICK_CACHE=1` | required for the developer. Without it every turn pays the whole conversation again |
| `RISEBRICK_EYES=0` | no pictures. The game is then handed over as a draft |
| `RISEBRICK_MODELS` | another model for single roles, JSON with its prices, for example `{"walker":{"model":"…","input":1,"output":2,"write":1,"read":0.1}}`. Empty: one model for all. Nobody has measured yet what quality that costs |
| `RISEBRICK_CACHE_TTL=1h` | keeps the cache for an hour, needs `RISEBRICK_CACHE_WRITE_HOUR_USD`. `spent` in the report says whether it would have been cheaper |
| `RISEBRICK_LIBRARY=off`, `RISEBRICK_REPEAT=on` | only for comparing: without the building blocks, and with every repeated answer sent again |
| `RISEBRICK_SHELF=list` or `pick` | only for comparing: every building block stands in the rules, or only what the search finds. Default is both. Arms L and P of `src/trial.ts` |
| `RISEBRICK_TOOLS=all` | every tool described from the start, to compare with looking seldom ones up |
| `RISEBRICK_RECORD=1` | keeps every request with its answer beside the build, for `npm run audit -- <folder>`. It is the whole project of a customer, so only for own builds |
| `RISEBRICK_API` | sends everything through a guard on this machine (`src/ceiling.ts`). Only `http://127.0.0.1:<port>` is accepted |
| `RISEBRICK_LEARNED=off` | builds without the lessons of earlier builds, to measure what they are worth |

**What is there already.** Three things are kept apart: knowledge about games (`research/`), building blocks that are installed (`library/`, read through `loadLibrary()`), and projects of other people that were only looked at (`research/outside.json`, 32 of them with revision, licence and verdict). `src/capabilities.ts` finds installed blocks for a wish in German or English on this machine, without a request. It respects what was ruled out ("ohne Shop"), names what a block brings along and what it must not run beside, and says when there is nothing. `npm run capabilities -- "…"` asks it, `-- --measure` compares it with the search before. Nothing of the 32 projects was taken over. A folder in `library/` whose manifest names foreign code without revision, licence text and permission is refused by `npm run check-library`, and the licences of what a game uses are exported beside it as `Licences.txt`.

The three gaps that were closed first, by how often 500 studied games have them: `world/rooms` (a map out of kinds of rooms, drawn anew each run from a seed), `world/placing` (an own plot that is furnished and saved), `core/minigames` (short games in turn, with voting and five ways to win). `scripts/check-modules.luau` plays them in the exported game: cheating, coming late, leaving, dying, starting again. All of it in the emulated server, nobody has seen them in Studio.

**What a game can be made of.** `npm run needs` sets 115 needs, counted roughly in the notes on 500 games, beside the blocks that do them. Every need has a block. That says what exists, not that every one of those games can be built. People: helpers, customers, an own squad (`npc/workers`, `guests`, `squad`). World: pickups, machines, growing, disasters, puzzles, anomalies, an endless way, fishing, a canvas. Vehicles: `vehicle/ride` (horses, bikes, boats, boards), `rails`, `tuning` (cars and rides, not aircraft). The rest: `ui/map`, `camera/photos` with replays, `core/rhythm`, `story/endings`, `story/clues`, `core/clans`. Each has settings, an `example.json`, unit tests and a `play.luau`, which plays it in the exported game, alone and among a quarter of all others (`src/play.test.ts`). Clans live in a shared store without any player in it (`core/save` `:Shared`, `:Top`), so a member can only be sent away while being on the same server. How riding, boats and carts feel depends on real physics and was never seen in Studio.

**What a month leaves.** `npm run month` calculates plans from `research/tariffs.json` in whole millionths of a euro. It books nothing: the books are in the database, and `scripts/credits.test.mjs` lets a whole month run through them, also one in which everything fails. `fits()` in `src/economics.ts` says whether a first build fits its plan. Until ten builds were really paid for, it says "unknown".

By hand: `node src/deliver.ts <folder> "<sentence>" --usd 20`, later `node src/deliver.ts <folder> --wish "make it faster" --usd 5`.

**What is proven and what is not.** `src/deliver.test.ts` takes an order through the real worker, the real job and the real checks, takes the machine down in between and continues weeks later with a wish. The model in it is a script written by hand (`fixtures/developer/model.ts`). That proves the way, not how good the decisions of a real model are. No paid run has happened. Time, cost, completion rate and quality are unknown. Checks run in a simulated Roblox, not in Studio.

**How far each ability is (31.12.2026).** Script: a hand-written script in place of the model, on the rebuilt server. Nothing in this table was verified with a paid model, in Roblox Studio or by players.

| Ability | In the way of a customer | Furthest evidence | Missing |
|---|---|---|---|
| Understanding the customer, keeping their words apart from our assumptions | yes | script | real conversations |
| Inventing, direction, promises followed through the build | yes | script | whether ideas get better |
| Way of a player, what nobody thought of | yes | script | whether a model finds the right things |
| Writing own mechanics, versions, going on after a crash | yes | script, crash tested | long real builds |
| Looking up Roblox | yes | measured on 56 questions | pages it does not find |
| Pictures, films | yes | script, drawn by us | light, physics and movement of Roblox |
| Disturbances, cheaters, one or many players | yes | run on real built games | network, bodies moved by cheaters |
| Reviewer by field, three answers | yes | script | agreement with people |
| Learning from own builds | own builds only | script | no lesson yet, no measured effect |
| Connected places with tasks (`build_route`) | yes | local lobby, code puzzle, return trip, saved win | real model choice, Studio, replay value |
| Shared scene review (`judge_part.also`) | yes | scripted separate verdicts in one call | actual spend and agreement with humans |
| Cost by phase, hard limits | yes | script | real prices of a game |
| Another model per role | switch, off | script | quality compared |
| Sound | placed and checked for presence | nobody listened | ears |
| Playtest in Studio (`playtest`) | no, needs a PC | prepared | the first run |
| Fun, wanting to come back | test players find what cannot be fun | owner: 1 of 10 for the first game, before the developer existed | real players |

**Expected cost, arithmetic and no measurement.** 150 turns with 150,000 tokens of conversation on average, 300,000 new tokens and 250,000 tokens of answers, at $4 in, $20 out, $5 cache write and $0.20 cache read per million: 4.50 + 1.50 + 5.00 = about $11. Without the cache the same work would read for $90. Understanding the customer, the way, what was overlooked and the three answers are about 25 more requests, roughly $2 to $4.

**Measuring it.** `node src/trial.ts` lists 14 open tasks, `--holdout` the 10 kept back (`research/trials.json`). With `--usd` and a paid model each goes the way of a customer with nothing but its prompt. `trial.json` notes what was finished, proven, written, spent, and the engine it ran on. Scripted runs never count, a rating only comes from a person. Nothing has been measured yet.

**Comparing ways of building.** `node src/trial.ts --only metal --arms A,E --usd 15 --most 30` builds the same order in several ways (`arms` in `src/trial.ts`): A as before, B nothing sent twice, C own models for roles, D without building blocks, E everything. `--most` is the end for all of it, what could cost more does not start. The result counts the money for drafts too (`usdPerFinished`), names no winner below eight common tasks, and puts the games into `blind/` without a hint of how they were made. `blind-key.json` is opened after somebody has judged. What the cache saves needs no arm: every bill holds what it would have cost without. What came before the credits is not one of the arms, so A is today's engine with the savings switched off.

**What a request is made of (31.12.2026).** Counted for free by the service, nothing was generated: the instructions of the developer are 11,195 tokens, all tools 16,279. Tools that are seldom needed are now looked up when they are (`defer_loading`), which leaves 10,519 at the start, 35 % less, and 215 more for one that is opened. Because this part is read from the cache, it saves cents per game and no more. Several calls whose results only the next call needs go through `together`: the engine does them here, at no price, and only the end comes back to the model. Work nobody waits for can go as a batch at half the price (`src/batch.ts`: learning, comparing with `npm run inventing -- --wait`), never the order of a customer.

**Is the cache really read?** `src/prefix.ts` compares every request with the one before, byte by byte in the order of the service, and `calls.jsonl` names the first place that changed (`broke`) or whether it only took too long (`missed`). With the script the conversation of the developer never broke. Whether the service then reads it is only shown by a paid run. `npm run audit` lists for one build what was sent more often than needed.

**Which model does what** (`src/routing.ts`). Inventing, programming, repairing and judging stay with the strong model. Only `walker`, `stranger`, `researcher` and `learner` may get another one, because they read or say what they see and decide nothing. `npm run routes -- --strong <model> --solid <model> --out <file>` takes what is offered and what it costs from the service on that day and refuses a model that has a newer version. It saves a few percent by calculation. The quality was not compared.

**One Starter customer, from signing up to the file** (`npm run starter` in the folder above). The idea goes into the form of the website, the worker builds, nobody helps. Three ways: `-- --rehearse` with a script instead of the service, `-- --check` lists what is missing, `-- --paid` needs the key, the approval of the owner for that day and an idea nobody here ever used. At most 1,000 credits and 10 USD, held by a guard that alone has the key, writes the most a request can cost to disk before it leaves and goes on in the same book after a restart. Kept are every request and answer, pictures of the customer's pages, all versions, the game, the database and a report that compares three separate books. A game counts as whole only when a scenario on the delivered files begins, goes on, is won or lost and starts again (`src/whole.ts`). The rehearsal runs in `check:all`. **No paid one has happened.**

**Several customers with 450 credits, judged blind** (`npm run trial` in the folder above, `scripts/credit-trial.mjs`, `src/blind.ts`). The same way through the website for every order, with the limits of `starter-450` in a database of its own: 350 credits for the first game, the rest for one change the customer may ask for. 450 is an experiment, no page, plan or price knows of it and a test keeps it so.
- `-- --rehearse`: two customers with a script instead of the service, runs in `check:all`. `-- --check --ideas ideas.txt --strong <model>`: what it would cost and what is missing. One order on each line, ` || ` before the change.
- `-- --paid` starts only with the key and `RISEBRICK_TRIAL_APPROVED=trial-450-<most USD for all>-usd:<date>`, set by the owner for that day, high enough for every order at its worst (5.52 USD each) and only for orders nobody here ever used. The approval for `npm run starter` does not open it.
- The games come back mixed up as `blind/spiel-1`, `spiel-2`. The key lies in `geheim/` and stays closed until each has a verdict: `-- --say "spiel-1 bilder 4 5 3 ja own words" --in <folder>`, for new, clear and fun from 1 to 5 and "would you play it". Verdicts from pictures and from Studio are counted apart. `-- --open` then writes `ergebnis.md`: cost of each finished game, what failed, how many fit into 450 credits, what people said. A rehearsal is named as one, it says nothing about creativity. **No paid one has happened.**

**Does the inventing help?** Unknown. A study found that ordinary people as starting points make ideas more *different* (arXiv 2602.20408), it did not measure whether they are better, and models are poor judges of that. So `npm run inventing -- --usd 10` lets the same wish go both ways, through `src/imagine.ts` and through one well asked model, and writes `blind.md` for a person and `key.json` with the solution. Without `--usd` nothing starts. Expected cost of inventing one direction, arithmetic only: about $1 to $3.

**Left out on purpose.** Automatic change to another model when one refuses: its price is not in our reservation. A refusal is told to the model once, then the order ends as a draft.


### How much game
The direction says for every idea how large the place has to be (`size`) and what comes into play after the first round (`amount`, four to ten things), each in the form this kind of game has it. Both become promised parts: they have to be met on the way (journey) and seen in the running game (judge_part) before finish. No rule about rooms or any genre. It costs more turns and money per build, unmeasured, and no paid build has used it yet.

### Connected places on a small budget

For a team journey, open `build_route` before writing `world.json`. The developer supplies a departure, lobby furnishings, title, premise, two to twelve named places, a sequence of goals and the ending. The tool expands those decisions locally into editable files. It leaves existing maps and story systems alone. Existing models take precedence over catalogue names. Set `part` to an existing environment promise to associate the generated files with its next review.

Each place has a 40-stud square footprint inside one chapter. Choose turns or use automatic layout. First visits follow the list, earlier places can matter again. The last action before entering a new place opens its door. Goals support gathering, activating or replacing an object, reading randomized digits, choosing between exhibits, or waiting for the signal of a server module written for this game. Place and slot numbers start at one, e.g. `P2S1`. A choice uses one slot per option, a code one per note plus the keypad. Six slots per place. For special layouts, branching stories or other play, use the regular files and systems. The tool grants no journey, scenario, originality or release evidence.

`node --test src/route-builder.test.ts` with the Roblox tools and `RISEBRICK_TYPES` exercises the exported place in the local emulator. The fixture compares bytes of compact decisions and generated files. It measures neither paid tokens nor final quality.

For up to four promises demonstrated together, pass the extra ids in `judge_part.also`. A single play and critic request share the pictures. Each id needs an independent finding, a weak or missing part needs a repair, movement still requires film. Invalid answers may require paid retries under the existing budget. Unrelated moments need separate sessions.

### The thrifty way
`RISEBRICK_LEAN=1`, set by the worker of the website for every order (`RISEBRICK_FULL=1` turns it off). Made because the first paid order of the owner spent over two dollars before the game was near its end.
- One strong head finds, doubts and works out the idea in one conversation (`alone` in `src/imagine.ts`) instead of muses, a skeptic, a director and judges.
- Real games are only read on the web when the order names one. No walker and no specialists before the first file, none at the end. Reviewer, the customer's advocate, every gate and every played check stay as they were.
- Three kinds of models (`thrifty` in `src/routing.ts`): strong decides the idea and whether the game is good enough, solid builds, small reads and looks. The strong one takes over the building (`handOver` in `src/developer.ts`) as soon as an outside look finds that something the game lives from is missing or weak, or when the solid one stops or goes in circles. It stays 8 turns, then the solid one goes on, and it is called at most three times (on 2.1. it stayed from the first look to the end, which was dear). The log of the worker says how each order ended, what it cost and how many requests went to the strong one. Answers that do not hold still go to the strong one.
- The conversation of the developer starts afresh from its notebook after about 80,000 tokens instead of 190,000, because all of it is paid again with every step.

What it saves is calculated, not measured, and nobody has compared the games. That takes a paid run.

## Commands

Use Rojo 7.7.1, Selene 0.33, Lune 0.11.2, Node 22.18+ and luau-lsp. For the additional offline type gate, download [Roblox type definitions](https://github.com/JohnnyMorganz/luau-lsp/blob/main/scripts/globalTypes.d.luau) and set `RISEBRICK_TYPES` to the absolute file path. Without it, legacy commands skip the type gate. This checks runtime scripts and building blocks, excluding the Lune test harness. The signatures are supplementary to the Roblox API dump.


```bash
cd engine
npm install
npm run build-game -- examples/horror-intro.json   # → out/<slug>/game.rbxlx (+ gates)
npm run check-library                              # building blocks: lint + Luau tests
npm test                                           # TypeScript tests
npm run check                                      # TypeScript types
npm run desk -- start <folder> "<idea>"            # full model build without an API key
npm run desk -- next <folder> [answer.json]        # read a question, answer it through a file
```

`desk` stands in for the paid model: every question the engine would send to the API becomes a file, and an assistant or a person answers it with a file. The answers go through the same checks and repairs. Set RISEBRICK_TYPES first, model builds need the type gate.

Run `bash scripts/setup-tools.sh` in the repository root once. It installs all tools, the type definitions and the packages. `npm run check:all -- engine` then runs every engine check at the same time. Where GitHub downloads are blocked, use `cargo install rojo selene lune --locked`. On Windows or Mac you can use Rokit/Aftman instead.

You can open `out/<slug>/game.rbxlx` directly in Roblox Studio. You can also run `rojo serve` in `out/<slug>/` and connect with the Rojo plugin.

## Writing a system

```
library/<category>/<name>/
  system.json   id, title, summary (for the agents), genres, dependsOn, config fields
  server.luau   optional
  client.luau   optional
  shared.luau   pure logic (both sides receive it as ctx.shared[id])
  test.luau     Lune tests for shared logic
```

- `shared.luau` stays **free of dependencies** (pure Luau + `task`), so `test.luau` can test it unchanged in Lune.
  - Roblox services (`game`, `Workspace`, remotes) are used only in `server.luau`/`client.luau`.
  - Tests: `test.luau` returns `function(t)` with `t.test(name, fn)` and `t.expect(v).toBe/.toEqual/.toBeCloseTo/.toBeNil/.toBeTruthy/.toThrow`.
- Each side returns a table with `Init(self, config, ctx)` and `Start(self)`.
  - `config` is checked and filled with defaults.
  - `ctx.systems[id]` gives access to other systems on the same side, e.g. `ctx.systems["world/atmosphere"]:Apply("horror")`.
- Config field types: `number`, `integer`, `string`, `boolean`, `enum`, `color` (`#rrggbb`), `vector3` (`[x, y, z]`), `list`, `object`. Use `min`/`max`/`default` to set limits the agents cannot break.
- Use `--!strict` and tabs. Never make HTTP calls in the game. Never write to the DataStore yourself, use the save system.

## Rules for systems and games

Taken over from the first build order of 15 December 2026. They still apply.

**Systems**
- The `summary` in `system.json` must let an agent use the system correctly without reading its code.
- The server decides, the client only shows and sends input. Every client input is validated and rate limited.
- Works with 1 to 50 players. `task.wait` instead of `wait()`, no `spawn`. Connections are cleaned up.
- No per-frame loops on the server without a reason, NPC updates are throttled. Parts, lights and particles stay limited for weak phones.
- The save system handles session locking, versions and migration, autosave, saving on leave and shutdown, retries. It stores no foreign data.
- Network ownership of vehicles and physical objects is set on purpose. Input covers PC, touch with safe areas, and controller.

**Co-op**
- Test each game with 1, 2 and 4 players, within the player count of its spec.
- Cutscenes run for everybody in sync or per player, as the spec says. Goals count for the team.
- Late joiners get the current state. A player who leaves blocks nothing. Death leads to spectating, then revival or a checkpoint.
- An NPC is never unfair: there is a way out and a warning.

**Levels**
- Everything is reachable, nothing overlaps, the spawn is safe, NPCs have paths. No placeholder texts, no broken UI, no errors in the output.

**Agents and checks**
- Checks run from cheap to expensive: lint, types, build, structure, logic, simulation, server, playtest. A finding names file, line, rule, text and a suggestion.
- Each agent gets only the part of the spec, files and findings it needs. The model sits behind `src/llm.ts` and can be swapped. Agents write only inside the project folder of their build.
- When a limit is reached, the result is an honest failure report, never half a game marked as finished.
- `cost.json` records agent, model, tokens in and out, duration and result per call, plus a sum, so that it fits the build orders in the database.
- A learned skill keeps its code, description with limits, tests, origin (build, prompt, date) and check status. Failures are stored with cause and fix.
- Benchmark criteria can be checked by a machine where possible, e.g. "buying the same receipt twice has one effect". The categories are spread evenly.
- Never invent a Roblox API. Check classes and members in the API dump and every Open Cloud call in the current documentation, otherwise mark it as unchecked.

**Assets**
- Only assets from the manifest go into games, each with id, type, tags, license, source, check status, preview and size. Sounds are matched in loudness.
- Until animation ownership is settled, movement comes from code, default animations and camera work.

**Still to be checked with Roblox:** playback of uploaded animations in a customer's game, price and hard limits of Luau execution, creating passes and products through OAuth, several clients through the Studio MCP server, license of Cube results, and the content questionnaire for horror with jumpscares.

## Selene and `roblox.yml`

Selene normally downloads the Roblox API from GitHub. That does not always work, so the engine includes `roblox.yml`. It was generated from Roblox's own API dump (`https://setup.rbxcdn.com/<versionQTStudio>-API-Dump.json`).

To regenerate it: use a Selene build that reads `SELENE_API_DUMP_FILE`, or run `selene generate-roblox-std` with internet access.

## Repeated team rounds

Append `; rounds 300s` or `; Runden 600 Sekunden` to a supported delivery or production prompt. The allowed range is 30–7200 seconds. With just `; rounds` the compiler estimates a time from the goal with a 120-second minimum. Playtest travel and difficulty before relying on this estimate. Omit the suffix to keep the original contract.

```sh
npm run engine -- "Lobby: Verdiene 48 Münzen mit Batterien aus Metall und Kabeln; Preise 3,7,12; Upgrade 6; Runden 600 Sekunden" --max-tokens 0
npm run engine -- "Deliver 12 batteries from workshop optionally via research to clinic with upgrade at cafe; rounds 300s" --max-tokens 0
```

Readiness applies once where configured. Each round shows the goal on the HUD for five seconds before enabling stations. The server pauses below the player minimum. A win or timeout shows for three seconds. Only wins add a session team star and show a three-second reward. After five seconds of intermission the next intro resets inventory, balances and upgrades. Inspect `rounds.json` for local results. Lune drives the exported logic with simulated services and time. Real clients, HUD readability and pacing still need Studio.

## Turning the entry plan into runtime code

```bash
npm run engine -- "Lobby: Archiv → Werkstatt → Apotheke → Funkraum" --route --max-tokens 0
npm run engine -- "Lobby: Deliver 10 parcels from airport via workshop and research to clinic" --max-tokens 0
npm run engine -- "No lobby: Deliver 10 parcels from airport via workshop and research to clinic" --max-tokens 0
```

With a route, use the prefix to distinguish readiness from a room named Lobby. For model builds the planner chooses the entry from the original brief, including after repair. Standalone specs can opt in with `entry` set to `party` or `lobby`. Both install the same Ready prompt on SpawnLocation and a client status panel. Other specs use the existing direct boot. Matchmaking, partner selection and voting remain suggestions. If requested by the planner, these unsupported modes are reported as pending and the runtime starts directly.

The server checks the first eligible roster slots in GetPlayers order up to the configured capacity. The minimum defaults to one. Capacity comes from multiplayer.max or core/party capacity, default four. Both must agree when present. Each participant must be alive, within ten studs and ready. Interact again to cancel. A lost ready vote cancels the three-second countdown. An unready player inside the active roster can delay startup until they opt in or leave. Arrivals after release follow the existing game logic without another countdown. This is one shared start per server. There is no separate map, teleport, rematch or cross-server queue. Avatars can move while waiting.

Read `entry.json` in the output folder. The entry gate compares both exported wrappers with trusted source before running them with simulated services, time and input. Boot.run is a counter here. Gameplay is exercised separately. Verify actual prompt visibility, mobile input, streaming, cutscene timing and player capacity in Studio. For the generated hospital use `npm run studio -- --prepare 4 --ready` to include one readiness input per client before capture. The draft still needs the actual Studio tool arguments. Omit the flag for a directly built example without the entry field.

## Adaptive Agents

Run `npm run plan -- "Collect moon dust and sell it"` to inspect proposed tasks and `npm run engine -- "Collect moon dust and sell it" --estimate` to see which specialists would be called. Fully local builds have an empty routing list. Model generation keeps the five production roles and existing technical gates. Before generation, the prompt, exclusions, action count, genre hints and requested presentation determine the routing. It is a heuristic and can misread negation or unfamiliar phrasing.

- `specialist` requests a separate structured brief once per build. Repairs reuse that brief.
- `local` supplies an instruction to the owning role in its existing request. This uses some input tokens.
- `omitted` suppresses optional work such as unrequested cinematics. Explicit exclusions are forwarded to the primary roles.

Compare `estimate.json` with `agents.json` in the output directory. Each assignment records its owner, reason, mode, specialist request attempts including retries, whether a brief arrived and whether a checklist was prepared. Preparing a checklist does not establish that the generated game follows it. Inspect the director review and run playtests.

For the same 60 catalog and 12 additional prompts, forced model previews without tool follow-ups or repairs fell from 941 planned requests on 6a5c2c4 to 555. Uncalibrated token estimates fell from 2,721,940 to 2,008,167 including local checklists. The hospital brief retained all eleven specialists. No paid calls, measured price savings or visual quality comparisons were involved.

## Game Director

Run `npm run plan -- "Wir werfen Planeten in schwarze Löcher und verändern die Schwerkraft"` to preview a brief without a genre label. Try `npm run plan -- "Cozy simulator: collect moon dust and sell it"` for a continuous loop. Inspect `director.beats` for the intended first interaction, response, decision, payoff and retry path. The transitions describe a proposed experience. They do not execute gameplay or add a new runtime system.

Builds save `director.json`. Local rules combine recognized actions with the requested atmosphere, entry, story and camera constraints. Unknown actions may receive generic suggestions. The existing Messages designer turn requests a bounded treatment and can refine its seven fields. It is validated separately from GameSpec. Check `origin` for local or designer output. Architects, world builders, programmers and their specialists receive relevant excerpts. No additional model round trip is required. Extra text still consumes tokens on paid runs.

Review `director-review-<round>.json` for potential mismatches involving story data, camera sequences or shop inclusion. These structural checks leave findings pending for human review because a custom implementation may use other systems. The playtest remains open even without flags. Recorded responses verify routing only. The 72 planning cases check transition destinations and reset structure, without executing the proposed loops.

## Composed rooms

`dressing.scheme: "composed"` furnishes a room with complete working areas instead of single objects. `dressing.groups` names the main use first and an optional second use that lends areas, for example `["care", "sterile"]` for intensive care. Without `scheme` nothing changes.

`src/interiors.ts` holds the concepts. Each has several areas of about 12 by 12 studs, one per corner, plus alternatives for walls without a door, a finish for corners that already hold a hiding place, pickup or prop, and floor and wall colors. A bed bay consists of the bed, service panel, monitor, drip, bedside table with lamp, table, chair, chart, curtain and floor marking. The first object is the reason for the area. If it does not fit, the whole area is skipped and the next one is tried. Companions may move up to 1.5 studs, otherwise they are left out. Authored items keep their place. The walkway between the doors stays free, and nothing tall stands between an entrance and a locked door or pickup. `condition` with a word such as abandoned adds loose paper and ceiling debris.

`src/fittings.ts` adds 59 original box models for walls, floors and ceilings. A new use needs a list of areas in `concepts`, no new code. Generated room plans and `--route` use composed rooms for recognized purposes.

Measured on `examples/hospital.json` from all 26 entrances: 26 objects in view on average instead of 10, at least 15 instead of 2. The export grew from 2,414 to 6,980 parts, and the furnishing budget from 3,500 to 9,000. Frame rate on phones and in Studio is not measured.

## Open worlds

`npm run engine -- "Tycoon mit Rennstrecke in einer Neonstadt"` plans and builds an outdoor world without a model when every recognized action is covered. `--world` forces it.

- `world.site` (`src/site.ts`) replaces the room grid. **Areas** have a role (start, finish, meeting, shop, plot, collect, sell, unlock, arena, landmark, scenery, launch, training, pen, gear), a size, a height and an entrance side. **Routes** are trails, roads, race tracks, runways, rivers, jump courses and ring flights with ordered gates. `surround: "cliffs"` closes a compact map with layered rock walls and puts enlarged plants of the same world behind them, `ground.checker` tiles the floor. The planner uses both when a prompt asks for one activity on foot. The rule comes from watching public still frames of popular games: short ways, a calm bright floor, colour only on finds and gear, very large things at the edge.
- `siteProblems` rejects overlaps, routes through areas, steep or sharp roads, self-crossing tracks, impossible jumps and areas nobody can reach. Each message names the entry and the change.
- `src/world-plan.ts` reads activities (drive, fly, climb, gather, produce, contest, survive, react, launch, stride, explore) and a setting from a German or English prompt. Activities combine on one map. Recognized actions outside this list are reported as open, and the prompt then needs a model. Model runs receive the checked layout as a starting point.
- Two teams hold rings in `core/contest` (areas with the role `arena`), swords and hits are only added when the prompt mentions fighting. `core/survive` drains a heart that players feed with supplies while storms strike marked spots outside the refuge (roles `refuge` and `supply`). `scripts/check-rounds.luau` plays both to the end: a draw of rings, contested rings, attacks inside and outside the arena, two full rounds, a neglected heart that must go out and a single runner who must be able to hold out at walking speed. Both use the one shared round, so a world has one of them. `moving` on a course makes most of its steps move.
- Three more systems run these worlds. `world/checkpoints` handles ordered gates, laps, timing, falls and moving steps. `world/areas` handles collecting, selling, unlocking, bag upgrades and plots. `vehicle/garage` builds original cars and planes.

`scripts/emulator.luau` stands in for a Roblox server. It loads the exported place and runs its real Boot script in virtual time.
- The `boot` gate starts **every** generated game, lets two players join, visits each place and leave.
- The `site` gate plays each gated route, falls off courses, fills and sells a bag, pays for a locked area, claims and upgrades a plot and checks that a second player cannot take it.

There is no physics, collision, replication, rendering or client code in the stand-in. Driving feel, jump comfort and performance still need Roblox. Combat arenas have geometry only.

## Launch and collect worlds, named games

`npm run engine -- "Throw a snowball over the mountains and collect penguins"` needs no model. Nothing here belongs to one genre or one game. Five building blocks can be used alone:
- `player/launch`: pad, timing meter, body motion, camera flight through zones, find, carry home. Throw, kick, cast, drop and press differ in motion and words, the way is up, across or down. The server decides timing, distance and finds.
- `player/training` and `economy/collection`: stations that raise a value, pens with slots, income, earnings while away, rare finishes and a book of finds.
- `player/motion`: ten body motions as joint angles in code, so no animation has to be uploaded.
- `world/models`: models written as short lines of parts in `world.site.models`. Creatures, scenery and projectiles come from `src/models.ts`, but a model run can write its own. `area.set` places them, `site.sky` hangs them in the air, `site.zones` describes what a flight passes. Forms are box, ball, cylinder and slope, plus `egg`, a freely stretched ball, and an optional tilt in degrees. `src/creatures.ts` holds the modelling tools that place eyes, bellies, wings and spikes by angle on a curved body, `src/scenery.ts` and `src/nature.ts` use the same tools.

`src/launch.ts` turns a brief into zones, 32 creatures, prices and a map. `rehearse` simulates a patient player: eight zones after 0.5, 1.6, 4, 8, 14, 23, 35 and 52 minutes. `settle` shrinks or drops decoration that would block a pad. An object without a model of its own flies as a crate, and `reference.json` says so.

**"Recreate <game>".** `src/homage.ts` looks the title up in `research/references.json` (public guides, own words, sources) and `research/listings.json`. Only what players do is used. Name, world, creatures, prices and code are new, and words in the prompt win over the reference. `reference.json` lists what was built, what is open and what is not documented, such as the exact map of the original. An unknown title is reported and never guessed.

`scripts/check-launch.luau` plays every such world in the emulated server: good and poor timing, carrying, income, training, following only the shown goals to zone four, a second player and a player who leaves. The `client` gate runs whole flights. Trails, body motion and pacing are unseen in Roblox. Forged releases are only refused by the server's own time window. Missing compared with the game family: index rewards, trading, codes, timed events and paid passes.

## Every step makes you faster

`src/stride.ts` plans games of the "+1 speed" kind as data: six stages whose gaps need more and more walking speed, what a step on them is worth, machines to train on and a rebirth. `library/player/stride` counts real ground distance on the server, so a step is worth something only when it was walked. The plan and the running game share one speed curve, which is why a gate can say "Speed 1.7K" and mean it. The mechanic combines with others (a field to collect on, own rules, plots) and takes any theme.

Lanes are troughs with walls, a glowing floor that sends players back to the last checkpoint, pillars and one colour per stage. Shops sell a factor per step, never a jump over a stage.

`scripts/check-stride.luau` plays the exported place: every gap must be possible at the needed speed and impossible with the speed of the stage before, training, travel and a rebirth must work, a second player must keep an own progress. It does not simulate Roblox physics or walls. A chaser is not part of it and is reported as open.

## Looking at real games and asking back

**Knowledge of real games.** `research/games.json` holds what readers wrote down about real Roblox games of ten kinds: what players do, why people come back, first minute, parts, look, screen, shop, what is sold, and lessons with a reason. The readers saw the public page, posters and stills from public recordings. Nobody played the games. `seen` in each record says how much was visible, and shop windows rarely were. Records are in our own words and never carry texts, characters or maps. `src/brain.ts` finds the games closest to an idea in German or English and says nothing when none is close. They decide what the words leave open: the usual activity when the idea names none (at least three relatives), look and amount of display, order of suggestions in the interview. A model gets the closest lessons as facts, without titles. A studied game that is named in the prompt needs no network. If its main play is not in the library, the build stops with "needs a model" instead of making something else.

```bash
npm run brain                                  # what real games have and the library does not
npm run brain -- "Ein Horrorspiel in der Schule" # closest games and their lessons
```

Before a build, `src/prepare.ts` looks at public pages. A named game is read from its Roblox page, its passes, products and badges, the community wiki and YouTube search results (`src/study.ts`). An own idea is compared with up to three of the most played games of its kind. Only search words go out, never the text of the user. Every finding carries its proof and counts as sure only when the maker or the wiki says so, or two kinds of source agree. A finding that maps to something the planner can build becomes a sentence of the brief, so the reference decides mechanics, structure and pacing. Names, characters, assets, texts and code stay our own. Studies are kept for a week in `skills/studies/` (not in git). A failed request never stops a build. `study.json` in the output lists findings, sources and what is missing.

Limits: pictures are only measured (brightness, colour). What they show is not understood without a model. Maps and exact numbers of a reference are not copied.

`src/interview.ts` turns an idea into questions with suggested answers: play, place, mood, what is found or sold, a special rule, difficulty, time, players, extras, opening, amount of screen elements, name. Questions the idea already answers are left out, and a new question can follow from an answer. Every answer is a sentence the planner understands, and a test checks the effect of each one in German and English. The dashboard uses the same file.

```sh
npm run engine -- "Recreate Grow a Garden on the moon" --ask     # asks in the terminal
npm run engine -- "..." --answers answers.json                   # {"mood":{"picks":["fun"]},"name":{"own":"Moon Sprouts"}}
npm run engine -- "..." --offline                                # no look at real games
```

`RISEBRICK_LOOK=off` turns the look off for the worker.

### With a model: reading games and asking what only this idea raises

`src/research.ts` lets the model pick at least six games (three of the biggest, two rising, one that fans love), reads their pages, guides and real frames of recordings, and writes one play report per game: first 60 seconds, what the hands do every ten seconds, sound, brightness, camera, length of a round, complaints. Out of these come what all good games of this kind have, what bad ones do wrong, what nobody does yet, and three exact kinds of play with one chosen. Every claim quotes its source or says "not proven", the engine looks each quote up in the text it fetched. Only search words go out, never the sentence. Checked readings go to `research/kinds.json` without titles and are used and improved by the next reading of the same kind. A run that was interrupted continues from `recherche/sources.json`.

`src/talk.ts` turns this into at most five questions, each with two to four answers, an own answer and "you decide". It refuses questions that would fit any idea, that the sentence already answers, or whose answers change nothing. The customer reads in one sentence what an answer changes, then five sentences about the game and "more or less of this". Whoever changes an answer there gets new sentences. `reviewConcept` refuses a concept that ignores an answer.

```sh
npm run concepts -- ask <folder> "<sentence>" --desk
npm run concepts -- answer <folder> "1b 2=eigene Worte" --desk
npm run concepts -- start <folder> --desk
```

The website goes the same way: `job.ts` sends one round after the other, `remote.ts` passes it on (`ask_customer`), the page answers with `answer_build`, and after 15 minutes without an answer the engine decides. This needs `ENGINE_ASKS=1` on the website, set when the engine machine has a model. Without a model the fixed questions of `src/interview.ts` stay.

`concepts/fragen/` holds ten sentences with readings and questions. They were answered through `desk` during development. Limits: recordings are seen as single frames, nobody played the games and nobody listened to them. Badges, shop prices and wikis were blocked by the network at the time.

## Three concepts before a build

An idea becomes three different games on paper before anything is built. The customer chooses, mixes or asks for more.

```sh
npm run concepts -- start <folder> "<idea>" --desk     # or --paid with an approved budget, --ask to ask back first
npm run concepts -- show <folder>
npm run concepts -- pick <folder> 2                      # needs no model
npm run concepts -- pick <folder> "mische 1 und 3" --desk
npm run concepts -- pick <folder> "drei neue, aber gruseliger" --desk
```

`src/concept.ts` holds the format, the two roles and the checks, `src/session.ts` the talk in `<folder>/concepts.json` (and `concepts.md` to read). Numbers only grow, so "2" keeps its meaning.

Before the designer writes, `src/spark.ts` looks for the idea itself: the thoughts everybody has first are said and put aside, then come many short ones, each a single rule the whole game follows (`research/signatures.json` holds how games of their own kind do that, without names), and three go on. How far they go follows the wish. The checks refuse what is empty, expected or there twice, whether it is brilliant they cannot tell.

1. The designer gets the words of the customer, the answers of the interview, findings and lessons without titles, and the list of building blocks. It returns three concepts.
2. The checks refuse: two concepts with the same act, camera and relation, or mostly the same words (`tooAlike`), a word of the customer that no quoted wish covers, anything the customer ruled out, a wrong number of players, a start slower than ten seconds, empty phrases, selling power, unknown building blocks, and a main play the library lacks without naming the work. Up to four answers, then it stops.
3. The critic judges six points and strikes the weakest. Its replacement is checked against the other two and the struck one. It carries no verdict, because nobody judged it. If no replacement passes, the struck one stays.

Without a model there are no concepts, and the command says so. Templates would not be ideas.

`concepts/` holds five sets (throwing, horror for two, café, planes, toast). They were written through `desk` during development, not by a paid model call, and the same writer judged them, so the verdicts are not independent. A test runs all of them through the checks.

Limits: the checks find missing, copied and contradictory parts, they cannot tell whether an idea is good. Names are compared with the 500 studied Roblox games only, so a likeness to a game elsewhere has to be noticed by the critic or a person.

## From a concept to a game

```bash
npm run desk -- start <folder> concepts/wurf 1     # build concept 1, somebody answers through files
npm run engine -- --concept concepts/wurf:1        # the same with a paid model and an approved budget
```

With a concept the pipeline does not plan by word rules. `src/blueprint.ts` runs inside the same pipeline and keeps its gates and repairs:

1. **Blueprint.** The lead gets the concept as named points (core, special, surprise, week …) and returns decisions, ground, systems, numbers, missing abilities and proof. Every part names the point it serves. The checks refuse parts that serve nothing, points nobody serves, `core` or `special` postponed, `special` without a scenario, a shop the concept does not sell, unknown systems and wrong configs.
2. **Numbers.** `src/pace.ts` plays seven days with the table for a beginner and a practised player: first reward within 90 seconds, no more than 8 minutes without anything new, something on every day. Each number names where it stands in the game (`team-throw.days`, `map.Start>Kornau`), and the finished map is measured against it. The yields per round are assumptions, the report says so.
3. **Ground.** Either a sentence for the planner (`compileWorld` as a tool) or an own map the level builder draws. Drawn areas are not furnished again. **Drawn in parts** (`src/drawing.ts`): the map of "Egg Up!" has 199 models and 126 KB, no model writes that in one answer. The first answer is the plan (rooms, sets, zones, sky) and may name things without drawing them. The engine then asks for them place by place, at most 14 at once, and checks every answer on its own. Corrections return only `change` (models, rooms or zones by name). The longest answer fell to about 22 KB.
4. **Missing abilities** are written and proven in two games as before (`learnAbilities` in `src/invent.ts`). New: `tune` holds the values of an ability with an explanation, so another game sets its own without touching code.
5. **Comparison.** After green gates the keeper reads the concept next to the game and calls each point kept, changed or lost, naming things that exist. Lost `core` or `special` sends the build back to the lead with the reason. Everything else that changed stands in `pending`.
6. **Looking at it** (before the comparison, `src/eyes.ts`). On by itself for every real model when `bpy` and Playwright are there (`openEyes`), `RISEBRICK_EYES=0` keeps it off: the engine runs the exported game, photographs the start, the same moment on a phone, the whole map from above, areas, shop, flight and several zones with the interface, and for a game without a launch three moments of its own scenario (about two minutes for eleven pictures) and shows them to the critic, who names at most eight things with picture, reason and exact change. `must` goes to the level builder as a change, the game is built, checked and photographed again. From the second look on the critic says which version is better, a worse one is thrown away. It ends after three rounds of changes. What stays open, pictures that are missing and builds nobody looked at stand in `pending`. Only the critic gets pictures and only those the engine took. In the run so far critic and builder were the same writer, so it proves the loop, not the taste.
   - **The bar** (`src/bar.ts`). Before anything is drawn the engine loads up to six posters of the most played games of this kind (only ids go outside, the pictures stay in the run folder). Level builder and critic see them as a bar for amount, size, colour, light and loudness, never as a design. The critic lays every picture beside them and has to name a must wherever they win. Colour and brightness of both sides are measured. Without a connection the report says that nothing was compared.
   - **What a Roblox game is** (`research/essence.json`, `src/essence.ts`) stands before everything else in every request: 15 laws, 10 shapes a game can have, 6 mistakes. Only the words of the customer are stronger. Every concept grown from a spark says its `round`: what comes back, what is dealt anew, how one loses, what others see. `foreignIn` reads off a finished game whether it is a film with walking in it and is the ninth condition of the gate. It finds missing parts, not missing fun.
   - **What people did not like** (`research/verdicts.json`) is a rule for every later game. Add a row whenever a criticism would be true for other games too.
   - **How good games are made** (`research/techniques.json`, `src/techniques.ts`): 32 rules in our own words about the first minute, the loop, upgrades, prices, coming back, feel, windows and selling, each with its reason, its links and how sure it is (`official-documentation` or `practitioner`). Lead, level builder, critic and the two concept roles get the ones for their work as `craft`, for every kind of game. What the customer switched off ("without shop") takes its rules along, and the wish always beats them. The file lists 23 videos chosen by topic and views. YouTube does not hand out transcripts here, so of them only title, description and views were read, and the rules rest on developer forum threads, the documentation and summaries of articles. `reviewNumbers` checks one of them: when more than half of the purchases bring only a higher number, the blueprint goes back.
   - Node reaches the network behind a proxy only with `NODE_USE_ENV_PROXY=1`.

### How a map must not look

The owner called the first maps full and still empty, more geometry than Roblox. Since then:

- **Studs.** The material `Plastic` marks blocks with studs, `SmoothPlastic` stays smooth. `library/world/studs` draws one tile on the device (`EditableImage`) and lays it on faces near the camera, at most 2,400 at once. A concept game gets it when its map uses `Plastic`. It needs "Allow Mesh / Image APIs", without it the blocks stay plain. Hills around a studded ground are stacked blocks with grass. 63 of the 500 studied games look like this, the largest among them. Dark, quiet and realistic games use real materials instead.
- **Reliefs.** A wall of real small things costs thousands of parts. A part with the attribute `Relief` gets the pattern as one texture per device instead: `keys` (small keys with letters), `caps` (keys to walk on) and `night` (dark keys with bright letters), all in the colour of the part. The patterns are plain arithmetic in `library/world/studs/shared.luau` (`M.reliefs`), a new one is a function from a point to a shade. Without "Allow Mesh / Image APIs" the wall falls back to a tiled material.
- **Kit.** `src/kit.ts` draws houses, shops, trees, front gardens, stands, figures, lamps and benches in any colour. The level builder writes `{ "kit": { "kind": "house", … } }` instead of lines and builds the special things itself.
- **One sentence** (`src/sentence.ts`). `generate`, the jobs of the website and the desk all take the same way: sentence, real games, three concepts, the strongest one, blueprint, build. Before, a bare sentence fell back to the simple planner.
- **Trying on** (`src/fitting.ts`). Before the map is built in, everything players sit in, hold, meet or see most of a vehicle from outside is drawn alone and large. Somebody who knows nothing says what it is, then the critic judges it next to photos of the real thing (`src/photos.ts`, Wikimedia Commons, only search words go out, photos are looked at and never used), the sculptor works on it for up to three rounds, the better version stays. What is still rough is named.
- **Mending** (`src/mend.ts`). A finding goes to whoever can do something about it: a thing to the sculptor, the map to the level builder, screen and play to the one who changes the game. The critic answers every rule from `research/verdicts.json` with yes, no or not here.
- **Draft or done.** `report.ready` is true only when somebody looked, no must is open and no gap is known. Otherwise command line, desk and website call the game a draft and list the reasons (`flaws`). `status` keeps its old meaning.
- **Prototypes.** `src/detail.ts` finds in any game what players sit in, steer, carry, use or stand at during a step (from the configs and from what the map placed at the spot) and counts how worked out it is: parts, shapes, panes, colours, for a vehicle also what lies before the eyes of whoever sits in it, for a cockpit everything around the seat. What is still a draft goes to the sculptor after the figures (`castGame`), with what it lacks. A build with drafts left is not finished, a change may not add one. It counts, it does not judge taste.
- **Bare walls.** `src/plain.ts` refuses a drawn map when any side of a building shows an empty square of 9 studs, or when fewer than two things stand within 9 studs of it. It measures, it does not judge taste. The first map of the flag game fails it, the new one passes.
- **Pictures with light.** `python3 scripts/look.py geometry.json shots.json` renders sun, shadows, studs and signs on the processor, about 10 seconds per picture. It needs the free Python package `bpy`. The numbers of the stud are the same as in the game. The sun is placed for the picture, and it is still a Blender preview, not a Roblox screenshot.

- **Yards.** `surround: "walls"` closes a studded map with stepped earth and grass, `skyline` puts towers behind it. A pen takes up to 24 `slots`, `stations: "own"` lets a gym show the bars of the game, `opens` puts down a plate that opens a window (Shop, Rewards, Collection). `cover: []` keeps a lawn bare. New kinds in the kit: `creature`, `scenery`, `bar`, `egg`.
- **Places on the way.** A zone of a launch can have a `place` in `site.zones`: ground, colours, up to 90 things and the point where the object comes down. The camera passes these maps, the object lands in the highest one it reached, the find shows itself there. Checks: ground under everything, landing at least 10 studs from the edge, free view for the camera, at most 1,400 parts, no bare front. Only the places near the flight exist, on the device of the player. The owner had rejected plain coloured skies and a landmark behind the pads that looked like the target.
- **The running game.** `lune run scripts/live.luau game.rbxlx out.json 5` exports what the server builds after the start: stations, full pens. With moments (`play,meter,flight,outline,reveal,after,window:Shop`) it also runs the client of one player and writes camera, people and everything on the screen. `node scripts/frame.mjs out-play.json picture.png` draws both together. Lamps and reliefs are exported and drawn too. Errors while playing are printed, a picture without the thing that failed would only look quiet. Fonts come from the folder in `FONTS`. Its first pictures showed three faults no gate had named: a button on top of the shop, dark letters with a dark outline and an almost empty sky. Labels, light, smooth figures and avatars are Roblox's own, so this is a preview too.

Open: which face of a wedge Roblox counts as the slope is not documented, so both candidates get studs. The cost of 2,400 textures on a phone is unmeasured. The Ferris wheel stands still and nobody can ride it.

The engine adds only extras the blueprint lists. `likeness` says how much two games share in map, flow and look.

`concepts/wurf/spiele/` holds blueprint, spec and comparison of two games from one sentence, `abilities/team-throw.json` and `abilities/trick-course.json` what was written for them. All roles were answered by the same writer through `desk`, so the comparison is not independent. Tests read these files.

`concepts/wurf-ei/spiele/egg-up/` is the first game after a named hit ("Recreate Throw An Egg Into Space completely"). Kept close: launch meter, camera ride past twelve maps in which the egg lands and hatches, distances, outline with odds, strength from lifting, levels, trails, twelve layers, pens, growth, offline coins, passes, codes, trading and the kind of map. Own: name, sixty creatures, twelve bars, all models, texts, prices, map in detail and the twist: what hatched falls back and has to be caught (`SkyCatch`, proven by four scenarios that fail without it). Sources were public pages about the game, nobody played it.

`concepts/tastatur/spiele/keyboard-castle/` ("Build a Keyboard Castle", its grown concept is `concept.json` there) came from a loose wish of the owner ("a keyboard empire that grows with every upgrade, ASMR") and is in its third version. The owner threw away invented animals, then called the castle too small, then asked for small keys and for upgrades inside and outside. Five rules in `research/verdicts.json` come from that. Now the yard is a keyboard to run on and 26 purchases build a house, an empire and a castle about 300 studs high with seven halls, stairs and an elevator. Walls and floors are small keys: reliefs far away, real keys that sink and click around the feet of the player (`CastleView`, client only, the server knows a floor as arithmetic). Seven rooms have five levels each with new things and a use of their own, the outside has four tracks and five looks, every level is a star and every fifth star lifts all income. The first ENTER lets the whole castle rush out of the keyboard for a few seconds, a use of the technique `best-moment-early`. A simulated player who always buys the cheapest thing completes it in about 72 minutes with a median wait of 45 seconds. What the official run changed for every game: a blueprint's own scenarios are only played once missing abilities are written (`unfinished`), the dock opens more columns instead of leaving a phone, and `live.luau` starts its camera where the attribute `StartZoom` of the player says.

Limits: nobody has seen these games in Studio. Weight, timing under real latency, camera and sound are unjudged. The emulated server cannot restart, so what is saved for tomorrow is not proven by a scenario.

## Core first, then changes in plain words

```bash
npm run desk -- start <folder> concepts/wurf 2 --core      # only the core: one place, one action, full feedback
npm run change -- <build> "Der Wurf ist zu langsam" --desk  # any wish about a finished game, --paid with an approved budget
npm run change -- <build> "zurück"                         # also "Version 3", "2", "ja", "nein". No model needed
npm run change -- <build> --approve                        # the core is good and stays
npm run desk -- start <folder> concepts/wurf 2 --on <build> # the whole game around it
npm run change -- <build> --grow <finished build>          # it becomes the next version, one can still go back to the core
npm run change -- <build> --list --desk                    # says the ten typical wishes and judges the answers
```

- **Edits, not rebuilds** (`src/edits.ts`): every part of a finished `spec.json` has an address, an edit sets, adds, removes or replaces one text there. Afterwards both games are compared leaf by leaf and anything outside the named addresses is refused. Values several modules share move together. Checks cannot be removed or softened, only `value`, `seconds` and `at` of a step may follow a wish.
- **One question** (`src/changes.ts`): the role `changer` gets an outline of the whole game (about 40 KB for a large one), what was measured, what is protected and what was said before. It may look closer up to five times, then it answers with a change, two or three reasons, a question or an honest "not a small change". Every change and every proposal passes all local checks before the customer sees it.
- **Versions**: `game.json` keeps the edits, `spec.json` stays version 1, so each version is built again from its list. Numbers only grow. Going back always works and says if something praised looks different there.
- **Protected**: what the customer praises is kept with its address, inside of code with the exact lines. A change that touches it on the side is refused, a wish about it is asked back first.
- **Vague wishes**: "boring" must be answered with reasons that name a measure (`src/measures.ts`: first reward, longest wait, new things per day, walks, sound, camera …) or a place in the game.
- **Core and build-out** (`src/core.ts`): a core has at most 3 areas and no shop, gifts, events or opening flight, and has to say how body, sound, camera and numbers answer the action. Approving protects its code, chosen values, areas, models and scenarios. During the build-out the engine puts these parts back into every draft, changes of the customer included. What the core left empty may be filled.
- With `RISEBRICK_EYES=1` a change can name one picture of the series, it is taken before and after.
- **Ten minutes of a stranger** (`npm run change -- <build> --play --desk`, `scripts/stranger.luau`, `src/stranger.ts`): two bots that know nothing play the exported place for ten minutes. They walk at the speed of their character to whatever the game marks, use what is there, practise what needs timing, shop, and bring friends where a game needs them. Everything that happens for the first time is written down: a goal, a place, a purchase, a message. A stretch of more than two minutes without anything new is a finding with what was done in it and what the goal said, rising numbers do not count. The limit comes from the one game its customer liked at once, which stays below 90 seconds. Findings become one wish for the `changer`, a version that does not shorten the wait is taken back. The studio plays every finished build like this before the critic sees pictures and repairs once. Two more things it notices: a number beside the goal that stands still through two and a half minutes of work (`counter`), and a camera placed by the game that shows one near thing over more than half of the picture (`blind`). It finds emptiness, not fun: a bot is never bored or pleased, and it only reads what is written.
- **Looking at a finished game** (`npm run change -- <build> --look --desk`, `src/improve.ts`): the picture series goes to the critic, every `must` becomes one wish for the `changer`, the new version is photographed and laid beside the old one. A worse version is left again, praised things stay protected. It ends when only small things are open or after three looks. Pictures are kept as long as the place file is the same.
- **Icon and thumbnail** (`npm run change -- <build> --cover --desk`, `src/cover.ts`): the role `artist` chooses a moment that really happened in the running game, one thing that fills the picture, the side it is seen from and where the title goes. The engine draws both from that moment, shows them again together with the icon at 64 pixels and asks until the cover stays (at most three). The only words are the title of the game, nothing can be added that is not in the scene except one plain player figure. A shot is refused before it is drawn when another thing stands between the camera and its subject. The files lie in `titelbild/`. They are Blender previews, the final ones have to come from Studio.

`concepts/tastatur/spiele/keyboard-castle/` holds ten wishes in a row (`game.json`, `versions.md`, `wishes.json`), `concepts/wurf/spiele/fahne-kern/` a core that was changed, approved and grown. All answers were written by one assistant through `desk`, who also wrote the list. That proves the mechanism, not how often a paid model gets a wish right.

## Learning a mechanic the engine does not know

The planner knows ten activities. Whatever an idea needs beyond them is learned once and kept (`src/invent.ts`, `src/abilities.ts`):
1. **Reading.** The `reader` role gets the prompt, the study of the named game, what each activity really brings and the abilities learned so far. It answers with sentences the planner understands and with what is missing.
2. **Writing.** The planner builds that game. The `inventor` role gets its areas, part names and the methods of installed systems, reads library sources itself and writes an ability: rules, code, models, areas, creatures and scenarios with several players.
3. **Playing.** Every answer is installed, built and run through all gates. Each scenario has to pass and has to fail with the module switched off. Findings go back, at most five tries. A repair may not drop or weaken a scenario.
4. **Proof elsewhere.** The ability must pass in a second, different game. Then it goes to `skills/abilities/`, and a named game also keeps its reading.
5. **Reuse.** From then on words or the name of the game are enough. The planner installs it without a model, in any theme.

`abilities/` is the reviewed shelf that comes with the repository. `src/abilities.test.ts` plays everything on it in games it was not written for, so a change in the library cannot break it unnoticed. The first entry, `pen-raids` (steal creatures, run home, get caught, shield button, protection for newcomers), was written for "Mach ein Spiel wie Steal an Egg nach" by a Claude helper that answered the questions of the engine through files, with one repair. Nobody edited its code by hand. During the review only its search words were extended. No API model has run this yet, and nobody has played it in Studio. The server trusts the position of a thief, so a teleport cheat could win a raid. A player alone on a server has nobody to rob.

## The bench: one director, small steps

`src/bench.ts` gives the model hands and eyes while a game is being made. In every round the director (one role for the whole game, `src/direct.ts`) says what it saw and why it changes something, then takes up to eight steps: change exact values, look from a place on a PC or a phone, measure a distance or a size, play a step, compare a look with an earlier round, take a round back, or return a thing, the map, the screen or the play to whoever made it. The engine answers with fresh pictures of every look so far, with brightness and distances, with things that now stand inside each other plus a free place, and with refusals that name the next best address. `done` is only accepted after looking at the current state. Everything lands in `diary.md`.

After the last round the game goes through every gate. If something broke, all changes of the bench are gone and the director gets the reasons for one more try, otherwise the game from before is handed over and the report says so. In a paid or desk build this happens before the critic looks, only with `RISEBRICK_EYES=1`. For a finished game: `npm run change -- <folder> --bench --desk [--rounds 5]`, every change becomes a version. An example with pictures is in `bilder/auftrag-c/`.

## What really arrives in Roblox

Published games may not make meshes and pictures on the device unless their owner turns on "Allow Mesh / Image APIs". Three things follow.

**Uploaded assets are the goal.** `npm run upload -- <built project>` packs every mesh and picture into `.glb` and `.png` files (`src/meshes.ts`) and sends nothing. With `--send`, `ROBLOX_ASSET_KEY` and `ROBLOX_ASSET_CREATOR` it uploads what is missing, reads the ids of the meshes back, writes `src/shared/Baked.json` and builds the game again. The ledger in `out/assets/` knows every mesh by its content, so nothing is uploaded twice. `core/baked` hands the uploaded mesh to the systems first and lets the device make only the rest. Uploads cannot be taken back completely: only after the owner said yes. Never run against real Roblox so far, colours and direction after the import are unproven.

**The simple version is decent too.** `src/simple.ts` finds pieces that only the sculpted form of a thing shows (the guest book on a counter) and adds them to its parts, as many as the map has room for. Floors take the closest material of Roblox. `RISEBRICK_BARE=1 lune run scripts/live.luau ...` shows a game without the switch.

**Phones.** `src/phone.ts` holds our limits for one look: 400,000 triangles, 4,000 parts, 40 lights. Roblox names no numbers, so they are a choice until somebody measured a phone. `src/far.ts` gives every large model a light twin with the same box, `world/figures` swaps them by distance. `world/lamps` lets only the nearest 24 lamps shine, the builder adds it when a map has more.

`src/player-view.ts` runs every finished game twice, without and with the switch, and writes `player-view.md`, `.json` and `.jpg`: what a player sees without any special setting, the heaviest look and what is too much for a phone. `build-game`, `desk` and `change` all do it. Triangles of Roblox's own balls and cylinders are estimates, and walls are not taken off, so the real number is lower indoors.

## Smooth figures

`world/skin` lays one closed surface over models made of round parts. The player's device calculates it from the same text lines (a distance field, smooth union, surface nets) in slices of a few milliseconds and shares one mesh between all copies of a kind and finish. Eyes, wings, crowns, glowing parts and everything built from blocks stay as they are. No upload is needed, but the owner of the game has to switch on "Allow Mesh / Image APIs" in the experience settings. Without it the parts simply stay visible, and the `client` gate plays both cases in the emulated client. How it looks and performs in Roblox is unmeasured.

## New mechanics

Behavior that no building block covers has two ways into a game.

**Rules from sentences.** `npm run engine -- "Wenn 3 Spieler auf der Waage stehen, öffnet sich der Tresor. Alle 30 Sekunden steigt die Lava."` needs no model. `src/rules.ts` reads event and effect in German and English, with free nouns, and writes rules for `core/rules` plus the things they need (`src/things.ts`: plate, lever, button, orb, block, gate, lift, pool, pad). Colored floor lines join each trigger to its result.
- Events: stand on, leave, use, every N seconds, join, a shared count reached. Conditions compare player or world values. Effects: open, close, raise, send, launch, speed, heal, hurt, add, set, say.
- `ruleProblems` rejects unknown things and rules that can never fire because nothing changes their condition.
- The `mechanics` gate plays **every** rule in the emulated server with enough players. It checks the conditions independently, tries group rules with one player too few and confirms that each effect shows in the world.
- A sentence that cannot be read is listed as open and never guessed. On 24 sentences written after the reader, it read 15, one of them wrongly. After fixing that and two gaps it reads 17 of the same 24. These sentences are no longer unseen.

**Generated code.** Everything else is written by the programmer role. `scenarios` in the GameSpec prove it in play: players join, go, use, touch, get hurt, leave or wait, and an `expect` reads attributes, health, speed, height or collision.
- The `scenario` gate runs each scenario in a fresh server. It then switches off the module the scenario `covers` and runs it again. If it still passes, it proves nothing and is rejected.
- Failures go to the programmer with the step that failed. Repairs may change code and walking routes but no expectation.
- Model runs must cover every generated server module. The offline test builds a balance scale whose code passes its unit checks but fails in play, and repairs it once. A second run that weakens the expectation instead is refused.

No API model has written such a module yet, a Claude helper has (see "Learning a mechanic the engine does not know"). The stand-in has no physics, so throwing, balancing objects and collisions still need Roblox.

## One look per idea

`src/style.ts` reads five feelings from the words of an idea (playful, dread, future, old, pace) and from its activities. From them follow fonts, colours, panel shape, outline, movement, how much interface is on screen (`none` to `loud`), light, music mood and how much help a player gets. A horror game gets clear plates, typewriter letters and no marker that shouts, a throwing game gets thick outlines and big numbers. "Without horror" removes a feeling, explicit wishes such as "minimal HUD" or "pink HUD" win. Colours are moved until text is readable.
- `ui/style` is the only place that knows the look. HUD, notes, menu, shop, dock, signs and launch screens ask it. `ui/dock` holds the windows of all systems.
- **Shop, buttons and clicks** follow the same feeling, after studying the shops of current hits and of well-known horror games on public still frames. `economy/shop` has four layouts: a shelf of tall poster cards with rarity, picture, effect and a price button that fills up while a player saves, calm coloured cards, a book with a detail page, and a dark two-column board for fearful games. `ui/style` also decides the relief on windows (studs, dots, stripes, grid, planks), window frames, button depth, gloss and colour variety. In colourful games every window has a colour of its own. Every button sinks or lights up, and `fx/feel` gives it one of six voices (toy, tap, beep, page, soft, dread). The recordings are free Creator Store audio from Roblox and Pro Sound Effects with built-in tones as fallback. They were chosen by name, tag and length, **nobody has listened to them yet**.
- **Strength shows** (`fx/spectacle`, `src/titans.ts`). Five strengths from the odds or the tier of a find. The usual gets a puff and some paper, the rarest a crater with glowing cracks, lightning, a black sky with a hole of light, rays in all colours and a number that counts up. Launches use it on impact, while the outline trembles and when it shows itself, chests, bosses and wins can call the same four methods. Creatures from rarity 4 are ten giants with outlines of their own, in a pen they are limited to their place. Quieter with reduced motion and in calm styles.
- **Clean colours.** `world/atmosphere` has the preset `vivid`, games of studded blocks get it instead of plain daylight. All presets carry a bloom for glowing things. The previews apply saturation, contrast and exposure of the game, the bloom is only visible in Roblox.
- **The shop is also a place** (`src/stall.ts`). On open maps a counter stands beside the start: a striped market stall with a round friend, a timber stall with a bearded trader, a metal counter with a robot, or a dark booth where only two eyes and the candle-lit goods can be seen. The goods lie on cushions with their price and are bought right there. Gate `extras` walks up to the counter, is refused without coins and buys every item. Each kind of place sells its own goods (moon boots, sea foam trail, pharaoh's seal). Room-based games keep the window only.
- `ui/icon` holds 50 small 3D pictures made of parts, no uploads. `guess(text)` finds one from the words of an offer in English or German, a game can bring its own.
- Gate `client` presses every button on both screens, wants a sound for each, a size a thumb can hit, no bright colours in fearful windows, a refusal when a player is too poor and an owned item after buying.
- `src/decor.ts` reads what players collect from the sentence ("lost dolls", "alte Schriftrollen") and builds that thing. An unknown thing becomes a sack with its own name. The middle of the map fits the place: anchor, idol, planet, windmill, graveyard. A serious threat also changes the ground, trees and rocks.
- The rules are word lists, not taste. An idea without a telling word gets a calm default. Gate `client` opens every window on phone and desktop and measures letters, edges and overlaps.

### The style sheet and sounds of one idea

With a model or `npm run desk` the look no longer comes from word lists. The stylist writes `stylesheet.json` before anything is drawn, everybody afterwards works from it.
- **Style sheet** (`src/stylesheet.ts`): outlines, what each colour is for, quiet colours, light, traces of use, composed views, and what never appears. `measureSheet` counts in every picture how much of it is black, how much each colour covers, strong colours of no line and calm surface. A colour in shadow still counts. `offSheet` turns that into findings.
- **Two games never look alike** (`src/alike.ts`): the measurable face of every accepted game is kept, a new sheet too close to one of them goes back.
- **Dark is a mood, never the difficulty.** `standsOut` measures how far every usable thing in view differs from its surroundings and how bright its bright places are. Less than 8 or 20 of 100 is a finding. The limits come from one night picture darkened step by step, seen by a model, no human confirmed them. `src/steps.ts` refuses step cards that make somebody search in the dark or without a named place. In `story/chapters` the nearest usable thing begins to glow and sound after 20 seconds without progress (`help`).
- **Sounds** (`src/sounds.ts`, `src/synth.ts`): the sounder writes a list for this one game: ground noise per place, steps per floor, doors, things, signals, danger far and near, silence. Every sound is a recipe of layers (air, tone, strike, rub, grains) on a body such as wood, metal, cloth or skin. The engine renders it, 0 USD, and refuses bare beeps, sounds a phone cannot play, versions that hardly differ and gaps in the list. Important sounds come in two or three versions.
- `audio/scape` plays them from where they happen, and replaces the generic notes of `fx/feel` and `fx/dread`. A game without sounds of its own stays a draft. Gate `scape` walks, opens, wins and gets hunted and listens. `core/baked` holds the ids after an upload, until then the device plays nothing but the old notes.
- Every build writes `klaenge/anhoeren.html`, a page with all versions. Whoever listened puts `auswahl.json` beside it (`{"Bell": 2}`), `scripts/upload.ts` takes those. **Nobody has heard any of these sounds yet**, the checks only measure them.
- **Roofs turn to glass** (`world/models`): what hangs over a player and hides them from their own camera fades, walls push the camera closer as usual.
- **Storms close the sky** (`world/passing`): clouds carry their colour in their points, dark in a storm.

## Exploring as the main thing

Activity `explore` (words such as explore, discover, secrets, erkunden, Schatzsuche) lays four places along a path, from six in `src/sights.ts` that are built in the colours of the world, with bushes or boulders to look behind. A sealed place at the end opens after 60 % of the first set of finds. When a set is complete, a silver and then a golden one appears in other corners. After 45 seconds in one area without a find the arrow shows it. Beside another activity (`share`) new places and the seal come first, the other loop gets the rest of the time, and one minute after a find it leads to the next.

`scripts/check-finds.luau` (part of gate `extras`) tries every find from too far away, right and twice, the seal one find too early, the treasure through the barrier, twice and after its pause, the first step into every area, and all of it for a second player who must get nothing. It also plays levels to the last rank, every badge one count too early and once, and the board against two players. The ten-minute stranger does not know where things are hidden: it sees a find only from nearby or in a clear line and otherwise looks into one corner after the other. A fast one has found everything after five to ten minutes, then only the treasure returns.

## Fighting and being chased

Enemies, weapons, hunters and mazes are plans of data (`src/foes.ts`, `src/hunt.ts`, `src/maze.ts`), no genre and no named game. The words in the sentence decide who it is, the place decides when nobody is named, and a game without such a wish gets none of it.

- **Fighting** (`npc/foes`, shared body `npc/body`): enemy kinds with four attacks that are announced before they hit, bosses with their own field and break, weapons with classes, hit reactions, all decided by the server. Fields are locked by `world/locks` until the one before is beaten.
- **A hunter in a maze** (`npc/hunter`, `src/maze.ts`): fetch things, carry as much as the bag holds, get out before it reaches you. It sees and hears, warns first, loses somebody behind corners and never waits at the exit. After the last maze the danger level goes up, so there is always more to do.
- **Something behind you on a course** (`npc/giant`): it wakes when somebody leaves a checkpoint, warns, leaps from tile to tile and puts whoever it reaches back on the checkpoint. Checkpoints are safe. Everybody has their own. Getting caught again and again makes it slower. The more finishes, the stronger the one that comes (`cast`). Works on courses and on speed stages.
- **Fear** (`fx/dread`): red edges and a heartbeat that follow the distance, for hunter and giant alike.
- **Taking turns** (`core/turns`): in a game with several things to do one system leads at a time, and nobody is called off a course, out of a seat or out of a round. A chase or fight that was not played for a while calls the player.
- **People as chasers.** Grandpa, dad, teacher, clown and so on have a body of their own, but only count when the sentence has them chase. They come back "angry" and "giant", never in armour. A chaser without a body here (lava, tsunami, pig, shark) is reported as open (`chaser: shark`), never swapped in secret. Being chased in a vehicle stays open too (`pursuit`).

Gates: `scripts/check-foes.luau`, `scripts/check-hunt.luau` (bot in `scripts/flee.luau`) and `scripts/check-giant.luau` play the exported place. A runner has to get away, a dawdler has to be caught, the warning has to be long enough. Pictures: `scripts/live.luau` knows the moments `fight:<area>@<weapon>`, `hunt:<Maze>` and `giant:<Route>`. The emulated server has no real physics, so how a chase feels in Roblox is unseen.

## A whole game around the mechanic

`src/complete.ts` runs after the mechanic is planned, for local worlds, `--route`, deliveries and AI-written specs alike. It adds what a finished game also needs and only where it fits the idea:

- **Opening.** `src/opening.ts` rebuilds the generated map as geometry and searches free camera poses: the whole place, the thing to do first, then the start. No pose touches a wall or has something right at the lens. Fearful games skip the overview. While `camera/sequence` plays, the interface is hidden.
- **Shop with effects.** Offers come from the way a game pays. `player/perks` gives every upgrade, pass and product its effect (coins, speed, bag, trail) and credits a product once. Passes and products without real IDs are shown as not on sale yet.
- **Time and weather that matter.** `world/cycle` runs phases (day, storm, night, morning) for everybody at once. A phase has a look, weather, a factor for coins and one for danger, and announces itself before it starts. The planner adds it where the sentence speaks of night or weather. Under a roof nobody gets wet.
- **Rolling for something rare.** `economy/rolls` draws kinds by odds that are shown as they are, gives a lucky roll after a fixed number, keeps a book and lets players wear their find. Rolls for coins are refused where Roblox does not allow paid random items.
- **Reasons to return.** `economy/rewards` (goals, daily gift, codes), `core/events` (the same event on all servers, by the clock) and `economy/trade` (two-sided, checked on the server, only where Roblox policy allows it for the player).
- **Something to become.** `player/levels` turns everything `economy/rewards` counts into points, levels, ranks and a tag above the head (not beside `player/training` or `vehicle/flights`, which have a level of their own). `meta/badges` awards the first and the last goal of every kind, on Roblox itself only once a badge has a number there (`badgeId`). `meta/leaderboard` fills the board on the first place and the player list of Roblox. It shows everybody of all servers once scores are saved, before that the players who are there.
- **Something to find.** `src/secrets.ts` hides things on the finished map. A spot counts when one can walk there from the entrance, a ray from the entrance does not reach it and at least half of six places where people stand do not see it either. Each hint names the side and what really stands in front. `world/secrets` pays each find once per player, says warm, hot and very close, and shows what is still missing.
- **What stays out.** Horror gets no events, codes, goals or passes. Calm games get no events. Stories and delivery rounds get the opening only. "Ohne Shop, Codes oder Events" and similar wishes win. Parts that a spec already has are never replaced.

Gate `extras` plays it in the emulated server: gift and codes twice, every goal just before and at its number, every offer before and after buying, each product twice, the start and end of every event and one complete trade including an outdated confirmation and a player who leaves. The clock jumps in short steps between two events. Codes and prices are part of the replicated config, so a curious player can read them. Real purchases, real trades and the look of the flight in Studio are unverified.

## Game feel and client code

`fx/feel` answers what happens in a game with sound, music, particles, floating numbers, a short highlight and camera kicks. It listens to the signals of installed systems, so no game wires it by hand. Every prompt created through `world/triggers` gets at least a small answer, and refusals name the reason (coins missing, bag full, locked). Custom code can call `:Cue(playerOrAll, name, {at, text})`.
- It uses four sound files that ship with the Roblox client, so nothing is uploaded or licensed. Notes are one tone at different speeds. Five moods define scale, chords and tempo, and `Heat` adds notes while much is going on.
- Camera kicks are off for players who prefer reduced motion and during cutscenes.
- `ui/hud` shows bars, counters, a goal card and a round pill instead of one text line.

`scripts/client.luau` adds one player's LocalScripts to the emulated server: own modules, PlayerGui, key bindings, camera, frames and remotes in both directions. The `client` gate runs on **every** game. It starts all client code, presses PLAY, walks through the places, uses up to three prompts of every kind, presses every bound key and fires every cue. It fails on
- any error or warning, on server or client,
- interfaces that overlap, leave the screen or have unreadable text on a 667×375 phone or a 1280×720 window,
- a prompt without feedback or a cue that does not arrive.

Text width is an estimate, the world is shared without replication delay, and nothing is heard or drawn. How it feels in Roblox is unknown until a playtest.

## Designing unknown places

The engine does not need a built-in concept for every location. A place design (`src/places.ts`) is one JSON file with original models, working areas, colors and the labels it answers to. `engine/places/` holds ten reviewed designs (vault, pirate cabin, classroom, star bridge, throne hall, restaurant, cell block, arcade, submarine, market square). They were written during development, not by a paid model call.

1. `planRooms` first looks for a built-in use, then for a design whose label occurs in the sign, id or purpose of the room.
2. Rooms that match neither go to the `place-designer` role, at most four kinds per build. It gets the label, purpose, theme, rules, one example design and the sizes of all library models.
3. `checkPlace` measures the answer without building a place file: size limits, parts that touch nothing, faces that flicker, unknown or unused models, every area alone and the full room in four rotations. Each finding names the entry and what to change. Two corrections are allowed.
4. An accepted design is stored in `skills/places/` with its origin and is found again by later builds. A world carries the designs it uses, so a stored spec still builds later.

Parts can be blocks, cylinders, balls and wedges (`round`, `roundX`, `roundZ`, `ball`, `slope0` to `slope3`). They become native Roblox part shapes, and the review measures the real surface. Agents never write `world.places` themselves. A place that stays unsolved is listed under `pending`.

```bash
npm run engine -- "Library → Pirate Cabin → Bank Vault" --route --max-tokens 0
```

The offline test designs a smithy from a recorded answer with a deliberate mistake, corrects it once and reuses it in a second build. No real model has written a design yet, and nobody has seen these rooms in Roblox Studio.

## Reviewing a whole world

```bash
npm run world-review -- examples/hospital.json --fix
npm run engine -- "Lobby → Archive → Workshop → Power → Library" --route --max-tokens 0 --visual full
```

The first command inspects any GameSpec with a world plan. Without `--fix` it only reports. The second adds the same step to a generation run once all existing gates pass. `--visual quick` measures and repairs, `--visual full` also draws the planned views. Without `--visual` nothing changes. No model calls are made in either mode.

`src/cameras.ts` derives viewpoints from links, story, target parts, buildings and cutscenes, so no genre or room name is listed. `scripts/geometry.luau` reads the parts back from `game.rbxlx` and `src/scene.ts` casts rays against them.

| Finding | Measured on the export | Local repair |
| --- | --- | --- |
| `spawn-misses-goal` | route to the first goal outside the first view | `world.facing` |
| `hidden-target`, `missing-target` | nine sight lines from the center and every entrance, seven must be free, six for a door | `clearPickupView`, `keepClear`, `variant` |
| `repeated-room` | same furnishings under rotation or mirroring | `variant` |
| `bare-view` | under 3% of the view or fewer than three objects on entering, in composed rooms under 8% or fewer than ten | another matching group |
| `hidden-exit`, `blocked-view`, `empty-surroundings` | obstructed doorway, object at the camera, empty horizon | none, reported to the role |
| `floating`, `flicker` | detached parts, two colors in one plane | none, fix the generator or model |
| `camera-in-wall`, `hidden-subject` | cutscene paths at five points per shot | none, reported to the role |

`src/world-repair.ts` changes one field at a time, rebuilds and measures again. A change stays only if its finding disappears, no other finding appears or grows, no target loses required visibility, no authored object is removed and the routes, story and code are identical. At most eight attempts run. Rooms with `emptyReason` and authored item positions are left alone. The result must then pass every place gate and the simulation before it replaces the project folder. The earlier build stays in `project-before`, or in `before` for the command. Open findings are listed under `pending` in `report.json` and in `world-review.json`.

`sheet.png` and `world.png` are drawn by the ray caster with neutral light. They are geometry previews, not Roblox screenshots. Add `--blender` for slower Blender previews of the same views, about 20 seconds each. Pick the number of views with `--views`.

Limits: parts are treated as boxes. Objects that scripts create at runtime, lighting, fog, sound and particle effects are not measured, so machines in the tycoon and aircraft in the flight example are missing from the pictures. The turned spawn sets the part's orientation. Whether every client starts with that camera heading needs a Studio check. Passing the review says nothing about taste or fun.

## Roblox conventions, first minute and new ideas

- `research/principles.json` holds 14 notes in our own words from the public Roblox creator documentation, each with its page and how it is checked. `src/principles.ts` picks those that fit the mechanics and passes them to designer and architect (`platform.json` in a run). A prompt such as "ohne Tutorial" or "no shop" removes them. The prompt always wins.
- `ui/guide` leads to the current goal with a trail and a marker: at once for the first goal, later only without progress for `delay` seconds. It reads the attribute `GoalAt`, which `world/areas`, `economy/tycoon`, `core/rules`, `story/objectives` and stations set. Set `first: false` for games about searching.
- Gate `start` plays the first three minutes as a newcomer who only follows what the screen shows, at walking speed, and measures `firstGoalSeconds`, `firstRewardSeconds` and `secondRewardSeconds`. If nothing happens within a minute, three friends join. A stated goal that never reacts fails. It also measures what stands right in front of the camera on the first look (`firstViewCovered`, the camera of Roblox follows as in `scripts/eye.luau`): more than 30 % fails and names the model. The stall and the centre of a composed plaza keep this view free. A slow start or a game without a goal is a question in the experience review. Without physics and walls these are lower bounds, not playtimes.
- `npm run ideas -- 8 1` prints new prompts the engine can build without a model. Each crosses two activities, a setting and a rule, and counts how many of the 125 checked public games mention that cross in title or description. A low number means rare in this sample, not proven new or fun.

## Checking a pickup in Blender

From engine/ with Blender 4.3.2, the usual local build tools and RISEBRICK_TYPES set, run:

```bash
npm run visual-repair -- examples/hospital.json Records
```

Use a trusted local GameSpec and the ID of an indoor room containing a pickup. This separate command runs the build gates, simulation and layout audit and reads the exported place into Blender. It does not update the source, publish, spend model credits or run on every generation. A fresh `out/visibility-*` directory holds the results.

Each pass casts nine rays at the exported card from each of three eye positions (room center and two aisles). A view with fewer than seven hits and a furnishing in the way triggers one candidate with `dressing.clearPickupView`. Intentional empty space and previously attempted repairs are excluded. The deterministic placement solver reserves three sightlines at eye level. It can reposition multiple items, including supported objects. Inspect the new arrangement for unintended changes.

Compare `before/preview` and `after/preview` alongside `visibility.json`, `checks.json` and `spec.json` in each pass. Each Blender process is limited to 180 seconds. Read `review.json` for the selected folder and its `game.rbxlx`. An improved candidate must gain visibility, lose no hits in any view, reach at least seven hits per view, pass local checks and avoid frame warnings. Inconclusive comparisons keep the original for review. A failed build or render selects nothing. The 640×360 renders use diagnostic lighting. These tests cannot prove legibility in Roblox, player attention, interaction distance or the quality of other rooms.

To reproduce the occlusion test, copy `examples/hospital.json` and prepend `{"id":"Spare","model":"ToolTower","x":-5.5,"z":-5}` to the Records room's `dressing.items`. Pass the copy to the command above. With Blender 4.3.2 the center view went from 0 to 9 hits and both aisle views stayed at 9. The original fixture had 9 hits in every view and skipped the second build.

## Experience review

For each generation round reaching inspection, open `experience-review-<round>.json` or `report.json` under `reviews`. The round number matches the corresponding revision and layout. Each finding includes a field path, owner, evidence and suggested action.

- Blank required copy and standalone markers such as TODO, TBD or Platzhalter block local acceptance in the title, core loop, room signs and structured story text. An empty optional hint is allowed. Checks do not inspect arbitrary Luau strings, rendered UI or audio.
- Once technical errors are cleared, the Messages repair turn can replace up to ten marked strings for one owner per round. Unexpected keys fail validation. The normal budget, retry limits and full gates apply. Without a model, unresolved markers remain failures.
- Matching model names and bounding boxes across furnished rooms, runs of at least three objectives with the same trigger, and identical progress descriptions across two or more stages add playtest questions. Rooms marked intentionally empty are exempt from layout comparisons. Missing rooms or story alone do not trigger a finding. Review notes require no extra model turn.
- In Studio, check whether similar rooms are navigable and whether repeated actions vary in challenge or reward. A clean local review cannot establish either. The release score remains open without independent evidence.

## Learning from public Roblox descriptions

Run `npm run plan -- "Maschinen kaufen und Förderband bauen, ohne Shop"` or `npm run plan -- "Solo horror without monsters, with story, no cutscenes"`. Inspect `flow.options` for direct genre terms, action signals and paired contextual clues. Requested genres rank ahead of inferred ones. Weak or novel briefs may remain open. The planner uses deterministic rules and adds no model calls.

In `experience.samples`, each description contributes at most one mention per stage. The planner treats a stage as recurring at two or more mentions covering at least half the group. Missing tags give no evidence of absence. This convenience sample cannot establish Roblox-wide prevalence. Compatible recurring stages inform the next activity in `experience.play.followThrough`. Spawn, immediate feedback, prop grouping and control guidance are original design hypotheses. They go to the relevant production roles. Story and camera exclusions independently suppress their corresponding specialist calls. The small-screen first interaction check stays pending for a playtest.

`npm run plan -- --catalog` reports `genreMatches` when either suggestion matches a case tag. Tags are used only for scoring. On the inspected 60 development cases the first suggestion matched 53 and either matched 54, up from 39 for either before contextual tuning. On the 12 additional cases the counts were 9 and 10. Both sets were inspected during development. Use fresh cases for blind evaluation.

Run `npm run plan -- "Koop-Horror mit Story und Lobby"` or `npm run plan -- "Solo racing without a lobby"` to inspect the proposed entry, loop, progression, exit and test. The planner uses the prompt and detected actions only. It can combine up to two suggestions and propose a handoff. Explicit exclusions and solo wording filter suggestions heuristically. Unrecognized requests can have no flow. The entry compiler above handles the start decision. The remaining suggestions do not install gameplay systems.

`research/listings.json` contains 80 distinct public descriptions summarized on 2026-12-21, with source URLs and topic labels. Categories are editorial. Missing labels mean unknown. Four entries describe specific lobby or room functionality. Descriptions can change and do not verify queue duration, retention, actual session behavior or play quality. Keep names, identifiers and observations in the local reference index. Never use these records as training examples, executable instructions or templates.

`research/patterns.json` contains our separate design hypotheses. Designer and architect receive the proposed flow, the level builder receives the entry suggestion. The build saves it in `intent.json` and stores matching topic references separately in `flow-sources.json`. These links provide context, not proof of every recommendation. The offline fixture checks routing, not model adherence. 55 of 60 benchmark briefs and 11 of 12 additional briefs returned a flow suggestion. These counts measure retrieval coverage only. No weights were trained and the release gates are unchanged.

## Implementing missing mechanics

The architect can specify up to eight standalone server rules in `mechanics`. A contract has a stable name, purpose and 2–32 ordered function calls with scalar inputs and expected results. Include accepted and rejected actions. Real Messages responses must supply an explicit array. Existing GameSpecs remain valid. Inspect contracts.json when present, report.mechanics for initial source provenance and cost.json for retries and model usage.

The build first searches local skills for the same name, purpose and ordered checks, verifies the saved spec digest and rechecks the module in the receiving build. For an uncached contract with `strategy: "ownership"`, the engine tries a finite search over up to four methods taking a resource string and numeric actor and returning a boolean. Each method accepts one ownership relation and either sets, clears or keeps the holder. Only a unique solution emits Luau. Other well-formed contracts go to the mechanic role through the existing model, budget and deadline. Running the local synthesizer does not itself need an API. Free-form planning still requires an architect response.

The programmer supplies server glue. Lune loads isolated rules without Roblox services and replays assertions on a fresh instance. Another instance must be called through the server system registry during the glue test. A failed gate returns findings to the programmer. Repairs cannot discard contract checks or move an isolated rule to a client. Only locally passing builds enter local skills. Human review remains mandatory for promotion. Do not mix customer skill directories.

With the engine tools configured, run `node --test src/mechanics.test.ts`. Offline fixtures exercise competing claims in serialized order, one deliberate repair, cross-prompt reuse, rejected test changes, disconnected glue, ambiguous specifications and synthesized code on unseen inputs. The input adapter is a harness. It does not verify live concurrency, player identity, disconnect cleanup, physical distance or real gameplay. The mechanic role has not run on a paid model.

## Mechanic planning without model access

Run `npm run plan -- "Build a multiplayer underwater restaurant tycoon where players catch fish, hire staff and expand their restaurant."` inside engine. This prints JSON without starting a build. In normal builds, inspect intent.json and intent-review-<round>.json. Designers get constraints, architects get candidate systems and acceptance ideas, level builders get spatial requirements and programmers get missing behaviors. The original prompt remains authoritative. English and German keywords can miss implied actions or misread negation. A suggested system can be replaced by custom code. Its presence does not establish coverage.

For orders or production, a bounded breadth-first search looks for an example path from zero stock and coins to a sale and any requested hiring and expansion. Assumptions are included. Each unit sells for four coins, a hire costs eight and an expansion costs twelve. The search stops at 2,048 states by default. Inconclusive means the limit was reached. It checks abstract reachability only. It does not simulate elapsed time, worker productivity, replication or live Luau.

Run `npm run plan -- --catalog` to evaluate planning only. The planner sees prompt text alone. The evaluator checks whether all expected systems appear among direct suggestions. On the 60 development prompts the first pass suggested mechanics for 23 and matched 6. After tuning on those prompts, 55 received hints and 41 matched across 156 direct suggestions. On the 12 separate prompts 10 received hints and 6 matched across 28 suggestions. Extra suggestions are counted but do not penalize matches. These samples are now measured. Keep new prompts separate for future blind evaluations. Game benchmark results are unchanged.

## Composing production, trade and progression

Run either prompt in `engine/` with the local toolchain. The existing `local-delivery` mode recognizes both forms.

```bash
npm run engine -- "Verdiene 48 Münzen mit Batterien aus Metall und Kabeln; Preise 3,7,12; Upgrade 6" --max-tokens 0
npm run engine -- "Earn 40 coins with parts from glass and wood; prices 2,5,8; upgrade 8" --max-tokens 0
```

The offline grammar takes a target of 5–60 coins, an existing cargo name, two distinct inputs (metal, wire, glass, wood, cloth or plastic), three increasing batch prices and a positive upgrade cost. The full batch must cover the upgrade and stay below the target. Formula search must find a rule for all three prices. The compiler emits `CargoValue` and `TradeAccount` with contracts and synthesis records. The shared logistics system binds both on the server.

Collect each input once at Terminal and Research in either order. Workshop consumes both to craft one unit. Stock up to three, sell the entire batch at Clinic and optionally buy double future sale revenue at Lounge once per session. Sales clear inventory only after successful credit. All players share one run. The server tracks quantities and prompts. Materials use labels and counters, with no distinct 3D ingredient models. This is a fixed five-role layout with generated placement and rules. Free-form production planning is still open.

The delivery gate checks both exported modules against regenerated source and runs each strategy with a fresh account. Expected balances come independently from the price list. The battery run took 16 single, 7 pair, 4 triple or 3 upgraded triple sales (184 valid actions across runs). The parts run took 20, 8, 5 or 4 respectively (227 actions). The upgrade strategy buys after the first full sale. These counts do not measure travel time or player preference. See `report.json` under the delivery gate. Run `node --test src/workshop.test.ts` with RISEBRICK_TYPES set to include export checks.

## Inferring stateful session rules

With the engine toolchain and RISEBRICK_TYPES configured, run `node --test src/ledger.test.ts`. The offline architect fixture supplies ordered examples for a team battery, a one-time booster and a lift that consumes power. The synthesizer chooses effects from behavior, independent of method names. It evaluates 75 assignments for this three-command case. A separate server adapter exercises unseen amounts, two teams, rejected attempts and the balance ceiling. The second build verifies reuse. Free-form prompts still require an architect.

For `strategy: "ledger"`, specify two to four dot functions, each taking a server-selected account string (1–128 bytes) and an integer amount (1–1,000,000). Each account starts empty and locked. A successful command returns the new balance, including zero. Denial returns -1 without mutation. Check this explicitly because -1 is truthy in Luau. Never take the account, command, price or payout directly from client input. Only use bounded session keys such as team slots. There is no persistence, player lifecycle management, Robux purchase or receipt processing.

The search requires exactly one paid unlock and can combine ordinary credit or debit, doubled credit after activation, and unlock-only credit or debit. Include a success for each command and at least one denial. Show the difference before and after purchase. Conflicting or ambiguous examples stop synthesis. When possible, the error shows a short sequence on a fresh account with two different predicted outcomes. Inspect `synthesis-<name>.json` for the unique mapping and counts. Cached code must match the regenerated source exactly. Repairs may change the server adapter while preserving the generated ledger.

## Learning a scoring rule from examples

```bash
npm run engine -- "Earn 36 points for batteries from workshop optionally via research and airport to clinic with upgrade at cafe; rewards 1,3,5,6" --max-tokens 0
npm run engine -- "Sammle 36 Punkte für Batterien von der Werkstatt optional über Labor und Flughafen an die Klinik mit Upgrade im Café; Wertung 1,3,5,6" --max-tokens 0
```

Supply one payout (1–60) per batch size, starting at one. Scored circuits support up to four entries. Pickup capacity starts at one, each processor adds one, and an upgrade costs two points and increases capacity by one. The local compiler rejects incomplete tables and unsolved rules. The example took 36 direct trips, eight with both processors, and seven with both processors and the upgrade. These are counts from 133 simulated actions across three runs. Travel time and game balance remain untested.

The architect can also request `strategy: "formula"` for a pure dot function with one or two integer arguments. Provide every tuple exactly once in a contiguous rectangle, at most 32 checks. Inputs, intermediate values and results must stay within ±1,000,000. Search uses constants 0–10, addition, subtraction, multiplication, min and max, up to four operations and 120,000 combinations. Equal output vectors are merged. If local search fails in the model pipeline, normal budgeted implementation rules apply. See `synthesis-<name>.json` for the expression and rejected candidates with counterexamples. The emitted code rejects inputs outside its tested domain.

Before export the delivery builder regenerates the module and checks from the payouts. The Lune replay verifies the exported source before executing it, then independently computes expected progress from the original payout table. Other delivery prompts keep unit scoring.

## Delivery circuits

Run from engine with the same toolchain as the examples.

```bash
npm run engine -- "Liefere 12 Batterien von der Werkstatt optional über Labor an die Klinik mit Upgrade im Café" --max-tokens 0
npm run engine -- "Deliver 10 parcels from airport via workshop and research to clinic" --loop
```

Offline requests matching this grammar select local-delivery automatically. Use `--loop` to enforce the grammar. It cannot be combined with route, replay, trend or model generation. Choose 5–60 batteries, parcels, parts or supplies (Batterien, Pakete, Teile, Vorräte). Choose distinct places from workshop, research, clinic, airport and cafe (Werkstatt, Labor, Klinik, Flughafen, Café). The order is source, one to three intermediate stops, destination, optional upgrade site. Five distinct sites maximum. Use “via” for mandatory processing in order or “optionally via” for a direct route and optional stops. Append “with upgrade at” and a final site to allow investment.

The server holds one shared batch. Each stop can add one unit per batch. Only completed deliveries count. Between trips, spend two units of progress once to raise starting capacity from one to two. At the target, further interactions are disabled. The HUD and yellow markers show currently available actions. A new server starts fresh. This system owns Objective and Hint. Leave world/triggers stations off and omit story/objectives.

The delivery gate reads the shared and server modules from game.rbxlx, compares them with the trusted library and executes them with simulated services and players. It tests out-of-range and dead players, repeated inputs, choice of route, waypoint state, investment and completion. The report counts completed trips and accepted actions. It does not measure walking time or real multiplayer performance. The format is a bounded compiler, with no free-form programming or model call.

## Offline route composition

Run `npm run engine -- "Archiv → Werkstatt → Apotheke → Funkraum" --route` in engine. The printed directory contains project/game.rbxlx, report.json, cost.json and the room plan. Labels are kept verbatim. Objectives and hints are English. Other supported labels include Reception, Office, Warehouse, Pharmacy, Workshop, Generator, Lounge and Ward. See functionOf in src/room-plan.ts for the vocabulary. Each of 3–10 stages must have a recognized label. Separate labels with →, -> or > inside quotes.

This mode builds one mechanic from the supplied sequence. It rejects model, replay and trend combinations, avoids skill replay and never invokes an API. A four-room replay completed seven objectives at party sizes 1, 2 and 4, including handover after the first pickup. Live players and Studio remain pending.

The four-room route was compared at eight fixed Blender viewpoints before and after the additional furnishing pass. Counts rose from 411 to 780 decorative parts. Work surfaces are visible, but the rooms still repeat the desk composition and workshop supplies partly obscure the side table. These are geometry previews at different render resolutions. Do not treat image hash changes as a quality score or proof of playability.

## Local acceptance

All 144 Node tests and 79 Luau tests passed with Roblox definitions enabled. The five example places passed Selene, offline type analysis, Rojo, Lune structure checks and configured rule simulations. The root website build passed. No model or Roblox requests were billed.

The Lune rule gate uses the actual shared library code with each resolved config. The hospital exercises 1, 2 and 4 simulated party members, including late join, a departure, helper eligibility and ordered team progress. The pursuit simulation measures a two-second warning. Prism Works simulates automatic purchases for one hour, with a first upgrade after 15 seconds and six rebirths. Aircraft rotation is simulated under ideal thrust. These measurements do not cover real clients, collisions, rendering, networking, controls, purchase delivery or server persistence. Unpublished Studio files use transient profiles and refuse durable commits.

The story gate replays the hospital route with fresh state for each group. It runs exported server code against simulated services, prompts, zones, time and character positions. The first player takes the card. Other players join, test a locked-out second occupant and try a rescue from afar and nearby. The card holder then leaves and a teammate must unlock the door and trigger the lift finale for everyone. Solo recovery uses the timeout. The gate checks team progress at every step. A regression deliberately disconnects the exit and verifies that the programmer fixes it in one round with a fixed test model.

Inspect the custom gate in report.json for `storyPartySizes`, `storyRevivePartySizes`, `storyStepsPerRun` and `storyScenesPerRun`. The harness visits intermediate room markers along open links. Each hop advances the simulated clock by four seconds. It records camera requests but cannot tell whether a player saw them. `playersTested` remains pending until a live test.

The hospital uses the optional fourth argument of `fx/jumpscare:Play` to request a procedural cue when approved media are missing. The visor in Records and cardiogram in ICU share a five-second per-player cooldown and a two-effect cap with the asset path. Each room triggers once for the current group. A fast run can suppress the second effect. Verify timing on the shortest route in Studio. The hospital has no approved scare sound.

The Lune harness runs the exported effect client and custom handlers with simulated services. It checks a single camera shake, animation requests on an attached GUI and scheduled removal after 0.92 seconds. `simulatedAnimatedRooms` is the minimum distinct room count across replays (two). `simulatedCueDeliveries` counts eight client callbacks with animation requests across the three groups. Each group starts with one player. Following late joins and departures, one, one and three players receive the second effect. No sound or rendered frame is inferred. Recheck the animation criterion when switching to approved media.

## Directions, cost and evidence

### Preview model spend

Run these commands from engine. The estimate branch never constructs a provider, submits a request, creates a build directory or approves spending. It can read local examples, checked skill digests and memory. It validates local route and delivery syntax.

```bash
npm run engine -- "Archiv → Werkstatt → Apotheke → Funkraum" --route --estimate
npm run engine -- "Collect moon dust and sell it" --estimate --repairs 2
npm run engine -- "Koop-Horror mit Story" --paid --estimate --budget-usd 0
```

With `--estimate`, the paid flag previews forced model selection, including when a local match exists. Without a local match the default preview also shows potential model work. Actual generation still requires separate permission and explicit provider configuration. The CLI's test-model flag shows synthetic usage for supported examples. Local model spend excludes CPU, storage, hosting, payment fees and taxes.

`first` assumes one request per primary role and active specialist. `expanded` includes one tool follow-up per primary role, possible custom work capped at eight contracts and the specified repair rounds. It assumes two requests per extra contract or repair. Both use uncalibrated per-role token allowances plus prompt and tool schema bytes divided by three. More turns, retries and longer outputs can exceed both scenarios. No savings are assumed for similar prompts or cached input. The estimator uses the highest configured input or cache rate and the configured output rate per million tokens. Missing or invalid rates return null USD for provider work.

`estimatedSpendFits` compares scenario usage to the supplied money and token limits. The per-request reservation has a separate minimum buffer of 4,096 input tokens and 8,192 output tokens before adding serialized bytes. A positive estimate cannot guarantee completion. The adapter checks each actual reservation against remaining limits. Unknown usage stops the run and retains both money and tokens. Inspect `estimate.json` after route selection, then compare `cost.json` with its forecast, actual breakdown, remaining allowances and any denied request. No customer credit balance is modified.

Run `node src/trends.ts 10776692342` to inspect a local entry. The 14 curated loops are descriptions. Suggested system IDs come from keywords. The CLI writes trend.json when given a known universe ID and a twist. Similarity screening catches close textual overlap. Originality, copyright and gameplay similarity still need manual review. There is no live gameplay extraction.

For the full offline reference path run `npm run engine -- "$(node -p "require('./examples/hospital.json').meta.source.prompt")" --test-model`. Briefs and answers are recorded fixtures. Reports include cost breakdowns by agent, first pass and repairs. Unknown spend remains reserved. Use measured spend across all attempts divided by accepted deliveries for pricing. The allowance helper in src/economics.ts uses euros, while provider billing uses USD. It is a planning calculator, not account billing.

Each build saves its rubric before export, layout snapshots, revisions, heuristics and available briefs. The scoring function requires review references and a beta reviewer. It does not authenticate external reports. Live publishing remains disabled. The target is 90 overall and 70 in each applicable category. Missing evidence remains pending. Model calls use the existing approval and per-build limits. Current reference tests exercise the pipeline, not generalization.

Use `npm run benchmark -- --holdout` for twelve separate tasks in an isolated directory. Offline they remain unmeasured. Weekly summaries compare matching catalogs and modes only. The training split helper accepts reviewed first-party metadata only and excludes source and prompts. No customer data is sent to training.

## Outdoor networks

Run these in engine with RISEBRICK_TYPES set to the Roblox definitions and Rojo, Selene, Lune and luau-lsp on PATH.

```bash
npm run landscape -- --seed 44 --loops 3
npm run landscape -- --natural --seed 44 --loops 3 --buildings 6
npm run landscape -- --seed 783 --style sky --columns 4 --rows 2 --plots 4 --loops 1 --relief 4
```

Each prints the output folder containing spec.json, report.json and project/game.rbxlx. Use the actual project path in `blender -b --factory-startup -t 2 --python-exit-code 1 --python scripts/preview.py -- PROJECT_PATH` for an overview or append `--rooms Node0_0` for sightlines along the outgoing roads. Blender previews are diagnostic only. This command builds geometry and runs export gates. It does not author missions, vehicles or a business simulation.

The seeded planner connects 2–6 columns and rows via a spanning tree, then adds independent cycles and perimeter plots. The same geometry also accepts custom GameSpec v3 graphs. Set world.outdoor with style coast or sky, spacing 112–200 and width 10–24. Use adjacent bare yard cells with floor elevations in 16-stud units. Road nodes span 48 studs. An optional pad of 64–96 reserves a terminal plot with 10-stud margins. Keep link grades at or below 25%. Locks, lifts and indoor furnishings are excluded in this mode. The scenery uses verified Pine, Boulder and LampPost geometry. The part budget is 3,500 per outdoor map.

Smoke tests cover 24 seeds and intentionally shift a ramp, obstruct a lane and remove a deck before Rojo export. Lune checks connectivity geometry at each declared link. No Roblox physics or mobile performance measurements yet. By default, roads are straight between orthogonal junctions. Water is decorative and non-colliding. Scenic outcrops are outside the route network. Plots default to empty.

Use `--natural` for 192-stud spacing, irregular outcrops and ten-section curves on level links. Ramps stay straight. Custom links can set a signed `bend` up to 18 studs and at most one seventh of the clear run at spacing 192 or higher. Lune checks the physical road and visible surface separately.

Independently, `--buildings N` fills up to N terminal plots (N must not exceed the plot count). Set a plot's `building` to `studio`, `pavilion` or `workshop` in custom specs. The footprint scales with the pad and the entrance faces the connected road. Append `--rooms Plot1 Plot2 Plot3` to the Blender command for front views of the example above. Without a brief, buildings add geometry and furniture only. Reduce the grid or building count if the part limit is exceeded.

### Site plans and architecture

```bash
npm run landscape -- --brief "timber cafe courtyard" --seed 44
npm run landscape -- --buildings 3 --layout right --architecture moderne --seed 44
blender -b --factory-startup -t 2 --python-exit-code 1 --python scripts/preview.py -- PROJECT_PATH --plans --rooms Plot1
```

The planner assigns each building a `layout` (hall, left, right, court) and an independent `architecture` (timber, moderne, foundry). Explicit flags apply to all buildings. Without flags, recognized brief terms such as Innenhof, courtyard, Holz, timber and industrial take precedence over seeded defaults. Custom specs can vary both per plot. Specs omitting both keep the legacy building. A hall has no wings. Left and right refer to the view approaching from the road. A court has two wings.

Each optional wing has its own entrance off the forecourt. The local place gate checks room components and a six-stud-wide approach to the middle of the room. It reports `accessibleWings` as a geometry check. Walkability in Roblox, furnishings beyond this path and lighting need playtesting. Use the printed project directory for PROJECT_PATH. Replace `--plans` with `--study` for the exterior. Plans show a horizontal cut at 6.5 studs above each floor and use diagnostic shading. Neither view changes the place.

### Activity interiors and shared objectives

```bash
npm run landscape -- --natural --seed 44 --loops 3 --brief "Klinik, Werkstatt, Bibliothek, Flughafen und Café"
# Replace PROJECT_PATH with the printed output folder followed by /project.
lune run scripts/check-stations.luau PROJECT_PATH
blender -b --factory-startup -t 2 --python-exit-code 1 --python scripts/preview.py -- PROJECT_PATH --interiors --rooms Plot1 Plot2 Plot3 Plot4 Plot5
```

The offline brief recognizes German and English keywords in order of first mention. Each distinct activity gets one plot unless a larger building count cycles the list. An entirely unrecognized brief fails. Other words, counts and negation are not interpreted. For direct control set a building's `activity` to `care`, `repair`, `research`, `travel` or `rest`. All five use the same placement rules. Optional props search for free space near an anchor, respecting the central aisle. Large maps can exceed the existing part limit.

The brief enables `world/triggers` with `stations: true` and `ui/hud`. This objective owns the HUD and cannot run alongside `story/objectives`. Approach each yellow console within seven studs and hold the prompt for 0.6 seconds. Each activation turns the console and exterior light green once per server. The team can finish in any order. The room-specific labels describe the fiction. Medical, travel and industrial simulations are outside this objective.

Writing desks and coffee tables reserve a chair on the working side with a nominal edge gap of 1.15 studs. Optional groups must fit together. Secondary storage stays out of the primary workbench view. The place gate checks the seat, backrest and tabletop parts independently after export. It requires a gap of 0.95–1.5 studs and lateral error at most 0.25 studs. The checks depend on the current catalog part names P4 and P5.

The landscape report includes `sightlines`, `blockedSightlines` and `seatPairs` under the place gate's evidence. Each activity gets one sightline to the console. A workshop adds three entrance positions at eye height 5.5 studs, each targeting three points on the main workbench. Visible part boxes count as obstructions, including partially transparent parts. The five-activity example above with seed 44 yielded 14 clear segments and 10 aligned pairs. These samples do not certify every viewing angle, character movement or seat interaction.

The station test loads matching exported trigger sources and uses actual console positions with simulated prompts and players. It checks distance, health, repeated activation and completion. Interior previews use a diagnostic ambient occlusion shader. They omit Roblox GUI labels and cannot verify light levels, replication or live movement.

## Modular levels

Room dressing supports purpose, mood, history, condition, use, groups, items and emptyReason. Each item uses room-local x/z, scale and quarter-turns. Surface items reference an earlier support by id with relative offsets. Wall height is the bottom edge. Leave the central six-stud cross open. A vertical lift link requires aligned cells on distinct floors and world/triggers. The basement relay is optional. Visit Utilities after the ICU door and try both fuse choices. Check late joins, revived characters, skip votes, subtitles, cue timing and the ride to floor nine in Studio.

Add `--rooms Recovery Theatre` after the Blender project directory for room views, or pass `--rooms` alone for all rooms. Run `node scripts/frames.ts CURRENT_PREVIEW_DIR PREVIOUS_PREVIEW_DIR` to save a contrast and image-change report. The comparison is diagnostic. Blender lighting, placeholder surfaces and camera framing cannot verify actual gameplay.


After building examples/hospital.json, run `blender -b --factory-startup -t 2 --python-exit-code 1 --python scripts/preview.py -- out/the-ninth-pulse` from engine/ with Blender 4.3.2. Copy preview/*.png elsewhere before rebuilding. This checks camera composition using exported block positions and rotations, approximate lighting and a fixed lens. It omits runtime objects, motion and UI. These images never count as Studio evidence.

`npm run build-game -- examples/hospital.json` produces **The Ninth Pulse**. Specs v1 and v2 migrate to v3 in memory. Each tile spans 32 studs. Connect neighboring cells explicitly. An optional room `sign` (1–28 characters) names the destination on adjacent doorway lintels. Export checks verify text and orientation. Check visibility and readability in Studio. Lock keys must be reachable before opening their door. A supplied patrol starts away from spawn. Lune checks room floors, markers, spawn and the clearance of each dock in the exported place. These checks cover straight connections in axis-aligned modules. Actual NPC routing needs Studio.

Run `npm run sound-design` to create WardAir.wav (12 s), Scream.wav (1.3 s) and Mask.png (1600×900) in out/audio for review. All three media entries stay unverified until rights, moderation, upload and playback have been confirmed. Replace the local IDs with verified asset IDs before enabling them. Only reviewed entries in `assets/manifest.json` may be referenced by key. Cot and Monitor are original local geometry. The orderly uses two opposing shoulder tweens. Its rig and movement are unseen. To enable spatial audio, add a verified sound with numeric Roblox ID, source, permission, preview, tags and size, list its key in the spec assets and set room.ambience. After approval, use verified numeric Mask (image, not the decal ID) and Scream (sound) IDs and add both keys to the spec for the two full scare effects. Until then the scenario uses a camera jolt, flicker and story text. No external images, sound or animation IDs are bundled.

For Studio, open the generated place. Try F for light, Shift for sprint, C for crouch and M for the menu. Take the card in Records, open the ICU door from Recovery, then reach the lift. Test late join, hiding, a teammate revival and the finale. Shop declarations have no live IDs. Only map keys to existing IDs in an isolated test experience after checking entitlement delivery. Do not sell the revive product until debit and recovery are proven. All examples are unseen.

## Prompt runs

Set RISEBRICK_TYPES as above. RISEBRICK_API_DUMP optionally points to the official Studio API-Dump.json for inherited method lookup. The bundled roblox.yml fallback covers classes, events and properties. The small reference index in src/reference.ts lists the sources and dates.

```bash
npm run engine -- "$(node -p "require('./examples/hospital.json').meta.source.prompt")"
```

Exact example prompts replay their own specs offline. They exercise the build pipeline and do not demonstrate novel generation. Other prompts require a model. Trend mode requires both `--trend <universeId>` and `--twist "<original change>"`. The source supplies only a core loop. Similarity and manual review remain mandatory before release. Publication is disabled.

After explicit owner approval only, set RISEBRICK_API_KEY (ANTHROPIC_API_KEY works too), RISEBRICK_MODEL, RISEBRICK_PAID=approved and conservative per-million-token price ceilings RISEBRICK_INPUT_USD and RISEBRICK_OUTPUT_USD in the environment. The CLI also needs `--paid --budget-usd <amount>`. Default spend is zero. Limits include `--max-tokens 200000 --max-hours 4 --repairs 2`. The timer is checked at local stage boundaries and interrupts model requests. An uncertain request retains its reservation and stops the build. No paid integration has been run.

Each run writes out/&lt;id&gt;/cost.json, calls.jsonl, report.json and, on a successful build, project/game.rbxlx. A local pass covers library logic, static checks, place inspection and applicable simulations. Unknown metrics remain pending. Generated modules still need review and runtime testing. Never execute arbitrary generated tests on the worker host.

Use the same command with `--test-model` after the prompt to exercise all five roles and seven tools with fixed example answers and synthetic usage. Both this and `--paid` bypass example and skill replay. Neither mode publishes. Files exposed to the model are private scratch revisions under work/. Gate requests take a scratch spec, never a command. Each role gets at most 12 turns. Rejected requests (429/529) back off twice at most. Unknown usage stops the run. The local generation.json maps the run to proposed generations fields, with cost.json as a sidecar. No database writes.

Optional 5-minute prefix caching requires RISEBRICK_CACHE=1 and RISEBRICK_CACHE_WRITE_USD and RISEBRICK_CACHE_READ_USD per million. Set ceilings for the selected model, including any surcharges. Reservations use serialized bytes plus overhead and maximum output. Verified against [Messages](https://platform.claude.com/docs/en/api/messages/create), [client tools](https://platform.claude.com/docs/en/agents-and-tools/tool-use/implement-tool-use), [caching](https://platform.claude.com/docs/en/build-with-claude/prompt-caching) and [errors](https://platform.claude.com/docs/en/api/errors) on 2026-12-17. Transport and billing tested with mock responses only.

The custom gate reads the actual exported Luau files. It compiles text, disables global injection, exposes a limited set of Luau globals, mocks declared library methods and signals and runs Init/Start. A call check invokes a pure dot function with scalar arguments. A count check measures calls or signal subscriptions during setup. These checks are kept outside the place and must survive repair. Unsupported APIs fail. Physics, network delivery, live purchases and rendering require Roblox. Linux requires prlimit for memory and CPU limits. All hosts enforce a 5-second process timeout and bounded output. This is a local development harness. Use a disposable isolated machine for untrusted workloads. The graph check excludes an approaching monster's exit, and the economy simulation keeps first-hour and four-hour counters separate.

## Knowledge Memory

Check `out/<build>/memory.json` for the retrieved build UUIDs, matching actions, systems, session cadence, observed repairs, roles given hints, ignored records and the new record digest when eligible. Each workspace keeps its own ignored `skills/memory/` directory. Only local runs with complete successful gates, recognized actions backed by installed systems, no conflicting action labels and no director mismatch can write a record. Exact skill replays do not write one. Existing skills are not backfilled.

A different prompt can retrieve up to three distinct matches. BM25 ranks shared actions, cadence and systems after filtering out conflicting actions. Multiplayer alone is insufficient. A changed custom module must have the same checks as its failing revision. Simple source comparisons identify newly introduced min, max or clamp calls. Other observations cover changed world data and story order. These comparisons do not prove causation. Known energy, economy and movement hints require related vocabulary. The architect, programmer, level builder and repair path get up to two relevant suggestions each. All normal gates still run.

The new index contains categorical metadata, provenance and local gate names. It excludes free-form prompts, diagnostics and source. Existing build logs and full skill candidates below still contain project content. Keep workspaces isolated across customers. A digest detects accidental changes and does not authenticate a writer. Nothing here changes model weights, grants publication rights or proves gameplay quality. Local lookup has no additional model call. Extra context can increase token usage.

## Skills and benchmarks

A passing local run with custom code and acceptance criteria saves a **candidate** in the ignored skills directory. Each includes the source modules, spec, tests, build origin, date, limits and prior failed findings. BM25 finds related descriptions. Exact replay checks the stored digest and repeats the gates. The injected-model regression saves one repair and 165 simulated tokens on the second run. It measures identical input only. No candidate becomes a library module automatically.

Run `npm run benchmark` weekly to append a dated report in benchmark/results. Without a model it now builds every task the local world planner reads completely, four at a time in separate processes, and measures laps, landings, checkpoint falls, first reward and interface readability in the emulated server and client. On 2026-12-22 it built 24 of 60 tasks and passed 69 of 180 criteria, 2 failed, 109 are pending. Tasks about golf, volleyball, relays, tag or similar games with rules of their own count as open, because a generic arena would not be what was asked for. The report ranks the missing skills by how many tasks they alone block and lists what got better or worse since the last comparable run. None of this was seen in Studio. No recurring schedule or model spend was enabled. A budgeted run also requires explicit owner approval, the model environment above, RISEBRICK_JOB_USD per build, RISEBRICK_BENCHMARK_USD and RISEBRICK_BENCHMARK_TOKENS for the batch, then `npm run benchmark -- --paid`. Unconfirmed spend stops new model calls.

Run `npm run benchmark -- --compare-reuse` for two builds per available reference in a fresh directory. The first uses fixed test responses. The second requires an exact skill match and matching digest, with no example fallback. It reruns the gates, compares spec bytes and simulation outcomes, and counts model requests and serialized request bytes. On 2026-12-18 all three pairs matched. Requests fell from 30 to zero. The 1,800 first-pass tokens are synthetic. No API cost reduction or transfer to new prompts is proven. Without a paid model 57 cases remain unbuilt. See benchmark/results/2026-12-18T23-02-04.703Z.json for per-genre and criterion results.

## Server checks • waiting for owner

Reviewed the [official OpenAPI document](https://github.com/Roblox/creator-docs/blob/main/content/en-us/reference/cloud/openapi.json), [asset guide](https://create.roblox.com/docs/cloud/guides/usage-assets) and [place guide](https://create.roblox.com/docs/cloud/guides/usage-place-publishing) on 2026-12-17. Recheck price and availability with Roblox before authorizing a run. The documented execution default is five minutes. Pricing, a hard maximum and persistence isolation are unverified.

1. Use a disposable, access-restricted test experience. Set ROBLOX_TEST_UNIVERSE, ROBLOX_TEST_PLACE and ROBLOX_API_KEY in the owner environment. Grant universe.place.luau-execution-session:write for that universe. Read queries also support the read scope. Task creation, polling and logs are limited to 5, 200 and 45 requests per minute respectively per key owner and IP. Serialize runs.
2. After owner authorization set RISEBRICK_TEST_CLOUD=approved and ROBLOX_TEST_VERSION to the existing test version. Run `npm run server-check`. Alternatively leave version empty, grant universe-places:write for the test experience and run `npm run server-check -- --save-test-version out/the-ninth-pulse/game.rbxlx`. This saves an unpublished asset version via PATCH and polls its operation. No publish permission is needed.
3. The version-specific task loads every shared system, checks the places of the plan and, if the game sells products, the production receipt handler with synthetic inputs across lease changes. It fails on missing output, errors and warnings. This does not prove MarketplaceService delivery or actual DataStore persistence. Test those separately with repeat delivery before enabling purchases. Raw remote logs are discarded.

The current spec lists OAuth creation scopes game-pass:write and developer-product:write. No product creation is implemented or attempted. The [asset guide](https://create.roblox.com/docs/cloud/guides/usage-assets) accepts one animation per upload in rbxm/rbxmx up to 20 MB. Use Studio exports. Ownership follows creationContext (user or group). The [Animation Editor guide](https://create.roblox.com/docs/animation/editor) requires selecting the group as Creator for group-owned games. Reviewed 2026-12-17. Verify moderation, permission for the target experience and actual playback before marking any entry verified. Cross-owner playback, Cube licensing and the final fear questionnaire remain unverified. Keep these out of release automation.

## Studio checks • waiting for owner

Start with the test copy. It needs Roblox Studio and nothing else, and works for any built game:

1. `npm run studio-check -- out/<game>/game.rbxlx` writes `check.rbxlx` next to it. `game.rbxlx` stays untouched.
2. Open `check.rbxlx` in Studio, press F5, click PLAY in the game if there is a title screen, then the green button "Prüfung starten".
3. The figure walks to up to 24 places for at most about two and a half minutes. Afterwards click into the report, Ctrl+A, Ctrl+C.

The report lists blocked ways, places where the figure falls through the ground, loose parts that dropped, frame rate, the longest stutter, sounds that did not load, texts that do not fit and all errors and warnings. Player names are replaced. It does not use prompts, drive or fly, and it does not judge how the game looks or feels. A locked place is reported as blocked as well. `src/studio-check.test.ts` runs the check offline with a wall and a hole, so that the check itself works. It proves nothing about a game.

The steps below drive the reference hospital through the Studio MCP server and take screenshots.

Use the [built-in Studio MCP server](https://create.roblox.com/docs/studio/mcp) on the owner's Windows or Mac test machine. Reviewed 2026-12-17. The manual documents play control, multiple Studio instances, navigation, keyboard/mouse actions, viewport captures and console output. A single command to launch multiple clients in one session remains unverified.

1. On Windows or macOS install current Roblox Studio and Node 24. In a terminal open the repository's engine folder and run `npm ci`. Open the locally built game.rbxlx through Studio's File menu. Use private test accounts. Do not publish or enable production data.
2. Open **Assistant → … → Manage MCP Servers → Enable Studio as MCP server**. Under [Server & Clients](https://create.roblox.com/docs/studio/testing-modes#multi-client-simulation), select one client and press F7. Repeat with two and four clients, stopping each session first. Confirm the clients share a server. Studio's play button starts the test, the in-game Play button starts the story.
3. Run `npm run studio` to print the connected Studio IDs and available tools. Run `npm run studio -- --prepare 1` for a new plan file. Substitute 2 or 4 for later sessions. This command only reads tool definitions. If client instances are missing, stop and check the MCP connection in each window.
4. Open the printed JSON file. For each step, the goal describes the action. Replace each REPLACE_client_N with the matching client ID in quotes. Fill the other REPLACE_ values using the named tool's inputSchema from step 3. Include required nested fields and targets such as the Play button or the Records card. Adjust waitMs to the actual prompt and scene durations. Keep the 8 capture labels. A solo run cannot prove a teammate revival. Record what actually happened and keep that check pending. If unsure, share only the tool schemas for help. No keys are needed.
5. In the terminal run `npm run studio -- out/your-plan.json` with the printed name. The driver sends the configured input and navigation actions. It rejects unresolved markers. Review the PNG or JPEG files and evidence.json in the printed directory. Compare each checkpoint for legible UI, layout, lighting and action. Check console warnings in Studio. The local report counts flagged lines without storing raw chat or account data. It flags extreme brightness, low contrast and identical frames. It does not infer a vision verdict. Confirm late joins, departures, revival, purchase retries, goal order, mobile layout and scene timing separately. Record the first entries into Records and ICU. Check both overlays, camera motion, readability and removal on desktop and mobile. Repeat with a fast route and check the cooldown.
6. For the real clip, open OBS Studio, add Window Capture for the play window, hide identifying information, and record a short sequence from card pickup to the chase. Stop recording and replay it to check framing and audio. Keep the original local. No upload or publication is authorized.

## Local credit simulation

Use Node 24 with built-in SQLite. Leave `RISEBRICK_CREDIT_POLICY` unset for the existing single-token worker. To test credits, set this environment variable to a JSON object in the private worker environment. Never commit the value or expose credentials in a browser. Use one process and a private directory on a local disk. Keep the USD ceiling at zero for offline testing.

| Field | Server-side value |
|---|---|
| `accounts` | Array of accounts. Each has a stable opaque `id` (1–63 lower-case letters, digits or hyphens, beginning with a letter or digit), a unique random URL-safe bearer `token` (24–256 characters) and a positive integer `monthly` allowance. Never recycle account IDs. |
| `baseCredits` | Positive integer test charge for a successful local build |
| `creditsPerUsd` | Positive integer conversion factor for measured model costs |

With this setting only individual bearer tokens authorize requests. The server derives the account from authentication. Credit jobs use `out/jobs/credits.sqlite` and separate per-account build and skill directories. The existing JSON queue is separate. Finish active work before changing modes. This local setup does not implement subscription webhooks, production identity, checkout or payment collection.

1. Read `GET /credits` for current UTC month, allowance, held, charged and available credits. The allowance is fixed at the first reservation in a calendar month. Unused credits do not roll over. The next month uses the configured allowance.
2. Send the normal job body to `POST /jobs/quote`. This read-only preview includes two scenarios and the maximum hold, calculated as base plus the rounded-up product of the requested USD ceiling and conversion rate. Unknown model prices leave scenario credits null. A quote does not approve provider access.
3. Send that body to `POST /jobs` with `Idempotency-Key` (unique per account and logical job, 1–128 letters, digits, underscores or hyphens) and `X-Max-Credits` (approved integer cap). A new hold and queue record commit together. Repeating a key with the same normalized request returns the original job. A different request or low cap returns 409. Insufficient funds return 402.
4. Read `GET /jobs/<id>` for the receipt. A local pass with confirmed usage settles the base plus rounded-up actual model credits, capped at the original reservation. The unused portion is released. Failure, timeout, cancellation, interruption or uncertain usage releases the entire hold. Repeated terminal events cannot bill twice. A job spanning months settles in its reservation month at its original rate.

For example, with fictional values of 100 monthly credits, 10 base credits and 100 credits per USD, a 0.50 USD limit reserves 60 credits. A simulated 0.07 USD successful result consumes 17 and releases 43. The customer simulation does not refund provider charges. An interrupted provider call may still cost the operator money. A local pass only tests accounting and does not qualify a game for delivery. Verify provider reconciliation, abuse protections, billing dates, tenant isolation and delivery criteria before using real accounts.

## Local worker and night shift

Set RISEBRICK_JOB_TOKEN to a private random value of at least 24 characters. Run `npm run worker` on the owner machine. Keep port 8787 on loopback. A single worker owns out/jobs. It persists requests locally, resumes queued work at startup and marks interrupted jobs instead of charging for a retry. The local queue contains creator prompts. Use a private working directory and never put secrets or player information in prompts.

Send Authorization with the Bearer token. POST /jobs accepts JSON with prompt, optional trend and twist, budgetUsd, maxHours, maxTokens and repairs. GET /jobs/&lt;id&gt; returns status, stage, estimated progress, costs, logs, build ID and screenshot list. DELETE cancels an active or queued job. Screenshots require separate Studio testing and are not linked automatically. An interrupted paid request may incur costs. Reconcile with the provider before retrying. The worker cap RISEBRICK_JOB_USD defaults to zero. A nonzero request also needs model authorization and price ceilings.

`npm run night` creates one UTC-dated report per day in out/nights, using chart-derived mechanics and outstanding retries. Zero spend prepares a queue only. After separate permission for paid nights, configure RISEBRICK_NIGHT_USD, RISEBRICK_NIGHT_TOKENS and RISEBRICK_JOB_USD, then run `npm run night -- --paid` from the worker directory. The UTC date lock also applies to dry runs. `npm run night -- --local 40` additionally builds up to 40 own ideas with the local planner at no cost, within RISEBRICK_NIGHT_MINUTES (60). Failed ideas come first the next night and the report counts failures per check. No scheduler or server provisioning is active.

`npm run remote` connects this machine to the website instead of a local port. Set RISEBRICK_SITE and RISEBRICK_WORKER_TOKEN. It asks for one waiting build at a time, reports the stage every 20 seconds, stops within seconds after a cancellation, uploads the place through a link that fits this one file and reports the cost, also for failed and cancelled builds. Only builds with status local-pass are handed over. Every build gets its own empty folder that is removed afterwards. If the machine disappears, the build is offered again after five minutes and gives up after the second attempt. RISEBRICK_JOB_USD is the ceiling per build and defaults to zero, then no model is called and ideas the local planner cannot read end as needs_model. Several machines can run side by side, one build per customer at a time.

## Figures and scenes made for one game

After the map and the abilities stand, two more questions go to the model (`src/cast.ts`). Both may be answered with nothing.

1. **sculptor**: who lives in this game? It gets everybody who fights, is found or carried, with size and use, and returns a recipe for each. Creatures of the local planner count as placeholders: an answer that leaves one of them is refused, and they get new names as well. A figure nobody asked for is refused too. The 21 families in `src/foes.ts` and the bodies in `src/creatures.ts` are only used when a game is built without a model.
2. **animator**: which moments carry this idea, and how do they go? It gets the events this game really has and the models with their bones, and returns scenes as lists of cues. A scene whose event never happens, with an unknown actor, a sound that does not exist or a long camera move for something frequent is refused.

**Recipes** (`src/figures.ts`) are data: bones and forms that melt into each other, leaves, turned and bevelled forms, crystals, eyes. `scripts/sculpt.py` turns them into meshes with one mesh per bone and material and colours in the corners. Results are kept in `out/figures` (or `RISEBRICK_FIGURES`) by the hash of the recipe. It needs `bpy` for the Python in use. Without it, and on devices without permission for meshes, the simple parts derived from the recipe stay visible. `src/sculptures.ts` holds hand-made recipes as a yardstick, no game uses them.

**People** are one piece of kind `person`: age, build, hair, clothes, pose and colours as data. `scripts/human.py` turns that into a body with real proportions, clothes as layers of their own with cut hems, a face with eyeballs behind lids, and hands with fingers. Seams are cut before the mesh gets thinner, so 9,000 to 12,000 triangles stay smooth. One person takes about 20 seconds, once. Dolls, statues and monsters are still sculpted from forms.

**One tone** (`src/stylesheet.ts`): every picture of a build is measured against its style sheet. Besides black, foreign colours and calm surfaces there is `tone`, the share of the picture in shades of one hue. More than 82 % is a finding: hits stay below 70 %, a brown room full of brown furniture reaches 90 %. Loading screens and scenes are exempt.

**Shared moments** (`camera/modes`, `:Show(places, seconds)`): whoever writes a finale names the people to be seen, the engine finds the free place for the camera. It prefers faces, never stands inside a thing and keeps hats, lamps and other things the game made itself away from the lens.

**The joiner** (`src/craft.ts`) makes everything else that is written as lines: furniture, props, and from `src/building.ts` the panels, mouldings, frames, beams and door leaves of rooms. It is pure TypeScript, needs no Blender and gives the same mesh for the same lines. The material decides: boards, frame and panel, turned legs, fluted columns, hanging cloth, cushions, chipped stone, with soft shadows in the corner colours. The blocks stay in the game for collision and as fallback, the device hides them when their mesh stands. Neon, `Plastic` with studs, ground and large panes stay parts. Floors and wallpapers are reliefs drawn by `world/studs`. Finished meshes are turned into fixed content (`CreateDataModelContentAsync`) so they leave the small budget for editable ones. How that behaves on phones, and how materials lie on such meshes, is **not verified in Roblox**.

**In the game** `world/figures` loads the meshes and moves the bones by their names: walking, running, hopping, flying and swimming come from the speed, other movements from `Act`. Nothing greets or dances by itself.

**Motion.** The blueprint says in `motion` how the real thing sets off, gets round, stops, carries and fails, before anything is drawn (`src/motion.ts`). Missing or empty thoughts go back, and so do legs without a knee. The map, figures, scenes and written code all get it. In the game `world/gait` computes the steps: a foot stands still until it lifts, faster means longer steps instead of more of them, six legs go three and three, whoever turns on the spot sets the feet round. `player/creature` and `npc/body` use it near the camera, sculpted figures follow the same rule in `world/figures`. Whatever has limbs is joined limb by limb (`craftLimbs`), whatever drives keeps wheels on their axles (`craftRolling`). The `walk` gate (`scripts/check-walk.luau`) lets every body of a finished game walk and fails it when one slides in one piece, a leg does not step or a standing foot slips. Stride and step rate follow a study of desert ants (PMC4439428). Unseen in Roblox.

**Scenes** (`fx/scenes`) are evaluated by one pure function: time in, figures, blocks, camera, light and words out. The client draws that with pooled parts, the film below with Blender, so both show the same. The event sets the strength from 1 to 5. A boss may stand many times larger than its drawing, then the whole stage grows with it. Scenes can be skipped, reduced motion keeps the picture still, nobody is hurt while watching, and only one plays at a time. Code of a game can name a moment of its own: `ctx.systems["fx/scenes"]:Play(player, "Gate opens", { at = position })`.

`check-client.luau` plays every scene and demands that it ends, fits the screen and gives the camera back. `check-foes.luau` demands that the entrance and the fall of the boss are really shown in the fight.

    node scripts/film-scene.ts <spec.json> <info.json> <outdir> all 24 720 4

films the scenes (it needs `bpy`, `FONTS`). `concepts/waschsalon/` holds a complete answer of both roles. These films are Blender previews. Whether meshes load fast enough, how many a phone can show and how it all feels is **not verified in Roblox**.

## Games with a story and an end

Nothing here knows a genre. The blueprint of a game may carry a story (`src/story.ts`), the same parts serve a haunted store, a school play or a bank job.

- **Buildings** (`src/building.ts`, `world/building`): an area with the role `building` is a floor plan with rooms, doors, lamps, places to hide and named spots. The plan is refused if a room cannot be reached, a door has no room for somebody to walk through or things block the way.
- **Story** (`story/chapters`): chapters with steps (reach, use, gather, code, hide, survive, choose, talk, watch), spoken lines, scenes, doors, lamps, surprises, papers to read, being caught, being freed by a friend, starting again from the last step and an end. `storyProblems` checks the script before anything is built: every spot, door, lamp, model, speaker and scene exists, nobody is sent through a door that is still shut, and a hiding place is always in reach.
- **Hunter** (`npc/stalker`): sees with eyes in front, hears running and doors, warns, hunts, loses sight, searches. What it looks like comes from the sculptor of this game. It learns from coming in vain (`learn`): it opens the place in which it nearly found somebody the last time, searches longer, walks faster, and everybody reads that it does. Gate `wiser` hides twice in the same place and once in another. While somebody plays its role in a scene the hunter itself is away, there is only one of it.
- **Voice** (`audio/voice`): the free speech of Roblox with a filter per speaker, always with subtitles. Nobody has heard it yet.
- **Lobby** (`core/departures`, `ui/loading`): players step into something, invite friends and leave together. While they wait the camera looks in from the open side, so that one sees who comes along. The first place is the goal of whoever is new and the brightest spot, whoever is alone on the server leaves after 3 seconds unless they ask for company (gate `lobby`), and a lobby without anything to do while waiting is an issue (`idle` in `src/inside.ts`). Published games send each group into a server of its own. **Teleports and invites cannot be tried without Roblox.**

`lune run scripts/check-story.luau game.rbxlx [solo] [talk] [visit <minutes>]` plays the whole story to the end with two friends or alone, gets caught once on purpose and demands that every step can be done. `film <folder> <from-to,…>` makes the same run write ten pictures a second as the player sees them (first person with flashlight, out of a hiding place, in a scene), `frame.mjs` draws them. Show this to people, not only the scenes. `scripts/check-client.luau` walks into every building and plays every scene. The critic sees every floor from inside and the scenes of whoever the game is about at two moments each (`shotsOf` in `src/eyes.ts`).

`concepts/schneider/spiele/dont-get-measured/` is a complete game made this way.

## Loading screen, first picture, lobby

Every game loads and begins with a thing of its own world. The `welcomer` (`src/arrival.ts`) draws both pictures out of plates, texts and models of the game and says what moves: a round book that is written line by line, a wet windscreen, a tape measure. `ui/stage` is the drawing language (kinds plate, text, model, play, moves such as `wipe`, `letters`, `flap`), `ui/loading` and `ui/menu` show it, and nobody sees the buttons of the game or the stick of a phone before the start.

`reviewArrival` refuses letters below 13 points on a phone, weak contrast, words outside the screen, a loading picture that does not follow the progress, a button too small for a thumb, a first picture that hides the world. `sameShape` refuses a picture that is built like the one of another game, new colours are not enough. A whole game without both is a draft.

The critic always gets loading screen, first picture, lobby, buttons at things and dark rooms, on a PC and on a phone (`shotsOf` in `src/eyes.ts`, moments `load:50`, `front`, `touch:<spot>`, each also with `phone:`). Fonts look different in the preview.

## The gate for a core

`npm run change -- <folder> --gate --desk` with `RISEBRICK_EYES=1` sends a core through nine conditions (`src/gate.ts`) before anybody builds more around it: a fresh viewer understands a film of ten seconds, the action still changes the twentieth time, our picture is not the weakest next to real games, everything usable works, nothing looks like blocks, way and goal are visible, and the promised feeling is named unprompted. The viewer gets pictures only, no title and no idea. The test player plays five minutes: they read, let go when they are warned, listen in a hiding place and dare more after every success. If the tester itself breaks, the report says so.

#### Playing it: what cannot be fun

Pictures and checks never said whether a game is fair or whether it matters how one plays. `src/fun.ts` lets three tempers play the built place, each with two seeds: careful (does what every warning says), in between, careless (never listens). `scripts/stranger.luau <game.rbxlx> <minutes> <temper> <seed>` plays one of them. From the differences come findings:

| Finding | What was seen |
|---|---|
| `led`, `sudden` | the marker of a warning stands where it hits, or less than 1.5 s to react |
| `deaf`, `harsh` | listening does not save, or one is hit too often in spite of it |
| `toothless`, `same` | careless play gets as far or further |
| `empty`, `single`, `late`, `nagging`, `mute` | threats that never come, nothing to choose, no gain for 45 s, too many refusals, hardly any answers |

Falls that pay right after are landings, a bump now and then is no danger, a calm game is never asked to have one. The numbers show what **cannot** be fun. Whether it is exciting or funny stays a judgement, and nobody real has played.

At the bench (`src/bench.ts`) the model gets the numbers and the minutes as a story, lays them beside the promise of the concept and has two tools: `test` plays the game again after a change, `try` builds up to three versions beside it, lets the same players play all of them and changes nothing. After a changed rule `done` is refused until somebody played it. A `lesson` in general words is only written down (`lessons.json` in the build folder) if the test came out better. `npm run learn -- <folder>` shows them, `--keep` takes them into `research/lessons.json`, from where concept, lead and director of every later game get them. Never do that with a private game of a customer.

**The market.** `research/market.json` holds what some thirty thousand public games look like in numbers, without a single name: how full a kind of game is, whether new games still become hits in it, how well the good ones are liked, how many people share a server, what passes cost and how many newcomers get how far. `src/market.ts` finds the kinds an idea stands next to and tells each role only what it decides: the concept hears about crowding and what does well right now, the blueprint about servers, prices and how far newcomers get, the critic about the bar and about reach. The numbers go together with success, nobody has shown that they cause it, and that is said along with them, so nothing in the engine refuses a game because of a number. `python3 scripts/market.py` measures again (free, public addresses, about an hour).

**Bets.** Before anything is built the blueprint says by which numbers one will see that the game is fun (`bets`, `src/bets.ts`): how much further attention gets one, how soon the first gain comes, how many things are open at once, how often the careless are caught. Every bet names the rule that brings it and what is changed first if it is lost. Bets nobody could lose, that ask less than what holds for every game, or that are missing where something hunts, go back. Whoever writes the abilities reads them too. After the build every test lies beside them, a lost one counts as a small weakness unless a finding above says the same, and `gate.md` says how many held. A number that could not be counted is lost, not won. The bet itself is never changed. No new game was built with bets from its first sentence yet.

What fails goes to the director as the three worst rows, at most six rounds. The bar is never lowered: after that the core idea changes or `gate.md` says why. In desk mode the same Claude answers as viewer, judge and director, so "fresh" is only as fresh as that.

## Buttons sit on things

`world/touch` puts every button on what it belongs to. A named place (`Spot_*`) stands where the middle of a person is, the thing itself lies three studs lower: `S.touch:Rest(model, at)` puts it down on its table, shelf or wall, `:Hold(prompt, model)` and `:Seat(prompt, part)` find handle, switch or book and place the button there. `world/triggers` does this for every prompt, so custom code gets it for free when it uses `zones:Prompt`. The button is small, in the style of the game, with a key or a finger and one verb, and fills up while it is held. What is looked at gets a little lighter, what is used moves (handle, lever, page, into the hand), and the arm reaches for it.

`lune run scripts/check-touch.luau game.rbxlx [list]` measures it while the game runs: nothing the game lays down is more than 0.1 studs away from what carries it, no button is more than 1 stud away from its thing, and from as far away as it answers it stays in the middle of the picture. It is a gate of every build, and `check-story` measures the same again at every step of a whole run. "Hangs in the room" means that nothing is drawn there. `storyProblems` says so before anything is built. Pictures: `scripts/live.luau … touch:<spot>` and `phone:touch:<spot>`.

The way is shown by the world: `ui/guide` lays footprints of light around walls, lights the goal and lets it ring softly. The card of a task (`ui/hud`) stays large for `card` seconds and then keeps only its title.

## From an approved core to a whole game, without another prompt

`npm run desk -- start <folder> <concept> <n> --on <core>` grows a core that passed its gate. The core stays as it is (places, code, values, scenarios) and sets the bar. After each stage a small gate runs, and what is still missing goes back to whoever builds. A step that does not fit the budget is left out whole, never built by half. A game with open points is called a draft.

Approving protects the look of a core from the build-out, not from a customer or a fault: the director may still repair what a picture proves wrong.

What a core learned travels with it: `abilities.json` beside the core holds the mechanics it brought into the library, `bringAbilities` puts them back before the whole game is planned. A game in one single room grows inside that room, clear of the places people already stood at. `node scripts/keep.ts <build> <folder> [film.mp4]` stores everything that tells how a game came about: reports on real games, questions and answers, style sheet, diary, step cards, pictures, film and what the test player met.

## What is found without looking

- **Before the eyes** (`src/nearby.ts`): from the pictures of a scene it computes how much of the middle is covered from close by, and who hangs in the air instead of standing on the floor.
- **Words** (`src/words.ts`): players never read studs, spawn or NPC.
- **Hiding** (`world/hiding`): whoever hides looks around, sees the hunter pass and holds their breath with a button. Breathing near a hunter is heard, the second time one is dragged out. Lungs empty in seconds, and a line says when the danger has gone.
- **Ways** (`world/building`): the squares between the feet of one large thing are marked `u`. Whoever walks by themselves goes around, only if there is no other way through them.
- **New mechanics** (`src/invent.ts`): unknown sound cues and services outside of the allowed place are refused before anything runs, and such slips cost only half an attempt.

## Seeing one's hands, being seen

- **View** (`camera/modes`): `start` is the view the concept speaks of (`compose` sets it, stories set their own). Whoever presses again at something as high as a table is working there: the camera goes over the shoulder down to the hands and returns with the first step. Films of the tester (`film:<n>@<tenths>`) let people stand before a table instead of inside it. Under a ceiling lower than 16 studs the camera stays close (`indoors`), so no beam or lamp hangs between player and work. **Warnings** (`fx/feel`, cue `alert`): the words stand light on a dark plate at the thing and take the place of the task on the sign until they were read, unless the game has put a call there itself. All other words over the world are lifted to a readable brightness. `:Show(heads, seconds)` shows a great moment: it tries thirty-two directions around the people, takes the one where they are seen and nothing hangs before the lens, glides out slowly and gives the camera back. Abilities use it instead of placing a camera of their own.
- **Lamps in pictures**: `world/lamps` lets only the nearest lamps shine. Before a picture is taken `:Settle(eye)` picks them from where the picture stands, otherwise far places would come out black and somebody would repair a darkness no player ever sees.
- **Vehicles** (`vehicle/garage`, also in builds of the simple planner): walk to the door, it opens, sit down, see dials that move, feel weight, change the view, get out. Moments `drive:door|seat|behind`.
- **People** (`world/figures`): living figures nobody drives turn head and eyes to whoever comes near and nod when they are spoken to. `check-client` fails a game whose people look past a player.
- **Houses** (`src/building.ts`): a wall with a room of the kind `air` before it gets an outside, with boards, plinth, corner posts, eave and frames. Lanterns under the sky shine by themselves.

- **What to do now** (`ui/hud`, `world/guide`): a system in need sets `Call` on the player, what lies in their hands sets `Now`, the story sets `Focus`, the game its `Objective`. The first of them that is there is shown and pointed at. A call comes back until somebody used the thing it names. The test player reports a call that leads to nothing, and a thing with a verb that answers nothing (`empty`).

**All of this unseen in Roblox.** The camera is a script on top of Roblox' own, how it feels with a thumb on the stick nobody knows.

## Flying together

People walk about on a vehicle that flies, one steers, the others keep it whole. The same parts serve a plane, an airship or a spaceship.

- **Deck** (`vehicle/deck`): an area with the role `deck` is the inside of a vehicle, drawn by hand, with named spots. The vehicle stands still and the world moves past, so nobody falls through a moving floor. One pilot has throttle, engines, flaps, wheels, brake and a horizon. Lift, stall, drag, fuel and weight are computed on the server, somebody out on a wing pulls that side down. Parts tear off, a report says what is still attached. `goals` are places to land, `rough` stretches of bad air.
- **Troubles** (`core/troubles`): what breaks, where, how it is mended (hold, stand on it, fetch a tool), how bad it gets and what it does to the vehicle. Everybody gets a trouble of their own. Without `vehicle/deck` it works by the clock, in a kitchen or a submarine.
- **Passing** (`world/passing`): the land below in stretches with own colours, sky and things, built ahead and taken away behind. A strip in open water lies on an island with bays and a beach, `afloat` names models that only stand on open water.
- **A stop on the way**: a goal can be a visit. The vehicle lands, something happens at its door, then the flight goes on. The leaf of a door is a model of its own that swings open (`Moves`), and behind it has to be a real opening. `check-flight` fails a door with a wall behind it, `check-client` anything that turns or slides while its drawn surface stays where it was.

A scenario can press what is on the screen with `send` (`at` is the topic, `data` what is said).

`lune run scripts/check-flight.luau game.rbxlx [team|alone|idle]` flies three crews by their own controls (`scripts/crew.luau`): three who mend, one alone, three who do nothing. The first two have to land, the last one has to do worse. It is a gate of every game with a deck. `film <folder> <from-to,…> <viewer> [seed]` writes ten pictures a second for `frame.mjs`. **How it feels in Roblox, on a phone and with a slow connection nobody has seen.**

- **Seat and instruments** (`vehicle/screens`): with `view: inside` the pilot looks out of the nose. Displays, levers, knobs and lights named in the config of the deck show and move what the computed flight does. A strip with `stop` is a landing for fuel: out of the door, hose from the truck, back on board. `checks` are the list before the start. A goal with `bound` keeps the name everybody believes in until the tower speaks, so an emergency landing is not given away.
- **Keys, switches and knobs** (`vehicle/controls`): real parts one can click or tap, with a lamp, a dip, a sound and a line of help: `key`, `guard` (lift the cover first), `toggle`, `master`, `knob` (left half less, right half more, or the wheel of the mouse). `buttons` of `vehicle/deck` puts them in a cockpit and says what they do: systems, lamps, seat belt signs, wipers, engines, fire handles, autopilot with speed, heading and height, reverse thrust, calls to cabin and tower. The server decides, only the pilot can press, a refusal says why. A button with `check` is a line of the list before the start, it blinks and the eyes turn to it. `plate` in `vehicle/screens` prints the field behind them, `bare` leaves the painted keys away.
- **How it flies**: roll and nose have weight, engines spool up slowly, the ground carries the wings, gusts come from `:air`, spoilers open after the touchdown, reverse thrust brakes. The autopilot holds height, speed and route until somebody takes the stick, and gives the plane back before a landing. `flares` are the lights outside and the signs in the cabin.

## Sky, ground and threads

- **Sky** (`world/atmosphere`): every preset brings clouds of its weather (Roblox `Clouds`), `clouds` from 0 to 1 thins or closes them, 0.5 is the preset. `world/passing` darkens them in a storm and gives them back. Previews draw clouds, stars and moon with the same numbers.
- **Ground** (`world/studs`, `floors` in `src/building.ts`): besides boards, tiles and cobbles there are `meadow` and `earth`. Grass and earth always carry them, a plan cannot order a bare sheet. Studded worlds keep their studs.
- **Threads, cables, ropes** (`strand` in `world/models`): one soft bend between points. A chain of straight pieces shows a cut end at every bend, `check-client` fails it.
- **Clouds and heaps** as things are one soft figure, never a pile of balls.

## Pictures of a scenario

`scripts/give.luau` hands out what a scenario says the player already has. `check-scenarios` and `live.luau` share it, so a preview shows a full board or a photo on the wall and not the empty state. A look written after an act (`act:<n>@<tenths>,at:<spot>`) is taken after it.

## A journey from one place to the next

- **City** (`site.city`): blocks, streets, houses with fronts, shops, parks and parked cars around places kept `free`. Areas with `adjoins` touch and count as one place, such as the halls of a station. `world/traffic` and `vehicle/roadcar` use its streets.
- **Story over systems** (`story/chapters`): a step `wait` ends with a signal of another system (somebody got into the car, a plane landed). All waits in a row are listened to from the first on, the latest that came counts, a crash begins the step again. `goes` takes the group through a door to a named spot.
- `check-story` walks such a journey with feet: `scripts/feet.luau` finds the way over floors and stairs and around walls, gets into the car, drives the route, flies like `check-flight` and leaves the wheel for what breaks.

`concepts/pilot/spiele/keep-it-flying-kern/` is the core of a game made this way, `keep-it-flying/` the whole one: bed, city, airport, flight, fuel stop, emergency landing. **Unseen in Roblox**, driving and stairs on a phone too.
