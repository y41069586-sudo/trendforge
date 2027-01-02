import { linesOf, Recipe, recipeProblems } from "./figures.ts";
import { drawKit, Kit } from "./kit.ts";

/** Turns `{ "kit": … }` and `{ "figure": … }` in site.models into lines. */
export function unpackKit(world: unknown): unknown {
  const w = structuredClone(world) as
    | {
        site?: {
          models?: Record<string, unknown>;
          figures?: Record<string, unknown>;
        };
      }
    | undefined;
  const models = w?.site?.models;
  for (const [name, m] of Object.entries(models ?? {}))
    if (m && typeof m === "object" && "kit" in m) {
      const kit = Kit.safeParse(m.kit);
      // A broken entry stays as it is, the check of the world names it.
      if (kit.success) models![name] = drawKit(kit.data);
    } else if (m && typeof m === "object" && "figure" in m) {
      const figure = Recipe.safeParse(m.figure);
      if (figure.success && !recipeProblems(name, figure.data).length) {
        // Parts for the server and for devices without meshes, the figure for all others.
        models![name] = linesOf(figure.data);
        w!.site!.figures = { ...w!.site!.figures, [name]: figure.data };
      }
    }
  return w;
}
