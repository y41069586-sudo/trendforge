// The way of a customer's order through the real worker and the real job, with a
// script in place of the model and a small server in place of the website.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { remote } from "./remote.ts";

type Order = { id: string; prompt: string; change?: boolean; project?: string };
type Finish = {
  ok: boolean;
  usd: number;
  error?: string;
  report: { checks: { gate: string; ok: boolean }[]; notes: string[] };
};
async function website(orders: Order[]) {
  const stored = new Map<string, string>();
  const done: Finish[] = [];
  const stages: [string, number][] = [];
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const text = Buffer.concat(chunks).toString();
    const say = (v: unknown) => res.end(JSON.stringify(v));
    const url = req.url!;
    if (url.startsWith("/files/")) {
      if (req.method === "PUT") stored.set(url, text);
      else if (!stored.has(url)) res.statusCode = 404;
      return res.end(stored.get(url));
    }
    const body = JSON.parse(text);
    if (url.endsWith("/claim")) return say({ job: orders.shift() ?? null });
    if (url.endsWith("/report")) {
      stages.push([body.stage, body.progress]);
      return say({ go: true });
    }
    if (url.endsWith("/upload")) {
      const to = `http://127.0.0.1:${port}/files/${body.id}/`;
      return say({
        url: to + "game.rbxlx",
        ...(body.project ? { project: to + "project.json" } : {}),
      });
    }
    done.push(body);
    say({ done: true });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as AddressInfo;
  return {
    site: `http://127.0.0.1:${port}`,
    stored,
    done,
    stages,
    close: () => server.close(),
  };
}
const skip = !process.env.RISEBRICK_TYPES && "types of Roblox missing";
const engine = (site: string, directory: string, heartbeat = 100) =>
  remote({
    site,
    token: "x".repeat(40),
    name: "w-test",
    directory,
    usd: 1,
    heartbeat,
  });

test(
  "an order becomes a game with a project, and a wish goes on with it",
  { skip },
  async (t) => {
    process.env.RISEBRICK_LOOK = "off";
    process.env.RISEBRICK_SCRIPTED_MODEL = fileURLToPath(
      new URL("../fixtures/developer/model.ts", import.meta.url),
    );
    const eyes = process.env.RISEBRICK_EYES;
    process.env.RISEBRICK_EYES = "0";
    t.after(() => {
      delete process.env.RISEBRICK_LOOK;
      delete process.env.RISEBRICK_SCRIPTED_MODEL;
      if (eyes === undefined) delete process.env.RISEBRICK_EYES;
      else process.env.RISEBRICK_EYES = eyes;
    });
    const orders: Order[] = [
      {
        id: "one",
        prompt:
          "A creature that detects players through vibrations transmitted through connected metal surfaces",
      },
    ];
    const web = await website(orders);
    t.after(web.close);
    const directory = join(mkdtempSync(join(tmpdir(), "deliver-")), "jobs");

    // The machine goes down while the game is written.
    const first = engine(web.site, directory);
    const down = first.step();
    const book = join(directory, "one/project/book.json");
    while (
      !existsSync(book) ||
      JSON.parse(readFileSync(book, "utf8")).turns < 1
    )
      await new Promise((r) => setTimeout(r, 50));
    first.stop();
    await down;
    assert.equal(web.done.length, 0);
    assert.ok(existsSync(book), "the project waits for the restart");

    // The lease ran out, the same order comes again.
    orders.push({ id: "one", prompt: "A creature that feels steps" });
    const second = engine(web.site, directory);
    await second.step();
    const [game] = web.done;
    assert.equal(game.ok, true, JSON.stringify(game));
    // Reviewer and three turns, one of them paid before the machine went down.
    assert.ok(game.usd >= 0.02, String(game.usd));
    assert.ok(game.report.checks.some((c) => c.gate === "scenario" && c.ok));
    // Nobody saw it here, and the customer reads that.
    assert.match(game.report.notes[0], /nobody has looked at pictures/);
    assert.match(web.stored.get("/files/one/game.rbxlx")!, /Listener/);
    assert.ok(web.stages.some(([s, p]) => s === "check" && p > 0));
    assert.deepEqual(readdirSync(directory), [], "nothing stays here");
    const packed = JSON.parse(web.stored.get("/files/one/project.json")!);
    assert.match(packed.book.vision, /hall of metal/);
    // The idea came before the first file, and all of it was seen in the game.
    assert.match(packed.book.direction.idea, /blind thing feels every step/);
    assert.deepEqual(
      packed.book.parts.map((p: { state: string }) => p.state),
      Array(6).fill("there"),
    );
    assert.ok(web.stages.some(([s]) => s === "ideas"));
    assert.match(web.stored.get("/files/one/game.rbxlx")!, /It Feels Steps/);
    assert.doesNotMatch(JSON.stringify(packed), new RegExp(directory));

    // Weeks later the customer wants something else about it.
    orders.push(
      {
        id: "two",
        prompt: "Make the creature faster",
        change: true,
        project: web.site + "/files/one/project.json",
      },
      // The project of this one was lost.
      {
        id: "three",
        prompt: "Make the creature faster",
        change: true,
        project: web.site + "/files/gone/project.json",
      },
    );
    await second.step();
    assert.equal(web.done[1].ok, true, JSON.stringify(web.done[1]));
    const next = JSON.parse(web.stored.get("/files/two/project.json")!);
    assert.deepEqual(next.book.wishes, ["Make the creature faster"]);
    assert.equal(next.book.criteria.length, 2);
    assert.ok(next.book.versions[0].n > packed.book.versions[0].n);
    assert.match(web.stored.get("/files/two/game.rbxlx")!, /speed[^\n]{0,8}18/);
    await second.step();
    assert.match(web.done[2].report.notes.at(-1)!, /built anew, not changed/);
  },
);
