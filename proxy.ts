import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/** Renews the session and keeps signed-out visitors away from the dashboard. */
export async function proxy(request: NextRequest) {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !process.env.SUPABASE_SECRET_KEY) return NextResponse.next();
  let response = NextResponse.next({ request });
  const client = createServerClient(url, key, {
    cookieOptions: { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", path: "/" },
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(list) {
        for (const c of list) request.cookies.set(c.name, c.value);
        response = NextResponse.next({ request });
        for (const c of list) response.cookies.set(c.name, c.value, c.options);
      },
    },
  });
  const { data } = await client.auth.getClaims();
  if (data) return response;
  const locale = request.nextUrl.pathname.startsWith("/de") ? "de" : "en";
  const away = NextResponse.redirect(new URL(`/${locale}/login`, request.url));
  for (const c of response.cookies.getAll()) away.cookies.set(c);
  return away;
}

export const config = { matcher: ["/en/dashboard/:path*", "/de/dashboard/:path*"] };
