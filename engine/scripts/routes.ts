/**
 * npm run routes -- --strong <model> --solid <model> --out <file>
 *
 * Writes the models and prices of the engine into a file for this machine. Asks
 * the service which models the key can use and reads the public price page, both
 * cost nothing. The key is neither printed nor written. The file belongs outside
 * of the repository.
 */
import { writeFileSync } from "node:fs";
import { relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { apiKey, heads } from "../src/llm.ts";
import { pricesFrom, seats, settingsFor } from "../src/routing.ts";

const { values } = parseArgs({
  options: {
    strong: { type: "string" },
    solid: { type: "string" },
    out: { type: "string" },
  },
});
const key = apiKey();
if (!key) throw Error("RISEBRICK_API_KEY is missing");
const get = async (url: string, headers?: Record<string, string>) => {
  const res = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw Error(`${new URL(url).host} answered ${res.status}`);
  return res;
};
const [offered, prices] = await Promise.all([
  get("https://api.anthropic.com/v1/models?limit=100", heads(key))
    .then((r) => r.json() as Promise<{ data: { id: string }[] }>)
    .then(({ data }) => data.map((m) => m.id)),
  get("https://platform.claude.com/docs/en/about-claude/pricing.md")
    .then((r) => r.text())
    .then(pricesFrom),
]);
if (!values.strong) {
  console.table(
    Object.fromEntries(
      offered.flatMap((id) => {
        const p = prices.get(id);
        return p
          ? [[id, { input: p.input, output: p.output, read: p.read }]]
          : [];
      }),
    ),
  );
  console.log("Choose with --strong, --solid and --out.");
  process.exit(0);
}
const settings = settingsFor(
  { strong: values.strong, solid: values.solid ?? values.strong },
  offered,
  prices,
);
if (values.out) {
  const file = resolve(values.out);
  const repo = fileURLToPath(new URL("../..", import.meta.url));
  if (!relative(repo, file).startsWith(".."))
    throw Error("Put the file outside of the repository");
  writeFileSync(
    file,
    `# Models and prices, read ${new Date().toISOString()}\n` +
      Object.entries(settings)
        .map(([k, v]) => `export ${k}='${v}'\n`)
        .join(""),
    { mode: 0o600 },
  );
  console.log("Written: " + file);
} else console.log(settings);
console.table(
  Object.fromEntries(
    Object.entries(seats).map(([role, s]) => [
      role,
      {
        model:
          s.tier === "solid" && values.solid ? values.solid : values.strong,
        why: s.why,
      },
    ]),
  ),
);
