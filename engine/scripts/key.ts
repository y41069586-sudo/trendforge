/**
 * npm run key: says whether the key of the Claude API works. It only asks which
 * models there are, which costs nothing. The key itself is never printed.
 */
import { apiKey } from "../src/llm.ts";

const key = apiKey();
if (!key) {
  console.log(
    "Kein Schlüssel da. Er gehört in die Variable RISEBRICK_API_KEY.",
  );
  process.exit(1);
}
const res = await fetch("https://api.anthropic.com/v1/models?limit=100", {
  headers: { "x-api-key": key, "anthropic-version": "2023-06-01" },
  signal: AbortSignal.timeout(20_000),
}).catch((error: Error) => error);
if (res instanceof Error) {
  console.log("Die Claude API ist von hier nicht erreichbar: " + res.message);
  process.exit(1);
}
const body = (await res.json().catch(() => ({}))) as {
  data?: { id: string }[];
  error?: { type?: string; message?: string };
};
if (!res.ok) {
  console.log(
    `Der Schlüssel geht nicht (${res.status}): ${(body.error?.message ?? "ohne Begründung").replaceAll(key, "…")}`,
  );
  process.exit(1);
}
console.log(
  `Der Schlüssel geht. Modelle: ${(body.data ?? []).map((m) => m.id).join(", ")}`,
);
console.log("Ob Guthaben da ist, zeigt erst die erste bezahlte Anfrage.");
