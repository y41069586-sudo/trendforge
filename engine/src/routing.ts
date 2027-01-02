/**
 * Which kind of work gets which kind of model. No model has a name here: names
 * and prices change, so scripts/routes.ts takes them from the service on the day
 * they are needed and writes them into the settings of the machine.
 *
 * Everything that decides what a game becomes, writes its code or judges it stays
 * with the strong model. The others get another one because of what they do, not
 * because it is cheaper: they read, sum up or look, and somebody strong works on
 * with it. When their answers do not hold, the strong model takes over (meter.ts).
 */
import { z } from "zod";

export type Tier = "strong" | "solid";
export const seats: Record<string, { tier: Tier; why: string }> = {
  developer: { tier: "strong", why: "plans, writes and repairs the game" },
  sculptor: { tier: "strong", why: "shapes figures in code" },
  animator: { tier: "strong", why: "makes movement in code" },
  listener: {
    tier: "strong",
    why: "what is misunderstood here is wrong in the whole game",
  },
  producer: {
    tier: "strong",
    why: "finds what nobody thought of, and decides who has to look at it",
  },
  muse: { tier: "strong", why: "invents" },
  skeptic: { tier: "strong", why: "finds out why an idea would not carry" },
  "creative-director": { tier: "strong", why: "decides what the game is" },
  thinker: { tier: "strong", why: "invents while the game is being built" },
  "one-head": { tier: "strong", why: "is what inventing is compared with" },
  "journey-designer": {
    tier: "strong",
    why: "thinks a whole evening of playing through",
  },
  specialist: { tier: "strong", why: "judges one field in depth" },
  advocate: { tier: "strong", why: "says what the customer would miss" },
  "part-critic": { tier: "strong", why: "decides whether a part is good" },
  judge: { tier: "strong", why: "decides which of three games gets built" },
  reviewer: { tier: "strong", why: "decides whether the game is finished" },
  walker: {
    tier: "solid",
    why: "goes a written path and names the places where it breaks",
  },
  stranger: {
    tier: "solid",
    why: "says what somebody sees who knows nothing, without deciding anything",
  },
  researcher: { tier: "solid", why: "sums up pages it was given" },
  learner: {
    tier: "solid",
    why: "sums up a finished build, for nobody waiting",
  },
};

const row = z.object({
  input: z.number().positive(),
  output: z.number().positive(),
  write: z.number().positive(),
  read: z.number().positive(),
  writeHour: z.number().positive(),
});
export type Price = z.infer<typeof row> & {
  long?: Omit<z.infer<typeof row>, "writeHour"> & { over: number };
};
/**
 * The first table of the public price page. A page that looks different is an
 * error and never a guess, because the limits of every build hang on it.
 */
export function pricesFrom(page: string): Map<string, Price> {
  const lines = page.split("\n");
  const head = lines.findIndex(
    (l) =>
      /^\|/.test(l) &&
      /Base Input/i.test(l) &&
      /5m Cache Writes/i.test(l) &&
      /1h Cache Writes/i.test(l) &&
      /Cache Hits/i.test(l) &&
      /Output/i.test(l),
  );
  if (head < 0) throw Error("The price page looks different than expected");
  const found = new Map<string, Price>();
  for (const line of lines.slice(head + 2)) {
    if (!line.startsWith("|")) break;
    const [name, ...cells] = line.split("|").slice(1, -1);
    const [input, write, writeHour, read, output] = cells.map((c) =>
      Number(/\$([\d.]+)/.exec(c)?.[1]),
    );
    const price = row.parse({ input, write, writeHour, read, output });
    const id = name
      .replace(/\(.*$/, "")
      .trim()
      .toLowerCase()
      .replace(/[\s.]+/g, "-");
    const over = /over ([\d,]+) tokens/.exec(name)?.[1];
    if (!over) {
      found.set(id, price);
      continue;
    }
    const short = found.get(id);
    if (!short) throw Error(`The short price of ${id} is missing`);
    const { writeHour: _, ...long } = price;
    short.long = { ...long, over: Number(over.replaceAll(",", "")) };
  }
  return found;
}

/** claude-family-5-6 → its family and [5, 6]. */
const partsOf = (id: string) => {
  const m = /^(.*?)-(\d{1,2}(?:-\d{1,2})?)$/.exec(id);
  return m && { family: m[1], version: m[2].split("-").map(Number) };
};
/** Whatever the service offers of the same family that is newer. */
export function newerThan(id: string, offered: string[]): string[] {
  const own = partsOf(id);
  if (!own) return [];
  return offered.filter((o) => {
    const p = partsOf(o);
    if (!p || p.family !== own.family) return false;
    const [a, b] = p.version;
    const [x, y] = own.version;
    return a > x || (a === x && (b ?? 0) > (y ?? 0));
  });
}

/** Who decides what the game is, and whether it is good enough to be handed over. */
const deciding = ["creative-director", "part-critic", "reviewer", "advocate"];
/**
 * Who does what in a thrifty build: a strong head decides what the game is and
 * whether it is good, a solid one builds until somebody saw what is still weak
 * (then the strong one builds, see develop), and who only reads or looks gets the
 * small one.
 */
export const thrifty = (role: string): Tier | "light" =>
  deciding.includes(role)
    ? "strong"
    : seats[role]?.tier === "solid" || role === "judge"
      ? "light"
      : "solid";

/** The settings of a machine, checked against what the service says today. */
export function settingsFor(
  use: Record<Tier, string> & { light?: string },
  offered: string[],
  prices: Map<string, Price>,
): Record<string, string> {
  const priceOf = (id: string) => {
    if (!offered.includes(id)) throw Error(`This key cannot use ${id}`);
    const newer = newerThan(id, offered);
    if (newer.length)
      throw Error(`${id} is not the latest: ${newer.join(", ")}`);
    const p = prices.get(id);
    if (!p) throw Error(`The price page does not name ${id}`);
    return p;
  };
  const strong = priceOf(use.strong);
  const solid = priceOf(use.solid);
  // One ceiling cannot hold two prices, and the main model reads the most.
  if (strong.long) throw Error(`${use.strong} has two prices, use another one`);
  const routeOf = (model: string, { writeHour: _, ...price }: Price) => ({
    model,
    ...price,
  });
  const tierOf = (role: string) =>
    use.light ? thrifty(role) : seats[role].tier;
  const given = (["solid", "light"] as const).flatMap((tier) => {
    const model = use[tier];
    const roles = Object.keys(seats).filter((r) => tierOf(r) === tier);
    return model && model !== use.strong && roles.length
      ? [
          [
            roles.join(","),
            routeOf(model, tier === "solid" ? solid : priceOf(model)),
          ],
        ]
      : [];
  });
  return {
    RISEBRICK_MODEL: use.strong,
    RISEBRICK_INPUT_USD: String(strong.input),
    RISEBRICK_OUTPUT_USD: String(strong.output),
    RISEBRICK_CACHE: "1",
    RISEBRICK_CACHE_WRITE_USD: String(strong.write),
    RISEBRICK_CACHE_READ_USD: String(strong.read),
    RISEBRICK_CACHE_WRITE_HOUR_USD: String(strong.writeHour),
    RISEBRICK_REPEAT: "off",
    ...(given.length
      ? { RISEBRICK_MODELS: JSON.stringify(Object.fromEntries(given)) }
      : {}),
    ...(use.light ? { RISEBRICK_LEAN: "1", RISEBRICK_COMPACT_PLAN: "1" } : {}),
  };
}
