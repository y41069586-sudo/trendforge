/**
 * The paid service played by the hand-written script (model.ts), so that the
 * whole way over the network can be tried without a bill: requests in the form
 * of the Messages API come in, streamed answers go out. What it says about the
 * store follows the public rules (src/prefix.ts). It is no proof of how the real
 * one behaves, and every number from here is made up.
 */
import { createServer } from "node:http";
import type { requestOf } from "../../src/llm.ts";
import { replay } from "../../src/prefix.ts";
import script from "./model.ts";

type Body = ReturnType<typeof requestOf>;
type Text = { type: string; text?: string };
/** Shared material stands in a block of its own on the way, the script wants it whole. */
function turnOf(body: Body): string {
  const [first, ...rest] = body.messages as {
    role: string;
    content: string | Text[];
  }[];
  let { content } = first;
  if (Array.isArray(content)) {
    const texts = content.flatMap((b) => (b.type === "text" ? [b.text!] : []));
    // Pictures with their names come behind it.
    const own = JSON.parse(
      texts.findLast((t) => t.startsWith('{"agent"'))!,
    ) as { agent: string; data: object };
    const all = JSON.parse(texts[0]) as { material?: object };
    content = JSON.stringify(
      all.material
        ? { agent: own.agent, data: { ...all.material, ...own.data } }
        : all,
    );
  }
  const system = body.system as string | Text[];
  return JSON.stringify({
    system: typeof system === "string" ? system : system[0].text,
    messages: [{ role: "user", content }, ...rest],
    tools: (body as { tools?: unknown[] }).tools ?? [],
  });
}
const perToken = 3.5;

export async function pretend() {
  const model = script();
  const sent: { body: Body; at: number; began: number }[] = [];
  const server = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c as Buffer);
    const body = JSON.parse(Buffer.concat(chunks).toString()) as Body;
    if (req.url?.endsWith("/count_tokens"))
      return res.end(
        JSON.stringify({
          input_tokens: Math.ceil(JSON.stringify(body).length / perToken),
        }),
      );
    const one = { body, at: Date.now(), began: Infinity };
    sent.push(one);
    let got;
    try {
      got = await model.complete(turnOf(body), AbortSignal.timeout(10_000));
    } catch (error) {
      // Like a request that the service does not understand.
      return res.writeHead(400, { "content-type": "application/json" }).end(
        JSON.stringify({
          type: "error",
          error: { type: "invalid_request_error", message: String(error) },
        }),
      );
    }
    one.began = Date.now();
    const seen = replay(sent, { perToken }).at(-1)!;
    res.writeHead(200, { "content-type": "text/event-stream" });
    const say = (type: string, more: object) =>
      res.write(
        `event: ${type}\ndata: ${JSON.stringify({ type, ...more })}\n\n`,
      );
    say("message_start", {
      message: {
        role: "assistant",
        content: [],
        usage: {
          input_tokens: seen.plain,
          cache_read_input_tokens: seen.read,
          cache_creation_input_tokens: seen.written,
          output_tokens: 1,
        },
      },
    });
    const blocks = (got.content ?? [
      { type: "text", text: got.text },
    ]) as Record<string, unknown>[];
    for (const [index, b] of blocks.entries()) {
      const tool = b.type === "tool_use";
      say("content_block_start", {
        index,
        content_block: tool ? { ...b, input: {} } : { type: "text", text: "" },
      });
      say("content_block_delta", {
        index,
        delta: tool
          ? { type: "input_json_delta", partial_json: JSON.stringify(b.input) }
          : { type: "text_delta", text: b.text },
      });
      say("content_block_stop", { index });
    }
    say("message_delta", {
      delta: { stop_reason: got.stop ?? "end_turn" },
      usage: {
        output_tokens: Math.ceil(JSON.stringify(blocks).length / perToken),
      },
    });
    say("message_stop", {});
    res.end();
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const { port } = server.address() as { port: number };
  return {
    url: `http://127.0.0.1:${port}`,
    stop() {
      server.closeAllConnections();
      server.close();
    },
  };
}
