import type { Crafted } from "./craft.ts";
import { layouts, styles } from "./architecture.ts";
import { activities, activityAssets, destinations } from "./activities.ts";
import { districtAssets } from "./district.ts";
import {
  exterior,
  validateExterior,
  checkGrade,
  outdoorAssets,
} from "./exterior.ts";
import { collection } from "./collection.ts";
import { Place, placeAssets } from "./places.ts";
import {
  type Form,
  forms,
  hull,
  materials,
  meshOf,
  pose,
  type Tilt,
} from "./shapes.ts";
import {
  Area,
  Site,
  areaCenter,
  buildSite,
  facingOf,
  headingOf,
  siteProblems,
} from "./site.ts";
import { furnish } from "./furnish.ts";
import { composedModels, conceptOf } from "./interiors.ts";
import { readFileSync } from "node:fs";
import { z } from "zod";

import { Thing } from "./things.ts";
import { type Openings, arrange, dressing, yardMast } from "./layout.ts";
const key = z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,39}$/);
const grid = z.int().min(-240).max(240);
const vec = z.tuple([z.number(), z.number(), z.number()]);
const asset = z.object({
  key,
  id: z.union([z.int().positive(), z.string().regex(/^local:[a-z0-9-]+$/)]),
  type: z.enum(["model", "sound", "animation", "image"]),
  mount: z.enum(["floor", "wall", "surface", "ceiling", "decal"]).optional(),
  tags: z.array(z.string()).min(1),
  source: z.string().min(1),
  license: z.string().min(1),
  verified: z.boolean(),
  preview: z.string().min(1),
  size: vec,
  parts: z
    .array(
      z.object({
        name: key,
        offset: vec,
        size: vec.refine((v) => v.every((n) => n > 0)),
        color: vec.refine((v) => v.every((n) => n >= 0 && n <= 1)),
        material: z.enum(materials).optional(),
        form: z.enum(forms).optional(),
        tilt: vec.optional(),
      }),
    )
    .max(64)
    .refine((parts) => new Set(parts.map((p) => p.name)).size === parts.length)
    .optional(),
});
function loadManifest() {
  const all = z
    .array(asset)
    .parse(
      JSON.parse(
        readFileSync(
          new URL("../assets/manifest.json", import.meta.url),
          "utf8",
        ),
      ).concat(collection),
    );
  if (new Set(all.map((a) => a.key)).size !== all.length)
    throw Error("Duplicate asset key");
  return all;
}
export const manifest = loadManifest();
export function assetsFor(keys: string[], places: Place[] = []) {
  const own = placeAssets(places);
  const taken = own.find(
    (m, i) =>
      manifest.some((a) => a.key === m.key) ||
      own.findIndex((o) => o.key === m.key) !== i,
  );
  if (taken) throw Error("Place model name already in use: " + taken.key);
  const all = [...manifest, ...own];
  return Object.fromEntries(
    keys.map((k) => {
      const row = all.find((a) => a.key === k);
      if (
        !row?.verified ||
        (row.type !== "model" && typeof row.id !== "number")
      )
        throw Error("Unapproved asset: " + k);
      return [k, row] as const;
    }),
  );
}

export const World = z.object({
  outdoor: z
    .object({
      natural: z.boolean().optional(),
      spacing: z.int().min(112).max(200).default(160),
      width: z.int().min(10).max(24).default(18),
      style: z.enum(["coast", "sky"]).default("coast"),
    })
    .optional(),
  /** Free outdoor world. Rooms become areas, routes connect them. */
  site: Site.optional(),
  seed: z.int().min(0).max(2147483647).optional(),
  spawn: key,
  /** First view after spawning, in quarter turns clockwise from north (-Z). */
  facing: z.int().min(0).max(3).optional(),
  patrol: z.array(key).default([]),
  /** Original designs for kinds of places the engine has no concept for. */
  places: z.array(Place).max(12).optional(),
  rooms: z
    .array(
      z.object({
        id: key,
        sign: z
          .string()
          .trim()
          .min(1)
          .max(28)
          .regex(/^[^<>\r\n]+$/)
          .optional(),
        floor: grid.optional(),
        layout: z.enum(layouts).optional(),
        architecture: z.enum(styles).optional(),
        activity: z.enum(activities).optional(),
        building: z.enum(["pavilion", "workshop", "studio"]).optional(),
        pad: z.int().min(64).max(96).optional(),
        x: grid,
        z: grid,
        kind: z.enum(["room", "hall", "yard"]),
        area: Area.optional(),
        /** Parts that rules and generated mechanics act on. */
        things: z.array(Thing).max(24).optional(),
        light: z.number().min(0).max(10),
        ambience: key.optional(),
        finish: z.enum(["tile", "utility", "plain"]).optional(),
        openAir: z.boolean().optional(),
        dressing: dressing.optional(),
        prop: key.optional(),
        hide: z.boolean().default(false),
        pickup: key.optional(),
      }),
    )
    .min(1)
    .max(64),
  links: z
    .array(
      z.object({
        from: key,
        to: key,
        bend: z.int().min(-18).max(18).optional(),
        lift: z.boolean().optional(),
        lock: key.optional(),
      }),
    )
    .max(128),
});
export type World = z.infer<typeof World>;
type Room = World["rooms"][number];
const span = 32;
const at = (r: Room, step = span) => [r.x * step, r.z * step];

/**
 * Walls without a door as quarter turns, and the lines on which a player who
 * enters must see a locked door or something to collect.
 */
export function openings(w: World, r: World["rooms"][number]): Openings {
  const doors = w.links
    .filter((l) => !l.lift && (l.from === r.id || l.to === r.id))
    .map((l) => {
      const o = w.rooms.find((n) => n.id === (l.from === r.id ? l.to : l.from));
      const side = [
        (o?.z ?? r.z) < r.z,
        (o?.x ?? r.x) > r.x,
        (o?.z ?? r.z) > r.z,
        (o?.x ?? r.x) < r.x,
      ].indexOf(true);
      return { side, locked: !!l.lock && l.from === r.id };
    });
  const at = (side: number, distance: number, offset = 0) =>
    [
      [offset, -distance],
      [distance, offset],
      [offset, distance],
      [-distance, offset],
    ][side];
  return {
    places: w.places,
    closed: [0, 1, 2, 3].filter((s) => !doors.some((d) => d.side === s)),
    sights: [
      ...(r.pickup
        ? doors
            .filter((d) => d.side >= 0)
            .flatMap((d) =>
              [-0.8, 0, 0.8].map((o) => [
                ...at(d.side, 13.5),
                -10 + o,
                -9 - o,
                3.2,
              ]),
            )
        : []),
      ...(r.hide
        ? doors
            .filter((d) => d.side >= 0)
            .map((d) => [...at(d.side, 13.5), -10, 7.4, 4])
        : []),
      ...doors
        .filter((d) => d.locked && d.side >= 0)
        .flatMap(({ side }) =>
          doors
            .filter((d) => d.side >= 0 && d.side !== side)
            .flatMap((d) =>
              [-2.6, 0, 2.6].map((o) => [
                ...at(d.side, 13.5),
                ...at(side, 15, o),
                4.5,
              ]),
            ),
        ),
    ],
  };
}
/** Furnished 32 stud squares of a room. Only areas of a site have several. */
export function tiles(w: World, r: Room) {
  if (!r.area) return [{ room: r, x: 0, z: 0 }];
  if (!conceptOf(r, w.places)) return [];
  const [nx, nz] = [r.area.width, r.area.depth].map((s) => Math.floor(s / 32));
  return Array.from({ length: nx * nz }, (_, i) => ({
    room: {
      ...r,
      area: undefined,
      prop: undefined,
      x: i % nx,
      z: Math.floor(i / nx),
    },
    x: ((i % nx) - (nx - 1) / 2) * 32,
    z: (Math.floor(i / nx) - (nz - 1) / 2) * 32,
    // A prop stands in the middle, the way in stays free.
  })).filter(
    (t) => !r.prop || nx * nz < 3 || Math.max(Math.abs(t.x), Math.abs(t.z)) > 8,
  );
}
/** Everything placed in a room, relative to its center. */
export function furnishings(
  w: World,
  r: Room,
  assets: ReturnType<typeof assetsFor>,
) {
  if (!r.area) return arrange(r, assets, w.seed, openings(w, r));
  const [fx, , fz] = headingOf(r.area.turn);
  const reach = (fx ? r.area.width : r.area.depth) / 2;
  return tiles(w, r).flatMap((t, i) =>
    arrange(t.room, assets, (w.seed ?? 0) + i, {
      closed: [],
      sights: [],
      places: w.places,
    })
      .map((e) => ({
        ...e,
        id: "T" + i + e.id,
        box: { ...e.box, x: e.box.x + t.x, z: e.box.z + t.z },
        parts: e.parts.map((p) => ({
          ...p,
          name: p.name.replace("Item_", "Item_T" + i),
          position: [p.position[0] + t.x, p.position[1], p.position[2] + t.z],
        })),
      }))
      .filter(({ box }) => {
        const out = box.x * fx + box.z * fz;
        const side = Math.abs(box.x * fz - box.z * fx);
        const half = Math.max(box.w, box.d) / 2;
        return side > 5 + half || out < -half || out > reach + half;
      }),
  );
}
export function validateWorld(w: World, keys: string[]) {
  const issues = siteProblems(w);
  if (issues.length) throw Error("Site: " + issues.slice(0, 6).join("; "));
  if (
    !w.site &&
    w.rooms.some((r) => Math.max(Math.abs(r.x), Math.abs(r.z)) > 32)
  )
    throw Error("Rooms must stay within 32 cells of the origin");
  validateExterior(w);
  const rooms = new Map(w.rooms.map((r) => [r.id, r]));
  if (new Set(w.places?.map((p) => p.id)).size !== (w.places?.length ?? 0))
    throw Error("Duplicate place design");
  const needed = [
    ...new Set([
      ...keys,
      ...w.rooms.flatMap((r) =>
        r.activity
          ? [...activityAssets(r.activity), "StandingLamp", "Ficus"]
          : [],
      ),
      ...(w.outdoor ? outdoorAssets : []),
      ...(w.site?.scatter ?? []).filter((k) => !w.site?.models?.[k]),
      ...(w.rooms.some((r) => r.building) ? districtAssets : []),
      ...w.rooms.flatMap((r) => [
        ...(r.area
          ? []
          : furnish(r, w.seed ?? 0, w.places).map((i) => i.model)),
        ...tiles(w, r).flatMap((t, i) =>
          composedModels(t.room, (w.seed ?? 0) + (r.area ? i : 0), w.places),
        ),
      ]),
    ]),
  ];
  const assets = assetsFor(needed, w.places);
  if (
    rooms.size !== w.rooms.length ||
    new Set(w.rooms.map((r) => [r.x, r.z, r.floor ?? 0].join())).size !==
      rooms.size
  )
    throw Error("Room overlap or duplicate name");
  const spawn = rooms.get(w.spawn);
  if (!spawn) throw Error("Missing spawn");
  for (const r of w.rooms) {
    if ((r.layout || r.architecture) && !r.building)
      throw Error("Architecture requires a building");
    if (r.activity && !r.building) throw Error("Activity requires a building");
    if (
      r.prop &&
      (assets[r.prop]?.type !== "model" || !assets[r.prop].parts?.length)
    )
      throw Error("Missing model " + r.prop);
    if (r.ambience && assets[r.ambience]?.type !== "sound")
      throw Error("Missing sound " + r.ambience);
  }
  for (const k of w.site?.scatter ?? [])
    if (
      !w.site?.models?.[k] &&
      (assets[k].type !== "model" || assets[k].mount !== "floor")
    )
      throw Error("Scatter needs floor models: " + k);
  if (
    w.rooms.some((r) => r.openAir) &&
    (w.rooms.length !== 1 || spawn.kind !== "yard" || spawn.floor)
  )
    throw Error("Open apron requires a single ground-level yard");
  let count = 0;
  for (const r of w.rooms)
    for (const entry of furnishings(w, r, assets)) count += entry.parts.length;
  if (count > 9000) throw Error("Furnishing part budget exceeded");
  // Areas are connected by open ground and routes, checked above.
  if (w.site) {
    if (w.patrol.some((id) => !rooms.has(id) || id === w.spawn))
      throw Error("Unsafe patrol");
    return assets;
  }
  const edges = new Set<string>();
  for (const { from, to, lift, lock } of w.links) {
    const a = rooms.get(from),
      b = rooms.get(to),
      id = [from, to].sort().join("/");
    if (
      !a ||
      !b ||
      (lift
        ? lock ||
          a.x !== b.x ||
          a.z !== b.z ||
          (a.floor ?? 0) === (b.floor ?? 0)
        : (!w.outdoor && (a.floor ?? 0) !== (b.floor ?? 0)) ||
          Math.abs(a.x - b.x) + Math.abs(a.z - b.z) !== 1) ||
      edges.has(id)
    )
      throw Error("Invalid dock " + id);
    if (
      lift &&
      [from, to].some(
        (k) =>
          w.links.filter((l) => l.lift && (l.from === k || l.to === k)).length >
          1,
      )
    )
      throw Error("Ambiguous lift " + id);
    if (w.outdoor) checkGrade(a, b, w.outdoor.spacing);
    edges.add(id);
  }
  // Unlocking is monotone. Each new reachable room can supply a missing key.
  const seen = new Set([w.spawn]);
  let n = 0;
  while (seen.size > n) {
    n = seen.size;
    const held = new Set([...seen].map((id) => rooms.get(id)?.pickup));
    for (const { from, to, lock } of w.links) {
      if (lock && !held.has(lock)) continue;
      if (seen.has(from)) seen.add(to);
      if (seen.has(to)) seen.add(from);
    }
  }
  if (seen.size !== rooms.size)
    throw Error("Unreachable rooms or key behind lock");
  for (const id of w.patrol) {
    if (!rooms.has(id) || id === w.spawn) throw Error("Unsafe patrol");
  }
  if (
    w.patrol.length &&
    (!w.rooms.some((r) => r.hide) ||
      !w.links.some((l) => l.from === w.patrol[0] || l.to === w.patrol[0]))
  )
    throw Error("Missing escape route");
  return assets;
}

type Node = Record<string, unknown>;
// Door headers are axis-aligned. Each face points back into the departing room.
function wayfinding(text: string, dx: number, dz: number, restricted: boolean) {
  const accent = restricted ? [1, 0.73, 0.28] : [0.61, 0.95, 0.88];
  return {
    $className: "SurfaceGui",
    $properties: {
      Face: dx > 0 ? "Left" : dx < 0 ? "Right" : dz > 0 ? "Front" : "Back",
      AlwaysOnTop: false,
      LightInfluence: 0.15,
      SizingMode: "FixedSize",
      CanvasSize: [512, 192],
    },
    Destination: {
      $className: "TextLabel",
      $properties: {
        Size: {
          UDim2: [
            [0.94, 0],
            [0.74, 0],
          ],
        },
        Position: {
          UDim2: [
            [0.03, 0],
            [0.13, 0],
          ],
        },
        BackgroundColor3: [0.035, 0.085, 0.095],
        Text: text,
        Font: "GothamBold",
        TextColor3: accent,
        TextScaled: true,
        TextWrapped: true,
      },
    },
  };
}

/** Text on a coloured board, white with a dark outline so any color works. */
function boardText(text: string, font = "GothamBlack") {
  const sign = wayfinding(text, 0, 1, false);
  const label = sign.Destination as Node;
  return {
    ...sign,
    Destination: {
      ...label,
      $properties: {
        ...(label.$properties as Node),
        BackgroundTransparency: 1,
        Font: font,
        TextColor3: [1, 1, 1],
      },
      Outline: {
        $className: "UIStroke",
        $properties: { Color: [0.07, 0.09, 0.13], Thickness: 5 },
      },
    },
  };
}
export function workspaceFor(
  w: World,
  keys: string[],
  font?: string,
  skins = false,
  joined?: Record<string, Crafted>,
) {
  const catalog = validateWorld(w, keys);
  const map: Node = { $className: "Folder" };
  if (w.site) {
    buildSite(w, map, {
      skins,
      joined,
      assets: catalog,
      sign: (text) => boardText(text, font),
      furnishings: (r) => furnishings(w, r, catalog),
      paving: (r) => conceptOf(r, w.places)?.floor,
    });
    const home = w.rooms.find((r) => r.id === w.spawn)!;
    const area = home.area!;
    const [ox, , oz] = headingOf(area.turn);
    const out = (ox ? area.width : area.depth) / 2 - 8;
    const [x, y, z] = areaCenter(w.site, home);
    // A floor plan says where one begins: the spot Start, looking the way it turns.
    // The start area may name its own place: the spot Arrive.
    const start =
      area.role === "building"
        ? area.building?.spots.Start
        : area.spots?.Arrive;
    if (start) {
      const [ax, , az] = headingOf(area.turn);
      const [sx, sz, high = 0, turn = 0] = start;
      const look = ((area.turn * 90 + turn) * Math.PI) / 180;
      return {
        Map: map,
        SpawnLocation: spawnAt(
          [x - sx * az - sz * ax, y - 0.2 + high, z + sx * ax - sz * az],
          [Math.sin(look), 0, -Math.cos(look)],
        ),
      };
    }
    return {
      Map: map,
      SpawnLocation: spawnAt(
        [x + ox * out, y - 0.2, z + oz * out],
        headingOf(facingOf(w)),
      ),
    };
  }
  const grey = [0.35, 0.42, 0.43],
    warm = [0.94, 0.64, 0.22];
  for (const r of w.rooms) {
    const [x, z] = at(r, w.outdoor?.spacing);
    // Frames, crowns and the ceiling belong to the design of the room.
    const paving = conceptOf(r, w.places)?.floor;
    const trim = paving?.dado.map((c) => c * 0.62) ?? [0.11, 0.27, 0.26];
    const model: Node = { $className: "Model" };
    map[r.id] = model;
    function box(
      name: string,
      pos: number[],
      size: number[],
      color = grey,
      material = "Concrete",
      marker = false,
      form?: Form,
      tilt?: Tilt,
    ) {
      const { shape, size: dims, rotation } = pose(form, size, tilt);
      const part: Node = {
        $className: "Part",
        $properties: {
          Anchored: true,
          Size: dims,
          ...(shape ? { Shape: shape } : {}),
          CFrame: [
            x + pos[0],
            pos[1] + 16 * (r.floor ?? 0),
            z + pos[2],
            ...rotation,
          ],
          Color: color,
          Material: material,
          ...(marker
            ? {
                CanCollide: false,
                CanQuery: false,
                CanTouch: false,
                Transparency: 1,
                CastShadow: false,
              }
            : {}),
        },
        ...meshOf(form),
      };
      model[name] = part;
      return part;
    }
    if (w.outdoor) {
      exterior(w, r, catalog, box);
      if (r.activity) {
        // Front is local -Z after the whole facade is rotated toward the road.
        (model.House_Header as Node).Sign = wayfinding(
          destinations[r.activity],
          0,
          1,
          false,
        );
      }
      const size = (r.pad ?? 48) - 1;
      box("Zone", [0, 5, 0], [size, 10, size], grey, "Concrete", true);
      for (const name of ["Audio", "Camera", "Waypoint", "Lamp"])
        box(
          name,
          [0, name === "Waypoint" ? 3 : 10, 0],
          [1, 1, 1],
          warm,
          "Concrete",
          true,
        );
      continue;
    }
    box(
      "Floor",
      [0, -0.5, 0],
      [32, 1, 32],
      paving?.base ?? [0.2, 0.24, 0.25],
      paving?.material,
    );
    if (paving && r.kind !== "hall")
      for (const [name, x, z, w, d] of [
        ["AisleX", 0, 0, 30.6, 6],
        ["AisleNorth", 0, -9.15, 6, 12.3],
        ["AisleSouth", 0, 9.15, 6, 12.3],
      ] as const)
        Object.assign(
          box(name, [x, 0, z], [w, 0.03, d], paving.aisle, paving.material)
            .$properties as Node,
          {
            CanCollide: false,
            CanQuery: false,
            CanTouch: false,
            CastShadow: false,
          },
        );
    if (r.finish === "tile") {
      for (let i = 0; i < 7; i++) {
        for (const across of [true, false]) {
          const coordinate = (i - 3) * 4;
          const seam = box(
            (across ? "TileX" : "TileZ") + i,
            [
              across ? coordinate : 0,
              paving ? 0.01 : -0.003,
              across ? 0 : coordinate,
            ],
            across ? [0.055, 0.05, 30] : [30, 0.05, 0.055],
            paving ? paving.base.map((c) => c * 0.62) : [0.09, 0.14, 0.15],
          );
          Object.assign(seam.$properties as Node, {
            CanCollide: false,
            CanQuery: false,
            CanTouch: false,
            CastShadow: false,
          });
        }
      }
    }
    if (r.kind !== "yard")
      box(
        "Ceiling",
        [0, 12.5, 0],
        [32, 1, 32],
        paving?.wall.map((c) => c * 0.75),
      );
    if (r.kind === "yard") {
      // No ceiling to hang from. The mast stands clear of the walkways.
      box(
        "LampMast",
        [yardMast, 5.8, yardMast],
        [0.5, 11.6, 0.5],
        trim,
        "Metal",
      );
      box("Lamp", [yardMast + 2.2, 11.4, yardMast], [5, 0.2, 1], warm, "Neon");
    } else box("Lamp", [0, 11.88, 0], [5, 0.24, 1], warm, "Neon");
    box("Zone", [0, 5, 0], [31, 10, 31], grey, "Concrete", true);
    for (const [name, dx, y, dz] of [
      ["Audio", 0, 8, 0],
      ["Camera", 6, 7, 10],
      ["Waypoint", 0, 3, 0],
    ] as const)
      box(name, [dx, y, dz], [1, 1, 1], grey, "Concrete", true);
    if (r.hide) {
      // Keep an empty cavity around the anchored avatar and a clear view out.
      box("Locker", [-11, 4, 8.12], [5, 8, 0.24], trim, "Metal");
      box("LockerBack", [-11, 4, 11.88], [5, 8, 0.24], trim, "Metal");
      for (const offset of [-2.38, 2.38])
        box(
          offset < 0 ? "LockerLeft" : "LockerRight",
          [-11 + offset, 4, 10],
          [0.24, 8, 3.52],
          trim,
          "Metal",
        );
      box("LockerTop", [-11, 7.86, 10], [4.52, 0.24, 3.52], grey, "Metal");
      for (let i = 0; i < 3; i++)
        box(
          "Vent" + i,
          [-11, 5.9 + i * 0.36, 7.94],
          [3.2, 0.17, 0.12],
          [0.04, 0.09, 0.1],
          "Metal",
        );
      box("Latch", [-10, 4, 7.9], [0.3, 1, 0.3], warm, "Metal");
      box("Inside", [-11, 3, 10], [1, 1, 1], grey, "Concrete", true);
      box("Peek", [-11, 5, 7.5], [1, 1, 1], grey, "Concrete", true);
    }
    if (r.pickup) {
      box("Stand", [-10, 1.5, -9], [4, 3, 3], trim, "Metal");
      box("Card", [-10, 3.2, -9], [1.7, 0.3, 1], warm, "Neon");
    }
    if (r.prop)
      for (const p of catalog[r.prop].parts!) {
        const [a, b, c] = p.offset;
        if (
          Math.abs(a) + hull(p)[0] / 2 > 4 ||
          Math.abs(c) + hull(p)[2] / 2 > 5 ||
          b - hull(p)[1] / 2 < 0 ||
          b + hull(p)[1] / 2 > 10
        )
          throw Error("Prop outside reserved area");
        box(
          "Prop" + p.name,
          [10 + a, b, -7 + c],
          p.size,
          p.color,
          p.material ?? "Metal",
          false,
          p.form,
          p.tilt,
        );
      }
    for (const entry of furnishings(w, r, catalog)) {
      for (const p of entry.parts) {
        const part = box(
          p.name,
          p.position,
          p.size,
          p.color,
          p.material,
          false,
          p.form,
          p.tilt,
        );
        if (entry.flat) (part.$properties as Node).CanCollide = false;
      }
    }
    if (w.links.some((l) => l.lift && (l.from === r.id || l.to === r.id))) {
      const call = box(
        "LiftCall",
        [2.7, 2.1, 3],
        [0.42, 4.2, 0.42],
        trim,
        "Metal",
      );
      (call.$properties as Node).CanCollide = false;
      const link = w.links.find(
        (l) => l.lift && (l.from === r.id || l.to === r.id),
      )!;
      const to = w.rooms.find(
        (t) => t.id === (link.from === r.id ? link.to : link.from),
      )!;
      const header = box(
        "LiftLintel",
        [2.7, 5.1, 3],
        [3.6, 1.35, 0.2],
        trim,
        "Metal",
      );
      (header.$properties as Node).CanCollide = false;
      if (to.sign) header.Sign = wayfinding(to.sign, 0, 1, false);
      const light = box(
        "LiftGlow",
        [2.7, 4.3, 3],
        [0.44, 0.2, 0.44],
        warm,
        "Neon",
      );
      (light.$properties as Node).CanCollide = false;
    }
    if (r.openAir && r.kind === "yard") continue;
    for (const [dir, dx, dz] of [
      ["East", 1, 0],
      ["West", -1, 0],
      ["South", 0, 1],
      ["North", 0, -1],
    ] as const) {
      const neighbor = w.rooms.find(
        (b) =>
          (r.floor ?? 0) === (b.floor ?? 0) &&
          b.x === r.x + dx &&
          b.z === r.z + dz,
      );
      const link =
        neighbor &&
        w.links.find(
          (l) =>
            (l.from === r.id && l.to === neighbor.id) ||
            (l.to === r.id && l.from === neighbor.id),
        );
      const depth = r.kind === "hall" ? 8 : 15.5;
      const side = (
        n: string,
        offset: number,
        width: number,
        h: number,
        y: number,
        d: number,
        color: number[],
      ) =>
        box(
          dir + n,
          [dx ? dx * d : offset, y, dz ? dz * d : offset],
          dx ? [1, h, width] : [width, h, 1],
          color,
        );
      const wall = (n: string, o: number, width: number) => {
        side(n, o, width, 12, 6, 15.5, paving?.wall ?? grey);
        // Trims end short of the wall. Flush ends flicker at every doorway.
        width -= 0.1;
        if (r.finish === "tile" || r.finish === "utility") {
          side(n + "Skirt", o, width, 0.46, 0.24, 15.37, [0.07, 0.15, 0.16]);
          side(
            n + "Dado",
            o,
            width,
            3.2,
            2.09,
            15.44,
            paving?.dado ??
              (r.finish === "tile" ? [0.21, 0.34, 0.35] : [0.22, 0.25, 0.3]),
          );
          side(
            n + "Rail",
            o,
            width,
            0.13,
            4.37,
            15.38,
            r.finish === "tile" ? [0.71, 0.56, 0.28] : warm,
          );
          side(n + "Crown", o, width, 0.36, 11.78, 15.36, trim);
        }
        side(n + "Band", o, width, 0.6, 4, 15.4, trim);
      };
      if (link) {
        wall("Left", -10, 12);
        wall("Right", 10, 12);
        const header = side("Lintel", 0, 8, 3, 10.5, 15.5, trim);
        if (neighbor?.sign)
          header.Sign = wayfinding(neighbor.sign, dx, dz, !!link.lock);
        if (link.lock && link.from === r.id)
          side("Door", 0, 8, 9, 4.5, 15.5, trim);
        // Solid returns keep a corridor narrow beside its side doors and carry
        // the wall-mounted furnishings.
        if (depth < 15 && !r.hide && !r.prop && !r.pickup && !dx)
          for (const offset of [-9.5, 9.5])
            box(
              dir + (offset < 0 ? "ReturnLeft" : "ReturnRight"),
              [offset, 6, dz * 11.25],
              [11, 12, 7.5],
              trim,
            );
      } else {
        wall("Wall", 0, 32);
        if (depth < 15 && !r.hide && !r.prop && !r.pickup && !dx)
          side("Partition", 0, 28, 12, 6, depth, trim);
      }
    }
  }
  if (
    w.outdoor &&
    w.rooms.reduce((n, r) => n + Object.keys(map[r.id] as Node).length - 1, 0) >
      3500
  )
    throw Error("Outdoor part budget exceeded");
  const [x, z] = at(
    w.rooms.find((r) => r.id === w.spawn)!,
    w.outdoor?.spacing,
  );
  return {
    ...(w.rooms.some((r) => r.openAir)
      ? {
          Apron: {
            $className: "Part",
            $properties: {
              Anchored: true,
              Size: [512, 1, 512],
              CFrame: [0, -0.52, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1],
              Material: "Concrete",
              Color: grey,
            },
          },
        }
      : {}),
    Map: map,
    SpawnLocation: spawnAt(
      [x, 16 * (w.rooms.find((r) => r.id === w.spawn)?.floor ?? 0) - 0.5, z],
      headingOf(w.facing ?? 0),
    ),
  };
}
function spawnAt(position: number[], [lookX, , lookZ]: number[]) {
  return {
    $className: "SpawnLocation",
    $properties: {
      Anchored: true,
      Size: [8, 1, 8],
      CFrame: [...position, -lookZ, 0, -lookX, 0, 1, 0, lookX, 0, -lookZ].map(
        (n) => n + 0,
      ),
      Duration: 0,
      Transparency: 1,
      CanCollide: false,
    },
  };
}
