/**
 * Episode 1: Grow a Garden, Steal a Brainrot, Jailbreak.
 * Voice: ElevenLabs Todd (eleven_v4), one take, sped up 6 % with ffmpeg
 * atempo (public/voiceover/money-ep1.mp3, timings in ep1-words.json). The
 * "Comment tool" line is a second take of the same voice, cut in after
 * "version." (the take's "So..." was dropped).
 *
 * Sources (checked 2026-12-17):
 * - Grow a Garden: built by a 16-year-old in a few days, broke Roblox's player
 *   record (AP via NBC, 2025). Visits: public Roblox games API, 2026-12-17.
 * - Steal a Brainrot: ~US$64M from in-game purchases since May 2025, Romonitor
 *   estimate (The Star, 2026-03-25).
 * - Jailbreak: creator paid four years of Duke tuition (> $300,000) within a
 *   couple of months (CNBC, 2019-09-23).
 */
import type { MascotPointer, EpisodeSpec, Word } from "./episode";
import WORDS from "./ep1-words.json";
import MASCOT from "./ep1-mascot.json";
import POINTER from "./ep1-mascot-pointer.json";

const GAG = 7436755782;
const SAB = 7709344486;
const JB = 245662005;

export const EP1: EpisodeSpec = {
  id: "ep1",
  voice: "voiceover/money-ep1.mp3",
  words: WORDS as Word[],
  beat: "sfx/money-ep1-beat.wav",
  vo: 0.08,
  end: 31.2,
  display: { sixteenyearold: "16-year-old", tool: "“tool”" },
  hook: {
    lines: [
      { from: "Roblox", to: "paid" },
      { from: "these", to: "developers" },
      { from: "millions", to: "millions", money: ["millions"] },
      { from: "Here's", to: "why" },
    ],
    until: "A",
    cards: [`${GAG}_t3`, `${SAB}_t3`, `${JB}_t0`],
  },
  cases: [
    {
      at: "A",
      universeId: GAG,
      name: "Grow a Garden",
      thumbs: [`${GAG}_t3`, `${GAG}_t4`],
      swaps: ["It"],
      captions: [
        { from: "A", to: "Garden", accent: ["sixteen-year-old"] },
        { from: ["in", 1], to: "days", accent: ["few", "days"] },
        { from: "It", to: "record", accent: ["all-time", "player", "record"] },
      ],
      stat: { at: "It", value: 36065421433, label: "visits and counting", source: "Roblox API, Dec 17, 2026" },
      stamp: { at: "record", text: "All-time record" },
    },
    {
      at: "Steal",
      universeId: SAB,
      name: "Steal a Brainrot",
      thumbs: [`${SAB}_t3`, `${SAB}_t4`],
      swaps: ["meme"],
      captions: [
        { from: "Steal", to: "Brainrot" },
        { from: "took", to: "meme", accent: ["meme"] },
        { from: "everyone", to: "knew" },
      ],
      stat: { at: "estimated", value: 64000000, prefix: "$", label: "in sales, estimated", source: "Romonitor estimate, via The Star, Mar 2026", money: true },
    },
    {
      at: "Jailbreak",
      universeId: JB,
      name: "Jailbreak",
      thumbs: [`${JB}_t0`, `${JB}_t2`],
      swaps: ["college"],
      captions: [
        { from: "Jailbreak", to: "its" },
        { from: "creator's", to: "college", accent: ["college"] },
        { from: ["in", 3], to: "months", accent: ["couple", "of", "months"] },
      ],
      stat: { at: "college", value: 300000, prefix: "$", suffix: "+", label: "four years of college, paid", source: "CNBC, 2019", money: true },
    },
  ],
  pattern: {
    at: "None",
    captions: [
      { from: "None", to: "genre", strike: "invented" },
      { from: "They", to: "rising", accent: ["rising"] },
    ],
    ride: "They",
  },
  product: {
    at: "Risebrick",
    captions: [
      { from: "Risebrick", to: "early", accent: ["early"] },
      { from: "and", to: "version", accent: ["own", "version"] },
    ],
    rows: [
      { universeId: 10775691788, name: "Throw An Egg Into Space", visits: "82M visits" },
      { universeId: 10774764208, name: "Anime Pixel Legends", visits: "198M visits" },
      { universeId: 10776816185, name: "Road to Area 51", visits: "84M visits" },
    ],
    build: "builds",
  },
  cta: {
    at: "Comment",
    keyword: "tool",
    send: "send",
    captions: [
      { from: "Comment", to: "tool", accent: ["tool"] },
      { from: ["and", 2], to: "link", accent: ["link"] },
    ],
    link: "risebrick.com",
  },
  outro: {
    at: "which",
    lines: [
      { from: "which", to: "should" },
      { from: "I", to: "down" },
      { from: "next", to: "next", accent: ["next"] },
    ],
  },
};

EP1.mascot = { dir: "mascot/ep1", fps: 30, frames: 936, layout: MASCOT.layout as NonNullable<EpisodeSpec["mascot"]>["layout"], pointer: POINTER as MascotPointer };

export const EPISODES: Record<string, EpisodeSpec> = { ep1: EP1 };
