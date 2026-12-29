import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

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
