/**
 * What a person thinks of games without knowing what they cost, what the engine
 * thought of them or which try they are. Two kinds of looking are kept apart and
 * never added up: pictures, and really playing it in Roblox Studio. The key to
 * who is who opens once, after every game has a verdict.
 */
import { createHash, randomInt } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { extname, join } from "node:path";
import { z } from "zod";
import { fits, inEuro, type Tariff } from "./economics.ts";

const mark = z.int().min(1).max(5);
export const Verdict = z.strictObject({
  game: z.string().regex(/^spiel-\d+$/),
  by: z.enum(["bilder", "studio"]),
  /** Given before the order is read. */
  lust: mark,
  eigen: mark,
  /** Given after it. */
  passt: mark,
  /** Would they have kept it as the customer who paid for it? */
  nehmen: z.boolean(),
  worte: z.string().trim().max(600).default(""),
});
export type Verdict = z.infer<typeof Verdict>;
/** One order of one customer and what came of it. */
export type Tried = {
  name: string;
  /** Its folder, with game.rbxlx when one was delivered. */
  dir: string;
  idea: string;
  delivered: boolean;
  usd: number;
  unclear: number;
  credits: { used: number | null; left: number | null };
  pictures?: string;
  /** A script stood in for the model. Such a run measures nothing. */
  rehearsal: boolean;
};

const at = (base: string) => ({
  blind: join(base, "blind"),
  key: join(base, "geheim", "schluessel.json"),
  said: join(base, "urteile.json"),
  opened: join(base, "geheim", "geoeffnet.json"),
});
const read = <T>(file: string, or: T): T =>
  existsSync(file) ? (JSON.parse(readFileSync(file, "utf8")) as T) : or;
const write = (file: string, what: unknown) =>
  writeFileSync(file, JSON.stringify(what, null, 1) + "\n");

/** Lays the delivered games out under names that say nothing. */
export function lay(base: string, all: Tried[]) {
  const to = at(base);
  if (existsSync(to.key)) throw Error("These games are laid out already");
  const shown = all.filter((t) => t.delivered);
  for (let i = shown.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [shown[i], shown[j]] = [shown[j], shown[i]];
  }
  mkdirSync(join(base, "geheim"), { recursive: true, mode: 0o700 });
  const key: Record<string, string> = {};
  const orders: string[] = [];
  shown.forEach((t, i) => {
    const name = `spiel-${i + 1}`;
    key[name] = t.name;
    mkdirSync(join(to.blind, name), { recursive: true });
    copyFileSync(join(t.dir, "game.rbxlx"), join(to.blind, name, "game.rbxlx"));
    const album = t.pictures;
    if (album && existsSync(album))
      for (const [n, f] of readdirSync(album)
        .filter((f) => /\.(png|jpe?g|webp)$/.test(f))
        .sort()
        .slice(-6)
        .entries())
        copyFileSync(
          join(album, f),
          join(to.blind, name, `${n + 1}${extname(f)}`),
        );
    orders.push(`${name}: ${t.idea}`);
  });
  write(to.key, { key, all });
  mkdirSync(to.blind, { recursive: true });
  writeFileSync(join(to.blind, "bogen.md"), sheet(shown.length));
  writeFileSync(
    join(to.blind, "erst-danach-bestellungen.md"),
    `# Was bestellt war\n\nErst lesen, wenn Lust und Eigen für alle Spiele feststehen.\n\n${orders.map((o) => "- " + o).join("\n")}\n`,
  );
  return Object.keys(key);
}

const sheet = (n: number) => `# Blind-Urteil für ${n} Spiel${n === 1 ? "" : "e"}

Du weißt nicht, was ein Spiel gekostet hat und was die Engine davon hält. Das bleibt so, bis du alle beurteilt hast.

1. Sieh dir einen Ordner an, ohne die Datei mit den Bestellungen zu öffnen.
2. **Lust** von 1 bis 5: Würdest du das spielen?
3. **Eigen** von 1 bis 5: Hast du so etwas noch nicht gesehen?
4. Erst wenn das für alle Spiele feststeht: lies die Bestellungen.
5. **Passt** von 1 bis 5: Ist es das, was bestellt war?
6. **Nehmen** ja oder nein: Hättest du dafür 29 € im Monat bezahlt und es behalten?

Bilder und Studio sind zwei getrennte Urteile. Wer nur die Bilder gesehen hat, schreibt "bilder". Wer die Datei in Roblox Studio geöffnet und mindestens zehn Minuten gespielt hat, schreibt "studio".

So kommt ein Urteil an, eine Zeile je Spiel:

    spiel-1 bilder 4 5 3 ja Die Idee ist neu, aber der Anfang ist leer.
`;

/** "spiel-1 studio 4 5 3 ja Worte" */
export function parse(line: string): Verdict {
  const m =
    /^(spiel-\d+)\s+(bilder|studio)\s+(\d)\s+(\d)\s+(\d)\s+(ja|nein)(?:\s+(.*))?$/is.exec(
      line.trim(),
    );
  if (!m) throw Error(`Not a verdict: ${line.slice(0, 80)}`);
  return Verdict.parse({
    game: m[1].toLowerCase(),
    by: m[2].toLowerCase(),
    lust: +m[3],
    eigen: +m[4],
    passt: +m[5],
    nehmen: m[6].toLowerCase() === "ja",
    worte: m[7] ?? "",
  });
}

type Kept = Verdict & { at: string; blind: boolean };
/** Writes verdicts down. Once the key is open nobody is blind any more, and it says so. */
export function say(base: string, verdicts: Verdict[], now = new Date()) {
  const to = at(base);
  const { key } = read<{ key: Record<string, string> }>(to.key, { key: {} });
  const open = existsSync(to.opened);
  const kept = read<Kept[]>(to.said, []);
  for (const v of verdicts) {
    if (!key[v.game]) throw Error(`There is no ${v.game}`);
    const old = kept.findIndex((k) => k.game === v.game && k.by === v.by);
    // A verdict that was there when the key opened stays as it was.
    if (old >= 0 && open)
      throw Error(`${v.game} has its verdict, and the key is open`);
    if (old >= 0) kept.splice(old, 1);
    kept.push({ ...v, at: now.toISOString(), blind: !open });
  }
  write(to.said, kept);
  return missing(base);
}
/** Games nobody has judged yet. */
export function missing(base: string) {
  const to = at(base);
  if (!existsSync(to.key)) throw Error("Nothing is laid out here");
  const { key } = read<{ key: Record<string, string> }>(to.key, { key: {} });
  const kept = read<Kept[]>(to.said, []);
  return Object.keys(key).filter((g) => !kept.some((k) => k.game === g));
}

const mean = (all: number[]) =>
  all.length
    ? Math.round((all.reduce((a, b) => a + b, 0) / all.length) * 10) / 10
    : null;
/** Puts verdicts and money together. Refuses as long as a game is without a verdict. */
export function open(base: string, tariff: Tariff) {
  const to = at(base);
  const left = missing(base);
  if (left.length)
    throw Error(`The key stays closed, no verdict yet for ${left.join(", ")}`);
  const kept = read<Kept[]>(to.said, []);
  if (!existsSync(to.opened))
    write(to.opened, {
      at: new Date().toISOString(),
      digest: createHash("sha256").update(JSON.stringify(kept)).digest("hex"),
    });
  const { key, all } = read<{ key: Record<string, string>; all: Tried[] }>(
    to.key,
    { key: {}, all: [] },
  );
  const real = all.filter((t) => !t.rehearsal);
  const names = Object.fromEntries(
    Object.entries(key).map(([blind, name]) => [name, blind]),
  );
  const of = (by: Verdict["by"]) => {
    const mine = kept.filter((k) => k.by === by);
    const judged = real.flatMap((t) => {
      const v = mine.find((k) => k.game === names[t.name]);
      // An order that brought no game was paid by us and accepted by nobody.
      return t.delivered
        ? v
          ? [{ t, v }]
          : []
        : [{ t, v: undefined as Kept | undefined }];
    });
    return {
      games: mine.length,
      notBlind: mine.filter((k) => !k.blind).length,
      lust: mean(mine.map((k) => k.lust)),
      eigen: mean(mine.map((k) => k.eigen)),
      passt: mean(mine.map((k) => k.passt)),
      nehmen: mine.filter((k) => k.nehmen).length,
      tariff: fits(
        tariff,
        judged.map(({ t, v }) => ({
          usd: t.usd + t.unclear,
          accepted: v?.nehmen ?? false,
        })),
      ),
    };
  };
  return {
    tariff: tariff.id,
    orders: all.length,
    rehearsal: all.length - real.length,
    delivered: all.filter((t) => t.delivered).length,
    usd: Math.round(all.reduce((n, t) => n + t.usd, 0) * 1e6) / 1e6,
    unclear: Math.round(all.reduce((n, t) => n + t.unclear, 0) * 1e6) / 1e6,
    bilder: of("bilder"),
    studio: of("studio"),
    rows: all.map((t) => ({
      ...t,
      dir: undefined,
      pictures: undefined,
      game: names[t.name] ?? null,
      euro: inEuro(Math.ceil((t.usd + t.unclear) * 1e6), tariff) / 1e6,
      verdicts: kept.filter((k) => k.game === names[t.name]),
    })),
  };
}
export type Opened = ReturnType<typeof open>;

/** The result for the owner. Says first what it cannot say. */
export function told(r: Opened, tariff: Tariff) {
  const n = (x: number | null) =>
    x === null ? "–" : String(x).replace(".", ",");
  const eur = (x: number) => x.toFixed(2).replace(".", ",") + " €";
  const verdict = {
    unknown: "noch keine Aussage, dafür braucht es mindestens zehn Aufträge",
    fits: "passt",
    unsuitable: "reicht nicht",
  };
  const part = (name: string, p: Opened["bilder"]) =>
    p.games
      ? `- **${name}:** ${p.games} Spiele beurteilt${p.notBlind ? `, davon ${p.notBlind} nicht mehr blind` : ""}. Lust ${n(p.lust)}, Eigen ${n(p.eigen)}, Passt ${n(p.passt)} von 5. Genommen: ${p.nehmen}. Tarif: ${verdict[p.tariff.verdict]}.`
      : `- **${name}:** niemand hat das beurteilt.`;
  return [
    `# Testlauf mit ${tariff.credits} Credits`,
    "",
    ...(r.rehearsal
      ? [
          `**Achtung: ${r.rehearsal} von ${r.orders} Aufträgen waren eine Probe mit Skript statt Modell. Sie messen weder Kosten noch Kreativität.**`,
          "",
        ]
      : []),
    `${r.orders} Aufträge, ${r.delivered} Spiele geliefert. Bestätigte Kosten ${r.usd.toFixed(2)} $, ungeklärt höchstens ${r.unclear.toFixed(2)} $.`,
    "",
    part("Bilder", r.bilder),
    part("In Studio gespielt", r.studio),
    "",
    "Bilder und Studio werden nie zusammengezählt. Ob ein Spiel gut ist, sagt nur Studio.",
    "",
    "| Auftrag | Spiel | Kosten | Credits | Lust | Eigen | Passt | Nehmen | Gesehen | Worte |",
    "|---|---|---|---|---|---|---|---|---|---|",
    ...r.rows.flatMap((t) => {
      const start = `| ${t.idea.replaceAll("|", "/").slice(0, 90)} | ${t.game ?? "nicht geliefert"} | ${eur(t.euro)} | ${t.credits.used ?? "–"} |`;
      return t.verdicts.length
        ? t.verdicts.map(
            (v) =>
              `${start} ${v.lust} | ${v.eigen} | ${v.passt} | ${v.nehmen ? "ja" : "nein"} | ${v.by} | ${v.worte.replaceAll("|", "/").replaceAll("\n", " ")} |`,
          )
        : [`${start} – | – | – | – | – | |`];
    }),
    "",
    `${tariff.credits} Credits sind ein Versuch. Auf der Website steht davon nichts.`,
    "",
  ].join("\n");
}
