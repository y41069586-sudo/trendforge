/** Shows what the engine knows about real games: `npm run brain -- "<idea>"`. */
import { habits, planOf, recall, studied } from "./brain.ts";

const prompt = process.argv.slice(2).join(" ").trim();
const percent = (n: number) => Math.round(n * 100) + "%";
if (prompt) {
  const near = recall(prompt);
  if (!near.length) console.log("No studied game is close to this idea.");
  for (const { game, because } of near) {
    console.log(`\n${game.title}  (${game.kind}, ${because.join(", ")})`);
    console.log("  " + game.record.pitch);
    for (const lesson of game.record.lessons) console.log("  - " + lesson);
  }
  const usual = habits(near);
  console.log(
    "\nThey mostly: " +
      usual.acts
        .slice(0, 5)
        .map((a) => `${a.id} ${percent(a.share)}`)
        .join(", "),
  );
} else {
  // What real games have most often and the library does not is built next.
  const games = studied();
  const count = (ids: string[]) =>
    Object.entries(
      ids.reduce<Record<string, number>>((all, id) => {
        all[id] = (all[id] ?? 0) + 1;
        return all;
      }, {}),
    )
      .sort((a, b) => b[1] - a[1])
      .slice(0, 15)
      .map(([id, n]) => `${id} ${n}`)
      .join(", ");
  const plans = games.map((g) => planOf(g.record));
  const playable = plans.filter((p) => p.says.length).length;
  console.log(`${games.length} studied games`);
  console.log(
    `Main play covered without a model: ${playable} (${percent(playable / games.length)})`,
  );
  console.log("Missing play: " + count(plans.flatMap((p) => p.missing)));
  console.log(
    "Missing parts: " +
      count(
        plans.flatMap((p) => p.parts.filter((x) => !x.system).map((x) => x.id)),
      ),
  );
}
