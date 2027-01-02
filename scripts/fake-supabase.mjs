// Stands in for a Supabase project in tests: the real migrations in a local Postgres,
// plus the few auth, function and storage calls the website makes. Never for real accounts.
import { createHmac, randomBytes, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { startDb } from "./local-db.mjs";

const b64 = (v) => Buffer.from(typeof v === "string" ? v : JSON.stringify(v)).toString("base64url");
const quote = (v) => (v === null || v === undefined ? "null" : `'${(typeof v === "object" ? JSON.stringify(v) : String(v)).replaceAll("'", "''")}'`);

export async function startSupabase() {
  const db = startDb();
  const jwtSecret = randomBytes(32).toString("hex");
  const keys = { publishable: "sb_publishable_" + randomUUID(), secret: "sb_secret_" + randomUUID() };
  const users = new Map(), refresh = new Map(), files = new Map(), uploads = new Map(), mails = [];
  let base = "", life = 3600, renewed = 0;
  const sign = (body) => {
    const data = b64({ alg: "HS256", typ: "JWT" }) + "." + b64(body);
    return data + "." + createHmac("sha256", jwtSecret).update(data).digest("base64url");
  };
  const read = (token = "") => {
    const [h, p, s] = token.split(".");
    if (!s || createHmac("sha256", jwtSecret).update(h + "." + p).digest("base64url") !== s) return null;
    const body = JSON.parse(Buffer.from(p, "base64url").toString());
    return body.exp * 1000 > Date.now() ? body : null;
  };
  const view = (u) => ({ id: u.id, aud: "authenticated", role: "authenticated", email: u.email, user_metadata: u.meta, app_metadata: {}, created_at: "2026-01-01T00:00:00Z" });
  const session = (u) => {
    const token = randomUUID();
    refresh.set(token, u);
    const now = Math.floor(Date.now() / 1000);
    return { access_token: sign({ sub: u.id, role: "authenticated", aud: "authenticated", session_id: randomUUID(), iat: now, exp: now + life }), token_type: "bearer", expires_in: life, expires_at: now + life, refresh_token: token, user: view(u) };
  };
  const server = createServer(async (req, res) => {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks);
    const url = new URL(req.url, "http://x"), path = url.pathname;
    const body = () => JSON.parse(raw.toString() || "{}");
    const send = (code, value) => res.writeHead(code, { "Content-Type": "application/json" }).end(JSON.stringify(value));
    const bearer = (req.headers.authorization ?? "").replace("Bearer ", "");
    const key = req.headers.apikey ?? bearer;
    const full = key === keys.secret;
    const claims = read(bearer);
    try {
      if (path.startsWith("/storage/v1/object/upload/sign/") && req.method === "PUT") {
        const target = uploads.get(url.searchParams.get("token"));
        if (!target) return send(400, { message: "Invalid token" });
        files.set(target, raw);
        return send(200, { Key: target });
      }
      if (path.startsWith("/storage/v1/object/sign/") && req.method === "GET") {
        const file = files.get(url.searchParams.get("token"));
        const name = url.searchParams.get("download");
        const heads = name ? { "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(name)}` } : {};
        return file ? res.writeHead(200, heads).end(file) : send(400, { message: "Invalid token" });
      }
      if (!full && key !== keys.publishable) return send(401, { message: "Invalid API key" });
      if (path === "/auth/v1/signup") {
        const { email, password, data } = body();
        if (users.has(email)) return send(422, { error_code: "user_already_exists", msg: "exists" });
        const id = db.sql(`insert into auth.users (email, raw_user_meta_data) values (${quote(email)}, ${quote(data ?? {})}) returning id;`);
        const u = { id, email, password, meta: data, hash: randomUUID(), confirmed: false };
        users.set(email, u);
        mails.push({ to: email, hash: u.hash, redirect: url.searchParams.get("redirect_to") });
        return send(200, view(u));
      }
      if (path === "/auth/v1/verify") {
        const u = [...users.values()].find((x) => x.hash === body().token_hash);
        if (!u) return send(403, { error_code: "otp_expired", msg: "expired" });
        u.confirmed = true;
        u.hash = undefined;
        return send(200, session(u));
      }
      if (path === "/auth/v1/token") {
        const b = body();
        if (url.searchParams.get("grant_type") === "refresh_token") {
          const u = refresh.get(b.refresh_token);
          renewed++;
          // Supabase accepts the same token again for ten seconds, for parallel requests.
          setTimeout(() => refresh.delete(b.refresh_token), 10000).unref();
          return u ? send(200, session(u)) : send(400, { error_code: "refresh_token_not_found", msg: "used" });
        }
        const u = users.get(b.email);
        if (!u || u.password !== b.password) return send(400, { error_code: "invalid_credentials", msg: "no" });
        return u.confirmed ? send(200, session(u)) : send(400, { error_code: "email_not_confirmed", msg: "no" });
      }
      if (path === "/auth/v1/user") {
        const u = claims && [...users.values()].find((x) => x.id === claims.sub);
        return u ? send(200, view(u)) : send(403, { error_code: "bad_jwt", msg: "no" });
      }
      if (path === "/auth/v1/logout") return res.writeHead(204).end();
      const run = (text) => (full ? db.server(text) : claims ? db.as(claims.sub, text) : db.anon(text));
      if (path.startsWith("/rest/v1/rpc/")) {
        const args = Object.entries(body()).map(([k, v]) => `${k.replace(/\W/g, "")} := ${quote(v)}`);
        const out = run(`select to_json(public.${path.slice(13).replace(/\W/g, "")}(${args.join(", ")}));`);
        return send(200, out ? JSON.parse(out) : null);
      }
      if (path.startsWith("/rest/v1/") && req.method !== "GET") {
        // Only the server writes to tables directly, one row at a time.
        if (!full) return send(403, { message: "permission denied" });
        const table = "public." + path.slice(9).replace(/\W/g, "");
        const where = [...url.searchParams].filter(([k, v]) => /^\w+$/.test(k) && v.startsWith("eq.")).map(([k, v]) => `${k} = ${quote(v.slice(3))}`).join(" and ");
        if (req.method === "DELETE") run(`delete from ${table} where ${where};`);
        else {
          const row = body(), cols = Object.keys(row).map((k) => k.replace(/\W/g, "")), json = quote(row);
          if (req.method === "PATCH") run(`update ${table} set (${cols}) = (select ${cols} from jsonb_populate_record(null::${table}, ${json})) where ${where};`.replace("set (" + cols + ") =", cols.length > 1 ? `set (${cols}) =` : `set ${cols} =`));
          else run(`insert into ${table} (${cols}) select ${cols} from jsonb_populate_record(null::${table}, ${json}) on conflict (${cols[0]}) do update set ${cols.map((c) => `${c} = excluded.${c}`)};`);
        }
        return res.writeHead(204).end();
      }
      if (path.startsWith("/rest/v1/") && req.method === "GET") {
        const where = [...url.searchParams].filter(([k, v]) => /^\w+$/.test(k) && v.startsWith("eq.")).map(([k, v]) => `${k} = ${quote(v.slice(3))}`);
        const out = run(`select coalesce(json_agg(t), '[]') from (select ${url.searchParams.get("select").replace(/[^\w, ]/g, "")} from public.${path.slice(9).replace(/\W/g, "")} ${where.length ? "where " + where.join(" and ") : ""}) t;`);
        const rows = JSON.parse(out);
        if (!/pgrst\.object/.test(req.headers.accept ?? "")) return send(200, rows);
        return rows.length === 1 ? send(200, rows[0]) : send(406, { code: "PGRST116", message: "not one row", details: `The result contains ${rows.length} rows` });
      }
      if (path.startsWith("/storage/v1/object/") && !full) return send(403, { message: "Forbidden" });
      if (path.startsWith("/storage/v1/object/upload/sign/")) {
        const token = randomUUID();
        uploads.set(token, decodeURIComponent(path.slice(31)));
        return send(200, { url: `/object/upload/sign/${path.slice(31)}?token=${token}` });
      }
      if (path.startsWith("/storage/v1/object/sign/")) return send(200, { signedURL: `/object/sign/x?token=${encodeURIComponent(decodeURIComponent(path.slice(24)))}` });
      if (path.startsWith("/storage/v1/object/builds/") && req.method === "GET") {
        const file = files.get(decodeURIComponent(path.slice(19)));
        return file ? res.writeHead(200).end(file) : send(404, { message: "Object not found" });
      }
      if (path.startsWith("/storage/v1/object/info/")) return files.has(decodeURIComponent(path.slice(24).replace(/^authenticated\//, ""))) ? send(200, { id: "1", name: "x" }) : send(404, { statusCode: "404", error: "not_found", message: "Object not found" });
      send(404, { message: "Unknown " + path });
    } catch (e) {
      const text = /ERROR:\s+(.+)/.exec(e.message)?.[1] ?? e.message;
      send(/permission denied/.test(text) ? 403 : 400, { code: "P0001", message: text });
    }
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));
  base = `http://127.0.0.1:${server.address().port}`;
  return {
    db, keys, mails, files, users,
    url: base,
    env: { SUPABASE_URL: base, SUPABASE_PUBLISHABLE_KEY: keys.publishable, SUPABASE_SECRET_KEY: keys.secret },
    get renewed() { return renewed; },
    /** Seconds an access token lives. Short ones test the renewal. */
    set life(s) { life = s; },
    stop() {
      server.close();
      server.closeAllConnections();
      db.stop();
    },
  };
}
