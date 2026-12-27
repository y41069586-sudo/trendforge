/**
 * What somebody can read and see about real games before a new one is planned:
 * the page, what is sold and awarded, wikis with the way through, what videos
 * say and frames out of them, what makers and players write. The engine
 * collects, a model reads (src/research.ts). Only search words go outside.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { z } from "zod";
import { bare, named, recall, studied, type Studied } from "./brain.ts";
import { find, online, readWiki, type Fetch } from "./study.ts";

export const from = [
  "page",
  "shop",
  "badges",
  "wiki",
  "guide",
  "makers",
  "notes",
  "frames",
] as const;
export type Source = {
  /** Letter of the game and a number, like "b3". */
  id: string;
  from: (typeof from)[number];
  url: string;
  text?: string;
  /** Pictures out of running recordings, never a poster. */
  file?: string;
};
export type Candidate = {
  universe: number;
  title: string;
  playing: number;
  likes?: number;
  votes?: number;
  since?: string;
  about: string;
};
/** Why a game is among those looked at. */
export const seats = ["biggest", "rising", "loved"] as const;
export type Seat = (typeof seats)[number];
export type Looked = Candidate & {
  letter: string;
  seat: Seat;
  sources: Source[];
};

const text = (b: Uint8Array) => new TextDecoder().decode(b);
const short = (s: string, most: number) =>
  s.replace(/\s+/g, " ").trim().slice(0, most);
/** Search words are few and plain, or a private sentence could go outside. */
export const searchable = (words: string) =>
  words
    .normalize("NFKC")
    .replace(/[^\p{L}\p{N}' ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .split(" ")
    .slice(0, 6)
    .join(" ")
    .slice(0, 60);

const Page = z.object({
  data: z.array(
    z.object({
      id: z.number(),
      name: z.string(),
      description: z.string().nullable(),
      playing: z.number().nullable(),
      created: z.string(),
    }),
  ),
});
const Votes = z.object({
  data: z.array(
    z.object({ id: z.number(), upVotes: z.number(), downVotes: z.number() }),
  ),
});
/** Games that could be of this kind: what Roblox finds, and what was studied before. */
export async function candidates(
  words: string[],
  titles: string[],
  o: { get?: Fetch; games?: Studied[] } = {},
): Promise<{ list: Candidate[]; missing: string[] }> {
  const get = o.get ?? online;
  const games = o.games ?? studied();
  const missing: string[] = [];
  const found = new Map<number, Candidate>();
  const known = (g: Studied) =>
    found.set(g.record.universe, {
      universe: g.record.universe,
      title: g.title,
      playing: g.playing,
      about: g.record.pitch,
    });
  for (const t of titles) {
    const hit = named(t, games);
    if (hit) known(hit);
  }
  for (const w of words) for (const r of recall(w, 5, games)) known(r.game);
  const hits = await Promise.all(
    [...words, ...titles]
      .map(searchable)
      .filter(Boolean)
      .map((w) => find(w, get).catch(() => undefined)),
  );
  if (hits.length && hits.every((h) => !h)) missing.push("Roblox search");
  hits.forEach((list, i) => {
    const wanted =
      i >= words.length ? bare(titles[i - words.length] ?? "") : "";
    for (const h of (list ?? [])
      .filter((h) => !wanted || bare(h.name).includes(wanted))
      .slice(0, wanted ? 1 : 8))
      found.set(h.universeId, {
        about: "",
        ...found.get(h.universeId),
        universe: h.universeId,
        title: h.name,
        playing: h.playerCount,
        ...(h.totalUpVotes + h.totalDownVotes > 0
          ? {
              likes: h.totalUpVotes / (h.totalUpVotes + h.totalDownVotes),
              votes: h.totalUpVotes + h.totalDownVotes,
            }
          : {}),
      });
  });
  const ids = [...found.keys()].slice(0, 50);
  const json = async (url: string) => JSON.parse(text(await get(url)));
  try {
    const pages = Page.parse(
      await json(`https://games.roblox.com/v1/games?universeIds=${ids.join()}`),
    ).data;
    for (const p of pages)
      Object.assign(found.get(p.id)!, {
        title: p.name,
        playing: p.playing ?? 0,
        since: p.created.slice(0, 10),
        about: short(p.description ?? "", 400),
      });
    for (const v of Votes.parse(
      await json(
        `https://games.roblox.com/v1/games/votes?universeIds=${ids.join()}`,
      ),
    ).data) {
      const votes = v.upVotes + v.downVotes;
      if (votes)
        Object.assign(found.get(v.id)!, { votes, likes: v.upVotes / votes });
    }
  } catch {
    missing.push("Roblox pages");
  }
  return {
    list: [...found.values()].sort((a, b) => b.playing - a.playing),
    missing,
  };
}

type Video = { id: string; title: string; says: string; parts: string[] };
/** Titles, descriptions and chapters of a search page. */
export function videosOn(html: string): Video[] {
  const raw = /ytInitialData = (\{[\s\S]*?\});<\/script>/.exec(html)?.[1];
  if (!raw) return [];
  const out: Video[] = [];
  const said = (o: any): string =>
    o?.simpleText ?? (o?.runs ?? []).map((r: any) => r.text ?? "").join("");
  const walk = (o: any, into: Video | undefined): void => {
    if (Array.isArray(o)) return o.forEach((x) => walk(x, into));
    if (!o || typeof o !== "object") return;
    const v = o.videoRenderer;
    if (v && /^[\w-]{11}$/.test(v.videoId ?? "")) {
      const video: Video = {
        id: v.videoId,
        title: short(said(v.title), 140),
        says: short(
          (v.detailedMetadataSnippets ?? [])
            .map((s: any) => said(s.snippetText))
            .join(" "),
          400,
        ),
        parts: [],
      };
      if (!out.some((x) => x.id === video.id)) out.push(video);
      return walk(Object.values(v), video);
    }
    const mark = o.macroMarkersListItemRenderer;
    if (mark && into && into.parts.length < 24) {
      const part = short(
        `${said(mark.timeDescription)} ${said(mark.title)}`,
        80,
      );
      if (part && !into.parts.includes(part)) into.parts.push(part);
    }
    Object.values(o).forEach((x) => walk(x, into));
  };
  walk(JSON.parse(raw), undefined);
  return out;
}
const youtube = (words: string) =>
  `https://www.youtube.com/results?search_query=${encodeURIComponent(words)}`;

/** Three frames out of the first recording that shows this game. */
export async function momentsOf(title: string, get: Fetch) {
  const name = bare(title.split(/[|:–—]/)[0]) || bare(title);
  const video = videosOn(
    text(await get(youtube(`${searchable(name)} roblox gameplay`))),
  ).find((v) => bare(v.title + " " + v.says).includes(name));
  return video ? framesOf(video.id, get) : [];
}
const framesOf = async (video: string, get: Fetch) =>
  (
    await Promise.all(
      ["hq1", "hq2", "hq3"].map((n) =>
        get(`https://i.ytimg.com/vi/${video}/${n}.jpg`).catch(() => undefined),
      ),
    )
  ).filter((f) => !!f);

/** Everything about one game. What does not answer is named, not guessed. */
export async function sourcesOf(
  game: Candidate,
  letter: string,
  dir: string,
  o: { get?: Fetch; games?: Studied[] } = {},
): Promise<{ sources: Source[]; missing: string[] }> {
  const get = o.get ?? online;
  const name = bare(game.title.split(/[|:–—]/)[0]) || bare(game.title);
  const words = searchable(name);
  const missing: string[] = [];
  const sources: Source[] = [];
  const add = (s: Omit<Source, "id">) => {
    if (s.file || (s.text?.length ?? 0) > 20)
      sources.push({ id: letter + (sources.length + 1), ...s });
  };
  const json = async (url: string) => JSON.parse(text(await get(url)));
  const attempt = async <T>(what: string, fn: () => Promise<T>) => {
    try {
      return await fn();
    } catch {
      missing.push(what);
    }
  };
  const [badges, passes, wikis, ways, plays, talk] = await Promise.all([
    attempt("badges", async () =>
      z
        .object({
          data: z.array(
            z.object({ name: z.string(), description: z.string().nullable() }),
          ),
        })
        .parse(
          await json(
            `https://badges.roblox.com/v1/universes/${game.universe}/badges?limit=100`,
          ),
        )
        .data.map((b) => [b.name, b.description].filter(Boolean).join(": ")),
    ),
    attempt("shop", async () =>
      z
        .object({
          gamePasses: z.array(
            z.object({ name: z.string(), price: z.number().nullish() }),
          ),
        })
        .parse(
          await json(
            `https://apis.roblox.com/game-passes/v1/universes/${game.universe}/game-passes?passView=Full&pageSize=100`,
          ),
        )
        .gamePasses.map((p) => `${p.name} ${p.price ?? ""}`.trim()),
    ),
    attempt("wiki", () => wikiOf(name, json)),
    attempt("guides", async () =>
      videosOn(text(await get(youtube(`${words} roblox walkthrough guide`)))),
    ),
    attempt("recordings", async () =>
      videosOn(text(await get(youtube(`${words} roblox gameplay`)))),
    ),
    attempt("makers", async () =>
      z
        .object({
          posts: z
            .array(z.object({ blurb: z.string(), topic_id: z.number() }))
            .default([]),
        })
        .parse(
          await json(
            `https://devforum.roblox.com/search.json?q=${encodeURIComponent(words)}`,
          ),
        )
        // A name that is one common word is in every second thread.
        .posts.filter(
          (p) => /\w \w/.test(name) && bare(p.blurb).includes(name),
        ),
    ),
  ]);
  const page = `https://www.roblox.com/games/?universeId=${game.universe}`;
  add({ from: "page", url: page, text: game.about });
  add({
    from: "badges",
    url: page,
    text: short((badges ?? []).join(" | "), 2500),
  });
  add({
    from: "shop",
    url: page,
    text: short((passes ?? []).join(" | "), 1200),
  });
  for (const w of wikis ?? []) add({ from: "wiki", ...w });
  // Two common words are also in titles of other games.
  const own = (list?: Video[]) =>
    (list ?? []).filter((v) => bare(v.title + " " + v.says).includes(name));
  for (const v of own(ways).slice(0, 4))
    add({
      from: "guide",
      url: "https://www.youtube.com/watch?v=" + v.id,
      text: [v.title, v.says, v.parts.join(" / ")].filter(Boolean).join(". "),
    });
  for (const p of (talk ?? []).slice(0, 3))
    add({
      from: "makers",
      url: "https://devforum.roblox.com/t/" + p.topic_id,
      text: short(p.blurb, 500),
    });
  const before = (o.games ?? studied()).find(
    (g) => g.record.universe === game.universe,
  )?.record;
  if (before)
    add({
      from: "notes",
      url: page,
      text: short(
        [
          before.pitch,
          before.hook,
          before.start,
          before.loop.join(". "),
          before.progress,
          before.social,
          before.look.notes,
          before.hud.notes,
        ].join(" "),
        2400,
      ),
    });
  // YouTube keeps three frames out of every video. The cover is an advert, they are not.
  const seen = [...own(plays), ...own(ways)].filter(
    (v, i, all) => all.findIndex((x) => x.id === v.id) === i,
  );
  for (const v of seen.slice(0, 2)) {
    const frames = await framesOf(v.id, get);
    const file = await strip(
      frames,
      join(dir, `${letter}-${sources.length + 1}.jpg`),
    );
    if (file)
      add({
        from: "frames",
        url: "https://www.youtube.com/watch?v=" + v.id,
        file,
      });
  }
  if (!sources.some((s) => s.from === "frames")) missing.push("frames");
  return { sources, missing };
}
/** Frames next to each other: one picture shows how a game changes. */
async function strip(frames: Uint8Array[], file: string) {
  const wide = 480;
  const cut = (
    await Promise.all(
      frames.map((f) =>
        sharp(f, { limitInputPixels: 2e7 })
          // Old frames carry black bars above and below.
          .trim({ threshold: 12 })
          .resize(wide, 270, { fit: "cover" })
          .toBuffer()
          .catch(() => undefined),
      ),
    )
  ).filter((f) => !!f);
  if (!cut.length) return;
  mkdirSync(join(file, ".."), { recursive: true });
  const all = await sharp({
    create: {
      width: wide * cut.length,
      height: 270,
      channels: 3,
      background: "#000",
    },
  })
    .composite(cut.map((input, i) => ({ input, left: i * wide, top: 0 })))
    .jpeg({ quality: 82 })
    .toBuffer();
  writeFileSync(file, all);
  return file;
}
const Search = z.object({
  query: z.object({
    search: z.array(z.object({ title: z.string(), pageid: z.number() })),
  }),
});
const Text = z.object({
  query: z.object({
    pages: z.record(
      z.string(),
      z.object({
        title: z.string(),
        revisions: z.array(
          z.object({
            slots: z.object({ main: z.object({ "*": z.string() }) }),
          }),
        ),
      }),
    ),
  }),
});
/** The wiki players keep for the game itself, or its page in the common one. */
async function wikiOf(name: string, json: (url: string) => Promise<unknown>) {
  const out: { url: string; text: string }[] = [];
  const slug = name.replace(/ /g, "-");
  const flat = name.replace(/ /g, "");
  const read = async (host: string, what: string, most: number) => {
    const api = `https://${host}/api.php?format=json&action=query&`;
    const hits = Search.parse(
      await json(
        `${api}list=search&srlimit=4&srsearch=${encodeURIComponent(what)}`,
      ),
    ).query.search.slice(0, most);
    if (!hits.length) return;
    const pages = Text.parse(
      await json(
        `${api}prop=revisions&rvprop=content&rvslots=main&pageids=${hits.map((h) => h.pageid).join("|")}`,
      ),
    ).query.pages;
    for (const p of Object.values(pages))
      out.push({
        url: `https://${host}/wiki/${encodeURI(p.title.replaceAll(" ", "_"))}`,
        text: short(readWiki(p.revisions[0].slots.main["*"]), 3500),
      });
  };
  for (const host of new Set([
    `${slug}.fandom.com`,
    `${flat}.fandom.com`,
    `roblox-${slug}.fandom.com`,
  ])) {
    await read(host, "walkthrough guide gameplay", 3).catch(() => undefined);
    if (out.length) return out;
  }
  await read("roblox.fandom.com", name, 1);
  return out;
}

const day = 864e5;
/** Whether a game may sit where the model put it. */
export function seatRefused(
  c: Candidate,
  seat: Seat,
  all: Candidate[],
  now = new Date(),
): string | undefined {
  if (seat === "biggest") {
    const rank = all.filter((x) => x.playing > c.playing).length;
    if (rank >= Math.max(8, all.length / 3))
      return `${c.title} is not among the biggest here, ${rank} have more players`;
  }
  // Without a date nobody can say how young it is, the model then has to argue.
  if (
    seat === "rising" &&
    c.since &&
    now.getTime() - Date.parse(c.since) > 730 * day
  )
    return `${c.title} is from ${c.since}, a rising game is younger than two years`;
  if (seat === "loved" && c.likes !== undefined && c.likes < 0.85)
    return `Only ${Math.round(c.likes * 100)}% like ${c.title}`;
}
