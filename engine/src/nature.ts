import { readPart } from "./places.ts";
import type { Mount } from "./shapes.ts";

// Original low-poly landscape models. Outdoor worlds scatter and scale them.
const rows: Record<string, { mount?: Mount; tags: string[]; parts: string }> = {
  RoundTree: {
    tags: ["forest", "meadow", "park"],
    parts:
      "0 3 0 1 6 1 6b4a30 Wood round; 0 8 0 6.4 6.4 6.4 4f9a4a Grass ball; 1.9 6.6 1.1 3.8 3.8 3.8 5fae55 Grass ball; -1.7 7 -1.1 4 4 4 438a42 Grass ball",
  },
  Fir: {
    tags: ["forest", "snow", "mountain"],
    parts:
      "0 1.4 0 1 2.8 1 5a3d29 Wood round; 0 3.7 0 6 1.8 6 2f6b46 Grass round; 0 5.4 0 4.8 1.8 4.8 387a50 Grass round; 0 7.1 0 3.5 1.8 3.5 2f6b46 Grass round; 0 8.8 0 2.1 1.8 2.1 387a50 Grass round; 0 10.2 0 .9 1.2 .9 2f6b46 Grass round",
  },
  SnowFir: {
    tags: ["snow"],
    parts:
      "0 1.4 0 1 2.8 1 5a3d29 Wood round; 0 3.6 0 6 1.4 6 3b6f5a Grass round; 0 4.6 0 5 .6 5 f2f7fb SmoothPlastic round; 0 5.6 0 4.4 1.4 4.4 3b6f5a Grass round; 0 6.6 0 3.4 .6 3.4 f2f7fb SmoothPlastic round; 0 7.6 0 2.8 1.4 2.8 3b6f5a Grass round; 0 8.6 0 1.8 .7 1.8 f2f7fb SmoothPlastic round",
  },
  Palm: {
    tags: ["beach", "island", "desert"],
    parts:
      "0 2 0 1 4 1 9a7448 Wood round; .3 5.5 0 .9 3.4 .9 8d6a41 Wood round; .6 8.6 0 .8 3 .8 9a7448 Wood round; .6 10.3 0 1.6 1.6 1.6 3f8a45 Grass ball; 3.3 10 0 5 1.6 2 4fa052 Grass slope3; -2.1 10 0 5 1.6 2 4fa052 Grass slope1; .6 10 2.7 2 1.6 5 459348 Grass slope2; .6 10 -2.7 2 1.6 5 459348 Grass slope0; 2.2 10.6 1.6 2.6 .5 2.6 5bb05c Grass ball; -1 10.6 -1.6 2.6 .5 2.6 5bb05c Grass ball; 1 9.3 .5 .7 .7 .7 6b4a2c Wood ball; .2 9.3 -.5 .7 .7 .7 6b4a2c Wood ball",
  },
  Cactus: {
    tags: ["desert"],
    parts:
      "0 3 0 1.5 6 1.5 4f8a4c Grass round; 0 6 0 1.5 1.5 1.5 4f8a4c Grass ball; 1.4 3 0 1.6 .9 .9 47803f Grass roundX; 2.1 4 0 .9 2 .9 4f8a4c Grass round; -1.4 3.8 0 1.6 .9 .9 47803f Grass roundX; -2.1 4.9 0 .9 2.2 .9 4f8a4c Grass round; 0 6.9 0 .7 .7 .7 e86a9a SmoothPlastic ball",
  },
  Rocks: {
    tags: ["mountain", "desert", "beach", "forest"],
    parts:
      "0 1.1 0 4 4 4 7d828a Slate ball; 2 .7 .9 2.6 2.6 2.6 6c727b Slate ball; -1.7 .6 -1 2.2 2.2 2.2 8a9099 Slate ball",
  },
  Mesa: {
    tags: ["desert"],
    parts:
      "0 1.5 0 9 3 9 b5663c Sand round; 0 4.5 0 7.4 3 7.4 c47a49 Sand round; 0 7.5 0 6.4 3 6.4 a9582f Sand round; 0 9.4 0 6.8 .8 6.8 cf8a57 Sand round",
  },
  Bush: {
    tags: ["forest", "meadow", "park", "beach"],
    parts:
      "0 1 0 2.8 2.8 2.8 4b9148 Grass ball; 1.4 .8 .5 2.1 2.1 2.1 5aa553 Grass ball; -1.2 .8 -.4 2.2 2.2 2.2 418340 Grass ball",
  },
  FlowerPatch: {
    tags: ["meadow", "park"],
    parts:
      "0 .15 0 3.6 .3 3.6 57a350 Grass round; -.9 .7 .6 .16 1 .16 3f7f3c Grass round; -.9 1.3 .6 .7 .7 .7 f2c14e SmoothPlastic ball; .8 .6 .3 .16 .9 .16 3f7f3c Grass round; .8 1.2 .3 .7 .7 .7 e8618c SmoothPlastic ball; 0 .7 -.9 .16 1 .16 3f7f3c Grass round; 0 1.3 -.9 .7 .7 .7 ffffff SmoothPlastic ball",
  },
  Crystal: {
    tags: ["cave", "space", "fantasy"],
    parts:
      "0 .4 0 4 .8 4 4a4560 Slate round; 0 3 0 1.4 5.4 1.4 8f7bff Glass; 1.3 2 .4 1 3.4 1 6fd6ff Glass; -1.2 1.7 -.5 .9 2.8 .9 c78bff Glass; 0 6 0 .8 .8 .8 d6ccff Neon ball",
  },
  GiantMushroom: {
    tags: ["fantasy", "forest", "candy"],
    parts:
      "0 2.6 0 1.4 5.2 1.4 f0e3c8 SmoothPlastic round; 0 5.4 0 6 1 6 d9485a SmoothPlastic round; 0 6.2 0 4.4 .8 4.4 e2586a SmoothPlastic round; 1.75 6 .9 1 1 1 fff4e6 SmoothPlastic ball; -1.4 6.15 -1.1 1 1 1 fff4e6 SmoothPlastic ball; -.6 6.7 1 .9 .9 .9 fff4e6 SmoothPlastic ball",
  },
  Lollipop: {
    tags: ["candy"],
    parts:
      "0 3 0 .5 6 .5 ffffff SmoothPlastic round; 0 7.4 0 4.2 4.2 .8 ff6fa8 SmoothPlastic roundZ; 0 7.4 0 2.7 2.7 .9 ffe066 SmoothPlastic roundZ; 0 7.4 0 1.2 1.2 1 6fd6ff SmoothPlastic roundZ",
  },
  LavaRock: {
    tags: ["lava"],
    parts:
      "0 1.4 0 5 5 5 2e2627 Slate ball; 1.8 1 1.2 3 3 3 3a3032 Slate ball; 0 .15 0 6.4 .3 6.4 ff6a2b Neon round",
  },
  Antenna: {
    tags: ["space", "city"],
    parts:
      "0 .4 0 3 .8 3 5d6875 Metal round; 0 4 0 .5 7 .5 aab6c0 Metal round; 0 7.4 0 3.6 .5 3.6 cfd8df Metal round; 0 8.2 0 .4 1.4 .4 aab6c0 Metal round; 0 9 0 .7 .7 .7 ff5a3c Neon ball",
  },
  CityBlock: {
    tags: ["city"],
    parts:
      "0 5 0 9 10 9 56657a Concrete; 0 10.2 0 9.4 .5 9.4 39465a Concrete; 0 2.2 4.55 7.6 1.2 .16 ffd98a Neon; 0 4.6 4.55 7.6 1.2 .16 9cc7e0 Glass; 0 7 4.55 7.6 1.2 .16 ffd98a Neon; 0 2.2 -4.55 7.6 1.2 .16 9cc7e0 Glass; 0 4.6 -4.55 7.6 1.2 .16 ffd98a Neon; 0 7 -4.55 7.6 1.2 .16 9cc7e0 Glass",
  },
  Barn: {
    tags: ["farm"],
    parts:
      "0 3 0 9 6 11 a8443a Wood; 0 7.2 2.75 9 2.4 5.5 6d4a3a Wood slope2; 0 7.2 -2.75 9 2.4 5.5 6d4a3a Wood slope0; 0 2.4 5.56 4 4.8 .16 f1e6d4 Wood; 0 2.4 5.66 3.2 .4 .12 a8443a Wood; 0 5.6 5.56 1.6 1.2 .16 f1e6d4 Wood",
  },
  HayBale: {
    tags: ["farm", "meadow"],
    parts:
      "0 1.4 0 3 2.8 2.8 d9b34a Grass roundX; -1 1.4 0 .24 2.92 2.92 a5822f Fabric roundX; 1 1.4 0 .24 2.92 2.92 a5822f Fabric roundX",
  },
  CropRows: {
    tags: ["farm"],
    parts:
      "0 .15 0 9 .3 9 6e4a2e Grass; -3 .9 0 1.2 1.4 8.4 6aa84f Grass roundZ; 0 .9 0 1.2 1.4 8.4 78b85a Grass roundZ; 3 .9 0 1.2 1.4 8.4 6aa84f Grass roundZ",
  },
};
export const nature = Object.entries(rows).map(([key, row]) => ({
  key,
  mount: row.mount ?? ("floor" as Mount),
  tags: ["nature", ...row.tags],
  parts: row.parts.split(";").map((line) => readPart(tidy(line))),
}));
// Leading zeros are optional above, `readPart` splits on single spaces.
function tidy(line: string) {
  return line.trim().replace(/\s+/g, " ");
}
/** Models that belong to a kind of landscape. */
export const scenery = (tag: string) =>
  nature.filter((n) => n.tags.includes(tag)).map((n) => n.key);
