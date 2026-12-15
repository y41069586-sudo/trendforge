import { z } from "zod";

export interface Model {
  name: string;
  reserve: (text: string) => { tokens: number; usd: number };
  complete: (
    text: string,
    signal: AbortSignal,
  ) => Promise<{ text: string; input: number; output: number; usd: number }>;
}

// No implicit network fallback. Prices are operator-supplied ceilings per million tokens.
export function anthropic(): Model {
  const {
    ANTHROPIC_API_KEY: key,
    RISEBRICK_MODEL: name,
    RISEBRICK_PAID: permission,
  } = process.env;
  if (!key || !name || permission !== "approved")
    throw Error("Paid model disabled");
  const inputPrice = z.coerce
    .number()
    .positive()
    .parse(process.env.RISEBRICK_INPUT_USD);
  const outputPrice = z.coerce
    .number()
    .positive()
    .parse(process.env.RISEBRICK_OUTPUT_USD);
  const maxOutput = 8192;
  const price = (input: number, output: number) =>
    (input * inputPrice + output * outputPrice) / 1e6;
  return {
    name,
    reserve(text) {
      // Conservative byte upper bound plus protocol overhead. No tools, caching, or images.
      const input = Buffer.byteLength(text) + 2048;
      if (input > 100000) throw Error("Context limit");
      return { tokens: input + maxOutput, usd: price(input, maxOutput) };
    },
    async complete(text, signal) {
      const res = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        signal,
        redirect: "error",
        headers: {
          "x-api-key": key,
          "anthropic-version": "2023-06-01",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          model: name,
          max_tokens: maxOutput,
          messages: [{ role: "user", content: text }],
        }),
      });
      if (!res.ok) throw Error("Model unavailable");
      const data = z
        .object({
          content: z.array(
            z.object({ type: z.literal("text"), text: z.string() }),
          ),
          usage: z.object({
            input_tokens: z.int().nonnegative(),
            output_tokens: z.int().nonnegative(),
          }),
        })
        .parse(await res.json());
      const { input_tokens: input, output_tokens: output } = data.usage;
      return {
        text: data.content.map((c) => c.text).join(""),
        input,
        output,
        usd: price(input, output),
      };
    },
  };
}
