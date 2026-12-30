/**
 * Talk about a finished game until it is right:
 *
 *   npm run change -- <folder> "Die Türme sollen höher sein" --desk
 *   npm run change -- <folder> "zurück"            needs no model, like "2", "ja", "Version 3"
 *   npm run change -- <folder>                     shows every version
 *   npm run change -- <folder> --approve           the core is good, nothing changes it any more
 *                                                  (a shut gate needs --anyway as well)
 *   npm run change -- <folder> --grow <build>      adds the build made on top of the approved core
 *   npm run change -- <folder> --list --desk       says the ten typical wishes of its wishes.json and judges the answers
 *   npm run change -- <folder> --look --desk       takes pictures, lets a critic judge them and mends what hurts (RISEBRICK_EYES=1)
 *   npm run change -- <folder> --bench --desk      the director works on it in small steps with pictures and measures
 *   npm run change -- <folder> --gate --desk       a core has to pass eight conditions, the director works on what fails (RISEBRICK_EYES=1)
 *   npm run change -- <folder> --play --desk       a stranger plays ten minutes of it, what bores them is changed
 *   npm run change -- <folder> --cover --desk      icon and thumbnail out of the running game (RISEBRICK_EYES=1)
 *   npm run change -- <folder> --place             builds the current version as .rbxlx
 *
 * The folder is that of a build with its spec.json. Builds go to --out, never
 * into the game folder. With --desk an assistant answers through files
 * (npm run desk -- next <out> [answer.json]), --paid uses the approved model.
 */
import { appendFileSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
  answerWish,
  describeGame,
  openGame,
  type Tools,
  saveGame,
  specOf,
} from "../src/changes.ts";
import type { Blueprint } from "../src/blueprint.ts";
import { approveCore, growGame, read, sheetOf } from "../src/core.ts";
import { pageOf } from "../src/stylesheet.ts";
import { slugify } from "../src/build.ts";
import { openEyes, photograph } from "../src/eyes.ts";
import { playerView } from "../src/player-view.ts";
import { gatherBar } from "../src/bar.ts";
import { makeCover } from "../src/cover.ts";
import { goThrough, type Passed, tellGate } from "../src/gate.ts";
import type { Concept } from "../src/concept.ts";
import {
  benchGame,
  gateGame,
  ideaIn,
  improveGame,
  playGame,
} from "../src/improve.ts";
import { tryGame } from "../src/invent.ts";
import { anthropic } from "../src/llm.ts";
import { meter } from "../src/meter.ts";
import type { GameSpec } from "../src/spec.ts";
import { playTen } from "../src/stranger.ts";
import { judge, Wish } from "../src/wishes.ts";
import { z } from "zod";
import { desk } from "./desk.ts";

const { values: v, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    desk: { type: "boolean" },
    paid: { type: "boolean" },
    "budget-usd": { type: "string" },
    out: { type: "string" },
    approve: { type: "boolean" },
    anyway: { type: "boolean" },
    grow: { type: "string" },
    place: { type: "boolean" },
    list: { type: "boolean" },
    look: { type: "boolean" },
    bench: { type: "boolean" },
    gate: { type: "boolean" },
    rounds: { type: "string" },
    cover: { type: "boolean" },
    play: { type: "boolean" },
  },
});
const root = fileURLToPath(new URL("..", import.meta.url));

async function main([target, words]: string[]) {
  if (!target) throw Error('npm run change -- <Ordner> "<Wunsch>" --desk');
  const folder = resolve(target);
  const game = openGame(folder);
  const out = resolve(
    v.out ?? join(root, "out", "changes", slugify(game.title)),
  );
  /** Every build gets its own folder, so before and after can be compared. */
  const dirOf = (name: string) => join(out, `${name}-${Date.now()}`);
  const built = (spec: GameSpec, name: string) => {
    const dir = dirOf(name);
    mkdirSync(dir, { recursive: true });
    return { dir, ...tryGame(() => spec, dir) };
  };
  if (v.approve) {
    // A shut gate is no matter of taste. A person may still decide it, by name.
    const gate = read(folder, "gate.json") as { open?: boolean } | undefined;
    if (gate?.open === false && !v.anyway)
      throw Error(
        "Das Tor ist noch zu (siehe gate.md). Erst beheben, oder bewusst freigeben: --approve --anyway",
      );
    saveGame(
      folder,
      approveCore(
        game,
        specOf(folder, game),
        read(folder, "blueprint.json") as Blueprint | undefined,
      ),
    );
    return console.log(
      "Der Kern ist freigegeben. Der Ausbau lässt ihn, wie er ist.",
    );
  }
  if (v.grow) {
    saveGame(folder, growGame(folder, game, resolve(v.grow)));
    return console.log(describeGame(openGame(folder)));
  }
  if (v.place) {
    const { findings, dir } = built(specOf(folder, game), `v${game.current}`);
    if (findings.length) throw Error(findings.join("\n"));
    return console.log(dir);
  }
  if (
    !words &&
    !v.list &&
    !v.look &&
    !v.bench &&
    !v.gate &&
    !v.cover &&
    !v.play
  )
    return console.log(describeGame(game));

  mkdirSync(out, { recursive: true });
  const note = (entry: string) => {
    appendFileSync(join(out, "events.log"), entry + "\n");
    console.log(entry);
  };
  let counter: ReturnType<typeof meter> | undefined;
  const talk = () => {
    if (counter) return counter;
    if (!v.paid && !v.desk)
      throw Error(
        "Dafür braucht es ein Modell. Mit --desk beantwortet ein Assistent die Fragen über Dateien, mit --paid ein bezahltes Modell nach Freigabe.",
      );
    const dir = dirOf("talk");
    mkdirSync(dir);
    return (counter = meter(
      v.paid ? anthropic() : desk(join(out, "questions"), note),
      {
        dir,
        skills: join(root, "skills"),
        budgetUsd: Number(v["budget-usd"] ?? 0),
        maxTokens: 1_000_000,
        minutes: v.desk ? 360 : 30,
        onAsk: (agent) => note("stage " + agent),
      },
    ));
  };
  const tools: Tools = {
    ask: (role, data) => talk().ask(role, data),
    build: (candidate, name) => {
      note("stage checks");
      const trial = built(candidate, `v${name}`);
      places.set(JSON.stringify(candidate), trial.dir);
      for (const f of trial.findings) note("  " + f.slice(0, 200));
      return trial;
    },
  };
  const places = new Map<string, string>();
  if (v.play) {
    const {
      game: after,
      quiet,
      open,
    } = await playGame(
      folder,
      game,
      {
        ...tools,
        visit: (spec) => {
          note("stage stranger");
          const dir =
            places.get(JSON.stringify(spec)) ??
            built(spec, `v${game.current}`).dir;
          return playTen(join(dir, "game.rbxlx"), spec);
        },
      },
      (going) => saveGame(folder, going),
    );
    note(
      "Längste Zeit ohne etwas Neues: " +
        quiet.map((s) => `${Math.round(s)} s`).join(", dann "),
    );
    if (open.length) note("Noch offen:\n" + open.join("\n"));
    return note(`END version ${after.current}`);
  }
  if (v.bench) {
    if (!(await openEyes()))
      throw Error("Zum Anschauen braucht es bpy und Playwright.");
    const dir = dirOf("bench");
    const { sheet: page } = sheetOf(folder);
    const {
      game: after,
      diary,
      findings,
    } = await benchGame(folder, game, {
      ...tools,
      dir,
      ...(page ? { sheet: pageOf(page) } : {}),
      ...(v.rounds ? { rounds: Number(v.rounds) } : {}),
      ...(words ? { wanted: [words] } : {}),
    });
    saveGame(folder, after);
    note(`${diary.length} Runden, Bautagebuch: ${join(dir, "diary.md")}`);
    if (findings.length)
      note("Nicht übernommen, weil es kaputtging:\n" + findings.join("\n"));
    return note(`END version ${after.current}`);
  }
  if (v.gate) {
    if (!(await openEyes()))
      throw Error("Zum Anschauen braucht es bpy und Playwright.");
    const concept = read(folder, "concept.json") as Concept | undefined;
    if (!concept)
      throw Error("Ohne concept.json weiß niemand, was versprochen war.");
    const dir = dirOf("gate");
    const { sheet: page } = sheetOf(folder);
    const b = read(folder, "blueprint.json") as Blueprint | undefined;
    const bar = await gatherBar(
      [...game.said, specOf(folder, game).meta.pitch].join("\n"),
      join(out, "vorbilder"),
    ).catch(() => undefined);
    if (!bar?.hits.length) note("Keine Bilder echter Spiele zum Vergleichen");
    const report = (all: Passed[]) => {
      writeFileSync(
        join(folder, "gate.json"),
        JSON.stringify({ open: all.at(-1)!.open, rounds: all }, null, 1) + "\n",
      );
      writeFileSync(join(folder, "gate.md"), tellGate(all, true) + "\n");
    };
    const {
      game: after,
      all,
      findings,
    } = await gateGame(
      folder,
      game,
      {
        ...tools,
        dir: join(dir, "bench"),
        ...(page ? { sheet: pageOf(page) } : {}),
        ...(v.rounds ? { rounds: Number(v.rounds) } : {}),
        pass: (spec, round) =>
          goThrough(
            {
              concept,
              bar,
              dir,
              ask: tools.ask,
              local: async (stage, fn) => (note("stage " + stage), fn()),
              save: (file, data) =>
                writeFileSync(join(dir, file), JSON.stringify(data, null, 1)),
            },
            {
              place: join(
                places.get(JSON.stringify(spec)) ??
                  built(spec, `v${round}`).dir,
                "game.rbxlx",
              ),
              spec,
              scenario: b?.missing.find((m) => m.serves.includes("core"))
                ?.scenarios[0],
            },
            round,
          ),
      },
      (going, all) => {
        saveGame(folder, going);
        report(all);
      },
      ((read(folder, "gate.json") as { rounds?: Passed[] } | undefined)
        ?.rounds ?? []) as Passed[],
    );
    note(tellGate(all, true));
    if (findings.length)
      note("Nicht übernommen, weil es kaputtging:\n" + findings.join("\n"));
    return note(`END version ${after.current}`);
  }
  if (v.look || v.cover) {
    if (!(await openEyes()))
      throw Error(
        "Zum Anschauen braucht es bpy und Playwright, dann RISEBRICK_EYES=1 setzen.",
      );
    const bar = await gatherBar(
      // The first words may not say what is played, the pitch does.
      [...game.said, specOf(folder, game).meta.pitch].join("\n"),
      join(out, "vorbilder"),
    ).catch(() => undefined);
    const shoot = async (spec: GameSpec, name: string) => {
      note("stage pictures " + name);
      const dir = places.get(JSON.stringify(spec)) ?? built(spec, name).dir;
      return photograph(
        join(dir, "game.rbxlx"),
        spec,
        join(out, "bilder", name),
      );
    };
    if (v.cover) {
      const spec = specOf(folder, game);
      const made = await makeCover({
        ask: (role, data) => talk().ask(role, data),
        idea: ideaIn(folder, spec),
        spec,
        pictures: await shoot(spec, `v${game.current}`),
        hits: bar?.hits,
        dir: join(out, "titelbild"),
      });
      note(made.icon);
      note(made.thumbnail);
      return note("END cover");
    }
    const {
      game: after,
      rounds,
      open,
    } = await improveGame(folder, game, { ...tools, bar, shoot }, (going) =>
      saveGame(folder, going),
    );
    for (const r of rounds)
      note(
        `Version ${r.version}: ${r.critique.findings.length} Befunde${r.critique.better ? `, besser ist ${r.critique.better === "now" ? "diese" : "die vorherige"}` : ""}`,
      );
    if (open.length) note("Noch offen:\n" + open.join("\n"));
    return note(`END version ${after.current}`);
  }
  if (v.list) {
    // Judged in one go and never saved: this measures the model, not the game.
    const wishes = z
      .object({ wishes: z.array(Wish) })
      .parse(read(folder, "wishes.json")).wishes;
    let going = game;
    let right = 0;
    for (const wish of wishes) {
      const before = specOf(folder, going);
      let wrong: string[];
      try {
        const r = await answerWish(folder, going, wish.said, tools);
        const kept = r.game.kept.length - going.kept.length;
        wrong = judge(wish, { kind: r.kind!, kept }, before, r.spec ?? before);
        going = r.game;
      } catch (error) {
        wrong = [`${wish.id}: ${(error as Error).message}`];
      }
      if (!wrong.length) right++;
      note(
        `${wrong.length ? "✗" : "✓"} ${wish.said}${wrong.map((w) => "\n    " + w).join("")}`,
      );
    }
    return note(`END ${right} of ${wishes.length}`);
  }
  try {
    const {
      game: after,
      say,
      spec,
    } = await answerWish(folder, game, words, tools);
    saveGame(folder, after);
    console.log("\n" + say);
    const made = after.versions.find((x) => x.n === after.current)!;
    if (spec && made.picture && (await openEyes())) {
      const old = specOf(folder, after, made.from);
      const sides = [
        ["vorher", old, built(old, `v${made.from}`).dir],
        ["nachher", spec, places.get(JSON.stringify(spec))!],
      ] as const;
      for (const [name, plan, dir] of sides) {
        const place = join(dir, "game.rbxlx");
        if (!existsSync(place)) continue;
        for (const p of await photograph(
          place,
          plan,
          join(out, "bilder", `v${made.n}-${name}`),
          [made.picture],
        ))
          note(`${name}: ${p.file}`);
      }
    }
    if (spec?.world && places.has(JSON.stringify(spec)) && (await openEyes())) {
      const view = await playerView(places.get(JSON.stringify(spec))!, spec);
      note(view.says.de + (view.picture ? "\nBild: " + view.picture : ""));
    }
    note(`END version ${after.current}`);
  } catch (error) {
    note("END failed: " + (error as Error).message);
    throw error;
  }
}
try {
  await main(positionals);
} catch (error) {
  console.error((error as Error).message);
  process.exitCode = 1;
}
