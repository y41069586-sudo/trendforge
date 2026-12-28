import { test } from "node:test";
import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { inflateSync } from "node:zlib";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { blocksOf, craft } from "./craft.ts";
import {
  bakeInto,
  bookOf,
  loadOf,
  png,
  readLedger,
  stockOf,
  upload,
} from "./meshes.ts";

const box = craft(
  blocksOf([
    "box|0,1,0|2,2,1|7a4b2b|Wood",
    "box|0,2.2,0|2.4,0.3,1.3|d2a56b|Wood",
  ]),
);
const cup = craft(blocksOf(["box|0,0.5,0|1,1,1|ffffff|SmoothPlastic"]));
const red = Buffer.from([255, 0, 0, 255, 0, 0, 255, 128]);
const stock = stockOf(
  { Crate: box, Twin: box, Cup: cup },
  {
    meshes: [],
    images: [
      { key: "relief/boards", wide: 2, tall: 1, pixels: red.toString("hex") },
    ],
  },
);

test("one file holds every mesh once, with its place, light and colour", () => {
  const load = loadOf(stock);
  // Crate and Twin are the same thing.
  assert.equal(load.meshes, box.meshes.length + cup.meshes.length);
  assert.equal(load.files.length, 1);
  const { data, keys } = load.files[0];
  assert.equal(data.toString("latin1", 0, 4), "glTF");
  assert.equal(data.readUInt32LE(8), data.length);
  const long = data.readUInt32LE(12);
  const doc = JSON.parse(data.toString("utf8", 20, 20 + long));
  assert.deepEqual(
    doc.nodes.map((n: { name: string }) => n.name),
    keys,
  );
  assert.deepEqual(Object.keys(doc.meshes[0].primitives[0].attributes), [
    "POSITION",
    "NORMAL",
    "COLOR_0",
  ]);
  const bin = 20 + long + 8;
  for (const m of doc.meshes) {
    const { attributes, indices } = m.primitives[0];
    const at = doc.accessors[attributes.POSITION];
    const faces = doc.accessors[indices];
    const start = bin + doc.bufferViews[faces.bufferView].byteOffset;
    for (let i = 0; i < faces.count; i++)
      assert.ok(data.readUInt16LE(start + i * 2) < at.count);
    // Around its own middle, so the game puts it where the figure wants it.
    for (let k = 0; k < 3; k++)
      assert.ok(Math.abs(at.min[k] + at.max[k]) < 0.002);
  }
  assert.throws(
    () =>
      stockOf({
        Big: { ...cup, meshes: [{ ...cup.meshes[0], faces: 20_001 }] },
      }),
    /20000|range|out of/i,
  );
});

test("a picture is a PNG somebody else can read", () => {
  const file = png(2, 1, red);
  assert.equal(file.toString("latin1", 1, 4), "PNG");
  assert.equal(file.readUInt32BE(16), 2);
  const size = file.readUInt32BE(33);
  assert.equal(file.toString("latin1", 37, 41), "IDAT");
  assert.deepEqual([...inflateSync(file.subarray(41, 41 + size))], [0, ...red]);
  assert.throws(() => png(2, 2, red), /Four bytes/);
});

test("uploads once, remembers every file and never sends the key elsewhere", async () => {
  const dir = mkdtempSync(join(tmpdir(), "rb-up-"));
  try {
    const file = join(dir, "ledger.json");
    const seen: string[] = [];
    let last = 100;
    const keys = loadOf(stock).files[0].keys;
    const base = {
      key: "fixture",
      creator: "user:7",
      file,
      name: "Test",
      pause: async () => {},
      read: () => Object.fromEntries(keys.map((k, i) => [k, String(900 + i)])),
    };
    const send =
      (broken?: string) => async (url: string, init: RequestInit) => {
        const headers = new Headers(init.headers);
        seen.push((init.method ?? "GET") + " " + url);
        if (url.includes("rbxcdn")) {
          assert.equal(headers.get("x-api-key"), null);
          return new Response(new Uint8Array(4));
        }
        assert.ok(url.startsWith("https://apis.roblox.com/"));
        assert.equal(headers.get("x-api-key"), "fixture");
        if (url.includes("asset-delivery"))
          return Response.json({
            location: broken ?? "https://sc0.rbxcdn.com/abc",
          });
        if (init.method === "POST") {
          const said = JSON.parse(
            (init.body as FormData).get("request") as string,
          );
          assert.deepEqual(said.creationContext, { creator: { userId: "7" } });
          return Response.json({ path: "operations/op-" + said.assetType });
        }
        return Response.json({
          path: "operations/op",
          done: true,
          response: { assetId: String(++last) },
        });
      };
    await assert.rejects(
      upload(stock, { ...base, send: send("https://evil.example/a") }),
      /Unexpected address/,
    );
    assert.equal(existsSync(file), false);
    await assert.rejects(
      upload(stock, { ...base, send: send(), read: () => ({}) }),
      /no name/,
    );
    const ledger = await upload(stock, { ...base, send: send() });
    assert.deepEqual(readLedger(file), ledger);
    assert.equal(Object.keys(ledger.images).length, 1);
    // Nothing left to do: not one request more.
    const before = seen.length;
    await upload(stock, { ...base, send: send() });
    assert.equal(seen.length, before);
    assert.equal(loadOf(stock, ledger).there, keys.length + 1);
    // A sound goes up once and comes into the game under its name.
    const heard = {
      ...stock,
      sounds: [{ name: "Creak", key: "a".repeat(24), data: Buffer.from("x") }],
    };
    const more = await upload(heard, { ...base, send: send() });
    assert.equal(seen.at(-2), "POST https://apis.roblox.com/assets/v1/assets");
    assert.equal(
      bookOf(heard, more).book.sound.Creak,
      more.sounds!["a".repeat(24)],
    );
    assert.deepEqual(bookOf(heard, ledger).book.sound, {});
    const after = seen.length;
    await upload(heard, { ...base, send: send() });
    assert.equal(seen.length, after);
    await assert.rejects(
      upload(stock, { ...base, creator: "user:8", send: send() }),
      /another account/,
    );
    await assert.rejects(
      upload(stock, { ...base, key: "", send: send() }),
      /Missing key/,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the game only gets what is really uploaded", () => {
  const dir = mkdtempSync(join(tmpdir(), "rb-book-"));
  try {
    const figures = join(dir, "src", "shared", "Figures");
    mkdirSync(figures, { recursive: true });
    for (const n of ["Crate", "Twin", "Cup"]) {
      writeFileSync(join(figures, n + ".json"), JSON.stringify({ parts: 1 }));
      writeFileSync(join(figures, n + "_1.txt"), "AAAA");
    }
    const cups = new Set(
      stock.pieces
        .filter((p) => p.name.startsWith("figure/Cup/"))
        .map((p) => p.key),
    );
    const ledger = {
      creator: "user:7",
      meshes: Object.fromEntries([...cups].map((k, i) => [k, String(50 + i)])),
      images: {},
    };
    const { book, whole } = bookOf(stock, ledger);
    assert.deepEqual(whole, ["Cup"]);
    assert.deepEqual(book.image, {});
    assert.deepEqual(bakeInto(dir, stock, ledger), { whole: 1, figures: 3 });
    // Cup needs no drawing any more, the others still do.
    assert.equal(existsSync(join(figures, "Cup_1.txt")), false);
    assert.equal(existsSync(join(figures, "Crate_1.txt")), true);
    assert.equal(
      JSON.parse(readFileSync(join(figures, "Cup.json"), "utf8")).parts,
      0,
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
