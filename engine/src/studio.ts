import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import sharp from "sharp";
import { createHash, randomUUID } from "node:crypto";
import { join } from "node:path";
import { z } from "zod";

// Tool arguments are installation-specific. Discover them before configuring a run.
const tool = z.object({
  name: z.string(),
  inputSchema: z
    .object({ required: z.array(z.string()).optional() })
    .passthrough(),
});
export type Tool = z.infer<typeof tool>;
const checkpoints = [
  "intro",
  "card",
  "locker",
  "door",
  "chase",
  "down",
  "revive",
  "finale",
] as const;
const action = z.object({
  name: z.enum([
    "start_stop_play",
    "character_navigation",
    "user_keyboard_input",
    "user_mouse_input",
    "screen_capture",
    "get_console_output",
  ]),
  args: z.record(z.string(), z.unknown()),
  waitMs: z.int().min(0).max(30000).default(0),
  checkpoint: z.enum(checkpoints).optional(),
});
export const plan = z.object({
  players: z.union([z.literal(1), z.literal(2), z.literal(4)]),
  steps: z.array(action).min(2).max(200),
  stop: action.optional(),
});
// Use only argument names advertised by this Studio installation.
export function draftPlan(players: number, tools: Tool[], ready = false) {
  if (![1, 2, 4].includes(players)) throw Error("Expected 1, 2 or 4 clients");
  function step(
    name: string,
    index: number,
    goal: string,
    checkpoint?: string,
  ) {
    const schema = tools.find((t) => t.name === name)?.inputSchema;
    if (!schema) throw Error("Unavailable tool " + name);
    const args = Object.fromEntries(
      (schema.required ?? []).map((k) => [k, "REPLACE_" + k]),
    );
    args.studio_id = "REPLACE_client_" + index;
    return { name, args, goal, checkpoint, waitMs: 500 };
  }
  const steps = [];
  for (let i = 1; i <= players; i++)
    steps.push(step("user_mouse_input", i, "Click Play on client " + i));
  if (ready) {
    for (let i = 1; i <= players; i++)
      steps.push(
        step(
          "user_keyboard_input",
          i,
          "Use Ready at spawn once and stay in range",
        ),
      );
    steps[steps.length - 1].waitMs = 4500;
  }
  const targets = [
    "Lobby",
    "Records/Card",
    "Records/Latch",
    "Recovery/EastDoor",
    "Theatre",
    "Theatre",
    "Theatre",
    "Lift",
  ];
  for (const [i, checkpoint] of checkpoints.entries()) {
    if (i > 0) {
      const actor = checkpoint === "revive" ? players : 1;
      for (let client = 1; client <= (i === 1 ? players : 1); client++) {
        steps.push(
          step(
            "character_navigation",
            i === 1 ? client : actor,
            "Navigate near Map/" + targets[i],
          ),
        );
      }
      if (["card", "locker", "door", "revive"].includes(checkpoint))
        steps.push(
          step(
            "user_keyboard_input",
            actor,
            "Interact using the active prompt. Verify " + checkpoint,
          ),
        );
    }
    steps.push(step("screen_capture", 1, "Capture " + checkpoint, checkpoint));
  }
  for (let i = 1; i <= players; i++)
    steps.push(step("get_console_output", i, "Check warnings and errors"));
  return { players, steps };
}

export async function inspectFrame(bytes: Buffer) {
  if (bytes.length > 25000000) throw Error("Oversized capture");
  const frame = sharp(bytes, { limitInputPixels: 18000000 });
  const { format, width, height } = await frame.metadata();
  if (!["png", "jpeg"].includes(format))
    throw Error("Expected Studio PNG or JPEG");
  const pixels = await frame
    .resize(160, 90, { fit: "fill" })
    .greyscale()
    .removeAlpha()
    .raw()
    .toBuffer();
  const levels = Uint8Array.from(pixels).sort();
  const low = levels[Math.floor(levels.length * 0.05)],
    high = levels[Math.floor(levels.length * 0.95)];
  return {
    width,
    height,
    format,
    sha256: createHash("sha256").update(bytes).digest("hex"),
    low,
    high,
    review:
      high < 48 || low > 210 || high - low < 32 || width < 640 || height < 360,
  };
}
export function consoleSummary(log: string) {
  const messages = log.split("\n").filter((x) => x.trim());
  const warnings = messages.filter((x) =>
    /error|warn|failed|fehlgeschlagen/i.test(x),
  );
  // Persist diagnostics without chat, account identifiers or arbitrary console text.
  return {
    lines: messages.length,
    flagged: warnings.length,
    review: !messages.length || warnings.length > 0,
  };
}

export function validatePlan(data: unknown, tools: Tool[]) {
  const run = plan.parse(data);
  const check = (step: z.infer<typeof action>) => {
    if (JSON.stringify(step.args).includes("REPLACE_"))
      throw Error("Complete the Studio plan before running");
    const schema = tools.find((t) => t.name === step.name)?.inputSchema;
    if (!schema) throw Error("Unavailable tool " + step.name);
    for (const arg of schema.required ?? [])
      if (!Object.hasOwn(step.args, arg))
        throw Error("Missing MCP argument " + arg);
    if (typeof step.args.studio_id !== "string" || !step.args.studio_id)
      throw Error("Select the target Studio instance");
    if ((step.name === "screen_capture") !== Boolean(step.checkpoint))
      throw Error("Each capture needs a checkpoint");
  };
  run.steps.forEach(check);
  if (run.stop) check(run.stop);
  if (
    run.steps.some((s) => s.name === "start_stop_play") &&
    run.stop?.name !== "start_stop_play"
  )
    throw Error("Include stop cleanup");
  if (run.stop && run.stop.name !== "start_stop_play")
    throw Error("Invalid cleanup tool");
  for (const name of checkpoints)
    if (!run.steps.some((s) => s.checkpoint === name))
      throw Error("Missing capture " + name);
  if (!run.steps.some((s) => s.name === "get_console_output"))
    throw Error("Console evidence required");
  if (
    new Set(
      run.steps
        .filter((s) => s.name === "character_navigation")
        .map((s) => s.args.studio_id),
    ).size < run.players
  )
    throw Error("Missing distinct player routes");
  return run;
}
export function connect(other?: [string, ...string[]]) {
  const mac = process.platform === "darwin";
  if (!other && !mac && process.platform !== "win32")
    throw Error("Studio requires macOS or Windows");
  const [command, ...args] = other ??
    (mac
      ? ["/Applications/RobloxStudio.app/Contents/MacOS/StudioMCP"]
      : ["cmd.exe", "/c", "%LOCALAPPDATA%\\Roblox\\mcp.bat"]);
  const child = spawn(
    command,
    args,
    { stdio: ["pipe", "pipe", "ignore"] },
  );
  let serial = 0;
  const pending = new Map<
    number,
    { resolve: (v: unknown) => void; reject: (e: Error) => void }
  >();
  const end = () => {
    for (const req of pending.values())
      req.reject(Error("Studio disconnected"));
    pending.clear();
  };
  child.on("error", end);
  child.on("exit", end);
  const io = createInterface({ input: child.stdout });
  io.on("line", (line) => {
    let msg;
    try {
      msg = JSON.parse(line);
    } catch {
      return;
    }
    const job = pending.get(msg.id);
    if (!job) return;
    pending.delete(msg.id);
    if (msg.error || msg.result?.isError)
      job.reject(Error("Studio tool failed"));
    else job.resolve(msg.result);
  });
  const send = (data: unknown) =>
    child.stdin.write(JSON.stringify(data) + "\n");
  const request = (method: string, params: unknown) =>
    new Promise<unknown>((resolve, reject) => {
      const id = ++serial;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(Error("Studio timeout"));
      }, 60000);
      pending.set(id, {
        resolve: (v) => {
          clearTimeout(timer);
          resolve(v);
        },
        reject: (e) => {
          clearTimeout(timer);
          reject(e);
        },
      });
      send({ jsonrpc: "2.0", method, id, params });
    });
  return {
    async tools() {
      await request("initialize", {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "risebrick", version: "1" },
      });
      send({ jsonrpc: "2.0", method: "notifications/initialized" });
      const info = z
        .object({ tools: z.array(tool) })
        .parse(await request("tools/list", {}));
      return info.tools;
    },
    call: (name: string, args: unknown) =>
      request("tools/call", { name, arguments: args }),
    close() {
      io.close();
      child.stdin.end();
      child.kill();
    },
  };
}
async function capture(file?: string) {
  const studio = connect();
  try {
    const tools = await studio.tools();
    if (!file) {
      console.log(
        JSON.stringify(
          { tools, instances: await studio.call("list_roblox_studios", {}) },
          null,
          2,
        ),
      );
      return;
    }
    if (file === "--prepare") {
      const draft = draftPlan(
        Number(process.argv[3]),
        tools,
        process.argv.includes("--ready"),
      );
      mkdirSync("out", { recursive: true });
      const path = join(
        "out",
        "studio-plan-" + draft.players + "-" + randomUUID() + ".json",
      );
      writeFileSync(path, JSON.stringify(draft, null, 2), { flag: "wx" });
      console.log(path);
      return;
    }
    const run = validatePlan(JSON.parse(readFileSync(file, "utf8")), tools);
    const dir = join("out", "studio", randomUUID());
    mkdirSync(dir, { recursive: true });
    const images: string[] = [];
    const frames = [];
    const diagnostics = [];
    const clients = new Set<string>();
    const sessions = new Set(
      run.steps
        .filter((s) => s.name === "character_navigation")
        .map((s) => String(s.args.studio_id)),
    );
    let consoleReview = false;
    try {
      for (const step of run.steps) {
        await delay(step.waitMs);
        const res = z
          .object({
            content: z.array(
              z.object({
                type: z.string(),
                text: z.string().optional(),
                data: z.string().optional(),
                mimeType: z.string().optional(),
              }),
            ),
          })
          .parse(await studio.call(step.name, step.args));
        if (step.checkpoint) {
          const img = res.content.find((block) => block.type === "image");
          if (
            !img?.data ||
            !["image/png", "image/jpeg"].includes(img.mimeType ?? "")
          )
            throw Error("No screenshot returned");
          const filename =
            images.length +
            "-" +
            step.checkpoint +
            (img.mimeType === "image/png" ? ".png" : ".jpg");
          const bytes = Buffer.from(img.data, "base64");
          const stats = await inspectFrame(bytes);
          if (img.mimeType !== "image/" + stats.format)
            throw Error("Incorrect screenshot type");
          frames.push({ filename, ...stats });
          writeFileSync(join(dir, filename), bytes);
          images.push(filename);
        }
        if (step.name === "get_console_output") {
          const log = res.content.map((b) => b.text ?? "").join("\n");
          const summary = consoleSummary(log);
          const id = String(step.args.studio_id);
          clients.add(id);
          diagnostics.push({
            client: [...sessions].indexOf(id) + 1,
            ...summary,
          });
          consoleReview ||= summary.review;
        }
      }
    } finally {
      if (run.stop) await studio.call(run.stop.name, run.stop.args);
    }
    const evidence = {
      requestedPlayers: run.players,
      images,
      diagnostics,
      consoleReview:
        consoleReview || [...sessions].some((id) => !clients.has(id)),
      frames,
      imageReview:
        frames.some((f) => f.review) ||
        new Set(frames.map((f) => f.sha256)).size !== frames.length,
      vision: "pending",
      status: "ungesehen",
      needs: [
        "confirm participants",
        "verify goals and purchases",
        "review contrast and UI overlap",
        "review route, sync and revival",
      ],
    };
    writeFileSync(
      join(dir, "evidence.json"),
      JSON.stringify(evidence, null, 2),
    );
    console.log(dir);
  } finally {
    studio.close();
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url))
  await capture(process.argv[2]);
