import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { lookupApi, searchLibrary } from "./reference.ts";
import { askManual } from "./manual.ts";
import { searchSkills } from "./skills.ts";
import { loadLibrary, type LibrarySystem } from "./library.ts";
import { parseSpec } from "./spec.ts";
import { writeProject } from "./build.ts";
import {
  customGate,
  runGates,
  typeGate,
  seleneGate,
  rulesGate,
} from "./gates.ts";
import { simulate } from "./simulation.ts";

const word = z.string().regex(/^[A-Za-z_][A-Za-z_0-9]{0,80}$/);
const path = z.string().regex(/^[A-Za-z][A-Za-z0-9_-]{0,55}\.(json|luau|txt)$/);
const query = z.strictObject({ query: z.string().min(1).max(240) });
const definitions = {
  lookup_api: [
    "Check a Roblox class or inherited member. Null means unverified.",
    z.strictObject({ class: word, member: word.optional() }),
  ],
  search_docs: [
    "Search the official documentation of Roblox for creators, by words and by meaning.",
    query,
  ],
  search_library: [
    "Find systems. Use an exact id to get config, server and client method signatures and signals.",
    query,
  ],
  read_library: [
    "Read the source of one side of a library system: shared (pure functions), server or client.",
    z.strictObject({
      id: z.string().max(60),
      side: z.enum(["shared", "server", "client"]),
    }),
  ],
  search_skills: [
    "Find previously tested local candidates by description.",
    query,
  ],
  read_file: [
    "Read a scratch file written in this build.",
    z.strictObject({ path }),
  ],
  write_file: [
    "Save a scratch file. Final answers still require JSON.",
    z.strictObject({ path, content: z.string().max(96000) }),
  ],
  run_gates: [
    "Check a complete v2 GameSpec JSON scratch file. all includes place checks and simulation.",
    z.strictObject({
      path,
      stages: z
        .array(
          z.enum([
            "validation",
            "selene",
            "types",
            "custom",
            "simulation",
            "all",
          ]),
        )
        .min(1)
        .max(5),
    }),
  ],
} as const;
export const tools = Object.entries(definitions).map(
  ([name, [description, schema]]) => ({
    name,
    description,
    input_schema: z.toJSONSchema(schema, { target: "draft-7" }),
  }),
);

// No filesystem reads by user-controlled path. Snapshots are exclusive, append-only.
export function workspace(dir: string, skills: string) {
  const files = new Map<string, string>();
  const root = join(dir, "work");
  // An interrupted run may have left the folder, but never somebody's work.
  if (!existsSync(root) || readdirSync(root).length)
    mkdirSync(root, { mode: 0o700 });
  let revision = 0;
  function read(name: string) {
    const value = files.get(name);
    if (value === undefined) throw Error("Unknown scratch file");
    return value;
  }
  return (name: string, input: unknown): unknown => {
    switch (name) {
      case "lookup_api": {
        const args = definitions.lookup_api[1].parse(input);
        return lookupApi(args.class, args.member);
      }
      case "search_docs":
        return askManual(query.parse(input).query);
      case "search_library": {
        const q = query.parse(input).query;
        const item = loadLibrary().get(q);
        if (!item) return searchLibrary(q);
        const { id, summary, config, dependsOn } = item;
        return { id, summary, config, dependsOn, runtime: runtimeApi(item) };
      }
      case "read_library": {
        const { id, side } = definitions.read_library[1].parse(input);
        const item = loadLibrary().get(id);
        if (!item?.sides[side]) throw Error(id + " has no " + side + " side");
        return readFileSync(join(item.dir, side + ".luau"), "utf8");
      }
      case "search_skills":
        return searchSkills(skills, query.parse(input).query)
          .slice(0, 4)
          .map(({ description, limits, status, evidence }) => ({
            evidence,
            description,
            limits,
            status,
          }));
      case "read_file":
        return read(definitions.read_file[1].parse(input).path);
      case "write_file": {
        const args = definitions.write_file[1].parse(input);
        if (revision >= 64) throw Error("Scratch limit");
        writeFileSync(join(root, ++revision + "-" + args.path), args.content, {
          flag: "wx",
          mode: 0o600,
        });
        files.set(args.path, args.content);
        return { path: args.path, revision };
      }
      case "run_gates": {
        const { path, stages } = definitions.run_gates[1].parse(input);
        const spec = parseSpec(JSON.parse(read(path)));
        if (stages.every((s) => s === "validation")) return { valid: true };
        const build = writeProject(spec, join(dir, "scratch-project"));
        const all = stages.includes("all");
        const gates = all ? runGates(build) : [];
        if (!all && stages.includes("selene"))
          gates.push(seleneGate(build.projectDir));
        if (
          (!all && stages.includes("types")) ||
          (all && !process.env.RISEBRICK_TYPES)
        )
          gates.push(typeGate(build.projectDir, "src"));
        if (
          !all &&
          (stages.includes("custom") || stages.includes("simulation"))
        )
          gates.push(customGate(build, true));
        if (all || stages.includes("simulation")) {
          const rules = all
            ? gates.find((g) => g.gate === "rules")
            : rulesGate(build);
          if (!all && rules) gates.push(rules);
          gates.push(
            simulate(spec, {
              ...rules?.evidence,
              ...gates.find((g) => g.gate === "site")?.evidence,
              ...gates.find((g) => g.gate === "mechanics")?.evidence,
              ...gates.find((g) => g.gate === "client")?.evidence,
              ...gates.find((g) => g.gate === "start")?.evidence,
              ...gates.find((g) => g.gate === "scenario")?.evidence,
              ...gates.find((g) => g.gate === "custom")?.evidence,
            }).gate,
          );
        }
        return gates;
      }
      default:
        throw Error("Unknown tool");
    }
  };
}

// Inspect only installed library modules. Never resolve a model-supplied path.
export function runtimeApi(system: LibrarySystem) {
  const api: Partial<
    Record<"server" | "client", { methods: string[]; signals: string[] }>
  > & { shared?: string[] } = {};
  if (system.sides.shared)
    api.shared = Array.from(
      readFileSync(join(system.dir, "shared.luau"), "utf8").matchAll(
        /^function \w+\.([A-Za-z]\w*\(.*)$/gm,
      ),
      (m) => m[1].trim(),
    );
  for (const side of ["server", "client"] as const) {
    if (!system.sides[side]) continue;
    const source = readFileSync(join(system.dir, side + ".luau"), "utf8");
    const methods = Array.from(
      source.matchAll(/^function \w+:((?!Init\(|Start\()[A-Za-z]\w*\(.*)$/gm),
      (m) => m[1].trim(),
    );
    const signals = Array.from(
      source.matchAll(
        /^\s*(\w+\.[A-Z]\w*(?:, \w+\.[A-Z]\w*)*)\s*=\s*(?:ctx\.shared\["core\/signal"\]|signal)\.new\(/gm,
      ),
      (m) => m[1].split(", ").map((s) => s.split(".")[1]),
    ).flat();
    api[side] = { methods, signals };
  }
  return api;
}
