import { z } from "zod";
import type { World } from "./world.ts";

/**
 * Things are the parts new mechanics act on: plates to stand on, levers, doors
 * with something behind them, lifts. core/rules and generated modules address
 * the main part as `T_<id>`.
 */
const key = z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,39}$/);
export const shapes = [
  "plate",
  "lever",
  "button",
  "orb",
  "block",
  "gate",
  "lift",
  "pool",
  "pad",
] as const;
export const Thing = z.strictObject({
  id: key,
  shape: z.enum(shapes),
  /** Studs from the center of the area, seen from its entrance. */
  x: z.number().min(-110).max(110),
  z: z.number().min(-110).max(110),
  color: z
    .string()
    .regex(/^[0-9a-f]{6}$/)
    .optional(),
  /** Text on the thing. */
  label: z.string().trim().min(1).max(28).optional(),
  /** Things in the same area this one acts on. A line on the floor shows it. */
  to: z.array(key).max(6).optional(),
});
export type Thing = z.infer<typeof Thing>;
type Shape = Thing["shape"];
/** Half extents along x and z, with room to walk around. */
export const reach: Record<Shape, [number, number]> = {
  plate: [6, 6],
  lever: [3, 3],
  button: [3, 3],
  orb: [3, 3],
  block: [5, 5],
  gate: [10, 8],
  lift: [7, 7],
  pool: [13, 13],
  pad: [6, 6],
};
export const thingIds = (w: World) =>
  w.rooms.flatMap((r) => (r.things ?? []).map((t) => t.id));

export function thingProblems(w: World): string[] {
  const out: string[] = [];
  const ids = thingIds(w);
  for (const id of new Set(ids))
    if (ids.filter((o) => o === id).length > 1)
      out.push("Thing id " + id + " is used twice");
  for (const r of w.rooms) {
    if (!r.things?.length) continue;
    if (!w.site || !r.area) {
      out.push(
        `Room ${r.id}: things need an area of world.site. Inside rooms, rules can use exported parts as Room/Part`,
      );
      continue;
    }
    const turned = r.area.turn % 2 === 1;
    const wide = turned ? r.area.depth : r.area.width,
      deep = turned ? r.area.width : r.area.depth;
    r.things.forEach((t, i) => {
      for (const id of t.to ?? [])
        if (id === t.id || !r.things!.some((o) => o.id === id))
          out.push(`Thing ${t.id} points at unknown thing ${id} in ${r.id}`);
      const [w1, d1] = reach[t.shape];
      if (
        Math.abs(t.x) + w1 > wide / 2 - 2 ||
        Math.abs(t.z) + d1 > deep / 2 - 2
      )
        out.push(`Thing ${t.id} reaches over the edge of ${r.id}`);
      for (const o of r.things!.slice(i + 1)) {
        const [w2, d2] = reach[o.shape];
        if (Math.abs(t.x - o.x) < w1 + w2 && Math.abs(t.z - o.z) < d1 + d2)
          out.push(`Things ${t.id} and ${o.id} overlap in ${r.id}`);
      }
      // People arrive here, 8 studs behind the front edge.
      if (Math.abs(t.x) < w1 + 2 && Math.abs(t.z + deep / 2 - 8) < d1 + 2)
        out.push(`Thing ${t.id} blocks the arrival point of ${r.id}`);
    });
  }
  return out;
}

type Put = (
  name: string,
  pos: number[],
  size: number[],
  color: string,
  material?: string,
  look?: { form?: "round" | "ball"; solid?: boolean },
) => Record<string, unknown>;
const tones: Record<Shape, string> = {
  plate: "ffb02e",
  lever: "d8433b",
  button: "57e08a",
  orb: "6fd6ff",
  block: "8f7bff",
  gate: "c98b2b",
  lift: "4f8fe0",
  pool: "ff5a26",
  pad: "57e0c8",
};
/** `top` is the height of the floor the thing stands on. */
export function buildThing(
  t: Thing,
  put: Put,
  top: number,
  sign: (text: string) => unknown,
) {
  const tone = t.color ?? tones[t.shape];
  const main = "T_" + t.id;
  const add: Put = (name, [x, y, z], size, color, material, look) =>
    put(
      name === "" ? main : main + "_" + name,
      [t.x + x, top + y, t.z + z],
      size,
      color,
      material,
      look,
    );
  const board = (y: number, z: number, wide: number) => {
    if (t.label)
      add("Label", [0, y, z], [wide, 1.8, 0.4], "1e2b33", "Wood").Sign = sign(
        t.label,
      );
  };
  const back = (y = 6) => {
    // A small board behind flat things, so they carry their name.
    if (!t.label) return;
    const z = reach[t.shape][1] - 1;
    add(
      "Pole",
      [0, y / 2 - 0.4, z + 0.45],
      [0.5, y - 0.8, 0.5],
      "5a3f2a",
      "Wood",
    );
    board(y, z, 9);
  };
  switch (t.shape) {
    case "plate":
      add("Rim", [0, 0.15, 0], [9.4, 0.3, 9.4], "2b333b", "Metal");
      add("", [0, 0.45, 0], [8, 0.5, 8], tone, "Metal");
      for (const s of [-1, 1])
        for (const k of [-1, 1])
          add(
            "Mark" + (s < 0 ? "W" : "E") + (k < 0 ? "N" : "S"),
            [s * 2.9, 0.73, k * 2.9],
            [1.2, 0.06, 1.2],
            "f7f5ee",
            "Neon",
            { solid: false },
          );
      back();
      return;
    case "pad":
      add("Rim", [0, 0.15, 0], [9.4, 0.3, 9.4], "2b333b", "Metal", {
        form: "round",
      });
      add("", [0, 0.4, 0], [8, 0.4, 8], tone, "Neon", { form: "round" });
      back();
      return;
    case "lever":
      add("Base", [0, 0.6, 0], [3, 1.2, 3], "2b333b", "Metal");
      add("Slot", [0, 1.3, 0], [0.7, 0.2, 2.2], "11151a", "Metal");
      add("", [0, 2.9, 0], [0.5, 3.4, 0.5], tone, "Metal");
      add("Knob", [0, 4.9, 0], [1.3, 1.3, 1.3], "f7f5ee", "SmoothPlastic", {
        form: "ball",
      });
      return;
    case "button":
      add("Base", [0, 1.4, 0], [2.6, 2.8, 2.6], "39465a", "Metal");
      add("", [0, 3, 0], [1.9, 0.5, 1.9], tone, "Neon", { form: "round" });
      return;
    case "orb":
      add("Plinth", [0, 0.7, 0], [3, 1.4, 3], "b5afa3", "Marble", {
        form: "round",
      });
      add("", [0, 2.7, 0], [2.4, 2.4, 2.4], tone, "Neon", { form: "ball" });
      return;
    case "block":
      add("Foot", [0, 0.4, 0], [6.4, 0.8, 6.4], "2b333b", "Metal");
      add("", [0, 3.2, 0], [5, 4.8, 5], tone, "SmoothPlastic");
      add("Cap", [0, 5.9, 0], [5.6, 0.6, 5.6], "2b333b", "Metal");
      board(3.6, -2.8, 4.6);
      return;
    case "gate": {
      // A small vault, so an open gate shows something worth reaching.
      add("Back", [0, 5, 6.5], [16, 10, 1], "6b7280", "Concrete");
      for (const s of [-1, 1])
        add(
          s < 0 ? "WallL" : "WallR",
          [s * 7.5, 5, 0.5],
          [1, 10, 11],
          "78808d",
          "Concrete",
        );
      add("Roof", [0, 10.4, 0.6], [17, 0.8, 13], "39465a", "Metal");
      for (const s of [-1, 1])
        add(
          s < 0 ? "JambL" : "JambR",
          [s * 6.1, 4.4, -4.4],
          [1.8, 8.8, 1.2],
          "39465a",
          "Metal",
        );
      add("Lintel", [0, 9.4, -4.4], [14, 1.2, 1.2], "39465a", "Metal");
      add("", [0, 4.4, -4.3], [10.4, 8.8, 0.7], tone, "Metal");
      add("Chest", [0, 1.2, 3], [4.4, 2.4, 3], "8a5a34", "Wood");
      add("Lid", [0, 2.8, 3], [4.6, 0.8, 3.2], "ffd23f", "Metal");
      add("Glow", [0, 9.7, 1], [6, 0.3, 2], "ffe3a3", "Neon", { solid: false });
      board(11.7, -5.2, 12);
      return;
    }
    case "lift":
      add("Shaft", [0, 0.2, 0], [11, 0.4, 11], "2b333b", "Metal");
      add("", [0, 0.9, 0], [9, 1, 9], tone, "Metal");
      back();
      return;
    case "pool":
      for (const s of [-1, 1]) {
        add(
          s < 0 ? "RimL" : "RimR",
          [s * 11.5, 0.7, 0],
          [1, 1.4, 24],
          "4a4238",
          "Slate",
        );
        add(
          s < 0 ? "RimF" : "RimB",
          [0, 0.7, s * 11.5],
          [22, 1.4, 1],
          "4a4238",
          "Slate",
        );
      }
      add("", [0, 0.4, 0], [22, 0.8, 22], tone, "Neon", { solid: false });
      return;
  }
}

/** Floor lines from each trigger to its result, in front of a lit back wall. */
export function buildWorkings(
  things: Thing[],
  put: Put,
  top: number,
  wide: number,
  deep: number,
) {
  const flush = { solid: false };
  const tones = ["5fd0ff", "ffcf4d", "ff7a59", "9be15d", "c58bff", "ff8fc7"];
  const links = things.flatMap((t) =>
    (t.to ?? []).map((id) => [t, things.find((o) => o.id === id)!] as const),
  );
  links.forEach(([from, goal], i) => {
    const color = tones[things.indexOf(goal) % tones.length];
    const y = top + 0.04 + (i % 12) * 0.012;
    const [a, b] = from.z <= goal.z ? [from, goal] : [goal, from];
    const start = a.z + reach[a.shape][1] - 1.5,
      end = b.z - reach[b.shape][1] + 1.5;
    // Things in one row are joined in front of the row.
    const side = end - start < 2;
    const mid = side
      ? Math.min(a.z - reach[a.shape][1], b.z - reach[b.shape][1]) - 0.5
      : start + (end - start) * (0.3 + 0.4 * ((i % 5) / 4));
    const strip = (n: string, x: number, z: number, w: number, d: number) => {
      if (w > 0.05 && d > 0.05)
        put(`Line${i}${n}`, [x, y, z], [w, 0.06, d], color, "Neon", flush);
    };
    const from1 = side ? a.z - reach[a.shape][1] + 1.5 : start;
    const to1 = side ? b.z - reach[b.shape][1] + 1.5 : end;
    strip("A", a.x, (from1 + mid) / 2, 1.2, Math.abs(mid - from1));
    strip("B", (a.x + b.x) / 2, mid, Math.abs(a.x - b.x) + 1.2, 1.2);
    strip("C", b.x, (mid + to1) / 2, 1.2, Math.abs(to1 - mid));
  });
  // Pillars and panels close the view behind the mechanism.
  const z = deep / 2 - 5,
    span = wide - 22,
    n = Math.max(2, Math.round(span / 14));
  put("BackBase", [0, top + 0.6, z], [span + 3, 1.2, 2.6], "5b6470", "Slate");
  for (let i = 0; i <= n; i++) {
    const x = -span / 2 + (span * i) / n;
    put("Pillar" + i, [x, top + 5, z], [2, 7.6, 2], "76808c", "Slate");
    put("Cap" + i, [x, top + 9.1, z], [2.6, 0.6, 2.6], "3a424c", "Slate");
    put("Lamp" + i, [x, top + 10.1, z], [1.4, 1.4, 1.4], "ffe6a8", "Neon", {
      form: "ball",
    });
    if (i < n) {
      const c = x + span / n / 2,
        w = span / n - 2;
      put("Panel" + i, [c, top + 4, z + 0.2], [w, 5.6, 0.9], "4a525d", "Metal");
      put(
        "Trim" + i,
        [c, top + 7.1, z + 0.2],
        [w, 0.6, 1.3],
        tones[i % tones.length],
      );
    }
  }
}
