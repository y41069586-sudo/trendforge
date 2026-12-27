import { blocksOf, gauge } from "./craft.ts";
import type { Recipe } from "./figures.ts";
import type { GameSpec } from "./spec.ts";

/**
 * Every sculpted thing also has a simple form made of parts: the one players see
 * where meshes are not allowed. Whoever sculpts a book on a counter forgets the
 * simple counter easily. What stands out of the sculpted form and has nothing near
 * it in the simple one is added here, so both show the same things.
 */
const most = 24;
type V = number[];
const tone = (hex: string) =>
  [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** The same surface may lie a little deeper, another colour has to be there. */
const near = (a: string, b: string) => {
  const [x, y] = [tone(a), tone(b)];
  return Math.hypot(...x.map((v, i) => v - y[i])) > 60 ? 0.03 : 0.1;
};
const nice = (v: number) => String(Math.round(v * 1000) / 1000);
export function lacking(lines: readonly string[], recipe: Recipe): string[] {
  const blocks = blocksOf(lines).map((b) => ({
    far: gauge(b),
    color: b.color,
  }));
  const out: { line: string; big: number }[] = [];
  for (const p of recipe.pieces) {
    let at: V, size: V, form: string;
    if (
      p.kind === "block" ||
      p.kind === "wedge" ||
      p.kind === "can" ||
      p.kind === "gem"
    ) {
      [at, size] = [p.at, p.size];
      form = p.kind === "can" ? "round" : p.kind === "gem" ? "ball" : "box";
    } else if (p.kind === "lathe") {
      const wide = Math.max(...p.profile.map(([r]) => r)) * 2;
      const ys = p.profile.map(([, y]) => y);
      const [low, high] = [Math.min(...ys), Math.max(...ys)];
      const foot = p.at ?? [0, 0, 0];
      // A tilted one turns around its foot, not around its middle.
      if (p.tilt?.some((v) => Math.abs(v) > 1)) continue;
      at = [foot[0], foot[1] + (low + high) / 2, foot[2]];
      size = [wide, high - low, wide];
      form = "round";
    } else continue;
    const flat = [...size].sort((a, b) => b - a);
    // Crumbs do not need a twin.
    if (flat[0] < 0.45 || flat[1] < 0.2) continue;
    const color = Array.isArray(p.color) ? p.color[0] : p.color;
    const clear = p.clear ?? 0;
    if (clear > 0.6) continue;
    for (const side of p.mirror ? [1, -1] : [1]) {
      const here = [at[0] * side, at[1], at[2]];
      const corners = [-0.4, 0, 0.4].flatMap((x) =>
        [-0.4, 0, 0.4].flatMap((z) =>
          [0, 0.5].map((y) => [
            here[0] + size[0] * x,
            here[1] + size[1] * y,
            here[2] + size[2] * z,
          ]),
        ),
      );
      const bare = corners.filter((c) =>
        blocks.every((b) => b.far(c[0], c[1], c[2]) > near(b.color, color)),
      );
      // Something flat on a table only shows its upper side.
      const lies = size[1] < 0.3 && !p.tilt?.some((v, i) => i !== 1 && v);
      const seen = lies
        ? bare.filter((c) => c[1] > here[1]).length * 2
        : bare.length;
      if (seen < corners.length / 2) continue;
      const tilt = p.tilt?.some((v) => v)
        ? "|" +
          [p.tilt[0], p.tilt[1] * side, p.tilt[2] * side].map(nice).join(",")
        : "";
      out.push({
        line: `${form}|${here.map(nice).join(",")}|${size.map(nice).join(",")}|${color}|${p.material ?? "SmoothPlastic"}${tilt}`,
        big: flat[0] * flat[1],
      });
    }
  }
  return out
    .sort((a, b) => b.big - a.big)
    .slice(0, most)
    .map((o) => o.line);
}
/**
 * The same game, its simple models with everything the sculpted ones show, as long
 * as the whole map gets no more than `room` parts by it. What stands around often
 * comes first only if it costs little.
 */
export function completed(spec: GameSpec, room = 500): GameSpec {
  const site = spec.world?.site;
  const recipes = (site?.figures ?? {}) as Record<string, Recipe>;
  const models = { ...site?.models };
  const uses = new Map<string, number>();
  const count = (list: readonly { model: string }[] | undefined) => {
    for (const { model } of list ?? [])
      uses.set(model, (uses.get(model) ?? 0) + 1);
  };
  for (const r of spec.world?.rooms ?? []) count(r.area?.set);
  const wanted = Object.entries(recipes)
    // Somebody alive is no pile of boxes: only things.
    .filter(([name, recipe]) => models[name] && recipe.stiff)
    .flatMap(([name, recipe]) =>
      lacking(models[name], recipe).map((line, i) => ({
        name,
        line,
        cost: Math.max(1, uses.get(name) ?? 1),
        i,
      })),
    )
    .sort((a, b) => a.cost * (a.i + 1) - b.cost * (b.i + 1));
  let left = room;
  let changed = false;
  for (const { name, line, cost } of wanted) {
    if (cost > left) continue;
    left -= cost;
    models[name] = [...models[name], line];
    changed = true;
  }
  return changed
    ? { ...spec, world: { ...spec.world!, site: { ...site!, models } } }
    : spec;
}
/** Tries with less until the map stays below its number of parts. */
export function fitted<T>(spec: GameSpec, build: (spec: GameSpec) => T) {
  for (const room of [500, 160, 50]) {
    const full = completed(spec, room);
    if (full === spec) break;
    try {
      return { spec: full, made: build(full) };
    } catch (error) {
      if (!/uses \d+ parts of/.test(String(error))) throw error;
    }
  }
  return { spec, made: build(spec) };
}
