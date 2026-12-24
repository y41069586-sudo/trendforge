/**
 * The bar a game has to clear before anybody sees it: pictures of the most
 * played games of its kind, looked at before the first line is drawn and laid
 * beside the finished game afterwards, and what people did not like so far.
 * Pictures stay in the folder of the run. They show how good, never what.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { z } from "zod";
import { named, recall, studied, type Studied } from "./brain.ts";
import { lookAt, online, type Fetch, type Study } from "./study.ts";

export type Hit = { name: string; shows: string; file: string };
export type Bar = {
  hits: Hit[];
  /** How bright and colourful they are, 0 to 1. */
  look?: Pick<NonNullable<Study["look"]>, "bright" | "colour">;
};
const Thumbnails = z.object({
  data: z.array(
    z.object({
      universeId: z.number(),
      thumbnails: z.array(z.object({ imageUrl: z.string().nullable() })),
    }),
  ),
});
const most = 6;
function alike(twin: Studied, games: Studied[]) {
  const own = new Set<string>([...twin.record.acts, ...twin.record.parts]);
  const shared = (g: Studied) =>
    [...g.record.acts, ...g.record.parts].filter((p) => own.has(p)).length;
  return games
    .filter((g) => g !== twin)
    .sort((a, b) => shared(b) - shared(a) || b.playing - a.playing)
    .slice(0, 6);
}

/** Pictures of the games closest to an idea, without their names. */
export async function gatherBar(
  idea: string,
  dir: string,
  o: { get?: Fetch; games?: Studied[] } = {},
): Promise<Bar> {
  const get = o.get ?? online;
  const games = o.games ?? studied();
  const twin = named(idea, games);
  const near = [
    ...(twin ? [twin] : []),
    // Next to a named game stand others whose players do the same things.
    ...(twin ? alike(twin, games) : recall(idea, 5, games).map((r) => r.game))
      // Of games that fit, those many people chose show what works.
      .sort((a, b) => b.playing - a.playing),
  ].slice(0, 4);
  if (!near.length) return { hits: [] };
  const ids = near.map((g) => g.record.universe);
  const page = Thumbnails.parse(
    JSON.parse(
      new TextDecoder().decode(
        await get(
          `https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${ids.join()}&countPerUniverse=3&defaults=true&size=768x432&format=Png`,
        ),
      ),
    ),
  );
  const urls = ids.map(
    (id) =>
      page.data
        .find((d) => d.universeId === id)
        ?.thumbnails.flatMap((t) =>
          t.imageUrl?.startsWith("https://") ? [t.imageUrl] : [],
        ) ?? [],
  );
  // One of each game first, then the second ones of the closest.
  const wanted = [0, 1, 2].flatMap((i) => urls.flatMap((u) => u[i] ?? []));
  const pictures = (
    await Promise.all(
      wanted.slice(0, most).map((u) => get(u).catch(() => undefined)),
    )
  ).filter((p) => !!p);
  mkdirSync(dir, { recursive: true });
  const hits: Hit[] = [];
  const seen: Uint8Array[] = [];
  for (const picture of pictures) {
    const png = await sharp(picture, { limitInputPixels: 2e7 })
      .resize(768, 432, { fit: "cover" })
      .png()
      .toBuffer()
      .catch(() => undefined);
    if (!png) continue;
    const name = "hit-" + (hits.length + 1);
    const file = join(dir, name + ".png");
    writeFileSync(file, png);
    seen.push(png);
    hits.push({
      name,
      shows: "Poster of a much played game of this kind",
      file,
    });
  }
  const look = await lookAt(seen);
  return {
    hits,
    ...(look ? { look: { bright: look.bright, colour: look.colour } } : {}),
  };
}
/** The same measure for our own pictures, without words and windows. */
export async function measureLook(files: string[]): Promise<Bar["look"]> {
  const look = await lookAt(files.map((f) => readFileSync(f)));
  return look && { bright: look.bright, colour: look.colour };
}
export const barRule =
  "hits are posters of the most played games of this kind. They are the bar for how much there is to see, how large the special things are, how strong colours and light are and how loud a rare moment is. Take over that quality, never a figure, a name, a text, a logo or a place from them. Posters exaggerate, the game itself has to come close.";

const parts = ["concept", "map", "things", "critic"] as const;
type Part = (typeof parts)[number];
const Verdicts = z.strictObject({
  note: z.string(),
  verdicts: z
    .array(
      z.strictObject({
        id: z.string().regex(/^[a-z-]+$/),
        /** What somebody said about a finished game, in short. */
        said: z.string().min(10),
        rule: z.string().min(20).max(400),
        for: z.array(z.enum(parts)).min(1),
      }),
    )
    .min(1),
});
/** What people did not like is a rule for every later game. */
export const verdicts = Verdicts.parse(
  JSON.parse(
    readFileSync(new URL("../research/verdicts.json", import.meta.url), "utf8"),
  ),
).verdicts;
export const verdictsFor = (part: Part) =>
  verdicts.filter((v) => v.for.includes(part)).map((v) => v.rule);
