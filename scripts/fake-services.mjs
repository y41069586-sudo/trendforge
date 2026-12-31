// Roblox, Stripe and Resend for tests. Answers in the shapes of their documentation.
import { createHash, randomUUID } from "node:crypto";
import { createServer } from "node:http";

export async function startServices() {
  const calls = [], codes = new Map(), access = new Set(), refresh = new Set(), operations = new Map(), places = new Map();
  const games = new Map();
  const state = {
    /** What the customer ticks at Roblox. */
    granted: ["501"],
    refuseUpload: false,
    charts: { "up-and-coming": [], "top-trending": [] },
    life: 900,
    /** By lookup key, by payment, by id. */
    stripe: { prices: new Map(), payments: new Map(), disputes: new Map() },
  };
  const tokens = () => {
    const a = "at-" + randomUUID(), r = "rt-" + randomUUID();
    access.add(a);
    refresh.add(r);
    return { access_token: a, refresh_token: r, token_type: "Bearer", expires_in: state.life, scope: "openid profile universe:publish" };
  };
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks);
    const url = new URL(req.url, "http://x");
    const [, host, ...rest] = url.pathname.split("/"), path = "/" + rest.join("/");
    const form = /urlencoded/.test(req.headers["content-type"] ?? "") ? Object.fromEntries(new URLSearchParams(raw.toString())) : {};
    const send = (code, value) => res.writeHead(code, { "Content-Type": "application/json" }).end(JSON.stringify(value));
    calls.push({ host, path, method: req.method, query: url.search, form, raw, headers: req.headers });
    const bearer = (req.headers.authorization ?? "").replace("Bearer ", "");
    if (host === "api.stripe.com") {
      const { prices, payments, disputes } = state.stripe;
      const ask = url.searchParams;
      if (path === "/v1/prices") return send(200, { data: [prices.get(ask.get("lookup_keys[0]")) ?? { id: "price_1" }] });
      if (path.startsWith("/v1/prices/")) {
        const price = [...prices.values()].find((p) => p.id === path.split("/")[3]);
        return price ? send(200, price) : send(404, { error: { message: "No such price" } });
      }
      if (path === "/v1/invoice_payments") return send(200, { data: (payments.get(ask.get("payment[payment_intent]")) ?? []).map((invoice) => ({ invoice })) });
      if (path.startsWith("/v1/disputes/")) return send(200, disputes.get(path.split("/")[3]));
      return send(200, { url: state.stripeReturn });
    }
    if (host === "api.resend.com") return send(200, { id: randomUUID() });
    if (host === "apis.roblox.com" && path === "/oauth/v1/token") {
      if (form.client_id !== "client" || form.client_secret !== "client-secret") return send(401, { error: "invalid_client" });
      if (form.grant_type === "refresh_token") return refresh.delete(form.refresh_token) ? send(200, tokens()) : send(400, { error: "invalid_grant" });
      const wanted = codes.get(form.code);
      codes.delete(form.code);
      return wanted && wanted === createHash("sha256").update(form.code_verifier ?? "").digest("base64url") ? send(200, tokens()) : send(400, { error: "invalid_grant" });
    }
    if (path === "/oauth/v1/token/revoke") return refresh.delete(form.token), send(200, {});
    if (path === "/oauth/v1/token/resources") return send(200, { resource_infos: [{ owner: { id: "77", type: "User" }, resources: { universe: { ids: state.granted } } }] });
    if (path === "/oauth/v1/userinfo") return access.has(bearer) ? send(200, { sub: "77", preferred_username: "AnnaBuilds" }) : send(401, {});
    if (host === "apis.roblox.com" && path.startsWith("/assets/v1/assets/")) {
      if (req.method !== "PATCH" || !access.has(bearer)) return send(401, {});
      const op = "operations/" + randomUUID();
      operations.set(op, { left: 1, place: path.split("/").at(-1), file: raw.toString("utf8") });
      return send(200, { path: op, done: false });
    }
    if (path.startsWith("/assets/v1/operations/")) {
      const op = operations.get(path.slice(11));
      if (!op || !access.has(bearer)) return send(404, {});
      if (op.left-- > 0) return send(200, { path: path.slice(11), done: false });
      if (state.refuseUpload) return send(200, { path: path.slice(11), done: true, error: { code: 3, message: "Invalid file" } });
      places.set(op.place, op.file);
      return send(200, { path: path.slice(11), done: true, response: { assetId: op.place, revisionId: "4" } });
    }
    if (path === "/explore-api/v1/get-sorts")
      return state.charts ? send(200, { sorts: Object.entries(state.charts).map(([sortId, list]) => ({ sortId, games: list.map((universeId) => ({ universeId, isSponsored: false })) })) }) : send(200, { changed: true });
    if (host === "games.roblox.com") {
      const ids = (url.searchParams.get("universeIds") ?? "").split(",").map(Number);
      if (path === "/v1/games/votes") return send(200, { data: ids.map((id) => ({ id, upVotes: 9, downVotes: 1 })) });
      return send(200, {
        data: ids.filter((id) => games.has(id)).map((id) => ({ id, rootPlaceId: id * 10, description: "x", creator: { id: 1, name: "Someone", type: "User" }, playing: 0, visits: 0, favoritedCount: 0, genre: "All", created: "2026-01-01T00:00:00Z", updated: "2026-01-01T00:00:00Z", ...games.get(id) })),
      });
    }
    if (host === "thumbnails.roblox.com") return send(200, { data: [] });
    send(404, { unknown: host + path });
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  return {
    calls, games, places, state,
    url: `http://127.0.0.1:${server.address().port}`,
    /** Plays the consent page: checks the link and returns a code for its challenge. */
    consent(link) {
      const p = new URL(link).searchParams, code = randomUUID();
      codes.set(code, p.get("code_challenge"));
      return { code, state: p.get("state"), redirect: p.get("redirect_uri"), scope: p.get("scope") };
    },
    to: (host, path) => calls.filter((c) => c.host === host && c.path.startsWith(path)),
    stop() {
      server.close();
      server.closeAllConnections();
    },
  };
}
