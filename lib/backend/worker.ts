import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

/** What the engine reads when a build starts from a trend. The original is never named. */
export const mechanicPrompt = (loop: string, twist: string) => `${twist}\nMechanic to use, everything else must be new: ${loop}`;

const digest = (s: string) => createHash("sha256").update(s).digest();

/** True when the request carries the named secret. An unset or short secret opens nothing. */
export function carries(request: Request, name: "WORKER_TOKEN" | "CRON_TOKEN") {
  const wanted = process.env[name] ?? "";
  const given = request.headers.get("authorization") ?? "";
  return wanted.length >= 32 && timingSafeEqual(digest(given), digest(`Bearer ${wanted}`));
}
