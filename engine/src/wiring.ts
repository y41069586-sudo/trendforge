/**
 * What in a game is connected to what. Systems that never hear of each other are
 * the usual way in which a big game falls apart: a value is written and nobody
 * reads it, a message is sent into the void, a module stands alone. Read out of
 * the code, so it is always the truth about this version and never a plan.
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadLibrary, resolveOrder } from "./library.ts";
import type { Files } from "./project.ts";

export type Node = {
  id: string;
  own: boolean;
  uses: string[];
  writes: string[];
  reads: string[];
  /** Topics that go to the server, from it, and what answers them. */
  asks: string[];
  binds: string[];
  sends: string[];
  hears: string[];
  offers: string[];
};
const all = (source: string, find: RegExp) => [
  ...new Set([...source.matchAll(find)].map((m) => m[1])),
];
/** Comments may name what the code does not do. */
const bare = (source: string) =>
  source.replace(/--\[(=*)\[[\s\S]*?\]\1\]/g, "").replace(/--[^\n]*/g, "");
export function read(id: string, text: string, own: boolean): Node {
  const s = bare(text);
  return {
    id,
    own,
    uses: all(s, /(?:systems|shared)\s*\[\s*"([\w/-]+)"\s*\]/g).filter(
      (x) => x !== id,
    ),
    writes: all(s, /:SetAttribute\(\s*"(\w+)"/g),
    reads: [
      ...new Set([
        ...all(s, /:GetAttribute\(\s*"(\w+)"/g),
        ...all(s, /:GetAttributeChangedSignal\(\s*"(\w+)"/g),
      ]),
    ],
    asks: all(s, /:(?:Ask|Request)\(\s*"([\w-]+)"/g),
    binds: all(s, /:Bind\(\s*"([\w-]+)"/g),
    sends: all(s, /:Send\([^"\n]*?"([\w-]+)"/g).filter((x) => x !== "all"),
    hears: /\bMessage\b/.test(s) ? all(s, /==\s*"([\w-]+)"/g) : [],
    offers: all(s, /^function \w+[.:]((?!Init\b|Start\b)[A-Za-z]\w*)/gm),
  };
}
/** One node for each system of the library that runs and each module. */
export function nodesOf(files: Files): Node[] {
  const library = loadLibrary();
  const used = [...files.keys()]
    .map((p) => /^systems\/(.+)\.json$/.exec(p)?.[1])
    .filter((id) => id !== undefined)
    .filter((id) => library.has(id));
  const nodes = resolveOrder(used, library).map((id) => {
    const { dir } = library.get(id)!;
    const text = ["shared", "server", "client"]
      .map((side) => join(dir, side + ".luau"))
      .filter((f) => existsSync(f))
      .map((f) => readFileSync(f, "utf8"))
      .join("\n");
    return read(id, text, false);
  });
  for (const [path, text] of files) {
    const name = /^modules\/\w+\/(\w+)\.luau$/.exec(path)?.[1];
    if (name) nodes.push(read("custom/" + name, text, true));
  }
  return nodes;
}
/** Attributes the engine, its runtime or Roblox itself write or read. */
const given = new Set(["Health", "WalkSpeed"]);
/** What does not fit together. Each one is worth a look, not every one is wrong. */
export function loose(files: Files): string[] {
  const nodes = nodesOf(files);
  const ids = new Set(nodes.map((n) => n.id));
  const every = (key: "writes" | "reads" | "asks" | "binds") =>
    new Set(nodes.flatMap((n) => n[key]));
  const [writes, reads, asks, binds] = [
    every("writes"),
    every("reads"),
    every("asks"),
    every("binds"),
  ];
  const heard = new Set(nodes.flatMap((n) => n.hears));
  // A value may be named in the settings of a system or in a scenario.
  const said = [...files]
    .filter(([p]) => p.endsWith(".json"))
    .map(([, t]) => t)
    .join("\n");
  const out: string[] = [];
  for (const n of nodes.filter((n) => n.own)) {
    for (const u of n.uses)
      if (!ids.has(u))
        out.push(`${n.id} uses ${u}, which is not part of the game`);
    for (const r of n.reads)
      if (!writes.has(r) && !given.has(r) && !said.includes(`"${r}"`))
        out.push(`${n.id} reads the attribute ${r}, nobody writes it`);
    for (const w of n.writes)
      if (!reads.has(w) && !said.includes(`"${w}"`))
        out.push(
          `${n.id} writes the attribute ${w}, nobody reads it and no scenario checks it`,
        );
    for (const a of n.asks)
      if (!binds.has(a))
        out.push(
          `${n.id} asks the server "${a}", nothing there is bound to it`,
        );
    for (const b of n.binds)
      if (!asks.has(b) && !said.includes(`"${b}"`))
        out.push(`${n.id} waits for "${b}", no client ever asks it`);
    for (const s of n.sends)
      if (!heard.has(s))
        out.push(`${n.id} sends "${s}" to clients, nobody hears it`);
    const met =
      n.uses.some((u) => ids.has(u)) ||
      nodes.some((o) => o !== n && o.uses.includes(n.id)) ||
      n.reads.some((r) => nodes.some((o) => o !== n && o.writes.includes(r))) ||
      n.writes.some((w) => nodes.some((o) => o !== n && o.reads.includes(w)));
    if (!met && nodes.filter((o) => o.own).length > 1)
      out.push(`${n.id} stands alone, nothing in the game knows of it`);
  }
  return out;
}
/** The whole picture, or what surrounds one part of it. */
export function wiring(files: Files, about?: string) {
  const nodes = nodesOf(files);
  const lines = (n: Node) => {
    const { id, own: _, ...rest } = n;
    const full = Object.fromEntries(
      Object.entries(rest).filter(([, v]) => v.length),
    );
    return { id, ...full };
  };
  if (!about)
    return {
      modules: nodes.filter((n) => n.own).map(lines),
      library: nodes.filter((n) => !n.own).map((n) => n.id),
      loose: loose(files),
    };
  const find = about.replace(/^custom\//, "");
  const centre = nodes.find((n) => n.id === about || n.id === "custom/" + find);
  // The name of a system, or a value or message that several share.
  if (!centre) {
    const touching = nodes.flatMap((n) =>
      (["writes", "reads", "asks", "binds", "sends", "hears"] as const)
        .filter((k) => n[k].includes(about))
        .map((k) => `${n.id} ${k} ${about}`),
    );
    if (!touching.length) throw Error(`Nothing in the game is called ${about}`);
    return { about, touching };
  }
  return {
    about: lines(centre),
    usedBy: nodes.filter((n) => n.uses.includes(centre.id)).map((n) => n.id),
    valuesReadBy: Object.fromEntries(
      centre.writes.map((w) => [
        w,
        nodes.filter((n) => n.reads.includes(w)).map((n) => n.id),
      ]),
    ),
    valuesFrom: Object.fromEntries(
      centre.reads.map((r) => [
        r,
        nodes.filter((n) => n.writes.includes(r)).map((n) => n.id),
      ]),
    ),
  };
}
