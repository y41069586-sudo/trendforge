import sharp from "sharp";
import { z } from "zod";
import type { GameRecord, Relative } from "./brain.ts";
import { placeOf, readIdea, type Context } from "./interview.ts";

/**
 * Looks at real games before anything is planned. Public pages only: what the
 * maker writes, what the game sells and awards, what a wiki and video titles
 * call it, and how bright and colourful its pictures are. Every finding keeps
 * the words it was read from. What nobody wrote down stays unknown, a picture
 * is measured but not understood without a model.
 *
 * Nothing here is copied into a game: findings are names of mechanics, the
 * numbers and texts stay in the report.
 */
const Proof = z.strictObject({
  from: z.enum(["description", "shop", "badge", "wiki", "video"]),
  text: z.string(),
});
const Finding = z.strictObject({
  id: z.string(),
  label: z.string(),
  /** Read from the maker or the wiki, or from two kinds of source. */
  sure: z.boolean(),
  proof: z.array(Proof).min(1),
});
const Item = z.strictObject({ name: z.string(), robux: z.number().nullable() });
const Look = z.strictObject({
  pictures: z.int(),
  /** 0 is black, 1 is white. */
  bright: z.number(),
  /** 0 is grey, 1 is a toy box. */
  colour: z.number(),
  /** Most frequent strong colours. For the report, never for the game. */
  colours: z.array(z.string()),
});
export const Study = z.strictObject({
  version: z.literal(1),
  checked: z.string(),
  universe: z.int(),
  title: z.string(),
  creator: z.string(),
  playing: z.int(),
  visits: z.int(),
  likes: z.number().nullable(),
  genre: z.string(),
  since: z.string(),
  players: z.int(),
  sources: z.array(z.url()).min(1),
  findings: z.array(Finding),
  shop: z.array(Item),
  videos: z.array(
    z.strictObject({ title: z.string(), views: z.number(), url: z.url() }),
  ),
  look: Look.optional(),
  /** Sources that did not answer. */
  missing: z.array(z.string()),
});
export type Study = z.infer<typeof Study>;

/**
 * What games of this kind are made of. `say` is the sentence the planner
 * understands, `system` the part of the library that plays it. Without one the
 * finding is reported as open instead of being left out silently.
 */
type Trait = {
  id: string;
  label: string;
  words: RegExp;
  system?: string;
  say?: string;
};
export const traits: Trait[] = [
  {
    id: "steps",
    label: "Every step raises a value",
    words:
      /every step|each step|per step|\+\s?1 speed|walk(?:ing)? (?:gives|to gain|increases)|speed continuously increases/i,
    system: "player/stride",
    say: "every step makes players faster, through stages that need more and more speed",
  },
  {
    id: "treadmill",
    label: "Training on better and better equipment",
    words: /treadmill|\bgym\b|dumbbell|train(?:ing)? (?:your|to)|workout/i,
    system: "player/training",
  },
  {
    id: "rebirth",
    label: "Rebirth: start over for a lasting multiplier",
    words: /\brebirths?\b|\bprestige\b|\breborn\b/i,
    system: "player/rebirth",
  },
  {
    id: "worlds",
    label: "New worlds or zones open one after another",
    words:
      /\bworld \d|\[w\d|new worlds?\b|\bzones?\b|unlock (?:new )?(?:areas?|islands?|maps?)|each area|various areas/i,
    system: "world/areas",
  },
  {
    id: "course",
    label: "Run and jump course",
    words:
      /\bobby\b|parkour|obstacles?\b|run, jump|jump (?:over|across)|(?:last|final|every|skip) (?:stage|level)|\btower of\b/i,
    system: "world/checkpoints",
    say: "a climbing course with checkpoints",
  },
  {
    id: "chase",
    label: "Something chases the players",
    words:
      /\bchas(?:e|es|ed|ing)\b|run from|escape (?:the|from)|don'?t get caught|hunts? you/i,
    system: "npc/hunter",
    say: "a maze where players fetch coins while a monster chases them",
  },
  {
    id: "pets",
    label: "Hatch and collect creatures",
    words: /\bpets?\b|hatch|\bbrainrots?\b/i,
    system: "economy/collection",
  },
  {
    id: "income",
    label: "Collected things earn money by themselves",
    words:
      /passive income|earn(?:s|ing)? (?:you )?(?:money|cash|coins)|per second|money while|make(?:s)? you money|generate(?:s)? (?:cash|money|income)/i,
    system: "economy/collection",
  },
  {
    id: "steal",
    label: "Players take things from each other's base",
    words: /\bsteal|\brob\b|\bheist|protect your (?:base|collection)/i,
  },
  {
    id: "base",
    label: "Every player has an own base or plot",
    words:
      /your (?:own )?(?:base|plot|garden|farm|house|island|tycoon|shop|restaurant)\b/i,
    system: "economy/tycoon",
    say: "a tycoon where each player builds a workshop",
  },
  {
    id: "gather",
    label: "Collect and sell",
    words:
      /\bcollect(?:ing)?\b.*\bsell|\bsell (?:your|them|it|fish|ores?|crops?|fruit)|\bmine (?:ores?|gems?)|harvest/i,
    system: "world/areas",
    say: "a field where players collect and sell things",
  },
  {
    id: "plant",
    label: "Plant, wait, harvest",
    words: /\bplant(?:s|ing)?\b|\bseeds?\b|grow (?:your|plants|crops)/i,
  },
  {
    id: "fishing",
    label: "Fishing with a reaction game",
    words: /\bfish(?:ing)?\b|\brod\b/i,
  },
  {
    id: "drive",
    label: "Cars",
    words: /\bcars?\b|\bdriv(?:e|ing)\b|\bdrift|\bvehicles?\b/i,
    system: "vehicle/car",
    say: "a race track with 3 laps",
  },
  {
    id: "fight",
    label: "Fighting with weapons or skills",
    words: /\bfight|\bcombat|\bpvp\b|\bswords?\b|\bguns?\b/i,
    system: "player/combat",
  },
  {
    id: "foes",
    label: "Enemies and bosses",
    words:
      /\bboss(?:es)?\b|(?:defeat|slay|fight|kill|battle)\w* .{0,24}(?:enem(?:y|ies)|monsters?|mobs?|zombies?)\b|\bdungeons?\b/i,
    system: "npc/foes",
    say: "a land where players fight monsters and defeat the boss",
  },
  {
    id: "survive",
    label: "Survive rounds or nights",
    words:
      /\bsurviv(?:e|al)\b|\bnights?\b (?:in|\d)|last (?:one|player) standing/i,
    system: "core/survive",
    say: "a refuge that players keep running to survive three minutes of storm",
  },
  {
    id: "hide",
    label: "Hide from a threat",
    words:
      /\bhid(?:e|ing) (?:from|in|under|and)\b|closets?\b|don'?t make a sound/i,
    system: "world/hiding",
  },
  {
    id: "story",
    label: "Story in chapters",
    words: /\bchapters?\b|\bstory\b|\bendings?\b/i,
    system: "story/objectives",
  },
  {
    id: "trails",
    label: "Trails and auras to show off",
    words: /\btrails?\b|\bauras?\b/i,
    system: "player/perks",
  },
  {
    id: "multiplier",
    label: "Paid multipliers",
    words:
      /(?:\b[x×]\s?\d|\b\d+\s?[x×])\s?(?:speed|money|cash|coins|wins|luck|growth|strength)|multiplier/i,
    system: "monetization/passes",
  },
  {
    id: "lucky",
    label: "Rarity and luck",
    words:
      /\bluck(?:y)?\b|\brar(?:e|est|ity)\b|\blegendary\b|\bmythic(?:al)?\b|\bsecrets?\b/i,
    system: "economy/collection",
  },
  {
    id: "trade",
    label: "Trading",
    words:
      /\btrading\b|\btrade (?:with|your|pets|items|booth|plaza)|trade booth/i,
    system: "economy/trade",
  },
  {
    id: "codes",
    label: "Codes",
    words: /\bcodes?\b/i,
    system: "economy/rewards",
  },
  {
    id: "daily",
    label: "Free gifts for coming back",
    words: /\bdaily\b|free gift|free reward|login/i,
    system: "economy/rewards",
  },
  {
    id: "events",
    label: "Limited events",
    words:
      /\b(?:random|special|hourly|weekly|live|server) events?\b|\blimited\b|\bupdate every|admin abuse/i,
    system: "core/events",
  },
  {
    id: "offline",
    label: "Earnings while away",
    words: /\boffline\b|while (?:you(?:'re| are) )?away|\bafk\b/i,
    system: "economy/collection",
  },
  {
    id: "index",
    label: "Collection book with rewards",
    words: /\bindex\b|collection book|complete (?:the|your) collection/i,
    system: "economy/collection",
  },
  {
    id: "friends",
    label: "Together with friends",
    words: /with (?:your )?friends|\bco-?op\b|\bteam ?mates?\b|multiplayer/i,
    system: "core/party",
  },
  {
    id: "best",
    label: "Compete for the top of the server",
    words:
      /leaderboards?|fastest on|top players?|become the (?:best|fastest|strongest|richest)/i,
    system: "meta/leaderboard",
  },
  {
    id: "badges",
    label: "Badges",
    words: /\bbadges?\b/i,
    system: "meta/badges",
  },
  {
    id: "levels",
    label: "Levels and ranks",
    words: /\blevel(?:s| up|ing)\b|\bxp\b|\brank(?:s| up)\b/i,
    system: "player/levels",
  },
  {
    id: "secrets",
    label: "Hidden things to find",
    words:
      /\bhidden (?:areas?|places?|items?|rooms?|treasures?|secrets?)|find (?:all )?(?:the )?secrets|easter eggs?|\bexplor/i,
    system: "world/secrets",
  },
  {
    id: "sound",
    label: "Satisfying sounds are part of the appeal",
    words: /\basmr\b|satisfying|soundpacks?/i,
    system: "fx/feel",
  },
];
type Text = z.infer<typeof Proof>;
const strong = new Set(["description", "shop", "badge", "wiki"]);
/** Reads traits from texts. One weak hint alone is not sure. */
export function mine(texts: Text[]): Study["findings"] {
  return traits.flatMap((t) => {
    const proof: Text[] = [];
    for (const { from, text } of texts) {
      if (proof.filter((p) => p.from === from).length >= 2) continue;
      const hit = t.words.exec(text);
      if (!hit) continue;
      // The words around the hit, cut at whole words.
      const start = text.lastIndexOf(" ", Math.max(0, hit.index - 30)) + 1;
      const cut = text
        .slice(start, hit.index + hit[0].length + 40)
        .replace(/\s+/g, " ")
        .trim();
      proof.push({ from, text: cut.length > 90 ? cut.slice(0, 90) : cut });
    }
    if (!proof.length) return [];
    const kinds = new Set(proof.map((p) => p.from));
    return [
      {
        id: t.id,
        label: t.label,
        sure: [...kinds].some((k) => strong.has(k)) || kinds.size > 1,
        proof: proof.slice(0, 4),
      },
    ];
  });
}

export type Fetch = (url: string) => Promise<Uint8Array>;
/** Reads one public page. No cookies, no account, nothing about the user. */
export const online: Fetch = async (url) => {
  const r = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0",
      "Accept-Language": "en-US",
      ...(/youtube/.test(url) ? { Cookie: "CONSENT=YES+1" } : {}),
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw Error(`${new URL(url).host} answered ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
};
const decode = (b: Uint8Array) => new TextDecoder().decode(b);
const Hit = z.object({
  universeId: z.number(),
  name: z.string(),
  playerCount: z.number().default(0),
  totalUpVotes: z.number().default(0),
  totalDownVotes: z.number().default(0),
  isSponsored: z.boolean().default(false),
});
type Hit = z.infer<typeof Hit>;
/** Games Roblox finds for some words, without paid places. */
export async function find(query: string, get: Fetch = online): Promise<Hit[]> {
  const page = z
    .object({
      searchResults: z.array(
        z.object({
          contentGroupType: z.string().optional(),
          contents: z.array(z.unknown()),
        }),
      ),
    })
    .parse(
      JSON.parse(
        decode(
          await get(
            `https://apis.roblox.com/search-api/omni-search?searchQuery=${encodeURIComponent(query)}&pageToken=&sessionId=a&pageType=all`,
          ),
        ),
      ),
    );
  return page.searchResults
    .flatMap((r) => r.contents)
    .flatMap((c) => {
      const hit = Hit.safeParse(c);
      return hit.success && !hit.data.isSponsored ? [hit.data] : [];
    });
}
const plain = (s: string) =>
  s
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\[[^\]]*\]|\([^)]*\)/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
/**
 * The game somebody means by a name. All words have to be in the title, and of
 * those the one most people play, since copies carry the same words.
 */
export function pick(name: string, hits: Hit[]): Hit | undefined {
  const words = plain(name)
    .split(" ")
    .filter(
      (w) => !/^(?:a|an|the|das|der|die|ein|eine|roblox|game|spiel)$/.test(w),
    );
  if (!words.length) return;
  return hits
    .filter((h) => {
      const title = plain(h.name).split(" ");
      return words.every((w) => title.includes(w));
    })
    .sort((a, b) => b.playerCount - a.playerCount)[0];
}
/** Titles and views of the first videos on a search page. */
export function readVideos(html: string): Study["videos"] {
  const raw = /ytInitialData = (\{[\s\S]*?\});<\/script>/.exec(html)?.[1];
  if (!raw) return [];
  const out: Study["videos"] = [];
  const walk = (o: unknown): void => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== "object") return;
    const v = (o as Record<string, any>).videoRenderer;
    if (v?.videoId && /^[\w-]{11}$/.test(v.videoId)) {
      const url = "https://www.youtube.com/watch?v=" + v.videoId;
      if (!out.some((x) => x.url === url))
        out.push({
          title: String(v.title?.runs?.[0]?.text ?? "").slice(0, 120),
          views:
            Number(
              String(v.viewCountText?.simpleText ?? "").replace(/\D/g, ""),
            ) || 0,
          url,
        });
    }
    Object.values(o).forEach(walk);
  };
  walk(JSON.parse(raw));
  return out.slice(0, 14);
}
/** Wiki pages are read as text, without tables, links and quotes. */
export const readWiki = (source: string) =>
  source
    .replace(/<ref[^>]*\/>|<ref[^>]*>[\s\S]*?<\/ref>/g, " ")
    .replace(/\{\|[\s\S]*?\|\}/g, " ")
    .replace(/\{\{[^{}]*\}\}/g, " ")
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, "$1")
    .replace(/={2,}([^=]+)={2,}/g, ". $1. ")
    .replace(/'{2,}|<[^>]+>/g, "")
    .replace(/\s+/g, " ")
    .trim();
/** Brightness, strength of colour and the main strong colours of pictures. */
export async function lookAt(pictures: Uint8Array[]): Promise<Study["look"]> {
  const bins = new Map<string, number>();
  let bright = 0,
    colour = 0,
    n = 0,
    read = 0;
  for (const p of pictures) {
    const px = await sharp(p, { limitInputPixels: 2e7 })
      .resize(48, 27, { fit: "fill" })
      .removeAlpha()
      .toColourspace("srgb")
      .raw()
      .toBuffer()
      .catch(() => undefined);
    if (!px) continue;
    read++;
    for (let i = 0; i + 2 < px.length; i += 3) {
      const c = [px[i], px[i + 1], px[i + 2]];
      const top = Math.max(...c),
        low = Math.min(...c);
      bright += top / 255;
      const s = top ? (top - low) / top : 0;
      colour += (s * top) / 255;
      n++;
      if (s > 0.45 && top > 90) {
        const key = c.map((v) => Math.round(v / 51) * 51).join();
        bins.set(key, (bins.get(key) ?? 0) + 1);
      }
    }
  }
  if (!n) return;
  const two = (v: number) => Math.round(v * 100) / 100;
  return {
    pictures: read,
    bright: two(bright / n),
    colour: two(colour / n),
    colours: [...bins]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([k]) =>
        k
          .split(",")
          .map((v) => Number(v).toString(16).padStart(2, "0"))
          .join(""),
      ),
  };
}

type Options = { get?: Fetch; now?: Date };
/** Everything public about one game. Missing sources do not stop it. */
export async function readGame(
  universe: number,
  o: Options = {},
): Promise<Study> {
  const get = o.get ?? online;
  const now = o.now ?? new Date();
  const json = async (url: string) =>
    JSON.parse(decode(await get(url))) as unknown;
  const page = z
    .object({
      data: z
        .array(
          z.object({
            rootPlaceId: z.number(),
            name: z.string(),
            description: z.string().nullable(),
            creator: z.object({ name: z.string() }),
            playing: z.number().nullable(),
            visits: z.number(),
            maxPlayers: z.number(),
            created: z.string(),
            genre_l1: z.string().optional(),
            genre_l2: z.string().optional(),
          }),
        )
        .length(1),
    })
    .parse(
      await json(`https://games.roblox.com/v1/games?universeIds=${universe}`),
    ).data[0];
  const sources = [`https://www.roblox.com/games/${page.rootPlaceId}`];
  const texts: Text[] = [
    { from: "description", text: page.name },
    ...(page.description ?? "")
      .split("\n")
      .map((text) => ({ from: "description" as const, text })),
  ];
  const missing: string[] = [];
  const attempt = async <T>(name: string, fn: () => Promise<T>) => {
    try {
      return await fn();
    } catch {
      missing.push(name);
    }
  };
  const name = plain(page.name.split(/[|:–—]/)[0]) || plain(page.name);
  const about = encodeURIComponent(name);
  const [passes, products, badges, votes, wiki, videos, pictures] =
    await Promise.all([
      attempt("passes", async () =>
        z
          .object({
            gamePasses: z.array(
              z.object({ name: z.string(), price: z.number().nullish() }),
            ),
          })
          .parse(
            await json(
              `https://apis.roblox.com/game-passes/v1/universes/${universe}/game-passes?passView=Full&pageSize=100`,
            ),
          )
          .gamePasses.map((p) => ({ name: p.name, robux: p.price ?? null })),
      ),
      attempt("products", async () =>
        z
          .object({
            developerProducts: z.array(
              z.object({
                Name: z.string(),
                PriceInRobux: z.number().nullish(),
              }),
            ),
          })
          .parse(
            await json(
              `https://apis.roblox.com/developer-products/v2/universes/${universe}/developerproducts?limit=100`,
            ),
          )
          .developerProducts.map((p) => ({
            name: p.Name,
            robux: p.PriceInRobux ?? null,
          })),
      ),
      attempt("badges", async () =>
        z
          .object({
            data: z.array(
              z.object({
                name: z.string(),
                description: z.string().nullable(),
              }),
            ),
          })
          .parse(
            await json(
              `https://badges.roblox.com/v1/universes/${universe}/badges?limit=100`,
            ),
          )
          .data.map((b) => [b.name, b.description].filter(Boolean).join(": ")),
      ),
      attempt("votes", async () => {
        const v = z
          .object({
            data: z.array(
              z.object({ upVotes: z.number(), downVotes: z.number() }),
            ),
          })
          .parse(
            await json(
              `https://games.roblox.com/v1/games/votes?universeIds=${universe}`,
            ),
          ).data[0];
        return (
          Math.round((v.upVotes / Math.max(1, v.upVotes + v.downVotes)) * 100) /
          100
        );
      }),
      attempt("wiki", async () => {
        const api =
          "https://roblox.fandom.com/api.php?format=json&action=query&";
        const found = z
          .object({
            query: z.object({
              search: z.array(
                z.object({ title: z.string(), pageid: z.number() }),
              ),
            }),
          })
          .parse(await json(`${api}list=search&srlimit=5&srsearch=${about}`))
          .query.search;
        // Pages are called Creator/Title.
        const hit = found.find(
          (f) => plain(f.title.split("/").at(-1)!) === name,
        );
        if (!hit) return;
        const text = z
          .object({
            query: z.object({
              pages: z.record(
                z.string(),
                z.object({
                  revisions: z.array(
                    z.object({
                      slots: z.object({ main: z.object({ "*": z.string() }) }),
                    }),
                  ),
                }),
              ),
            }),
          })
          .parse(
            await json(
              `${api}prop=revisions&rvprop=content&rvslots=main&pageids=${hit.pageid}`,
            ),
          );
        sources.push(
          "https://roblox.fandom.com/wiki/" +
            encodeURI(hit.title.replaceAll(" ", "_")),
        );
        return readWiki(
          Object.values(text.query.pages)[0].revisions[0].slots.main["*"],
        );
      }),
      attempt("videos", async () =>
        readVideos(
          decode(
            await get(
              `https://www.youtube.com/results?search_query=${encodeURIComponent(name + " roblox")}`,
            ),
          ),
        ),
      ),
      attempt("pictures", async () => {
        const list = z
          .object({
            data: z.array(
              z.object({
                thumbnails: z.array(
                  z.object({ imageUrl: z.string().nullable() }),
                ),
              }),
            ),
          })
          .parse(
            await json(
              `https://thumbnails.roblox.com/v1/games/multiget/thumbnails?universeIds=${universe}&countPerUniverse=5&defaults=true&size=768x432&format=Jpeg`,
            ),
          );
        return Promise.all(
          list.data
            .flatMap((d) => d.thumbnails)
            .flatMap((t) =>
              t.imageUrl?.startsWith("https://") ? [get(t.imageUrl)] : [],
            ),
        );
      }),
    ]);
  if (videos && !videos.length) missing.push("videos");
  const shop = [...(passes ?? []), ...(products ?? [])];
  for (const s of shop) texts.push({ from: "shop", text: s.name });
  for (const b of badges ?? []) texts.push({ from: "badge", text: b });
  // The start of a page describes the game, later parts its events and trivia.
  for (const s of (wiki ?? "").split(/(?<=\.)\s/).slice(0, 40))
    // A sentence that compares speaks about another game.
    if (!/such as the|similar to|compared|inspired by|concert/i.test(s))
      texts.push({ from: "wiki", text: s });
  // Only videos whose title names the game speak about it.
  const key = name.split(" ").filter((w) => w.length > 3);
  const own = (videos ?? []).filter((v) => {
    const title = ` ${plain(v.title)} `;
    return (
      title.includes(` ${name} `) ||
      title.replaceAll(" ", "").includes(name.replaceAll(" ", "")) ||
      // Two common words are also in titles of other games.
      (key.length > 2 && key.every((w) => title.includes(w)))
    );
  });
  for (const v of own) texts.push({ from: "video", text: v.title });
  if (own.length)
    sources.push(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(name + " roblox")}`,
    );
  // Two picture sources: the maker's posters and frames of real recordings.
  const frames = (
    await Promise.all(
      own
        .slice(0, 4)
        .map((v) =>
          get(`https://i.ytimg.com/vi/${v.url.slice(-11)}/hq2.jpg`).catch(
            () => undefined,
          ),
        ),
    )
  ).filter((f) => !!f);
  return Study.parse({
    version: 1,
    checked: now.toISOString(),
    universe,
    title: page.name,
    creator: page.creator.name,
    playing: page.playing ?? 0,
    visits: page.visits,
    likes: votes ?? null,
    genre: [page.genre_l1, page.genre_l2].filter(Boolean).join(" / "),
    since: page.created.slice(0, 10),
    players: page.maxPlayers,
    sources,
    findings: mine(texts),
    shop: shop.filter((s) => s.robux !== null).slice(0, 60),
    videos: own,
    look: await lookAt(frames.length ? frames : (pictures ?? [])),
    missing: [...new Set(missing)],
  });
}

const kinds: Record<string, string> = {
  launch: "throw simulator",
  stride: "speed escape simulator",
  build: "tycoon",
  gather: "simulator",
  climb: "obby",
  drive: "racing",
  fly: "plane",
  fight: "battle arena",
  battle: "monster fighting",
  chase: "escape",
  survive: "survival",
  story: "story",
  explore: "exploration",
};
/** Which activity of an idea a trait of a real game belongs to. */
const acts: Record<string, string> = {
  gather: "gather",
  plant: "gather",
  base: "build",
  income: "build",
  steps: "stride",
  course: "climb",
  drive: "drive",
  fight: "fight",
  foes: "battle",
  chase: "chase",
  survive: "survive",
};
/** Words Roblox can search for. Never the person's own text. */
export function searchFor(prompt: string) {
  const idea = readIdea(prompt);
  const kind = idea.fear ? "horror" : kinds[idea.acts[0] ?? ""];
  if (!kind) return;
  const place = idea.fear ? undefined : placeOf(idea);
  return place ? `${place.toLowerCase()} ${kind}` : kind;
}
/** Traits of a studied game that go by another name on its page. */
const alike: Partial<Record<string, string>> = {
  trading: "trade",
  stealing: "steal",
  zones: "worlds",
  checkpoints: "course",
  training: "treadmill",
  "offline-income": "offline",
  leaderboard: "best",
};
const doings: Partial<Record<string, string>> = { plant: "gather" };
/** What the engine knows about real games, for the questions it asks. */
export function contextOf(
  similar: Study[],
  reference?: Study,
  /** Studied games the idea is close to, or the named one alone. */
  known: { relatives?: Relative[]; named?: GameRecord } = {},
): Context {
  const popular: Record<string, number> = {};
  const kin = (known.relatives ?? []).filter(
    (r) => !similar.some((s) => s.universe === r.game.record.universe),
  );
  const near = kin.length < 3 ? [] : kin;
  for (const { game } of near)
    for (const a of new Set(game.record.acts.map((a) => doings[a] ?? a)))
      popular[a] = (popular[a] ?? 0) + 1;
  for (const s of similar)
    for (const a of new Set(
      s.findings.filter((f) => f.sure).flatMap((f) => acts[f.id] ?? []),
    ))
      popular[a] = (popular[a] ?? 0) + 1;
  const sure = reference?.findings.filter((f) => f.sure) ?? [];
  return {
    ...(similar.length || near.length
      ? { popular, games: similar.length + near.length }
      : {}),
    ...(reference || known.named
      ? {
          traits: [
            ...new Set([
              ...sure.map((f) => f.id),
              ...(known.named?.parts ?? []).map((p) => alike[p] ?? p),
            ]),
          ],
          acts: [
            ...new Set([
              ...sure.flatMap((f) => acts[f.id] ?? []),
              ...(known.named?.acts ?? []).map((a) => doings[a] ?? a),
            ]),
          ],
        }
      : {}),
  };
}
