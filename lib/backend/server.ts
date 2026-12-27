import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { io } from "next/cache";
import { cookies } from "next/headers";

const url = process.env.SUPABASE_URL ?? "";
const publishable = process.env.SUPABASE_PUBLISHABLE_KEY ?? "";
const secret = process.env.SUPABASE_SECRET_KEY ?? "";

/** Without a project the dashboard stays the labelled demo and nothing is stored. */
export const connected = Boolean(url && publishable && secret);
/** The engine machine has a model: it reads real games and asks its own questions while it builds. */
export const engineAsks = connected && process.env.ENGINE_ASKS === "1";

/** Sessions are only ever read on the server, so scripts in the page cannot see them. */
export const cookieOptions = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/" };

/** Acts as the signed-in customer. Row level security decides what comes back. */
export async function userClient() {
  const jar = await cookies();
  // The client reads the clock, which a prefetch must not freeze.
  await io();
  return createServerClient(url, publishable, {
    cookieOptions,
    cookies: {
      getAll: () => jar.getAll(),
      setAll(list) {
        try {
          for (const c of list) jar.set(c.name, c.value, c.options);
        } catch {
          // A page cannot write cookies. proxy.ts has already renewed the session.
        }
      },
    },
  });
}

/** Full access. For the worker, cron jobs and webhooks only. */
export const serviceClient = () => createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

/** Calls one SQL function. Throws the short code the function raised, e.g. "limit_reached". */
export async function rpc<T>(client: SupabaseClient, name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error } = await client.rpc(name, args);
  if (error) throw new Error(error.message, { cause: error.code });
  return data as T;
}
