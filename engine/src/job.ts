import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { generate, Request } from "./pipeline.ts";
import { anthropic } from "./llm.ts";
process.once("message", async (message) => {
  try {
    const { request: input, base } = message as {
      request: unknown;
      base?: string;
    };
    const request = Request.parse(input);
    const { report, dir } = await generate(request, {
      base,
      look: process.env.RISEBRICK_LOOK === "off" ? undefined : {},
      model: request.budgetUsd > 0 ? anthropic() : undefined,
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
      notes,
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
