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
import type { Acceptance } from "./acceptance.ts";
import type { Round } from "./interview.ts";
import { Project } from "./project.ts";
import { remote } from "./remote.ts";

type Order = {
  id: string;
  budget?: number;
  prompt: string;
  change?: boolean;
  project?: string;
};
type Finish = {
  ok: boolean;
  resumable?: boolean;
  usd: number;
  error?: string;
  report: {
    checks: { gate: string; ok: boolean }[];
    notes: string[];
    open?: string[];
    acceptance?: Acceptance;
    evidence?: Record<string, string>;
  };
};
async function website(orders: Order[]) {
  const stored = new Map<string, string>();
  const done: Finish[] = [];
  const stages: [string, number][] = [];
  const asked: Round[] = [];
  // The books of the website: what was allowed and what came of it.
  const calls = new Map<
    string,
    { build: string; status: string; usd: number }
  >();
  const purse = { left: Infinity };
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
    if (url.endsWith("/open")) {
      if (purse.left-- <= 0) return say({ ok: false, reason: "job_limit" });
      calls.set(body.call, { build: body.id, status: "open", usd: 0 });
      return say({ ok: true });
    }
    if (url.endsWith("/close")) {
      const usd = (body.usage?.cost_micro ?? 0) / 1e6;
      calls.set(body.call, { build: body.id, status: body.status, usd });
      return say({ ok: true });
    }
    if (url.endsWith("/report")) {
      stages.push([body.stage, body.progress]);
      const round = asked.at(-1);
      // The customer reads what it becomes and agrees to the one open point.
      return say({
        go: true,
        ...(body.waiting && round
          ? { answer: { answers: {}, points: { bell: "yes" } } }
          : {}),
      });
    }
    if (url.endsWith("/ask")) {
      asked.push(body.talk);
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
    asked,
    calls,
    purse,
    close: () => server.close(),
  };
}
/** What the customer agreed to, in millionths of a dollar. */
const budget = 1_000_000;
const skip = !process.env.RISEBRICK_TYPES && "types of Roblox missing";
const engine = (site: string, directory: string, heartbeat = 100) =>
  remote({
    site,
    token: "x".repeat(40),
    name: "w-test",
    directory,
    usd: 1,
    heartbeat,
    listen: 50,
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
        budget,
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
    orders.push({ id: "one", budget, prompt: "A creature that feels steps" });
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
      Array(12).fill("there"),
    );
    assert.ok(web.stages.some(([s]) => s === "ideas"));
    // They said enough, so nobody asked them anything, but they read what it
    // becomes, with what we decided marked as ours.
    assert.equal(web.asked.length, 1);
    assert.deepEqual(web.asked[0].questions, []);
    assert.equal(web.asked[0].points![0].id, "bell");
    const { items, approved } = packed.book.customer;
    assert.equal(approved, "seen");
    assert.deepEqual(
      items.map((i: { id: string; from: string }) => [i.id, i.from]),
      [
        ["wish-1", "said"],
        ["bell", "confirmed"],
      ],
    );
    // Nobody learns from the game of a customer, and they do not pay for it.
    assert.ok(packed.book.met.length > 0);
    assert.equal(packed.book.learnedAt, undefined);
    // The way was thought through and walked, what was overlooked has an answer.
    assert.deepEqual(Object.keys(packed.book.walked).length, 4);
    assert.equal(packed.book.overlooked[0].state, "left");
    const { customer, quality, technical } = game.report.acceptance!;
    // What nobody could tell stays said, also when the answer was yes.
    assert.match(quality.unseen!.join(), /ears: Nobody has listened/);
    assert.deepEqual(
      [customer.ok, quality.ok, technical.ok],
      [true, true, true],
    );
    assert.match(game.report.evidence!.decisions, /script written by hand/);
    assert.equal(game.report.evidence!.studio, "never");
    assert.match(web.stored.get("/files/one/game.rbxlx")!, /It Feels Steps/);
    assert.doesNotMatch(JSON.stringify(packed), new RegExp(directory));

    // Weeks later the customer wants something else about it.
    orders.push(
      {
        id: "two",
        budget,
        prompt: "Make the creature faster",
        change: true,
        project: web.site + "/files/one/project.json",
      },
      // The project of this one was lost.
      {
        id: "three",
        budget,
        prompt: "Make the creature faster",
        change: true,
        project: web.site + "/files/gone/project.json",
      },
    );
    await second.step();
    assert.equal(web.done[1].ok, true, JSON.stringify(web.done[1]));
    const next = JSON.parse(web.stored.get("/files/two/project.json")!);
    assert.deepEqual(next.book.wishes, ["Make the creature faster"]);
    assert.deepEqual(
      next.book.criteria.map((c: { id: string }) => c.id),
      ["c-wish-1", "c-bell", "feels", "faster"],
    );
    assert.equal(next.book.customer.words.at(-1), "Make the creature faster");
    assert.ok(next.book.versions[0].n > packed.book.versions[0].n);
    assert.match(web.stored.get("/files/two/game.rbxlx")!, /speed[^\n]{0,8}18/);
    await second.step();
    assert.match(web.done[2].report.notes.at(-1)!, /built anew, not changed/);

    // Every request was allowed first and has its bill, and both sides agree.
    for (const [i, id] of ["one", "two"].entries()) {
      const mine = [...web.calls.values()].filter((c) => c.build === id);
      assert.ok(mine.length > 1);
      assert.ok(
        mine.filter((c) => c.status !== "settled").length <=
          Number(id === "one"),
        "only the one that was on its way when the machine went down is open",
      );
      const sum = mine.reduce((n, c) => n + c.usd, 0);
      assert.ok(sum > 0 && Math.abs(sum - web.done[i].usd) < 1e-9);
    }
    // The credits are used up before there is a game. The work is kept, and the
    // next order goes on with it.
    web.purse.left = 3;
    orders.push({ id: "four", budget, prompt: "A creature that feels steps" });
    await second.step();
    const poor = web.done[3];
    assert.deepEqual(
      [poor.ok, poor.resumable, poor.error],
      [false, true, "credits_used"],
    );
    // What was wished for and is not there yet is named, not lost.
    assert.ok(poor.report.open?.length);
    assert.equal(web.done[0].report.open, undefined);
    assert.ok(web.stored.has("/files/four/project.json"));
    assert.ok(!web.stored.has("/files/four/game.rbxlx"));
    // Going on is no new wish, and nothing that was promised is dropped.
    const half = web.stored.get("/files/four/project.json")!;
    const on = Project.unpack(
      join(directory, "on"),
      half,
      "A creature that feels steps",
    );
    const owed = JSON.parse(half).book;
    assert.deepEqual(on.book.wishes, []);
    assert.deepEqual(on.book.customer?.words, owed.customer?.words);
    assert.deepEqual(on.book.parts, owed.parts);
    // An order nobody has agreed to pay for never asks for a model.
    const before = web.calls.size;
    web.purse.left = Infinity;
    orders.push({ id: "five", prompt: "A creature that feels steps" });
    await second.step();
    assert.equal(web.calls.size, before);
    assert.equal(web.done[4].usd, 0);
  },
);
