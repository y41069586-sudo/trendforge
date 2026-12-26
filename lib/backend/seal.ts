import "server-only";
import { createCipheriv, createDecipheriv, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/** 32 random bytes in base64. Losing it only means that customers connect Roblox again. */
function key() {
  const k = Buffer.from(process.env.ROBLOX_TOKEN_KEY ?? "", "base64");
  if (k.length !== 32) throw new Error("ROBLOX_TOKEN_KEY must be 32 bytes in base64");
  return k;
}

/** AES-256-GCM. `owner` is bound in, so a value copied to another account does not open. */
export function seal(text: string, owner: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv).setAAD(Buffer.from(owner));
  const data = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), data]).toString("base64");
}

export function open(sealed: string, owner: string): string {
  const raw = Buffer.from(sealed, "base64");
  const d = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12)).setAAD(Buffer.from(owner)).setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([d.update(raw.subarray(28)), d.final()]).toString("utf8");
}

const mark = (user: string) => createHmac("sha256", key()).update("weekly|" + user).digest("base64url");
/** Ends the weekly mail without signing in. */
export const stopToken = (user: string) => `${user}.${mark(user)}`;
export function readStopToken(token: string): string | null {
  const [user, sig = ""] = token.split(".");
  if (!/^[\da-f-]{36}$/.test(user)) return null;
  const want = Buffer.from(mark(user)), got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got) ? user : null;
}
