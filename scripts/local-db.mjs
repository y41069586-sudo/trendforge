// A throwaway Postgres with the real migrations, for tests. Needs no Docker and no account.
import { execFileSync, spawnSync } from "node:child_process";
import { chownSync, existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const bin = process.env.PG_BIN ?? ["18", "17", "16", "15"].map((v) => `/usr/lib/postgresql/${v}/bin`).find(existsSync);

export function startDb() {
  if (!bin) throw Error("Set PG_BIN to the folder with initdb and pg_ctl");
  const dir = mkdtempSync(join(tmpdir(), "risebrick-db-"));
  // Postgres refuses to run as root.
  const asRoot = process.getuid() === 0;
  const uid = asRoot ? Number(execFileSync("id", ["-u", "postgres"])) : undefined;
  if (asRoot) chownSync(dir, uid, uid);
  const run = (cmd, args) => execFileSync(join(bin, cmd), args, { uid, stdio: "ignore", cwd: dir });
  run("initdb", ["-D", join(dir, "data"), "-U", "postgres", "-A", "trust", "--no-sync"]);
  run("pg_ctl", ["-D", join(dir, "data"), "-w", "-l", join(dir, "log"), "-o", `-k ${dir} -c listen_addresses='' -c fsync=off`, "start"]);
  /** Runs SQL and returns the last result as text, or throws the database message. */
  function sql(text, vars = {}) {
    const names = Object.entries(vars).flatMap(([k, v]) => ["-v", `${k}=${v}`]);
    const r = spawnSync("psql", ["-h", dir, "-U", "postgres", "-XqAt", "-v", "ON_ERROR_STOP=1", ...names], { input: text, encoding: "utf8", maxBuffer: 1 << 26 });
    if (r.status) throw Error(r.stderr.trim());
    return r.stdout.trim();
  }
  sql(readFileSync(join(root, "supabase/tests/local.sql"), "utf8"));
  const files = readdirSync(join(root, "supabase/migrations")).sort();
  for (const f of files) sql(readFileSync(join(root, "supabase/migrations", f), "utf8"));
  const role = (who, id) =>
    `begin; set local role ${who}; set local request.jwt.claim.sub = '${id ?? ""}';\n`;
  return {
    dir,
    sql,
    /** Acts as a signed-in customer, exactly like a request from the browser. */
    as: (id, text, vars) => sql(role("authenticated", id) + text + "\n;commit;", vars),
    anon: (text) => sql(role("anon") + text + "\n;commit;"),
    server: (text, vars) => sql(role("service_role") + text + "\n;commit;", vars),
    stop() {
      try {
        run("pg_ctl", ["-D", join(dir, "data"), "-m", "immediate", "stop"]);
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  };
}
