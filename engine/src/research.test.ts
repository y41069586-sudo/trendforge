import assert from "node:assert/strict";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import {
  asked,
  findingsOf,
  knownKinds,
  learn,
  keepKinds,
  readingOf,
  recallKinds,
  research,
  reviewChoice,
  reviewResearch,
  unproven,
  writtenAsName,
  type Research,
} from "./research.ts";
import {
  candidates,
  searchable,
  seatRefused,
  sourcesOf,
  videosOn,
  type Candidate,
  type Looked,
} from "./sources.ts";

const idea =
  "Meine Tochter Leonie aus Bremerhaven will nachts im Leuchtturm eine Kerze hüten.";
const page = (title: string) =>
  `<script>var ytInitialData = ${JSON.stringify({
    contents: [
      {
        videoRenderer: {
          videoId: "abcdefghijk",
          title: { runs: [{ text: `${title} full guide` }] },
          detailedMetadataSnippets: [
            {
              snippetText: {
                runs: [{ text: "Keep the lamp burning until dawn" }],
              },
            },
          ],
          expandable: {
            macroMarkersListItemRenderer: {
              title: { simpleText: "First night" },
              timeDescription: { simpleText: "0:40" },
            },
          },
        },
      },
    ],
  })};</script>`;
/** A net in which only the video search answers. It remembers every address. */
function net() {
  const urls: string[] = [];
  return {
    urls,
    get: async (url: string) => {
      urls.push(url);
      const q = new URL(url).searchParams.get("search_query");
      if (!q) throw Error("blocked");
      return new TextEncoder().encode(
        page(q.replace(/ roblox (?:walkthrough guide|gameplay)$/, "")),
      );
    },
  };
}
const statement = (letter: string) => ({
  says: "One keeps a light burning while something waits outside",
  from: [`${letter}2`],
  quote: "Keep the lamp burning until dawn",
});
const answer = (letters: string[]): Research =>
  ({
    reports: letters.map((game) => ({
      game,
      ...Object.fromEntries(
        Object.keys(asked).map((q, i) => [
          q,
          i < 6 ? statement(game) : { says: unproven, from: [] },
        ]),
      ),
    })),
    must: [
      "A light that has to be fed again and again",
      "Steps are heard before anybody is seen",
      "A warm room in the middle of the cold",
      "The hour of the night can be read off something",
    ].map((says) => ({ says, games: letters.slice(0, 3) })),
    never: [
      "Long waiting without anything to do",
      "A danger that comes without a sign",
      "Darkness in which nothing is found",
    ].map((says) => ({ says, games: letters.slice(0, 1) })),
    chance: [
      "The flame answers to breath and to doors",
      "Ships far out need the light and thank for it",
    ].map((says) => ({ says, games: [] })),
    moments: letters.slice(0, 3).map((l) => l + 3),
    kinds: [
      {
        name: "Guarding one flame through a storm",
        what: "One carries oil up the stairs, shields the flame from drafts, closes shutters and listens to who knocks below.",
        feeling: "small and brave",
        games: letters.slice(0, 2),
        fits: "The candle is the whole game, night and tower belong to it.",
      },
      {
        name: "Leading ships home by signals",
        what: "One reads the lamps of boats, answers with a pattern of long and short and decides which of them gets through first.",
        feeling: "responsible for others",
        games: letters.slice(0, 2),
        fits: "The tower gets a task that reaches far out to sea.",
      },
      {
        name: "Finding out who kept the tower before",
        what: "One finds a diary page by page, repeats what the old keeper did each evening and notices what they left out.",
        feeling: "uneasy curiosity",
        games: letters.slice(0, 2),
        fits: "A tower at night always had somebody before you.",
      },
    ],
    chosen: 1,
    because: "The candle stands in the sentence, everything else serves it.",
    words: {
      de: ["leuchtturm", "kerze", "nacht", "hüten"],
      en: ["lighthouse", "candle", "night", "guard"],
    },
  }) as unknown as Research;
const titles = [
  "DOORS",
  "Piggy",
  "Rainbow Friends",
  "Evade",
  "Dandy's World",
  "The Mimic",
  "Pressure",
];
/** Plays the researcher: gives what is fitting and remembers what was asked. */
const researcher = (first?: (r: Research) => void) => {
  const asks: Record<string, any>[] = [];
  let read = 0;
  return {
    asks,
    ask: async (_: string, data: unknown) => {
      const d = data as Record<string, any>;
      asks.push(d);
      if (/what to search for/.test(d.task))
        return { words: ["scary survival", "horror story"], titles };
      if (/Choose (?:at least|exactly) six/.test(d.task)) {
        const c = d.candidates as Candidate[];
        return {
          games: [0, 1, 2, c.length - 1, c.length - 2, c.length - 3].map(
            (i, n) => ({
              universe: c[i].universe,
              seat: n < 3 ? "biggest" : n < 5 ? "rising" : "loved",
              because: "It is of the kind the customer could mean",
            }),
          ),
        };
      }
      const r = answer(d.games.map((g: Looked) => g.letter));
      r.moments = (d.pictures ?? []).slice(0, 3).map((p: any) => p.name);
      if (!read++) first?.(r);
      return r;
    },
  };
};
async function inFolder(fn: (dir: string, shelf: string) => Promise<void>) {
  const dir = mkdtempSync(join(tmpdir(), "risebrick-research-"));
  const shelf = join(dir, "kinds.json");
  writeFileSync(shelf, JSON.stringify({ note: "test", kinds: [] }));
  try {
    await fn(dir, shelf);
  } finally {
    rmSync(dir, { recursive: true });
  }
}

test("a reading of six games ends as knowledge without a name", () =>
  inFolder(async (dir, shelf) => {
    const { urls, get } = net();
    const { asks, ask } = researcher((r) => {
      r.reports[0].hands.quote = "This stands nowhere in the sources";
      r.must[0].games = ["a"];
    });
    const out = await research([idea], ask, dir, { get, shelf });
    // What was made up goes back with the place and the reason.
    const second = asks.at(-1)!.findings as string[];
    assert.match(second.join(), /stands in none of its sources/);
    assert.match(second.join(), /must\.0: at least three/);
    assert.equal(asks.length, 4);
    // Nothing the customer wrote leaves the house, only search words do.
    assert.ok(urls.length > 10);
    for (const url of urls)
      assert.doesNotMatch(
        decodeURIComponent(url),
        /leonie|bremerhaven|tochter|kerze|leuchtturm/i,
      );
    assert.ok(out.open.length, "What did not answer is named");
    assert.equal(out.kind.name, "Guarding one flame through a storm");
    const kept = readFileSync(shelf, "utf8");
    const given = JSON.stringify(readingOf(out));
    for (const title of titles.filter((t) => t.length > 6)) {
      assert.ok(!kept.includes(title), title);
      assert.ok(!given.includes(title), title);
    }
    assert.match(
      readFileSync(join(dir, "research.md"), "utf8"),
      /nicht belegt/,
    );

    // Who was interrupted does not search, read or pay again.
    const before = urls.length;
    const again = await research([idea], ask, dir, { get, shelf });
    assert.deepEqual(again, out);
    assert.equal(urls.length, before);
    assert.equal(asks.length, 4);
    rmSync(join(dir, "findings.json"));
    await research([idea], ask, dir, { get, shelf });
    assert.equal(urls.length, before);
    assert.equal(asks.length, 5);
    // Another sentence in the same folder is read anew.
    await research(["Ein Spiel über Pinguine"], ask, dir, { get, shelf });
    assert.ok(urls.length > before);
  }));

test("the next reading knows the kind, uses and improves it", () =>
  inFolder(async (dir, shelf) => {
    const { get } = net();
    const one = researcher();
    await research([idea], one.ask, join(dir, "one"), { get, shelf });
    const [first] = knownKinds(shelf);
    assert.equal(first.times, 1);
    const wish = "Nachts eine Kerze bewachen, draußen klopft jemand.";
    assert.deepEqual(
      recallKinds(wish, knownKinds(shelf)).map((k) => k.id),
      [first.id],
    );
    const two = researcher((r) => {
      r.improves = first.id;
      r.never[0].says = "Stairs that take a whole minute every single time";
    });
    await research([wish], two.ask, join(dir, "two"), { get, shelf });
    assert.equal(two.asks[0].known[0].id, first.id);
    assert.equal(two.asks.at(-1)!.known[0].must.length, first.must.length);
    // The game that was invented back then is no knowledge about real games.
    assert.ok(!JSON.stringify(two.asks[0]).includes(first.what));
    assert.equal(two.asks.at(-1)!.known[0].what, undefined);
    assert.equal(two.asks.at(-1)!.known[0].made.what, first.what);
    assert.match(two.asks.at(-1)!.improve, /it is taken/);
    const [better, ...more] = knownKinds(shelf);
    assert.deepEqual(more, []);
    assert.equal(better.times, 2);
    assert.equal(better.games, 12);
    assert.equal(better.must.length, first.must.length, "Nothing twice");
    assert.equal(better.never.length, first.never.length + 1);
  }));

test("two readings at the same time both stay on the shelf", () =>
  inFolder(async (dir, shelf) => {
    const { get } = net();
    const run = (name: string) => {
      const r = researcher((x) => {
        x.kinds[0].name = `Guarding one flame, way ${name}`;
      });
      return research([idea], r.ask, join(dir, name), { get, shelf });
    };
    await Promise.all([run("north"), run("south")]);
    assert.equal(knownKinds(shelf).length, 2);
  }));

test("a reading that proves nothing is refused", () => {
  const looked = [..."abcdef"].map((letter) => ({
    letter,
    universe: letter.charCodeAt(0),
    title: `Quiet Harbour Keepers ${letter.toUpperCase()}`,
    playing: 10,
    about: "",
    seat: "biggest",
    sources: [
      { id: letter + 1, from: "page", url: "", text: "A page about a tower" },
      {
        id: letter + 2,
        from: "guide",
        url: "",
        text: "Keep the lamp burning until dawn",
      },
      { id: letter + 3, from: "frames", url: "", file: "x.jpg" },
    ],
  })) as Looked[];
  const letters = looked.map((g) => g.letter);
  const but = (change: (r: Research) => void) => {
    const r = answer(letters);
    change(r);
    return reviewResearch(r, looked).findings.join("\n");
  };
  assert.equal(
    but(() => {}),
    "",
  );
  assert.match(
    but((r) => void r.reports.pop()),
    /reports/,
  );
  assert.match(
    but((r) => void (r.reports[0].sound = { says: "A low hum", from: ["a3"] })),
    /a picture has no sound/,
  );
  assert.match(
    but((r) => void (r.reports[0].hands = { says: "Climb", from: ["b2"] })),
    /name the sources/,
  );
  assert.match(
    but((r) => {
      for (const q of ["hands", "rule", "feeling"] as const)
        r.reports[1][q] = { says: unproven, from: [] };
    }),
    /only \d answers have a source/,
  );
  // Only the pictures the reader picked are laid beside the finished game.
  assert.equal(
    findingsOf(answer(letters), looked, { missing: [] }).frames.length,
    3,
  );
  // Nobody measures a game by the face of somebody who films themselves.
  assert.match(
    but((r) => void (r.moments = ["a3"])),
    /show the kind being played/,
  );
  assert.match(
    but((r) => void (r.moments = ["a3", "b3", "c1"])),
    /c1 is no picture/,
  );
  assert.match(
    but((r) => void (r.chance[0].games = ["a"])),
    /what none of them does/,
  );
  assert.match(
    but((r) => void (r.kinds[1].what = r.kinds[0].what)),
    /the same game told twice/,
  );
  assert.match(
    but((r) => void (r.kinds[0].name = "Horror")),
    /shelf/,
  );
  assert.match(
    but((r) => void (r.must[0].says += " as in Quiet Harbour Keepers A")),
    /names a real game/,
  );
});

test("a plain word is no name, a written title is one", () => {
  assert.ok(!writtenAsName("so warnings stand out", "stand out", false));
  assert.ok(!writtenAsName("One line explains it", "one line", false));
  assert.ok(writtenAsName("like in Stand Out", "stand out", false));
  assert.ok(writtenAsName("as DOORS does it", "doors", true));
  assert.ok(!writtenAsName("behind doors", "doors", true));
  assert.ok(
    writtenAsName("work at a pizza place", "work at a pizza place", true),
  );
});

test("seats, search words and the video search", async () => {
  const c = (universe: number, playing: number, more = {}) =>
    ({
      universe,
      playing,
      title: `G${universe}`,
      about: "",
      ...more,
    }) as Candidate;
  const all = Array.from({ length: 24 }, (_, i) => c(i, 1000 - i));
  assert.equal(seatRefused(all[2], "biggest", all), undefined);
  assert.match(seatRefused(all[20], "biggest", all)!, /not among the biggest/);
  assert.match(
    seatRefused(c(99, 5, { since: "2019-01-01" }), "rising", all)!,
    /younger than two years/,
  );
  assert.match(
    seatRefused(c(99, 5, { likes: 0.5 }), "loved", all)!,
    /Only 50%/,
  );
  assert.match(
    reviewChoice(
      {
        games: all.slice(0, 6).map((g) => ({
          universe: g.universe,
          seat: "biggest",
          because: "Because it is large",
        })),
      },
      all,
    ).findings.join(),
    /rising: at least 2/,
  );
  assert.equal(
    searchable("one two; three/four five six seven eight"),
    "one two three four five six",
  );
  const [video] = videosOn(page("Lamp"));
  assert.deepEqual(video.parts, ["0:40 First night"]);
  assert.deepEqual(videosOn("<html>changed</html>"), []);
  // Nothing answers: the list of real games of our own is still there.
  const closed = async () => {
    throw Error("blocked");
  };
  const { list, missing } = await candidates(["horror"], ["DOORS"], {
    get: closed,
  });
  assert.ok(list.length >= 3);
  assert.deepEqual(missing, ["Roblox search", "Roblox pages"]);
  const dir = mkdtempSync(join(tmpdir(), "risebrick-sources-"));
  const { sources, missing: gone } = await sourcesOf(list[0], "a", dir, {
    get: closed,
  });
  assert.ok(sources.some((s) => s.from === "notes"));
  for (const what of ["badges", "shop", "guides"])
    assert.ok(gone.includes(what));
  assert.ok(existsSync(dir));
  rmSync(dir, { recursive: true });
});

test("the real shelf holds exact kinds, each without a name", () => {
  const kinds = knownKinds();
  assert.ok(kinds.length >= 10);
  for (const k of kinds) {
    assert.ok(k.games >= 6 && k.sources > k.games, k.id);
    assert.ok(
      k.must.length >= 4 && k.never.length >= 3 && k.chance.length >= 2,
    );
  }
  // Writing it back changes nothing.
  const dir = mkdtempSync(join(tmpdir(), "risebrick-shelf-"));
  const file = join(dir, "kinds.json");
  writeFileSync(file, JSON.stringify({ note: "x", kinds: [] }));
  keepKinds(kinds, file);
  assert.deepEqual(knownKinds(file), kinds);
  assert.equal(
    learn(kinds, answer([..."abcdef"]), { sources: 12 }).length,
    kinds.length + 1,
  );
  rmSync(dir, { recursive: true });
});

test("owner trial fixes a bad quote without regenerating six reports", async (t) => {
  const prior = process.env;
  process.env = { ...prior, RISEBRICK_COMPACT_PLAN: "1" };
  t.after(() => { process.env = prior; });
  await inFolder(async (dir, shelf) => {
    const { get } = net();
    const model = researcher(r => { r.reports[0].hands.quote = "This stands nowhere in the sources"; });
    let patches = 0;
    await research([idea], async (role, data) => {
      const d = data as Record<string, any>;
      if (d.task.startsWith("Correct only")) {
        patches++;
        assert.deepEqual(Object.keys(d.schema.properties), ["a.hands"]);
        assert.equal(d.games.length, 1);
        assert.equal(d.answer, undefined);
        return { "a.hands": statement("a") };
      }
      return model.ask(role, data);
    }, dir, { get, shelf });
    assert.equal(patches, 1);
    assert.equal(model.asks.length, 3);
  });
});
