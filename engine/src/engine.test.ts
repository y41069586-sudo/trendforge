import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { slugify, writeProject } from "./build.ts";
import { ConfigError, loadLibrary, resolveConfig, resolveOrder, type LibrarySystem } from "./library.ts";
import { parseSpec, SpecError } from "./spec.ts";

const example = JSON.parse(
  readFileSync(new URL("../examples/horror-atmosphaere.json", import.meta.url), "utf8"),
);

test("example spec is valid", () => {
  const spec = parseSpec(example);
  assert.equal(spec.meta.title, "Verlassene Station");
  assert.deepEqual(spec.monetization, { gamePasses: [], products: [] });
});

test("spec rejects bad system ids and duplicate monetization keys", () => {
  assert.throws(() => parseSpec({ ...example, systems: [{ id: "Horror Jumpscare" }] }), SpecError);
  const pass = { key: "Vip", name: "VIP", description: "", priceRobux: 99, grants: "vip" };
  assert.throws(
    () => parseSpec({ ...example, monetization: { gamePasses: [pass, pass] } }),
    /doppelt: Vip/,
  );
});

test("library manifests load and match their folders", () => {
  const library = loadLibrary();
  for (const id of ["world/atmosphere", "core/signal", "core/state", "camera/sequence"]) assert.ok(library.has(id), id);
  for (const system of library.values()) assert.ok(system.summary.length > 20, `${system.id}: summary`);
});

test("config is checked against the manifest and defaults are filled", () => {
  const { config } = loadLibrary().get("world/atmosphere") as LibrarySystem;
  assert.deepEqual(resolveConfig(config, { preset: "horror" }, "x"), {
    preset: "horror",
    air: "#000000",
    brightness: 1,
    clouds: 0.5,
    fog: 0.5,
    depth: 0.5,
    style: "realistic",
    tint: "#ffffff",
  });
  assert.throws(() => resolveConfig(config, { preset: "scary" }, "x"), ConfigError);
  assert.throws(() => resolveConfig(config, { fog: 3 }, "x"), /höchstens 1/);
  assert.throws(() => resolveConfig(config, { glow: true }, "x"), /unbekanntes Feld/);
});

test("vector3 fields need exactly three numbers", () => {
  const { config } = loadLibrary().get("camera/sequence") as LibrarySystem;
  const point = (position: unknown) => ({ points: [{ name: "A", position, lookAt: [0, 0, 0] }] });
  assert.doesNotThrow(() => resolveConfig(config, point([1, 2, 3]), "x"));
  assert.throws(() => resolveConfig(config, point([1, 2]), "x"), /\[x, y, z\]/);
  assert.throws(() => resolveConfig(config, point([1, 2, "3"]), "x"), /\[x, y, z\]/);
});

test("dependencies load first, unknown ids and cycles fail", () => {
  const sys = (id: string, dependsOn: string[] = []) =>
    [id, { id, dependsOn } as unknown as LibrarySystem] as const;
  const library = new Map([sys("a/one", ["a/two"]), sys("a/two"), sys("b/x", ["b/y"]), sys("b/y", ["b/x"])]);
  assert.deepEqual(resolveOrder(["a/one"], library), ["a/two", "a/one"]);
  assert.throws(() => resolveOrder(["a/missing"], library), /gibt es nicht/);
  assert.throws(() => resolveOrder(["b/x"], library), /Zyklische/);
});

test("a system that names a model nobody drew is refused before the build", () => {
  const dir = join(mkdtempSync(join(tmpdir(), "tf-engine-")), "game");
  const car = (model: string) =>
    parseSpec({
      ...example,
      systems: [{ id: "vehicle/roadcar", config: { needles: [{ model }] } }],
    });
  assert.throws(() => writeProject(car("Nadel"), dir), /needles\[0\]\.model: no model Nadel/);
  assert.doesNotThrow(() => writeProject(car(""), dir));
});

test("project layout matches the runtime contract", () => {
  const dir = join(mkdtempSync(join(tmpdir(), "tf-engine-")), "game");
  const spec = parseSpec({
    ...example,
    custom: [{ name: "Intro", side: "client", purpose: "Test", source: "return {}" }],
  });
  const result = writeProject(spec, dir);
  assert.deepEqual(result.order, ["world/atmosphere", "custom/Intro"]);
  for (const file of [
    "src/shared/Boot.luau",
    "src/server/Boot.server.luau",
    "src/client/Boot.client.luau",
    "src/server/Systems/world/atmosphere.luau",
    "src/client/Systems/custom/Intro.luau",
  ]) {
    assert.ok(existsSync(join(dir, file)), file);
  }
  const config = JSON.parse(readFileSync(join(dir, "src/shared/Config.json"), "utf8"));
  assert.equal(config.systems["world/atmosphere"].preset, "horror");
  assert.deepEqual(config.order, result.order);
});

test("slugify handles umlauts", () => {
  assert.equal(slugify("Größte Fabrik der Welt!"), "grosste-fabrik-der-welt");
});
