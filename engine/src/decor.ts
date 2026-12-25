import { sculptor } from "./creatures.ts";
import { blend, type Line } from "./models.ts";
import type { Tone } from "./style.ts";

/**
 * What players pick up and what stands in the middle of the first place, both
 * modelled after the idea. A field of dolls shows dolls, not crystals.
 */
type T = ReturnType<typeof sculptor>;
type V = [number, number, number];
const pale = (c: string, k = 0.3) => blend(c, "ffffff", k);
const deep = (c: string, k = 0.25) => blend(c, "10131c", k);
const sin = (d: number) => Math.sin((d * Math.PI) / 180);
const cos = (d: number) => Math.cos((d * Math.PI) / 180);

/** The first part carries the interaction, so it is the largest one. */
const shapes: Record<
  string,
  { color: string; build: (t: T, c: string) => void }
> = {
  crystal: {
    color: "6fd6ff",
    build(t, c) {
      t.part("egg", [0, 2.1, 0], [1.7, 4.6, 1.7], c, [4, 0, 6], "Neon");
      t.part("egg", [1.1, 1.3, 0.3], [1.1, 3, 1.1], pale(c), [0, 0, -26]);
      t.part("egg", [-1, 1.1, -0.4], [1, 2.6, 1], deep(c, 0.12), [0, 0, 28]);
      t.egg([0, 0.4, 0], [3.6, 1.5, 3.4], "6c727b");
    },
  },
  fruit: {
    color: "e2413b",
    build(t, c) {
      t.egg([0, 1.5, 0], [2.9, 2.7, 2.9], c);
      t.egg([-0.6, 2.1, -0.9], [0.7, 0.9, 0.5], pale(c, 0.5), [-24, 24, 0]);
      t.limb([0, 2.6, 0], [0.2, 3.5, 0], 0.3, "6b4630");
      t.egg([0.8, 3.2, 0], [1.4, 0.3, 0.8], "5cb54f", [0, 0, 18]);
    },
  },
  pumpkin: {
    color: "ef8a2c",
    build(t, c) {
      t.egg([0, 1.4, 0], [2.6, 2.7, 3.2], c);
      for (const s of [-1, 1])
        t.egg([s * 1, 1.35, 0], [2.2, 2.5, 2.9], deep(c, 0.09));
      t.limb([0, 2.5, 0], [0.4, 3.5, 0.2], 0.55, "5b7d3a");
      t.egg([-0.9, 2.8, 0.5], [1.5, 0.25, 1.1], "6cc257", [0, 20, -14]);
    },
  },
  berries: {
    color: "8a4fd0",
    build(t, c) {
      t.egg([0, 1.2, 0], [3.6, 2.6, 3.4], "4e9c4a");
      for (const [a, y] of [
        [-150, 1.7],
        [-60, 1.4],
        [-10, 2],
        [40, 1.2],
        [110, 1.8],
        [170, 1.3],
      ])
        t.ball([sin(a) * 1.55, y, -cos(a) * 1.5], 0.85, c);
    },
  },
  egg: {
    color: "fff1d6",
    build(t, c) {
      t.egg([0, 1.9, 0], [2.5, 3.2, 2.5], c);
      t.egg([-0.5, 2.4, -0.85], [0.7, 0.7, 0.4], "ff9a5a", [-20, 25, 0]);
      t.egg([0.7, 1.5, -0.85], [0.5, 0.5, 0.35], "5fbfe8", [0, -35, 0]);
      t.part(
        "round",
        [0, 0.5, 0],
        [3.4, 0.9, 3.4],
        "c79a52",
        undefined,
        "Fabric",
      );
    },
  },
  mushroom: {
    color: "e0483f",
    build(t, c) {
      t.egg([0, 2.7, 0], [3.8, 2.1, 3.8], c);
      t.limb([0, 0, 0], [0.1, 2.6, 0], 1.2, "f4e8d2");
      for (const [a, y] of [
        [-20, 3.1],
        [70, 3.2],
        [160, 3],
        [-110, 3.2],
      ])
        t.egg(
          [sin(a) * 1.2, y + 0.2, -cos(a) * 1.2],
          [0.9, 0.6, 0.9],
          "fff6e6",
        );
    },
  },
  flower: {
    color: "ff7fb0",
    build(t, c) {
      t.ball([0, 3.4, 0], 1.2, "ffd84f");
      for (let i = 0; i < 6; i++)
        t.egg(
          [sin(i * 60) * 1.1, 3.35, -cos(i * 60) * 1.1],
          [1.2, 0.4, 1.5],
          i % 2 ? c : pale(c, 0.2),
          [0, -i * 60, 0],
        );
      t.limb([0, 0, 0], [0, 3.2, 0], 0.35, "4e9c4a");
      t.egg([0.8, 1.3, 0], [1.7, 0.3, 0.8], "5cb54f", [0, 0, 24]);
    },
  },
  shell: {
    color: "ffc9a8",
    build(t, c) {
      // Ribs open like a fan from the hinge at the bottom.
      t.egg([0, 1.9, 0.3], [3.8, 3.2, 0.8], deep(c, 0.12), [14, 0, 0]);
      for (const a of [-56, -28, 0, 28, 56])
        t.limb(
          [sin(a) * 0.3, 0.4, -0.2],
          [sin(a) * 1.9, 0.5 + cos(a) * 2.8, 0.4],
          [0.95, 0.7],
          Math.abs(a) === 28 ? pale(c, 0.35) : c,
        );
      t.egg([0, 0.4, -0.1], [1.8, 0.8, 0.9], deep(c, 0.2));
    },
  },
  pearl: {
    color: "f6f2ff",
    build(t, c) {
      t.ball([0, 1.6, 0], 2, c);
      t.egg([0, 0.5, 0], [3.8, 1, 3.2], "8f7fa8");
      t.egg([0, 2.3, 1.2], [3.8, 3.2, 0.9], "a592c0", [24, 0, 0]);
    },
  },
  logs: {
    color: "a06a3e",
    build(t, c) {
      for (const [x, y] of [
        [-0.85, 0.85],
        [0.85, 0.85],
        [0, 2.3],
      ]) {
        t.part("roundZ", [x, y, 0], [1.6, 1.6, 4], c, undefined, "Wood");
        t.part("roundZ", [x, y, -2.02], [1.2, 1.2, 0.12], "e3bf8c");
      }
    },
  },
  ore: {
    color: "e8b53d",
    build(t, c) {
      t.egg([0, 1.3, 0], [3.7, 2.9, 3.3], "6c727b", [0, 20, 8]);
      t.egg([1.1, 0.8, 0.8], [2.2, 1.9, 2.2], "5b616b");
      for (const [a, y, s] of [
        [-25, 1.8, 1],
        [40, 1.1, 0.8],
        [100, 1.8, 0.9],
        [-100, 1.2, 1],
        [180, 1.6, 0.9],
      ])
        t.part(
          "egg",
          [sin(a) * 1.55, y, -cos(a) * 1.4],
          [s, s * 0.9, s],
          c,
          undefined,
          "Metal",
        );
    },
  },
  scrap: {
    color: "9aa5ae",
    build(t, c) {
      t.part("round", [0, 0.9, 0], [2.8, 1.8, 2.8], c, [0, 0, 0], "Metal");
      t.part(
        "box",
        [0.3, 2.3, 0],
        [2.6, 0.3, 1.8],
        "b5623e",
        [12, 30, 14],
        "Metal",
      );
      t.part(
        "roundX",
        [0, 3, 0.2],
        [2.8, 0.45, 0.45],
        "5d6875",
        [0, 40, 24],
        "Metal",
      );
      t.part(
        "roundZ",
        [-0.9, 2.7, -0.6],
        [1.3, 1.3, 0.35],
        "d6b04a",
        [10, 20, 0],
        "Metal",
      );
    },
  },
  candy: {
    color: "ff6fa8",
    build(t, c) {
      t.ball([0, 1.8, 0], 2.3, c);
      t.egg([0, 1.8, 0], [2.36, 0.7, 2.36], "ffffff", [0, 0, 24]);
      for (const s of [-1, 1])
        t.part(
          "roundX",
          [s * 1.8, 1.8, 0],
          [0.5, 1.8, 1.8],
          pale(c),
          undefined,
        );
    },
  },
  doll: {
    color: "b88a9e",
    build(t, c) {
      t.egg([0, 1.3, 0], [1.9, 2.5, 1.6], c);
      t.ball([0, 3.1, 0], 1.7, "f0d9c2");
      t.egg([0, 3.5, 0.25], [1.95, 1.5, 1.8], "5a3a2e");
      for (const s of [-1, 1]) {
        t.part(
          "round",
          [s * 0.36, 3.1, -0.82],
          [0.34, 0.12, 0.34],
          "14181f",
          [90, 0, 0],
        );
        t.limb([s * 0.7, 2, 0], [s * 1.6, 1.1, -0.3], 0.5, "f0d9c2");
        t.limb([s * 0.4, 0.5, -0.4], [s * 0.6, 0.3, -1.7], 0.6, "f0d9c2");
      }
    },
  },
  book: {
    color: "7a4fb0",
    build(t, c) {
      t.part("box", [0, 1.7, 0], [2.4, 3, 0.9], c, [-12, 0, 0], "Fabric");
      t.part("box", [0.1, 1.72, 0], [2.3, 2.7, 0.68], "f5eacb", [-12, 0, 0]);
      t.part(
        "box",
        [0, 1.8, -0.5],
        [1.2, 0.9, 0.1],
        "e8c25a",
        [-12, 0, 0],
        "Metal",
      );
    },
  },
  page: {
    color: "efe2bd",
    build(t, c) {
      t.part("box", [0, 1.9, 0], [2.3, 3, 0.14], c, [-14, 12, 4], "Fabric");
      for (const y of [2.7, 2.2, 1.7, 1.2])
        t.part(
          "box",
          [0, y, -0.1 - (y - 1.9) * -0.24],
          [1.5, 0.14, 0.1],
          "4a4038",
          [-14, 12, 4],
        );
    },
  },
  key: {
    color: "f0c550",
    build(t, c) {
      t.part("roundZ", [0, 3.1, 0], [1.9, 1.9, 0.4], c, undefined, "Metal");
      t.part("roundZ", [0, 3.1, 0], [0.9, 0.9, 0.46], "3a2f1c");
      t.part("box", [0, 1.5, 0], [0.44, 2.5, 0.4], c, undefined, "Metal");
      for (const y of [0.5, 1.2])
        t.part("box", [0.55, y, 0], [0.8, 0.36, 0.36], c, undefined, "Metal");
    },
  },
  battery: {
    color: "5fe07a",
    build(t, c) {
      t.part(
        "round",
        [0, 1.6, 0],
        [1.9, 2.9, 1.9],
        "2f3843",
        undefined,
        "Metal",
      );
      t.part("round", [0, 2.2, 0], [2, 0.9, 2], c, undefined, "Neon");
      t.part(
        "round",
        [0, 3.2, 0],
        [0.8, 0.4, 0.8],
        "c9d0d6",
        undefined,
        "Metal",
      );
    },
  },
  chip: {
    color: "2fd6c3",
    build(t, c) {
      t.part("box", [0, 1.9, 0], [2.6, 2.6, 0.4], "1f3b3d", [-10, 20, 0]);
      t.part("box", [0, 1.9, 0], [1.2, 1.2, 0.62], c, [-10, 20, 0], "Neon");
      for (const s of [-1, 1])
        t.part(
          "box",
          [0, 1.9 + s * 0.8, 0],
          [3.1, 0.18, 0.26],
          "e8c25a",
          [-10, 20, 0],
          "Metal",
        );
    },
  },
  fish: {
    color: "ff9a4a",
    build(t, c) {
      t.egg([0, 1.6, 0], [1.5, 2, 3.4], c);
      t.egg([0, 1.7, 2], [0.4, 2.1, 1.3], deep(c, 0.12));
      t.egg([0, 2.6, 0.2], [0.35, 1.2, 1.6], deep(c, 0.12));
      for (const s of [-1, 1]) {
        t.ball([s * 0.55, 1.9, -1.15], 0.5, "ffffff");
        t.ball([s * 0.68, 1.9, -1.3], 0.28, "14181f");
      }
    },
  },
  honey: {
    color: "f2a71f",
    build(t, c) {
      t.egg([0, 1.5, 0], [2.7, 2.9, 2.7], c);
      t.part(
        "round",
        [0, 2.9, 0],
        [1.9, 0.5, 1.9],
        "8a5f3c",
        undefined,
        "Wood",
      );
      t.egg([0.7, 2.2, -0.95], [0.7, 1.4, 0.5], pale(c, 0.45));
    },
  },
  bone: {
    color: "ece6d6",
    build(t, c) {
      t.egg([0, 1.9, 0], [2.5, 2.3, 2.7], c);
      t.part("box", [0, 0.8, -0.35], [1.4, 0.9, 1.5], deep(c, 0.07));
      for (const s of [-1, 1])
        t.egg([s * 0.6, 1.9, -1.1], [0.75, 0.85, 0.6], "14181f");
      for (const x of [-0.4, 0, 0.4])
        t.part("box", [x, 0.8, -1.08], [0.08, 0.7, 0.12], "3a342a");
    },
  },
  candle: {
    color: "ffc45c",
    build(t, c) {
      t.part("round", [0, 1.3, 0], [1.3, 2.4, 1.3], "efe6d2");
      t.part("egg", [0, 3.1, 0], [0.55, 1.1, 0.55], c, undefined, "Neon");
      t.part(
        "round",
        [0, 0.2, 0],
        [2.4, 0.4, 2.4],
        "7a5a34",
        undefined,
        "Metal",
      );
      t.egg([0.55, 1.9, -0.2], [0.4, 1.1, 0.4], "fff8e8");
    },
  },
  parcel: {
    color: "c79a5f",
    build(t, c) {
      t.part("box", [0, 1.3, 0], [2.7, 2.5, 2.7], c, [0, 14, 0]);
      t.part("box", [0, 1.3, 0], [0.55, 2.56, 2.78], "d8433b", [0, 14, 0]);
      t.part("box", [0, 1.3, 0], [2.78, 2.56, 0.55], "d8433b", [0, 14, 0]);
      for (const s of [-1, 1])
        t.egg([s * 0.55, 2.9, 0], [1.2, 0.7, 0.6], "d8433b", [0, 14, s * -22]);
    },
  },
  potion: {
    color: "b05ff0",
    build(t, c) {
      t.part("ball", [0, 1.4, 0], [2.4, 2.4, 2.4], c, undefined, "Neon");
      t.part(
        "round",
        [0, 2.8, 0],
        [0.9, 1.2, 0.9],
        "cfe6ee",
        undefined,
        "Glass",
      );
      t.part(
        "round",
        [0, 3.5, 0],
        [0.75, 0.6, 0.75],
        "9a6b43",
        undefined,
        "Wood",
      );
    },
  },
  /** A small light with a tail, for souls and spirits. */
  wisp: {
    color: "9fe8ff",
    build(t, c) {
      t.part("ball", [0, 1.6, 0], [2, 2, 2], c, undefined, "Neon");
      t.egg([0.1, 2.9, 0], [1.2, 1.7, 1.2], pale(c, 0.3), [0, 0, -14]);
      t.egg([0.35, 3.9, 0], [0.6, 1.2, 0.6], pale(c, 0.55), [0, 0, -30]);
      for (const x of [-0.38, 0.38])
        t.egg([x, 1.75, -0.92], [0.3, 0.5, 0.24], "24324a");
    },
  },
  star: {
    color: "ffd84f",
    build(t, c) {
      t.part("ball", [0, 2.2, 0], [1.6, 1.6, 1.6], c, undefined, "Neon");
      for (let i = 0; i < 5; i++)
        t.part(
          "egg",
          [sin(i * 72) * 1.05, 2.2 + cos(i * 72) * 1.05, 0],
          [0.95, 2.1, 0.75],
          c,
          [0, 0, -i * 72],
          "Neon",
        );
    },
  },
  coin: {
    color: "ffce3a",
    build(t, c) {
      t.part("roundZ", [0, 1.8, 0], [2.7, 2.7, 0.5], c, undefined, "Metal");
      t.part(
        "roundZ",
        [0, 1.8, 0],
        [1.9, 1.9, 0.6],
        deep(c, 0.14),
        undefined,
        "Metal",
      );
      t.part("box", [0, 1.8, 0], [0.4, 1.2, 0.7], pale(c), undefined, "Metal");
    },
  },
  trash: {
    color: "4a5a6a",
    build(t, c) {
      t.egg([0, 1.3, 0], [2.9, 2.6, 2.7], c);
      t.egg([0.1, 2.8, 0], [0.8, 1.1, 0.8], deep(c));
      t.egg([-0.8, 1.6, -0.9], [0.7, 1, 0.5], pale(c, 0.35), [0, 30, 12]);
    },
  },
  feather: {
    color: "7fd0ff",
    build(t, c) {
      t.egg([0, 2, 0], [1.3, 3.8, 0.3], c, [0, 20, -18]);
      t.egg([0.1, 1.8, -0.05], [0.18, 4.4, 0.34], "ffffff", [0, 20, -18]);
    },
  },
  /** Anything without a shape of its own travels in a sack. */
  sack: {
    color: "b99a68",
    build(t, c) {
      t.egg([0, 1.3, 0], [2.9, 2.7, 2.7], c);
      t.part(
        "round",
        [0, 2.5, 0],
        [1.2, 0.4, 1.2],
        "7a4e2d",
        undefined,
        "Fabric",
      );
      t.egg([0, 3.1, 0], [1.7, 1, 1.7], pale(c, 0.15));
      t.part(
        "roundZ",
        [0, 1.4, -1.3],
        [1.1, 1.1, 0.24],
        "f0c550",
        undefined,
        "Metal",
      );
    },
  },
};
/** Word, name shown in the game when the idea used a German word, shape. */
const words: [RegExp, string, string, string?][] = [
  [
    /kristall|crystal|\bgems?\b|edelstein|diamant|diamond|rub(?:y|in|ies)|smaragd|emerald|shards?|splitter|\bice\b/,
    "crystals",
    "crystal",
  ],
  [/kürbis|pumpkin/, "pumpkins", "pumpkin"],
  [
    /beeren?\b|berr(?:y|ies)|trauben?|grapes?|kirschen?|cherr(?:y|ies)/,
    "berries",
    "berries",
  ],
  [/orangen?\b|oranges?\b/, "oranges", "fruit", "ff9a2e"],
  [/bananen?|bananas?|zitronen?|lemons?/, "lemons", "fruit", "ffd84f"],
  [/karotten?|möhren?|carrots?/, "carrots", "fruit", "ff8a3a"],
  [/kartoffeln?|potato(?:es)?/, "potatoes", "fruit", "b98a55"],
  [
    /äpfel|apfel|apples?|frucht|früchte|obst|fruits?|tomaten?|tomato(?:es)?|gemüse|vegetables?/,
    "apples",
    "fruit",
  ],
  [/\beier\b|\beggs?\b/, "eggs", "egg"],
  [/pilze?|mushrooms?/, "mushrooms", "mushroom"],
  [
    /blumen?|blüten?|flowers?|petals?|rosen\b|roses?|kräuter|herbs?/,
    "flowers",
    "flower",
  ],
  [/muscheln?|shells?/, "shells", "shell"],
  [/perlen?|pearls?/, "pearls", "pearl"],
  [/holz|\bwood\b|\blogs?\b|stämme|baumstämme|firewood/, "logs", "logs"],
  [/\bgold\w*|nuggets?/, "gold nuggets", "ore"],
  [/kohle|\bcoal/, "coal", "ore", "20242b"],
  [
    /\berze?\b|\bores?\b|steine?\b|stones?|mineral\w*|\brocks?\b|\bembers?/,
    "ore",
    "ore",
    "e8773d",
  ],
  [
    /schrott|scrap|zahnräder|gears?\b|ersatzteile?|\bparts\b|\bmetal/,
    "scrap",
    "scrap",
  ],
  [/süßigkeiten?|cand(?:y|ies)|bonbons?|sweets|sugar/, "candies", "candy"],
  [
    /puppen?|dolls?|tedd(?:y|ies|ys)|spielzeuge?|toys?|plush\w*/,
    "dolls",
    "doll",
  ],
  [/bücher|buch\b|books?|akten?|files?\b|records?/, "books", "book"],
  [
    /seiten\b|pages?|briefe?\b|letters?|notizen|notes?\b|karten?\b|maps?\b|scrolls?|schriftrollen?|documents?|dokumente?/,
    "pages",
    "page",
  ],
  [/schlüssel|\bkeys?\b/, "keys", "key"],
  [
    /batterien?|batter(?:y|ies)|akkus?|energiezellen?|energy cells?|fuel|kanister|canisters?/,
    "batteries",
    "battery",
  ],
  [/chips?\b|daten|\bdata\b|module?s?\b|festplatten?/, "data chips", "chip"],
  [/fische?\b|\bfish/, "fish", "fish"],
  [/honig|honey\w*/, "honey jars", "honey"],
  [/knochen|bones?|schädel|skulls?|fossil\w*/, "bones", "bone"],
  [
    /kerzen?|candles?|laternen?|lanterns?|fackeln?|torch(?:es)?/,
    "candles",
    "candle",
  ],
  [
    /pakete?|parcels?|packages?|boxe[ns]|\bbox\b|kisten?|crates?|geschenke?|presents?|gifts?/,
    "parcels",
    "parcel",
  ],
  [/tränke?|potions?|flaschen?|bottles?|elixi\w*/, "potions", "potion"],
  [/sterne?\b|\bstars?\b/, "stars", "star"],
  [/münzen?|\bcoins?\b/, "old coins", "coin"],
  [/seelen?\b|\bsouls?\b|geisterlichter|spirits?\b/, "souls", "wisp"],
  [/müll|trash|garbage|rubbish|litter|abfall/, "trash", "trash"],
  [/federn?|feathers?/, "feathers", "feather"],
];
const stop =
  /^(?:and|und|then|to|um|zu|in|im|into|on|auf|from|out|aus|von|for|für|with|mit|while|at|bei|am|before|around|under|across|inside|through|near|or|oder|as|bis|until|that|die|which|between|along|during|all|alle)$/;
const skip =
  /^(?:the|a|an|your|their|our|some|many|more|as|much|different|various|lots|of|den|dem|der|das|ein|eine|einen|viele|mehr|möglichst|verschiedene|einige|\d+)$/;
const vague =
  /^(?:them|it|things?|stuff|items?|resources?|ressourcen|materials?|materialien|dinge|sachen|sie|es|points?|punkte|money|geld|checkpoints?|loot|pets?|wins?|everything|alles|rewards?|power|speed|games?|spiele?|simulators?|tycoons?|obb(?:y|ies))$/;

/** What an idea wants people to collect, in its own words where possible. */
export function readGoods(
  text: string,
): { name: string; shape: string; color?: string } | undefined {
  const found = (phrase: string) => {
    const row = words.find(([w]) => w.test(phrase));
    return row && { name: row[1], shape: row[2], color: row[3] };
  };
  const t = text.normalize("NFKC").toLowerCase();
  for (const m of t.matchAll(
    /(?<![\p{L}])(collect|gather|harvest|scavenge|dig up|pick up|fetch|mine|catch|sammle|sammelt|sammeln|ernte|erntet|hole|holt|holen)(?:ing)?\s+([^,.;:!?()"“”]+)/gu,
  )) {
    const list = m[2].trim().split(/\s+/);
    const end = list.findIndex((w) => stop.test(w));
    const phrase = (end < 0 ? list : list.slice(0, end))
      .filter((w) => !skip.test(w))
      .slice(-3);
    if (!phrase.length || phrase.some((w) => vague.test(w))) continue;
    const name = phrase.join(" ");
    const german = /^(?:sammel|sammle|ernte|hole?)/.test(m[1]);
    const known = found(phrase.at(-1)!) ?? found(name);
    // A German word becomes the English name of the same thing on screen.
    if (known) return german ? known : { ...known, name: name.slice(0, 26) };
    if (name.length > 26 || !/(?:s|n|e|r)$/.test(name)) continue;
    return { name, shape: "sack" };
  }
  // The other order: "Pilze sammeln", "a mushroom collecting game".
  const before =
    /([\p{L}]+)[\s-]+(?:sammeln|ernten|abbauen|collecting|gathering|picking|harvesting)\b/u.exec(
      t,
    )?.[1];
  return before && !vague.test(before) ? found(before) : undefined;
}
export const goodsFor = (name: string) => {
  const row = words.find(([w]) => w.test(name));
  return { name, shape: row?.[2] ?? "sack", color: row?.[3] };
};
export function goodsModel(shape: string, color?: string): Line[] {
  const t = sculptor();
  const s = shapes[shape] ?? shapes.sack;
  s.build(t, color ?? s.color);
  return t.out;
}

type Look = { main: string; second: string; stone: string };
const plinth = (t: T, c: string, w = 13, h = 1.4) => {
  t.part(
    "round",
    [0, h * 0.3, 0],
    [w + 3, h * 0.6, w + 3],
    deep(c, 0.12),
    undefined,
    "Slate",
  );
  t.part("round", [0, h * 0.75, 0], [w, h * 0.7, w], c, undefined, "Concrete");
};
const centres: Record<string, (t: T, look: Look) => void> = {
  // A bare tree over graves. One lantern still burns.
  graveyard(t) {
    const bark = "3b332f";
    t.egg([0, -0.4, 0], [15, 2.4, 14], "3f3d35");
    t.limb([0, -0.6, 0], [0.8, 6, 0.4], 2.4, bark);
    t.limb([0.7, 5, 0.3], [-0.6, 11, 0], 1.7, bark);
    for (const [a, b, w] of [
      [[0.4, 6.4, 0.3], [5.4, 9.6, -1.4], 0.9],
      [[5, 9.3, -1.3], [7.6, 9, -3], 0.5],
      [[4.2, 8.9, -1], [5.4, 12.4, 0.4], 0.45],
      [[0, 8, 0.2], [-4.6, 11.4, 1.6], 0.8],
      [[-4.2, 11, 1.5], [-7, 11.2, 0.4], 0.45],
      [[-0.5, 10, 0], [-1.6, 14.6, -1], 0.7],
      [[-0.6, 10.6, 0], [2, 14, 1.4], 0.55],
    ] as [V, V, number][])
      t.limb(a, b, w, bark);
    t.part("round", [5.6, 8, -1.6], [0.14, 2.6, 0.14], "1c1a18");
    t.part(
      "round",
      [5.6, 6.2, -1.6],
      [1.2, 1.5, 1.2],
      "ffb45a",
      undefined,
      "Neon",
    );
    t.part(
      "round",
      [5.6, 7.1, -1.6],
      [1.6, 0.3, 1.6],
      "24211e",
      undefined,
      "Metal",
    );
    for (const [x, z, a, h] of [
      [-4.6, -3.6, -12, 3],
      [-0.4, -5.4, 6, 2.5],
      [4.4, -4.4, 14, 2.8],
    ]) {
      t.part(
        "box",
        [x, h / 2, z],
        [2.1, h, 0.7],
        "6b6f70",
        [0, a, a / 2],
        "Slate",
      );
      t.part(
        "roundZ",
        [x, h, z],
        [2.1, 2.1, 0.68],
        "6b6f70",
        [0, a, a / 2],
        "Slate",
      );
    }
  },
  // A grinning giant for ideas that are spooky and silly at once.
  lantern(t) {
    t.egg([0, 5, 0], [11, 9.6, 12], "f08a2c");
    for (const s of [-1, 1]) t.egg([s * 3.9, 4.8, 0], [8, 9, 11], "e07a20");
    t.limb([0, 9, 0], [1.4, 12.4, 0.6], 1.8, "5b7d3a");
    for (const s of [-1, 1])
      t.part(
        "egg",
        [s * 2.4, 6.6, -5.1],
        [2, 2.6, 1.2],
        "ffe27a",
        [12, s * -18, s * 14],
        "Neon",
      );
    t.part(
      "egg",
      [0, 3.4, -5.5],
      [6.4, 1.9, 1.2],
      "ffe27a",
      [-8, 0, 0],
      "Neon",
    );
    for (const x of [-1.4, 1.1])
      t.part("box", [x, 4, -6], [0.9, 1, 0.5], "e07a20");
    for (const [a, r] of [
      [150, 7.4],
      [215, 7],
      [100, 7.8],
    ])
      t.egg([sin(a) * r, 1, -cos(a) * r], [2.8, 2.2, 2.8], "f29a3f");
  },
  // Someone people look up to, in stone.
  guardian(t, { stone, main }) {
    plinth(t, stone);
    const s = pale(stone, 0.12),
      d = deep(stone, 0.12);
    t.part("box", [0, 3, 0], [6, 3.2, 6], s, undefined, "Marble");
    t.part("box", [0, 4.8, 0], [6.8, 0.5, 6.8], d, undefined, "Marble");
    for (const k of [-1, 1]) {
      t.limb([k * 0.9, 5, 0], [k * 0.8, 8, 0], 1.6, d);
      t.egg([k * 2, 11.2, 0], [2, 1.8, 2], s);
      t.limb([k * 2.1, 11, 0], [k * 1.2, 9, -1.7], 1.1, d);
    }
    t.egg([0, 9.6, 0], [3.9, 4.6, 2.8], s);
    t.egg([0, 13, 0], [2.3, 2.6, 2.4], s);
    t.part("box", [0, 12.9, -1.1], [1.6, 0.35, 0.4], "2b2f36");
    t.egg([0, 14.6, 0.4], [0.7, 1.9, 2.4], main);
    t.part(
      "box",
      [0, 7.4, -1.9],
      [0.6, 6.2, 0.3],
      "cfd8df",
      undefined,
      "Metal",
    );
    t.part(
      "box",
      [0, 10.3, -1.9],
      [2.6, 0.5, 0.5],
      "d6b04a",
      undefined,
      "Metal",
    );
    t.egg([0, 9, 1.5], [4.4, 7.4, 0.8], main, [8, 0, 0]);
  },
  // A planet with rings, held by a thin mount.
  planet(t, { main, second, stone }) {
    plinth(t, stone);
    t.part("round", [0, 3, 0], [1.4, 4, 1.4], "aab6c0", undefined, "Metal");
    t.ball([0, 9, 0], 8, main);
    t.egg([-1.4, 10.6, -1.6], [4.6, 3.4, 4], pale(main));
    t.egg([1.6, 7.4, -1.8], [3.6, 2.6, 3.2], deep(main, 0.18));
    t.part("round", [0, 9, 0], [14.6, 0.3, 14.6], second, [16, 0, 12], "Neon");
    t.part("round", [0, 9, 0], [12, 0.44, 12], "2b2f45", [16, 0, 12]);
    t.part("round", [0, 9, 0], [11, 0.5, 11], pale(second, 0.4), [16, 0, 12]);
    t.ball([6.4, 13.4, -2], 1.6, "f4f1e6");
  },
  cupcake(t, { main, second }) {
    t.part("round", [0, 0.4, 0], [16, 0.8, 16], "ffffff");
    t.part("round", [0, 2.8, 0], [9, 4.6, 9], second);
    for (let i = 0; i < 12; i++)
      t.part(
        "box",
        [sin(i * 30) * 4.5, 2.8, -cos(i * 30) * 4.5],
        [0.9, 4.6, 0.5],
        pale(second, 0.45),
        [0, -i * 30, 0],
      );
    t.egg([0, 6, 0], [12, 4.6, 12], main);
    t.egg([0.3, 8.6, 0], [9, 4, 9], pale(main, 0.25));
    t.egg([-0.2, 11, 0.2], [5.6, 3.4, 5.6], pale(main, 0.5));
    t.ball([0, 13.4, 0], 2.6, "e2314b");
    for (let i = 0; i < 9; i++)
      t.part(
        "roundX",
        [sin(i * 41) * 4.6, 7.6 + (i % 3) * 0.4, -cos(i * 41) * 4.6],
        [1.3, 0.4, 0.4],
        ["ffd23f", "6fc8ff", "ffffff"][i % 3],
        [20, i * 55, 30],
      );
  },
  brazier(t, { stone }) {
    plinth(t, stone);
    for (const a of [45, 135, 225, 315])
      t.limb(
        [sin(a) * 5.4, 0.6, -cos(a) * 5.4],
        [sin(a) * 3.6, 8.4, -cos(a) * 3.6],
        1.1,
        "2f2a2c",
      );
    t.part("round", [0, 6.4, 0], [8.4, 2, 8.4], "3a3336", undefined, "Metal");
    t.part("round", [0, 7.5, 0], [7.4, 0.5, 7.4], "ff7a2b", undefined, "Neon");
    for (const [x, z, h, c] of [
      [0, 0, 7, "ffb02e"],
      [-1.8, 0.6, 4.6, "ff7a2b"],
      [1.7, -0.7, 5, "ff8f2e"],
      [0.3, 1.8, 3.8, "ff5a24"],
      [-0.4, -1.8, 3.6, "ffd36a"],
    ] as const)
      t.part(
        "egg",
        [x, 7.6 + h / 2, z],
        [2.4, h, 2.4],
        c,
        [x * 3, 0, -x * 4],
        "Neon",
      );
  },
  toadstool(t, { main, second }) {
    t.egg([0, -0.4, 0], [16, 2.4, 15], "5f9a62");
    t.limb([0, -0.5, 0], [0.5, 8, 0], 3.6, "f1e4cf");
    t.egg([0.5, 9.4, 0], [14, 6, 14], main);
    t.egg([0.5, 8, 0], [12.6, 1.6, 12.6], pale(main, 0.7));
    for (const [a, r, y, s] of [
      [-10, 5, 11, 2],
      [60, 4.4, 11.4, 2.4],
      [130, 5, 11, 1.8],
      [200, 4, 11.6, 2.2],
      [285, 5, 11, 2],
    ])
      t.egg([0.5 + sin(a) * r, y, -cos(a) * r], [s, s * 0.5, s], "fff6e6");
    t.limb([-4.6, -0.3, -3], [-5, 3, -3.2], 1.2, "f1e4cf");
    t.egg([-5, 3.4, -3.2], [4.4, 2.2, 4.4], second);
    for (const [x, z, h] of [
      [4.6, -3.6, 4],
      [5.8, -2.4, 2.8],
      [3.6, 4.8, 3.4],
    ])
      t.part(
        "egg",
        [x, h / 2, z],
        [1.2, h, 1.2],
        pale(second),
        [6, 0, -8],
        "Neon",
      );
  },
  snowman(t, { main }) {
    t.egg([0, -0.5, 0], [17, 2.6, 16], "ffffff");
    t.ball([0, 3.8, 0], 7.2, "f7fbff");
    t.ball([0, 8.6, 0], 5.2, "fcfeff");
    t.ball([0, 12.2, 0], 3.8, "ffffff");
    t.limb([0, 12.1, -1.6], [0.2, 11.9, -4], 0.8, "ff8a3a");
    for (const s of [-1, 1]) {
      t.ball([s * 0.7, 12.9, -1.7], 0.5, "1f262d");
      t.limb([s * 2.2, 9, 0], [s * 6, 11.6, -0.8], 0.45, "6b4630");
      t.limb([s * 5.2, 11.1, -0.6], [s * 6.4, 10.7, -1.4], 0.3, "6b4630");
    }
    for (const y of [7.4, 8.8, 10]) t.ball([0, y, -2.55], 0.6, "1f262d");
    t.part("round", [0, 10.7, 0], [4.2, 0.9, 4.2], main, undefined, "Fabric");
    t.part("box", [1.4, 9.4, -2.3], [1, 2.8, 0.5], main, [-8, 0, 6], "Fabric");
    t.part("round", [0, 13.9, 0], [4.6, 0.4, 4.6], "2b333b");
    t.part("round", [0, 15, 0], [3, 2.2, 3], "2b333b");
    t.part("round", [0, 14.4, 0], [3.1, 0.6, 3.1], main);
  },
  obelisk(t, { main, stone }) {
    plinth(t, stone);
    for (const [y, w, h] of [
      [3, 5.6, 3.4],
      [6.6, 4.6, 4.2],
      [10.6, 3.8, 4],
    ])
      t.part(
        "box",
        [0, y, 0],
        [w, h, w],
        y > 6 ? pale(stone) : stone,
        undefined,
        "Sand",
      );
    t.part("box", [0, 13, 0], [2.6, 1.2, 2.6], "f0c550", undefined, "Metal");
    t.part("box", [0, 14, 0], [1.4, 1.2, 1.4], "ffe08a", undefined, "Metal");
    for (const [y, w] of [
      [6.6, 4.7],
      [10.6, 3.9],
    ]) {
      t.part("box", [0, y, 0], [w, 0.5, w], main);
      for (const a of [0, 90, 180, 270])
        t.part(
          "egg",
          [(sin(a) * w) / 2, y - 1.2, (-cos(a) * w) / 2],
          [1.4, 1, 0.3],
          main,
          [0, -a, 0],
        );
    }
    for (const [x, z] of [
      [-5.4, -3.6],
      [5.2, -4],
    ]) {
      t.part(
        "round",
        [x, 1.8, z],
        [1.8, 2.4, 1.8],
        "c77f4d",
        undefined,
        "Sand",
      );
      t.egg([x, 2.4, z], [2.4, 1.6, 2.4], "b56c3d");
    }
  },
  anchor(t, { main, stone }) {
    plinth(t, stone);
    const iron = "46525d";
    t.part("round", [0, 7.4, 0], [1.3, 11, 1.3], iron, undefined, "Metal");
    t.part(
      "roundX",
      [0, 10.8, 0],
      [6.6, 0.9, 0.9],
      "8a5f3c",
      undefined,
      "Wood",
    );
    t.part("roundZ", [0, 13.6, 0], [2.8, 2.8, 0.8], iron, undefined, "Metal");
    t.part("roundZ", [0, 13.6, 0], [1.5, 1.5, 0.9], "9fd8ef");
    for (const s of [-1, 1]) {
      t.limb([0, 2.4, 0], [s * 3.4, 3.4, 0], 1.3, iron);
      t.limb([s * 3.2, 3.2, 0], [s * 5, 6.4, 0], 1.2, iron);
      t.egg([s * 5, 6.4, 0], [2.2, 2.4, 1], iron, [0, 0, s * -32]);
    }
    for (let i = 0; i < 8; i++)
      t.egg(
        [sin(i * 45) * 2.1, 5 + i * 0.75, -cos(i * 45) * 1.6],
        [2.4, 0.7, 1.1],
        "e3cb92",
        [0, i * 45, 18],
      );
    t.egg([-4.4, 1.8, -4], [2.6, 1.2, 2.6], "ff8f6b");
    t.part(
      "round",
      [4.6, 2.4, -3.6],
      [2.4, 2.8, 2.4],
      "9a6b43",
      undefined,
      "Wood",
    );
    t.part("round", [4.6, 2.4, -3.6], [2.5, 0.4, 2.5], main);
  },
  // A broad stone face that moss has begun to take back.
  idol(t, { main }) {
    const s = "8f948a",
      d = "757b72",
      moss = "5f9a4a";
    plinth(t, "7f8577");
    t.part("box", [0, 6.6, 0], [8, 10.4, 6.4], s, undefined, "Slate");
    t.part("box", [0, 12.2, 0], [9.4, 1.8, 7.4], d, undefined, "Slate");
    t.part("box", [0, 13.7, 0], [6, 1.4, 5], s, undefined, "Slate");
    t.part("box", [0, 6.4, -3.7], [1.7, 3.6, 1.4], d, undefined, "Slate");
    t.part("box", [0, 9.4, -3.5], [7, 1, 1.2], d, undefined, "Slate");
    t.part("box", [0, 3.4, -3.3], [5, 1.4, 0.5], "2b2f2a");
    for (const x of [-1.6, 0, 1.6])
      t.part("box", [x, 3.7, -3.5], [0.9, 0.8, 0.5], "d9d6c4");
    for (const k of [-1, 1]) {
      t.part(
        "egg",
        [k * 2.1, 7.9, -3.2],
        [1.7, 1.2, 0.8],
        main,
        undefined,
        "Neon",
      );
      t.part("box", [k * 4.6, 7, 0], [1.4, 4.4, 2.6], d, undefined, "Slate");
      t.part(
        "roundX",
        [k * 5.4, 5.6, 0],
        [0.6, 2, 2],
        "f0c550",
        undefined,
        "Metal",
      );
    }
    t.egg([-2.6, 13.3, -1.4], [5, 1.4, 5], moss);
    t.egg([3.2, 12.6, -3], [2.8, 2, 1.6], moss);
    t.egg([3.6, 10.6, -3.4], [1, 4, 0.7], moss);
    t.egg([-4, 1.8, -3.6], [4, 1.6, 2.6], moss);
  },
  // Light columns and turning rings, seen from every street.
  beacon(t, { main, second }) {
    t.part("round", [0, 0.5, 0], [15, 1, 15], "2f3642", undefined, "Metal");
    t.part("round", [0, 1.1, 0], [13.6, 0.3, 13.6], main, undefined, "Neon");
    t.part(
      "round",
      [0, 1.5, 0],
      [12.6, 0.8, 12.6],
      "3b4452",
      undefined,
      "Metal",
    );
    t.part("round", [0, 8, 0], [2.4, 13, 2.4], "222833", undefined, "Metal");
    for (const a of [0, 90, 180, 270])
      t.part(
        "box",
        [sin(a) * 1.25, 8, -cos(a) * 1.25],
        [0.34, 12.4, 0.34],
        a % 180 ? main : second,
        undefined,
        "Neon",
      );
    for (const [y, w, c, tilt] of [
      [5, 9.6, main, 7],
      [8.4, 8, second, -9],
      [11.6, 6.4, main, 8],
    ] as const) {
      t.part("round", [0, y, 0], [w, 0.4, w], c, [tilt, 0, tilt / 2], "Neon");
      t.part(
        "round",
        [0, y, 0],
        [w - 1, 0.6, w - 1],
        "2a313d",
        [tilt, 0, tilt / 2],
        "Metal",
      );
    }
    t.part("ball", [0, 15.6, 0], [2.6, 2.6, 2.6], second, undefined, "Neon");
  },
  windmill(t, { main, stone }) {
    plinth(t, stone);
    for (const [y, w, h] of [
      [3, 7, 3.6],
      [6.4, 6, 3.6],
      [9.6, 5.2, 3.2],
    ])
      t.part("round", [0, y, 0], [w, h, w], "f5ecd9");
    t.egg([0, 11.4, 0], [6.4, 4.6, 6.4], main);
    t.part("box", [0, 2.8, -3.35], [2, 3, 0.5], "7a4e2d", undefined, "Wood");
    t.part(
      "round",
      [0, 6.6, -3],
      [1.4, 0.3, 1.4],
      "9cd3ea",
      [90, 0, 0],
      "Glass",
    );
    t.part(
      "roundZ",
      [0, 10.4, -3.4],
      [1.3, 1.3, 1.6],
      "7a4e2d",
      undefined,
      "Wood",
    );
    for (const a of [20, 110, 200, 290]) {
      const at = (r: number): V => [sin(a) * r, 10.4 + cos(a) * r, -4];
      t.part("box", at(3.2), [0.4, 6, 0.3], "8a5f3c", [0, 0, -a], "Wood");
      const [x, y] = [
        sin(a) * 3.8 + cos(a) * 0.9,
        10.4 + cos(a) * 3.8 - sin(a) * 0.9,
      ];
      t.part(
        "box",
        [x, y, -4.05],
        [1.7, 4.4, 0.16],
        "fffaf0",
        [0, 0, -a],
        "Fabric",
      );
    }
    for (const [x, z] of [
      [-5.6, -3],
      [5.4, -3.6],
    ])
      t.part(
        "roundX",
        [x, 2.3, z],
        [2.6, 2.2, 2.2],
        "e0b84a",
        [0, 24, 0],
        "Fabric",
      );
  },
};
const byPlace: Record<string, string> = {
  Space: "planet",
  Candy: "cupcake",
  Lava: "brazier",
  Magic: "toadstool",
  Snow: "snowman",
  Desert: "obelisk",
  Island: "anchor",
  Jungle: "idol",
  City: "beacon",
  Farm: "windmill",
};
/** The middle of the first place. Without a word that speaks for one: a fountain. */
export function centrepiece(
  place: string,
  tone: Tone,
  fear: boolean,
  look: Look,
): Line[] | undefined {
  const kind = fear
    ? "graveyard"
    : tone.dread > 0.35 && tone.play > 0.2
      ? "lantern"
      : (byPlace[place] ?? (tone.old > 0.5 ? "guardian" : undefined));
  if (!kind) return;
  const t = sculptor();
  centres[kind](t, look);
  return t.out;
}
export const centreKinds = Object.keys(centres);
export const goodsShapes = Object.keys(shapes);
