/**
 * Two questions a player answers without thinking: is this place alive when I do
 * nothing, and is it another one when I come back? Both are measured in the
 * finished game (scripts/alive.luau and the visits of the test player), on the
 * rebuilt server and not in Roblox.
 *
 * Held against the games kept so far: the owner liked one in which hardly
 * anything moves by itself, and a game of building shows the same things in the
 * same order on purpose. So both are told, and only a promise that was not kept
 * is a finding: a concept that says what is dealt anew has to show it.
 */
import { spawn } from "node:child_process";
import { z } from "zod";
import { ENGINE_DIR } from "./gates.ts";
import type { Visit } from "./stranger.ts";

const list = <T extends z.ZodType>(row: T) =>
  z.array(row).or(z.record(z.string(), z.never()).transform(() => []));
export const Alive = z.object({
  seed: z.number(),
  /** What can be done from the place where one arrives. */
  doable: list(z.string()),
  /** What can be read out in the world. */
  words: list(z.string()),
  colour: z.object({ strong: z.number(), light: z.number(), hues: z.number() }),
  parts: z.number(),
  /** Things that moved within twelve seconds and within a minute of standing still. */
  moving: z.number(),
  moved: z.number(),
  movers: list(z.string()),
  /** What the server told the player meanwhile. */
  happened: list(z.object({ topic: z.string(), n: z.number() })),
  stats: list(z.string()),
  above: z.number(),
  server: list(z.string()),
});
export type Alive = z.infer<typeof Alive>;

function standing(place: string, seed: number) {
  return new Promise<Alive>((done, failed) => {
    const run = spawn(
      "lune",
      ["run", "scripts/alive.luau", place, String(seed)],
      {
        cwd: ENGINE_DIR,
        timeout: 900_000,
        killSignal: "SIGKILL",
      },
    );
    let out = "",
      err = "";
    run.stdout.on("data", (d) => (out += d));
    run.stderr.on("data", (d) => (err += d));
    run.on("error", failed);
    run.on("close", () => {
      const mark = "RISEBRICK_ALIVE ";
      const line = out.split("\n").find((l) => l.startsWith(mark));
      if (!line)
        return failed(Error((err || out || "It took too long").slice(0, 900)));
      done(Alive.parse(JSON.parse(line.slice(mark.length))));
    });
  });
}
/** Share of the map that is another one on the next server. */
export function otherMap(a: Alive, b: Alive): number {
  const [one, two] = [new Set(a.server), new Set(b.server)];
  const all = new Set([...one, ...two]);
  const differ = [...all].filter((p) => one.has(p) !== two.has(p)).length;
  return all.size ? differ / all.size : 0;
}
export type Life = Omit<Alive, "server" | "seed"> & { other: number };
export async function lifeOf(place: string): Promise<Life> {
  const [a, b] = await Promise.all([standing(place, 1), standing(place, 2)]);
  const { server: _, seed: __, ...rest } = a;
  return { ...rest, other: Math.round(otherMap(a, b) * 1000) / 1000 };
}

export const again = {
  /** Above this the second visit has the order of the first one. */
  order: 0.9,
  /** So little that was not there before is luck. */
  fresh: 1,
  /** Fewer things say nothing. */
  least: 12,
};
/** How much alike two lists are in what they hold and in its order, 0 to 1. */
function alike(a: string[], b: string[]): number {
  let row = Array<number>(b.length + 1).fill(0);
  for (const x of a) {
    const next = [0];
    b.forEach((y, i) =>
      next.push(x === y ? row[i] + 1 : Math.max(row[i + 1], next[i])),
    );
    row = next;
  }
  return (2 * row[b.length]) / Math.max(1, a.length + b.length);
}
export type Second = {
  /** What one met on the second visit and not on the first one. */
  fresh: string[];
  /** 1: everything new comes in the same order again. */
  order: number;
  film: boolean;
};
/**
 * What a second visit brings that the first one did not. The test players decide
 * differently each time, numbers do not count as something new.
 */
export function secondVisit(visits: Visit[]): Second | undefined {
  const [a, b] = visits.map((v) => [
    ...new Set(v.news.map((n) => n.what.replace(/\d[\d.,:]*/g, "#").trim())),
  ]);
  if (!a || !b || Math.min(a.length, b.length) < again.least) return undefined;
  const fresh = b.filter((x) => !a.includes(x));
  const order = Math.round(alike(a, b) * 100) / 100;
  return {
    fresh,
    order,
    film: fresh.length <= again.fresh && order >= again.order,
  };
}

/** What a designer should know before they decide. Facts, no demands. */
export function tellLife(l: Life, second?: Second): string {
  const n = (list: string[], most = 6) =>
    list.length
      ? `${list.length} (${list.slice(0, most).join(", ")})`
      : "nothing";
  return [
    `Somebody arrived and stood still for a minute. Things that moved by themselves: ${l.moving} in the first twelve seconds, ${l.moved} in the minute${l.movers.length ? `, among them ${[...new Set(l.movers)].slice(0, 6).join(", ")}` : ""}.`,
    `To do from there: ${n(l.doable)}. To read in the world: ${n(l.words)}.`,
    l.other < 0.005
      ? "The next server has the same map down to the last part."
      : `On the next server ${Math.round(l.other * 100)} percent of the map is another one.`,
    ...(second
      ? [
          second.fresh.length
            ? `On a second visit of five minutes they met ${second.fresh.length} things they had not met before: ${second.fresh.slice(0, 5).join(", ")}.`
            : "On a second visit of five minutes they met nothing they had not met before.",
        ]
      : []),
    l.stats.length || l.above
      ? "Others can see how far somebody is."
      : "Others see nothing of what somebody has or did.",
    "None of this is right or wrong by itself. A quiet place may be quiet on purpose, then it has to feel meant.",
  ].join(" ");
}
