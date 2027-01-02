/** What is left of a month of each plan. Only calculated, nothing is asked or bought. */
import { inDollar, month, tariffs, turns } from "../src/economics.ts";

const eur = (n: number) => (n / 1e6).toFixed(3) + " EUR";
// Prices per million tokens as of 12.2026, look them up before you rely on them.
const models = {
  "strong model": { input: 4, output: 20, write: 5, read: 0.2 },
  "middle model": { input: 2, output: 10, write: 2.5, read: 0.1 },
};
// What one turn adds and answers is assumed. Nobody has paid for a build yet.
const shape = { start: 10_000, adds: 4_500, answers: 1_500 };
for (const t of tariffs()) {
  const m = month(t);
  console.log(
    `\n${t.id} v${t.version}: ${t.credits} credits and ${eur(t.reserve)} of our own`,
  );
  console.log(
    `  ${eur(m.income)} in, ${eur(m.fees)} fees, ${eur(m.variable)} running, ${eur(m.spent)} models, ${eur(m.tax)} tax on them`,
  );
  console.log(
    `  left ${eur(m.left)}, ${m.ok ? "reaches" : "MISSES"} ${eur(t.keep)}. Models may take ${eur(m.most)} at most.`,
  );
  const pot = inDollar(t.firstBuild * t.perCredit, t);
  for (const [name, p] of Object.entries(models))
    console.log(
      `  first build, ${t.firstBuild} credits = ${(pot / 1e6).toFixed(2)} USD: about ${turns(pot, p, shape)} turns of the ${name} (assumed shape, not measured)`,
    );
}
console.log(
  "\nWhether a complete game fits into that is not known: no paid build has run.",
);
