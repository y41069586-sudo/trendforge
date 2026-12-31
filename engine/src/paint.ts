import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import sharp from "sharp";

const engineRoot = fileURLToPath(new URL("..", import.meta.url));
const start = promisify(execFile);
type Start = (
  command: string,
  args: string[],
  options: {
    cwd: string;
    maxBuffer: number;
    timeout: number;
    env: NodeJS.ProcessEnv;
  },
) => Promise<unknown>;
/**
 * Draws one moment of a game. A quarter of an hour and a second try: a busy
 * machine is no fault of the game. The ant was sent back to be repaired because
 * one picture of its stove was late while three other games were built.
 */
export async function paint(
  scene: string,
  file: string,
  width: number,
  samples: number,
  run: Start = start,
) {
  const once = () =>
    run("node", ["scripts/frame.mjs", scene, file, String(width)], {
      cwd: engineRoot,
      maxBuffer: 1 << 26,
      timeout: 900_000,
      env: { ...process.env, SAMPLES: String(samples) },
    });
  await once().catch(once);
}
/** Moments of a film side by side, each with its time, as one picture. */
export async function strip(
  moments: { file: string; at: number }[],
  file: string,
) {
  const wide = 400;
  const tall = 225;
  const row = Math.min(3, moments.length);
  const rows = Math.ceil(moments.length / row);
  const tiles = await Promise.all(
    moments.map(async (m, i) => ({
      input: await sharp(m.file)
        .resize(wide - 4, tall - 4, { fit: "cover" })
        .composite([
          {
            input: Buffer.from(
              `<svg width="70" height="24"><rect width="70" height="24" fill="#000" opacity=".7"/><text x="6" y="17" font-family="sans-serif" font-size="14" fill="#fff">${m.at.toFixed(2)} s</text></svg>`,
            ),
            left: 0,
            top: 0,
          },
        ])
        .toBuffer(),
      left: (i % row) * wide + 2,
      top: Math.floor(i / row) * tall + 2,
    })),
  );
  await sharp({
    create: {
      width: row * wide,
      height: rows * tall,
      channels: 3,
      background: "#ffffff",
    },
  })
    .composite(tiles)
    .jpeg({ quality: 86 })
    .toFile(file);
}
