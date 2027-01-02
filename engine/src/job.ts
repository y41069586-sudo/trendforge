import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { languageOf } from "./interview.ts";
import { Request } from "./pipeline.ts";
import { buildSentence } from "./sentence.ts";
import { deliver, type Cost } from "./deliver.ts";
import { anthropic, type Model } from "./llm.ts";
import { heard, roundOf, type Talk } from "./talk.ts";
import type { Bank } from "./meter.ts";
import type { Show } from "./vision.ts";
/** Says that a game is a draft and why. */
function draftNote(
  language: "de" | "en",
  look: string | undefined,
  flaws: string[] = [],
) {
  const de = language === "de";
  if (look === "unseen")
    return de
      ? "Das ist ein Entwurf. Er läuft, aber niemand hat ihn auf Bildern angeschaut."
      : "This is a draft. It runs, but nobody has looked at pictures of it.";
  if (!flaws.length)
    return de
      ? "Das ist ein Entwurf. Der Bau musste aufhören, bevor alles geprüft war."
      : "This is a draft. The build had to stop before everything was checked.";
  return (
    (de
      ? "Das ist ein Entwurf. Beim Anschauen ist noch aufgefallen: "
      : "This is a draft. What still stood out when looking at it: ") +
    flaws.slice(0, 4).join(" ")
  );
}
/** Nobody has to answer. After this time the engine decides itself. */
const minutes = 15;
let round = 0;
/** Shows something on the website and waits for what comes back, if anybody is there. */
const show: Show = (view) =>
  new Promise((done) => {
    const mine = ++round;
    const end = (input?: unknown) => {
      clearTimeout(late);
      process.off("message", listen);
      done(input);
    };
    const listen = (m: unknown) => {
      const { answer, to } = m as { answer?: unknown; to?: number };
      if (to === mine) end(answer ?? undefined);
    };
    const late = setTimeout(() => end(), minutes * 60_000).unref();
    process.on("message", listen);
    process.send?.({ talk: { ...view, round: mine, minutes } });
  });
const reply = async (talk: Talk): Promise<Talk> => {
  const input = await show(roundOf(talk, 0, minutes));
  return input === undefined ? talk : heard(talk, input);
};
/**
 * The books are kept by the website, and only the process above knows how to
 * reach it. Every request to a model waits here until it is allowed.
 */
let asked = 0;
const above = (what: "open" | "close", call: object) =>
  new Promise<{ ok: boolean; reason?: string }>((done) => {
    const mine = ++asked;
    const end = (said: { ok: boolean; reason?: string }) => {
      clearTimeout(late);
      process.off("message", listen);
      done(said);
    };
    const listen = (m: unknown) => {
      const { bank, ...said } = m as { bank?: number; ok: boolean };
      if (bank === mine) end(said);
    };
    const late = setTimeout(
      () => end({ ok: false, reason: "nobody answered" }),
      5 * 60_000,
      // A finished game must not wait for an answer that nobody needs any more.
    ).unref();
    process.on("message", listen);
    process.send!({ bank: { ...call, n: mine, what } });
  });
const bank: Bank = {
  open: (call) => above("open", call),
  close: (call) => above("close", call),
};
/** A script instead of a model, for trying the whole way without a bill. */
const modelFor = async (): Promise<Model> => {
  const script = process.env.RISEBRICK_SCRIPTED_MODEL;
  if (!script) return anthropic();
  const { default: make } = (await import(pathToFileURL(script).href)) as {
    default: () => Model;
  };
  const model = make();
  if (!model.fixture) throw Error("A script has to say that it is one");
  return model;
};
process.once("message", async (message) => {
  try {
    const {
      request: input,
      base,
      packed,
    } = message as {
      request: unknown;
      base?: string;
      /** File with the project of an earlier order, the prompt is a wish for it. */
      packed?: string;
    };
    const request = Request.parse(input);
    const options = {
      look: process.env.RISEBRICK_LOOK === "off" ? undefined : {},
      reply: process.send ? reply : undefined,
      onStage: (stage: string, progress?: number) =>
        process.send?.({ stage, progress }),
      onCost: (cost: Cost) => process.send?.({ cost }),
    };
    const model = request.budgetUsd > 0 ? await modelFor() : undefined;
    // With a model the developer makes the game. The planner of the engine
    // builds without one, or when somebody asks for the way with a blueprint.
    const { report, dir } =
      model && base && process.env.RISEBRICK_BUILDER !== "blueprint"
        ? await deliver(request, {
            ...options,
            show: process.send ? show : undefined,
            model,
            base,
            packed: packed && readFileSync(packed, "utf8"),
            bank: process.send ? bank : undefined,
          })
        : await buildSentence(request, { ...options, base, model });
    // What was chosen or left out, so the customer learns it with the game.
    const reference = join(dir, "reference.json");
    const notes = existsSync(reference)
      ? (JSON.parse(readFileSync(reference, "utf8")).choices ?? [])
      : [];
    const open = "open" in report ? report.open : [];
    process.send?.({
      status: report.status,
      build: report.id,
      file: report.place ?? undefined,
      pack: "pack" in report ? report.pack : undefined,
      studio: report.studio,
      checks: report.gates.map((g) => ({ gate: g.gate, ok: g.ok })),
      ready: report.ready,
      draft: report.status === "local-pass" && !report.ready,
      ...("acceptance" in report
        ? { acceptance: report.acceptance, evidence: report.evidence }
        : {}),
      ...(open.length ? { open: open.slice(0, 20) } : {}),
      // Whoever gets a game with a flaw learns it from us, not from players.
      notes: [
        ...notes,
        ...(report.status === "local-pass" && !report.ready
          ? [
              draftNote(
                languageOf(request.prompt),
                report.look,
                // Those have a list of their own.
                (report.flaws ?? []).filter((f) => !open.includes(f)),
              ),
            ]
          : []),
      ],
      // No plan covers the idea without a model. That is not a broken build.
      reason: report.issues.some((i) => i.text.includes("model access"))
        ? "needs_model"
        : "dry" in report && report.dry
          ? { money: "credits_used", stopped: "paused_by_us" }[report.dry]
          : undefined,
      cost: report.cost,
      // Why it ended, for the log of the machine. Never words of the customer.
      ...("state" in report
        ? { ended: { state: report.state, why: report.reason, turns: report.turns } }
        : {}),
    });
  } catch {
    process.send?.({ status: "failed" });
  } finally {
    process.disconnect();
  }
});
