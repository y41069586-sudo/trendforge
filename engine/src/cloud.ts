import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";

const id = z.string().regex(/^[1-9]\d*$/);
const config = z.object({
  key: z.string().min(1),
  universe: id,
  place: id,
  version: id.optional(),
});
type Input = z.input<typeof config>;
type Send = (url: string, init: RequestInit) => Promise<Response>;
const result = z.object({
  state: z.enum(["QUEUED", "PROCESSING", "COMPLETE", "FAILED", "CANCELLED"]),
  output: z.object({ results: z.array(z.unknown()) }).nullish(),
  error: z.unknown().optional(),
});
export async function serverCheck(
  params: Input,
  placeFile?: string,
  send: Send = fetch,
  pause: (ms: number) => Promise<unknown> = delay,
) {
  const parsed = config.safeParse(params);
  if (!parsed.success) throw Error("Missing test place configuration");
  const { key, place, universe } = parsed.data;
  const deadline = Date.now() + 420000;
  async function call(path: string, method = "GET", body?: string | FormData) {
    if (Date.now() > deadline) throw Error("Test timed out");
    const response = await send("https://apis.roblox.com/" + path, {
      method,
      headers: {
        "x-api-key": key,
        ...(typeof body === "string"
          ? { "content-type": "application/json" }
          : {}),
      },
      body,
      redirect: "error",
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) throw Error("Roblox test HTTP " + response.status);
    return response.json();
  }
  let version = parsed.data.version;
  if (placeFile) {
    if (
      version ||
      !Number.isSafeInteger(Number(place)) ||
      !placeFile.endsWith(".rbxlx")
    )
      throw Error("Invalid upload request");
    const form = new FormData();
    form.set(
      "request",
      JSON.stringify({
        assetId: Number(place),
        assetType: "Place",
        published: false,
      }),
    );
    form.set(
      "fileContent",
      new Blob([new Uint8Array(readFileSync(placeFile))], {
        type: "application/xml",
      }),
      "game.rbxlx",
    );
    const op = z
      .object({ path: z.string().regex(/^operations\/[\w-]+$/) })
      .parse(await call("assets/v1/assets/" + place, "PATCH", form));
    for (let i = 0; i < 30; i++) {
      await pause(2500);
      const status = await call("assets/v1/" + op.path);
      if (status.error) throw Error("Save failed");
      if (status.done) {
        if (
          status.response?.path !== "assets/" + place ||
          status.response?.isPublished !== false
        )
          throw Error("Unverified saved version");
        version = id.parse(status.response.revisionId);
        break;
      }
    }
  }
  if (!version) throw Error("Missing test version");
  const base =
    "universes/" + universe + "/places/" + place + "/versions/" + version + "/";
  const script = readFileSync(
    new URL("../scripts/server-check.luau", import.meta.url),
    "utf8",
  );
  const task = await call(
    "cloud/v2/" + base + "luau-execution-session-tasks",
    "POST",
    JSON.stringify({ script, timeout: "300s" }),
  );
  const path = z.string().parse(task.path);
  if (
    !path.startsWith(base) ||
    !/^luau-execution-sessions\/[\w-]+\/tasks\/[\w-]+$/.test(
      path.slice(base.length),
    )
  )
    throw Error("Unexpected task path");
  const endpoint = "cloud/v2/" + path;
  for (let i = 0; i < 115; i++) {
    await pause(3000);
    const state = result.parse(await call(endpoint + "?view=FULL"));
    if (state.error || ["FAILED", "CANCELLED"].includes(state.state))
      throw Error("Roblox execution failed");
    if (state.state !== "COMPLETE") continue;
    if (state.output?.results[0] !== "risebrick-logic-v1")
      throw Error("Missing test result");
    let token = "";
    for (let page = 0; page < 32; page++) {
      await pause(1500);
      const logs = await call(
        endpoint +
          "/logs?view=STRUCTURED" +
          (token ? "&pageToken=" + encodeURIComponent(token) : ""),
      );
      const pageData = z
        .object({
          luauExecutionSessionTaskLogs: z
            .array(
              z.object({
                structuredMessages: z.array(
                  z.object({ messageType: z.enum(["INFO", "OUTPUT"]) }),
                ),
              }),
            )
            .optional(),
          nextPageToken: z.string().nullish(),
        })
        .safeParse(logs);
      if (!pageData.success)
        throw Error("Server warning, error or malformed log page");
      token = pageData.data.nextPageToken ?? "";
      if (!token)
        return {
          version,
          serverLogic: "passed",
          receipt: "synthetic handler and ledger only",
          livePurchaseVerified: false,
          studio: "ungesehen",
        };
    }
    throw Error("Log page limit");
  }
  throw Error("Execution timeout");
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const env = process.env;
  if (env.RISEBRICK_TEST_CLOUD !== "approved")
    throw Error("Owner approval required for isolated Roblox server tests");
  const file =
    process.argv[2] === "--save-test-version" ? process.argv[3] : undefined;
  if (process.argv.length > 2 && !file)
    throw Error("Expected --save-test-version <file.rbxlx>");
  const report = await serverCheck(
    {
      key: env.ROBLOX_API_KEY ?? "",
      universe: env.ROBLOX_TEST_UNIVERSE ?? "",
      place: env.ROBLOX_TEST_PLACE ?? "",
      version: env.ROBLOX_TEST_VERSION || undefined,
    },
    file,
  );
  console.log(JSON.stringify(report));
}
