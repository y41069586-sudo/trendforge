import { generate, Request } from "./pipeline.ts";
import { anthropic } from "./llm.ts";
process.once("message", async (message) => {
  try {
    const request = Request.parse(message);
    const { report } = await generate(request, {
      model: request.budgetUsd > 0 ? anthropic() : undefined,
      onStage: (stage) => process.send?.({ stage }),
      onCost: (cost) => process.send?.({ cost }),
    });
    process.send?.({
      status: report.status,
      build: report.id,
      studio: report.studio,
      checks: report.gates.map((g) => ({ gate: g.gate, ok: g.ok })),
      cost: report.cost,
    });
  } catch {
    process.send?.({ status: "failed" });
  } finally {
    process.disconnect();
  }
});
