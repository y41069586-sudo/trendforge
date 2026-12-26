import { connected, rpc, serviceClient } from "@/lib/backend/server";
import { readStopToken } from "@/lib/backend/seal";

const page = (text: string, button = "") =>
  new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>Risebrick</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#08090b;color:#fff;font:17px/1.6 system-ui,sans-serif"><main style="padding:24px;text-align:center"><p>${text}</p>${button}</main>`, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" },
  });

/** Mail programs open links on their own, so the link asks first and only the button acts. */
export function GET(request: Request) {
  const user = readStopToken(new URL(request.url).searchParams.get("t") ?? "");
  if (!connected || !user) return page("This link is not valid. / Dieser Link ist ungültig.");
  return page("Stop the Monday mail? / Keine Montagsmail mehr?", `<form method="post"><button style="padding:12px 22px;border:0;border-radius:10px;background:#a6ff4d;color:#0a1404;font:700 16px system-ui">OK</button></form>`);
}

/** Also answers the one-click button of mail programs (RFC 8058). */
export async function POST(request: Request) {
  const user = readStopToken(new URL(request.url).searchParams.get("t") ?? "");
  if (!connected || !user) return page("This link is not valid. / Dieser Link ist ungültig.");
  await rpc(serviceClient(), "stop_weekly_email", { p_user: user });
  return page("Done. You will not get this mail again. / Erledigt. Du bekommst diese Mail nicht mehr.");
}
