import { direction } from "./direction.ts";
import { direct, storyboard } from "./director.ts";
import { intent } from "./intent.ts";
import { catalog, holdout } from "./benchmark.ts";
function evaluate(cases: ReturnType<typeof catalog>) {
  const rows = cases.map(({ id, prompt, criteria, tags }) => {
    const plan = intent(prompt);
    const expected = criteria
      .filter((c) => c.metric === "system")
      .map((c) => c.value);
    const suggested = [...new Set(plan.mechanics.flatMap((m) => m.systems))];
    const genres = plan.flow?.options.map((option) => option.genre) ?? [];
    return {
      id,
      genres,
      genreMatch: genres.some((genre) => tags.includes(genre)),
      hasFlow: !!plan.flow,
      hints: plan.mechanics.map((m) => m.id),
      suggested,
      expected,
      matched:
        expected.length > 0 && expected.every((s) => suggested.includes(s)),
    };
  });
  return {
    total: rows.length,
    withFlow: rows.filter((r) => r.hasFlow).length,
    genreMatches: rows.filter((r) => r.genreMatch).length,
    withHints: rows.filter((r) => r.hints.length).length,
    matched: rows.filter((r) => r.matched).length,
    suggestions: rows.reduce((sum, r) => sum + r.suggested.length, 0),
    rows,
  };
}
function preview(prompt: string) {
  const plan = intent(prompt);
  const d = direct(prompt, plan);
  return {
    ...plan,
    routing: direction(prompt, plan),
    director: { ...d, beats: storyboard(d) },
  };
}
if (process.argv.length !== 3)
  throw Error('npm run plan -- "<prompt>" or --catalog');
console.log(
  JSON.stringify(
    process.argv[2] === "--catalog"
      ? {
          scope:
            "Planning only. Direct suggestions, no dependency credit or game execution.",
          catalog: evaluate(catalog()),
          holdout: evaluate(holdout()),
        }
      : preview(process.argv[2]),
    null,
    2,
  ),
);
