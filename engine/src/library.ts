import { fileURLToPath } from "node:url";
/**
 * The system library: tested Luau gameplay systems the agents combine.
 *
 *   library/<category>/<name>/
 *     system.json    manifest (summary for the agents, config fields, dependencies)
 *     server.luau    optional, runs on the server
 *     client.luau    optional, runs on every client
 *     shared.luau    optional, plain module both sides can require
 *
 * Every Luau side returns a table with optional `Init(self, config, ctx)` and
 * `Start(self)`; the runtime boot calls them in dependency order.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { SystemId } from "./spec.ts";

type FieldDef =
  | {
      type: "number" | "integer";
      min?: number;
      max?: number;
      default?: number;
      description: string;
    }
  | {
      type: "string";
      maxLength?: number;
      default?: string;
      description: string;
    }
  | { type: "boolean"; default?: boolean; description: string }
  | { type: "enum"; values: string[]; default?: string; description: string }
  | { type: "color"; default?: string; description: string }
  | { type: "vector3"; default?: [number, number, number]; description: string }
  | {
      type: "list";
      items: FieldDef;
      maxItems?: number;
      default?: unknown[];
      description: string;
    }
  | { type: "object"; fields: Record<string, FieldDef>; description: string };

const FieldDef: z.ZodType<FieldDef> = z.lazy(() =>
  z.discriminatedUnion("type", [
    z.object({
      type: z.enum(["number", "integer"]),
      min: z.number().optional(),
      max: z.number().optional(),
      default: z.number().optional(),
      description: z.string(),
    }),
    z.object({
      type: z.literal("string"),
      maxLength: z.number().int().positive().optional(),
      default: z.string().optional(),
      description: z.string(),
    }),
    z.object({
      type: z.literal("boolean"),
      default: z.boolean().optional(),
      description: z.string(),
    }),
    z.object({
      type: z.literal("enum"),
      values: z.array(z.string()).min(1),
      default: z.string().optional(),
      description: z.string(),
    }),
    z.object({
      type: z.literal("color"),
      default: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/)
        .optional(),
      description: z.string(),
    }),
    z.object({
      type: z.literal("vector3"),
      default: z.tuple([z.number(), z.number(), z.number()]).optional(),
      description: z.string(),
    }),
    z.object({
      type: z.literal("list"),
      items: FieldDef,
      maxItems: z.number().int().positive().optional(),
      default: z.array(z.unknown()).optional(),
      description: z.string(),
    }),
    z.object({
      type: z.literal("object"),
      fields: z.record(z.string(), FieldDef),
      description: z.string(),
    }),
  ]),
);

export const SystemManifest = z.object({
  id: SystemId,
  title: z.string(),
  /** Written for the agents: what it does, when to use it, what it needs in the map. */
  summary: z.string(),
  genres: z.array(z.string()).min(1),
  dependsOn: z.array(SystemId).default([]),
  config: z.record(z.string(), FieldDef).default({}),
});

export type SystemManifest = z.infer<typeof SystemManifest>;
export type LibrarySystem = SystemManifest & {
  dir: string;
  sides: { server: boolean; client: boolean; shared: boolean };
};

export const LIBRARY_DIR = fileURLToPath(
  new URL("../library/", import.meta.url),
);

/** A manifest is read again only when its file changed: nobody waits for thousands. */
const read = new Map<string, { stamp: string; manifest: SystemManifest }>();
function manifestOf(path: string, expected: string): SystemManifest {
  const { mtimeMs, size } = statSync(path);
  const stamp = `${mtimeMs} ${size}`;
  const old = read.get(path);
  if (old?.stamp === stamp) return old.manifest;
  const manifest = SystemManifest.parse(JSON.parse(readFileSync(path, "utf8")));
  if (manifest.id !== expected)
    throw new Error(
      `${path}: id "${manifest.id}" passt nicht zum Ordner "${expected}"`,
    );
  read.set(path, { stamp, manifest: frozen(manifest) });
  return manifest;
}
/** Everybody gets the same one, so nobody may write into it. */
function frozen<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.values(value).forEach(frozen);
    Object.freeze(value);
  }
  return value;
}

export function loadLibrary(root = LIBRARY_DIR): Map<string, LibrarySystem> {
  const systems = new Map<string, LibrarySystem>();
  for (const category of readdirSync(root, { withFileTypes: true })) {
    if (!category.isDirectory()) continue;
    for (const entry of readdirSync(join(root, category.name), {
      withFileTypes: true,
    })) {
      if (!entry.isDirectory()) continue;
      const dir = join(root, category.name, entry.name);
      const there = new Set(readdirSync(dir));
      if (!there.has("system.json")) continue;
      const manifest = manifestOf(
        join(dir, "system.json"),
        `${category.name}/${entry.name}`,
      );
      const sides = {
        server: there.has("server.luau"),
        client: there.has("client.luau"),
        shared: there.has("shared.luau"),
      };
      if (!sides.server && !sides.client && !sides.shared) {
        throw new Error(
          `${dir}: braucht server.luau, client.luau oder shared.luau`,
        );
      }
      systems.set(manifest.id, { ...manifest, dir, sides });
    }
  }
  return systems;
}

/** Checks a config value against its field definition and fills defaults. */
export function resolveConfig(
  fields: Record<string, FieldDef>,
  input: Record<string, unknown>,
  path: string,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(input)) {
    if (!Object.hasOwn(fields, key))
      throw new ConfigError(`${path}.${key}: unbekanntes Feld`);
  }
  for (const [key, def] of Object.entries(fields)) {
    const value = resolveField(def, input[key], `${path}.${key}`);
    if (value !== undefined) out[key] = value;
  }
  return out;
}

function resolveField(def: FieldDef, value: unknown, path: string): unknown {
  if (value === undefined) {
    if (def.type === "object") return resolveConfig(def.fields, {}, path);
    if (def.default === undefined)
      throw new ConfigError(`${path}: fehlt (kein Standardwert)`);
    value = structuredClone(def.default);
  }
  switch (def.type) {
    case "number":
    case "integer": {
      if (typeof value !== "number" || !Number.isFinite(value))
        throw new ConfigError(`${path}: Zahl erwartet`);
      if (def.type === "integer" && !Number.isInteger(value))
        throw new ConfigError(`${path}: Ganzzahl erwartet`);
      if (def.min !== undefined && value < def.min)
        throw new ConfigError(`${path}: mindestens ${def.min}`);
      if (def.max !== undefined && value > def.max)
        throw new ConfigError(`${path}: höchstens ${def.max}`);
      return value;
    }
    case "string":
      if (typeof value !== "string")
        throw new ConfigError(`${path}: Text erwartet`);
      if (def.maxLength !== undefined && value.length > def.maxLength) {
        throw new ConfigError(`${path}: höchstens ${def.maxLength} Zeichen`);
      }
      return value;
    case "boolean":
      if (typeof value !== "boolean")
        throw new ConfigError(`${path}: true/false erwartet`);
      return value;
    case "enum":
      if (typeof value !== "string" || !def.values.includes(value)) {
        throw new ConfigError(`${path}: einer von ${def.values.join(", ")}`);
      }
      return value;
    case "color":
      if (typeof value !== "string" || !/^#[0-9a-fA-F]{6}$/.test(value)) {
        throw new ConfigError(`${path}: Farbe als #rrggbb`);
      }
      return value;
    case "vector3":
      if (
        !Array.isArray(value) ||
        value.length !== 3 ||
        !value.every((n) => typeof n === "number" && Number.isFinite(n))
      ) {
        throw new ConfigError(`${path}: Vektor als [x, y, z] erwartet`);
      }
      return value;
    case "list": {
      if (!Array.isArray(value))
        throw new ConfigError(`${path}: Liste erwartet`);
      if (def.maxItems !== undefined && value.length > def.maxItems) {
        throw new ConfigError(`${path}: höchstens ${def.maxItems} Einträge`);
      }
      return value.map((item, i) =>
        resolveField(def.items, item, `${path}[${i}]`),
      );
    }
    case "object":
      if (typeof value !== "object" || value === null || Array.isArray(value)) {
        throw new ConfigError(`${path}: Objekt erwartet`);
      }
      return resolveConfig(def.fields, value as Record<string, unknown>, path);
  }
}

/** Every model a config names, as far as its manifest says that the field is one. */
export function namedModels(
  def: FieldDef,
  value: unknown,
  path: string,
): { path: string; name: string }[] {
  if (def.type === "list" && Array.isArray(value))
    return value.flatMap((v, i) => namedModels(def.items, v, `${path}[${i}]`));
  if (def.type === "object" && value && typeof value === "object")
    return Object.entries(def.fields).flatMap(([k, f]) =>
      namedModels(f, (value as Record<string, unknown>)[k], `${path}.${k}`),
    );
  const own =
    def.type === "string" &&
    /^(Model of|Key in) world\.site\.models/.test(def.description);
  return own && typeof value === "string" && value
    ? [{ path, name: value }]
    : [];
}

export class ConfigError extends Error {
  override name = "ConfigError";
}

/**
 * Adds missing dependencies and returns the systems in load order
 * (dependencies first). Throws on unknown ids and cycles.
 */
export function resolveOrder(
  requested: string[],
  library: Map<string, LibrarySystem>,
): string[] {
  const order: string[] = [];
  const state = new Map<string, "visiting" | "done">();
  const visit = (id: string, from: string) => {
    const system = library.get(id);
    if (!system)
      throw new ConfigError(
        `${from}: System "${id}" gibt es nicht in der Bibliothek`,
      );
    const s = state.get(id);
    if (s === "done") return;
    if (s === "visiting")
      throw new ConfigError(`Zyklische Abhängigkeit bei "${id}"`);
    state.set(id, "visiting");
    for (const dep of system.dependsOn) visit(dep, id);
    state.set(id, "done");
    order.push(id);
  };
  for (const id of requested) visit(id, "spec.systems");
  return order;
}

/** RISEBRICK_LIBRARY=off hides the building blocks from the developer. Only for measuring what they are worth. */
export const withoutLibrary = () => process.env.RISEBRICK_LIBRARY === "off";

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

/**
 * How a block is really set, out of the small world it is played in: a config
 * that works, the spots of the map it asks for, the blocks beside it and the
 * look of its models. Shows the shape, the values belong to another game.
 */
export function exampleIn(s: LibrarySystem): Record<string, unknown> | undefined {
  const path = join(s.dir, "example.json");
  if (!existsSync(path)) return undefined;
  const { config, spots, also, models } = JSON.parse(readFileSync(path, "utf8")) as Record<string, unknown>;
  return {
    about: "A test world that was played. Take the shape of it, never its names, numbers or looks.",
    config,
    ...(spots ? { spots } : {}),
    ...(also ? { also } : {}),
    ...(models ? { models } : {}),
  };
}
