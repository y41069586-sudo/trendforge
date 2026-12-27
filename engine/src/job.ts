import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { languageOf } from "./interview.ts";
import { Request } from "./pipeline.ts";
import { buildSentence } from "./sentence.ts";
import { anthropic } from "./llm.ts";
import { heard, roundOf, type Talk } from "./talk.ts";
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
/** Shows one round of questions on the website and waits for what comes back. */
const reply = (talk: Talk) =>
  new Promise<Talk>((done) => {
    const mine = ++round;
    const end = (input?: unknown) => {
      clearTimeout(late);
      process.off("message", listen);
      done(input === undefined ? talk : heard(talk, input));
    };
    const listen = (m: unknown) => {
      const { answer, to } = m as { answer?: unknown; to?: number };
      if (to === mine) end(answer ?? undefined);
    };
    const late = setTimeout(end, minutes * 60_000);
    process.on("message", listen);
    process.send?.({ talk: roundOf(talk, mine, minutes) });
  });
process.once("message", async (message) => {
  try {
    const { request: input, base } = message as {
      request: unknown;
      base?: string;
    };
    const request = Request.parse(input);
    const { report, dir } = await buildSentence(request, {
      base,
      look: process.env.RISEBRICK_LOOK === "off" ? undefined : {},
      model: request.budgetUsd > 0 ? anthropic() : undefined,
      reply: process.send ? reply : undefined,
      onStage: (stage) => process.send?.({ stage }),
      onCost: (cost) => process.send?.({ cost }),
    });
    // What was chosen or left out, so the customer learns it with the game.
    const reference = join(dir, "reference.json");
    const notes = existsSync(reference)
      ? (JSON.parse(readFileSync(reference, "utf8")).choices ?? [])
      : [];
    process.send?.({
      status: report.status,
      build: report.id,
      file: report.place ?? undefined,
      studio: report.studio,
      checks: report.gates.map((g) => ({ gate: g.gate, ok: g.ok })),
      ready: report.ready,
      // Whoever gets a game with a flaw learns it from us, not from players.
      notes: [
        ...notes,
        ...(report.status === "local-pass" && !report.ready
          ? [draftNote(languageOf(request.prompt), report.look, report.flaws)]
          : []),
      ],
      // No plan covers the idea without a model. That is not a broken build.
      reason: report.issues.some((i) => i.text.includes("model access"))
        ? "needs_model"
        : undefined,
      cost: report.cost,
    });
  } catch {
    process.send?.({ status: "failed" });
  } finally {
    process.disconnect();
  }
});
