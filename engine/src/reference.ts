import { readFileSync } from "node:fs";
import { loadLibrary } from "./library.ts";
const dump = readFileSync(
  new URL("../roblox.yml", import.meta.url),
  "utf8",
).split("roblox_classes:\n")[1];
const classes = new Map(
  dump
    .split(/\n(?=  [A-Za-z0-9_]+:)/)
    .map((row) => [row.split(":")[0].trim(), row]),
);
/** The type file knows methods with their arguments, the lint list does not. */
let typed: Map<string, { base?: string; rows: string[] }> | undefined;
function lookupType(type: string, member?: string) {
  const file = process.env.RISEBRICK_TYPES;
  if (!file) return null;
  if (!typed) {
    typed = new Map();
    const at =
      /^declare extern type (\w+)(?: extends (\w+))? with\n([\s\S]*?)^end$/gm;
    for (const [, name, base, body] of readFileSync(file, "utf8").matchAll(at))
      typed.set(name, {
        base,
        rows: body
          .split("\n")
          .map((l) => l.trim())
          .filter((l) => l && !l.startsWith("@")),
      });
  }
  const seen = new Set<string>();
  for (let name: string | undefined = type; name && !seen.has(name);) {
    seen.add(name);
    const row = typed.get(name);
    if (!row) return null;
    if (!member) return [`${name} extends ${row.base}`, ...row.rows].join("\n");
    const hit = row.rows.find((l) =>
      new RegExp(`^(function )?${member}[(:]`).test(l),
    );
    if (hit) return `${name}: ${hit}`;
    name = row.base;
  }
  return null;
}
export function lookupApi(type: string, member?: string) {
  if (/^\w+$/.test(type) && (!member || /^\w+$/.test(member))) {
    const hit = lookupType(type, member);
    if (hit) return hit;
  }
  if (process.env.RISEBRICK_API_DUMP) {
    type Entry = {
      Name: string;
      Superclass: string;
      Members: { Name: string }[];
    };
    const data = JSON.parse(
      readFileSync(process.env.RISEBRICK_API_DUMP, "utf8"),
    ) as { Classes: Entry[] };
    const byName = new Map(data.Classes.map((c) => [c.Name, c]));
    let row = byName.get(type);
    while (row) {
      if (!member) return JSON.stringify(row.Members.map((m) => m.Name));
      const hit = row.Members.find((m) => m.Name === member);
      if (hit) return JSON.stringify(hit);
      row = byName.get(row.Superclass);
    }
    return null;
  }
  let name = type;
  const found = new Set<string>();
  while (classes.has(name) && !found.has(name)) {
    found.add(name);
    const row = classes.get(name)!;
    if (!member || row.split("\n").some((l) => l.trim() === "- " + member))
      return row.trim();
    name = row.match(/superclass: (\w+)/)?.[1] ?? "";
  }
  return null;
}
export function searchLibrary(query: string) {
  const terms = query
    .toLowerCase()
    .split(/[^\p{L}\d]+/u)
    .filter((w) => w.length > 2);
  return [...loadLibrary().values()]
    .map(({ id, summary }) => ({
      id,
      summary,
      score: terms.filter((t) => (id + " " + summary).toLowerCase().includes(t))
        .length,
    }))
    .sort((a, b) => b.score - a.score)
    .filter((row) => row.score > 0)
    .slice(0, 8);
}
const docs = [
  [
    "animation creator ownership group",
    "animation/editor.md",
    "For a group-owned experience, choose the group as animation Creator. Upload ownership follows creationContext.",
  ],
  [
    "studio clients simulation",
    "studio/testing-modes.md",
    "Server & Clients supports up to eight simulated clients. Press F7 to start.",
  ],
  [
    "luau execution task",
    "reference/cloud/openapi.json",
    "Version-specific Luau execution session tasks expose state, output and structured logs. Default timeout is five minutes.",
  ],
  [
    "assets animation audio",
    "cloud/guides/usage-assets.md",
    "Upload one asset up to 20 MB. Animation accepts rbxm or rbxmx. Verify creator and experience permission.",
  ],
  [
    "studio mcp screenshot",
    "studio/mcp.md",
    "Use start_stop_play, screen_capture, execute_luau and get_console_output via the local Studio MCP connection.",
  ],
  [
    "developer products game pass",
    "reference/cloud/openapi.json",
    "Creation scopes are developer-product:write and game-pass:write.",
  ],
];
export function searchDocs(query: string) {
  return docs
    .filter(([topic]) =>
      topic.split(" ").some((t) => query.toLowerCase().includes(t)),
    )
    .map(([topic, path, summary]) => ({
      topic,
      summary,
      checked: "2026-12-17",
      source:
        "https://github.com/Roblox/creator-docs/blob/main/content/en-us/" +
        path,
    }));
}
