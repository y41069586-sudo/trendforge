import { writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import type { Scene } from "./scene.ts";
import type { Finding, WorldReview } from "./world-review.ts";

export type Version = { dir: string; scene: Scene; review: WorldReview };
/** Views next to a finding or an accepted change first, then one per kind. */
function choose(review: WorldReview, rooms: Set<string>, limit: number) {
  const rank = (v: WorldReview["views"][number]) =>
    (v.kind === "spawn" && rooms.has("spawn")) || rooms.has(v.id)
      ? 0
      : rooms.has(v.room) && v.kind !== "spawn"
        ? 1
        : 2;
  const seen = new Map<string, number>();
  return review.views
    .filter((v) => v.kind !== "shot")
    .map((v) => {
      const key = rank(v) < 2 ? v.room + v.kind : v.kind;
      const n = seen.get(key) ?? 0;
      seen.set(key, n + 1);
      return { v, order: rank(v) + n * 3 };
    })
    .sort((a, b) => a.order - b.order)
    .slice(0, limit)
    .map((r) => r.v);
}
async function sheet(rows: { label: string; files: string[] }[], out: string) {
  const w = 640,
    h = 360,
    head = 30;
  const columns = Math.max(...rows.map((r) => r.files.length));
  const text = (s: string) =>
    Buffer.from(
      `<svg width="${w * columns}" height="${head}"><rect width="100%" height="100%" fill="#10151b"/><text x="12" y="20" font-family="sans-serif" font-size="15" fill="#e8eef2">${s.replace(/[<&>]/g, "")}</text></svg>`,
    );
  await sharp({
    create: {
      width: w * columns,
      height: (h + head) * rows.length,
      channels: 3,
      background: "#10151b",
    },
  })
    .composite(
      rows.flatMap((r, i) => [
        { input: text(r.label), left: 0, top: i * (h + head) },
        ...r.files.map((input, j) => ({
          input,
          left: j * w,
          top: i * (h + head) + head,
        })),
      ]),
    )
    .png()
    .toFile(out);
}

/**
 * Draws the exported geometry from the planned viewpoints, one row per view and
 * one column per version. Diagnostic previews, never Roblox screenshots.
 */
export async function pictures(
  versions: Version[],
  focus: Finding[],
  limit: number,
  out: string,
) {
  const rooms = new Set<string>();
  for (const f of focus) rooms.add(f.rule === "spawn-misses-goal" ? "spawn" : f.room);
  const picked = choose(versions[0].review, rooms, limit);
  const rows: { label: string; files: string[] }[] = [];
  for (const view of picked) {
    const files: string[] = [];
    for (const v of versions) {
      // The spawn view turns with the spawn. All others keep the same camera.
      const same = v.review.views.find((o) => o.id === view.id) ?? view;
      const file = join(v.dir, view.id + ".png");
      writeFileSync(file, await v.scene.picture(same));
      files.push(file);
    }
    rows.push({
      label: view.id + (files.length > 1 ? "   before | after" : ""),
      files,
    });
  }
  if (rows.length) await sheet(rows, out);
  return picked;
}
