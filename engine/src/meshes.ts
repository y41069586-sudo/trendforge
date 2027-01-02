import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import { crc32, deflateSync } from "node:zlib";
import { z } from "zod";
import type { Packed } from "./figures.ts";

/**
 * Meshes as assets of Roblox. Built on the device they need a switch of the owner
 * (Allow Mesh / Image APIs), uploaded once everybody sees them. One file holds many
 * meshes, Roblox answers with a model of MeshParts, the ledger remembers which mesh
 * became which id. Source: create.roblox.com/docs/cloud/guides/usage-assets.
 */
export const limits = {
  /** Roblox: "Individual meshes can not exceed 20,000 triangles". */
  triangles: 20_000,
  /** Roblox: 20 MB a file. Some room for its own additions. */
  bytes: 15_000_000,
  /** Our own choice, nobody documents a limit. */
  meshes: 200,
};
const assetId = z.string().regex(/^[1-9]\d*$/);
export const Ledger = z.strictObject({
  /** Meshes only load in games of the one who uploaded them or who may use them. */
  creator: z.string().regex(/^(user|group):[1-9]\d*$/),
  meshes: z.record(z.string().regex(/^[a-f0-9]{24}$/), assetId),
  images: z.record(z.string().regex(/^[a-f0-9]{24}$/), assetId),
  sounds: z.record(z.string().regex(/^[a-f0-9]{24}$/), assetId).optional(),
});
export type Ledger = z.infer<typeof Ledger>;
export const readLedger = (file: string): Ledger | undefined =>
  existsSync(file)
    ? Ledger.parse(JSON.parse(readFileSync(file, "utf8")))
    : undefined;

type Mesh = Packed["meshes"][number];
export type Piece = {
  /** Made of its content: the same mesh is uploaded once, for all games. */
  key: string;
  /** How the game asks for it, see library/core/baked. */
  name: string;
  points: number;
  faces: number;
  at: Buffer;
  normal: Buffer;
  color: Buffer;
  index: Buffer;
  low: number[];
  high: number[];
};
const strideOf = (m: Mesh) => m.points * 12 + m.faces * 6;
/** The meshes of one figure, each around the middle of its own box. */
export function piecesOf(figure: string, p: Packed): Piece[] {
  const d = Buffer.from(p.data, "base64");
  let start = 0;
  return p.meshes.map((m, i) => {
    const raw = d.subarray(start, start + strideOf(m));
    start += strideOf(m);
    const key = keyOf(JSON.stringify([m.points, m.faces, m.low, m.high]), raw);
    const at = Buffer.alloc(m.points * 12);
    const normal = Buffer.alloc(m.points * 12);
    const color = Buffer.alloc(m.points * 4);
    const half = m.low.map((v, k) => (m.high[k] - v) / 2);
    let o = 0;
    for (let v = 0; v < m.points; v++) {
      for (let k = 0; k < 3; k++, o += 2)
        at.writeFloatLE(
          (raw.readUInt16LE(o) / 65535) * 2 * half[k] - half[k],
          v * 12 + k * 4,
        );
      const n = [0, 1, 2].map(() => raw.readInt8(o++) / 127);
      const long = Math.hypot(...n) || 1;
      n.forEach((c, k) => normal.writeFloatLE(c / long, v * 12 + k * 4));
      for (let k = 0; k < 3; k++) color[v * 4 + k] = raw[o++];
      color[v * 4 + 3] = 255;
    }
    return {
      key,
      name: `figure/${figure}/${i + 1}`,
      points: m.points,
      faces: m.faces,
      at,
      normal,
      color,
      index: Buffer.from(raw.subarray(o)),
      low: half.map((v) => -v),
      high: half,
    };
  });
}

/** What scripts/bake.luau writes. An empty list of Luau comes as {}. */
const many = <T extends z.ZodType>(one: T) =>
  z.preprocess((v) => (Array.isArray(v) ? v : []), z.array(one));
const hex = z.string().regex(/^([a-f0-9]{2})*$/);
export const Recorded = z.object({
  meshes: many(
    z.object({
      key: z.string(),
      points: z.int().min(3),
      faces: z.int().min(1),
      size: z.tuple([z.number(), z.number(), z.number()]),
      more: z.unknown(),
      at: hex,
      index: hex,
    }),
  ),
  images: many(
    z.object({
      key: z.string(),
      wide: z.int().min(1).max(1024),
      tall: z.int().min(1).max(1024),
      pixels: hex,
    }),
  ),
});
export type Recorded = z.infer<typeof Recorded>;
const keyOf = (...bits: (string | Buffer)[]) => {
  const hash = createHash("sha256");
  for (const b of bits) hash.update(b);
  return hash.digest("hex").slice(0, 24);
};
function recordedPiece(m: Recorded["meshes"][number]): Piece {
  const raw = Buffer.from(m.at, "hex");
  const index = Buffer.from(m.index, "hex");
  if (raw.length !== m.points * 27 || index.length !== m.faces * 6)
    throw Error(`${m.key}: broken mesh`);
  const at = Buffer.alloc(m.points * 12);
  const normal = Buffer.alloc(m.points * 12);
  const color = Buffer.alloc(m.points * 4, 255);
  for (let v = 0; v < m.points; v++) {
    raw.copy(at, v * 12, v * 27, v * 27 + 12);
    raw.copy(normal, v * 12, v * 27 + 12, v * 27 + 24);
    raw.copy(color, v * 4, v * 27 + 24, v * 27 + 27);
  }
  return {
    key: keyOf(raw, index),
    name: m.key,
    points: m.points,
    faces: m.faces,
    at,
    normal,
    color,
    index,
    low: m.size.map((v) => -v / 2),
    high: m.size.map((v) => v / 2),
  };
}
export type Picture = { key: string; name: string; data: Buffer };
/** A picture as PNG, straight from its red, green, blue and alpha. */
export function png(wide: number, tall: number, pixels: Buffer): Buffer {
  if (pixels.length !== wide * tall * 4) throw Error("Four bytes per pixel");
  const rows = Buffer.alloc((wide * 4 + 1) * tall);
  for (let y = 0; y < tall; y++)
    pixels.copy(rows, y * (wide * 4 + 1) + 1, y * wide * 4, (y + 1) * wide * 4);
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(wide, 0);
  head.writeUInt32BE(tall, 4);
  head.set([8, 6, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", head),
    chunk("IDAT", deflateSync(rows, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const pad = (b: Buffer, by = 0) =>
  Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4, by)]);
/** One binary glTF file. Every mesh is a node with its key as the name. */
export function glb(pieces: Piece[]): Buffer {
  const views: object[] = [];
  const accessors: object[] = [];
  const bits: Buffer[] = [];
  let length = 0;
  const add = (data: Buffer, target: number, accessor: object) => {
    const block = pad(data);
    views.push({
      buffer: 0,
      byteOffset: length,
      byteLength: data.length,
      target,
    });
    bits.push(block);
    length += block.length;
    accessors.push({ bufferView: views.length - 1, ...accessor });
    return accessors.length - 1;
  };
  const [FLOAT, BYTE, SHORT] = [5126, 5121, 5123];
  const [POINTS, FACES] = [34962, 34963];
  const meshes = pieces.map((p) => {
    // The box has to be the one of the numbers in the file, not nearly.
    const low = [Infinity, Infinity, Infinity];
    const high = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.points * 3; i++) {
      const v = p.at.readFloatLE(i * 4);
      low[i % 3] = Math.min(low[i % 3], v);
      high[i % 3] = Math.max(high[i % 3], v);
    }
    const count = p.points;
    return {
      name: p.key,
      primitives: [
        {
          attributes: {
            POSITION: add(p.at, POINTS, {
              componentType: FLOAT,
              count,
              type: "VEC3",
              min: low,
              max: high,
            }),
            NORMAL: add(p.normal, POINTS, {
              componentType: FLOAT,
              count,
              type: "VEC3",
            }),
            COLOR_0: add(p.color, POINTS, {
              componentType: BYTE,
              normalized: true,
              count,
              type: "VEC4",
            }),
          },
          indices: add(p.index, FACES, {
            componentType: SHORT,
            count: p.faces * 3,
            type: "SCALAR",
          }),
        },
      ],
    };
  });
  const json = pad(
    Buffer.from(
      JSON.stringify({
        asset: { version: "2.0", generator: "Risebrick" },
        scene: 0,
        scenes: [{ nodes: pieces.map((_, i) => i) }],
        nodes: pieces.map((p, i) => ({ name: p.key, mesh: i })),
        meshes,
        accessors,
        bufferViews: views,
        buffers: [{ byteLength: length }],
      }),
    ),
    0x20,
  );
  const head = Buffer.alloc(12);
  head.write("glTF");
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(12 + 8 + json.length + 8 + length, 8);
  const chunk = (size: number, type: number) => {
    const b = Buffer.alloc(8);
    b.writeUInt32LE(size, 0);
    b.writeUInt32LE(type, 4);
    return b;
  };
  return Buffer.concat([
    head,
    chunk(json.length, 0x4e4f534a),
    json,
    chunk(length, 0x004e4942),
    ...bits,
  ]);
}

/** Everything of one game that the device would have to make itself. */
export type Stock = {
  pieces: Piece[];
  pictures: Picture[];
  /** What a system wants to know about its mesh besides its shape. */
  more: Record<string, unknown>;
  figures: Record<string, number>;
  /** The version of every sound the owner took. */
  sounds?: { name: string; key: string; data: Buffer }[];
};
export function stockOf(
  figures: Record<string, Packed>,
  recorded: Recorded = { meshes: [], images: [] },
): Stock {
  const pieces = [
    ...Object.entries(figures).flatMap(([name, p]) => piecesOf(name, p)),
    ...recorded.meshes.map(recordedPiece),
  ];
  for (const p of pieces)
    if (p.faces > limits.triangles)
      throw Error(
        `${p.name} has ${p.faces} triangles, Roblox takes ${limits.triangles} in one mesh`,
      );
  return {
    pieces,
    pictures: recorded.images.map((i) => {
      const pixels = Buffer.from(i.pixels, "hex");
      return {
        key: keyOf(`${i.wide}x${i.tall}`, pixels),
        name: i.key,
        data: png(i.wide, i.tall, pixels),
      };
    }),
    more: Object.fromEntries(recorded.meshes.map((m) => [m.key, m.more])),
    figures: Object.fromEntries(
      Object.entries(figures).map(([name, p]) => [name, p.meshes.length]),
    ),
  };
}
/** Reads the stock of a project that is built already. */
export function stockIn(projectDir: string): Stock {
  const dir = join(projectDir, "src", "shared", "Figures");
  const figures: Record<string, Packed> = {};
  for (const f of existsSync(dir) ? readdirSync(dir) : []) {
    if (!f.endsWith(".json")) continue;
    const name = f.slice(0, -5);
    const { parts, ...head } = JSON.parse(
      readFileSync(join(dir, f), "utf8"),
    ) as Packed & { parts: number };
    const data = Array.from({ length: parts }, (_, i) =>
      readFileSync(join(dir, `${name}_${i + 1}.txt`), "utf8"),
    ).join("");
    figures[name] = { ...head, data };
  }
  const tmp = mkdtempSync(join(tmpdir(), "rb-bake-"));
  try {
    const out = join(tmp, "bake.json");
    execFileSync(
      "lune",
      [
        "run",
        fileURLToPath(new URL("../scripts/bake.luau", import.meta.url)),
        join(projectDir, "game.rbxlx"),
        out,
      ],
      { timeout: 300_000, stdio: "pipe" },
    );
    return stockOf(
      figures,
      Recorded.parse(JSON.parse(readFileSync(out, "utf8"))),
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

export type Load = {
  files: { data: Buffer; keys: string[] }[];
  pictures: Picture[];
  /** Meshes and pictures that are on Roblox already. */
  there: number;
  meshes: number;
  images: number;
  triangles: number;
};
const once = <T extends { key: string }>(list: T[]) => [
  ...new Map(list.map((one) => [one.key, one])).values(),
];
/** What still has to be uploaded for a game, in as few files as possible. */
export function loadOf(
  stock: Stock,
  known: Pick<Ledger, "meshes" | "images"> = { meshes: {}, images: {} },
): Load {
  const all = once(stock.pieces.filter((p) => p.faces));
  const open = all.filter((p) => !known.meshes[p.key]);
  const images = once(stock.pictures);
  const pictures = images.filter((p) => !known.images[p.key]);
  const files: Load["files"] = [];
  let now: Piece[] = [];
  let size = 0;
  const close = () => {
    if (now.length) files.push({ data: glb(now), keys: now.map((p) => p.key) });
    now = [];
    size = 0;
  };
  for (const p of open) {
    // 700: what the description of one mesh takes in the file.
    const own = p.points * 28 + p.faces * 6 + 700;
    if (size + own > limits.bytes || now.length >= limits.meshes) close();
    now.push(p);
    size += own;
  }
  close();
  return {
    files,
    pictures,
    there: all.length - open.length + images.length - pictures.length,
    meshes: all.length,
    images: images.length,
    triangles: all.reduce((n, p) => n + p.faces, 0),
  };
}

/** The list the game reads (library/core/baked), only of what is uploaded. */
export function bookOf(stock: Stock, ledger: Ledger) {
  const mesh: Record<string, unknown> = {};
  const image: Record<string, string> = {};
  for (const p of stock.pieces) {
    const id = ledger.meshes[p.key];
    if (id)
      mesh[p.name] = {
        id,
        size: p.high.map((h, k) => Math.max(0.001, h - p.low[k])),
        more: stock.more[p.name],
      };
  }
  for (const p of stock.pictures) {
    const id = ledger.images[p.key];
    if (id) image[p.name] = id;
  }
  const sound: Record<string, string> = {};
  for (const s of stock.sounds ?? []) {
    const id = ledger.sounds?.[s.key];
    if (id) sound[s.name] = id;
  }
  const whole = Object.entries(stock.figures)
    .filter(
      ([name, count]) =>
        count > 0 &&
        Array.from({ length: count }).every(
          (_, i) => mesh[`figure/${name}/${i + 1}`],
        ),
    )
    .map(([name]) => name);
  return { book: { mesh, image, sound }, whole };
}
/**
 * Puts the uploaded meshes into a built project. The drawings of figures that are
 * whole leave the file, so nobody downloads them twice.
 */
export function bakeInto(projectDir: string, stock: Stock, ledger: Ledger) {
  const { book, whole } = bookOf(stock, ledger);
  const shared = join(projectDir, "src", "shared");
  writeFileSync(join(shared, "Baked.json"), JSON.stringify(book));
  for (const name of whole) {
    const file = join(shared, "Figures", name + ".json");
    const head = JSON.parse(readFileSync(file, "utf8")) as { parts: number };
    for (let i = 1; i <= head.parts; i++)
      rmSync(join(shared, "Figures", `${name}_${i}.txt`), { force: true });
    writeFileSync(file, JSON.stringify({ ...head, parts: 0 }));
  }
  return { whole: whole.length, figures: Object.keys(stock.figures).length };
}

type Send = (url: string, init: RequestInit) => Promise<Response>;
const Operation = z.object({
  path: z.string().regex(/^operations\/[\w-]+$/),
  done: z.boolean().optional(),
  error: z.unknown().optional(),
  response: z
    .object({
      assetId,
      moderationResult: z.object({ moderationState: z.string() }).optional(),
    })
    .optional(),
});
/** Reads the ids of the MeshParts out of the model Roblox made of a file. */
export function idsIn(model: Buffer): Record<string, string> {
  const dir = mkdtempSync(join(tmpdir(), "rb-mesh-"));
  try {
    const file = join(dir, "model.rbxm");
    writeFileSync(file, model);
    const run = spawnSync(
      "lune",
      [
        "run",
        fileURLToPath(new URL("../scripts/mesh-ids.luau", import.meta.url)),
        file,
      ],
      { encoding: "utf8", timeout: 60_000 },
    );
    if (run.status !== 0)
      throw Error("The model of Roblox cannot be read: " + run.stderr);
    return z
      .record(z.string(), assetId)
      .parse(JSON.parse(run.stdout.trim().split("\n").at(-1)!));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
/**
 * Uploads what is missing and writes the ledger after every file, so nothing is
 * uploaded twice. It costs nothing, but it cannot be taken back completely: call
 * it only after the owner said yes.
 */
export async function upload(
  stock: Stock,
  {
    key,
    creator,
    file,
    name,
    send = fetch,
    pause = delay,
    read = idsIn,
  }: {
    key: string;
    creator: string;
    /** Where the ledger lies. */
    file: string;
    name: string;
    send?: Send;
    pause?: (ms: number) => Promise<unknown>;
    read?: (model: Buffer) => Record<string, string>;
  },
): Promise<Ledger> {
  const ledger: Ledger =
    readLedger(file) ?? Ledger.parse({ creator, meshes: {}, images: {} });
  if (ledger.creator !== creator)
    throw Error("These meshes belong to another account of Roblox");
  if (!key) throw Error("Missing key of Roblox");
  const [kind, id] = creator.split(":");
  const call = async (path: string, init: RequestInit = {}) => {
    const response = await send("https://apis.roblox.com/" + path, {
      ...init,
      headers: { "x-api-key": key },
      redirect: "error",
      signal: AbortSignal.timeout(120_000),
    });
    if (!response.ok)
      throw Error(
        `Roblox answers ${response.status} to ${path.split("/").slice(0, 3).join("/")}`,
      );
    return response.json();
  };
  const load = loadOf(stock, ledger);
  // Written after every file, so nothing is ever uploaded twice.
  const keep = () => {
    writeFileSync(file + ".new", JSON.stringify(ledger, null, 1));
    renameSync(file + ".new", file);
  };
  const create = async (
    assetType: "Model" | "Image" | "Audio",
    displayName: string,
    data: Buffer,
    type: string,
    as: string,
  ) => {
    const form = new FormData();
    form.set(
      "request",
      JSON.stringify({
        assetType,
        displayName: displayName.slice(0, 50),
        description: "Part of a game",
        creationContext: { creator: { [`${kind}Id`]: id } },
      }),
    );
    form.set("fileContent", new Blob([new Uint8Array(data)], { type }), as);
    let op = Operation.parse(
      await call("assets/v1/assets", { method: "POST", body: form }),
    );
    for (let n = 0; !op.done && !op.error && n < 60; n++) {
      await pause(3000);
      op = Operation.parse(await call("assets/v1/" + op.path));
    }
    if (op.error || !op.response) throw Error(`Roblox did not take ${as}`);
    return op.response.assetId;
  };
  for (const [i, part] of load.files.entries()) {
    const model = await create(
      "Model",
      `${name} ${i + 1}`,
      part.data,
      "model/gltf-binary",
      "meshes.glb",
    );
    const { location } = z
      .object({ location: z.url() })
      .parse(await call("asset-delivery-api/v1/assetId/" + model));
    const where = new URL(location);
    if (where.protocol !== "https:" || !where.hostname.endsWith(".rbxcdn.com"))
      throw Error("Unexpected address of the model");
    // Without the key: this is only a file store.
    const answer = await send(location, {
      signal: AbortSignal.timeout(120_000),
    });
    if (!answer.ok) throw Error("The model of Roblox cannot be loaded");
    const ids = read(Buffer.from(await answer.arrayBuffer()));
    const lost = part.keys.filter((k) => !ids[k]);
    if (lost.length)
      throw Error(
        `${lost.length} of ${part.keys.length} meshes have no name in the model of Roblox`,
      );
    for (const k of part.keys) ledger.meshes[k] = ids[k];
    keep();
  }
  for (const picture of load.pictures) {
    ledger.images[picture.key] = await create(
      "Image",
      picture.name,
      picture.data,
      "image/png",
      "picture.png",
    );
    keep();
  }
  for (const sound of stock.sounds ?? []) {
    if (ledger.sounds?.[sound.key]) continue;
    ledger.sounds = {
      ...ledger.sounds,
      [sound.key]: await create(
        "Audio",
        `${name} ${sound.name}`,
        sound.data,
        "audio/wav",
        "sound.wav",
      ),
    };
    keep();
  }
  return ledger;
}
/** Writes the files somebody could also drag into Studio by hand. */
export function pack(stock: Stock, dir: string, known?: Ledger): Load {
  const load = loadOf(stock, known);
  mkdirSync(dir, { recursive: true });
  load.files.forEach((f, i) =>
    writeFileSync(join(dir, `meshes-${i + 1}.glb`), f.data),
  );
  for (const p of load.pictures)
    writeFileSync(join(dir, p.name.replace(/[^\w.-]+/g, "-") + ".png"), p.data);
  for (const s of stock.sounds ?? [])
    if (!known?.sounds?.[s.key])
      writeFileSync(join(dir, `${s.name}.wav`), s.data);
  return load;
}
