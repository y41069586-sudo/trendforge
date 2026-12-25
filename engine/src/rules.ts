import type { Thing } from "./things.ts";

/**
 * Reads mechanics that no building block knows from plain sentences, such as
 * "Wenn 3 Spieler auf der Waage stehen, öffnet sich der Tresor", and turns them
 * into rules for core/rules plus the things they need. Nouns are free, only the
 * structure of event and effect is recognized. What cannot be read is reported,
 * never guessed.
 */
export type Condition = {
  of: "player" | "world";
  what: string;
  op: "min" | "max" | "is";
  value: number;
};
export type Effect = {
  act:
    | "add"
    | "set"
    | "open"
    | "close"
    | "raise"
    | "send"
    | "launch"
    | "speed"
    | "heal"
    | "hurt"
    | "say";
  of?: "player" | "world";
  what?: string;
  thing?: string;
  value?: number;
  seconds?: number;
  text?: string;
  /** Reaches everybody instead of only who triggered the rule. */
  all?: boolean;
};
export type Rule = {
  id: string;
  on: "use" | "stand" | "leave" | "every" | "join" | "change";
  thing?: string;
  label?: string;
  count?: number;
  seconds?: number;
  cooldown?: number;
  limit?: "none" | "player" | "world";
  when?: Condition[];
  effects: Effect[];
};
export type Mechanics = {
  rules: Rule[];
  things: (Pick<Thing, "id" | "shape" | "label" | "to"> & {
    trigger: boolean;
  })[];
  /** Sentences that look like a rule but could not be read. */
  unread: string[];
  goal: string;
  /** The prompt without the sentences that became rules. */
  rest: string;
};

const numbers: Record<string, number> = {
  ein: 1,
  eine: 1,
  einer: 1,
  einem: 1,
  einen: 1,
  one: 1,
  a: 1,
  an: 1,
  zwei: 2,
  two: 2,
  beide: 2,
  both: 2,
  drei: 3,
  three: 3,
  vier: 4,
  four: 4,
  fünf: 5,
  five: 5,
  sechs: 6,
  six: 6,
  sieben: 7,
  seven: 7,
  acht: 8,
  eight: 8,
  neun: 9,
  nine: 9,
  zehn: 10,
  ten: 10,
};
export const number = `\\b(?:\\d{1,4}|${Object.keys(numbers).join("|")})`;
export const amount = (w: string | undefined, other = 1) =>
  w === undefined ? other : (numbers[w] ?? (Number(w) || other));
const people =
  /^(?:spieler\p{L}*|leute|freunde|personen?|team\p{L}*|players?|people|friends|persons?|everyone|everybody|jeder|jeden|alle|all|man|du|sie|they|you|it|es|someone|jemand|he|she|him|them|dich|ihn|gleichzeitig|together|zusammen|time|sekunden?|seconds?|wieder|again)$/u;
const words = (t: string) => t.match(/[\p{L}\d]+(?:-[\p{L}\d]+)*/gu) ?? [];
const article =
  /^(?:der|die|das|den|dem|des|ein|eine|einen|einem|einer|the|a|an|zum|zur|ins|im|am|to|into|onto|on|auf|in|through|durch)$/;

/** The thing a clause talks about: the first plain noun after an article. */
function noun(clause: string): string | undefined {
  const list = words(clause);
  const lower = list.map((w) => w.toLowerCase());
  // English puts adjectives between, so the last word before a verb counts.
  for (let i = 0; i < list.length - 1; i++) {
    if (!article.test(lower[i])) continue;
    let k = i + 1;
    while (k < list.length && article.test(lower[k])) k++;
    if (k >= list.length || people.test(lower[k]) || lower[k] in numbers)
      continue;
    // German nouns are capitalized, adjectives in front of them are not.
    let j = k;
    while (j < list.length && j < k + 3 && !/^\p{Lu}/u.test(list[j])) j++;
    if (j < list.length && j < k + 3 && !people.test(lower[j])) return list[j];
    const next = lower[k + 1];
    return next && adjectives.test(lower[k]) ? list[k + 1] : list[k];
  }
}
const adjectives =
  /^(?:big|small|red|blue|green|golden|old|heavy|secret|hidden|giant|magic|glowing|stone|metal|wooden|pressure|safe|main|große[nr]?|kleine[nr]?|rote[nr]?|blaue[nr]?|grüne[nr]?|goldene[nr]?|alte[nr]?|schwere[nr]?|geheime[nr]?)$/;

const known: [RegExp, Thing["shape"]][] = [
  [/hebel|lever|schalter|switch|kurbel|crank/, "lever"],
  [/knopf|taste|button|buzzer/, "button"],
  [/lava|säure|acid|gift|poison|wasser|water|flut|flood|feuer|fire/, "pool"],
  [/platte|plate|waage|scale|feld|schalterplatte/, "plate"],
  [/tor|tür|gate|door|tresor|vault|safe|gitter|portcullis|schatz/, "gate"],
  [/aufzug|lift|elevator|brücke|bridge|plattform|platform|insel/, "lift"],
  [/portal|teleporter|pad|trampolin/, "pad"],
  [
    /kugel|orb|kristall|crystal|stern|star|ei\b|egg|münze|coin|batterie|battery|schlüssel|key|gem|juwel|relikt|relic|idol|artefakt|artifact/,
    "orb",
  ],
];
const shapeOf = (name: string, fallback: Thing["shape"]) =>
  known.find(([w]) => w.test(name.toLowerCase()))?.[1] ?? fallback;
const plain = (name: string) =>
  name
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/Ä/g, "Ae")
    .replace(/Ö/g, "Oe")
    .replace(/Ü/g, "Ue")
    .replace(/ß/g, "ss")
    .normalize("NFKD")
    .replace(/[^A-Za-z0-9]/g, "")
    .replace(/^\d+/, "")
    .slice(0, 30);
const title = (s: string) => s[0].toUpperCase() + s.slice(1);

type Clause = {
  event: string;
  effect: string;
  every?: number;
  /** "as long as" also undoes the effect when the event ends. */
  hold?: boolean;
};
const chases =
  /\bchas(?:e|es|ing)\b|\bhunt(?:s|ing)?\b|\bverfolg(?:t|en)\b|\bjag(?:t|en)\b/iu;
/** Event and effect of a sentence, whichever comes first. */
function split(sentence: string): Clause | undefined {
  const s = sentence.trim().replace(/\s+/g, " ");
  const every =
    /^(?:alle|every)\s+(\d{1,3})\s+(?:sekunden|seconds)[,:]?\s+(.+)$/iu.exec(s);
  if (every) return { event: "", effect: every[2], every: Number(every[1]) };
  const held =
    /^(?:solange|as long as|while)\s+(.+?),\s*(.+)$/iu.exec(s) ??
    /^(.+?),?\s+(?:solange|as long as|while)\s+(.+)$/iu.exec(s);
  // "while a monster chases you" is the game itself, no plate and no door.
  if (held && !chases.test(s)) {
    const first = /^(?:solange|as|while)\b/iu.test(s);
    return {
      event: held[first ? 1 : 2],
      effect: held[first ? 2 : 1],
      hold: true,
    };
  }
  const front =
    /^(?:und |and )?(?:wenn|sobald|falls|when|once|if|whenever|as soon as)\s+(.+?),\s*(?:dann |then )?(.+)$/iu.exec(
      s,
    ) ?? /^(wer\s+.+?|whoever\s+.+?),\s*(.+)$/iu.exec(s);
  if (front) return { event: front[1], effect: front[2] };
  const behind =
    /^(.+?),?\s+(?:wenn|sobald|when|once|if|as soon as)\s+(.+)$/iu.exec(s);
  if (behind) return { event: behind[2], effect: behind[1] };
  // English often drops the comma.
  const who =
    /^(whoever\s+\p{L}+\s+(?:the|a|an)\s+(?:\p{L}+\s+){1,2}?)((?:gets?|earns?|receives?|gains?|loses?|dies|is)\b.+)$/iu.exec(
      s,
    );
  if (who) return { event: who[1], effect: who[2] };
}

const time = new RegExp(
  `(?:für |for |nach |after )?\\b(\\d{1,3})\\s+(?:sekunden|seconds)`,
  "iu",
);
const verbs: [Effect["act"], RegExp][] = [
  [
    "send",
    /teleport|beam|bringt .* (?:zu|nach)|(?:zu|nach|zur|zum) .* gebracht|sent to|sends/,
  ],
  [
    "close",
    /bleib\p{L}* .*(?:zu|geschlossen)\b|stays? (?:closed|shut)|schließ|geht .* zu\b|\bcloses?\b|\bshuts?\b|verriegel|locks|erschein|taucht .* auf\b|(?<!dis)\bappears?\b/u,
  ],
  [
    "open",
    /bleib\p{L}* .*(?:offen|auf)\b|stays? open|öffne|geht .* auf\b|\bopens?\b|verschwinde|disappear|vanish|unlock/u,
  ],
  [
    "raise",
    /steig|hebt|hoch\b|\brises?\b|\braises?\b|lifts?\b|goes up|sink|senkt|\blowers?\b|goes down/,
  ],
  ["speed", /schneller|faster|tempo|speed|langsamer|slower/],
  [
    "launch",
    /schleuder|katapult|fliegt .*(?:luft|hoch)|launch|catapult|into the air|in die luft/,
  ],
  ["hurt", /schaden|damage|verletz|verbrenn|hurt|burn|stirbt|\bdies?\b/],
  ["heal", /heilt?|geheilt|heals?|healed|leben zurück/],
  [
    "add",
    /bekomm|erhält|erhalten|kriegt|verdien|gewinn|\bgets?\b|\bearns?\b|receives?|\bgains?\b|gives?|verlier|loses?/,
  ],
];

export function readRules(prompt: string): Mechanics {
  const out: Mechanics = {
    rules: [],
    things: [],
    unread: [],
    goal: "",
    rest: "",
  };
  const add = (
    name: string,
    fallback: Thing["shape"],
    trigger: boolean,
  ): string => {
    const id = plain(title(name));
    const old = out.things.find((t) => t.id.toLowerCase() === id.toLowerCase());
    if (old) {
      old.trigger ||= trigger;
      return old.id;
    }
    out.things.push({
      id,
      shape: shapeOf(name, fallback),
      label: title(name).slice(0, 28),
      trigger,
    });
    return id;
  };
  const sentences = prompt
    .normalize("NFC")
    .split(/(?<=[^\d])[.;!\n]+|[.;!\n]+(?=\s|$)/)
    .map((s) => s.trim())
    .filter(Boolean)
    .flatMap((s) => {
      // "A volcano tycoon, when two players ..., the vault opens" says two things.
      const m =
        /^(.+?)[,:]\s*((?:und |and )?(?:wenn|sobald|falls|when|once|if|whenever)\s+[^,]+,\s*.+)$/iu.exec(
          s,
        );
      return m && !verbs.some(([, w]) => w.test(m[1].toLowerCase()))
        ? [m[1], m[2]]
        : [s];
    });
  for (const sentence of sentences) {
    const clause = split(sentence);
    if (!clause) {
      out.rest += sentence + ". ";
      continue;
    }
    const kept = structuredClone(out.things);
    const id = "Rule" + (out.rules.length + 1);
    const rule: Rule = { id, on: "use", effects: [] };
    const text = clause.event.toLowerCase();
    const extra: Rule[] = [];
    let ok = true;

    if (clause.every)
      Object.assign(rule, { on: "every", seconds: clause.every });
    else {
      const crowd = new RegExp(
        `(${number}|alle|all)\\s+(?:der |the )?(?:spieler\\p{L}*|leute|freunde|personen|players?|people|friends)`,
        "iu",
      ).exec(text);
      const every =
        /^(?:alle|all|every)/.test(crowd?.[1] ?? "") ||
        /\b(?:everyone|everybody)\b|^alle\b|^all\b/.test(text);
      const several = every || amount(crowd?.[1].toLowerCase()) > 1;
      const goods = new RegExp(
        `(${number})\\s+(\\p{L}+)\\s+(?:.*\\s)?(?:sammel\\p{L}*|gesammelt|eingesammelt|aktivier\\p{L}*|findet|finden|gefunden|has collected|have been collected|(?:is|are|were|been) (?:collected|found|activated))|(?:collects?|collected|finds?|found|activates?)\\s+(${number})\\s+(\\p{L}+)`,
        "iu",
      ).exec(clause.event);
      const hold = /(\d{1,3})\s+(?:sekunden|seconds)/.exec(text);
      const what = noun(clause.event);
      if (goods && !people.test((goods[2] ?? goods[4]).toLowerCase())) {
        // Several objects, each used once, count towards a shared total.
        const n = Math.max(1, amount((goods[1] ?? goods[3]).toLowerCase()));
        const name = goods[2] ?? goods[4];
        const base = plain(title(name));
        const spots = Math.min(n, 6);
        for (let i = 1; i <= spots; i++) {
          const thing = base + i;
          out.things.push({
            id: thing,
            shape: shapeOf(name, "orb"),
            trigger: true,
          });
          extra.push({
            id: id + "_" + i,
            on: "use",
            thing,
            label: title(name).slice(0, 40),
            limit: n <= spots ? "world" : "none",
            cooldown: 3,
            effects: [{ act: "add", of: "world", what: base, value: 1 }],
          });
        }
        Object.assign(rule, {
          on: "change",
          limit: "world",
          when: [{ of: "world", what: base, op: "min", value: n }],
        });
      } else if (/verl[aä]ss|leaves?\b|steps? off|runter/.test(text) && what)
        Object.assign(rule, { on: "leave", thing: add(what, "plate", true) });
      else if (
        /\bsteh|\bstell|\bstand|\bsitz|\bsit|betr[ie]t|\btritt|\btret|steps? (?:on|into)|\bspring|jumps?|berühr|touch|\bfäll|falls? in|läuft|walks?|enters?/.test(
          text,
        ) &&
        what
      )
        Object.assign(rule, {
          on: "stand",
          thing: add(what, "plate", true),
          count: every ? 0 : amount(crowd?.[1].toLowerCase()),
          ...(hold ? { seconds: Number(hold[1]) } : {}),
        });
      else if (
        /zieh|drück|nimmt|nehm|greif|stiehl|\btakes?\b|\bgrabs?\b|\bsteals?\b|press|\bpull|push|benutz|\buses?\b|aktivier|activat|schl[aä]g|\bhits?\b|dreh|\bturns?\b|umleg|flip|läute|\brings?\b|trink|drinks?\b|\bisst\b|\beats?\b/.test(
          text,
        ) &&
        what &&
        // A prompt serves one player. A shared pull must not turn into a solo one.
        !several
      )
        Object.assign(rule, {
          on: "use",
          thing: add(what, "block", true),
          label: title(what).slice(0, 40),
        });
      else if (/beitritt|\bjoins?\b|startet|starts/.test(text))
        Object.assign(rule, { on: "join" });
      else ok = false;
    }

    if (clause.hold && rule.on !== "stand") ok = false;

    // Effects, joined by "und" or "and".
    let last: Effect | undefined;
    for (const part of clause.effect.split(/\s+(?:und|and)\s+|,\s*/iu)) {
      const low = part.toLowerCase();
      const act = verbs.find(([, w]) => w.test(low))?.[0];
      const seconds = Number(time.exec(low)?.[1] ?? 0);
      const what = noun(part);
      if (!act) {
        ok = false;
        break;
      }
      const revert = /nach|after/.test(low) && seconds > 0 && last;
      if (revert && !what && ["open", "close", "raise"].includes(act)) {
        // "... and closes again after 10 seconds" belongs to the effect before.
        last!.seconds = seconds;
        continue;
      }
      const row: Effect = { act };
      // "alle bekommen", "everyone gets"
      if (
        !["open", "close", "raise"].includes(act) &&
        /^(?:\S+ )?(?:alle|jeder)\b|\b(?:everyone|everybody|all players)\b/.test(
          low,
        )
      )
        row.all = true;
      if (act === "open" || act === "close" || act === "raise") {
        const target = what ?? (last?.thing && !revert ? undefined : undefined);
        if (!target) {
          ok = false;
          break;
        }
        row.thing = add(target, act === "raise" ? "lift" : "gate", false);
        if (seconds) row.seconds = seconds;
        if (act === "raise") {
          const n = /(\d{1,2})\s*(?:studs|meter|m\b)/.exec(low);
          const pool =
            out.things.find((t) => t.id === row.thing)!.shape === "pool";
          row.value =
            (/sink|senk|lower|down/.test(low) ? -1 : 1) *
            (n ? Number(n[1]) : pool ? 4 : 14);
          if (!row.seconds && (rule.on === "stand" || rule.on === "every"))
            row.seconds = 8;
        }
      } else if (act === "send") {
        if (!what) {
          ok = false;
          break;
        }
        row.thing = add(what, "pad", false);
      } else if (act === "add") {
        const got = new RegExp(`(${number})\\s+(\\p{L}+)`, "iu").exec(part);
        if (!got || people.test(got[2].toLowerCase())) {
          ok = false;
          break;
        }
        if (/^(?:leben|lebens\p{L}*|lives|life)$/iu.test(got[2])) {
          // Losing a life ends the attempt, gaining one heals completely.
          row.act = /verlier|loses?/.test(low) ? "hurt" : "heal";
          row.value = 100;
          rule.effects.push(row);
          last = row;
          continue;
        }
        const coins = /münz|coin|geld|money|cash/i.test(got[2]);
        row.of = /team/.test(low) && !coins ? "world" : "player";
        row.what = coins ? "Coins" : plain(title(got[2]));
        row.value =
          amount(got[1].toLowerCase()) * (/verlier|loses?/.test(low) ? -1 : 1);
      } else if (act === "speed") {
        row.value = /langsam|slow/.test(low) ? 9 : 28;
        row.seconds = seconds || 8;
      } else if (act === "launch") row.value = 90;
      else if (act === "hurt")
        row.value = /stirbt|\bdies?\b/.test(low)
          ? 100
          : Number(/(\d{1,3})/.exec(low)?.[1] ?? 20);
      else if (act === "heal")
        row.value = Number(/(\d{1,3})/.exec(low)?.[1] ?? 40);
      rule.effects.push(row);
      last = row;
    }
    if (!ok || !rule.effects.length) {
      out.things = kept;
      out.unread.push(sentence);
      out.rest += sentence + ". ";
      continue;
    }
    if (clause.hold) {
      // Only visible states can be undone when the plate is free again.
      const undo = rule.effects.map((e): Effect | undefined =>
        e.act === "open"
          ? { act: "close", thing: e.thing }
          : e.act === "close"
            ? { act: "open", thing: e.thing }
            : e.act === "raise"
              ? { act: "raise", thing: e.thing, value: 0 }
              : undefined,
      );
      if (undo.some((e) => !e)) {
        out.things = kept;
        out.unread.push(sentence);
        out.rest += sentence + ". ";
        continue;
      }
      for (const e of rule.effects) delete e.seconds;
      extra.push({
        id: id + "_Off",
        on: "leave",
        thing: rule.thing,
        count: rule.count,
        cooldown: 0,
        effects: undo as Effect[],
      });
    }
    // Repeated rewards need a pause, otherwise a prompt prints money.
    if (rule.on === "use" || rule.on === "stand")
      rule.cooldown = rule.effects.some(
        (e) => e.act === "add" && (e.value ?? 0) > 0,
      )
        ? 10
        : 1;
    out.rules.push(...extra, rule);
    if (!out.goal) out.goal = title(sentence).slice(0, 120);
  }
  // What a thing acts on, also through a shared counter.
  for (const t of out.things) {
    const own = out.rules.filter((r) => r.thing === t.id);
    const counted = own.flatMap((r) =>
      r.effects.filter((e) => e.act === "add").map((e) => e.what),
    );
    const next = out.rules.filter((r) =>
      r.when?.some((c) => counted.includes(c.what)),
    );
    const to = [...own, ...next].flatMap((r) =>
      r.effects.flatMap((e) => (e.thing && e.thing !== t.id ? [e.thing] : [])),
    );
    if (to.length) t.to = [...new Set(to)];
  }
  return out;
}

type Target = { rules: Rule[]; ids: Set<string>; world?: boolean };
/**
 * Mistakes that make a rule set unplayable, found without running it: unknown
 * things, values nobody ever changes and conditions that cannot come true.
 */
export function ruleProblems({ rules, ids }: Target): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const r of rules) {
    if (seen.has(r.id)) out.push("Rule id " + r.id + " is used twice");
    seen.add(r.id);
    if (["use", "stand", "leave"].includes(r.on) && !r.thing)
      out.push(`Rule ${r.id}: on ${r.on} needs a thing`);
    if (r.on === "every" && !r.seconds)
      out.push(`Rule ${r.id}: every needs seconds`);
    if (r.on === "change" && !r.when?.length)
      out.push(`Rule ${r.id}: change needs a condition`);
    if (!Array.isArray(r.effects)) {
      out.push(`Rule ${r.id}: effects must be a list`);
      return out;
    }
    if (!r.effects.length) out.push(`Rule ${r.id} has no effect`);
    for (const name of [r.thing, ...r.effects.map((e) => e.thing)])
      if (name && !name.includes("/") && !ids.has(name))
        out.push(`Rule ${r.id}: unknown thing ${name}`);
    for (const e of r.effects) {
      if (["open", "close", "raise", "send"].includes(e.act) && !e.thing)
        out.push(`Rule ${r.id}: ${e.act} needs a thing`);
      if (["add", "set"].includes(e.act) && !e.what)
        out.push(`Rule ${r.id}: ${e.act} needs a value name`);
    }
  }
  // Which rules can ever fire, given what the others change?
  const live = new Set<string>();
  const of = (c: { of?: string; what?: string }, side: string) =>
    (c.of ?? side) + ":" + c.what;
  for (let grew = true; grew; ) {
    grew = false;
    const changes = rules
      .filter((r) => live.has(r.id))
      .flatMap((r) => r.effects);
    for (const r of rules) {
      if (live.has(r.id)) continue;
      const open = (r.when ?? []).every((c) => {
        const start =
          c.op === "min"
            ? 0 >= c.value
            : c.op === "max"
              ? 0 <= c.value
              : c.value === 0;
        return (
          start ||
          c.what === "Coins" ||
          changes.some(
            (e) =>
              of(e, "player") === of(c, "world") &&
              (e.act === "set"
                ? c.op === "min"
                  ? (e.value ?? 0) >= c.value
                  : c.op === "max"
                    ? (e.value ?? 0) <= c.value
                    : e.value === c.value
                : e.act === "add" &&
                  (c.op === "max"
                    ? (e.value ?? 0) < 0
                    : (e.value ?? 0) * Math.sign(c.value) > 0)),
          )
        );
      });
      if (open) {
        live.add(r.id);
        grew = true;
      }
    }
  }
  for (const r of rules)
    if (!live.has(r.id))
      out.push(
        `Rule ${r.id} can never fire. No reachable rule changes ${r.when!.map((c) => c.what).join(", ")} far enough`,
      );
  return out;
}
