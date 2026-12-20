import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { landscape } from "./landscape.ts";
import { validateWorld, workspaceFor } from "./world.ts";
import { writeProject } from "./build.ts";
import { placeGate, rojoGate } from "./gates.ts";

test("seeded outdoor networks keep their cycle count and plots off through traffic", () => {
  for (let seed = 0; seed < 24; seed++) {
    const opts = {
      seed,
      loops: seed % 5,
      relief: seed % 4,
      style: seed % 2 ? ("sky" as const) : ("coast" as const),
    };
    const w = landscape(opts).world!;
    assert.deepEqual(w, landscape(opts).world);
    assert.equal(w.links.length - w.rooms.length + 1, opts.loops);
    const seen = new Set([w.spawn]);
    for (let i = 0; i < w.rooms.length; i++)
      for (const { from, to } of w.links) {
        if (seen.has(from)) seen.add(to);
        if (seen.has(to)) seen.add(from);
      }
    assert.equal(seen.size, w.rooms.length);
    assert.equal(w.rooms.filter((r) => r.pad).length, 6);
    for (const r of w.rooms.filter((r) => r.pad))
      assert.equal(
        w.links.filter((l) => l.to === r.id || l.from === r.id).length,
        1,
      );
  }
  const w = landscape({ seed: 83 }).world!;
  assert.deepEqual(workspaceFor(w, []), workspaceFor(structuredClone(w), []));
  assert.notDeepEqual(w.links, landscape({ seed: 84 }).world!.links);
});
test("reject impossible slopes, blocked plots and overbooked terrain", () => {
  assert.throws(() => landscape({ columns: 2, rows: 2, plots: 9 }), /capacity/);
  assert.throws(() => landscape({ columns: 2, rows: 2, loops: 2 }), /capacity/);
  const w = landscape({ relief: 0 }).world!;
  const a = w.rooms.find(
    (r) => w.links.filter((l) => l.from === r.id || l.to === r.id).length > 1,
  )!;
  a.floor = 4;
  assert.throws(() => validateWorld(w, []), /steep/);
  a.floor = 0;
  a.pad = 80;
  assert.throws(() => validateWorld(w, []), /through traffic/);
  delete a.pad;
  w.links[0].lock = "Key";
  assert.throws(() => validateWorld(w, []), /locked/);
});
test(
  "Lune checks both deck ends and clear lanes in the actual Rojo export",
  { skip: !process.env.RISEBRICK_TYPES },
  () => {
    const dir = mkdtempSync(join(tmpdir(), "deck-"));
    try {
      const spec = landscape({ seed: 44, loops: 3 });
      const result = writeProject(spec, join(dir, "project"));
      const file = join(result.projectDir, "default.project.json");
      const original = readFileSync(file, "utf8");
      const { from, to } = spec.world!.links[0];
      for (const failure of ["intact", "seam", "wall", "missing"]) {
        const data = JSON.parse(original);
        const node = data.tree.Workspace.Map[from];
        const road = node["Road_" + to];
        if (failure === "seam") road.$properties.CFrame[1] += 1;
        if (failure === "missing") delete node["Road_" + to];
        if (failure === "wall") {
          node.Barrier = structuredClone(node.Floor);
          node.Barrier.$properties.CFrame[1] += 3;
        }
        writeFileSync(file, JSON.stringify(data));
        const built = rojoGate(result);
        assert.ok(built.ok, built.findings.join());
        const inspected = placeGate(result);
        if (failure === "intact")
          assert.ok(inspected.ok, inspected.findings.join());
        else {
          assert.equal(inspected.ok, false);
          assert.match(
            inspected.findings.join(),
            failure === "seam"
              ? /Road seam/
              : failure === "wall"
                ? /Blocked road/
                : /invalid road/,
          );
        }
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);
test("natural landscapes keep slopes straight and entrances facing the street", () => {
  const faces = new Set<string>();
  for (let seed = 0; seed < 12; seed++) {
    const w = landscape({ seed, natural: true, plots: 6, buildings: 4 }).world!;
    const map = workspaceFor(w, []).Map as Record<string, any>;
    const rooms = new Map(w.rooms.map((r) => [r.id, r]));
    assert.equal(w.rooms.filter((r) => r.building).length, 4);
    for (const l of w.links) {
      const a = rooms.get(l.from)!,
        b = rooms.get(l.to)!;
      assert.equal(Boolean(l.bend), a.floor === b.floor);
      if (!b.building) continue;
      const dx = b.x - a.x,
        dz = b.z - a.z;
      faces.add(dx + "," + dz);
      const p = map[b.id].House_Walk.$properties;
      assert.equal(p.CanCollide, false);
      assert.equal(p.CFrame[0], 192 * b.x - (dx * b.pad!) / 4);
      assert.equal(p.CFrame[2], 192 * b.z - (dz * b.pad!) / 4);
    }
  }
  assert.equal(faces.size, 4);
  assert.throws(() => landscape({ plots: 2, buildings: 3 }), /More buildings/);
  const w = landscape({ natural: true, seed: 44 }).world!;
  w.links.find((l) => !l.bend)!.bend = 9;
  assert.throws(() => validateWorld(w, []), /level link/);
});
test(
  "export inspection rejects missing curve segments, detached paint and blocked entrances",
  { skip: !process.env.RISEBRICK_TYPES },
  () => {
    const dir = mkdtempSync(join(tmpdir(), "district-"));
    try {
      const spec = landscape({
        seed: 44,
        loops: 3,
        natural: true,
        buildings: 6,
      });
      const result = writeProject(spec, join(dir, "project"));
      const file = join(result.projectDir, "default.project.json");
      const original = readFileSync(file, "utf8");
      const { from, to } = spec.world!.links.find((l) => l.bend)!;
      for (const failure of ["ok", "segment", "skin", "entrance"]) {
        const data = JSON.parse(original),
          map = data.tree.Workspace.Map;
        if (failure === "segment") delete map[from]["Road_4_" + to];
        if (failure === "skin")
          map[from]["Deck_2_" + to].$properties.CFrame[2] += 2;
        if (failure === "entrance")
          map.Plot1.House_Header.$properties.CFrame[1] =
            map.Plot1.Floor.$properties.CFrame[1] + 3;
        writeFileSync(file, JSON.stringify(data));
        const built = rojoGate(result);
        assert.ok(built.ok, built.findings.join());
        const inspected = placeGate(result);
        if (failure === "ok")
          assert.ok(inspected.ok, inspected.findings.join());
        else
          assert.match(
            inspected.findings.join(),
            failure === "segment"
              ? /invalid road/
              : failure === "skin"
                ? /visible curve/
                : /Blocked entrance/,
          );
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);

test("bilingual activity briefs choose the same spaces and support every pad size", () => {
  const spec = landscape({
    brief: "Ein Café, Klinik, Werkstatt, Bibliothek und Flughafen",
    seed: 44,
  });
  const w = spec.world!;
  assert.deepEqual(
    w,
    landscape({
      brief: "Cafe, hospital, workshop, library and airport",
      seed: 44,
    }).world,
  );
  assert.deepEqual(
    w.rooms.filter((r) => r.activity).map((r) => r.activity),
    ["rest", "care", "repair", "research", "travel"],
  );
  assert.ok(spec.assets.includes("Computer") && spec.assets.includes("Mug"));
  assert.throws(() => landscape({ brief: "an empty field" }), /No recognized/);
  assert.throws(
    () => landscape({ brief: "clinic and cafe", buildings: 1 }),
    /Too few/,
  );
  for (const pad of [64, 79, 80, 96]) {
    const world = structuredClone(w);
    world.outdoor!.spacing = 192;
    for (const r of world.rooms) if (r.pad) r.pad = pad;
    const map = workspaceFor(world, spec.assets).Map as Record<string, any>;
    for (const r of world.rooms.filter((r) => r.activity)) {
      const plot = map[r.id];
      assert.ok(plot.House_Station && plot.House_Fixture1.Glow);
      const parts = Object.keys(plot).filter((k) => k.startsWith("House_Use_"));
      assert.ok(plot.House_Header.Sign.Destination.$properties.Text);
      assert.ok(parts.some((k) => k.startsWith("House_Use_20_")));
      for (const k of parts) {
        const p = plot[k].$properties;
        assert.ok(p.CFrame[1] - p.Size[1] / 2 >= 16 * (r.floor ?? 0) - 1e-5);
      }
      if (r.activity === "research") {
        const top = (key: string, side: number) =>
          parts
            .filter((k) => k.startsWith("House_Use_1_" + key + "_"))
            .map((k) => plot[k].$properties)
            .map((p) => p.CFrame[1] + (side * p.Size[1]) / 2);
        assert.ok(
          Math.abs(
            Math.max(...top("WritingDesk", 1)) -
              Math.min(...top("Computer", -1)),
          ) < 1e-5,
        );
      }
    }
  }
});

test(
  "export requires working stations, furnishing and a clear aisle to the rear",
  { skip: !process.env.RISEBRICK_TYPES },
  () => {
    const dir = mkdtempSync(join(tmpdir(), "activities-"));
    try {
      const spec = landscape({
        brief: "clinic",
        columns: 2,
        rows: 2,
        plots: 1,
        seed: 3,
      });
      const result = writeProject(spec, join(dir, "project"));
      const file = join(result.projectDir, "default.project.json"),
        original = readFileSync(file, "utf8");
      for (const error of [
        "",
        "Invalid activity station",
        "Missing furnishing",
        "Blocked entrance",
      ]) {
        const data = JSON.parse(original),
          p = data.tree.Workspace.Map.Plot1;
        if (error === "Invalid activity station") delete p.House_Station;
        if (error === "Missing furnishing")
          for (const k of Object.keys(p))
            if (k.startsWith("House_Use_0_")) delete p[k];
        if (error === "Blocked entrance") {
          const center = p.Floor.$properties.CFrame,
            station = p.House_Station.$properties.CFrame;
          const c = p.House_Header.$properties.CFrame;
          for (const i of [0, 2])
            c[i] = center[i] + (station[i] - center[i]) * 0.8;
          c[1] = center[1] + 4;
        }
        writeFileSync(file, JSON.stringify(data));
        assert.ok(rojoGate(result).ok);
        const gate = placeGate(result);
        if (error) assert.match(gate.findings.join(), new RegExp(error));
        else assert.ok(gate.ok, gate.findings.join());
      }
      spec.systems = spec.systems.filter((s) => s.id !== "ui/hud");
      assert.throws(
        () => writeProject(spec, join(dir, "invalid")),
        /Stations require/,
      );
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  },
);
