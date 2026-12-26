import type { Model, Turn, Block } from "./llm.ts";
import type { GameSpec } from "./spec.ts";
import type { Role } from "./agents.ts";

// Recorded role outputs with synthetic token counts. Never used by the network adapter.
export function fixture(spec: GameSpec): Model {
  const {
    meta,
    design,
    systems,
    tests,
    story,
    multiplayer,
    monetization,
    world,
    custom,
    assets,
    scenarios,
  } = spec;
  const answers = {
    designer: { meta, design },
    architect: {
      systems,
      tests,
      story,
      multiplayer,
      monetization,
      mechanics: [],
    },
    "level-builder": { world },
    programmer: { systems, custom, ...(scenarios ? { scenarios } : {}) },
    "asset-curator": { assets },
  };
  const tasks: Record<Role, [string, unknown][]> = {
    designer: [["search_skills", { query: meta.theme }]],
    architect: [
      ["search_library", { query: systems[0].id }],
      ["search_docs", { query: "assets" }],
      ["read_library", { id: "core/signal", side: "shared" }],
    ],
    "level-builder": [
      ["write_file", { path: "draft.json", content: JSON.stringify(spec) }],
    ],
    programmer: [
      ["lookup_api", { class: "Part", member: "Anchored" }],
      ["read_file", { path: "draft.json" }],
    ],
    "asset-curator": [
      ["run_gates", { path: "draft.json", stages: ["validation"] }],
    ],
  };
  return {
    name: "offline-fixture",
    protocol: "messages",
    fixture: true,
    reserve: () => ({ tokens: 80, usd: 0 }),
    async complete(text) {
      const { messages } = JSON.parse(text) as Turn;
      const { agent } = JSON.parse(messages[0].content as string) as {
        agent: Role;
      };
      if (!Object.hasOwn(tasks, agent)) {
        const brief = {
          intent: meta.pitch.slice(0, 200),
          decisions: [design.coreLoop.slice(0, 160)],
          acceptance: "Replay recorded acceptance criteria for " + agent,
        };
        const answer = JSON.stringify(brief);
        return {
          text: answer,
          content: [{ type: "text", text: answer }],
          stop: "end_turn",
          input: 40,
          output: 20,
          usd: 0,
        };
      }
      const final = messages.length > 1;
      const results = messages.at(-1)?.content;
      if (
        final &&
        (!Array.isArray(results) ||
          results.length !== tasks[agent].length ||
          results.some(
            (b, i) =>
              b.type !== "tool_result" ||
              b.tool_use_id !== agent + i ||
              b.is_error,
          ))
      )
        throw Error("Fixture tool failure");
      const answer = final ? JSON.stringify(answers[agent]) : "";
      const content: Block[] = final
        ? [{ type: "text", text: answer }]
        : tasks[agent].map(([name, input], i) => ({
            type: "tool_use",
            name,
            input,
            id: agent + i,
          }));
      return {
        text: answer,
        content,
        stop: final ? "end_turn" : "tool_use",
        input: 40,
        output: 20,
        usd: 0,
      };
    },
  };
}
