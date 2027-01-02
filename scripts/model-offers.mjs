// Read-only model discovery and official prices, shared by the worker and benchmark.
import { heads } from "../engine/src/llm.ts";
import { pricesFrom } from "../engine/src/routing.ts";

export async function offers(key) {
  const get = async (url, headers) => {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(30_000) });
    if (!res.ok) throw Error(`${new URL(url).host} answered ${res.status}`);
    return res;
  };
  const [models, page] = await Promise.all([
    get("https://api.anthropic.com/v1/models?limit=100", heads(key)).then((r) => r.json()),
    get("https://platform.claude.com/docs/en/about-claude/pricing.md").then((r) => r.text()),
  ]);
  return { offered: models.data.map((m) => m.id), prices: pricesFrom(page) };
}
