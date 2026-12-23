import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { functionOf } from "./room-plan.ts";
import { complete } from "./complete.ts";
import { dress } from "./style.ts";
import { loadPlaces, placeFor } from "./places.ts";
import type { World } from "./world.ts";
import type { GameSpec } from "./spec.ts";

export function compileRoute(prompt: string, places = loadPlaces()) {
  const labels = prompt.split(/→|->|>/).map((s) => s.trim());
  if (
    labels.length < 3 ||
    labels.length > 10 ||
    labels.some(
      (s) =>
        !/^\p{L}+(?: \p{L}+)*$/u.test(s) ||
        s.length > 28 ||
        !(functionOf(s) || placeFor(s, places)),
    )
  )
    throw Error("Route requires 3–10 supported room labels separated by →");
  const seed =
    createHash("sha256").update(prompt).digest().readUInt32LE(0) >>> 1;
  const rooms: World["rooms"] = [];
  const links: World["links"] = [];
  const story: GameSpec["story"] = [];
  let x = 0,
    z = 0;
  for (const [i, sign] of labels.entries()) {
    const id = "Room" + i,
      next = labels[i + 1],
      key = "Pass" + i;
    const group = functionOf(sign);
    const open = !group && !!placeFor(sign, places)?.open;
    const utility =
      open || (!!group && ["power", "storage", "industrial"].includes(group));
    rooms.push({
      id,
      sign,
      x,
      z,
      kind: open ? "yard" : "room",
      hide: false,
      light: utility ? 2 : 4,
      ...(open ? {} : { finish: utility ? "utility" : "tile" }),
      ...(next ? { pickup: key } : {}),
    });
    const base = {
      chapter: String(i + 1) + " / " + labels.length,
      room: id,
      dialogue: [],
    };
    if (next) {
      links.push({ from: id, to: "Room" + (i + 1), lock: key });
      story.push(
        {
          ...base,
          trigger: "pickup",
          key: "Take" + key,
          text: "Find the access card in " + sign,
          hint: "Look for the card stand in " + sign,
        },
        {
          ...base,
          trigger: "door",
          key: "Open" + key,
          text: "Unlock the door to " + next,
          hint: "Anyone on the team can use the card.",
        },
      );
      // Monotone walks cannot intersect. Bend at least once.
      if (i === 0 || (i > 1 && (seed >> i) & 1)) x++;
      else z++;
    } else
      story.push({
        ...base,
        trigger: "enter",
        key: "Arrive",
        text: "Reach " + sign,
        hint: "Follow the sign above the final doorway.",
      });
  }
  const spec = dress(
    {
      version: 3,
      world: { seed, spawn: "Room0", rooms, links },
      assets: [],
      meta: {
        title: "Passage " + seed.toString(36).toUpperCase(),
        genres: ["exploration"],
        pitch: "Work together to reach " + labels.at(-1) + ".",
        theme: "After hours",
        source: { kind: "prompt", prompt },
      },
      design: {
        coreLoop: "Search for cards, share access and open a path together.",
        progression: labels,
        sessionMinutes: labels.length,
      },
      multiplayer: {
        min: 1,
        max: 4,
        cutscenes: "team",
        progress: "team",
        death: "checkpoint",
      },
      story,
      tests: [
        { metric: "rooms", op: "eq", value: rooms.length },
        { metric: "storyStepsPerRun", op: "eq", value: story.length },
        { metric: "playersTested", op: "gte", value: 4 },
      ],
      systems: [
        "world/atmosphere",
        "world/doors",
        "world/lighting-zones",
        "story/objectives",
        "ui/hud",
        "ui/notify",
        "fx/feel",
        "ui/guide",
      ].map((id) => ({
        id,
        config:
          id === "world/doors"
            ? { teamKeys: true }
            : id === "world/atmosphere"
              ? { preset: "dusk" }
              : id === "fx/feel"
                ? { mood: "calm" }
                : id === "ui/guide"
                  ? { first: false, delay: 45 }
                  : {},
      })),
      custom: [
        {
          name: "Passage",
          side: "server",
          purpose:
            "Advance ordered shared access objectives on validated interactions.",
          source: readFileSync(
            new URL("../scripts/passage.luau", import.meta.url),
            "utf8",
          ),
          checks: [
            {
              kind: "count",
              system: "world/doors",
              method: "Register",
              expected: links.length,
            },
          ],
        },
      ],
    },
    prompt,
    true,
  );
  return complete(spec, prompt);
}
