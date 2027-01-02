/** npm run needs: what comes up in 500 games and what the library lacks. */
import { covered, needs } from "../src/needs.ts";

const list = needs();
const gaps = list.filter((n) => !n.by.length);
const all = process.argv.includes("--all");
const sum = covered(list);
console.log(
  `${sum.there} von ${sum.needs} Bedürfnissen gedeckt, nach Häufigkeit ${Math.round(sum.share * 100)} %. Gezählt in eigenen Notizen zu 500 Spielen.\n`,
);
console.log("Spiele  Genres  Bedarf");
for (const n of all ? list : gaps)
  console.log(
    `${String(n.games).padStart(6)}  ${String(n.kinds).padStart(6)}  ${n.id.padEnd(12)} ${n.does}${n.by.length ? ` (${n.by.join(", ")})` : ""}`,
  );
