/**
 * Photos of the real thing, for whoever draws it and whoever judges it. They
 * come from Wikimedia Commons, only search words go outside. They lie in a
 * folder on this machine and are looked at, nothing of them goes into a game.
 */
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { z } from "zod";
import type { Fetch } from "./study.ts";

export type Photo = { name: string; shows: string; file: string };
/** So many of one thing. The first one is often a detail or a museum piece. */
export const perThing = 3;
/** Their rules ask for a name of the program, a browser would be a lie. */
const visit: Fetch = async (url) => {
  const r = await fetch(url, {
    headers: { "User-Agent": "photo-reference/1.0" },
    signal: AbortSignal.timeout(20000),
  });
  if (!r.ok) throw Error(`${new URL(url).host} answered ${r.status}`);
  return new Uint8Array(await r.arrayBuffer());
};
const Page = z.object({
  error: z.object({ code: z.string() }).optional(),
  query: z
    .object({
      pages: z.record(
        z.string(),
        z.object({
          index: z.number(),
          imageinfo: z
            .array(
              z.object({
                thumburl: z.string(),
                width: z.number(),
                height: z.number(),
                mime: z.string(),
              }),
            )
            .min(1),
        }),
      ),
    })
    .optional(),
});
const address = (words: string) =>
  "https://commons.wikimedia.org/w/api.php?" +
  new URLSearchParams({
    action: "query",
    format: "json",
    generator: "search",
    gsrsearch: "filetype:bitmap " + words,
    gsrnamespace: "6",
    gsrlimit: "10",
    prop: "imageinfo",
    iiprop: "url|size|mime",
    iiurlwidth: "960",
  });
const store = () =>
  process.env.RISEBRICK_PHOTOS ??
  fileURLToPath(new URL("../out/photos/", import.meta.url));

/** Photos for some search words, from the shelf if somebody asked before. */
export async function photosOf(
  words: string,
  o: { get?: Fetch; dir?: string; pause?: number } = {},
): Promise<Photo[]> {
  const get = o.get ?? visit;
  const name = words
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  if (!name) return [];
  const key = createHash("sha256").update(name).digest("hex").slice(0, 16);
  const dir = join(o.dir ?? store(), key);
  const list = join(dir, "photos.json");
  if (existsSync(list)) {
    const known = JSON.parse(readFileSync(list, "utf8")) as Photo[];
    if (known.every((p) => existsSync(p.file))) return known;
  }
  const search = async () => {
    const page = Page.parse(
      JSON.parse(new TextDecoder().decode(await get(address(name)))),
    );
    if (page.error) throw Error("Photo search: " + page.error.code);
    return Object.values(page.query?.pages ?? {});
  };
  // They ask to come back later when busy. Once is polite, more is not.
  const pages = await search().catch(async (error: Error) => {
    if (!/429|503|busy/.test(error.message)) throw error;
    await sleep(o.pause ?? 15_000);
    return search();
  });
  const wide = pages
    .sort((a, b) => a.index - b.index)
    .map((p) => p.imageinfo[0])
    .filter(
      (f) =>
        /^image\/(jpeg|png)$/.test(f.mime) &&
        f.width >= 640 &&
        f.width / f.height > 0.6 &&
        f.width / f.height < 2.4 &&
        new URL(f.thumburl).host === "upload.wikimedia.org",
    );
  mkdirSync(dir, { recursive: true });
  const out: Photo[] = [];
  for (const f of wide) {
    if (out.length >= perThing) break;
    await sleep(Math.min(o.pause ?? 700, 700));
    const png = await get(f.thumburl)
      .then((b) =>
        sharp(b, { limitInputPixels: 2e7 })
          .resize(768, 512, { fit: "inside" })
          .png()
          .toBuffer(),
      )
      .catch(() => undefined);
    if (!png) continue;
    const file = join(dir, `photo-${out.length + 1}.png`);
    writeFileSync(file, png);
    out.push({
      name: `${name} ${out.length + 1}`,
      shows: `Photo of a real one: ${name}`,
      file,
    });
  }
  if (wide.length && !out.length) throw Error("Photos could not be fetched");
  if (out.length) {
    writeFileSync(list + ".part", JSON.stringify(out));
    renameSync(list + ".part", list);
  }
  return out;
}
