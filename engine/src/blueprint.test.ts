import assert from "node:assert/strict";
import { answering, usables } from "./inside.ts";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { install, loadAbilities } from "./abilities.ts";
import {
  Blueprint,
  callsProblems,
  compareGame,
  designGame,
  compose,
  coreLearned,
  lengthened,
  likeness,
  moduleName,
  pointsOf,
  reviewBlueprint,
  reviewGame,
  reviewVerdict,
  unfinished,
} from "./blueprint.ts";
import { thingAt } from "./detail.ts";
import { otherGames } from "./invent.ts";
import { planRooms } from "./room-plan.ts";
import { chosenOf } from "./session.ts";
import { siteProblems } from "./site.ts";
import { parseSpec } from "./spec.ts";

const engineRoot = fileURLToPath(new URL("..", import.meta.url));
const folder = join(engineRoot, "concepts/wurf");
const read = (game: string, file: string) =>
  JSON.parse(
    readFileSync(join(folder, "spiele", game, file + ".json"), "utf8"),
  );
const abilities = loadAbilities();
// Two concepts of the same sentence, each with the game that was built from it.
const games = (
  [
    ["sofa", "1", "team-throw"],
    ["fahne", "2", "trick-course"],
  ] as const
).map(([name, n, ability]) => ({
  name,
  ability,
  ...chosenOf(folder, n),
  blueprint: Blueprint.parse(read(name, "blueprint")),
  comparison: read(name, "comparison"),
  spec: parseSpec(read(name, "spec")),
}));
const [sofa] = games;
/** While a game was planned nobody had written its ability yet. */
const before = (id: string) => abilities.filter((a) => a.id !== id);
const refused = (change: (b: Blueprint) => void, concept = sofa.concept) => {
  const b = structuredClone(sofa.blueprint);
  change(b);
  return reviewBlueprint(b, concept, before("team-throw")).findings.join("\n");
};

test("blueprints of both games serve every point of their concept", () => {
  for (const g of games) {
    const { findings, weeks } = reviewBlueprint(
      g.blueprint,
      g.concept,
      before(g.ability),
    );
    assert.deepEqual(findings, [], g.name);
    // Beginners and practised players get something new on every day.
    assert.ok(weeks!.slow.first <= 90 && weeks!.fast.first <= 90, g.name);
  }
});

test("what an earlier try learned is used, nobody has to say so again", () => {
  const { findings, blueprint } = reviewBlueprint(
    structuredClone(sofa.blueprint),
    sofa.concept,
    abilities,
  );
  assert.deepEqual(findings, []);
  assert.deepEqual(blueprint!.missing, []);
  const used = blueprint!.use.find((u) => u.id === "team-throw")!;
  assert.deepEqual(used.serves, sofa.blueprint.missing[0].serves);
});

test("a map is tried without scenarios that need an unwritten ability", () => {
  const b = structuredClone(sofa.blueprint);
  b.scenarios = structuredClone(sofa.spec.scenarios ?? []).slice(0, 1);
  assert.ok(b.missing.length && b.scenarios.length);
  assert.deepEqual(unfinished(b).scenarios, []);
  // With everything written the scenarios belong to the first try as well.
  assert.equal(unfinished({ ...b, missing: [] }).scenarios.length, 1);
  // The finished game is still built with all of them.
  assert.equal(b.scenarios.length, 1);
});
test("a story waits for unwritten work by walking there", () => {
  const b = structuredClone(sofa.blueprint);
  const custom = `custom/${moduleName(b.missing[0].id)}`;
  const step = { text: "Do it", spots: ["There"], signal: "Done", only: "x" };
  b.systems.push({
    id: "story/chapters",
    config: {
      chapters: [
        {
          steps: [
            { ...step, kind: "wait", system: custom },
            { ...step, kind: "wait", system: "custom/Ready" },
          ],
        },
      ],
    },
  } as never);
  const told = (x: Blueprint) =>
    (
      x.systems.find((s) => s.id === "story/chapters")!.config as {
        chapters: { steps: Record<string, unknown>[] }[];
      }
    ).chapters[0].steps;
  const [first, second] = told(unfinished(b));
  assert.deepEqual(first, {
    text: "Do it",
    spots: ["There"],
    range: 8,
    kind: "reach",
  });
  // What is written already is played for real, and the plan itself stays.
  assert.equal(second.system, "custom/Ready");
  assert.equal(told(b)[0].kind, "wait");
});
test("a story for several players has a place where they meet", () => {
  const tell = (b: Blueprint, more: string[] = []) => {
    for (const id of ["story/chapters", ...more])
      b.systems.push({ id, config: {}, serves: ["special"] } as never);
  };
  assert.ok(sofa.concept.players.max > 1);
  const why = /a story for several players needs core\/departures/;
  assert.match(
    refused((b) => tell(b)),
    why,
  );
  assert.doesNotMatch(
    refused((b) => tell(b, ["core/departures"])),
    why,
  );
});
test("a blueprint has to say what each part is there for", () => {
  assert.match(
    refused((b) => (b.decisions[0].serves = ["fun"])),
    /decisions\.0: the concept has no point fun/,
  );
  assert.match(
    refused((b) => {
      b.missing[0].serves = ["core"];
      b.decisions = b.decisions.map((d) => ({ ...d, serves: ["core"] }));
    }),
    /Nothing serves .*special/,
  );
  assert.match(
    refused((b) =>
      b.open.push({ point: "special", why: "There is no time for it now." }),
    ),
    /without special it is another game/,
  );
  assert.match(
    refused((b) => (b.proof = b.proof.filter((p) => p.point !== "special"))),
    /no scenario shows special/,
  );
  assert.match(
    refused((b) =>
      b.proof.push({ point: "core", scenario: "Nobody wrote it" }),
    ),
    /nobody plays a scenario "Nobody wrote it"/,
  );
  assert.match(
    refused((b) =>
      b.systems.push({ id: "economy/magic", config: {}, serves: ["core"] }),
    ),
    /the library has no economy\/magic/,
  );
});

test("an idea that makes a creature of its players shows no avatars", () => {
  const ant = structuredClone(sofa.concept);
  ant.wishes[0].wish = "Man ist eine Ameise in einer riesigen Küche";
  assert.match(
    refused(() => {}, ant),
    /one is a creature here \("ameise"\)/,
  );
  assert.doesNotMatch(
    refused(() => {}),
    /creature here/,
  );
  assert.doesNotMatch(
    refused(
      (b) =>
        b.systems.push({
          id: "player/creature",
          config: { kinds: [{ name: "ant", model: "Ant", limbs: "" }] },
          serves: ["special"],
        }),
      ant,
    ),
    /creature here/,
  );
});

test("numbers have to stand in the game and shops in the concept", () => {
  assert.match(
    refused((b) => (b.numbers.goals[2].in = "team-throw.nights")),
    /nothing in this blueprint is set at team-throw\.nights/,
  );
  assert.match(
    refused((b) => (b.numbers.goals[2].values = [5])),
    /numbers\.goals\.2/,
  );
  const { sale: _, ...unsold } = sofa.concept;
  assert.match(
    refused(
      (b) => b.extras.push({ what: "shop", serves: ["core"] }),
      unsold as typeof sofa.concept,
    ),
    /shop: the concept sells nothing/,
  );
});

test("one sentence gives two games that share little", () => {
  const same = likeness(games[0].spec, games[1].spec);
  assert.ok(same.map < 0.2, `map ${same.map}`);
  assert.ok(same.flow < 0.3, `flow ${same.flow}`);
  assert.ok(same.look < 0.5, `look ${same.look}`);
  assert.deepEqual(likeness(sofa.spec, sofa.spec), {
    map: 1,
    flow: 1,
    look: 1,
  });
});

test("the finished game is measured against its concept", () => {
  for (const g of games)
    assert.deepEqual(
      reviewGame(g.concept, g.blueprint, g.spec, abilities),
      [],
      g.name,
    );
  const changed = structuredClone(sofa.spec);
  changed.scenarios = changed.scenarios!.filter(
    (s) => s.name !== "A rider flies along on top",
  );
  // The first village moves next to the start, the table still says 112 studs.
  changed.world!.rooms.find((r) => r.id === "Kornau")!.z -= 4;
  const plain = JSON.parse(
    JSON.stringify(changed).replaceAll(/7fb24a/gi, "123456"),
  );
  const findings = reviewGame(
    sofa.concept,
    sofa.blueprint,
    plain,
    abilities,
  ).join("\n");
  assert.match(findings, /special: the scenario "A rider flies/);
  assert.match(findings, /#7fb24a/);
  assert.match(findings, /numbers\.goals\.0/);
});

test("a refused map goes back in the short words it was written in", async () => {
  const hit = join(engineRoot, "concepts/wurf-ei");
  const { concept, prompt } = chosenOf(hit, "1");
  const asked: string[] = [];
  const world = {
    rooms: [],
    site: { models: { Kid: { kit: { kind: "scenery", what: "cloud" } } } },
  };
  await assert.rejects(
    designGame({
      concept,
      said: [prompt],
      folder: join(engineRoot, "abilities"),
      dir: tmpdir(),
      build: "test",
      ask: async (role: string, request: unknown) => {
        if (role === "lead")
          return {
            ...JSON.parse(
              readFileSync(join(hit, "spiele/egg-up/blueprint.json"), "utf8"),
            ),
            // Older than the bets, which every new blueprint has to make.
            bets: [
              { measure: "first", value: 15 },
              { measure: "choice", value: 2 },
              { measure: "answers", value: 8 },
            ].map((b, i) => ({
              ...b,
              because: `Rule ${i + 1}: every throw lands and pays by its height`,
              otherwise: `Let throw ${i + 1} land sooner and pay more`,
            })),
          };
        // What the plan only names is drawn place by place, those answers are fine.
        const { things } = request as { things?: { name: string }[] };
        if (things)
          return {
            models: Object.fromEntries(
              things.map((t) => [
                t.name,
                {
                  kit: {
                    kind: "scenery",
                    what: "cloud",
                    main: "ffffff",
                    second: "dfeeff",
                    glow: "ffffff",
                  },
                },
              ]),
            ),
          };
        asked.push(JSON.stringify(request));
        if (asked.length > 1) throw Error("seen");
        return { world: structuredClone(world) };
      },
      local: async <T>(_: string, fn: () => T) => fn(),
      save: () => {},
    } as Parameters<typeof designGame>[0]),
    /seen/,
  );
  assert.ok(asked[1].includes(JSON.stringify(world.site.models).slice(1, -1)));
});

test("a game that lost what is special about it is not finished", async () => {
  const lost = structuredClone(sofa.comparison);
  Object.assign(
    lost.points.find((p: { point: string }) => p.point === "special"),
    { kept: "lost", where: [], because: "Nobody can sit on the sofa." },
  );
  const saved: string[] = [];
  const studio = (answer: unknown) => ({
    concept: sofa.concept,
    said: [sofa.prompt],
    folder: join(engineRoot, "abilities"),
    dir: tmpdir(),
    build: "test",
    ask: async () => answer,
    local: async <T>(_: string, fn: () => T) => fn(),
    save: (file: string) => void saved.push(file),
    others: [],
  });
  const design = {
    blueprint: sofa.blueprint,
    use: [],
    lessons: [],
    spec: sofa.spec,
  };
  // The houses along the way answer who knocks, otherwise that is an issue too.
  const lived = answering(sofa.spec, {
    things: usables(sofa.spec)
      .filter((u) => !u.use)
      .map((u) => ({
        model: u.model,
        act: "knock" as const,
        verb: "Knock",
        says: [`Nobody opens at ${u.model}`],
      })),
  });
  const silent = await compareGame(studio(lost), design, sofa.spec);
  assert.match(silent.issues.join(), /BlueHouse .* does not say why/);
  // Nor is it finished with the notes and the first pictures of every other game.
  const bare = await compareGame(studio(sofa.comparison), design, lived);
  assert.match(bare.issues.join(), /no sounds of its own/);
  assert.match(bare.issues.join(), /loading screen .* picture of its own/);
  const own = lived.systems.map((s) =>
    /^ui\/(?:loading|menu)$/.test(s.id)
      ? { ...s, config: { ...s.config, scene: [{ kind: "plate", id: "own" }] } }
      : s,
  );
  lived.systems = [
    ...own,
    { ...own[0], id: "audio/scape", config: {} },
    {
      ...own[0],
      id: "ui/loading",
      config: { scene: [{ kind: "plate", id: "own" }] },
    },
  ];
  const bad = await compareGame(studio(lost), design, lived);
  assert.match(bad.issues.join(), /special got lost: Nobody can sit/);
  const good = await compareGame(studio(sofa.comparison), design, lived);
  assert.deepEqual(good.issues, []);
  // What is only close to the concept stays visible.
  assert.ok(good.open.some((o) => o.startsWith("Concept week changed")));
  assert.deepEqual([...new Set(saved)], ["comparison.json"]);
});

test("a verdict names every point and only things that exist", () => {
  const said = structuredClone(sofa.comparison);
  said.points = said.points.filter(
    (p: { point: string }) => p.point !== "week",
  );
  said.points[0].where = ["Dragon"];
  const { findings } = reviewVerdict(
    said,
    sofa.concept,
    sofa.blueprint,
    sofa.spec,
  );
  assert.match(findings.join("\n"), /nothing about week/);
  assert.match(findings.join("\n"), /the game has no Dragon/);
  assert.ok(Object.keys(pointsOf(sofa.concept)).includes("week"));
});

test("a composed game holds what was decided and nothing else", () => {
  for (const g of games) {
    const ability = abilities.find((a) => a.id === g.ability)!;
    const models = Object.keys(ability.models);
    const world = structuredClone(g.spec.world!);
    for (const name of models) delete world.site!.models![name];
    const spec = compose(g.concept, g.blueprint, [ability], g.prompt, world);
    const ids = spec.systems.map((s) => s.id);
    // Whoever works at something of this game sees their own hands.
    assert.ok(ids.includes("camera/modes"), g.concept.title);
    assert.ok(!ids.some((id) => id.startsWith("economy/")), ids.join());
    assert.equal(spec.world!.site!.surround, g.spec.world!.site!.surround);
    // The values of this game reach its modules.
    const server = spec.custom.find((m) => m.side === "server")!;
    assert.equal(server.config!.lead, 1);
    // A drawn village is not furnished again because of its name.
    assert.deepEqual(planRooms(spec.world!).changes, []);
  }
});

test("values nobody offers are refused", () => {
  const ability = abilities.find((a) => a.id === "team-throw")!;
  assert.throws(
    () => install(structuredClone(sofa.spec) as never, ability, { wings: 2 }),
    /team-throw has no wings in tune/,
  );
});

test("an ability from a hand-drawn map is tried in a game of the planner", () => {
  const ability = abilities.find((a) => a.id === "team-throw")!;
  const other = otherGames(ability, [], "").next().value;
  assert.ok(other && other.text.length > 10);
});

test("a land longer than one Roblox part is refused", () => {
  const world = structuredClone(sofa.spec.world!);
  assert.deepEqual(siteProblems(world), []);
  world.rooms.find((r) => r.id === "Meer")!.z += 14;
  assert.match(siteProblems(world).join("\n"), /at most 2000/);
});

test("a concept is chosen by its number", () => {
  assert.equal(chosenOf(folder, "2").concept.title, "Hier war ich");
  assert.throws(() => chosenOf(folder, "9"), /Konzept 9 gibt es nicht/);
  const empty = mkdtempSync(join(tmpdir(), "concepts-"));
  assert.throws(() => chosenOf(empty, "1"));
});

test("no core is furnished when its action was never learned", () => {
  const b = { missing: [{ id: "beat", serves: ["core"] }] } as any;
  const lesson = (kept: boolean, id = "beat") =>
    ({
      id,
      title: "Fold",
      kept,
      attempts: 9,
      findings: [["Boom\nline 3"]],
    }) as any;
  assert.throws(() => coreLearned(b, [lesson(false)]), /Fold.*9 tries: Boom$/);
  coreLearned(b, [lesson(true)]);
  // Something beside the action may stay open, the report names it.
  coreLearned(b, [lesson(false, "bell")]);
});

test("a spot inside a house belongs to its thing", () => {
  const spec = {
    world: {
      site: { models: { Bench: ["box|0,1.5,0|6,3,3|8a6a4a|Wood"] } },
      rooms: [
        {
          id: "House",
          area: {
            set: [{ model: "Bench", at: [0, 0] }],
            building: { spots: { Work: [0, 3, 0, 0] } },
          },
        },
      ],
    },
  } as any;
  assert.equal(thingAt(spec, "House", "Work")?.name, "Bench");
});

test("a further thing to do far from the start has to call by itself", () => {
  const spec = parseSpec(
    JSON.parse(
      readFileSync(
        join(engineRoot, "concepts/beweis/ameise/kern/spec.json"),
        "utf8",
      ),
    ),
  );
  // The core leads by itself, it sets a goal that lasts.
  assert.deepEqual(callsProblems(spec), []);
  const [far, area] = spec
    .world!.rooms.flatMap((r) =>
      Object.entries(r.area?.spots ?? {}).map(([n, at]) => [n, r, at] as const),
    )
    .filter(([, r]) => r.area?.spots?.Arrive)
    .sort((a, b) => a[2][1] - b[2][1])[0];
  assert.ok(area.area!.spots!.Arrive[1] - area.area!.spots![far][1] > 60);
  spec.custom.push({
    name: "SecondThing",
    side: "server",
    purpose: "Something else to do at the other end",
    source: "return {}",
    config: { places: [far] },
  });
  assert.match(callsProblems(spec).join(), /SecondThing is done at/);
  // It says itself what is to be done right now and where.
  const second = spec.custom.at(-1)!;
  second.source = 'return { tell = function(p) p:SetAttribute("NowAt") end }';
  assert.deepEqual(callsProblems(spec), []);
  second.source = "return {}";
  const guide = spec.systems.find((s) => s.id === "ui/guide")!;
  guide.config = {
    ...guide.config,
    calls: [{ spot: far, says: "Something moves over there", after: 90 }],
  };
  assert.deepEqual(callsProblems(spec), []);
  (guide.config.calls as { spot: string }[])[0].spot = "Nowhere";
  assert.match(callsProblems(spec).join(), /no spot Nowhere/);
});

test("a list made longer in a repair is named, a list of its own is not", () => {
  const game = { say: { value: ["One", "Two"] }, need: { value: 3 } };
  assert.match(
    lengthened(game, { ...game, say: { value: ["One", "Two", "Storm"] } })[0],
    /tune\.say has 3 values.*own 2/,
  );
  assert.deepEqual(
    lengthened(game, { ...game, say: { value: ["Uno", "Due", "Tre"] } }),
    [],
  );
  assert.deepEqual(
    lengthened(game, { ...game, gale: { value: ["Storm"] } } as typeof game),
    [],
  );
});
