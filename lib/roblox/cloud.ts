import "server-only";
import { rpc, serviceClient } from "@/lib/backend/server";
import { open, seal } from "@/lib/backend/seal";
import { siteUrl } from "@/lib/backend/site";

/**
 * Roblox OAuth 2.0 and Open Cloud, always in the name of the customer.
 * The older place version endpoint accepts API keys only. With OAuth a place
 * is updated through the Assets API.
 */
const api = "https://apis.roblox.com";
const id = process.env.ROBLOX_CLIENT_ID ?? "";
const secret = process.env.ROBLOX_CLIENT_SECRET ?? "";
const SCOPES = "openid profile universe:publish";

export const robloxOpen = Boolean(id && secret && process.env.ROBLOX_TOKEN_KEY);
export const callbackUrl = `${siteUrl}/api/roblox/callback`;

export const authorizeUrl = (state: string, challenge: string) =>
  `${api}/oauth/v1/authorize?${new URLSearchParams({
    client_id: id,
    redirect_uri: callbackUrl,
    scope: SCOPES,
    response_type: "code",
    // Lets the customer choose again which games Risebrick may touch.
    prompt: "select_account consent",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  })}`;

interface Tokens {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  scope: string;
}

async function form<T>(path: string, fields: Record<string, string>): Promise<T> {
  const res = await fetch(`${api}/oauth/v1/${path}`, {
    method: "POST",
    body: new URLSearchParams({ client_id: id, client_secret: secret, ...fields }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Roblox ${path} answered ${res.status}`);
  return (await res.json().catch(() => ({}))) as T;
}

const columns = (user: string, t: Tokens) => ({
  access_token_enc: seal(t.access_token, user),
  refresh_token_enc: seal(t.refresh_token, user),
  expires_at: new Date(Date.now() + t.expires_in * 1000).toISOString(),
  scopes: t.scope.split(" "),
});

/** Ends the OAuth round trip and remembers which games were granted. */
export async function connect(user: string, code: string, verifier: string) {
  const tokens = await form<Tokens>("token", { grant_type: "authorization_code", code, code_verifier: verifier });
  const [who, granted] = await Promise.all([
    fetch(`${api}/oauth/v1/userinfo`, { headers: { Authorization: `Bearer ${tokens.access_token}` }, signal: AbortSignal.timeout(15000) }).then((r) => {
      if (!r.ok) throw new Error(`Roblox userinfo answered ${r.status}`);
      return r.json() as Promise<{ sub: string; preferred_username?: string }>;
    }),
    form<{ resource_infos?: { resources?: { universe?: { ids?: string[] } } }[] }>("token/resources", { token: tokens.access_token }),
  ]);
  const universes = (granted.resource_infos ?? []).flatMap((r) => r.resources?.universe?.ids ?? []).map(Number).filter(Number.isSafeInteger);
  const { error } = await serviceClient()
    .from("roblox_connections")
    .upsert({ user_id: user, roblox_user_id: Number(who.sub), roblox_name: who.preferred_username ?? null, universes: [...new Set(universes)], refreshing_until: null, ...columns(user, tokens) });
  if (error) throw new Error(error.message);
}

export async function disconnect(user: string) {
  const db = serviceClient();
  const { data } = await db.from("roblox_connections").select("refresh_token_enc").eq("user_id", user).maybeSingle();
  if (!data) return;
  // Deleted here in any case, even when Roblox cannot be reached.
  await form("token/revoke", { token: open(data.refresh_token_enc, user) }).catch((e: Error) => console.warn("[roblox]", e.message));
  await db.from("roblox_connections").delete().eq("user_id", user);
}

/** A valid access token. Refresh tokens work once, so only one request at a time may use one. */
export async function accessToken(user: string): Promise<string> {
  const db = serviceClient();
  for (let i = 0; i < 20; i++) {
    const { data } = await db.from("roblox_connections").select("access_token_enc, refresh_token_enc, expires_at").eq("user_id", user).maybeSingle();
    if (!data) throw new Error("not_connected");
    if (Date.parse(data.expires_at) - Date.now() > 60_000) return open(data.access_token_enc, user);
    if (await rpc<boolean>(db, "lock_roblox_refresh", { p_user: user })) {
      try {
        const next = await form<Tokens>("token", { grant_type: "refresh_token", refresh_token: open(data.refresh_token_enc, user) });
        await db.from("roblox_connections").update({ ...columns(user, next), refreshing_until: null }).eq("user_id", user);
        return next.access_token;
      } catch (e) {
        await db.from("roblox_connections").update({ refreshing_until: null }).eq("user_id", user);
        console.warn("[roblox]", (e as Error).message);
        throw new Error("not_connected");
      }
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error("busy");
}

interface Operation {
  path: string;
  done?: boolean;
  response?: { revisionId?: string };
  error?: { message?: string };
}

/** Sends a new version of the place. Roblox works on it afterwards. */
export async function uploadPlace(token: string, place: number, file: Blob): Promise<string> {
  const body = new FormData();
  body.set("request", JSON.stringify({ assetId: String(place), assetType: "Place", published: true }));
  body.set("fileContent", new Blob([file], { type: "application/xml" }), "game.rbxlx");
  const res = await fetch(`${api}/assets/v1/assets/${place}`, { method: "PATCH", headers: { Authorization: `Bearer ${token}` }, body, signal: AbortSignal.timeout(25000) });
  if (!res.ok) throw new Error(res.status === 401 || res.status === 403 ? "not_granted" : `Roblox upload answered ${res.status}`);
  const op = (await res.json()) as Operation;
  if (!/^operations\/[\w-]+$/.test(op.path)) throw new Error("Roblox upload answered without an operation");
  return op.path;
}

async function uploadState(token: string, operation: string): Promise<{ done: boolean; ok: boolean; version: number | null }> {
  const res = await fetch(`${api}/assets/v1/${operation}`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`Roblox operation answered ${res.status}`);
  const op = (await res.json()) as Operation;
  if (op.error) console.warn("[roblox] upload refused", op.error.message);
  return { done: Boolean(op.done), ok: Boolean(op.done && op.response && !op.error), version: Number(op.response?.revisionId) || null };
}

/** Closes an upload once Roblox is done with it. The open page and the clock may both ask. */
export async function settleUpload(user: string, id: string, operation: string): Promise<"pending" | "done" | "failed"> {
  try {
    const state = await uploadState(await accessToken(user), operation);
    if (!state.done) return "pending";
    await rpc(serviceClient(), "finish_publication", { p_id: id, p_ok: state.ok, p_version: state.version });
    return state.ok ? "done" : "failed";
  } catch (e) {
    console.warn("[roblox]", (e as Error).message);
    return "pending";
  }
}
