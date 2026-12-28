import { parseSpec, type GameSpec } from "./spec.ts";

/** A small story that uses every kind of step. It is no horror and no example. */
const box = (w: number, h: number, d: number, color: string) => [
  `box|0,${h / 2},0|${w},${h},${d}|${color}|Wood`,
  `box|0,${h * 0.7},${-d / 2 - 0.05}|${w * 0.7},${h * 0.3},0.2|d8c08a|Wood`,
];
const step = (kind: string, text: string, more: object = {}) => ({
  kind,
  text,
  ...more,
});
const clock = `--!strict
local S = {} :: any
function S:Init(_cfg: any, ctx: any)
	S.Done = ctx.shared["core/signal"].new()
	S.house = ctx.systems["world/building"]
	S.zones = ctx.systems["world/triggers"]
end
function S:Start()
	local part = Instance.new("Part")
	part.Name = "ClockKey"
	part.Size = Vector3.new(1, 1, 1)
	part.Anchored, part.CanCollide = true, false
	part.CFrame = S.house:Spot("N3")
	part.Parent = workspace
	local turns = 0
	S.zones:Prompt(part, "Wind", function()
		turns += 1
		part:SetAttribute("Turns", turns)
		if turns % 3 == 0 then
			S.Done:Fire("N3")
		end
	end, 9, 0.4)
end
return S
`;
export function sample(change: (config: any, area: any) => void = () => {}) {
  const building = {
    high: 14,
    trim: "4a3a2a",
    rooms: [
      {
        id: "Entry",
        box: [-40, -20, -8, 20],
        floor: "7a5f48",
        wall: "b8a890",
        power: "Hall",
      },
      {
        id: "Long",
        box: [-8, -20, 12, 20],
        floor: "6a5f58",
        wall: "a89880",
        power: "Hall",
      },
      {
        id: "Store",
        box: [12, -20, 40, 20],
        floor: "5a4f48",
        wall: "988870",
        power: "Back",
      },
    ],
    doors: [
      { id: "One", high: 12, between: ["Entry", "Long"], at: 0 },
      {
        id: "Two",
        high: 12,
        between: ["Long", "Store"],
        at: 8,
        locked: "It needs the code.",
      },
      {
        id: "Three",
        high: 12,
        between: ["Long", "Store"],
        at: -10,
        kind: "arch",
      },
    ],
    hides: [
      { id: "A", model: "Chest", at: [-36, 15], turn: 90 },
      { id: "B", model: "Chest", at: [2, 16], turn: 0 },
      { id: "C", model: "Chest", at: [36, -14], turn: -90 },
    ],
    spots: {
      In: [-34, 0],
      N1: [-20, -14],
      N2: [4, -14],
      N3: [20, 0],
      Pad: [6, 8],
      Far: [32, 12],
      Left: [-12, 14],
      Right: [30, -8],
      Out: [-34, -12],
      Sheet: [16, 14],
    },
  };
  const story = {
    strikes: 2,
    strikeText: ["Once", "Twice"],
    fresh: "Again",
    chapters: [
      {
        title: "The house",
        text: "Somebody left in a hurry.",
        model: "Keeper",
        seconds: 1,
        area: "House",
        spot: "In",
        on: ["Hall"],
        steps: [
          step("talk", "", { say: ["Guide: Come in. Mind the step."] }),
          step("gather", "Take the keys", {
            spots: ["N1", "Left"],
            label: "Take",
            model: "Key",
            after: ["Guide: Good."],
          }),
          step("code", "Find the numbers", {
            spots: ["N1", "N2"],
            notes: ["First: #", "Second: #"],
            order: "First, second",
            at: "Pad",
            model: "Sheet",
          }),
          step("hide", "Hide", {
            seconds: 12,
            opens: ["Two"],
            creatureAt: ["Far", "N3", "In", "Far"],
          }),
          step("use", "Turn the wheels", {
            spots: ["N3", "Far", "Right"],
            label: "Turn",
            hold: 0.5,
            on: ["Back"],
            creature: "roam",
            creatureAt: ["Right"],
            noise: 20,
          }),
          step("choose", "Which drawer?", {
            spots: ["N1", "Left"],
            choices: ["Red", "Blue"],
            right: 2,
            wrong: ["Guide: Not this one."],
          }),
          step("survive", "Hold out", {
            seconds: 6,
            creature: "still",
            creatureAt: ["Far"],
          }),
          // A mechanic of this game's own says when it is done.
          step("wait", "Wind the clock", {
            spots: ["N3"],
            system: "custom/Clock",
            signal: "Done",
            only: "N3",
          }),
          step("reach", "Get out", {
            spots: ["Out"],
            together: true,
            creature: "hunt",
            creatureAt: ["Far"],
            guide: 0,
          }),
        ],
        scares: [
          { spot: "N2", kind: "flicker" },
          { spot: "Pad", kind: "slam", name: "One", say: ["Guide: The wind."] },
          { spot: "Left", kind: "glimpse", stage: "N3", seconds: 1 },
        ],
        props: [{ spot: "Out", model: "Chest", from: 2, till: 3 }],
        finds: [
          {
            spot: "Sheet",
            model: "Sheet",
            title: "A letter",
            text: "Dear all",
          },
        ],
      },
    ],
    win: { title: "Home", text: "You made it.", seconds: 4 },
  };
  const area = {
    role: "building",
    width: 88,
    depth: 48,
    turn: 0,
    color: "2a2622",
    material: "Concrete",
    building,
    // What is used is there to be seen, otherwise a button hangs in the room.
    set: [
      ...[
        [20, 0],
        [32, 12],
        [30, -8],
      ].map((at) => ({ model: "Wheel", at })),
      { model: "Drawer", at: [-20, -14] },
      { model: "Drawer", at: [-12, 14] },
    ],
  };
  change(story, area);
  return parseSpec({
    version: 3,
    meta: {
      title: "The Quiet House",
      pitch: "Find out who lived here before the lights go out for good.",
      genres: ["adventure"],
      theme: "An old house",
      source: { kind: "prompt", prompt: "story" },
    },
    design: {
      coreLoop: "Read, search, decide, leave",
      progression: ["Find the keys", "Open the store", "Get out"],
      storyBeats: [],
      sessionMinutes: 10,
    },
    multiplayer: {
      min: 1,
      max: 4,
      cutscenes: "individual",
      progress: "team",
      death: "checkpoint",
    },
    world: {
      spawn: "Yard",
      seed: 1,
      links: [],
      rooms: [
        {
          id: "Yard",
          x: 0,
          z: -20,
          light: 1,
          kind: "yard",
          area: {
            role: "start",
            width: 64,
            depth: 64,
            color: "4a4f46",
            material: "Slate",
            border: "none",
            turn: 0,
            set: [
              { model: "Booth", at: [18, 8] },
              { model: "Booth", at: [18, -8] },
            ],
            spots: { Coach: [-18, 8], Phone: [18, 8], Again: [18, -8] },
          },
        },
        { id: "House", x: 0, z: 20, light: 1, kind: "yard", area },
      ],
      site: {
        step: 4,
        ground: { material: "Slate", color: "3a3f36" },
        surround: "open",
        cover: [],
        density: 0,
        models: {
          Chest: box(4, 8, 3, "5a3f2a"),
          Wheel: box(1.6, 3.6, 1.6, "7a3a2a"),
          Drawer: box(2.6, 1, 2, "6a4a32"),
          Booth: box(2, 4, 2, "8a3a32"),
          Key: box(1, 0.6, 0.6, "c0a040"),
          Sheet: box(1.4, 0.2, 1, "e0d8c0"),
          Keeper: [
            "box|0,7,0|2,3,1|40352e|Fabric",
            "ball|0,9.4,0|1.6,1.8,1.6|d8c8b0|SmoothPlastic",
            "box|-0.6,2.8,0|0.7,5.6,0.7|2a2420|Fabric",
            "box|0.6,2.8,0|0.7,5.6,0.7|2a2420|Fabric",
          ],
        },
      },
    },
    systems: [
      { id: "ui/style", config: {} },
      { id: "ui/hud", config: {} },
      { id: "ui/menu", config: {} },
      { id: "world/atmosphere", config: { preset: "night" } },
      { id: "player/abilities", config: {} },
      {
        id: "audio/voice",
        config: { speakers: [{ key: "Guide", name: "Guide", voice: 2 }] },
      },
      {
        id: "core/departures",
        config: {
          places: [{ spot: "Coach", name: "Coach 1" }],
          invite: "Phone",
          seconds: 20,
          soon: 3,
        },
      },
      {
        id: "npc/stalker",
        config: {
          kind: {
            name: "The Keeper",
            model: "Keeper",
            limbs:
              "Body 1-1 0,5.5,0;Head 2-2 0,8.4,0;LegL 3-3 -0.6,5.6,0;LegR 4-4 0.6,5.6,0",
          },
          tune: "0 . 3 . 7 .",
        },
      },
      { id: "story/chapters", config: story },
    ],
    custom: [
      {
        name: "Clock",
        purpose: "A clock that is wound by hand",
        side: "server",

        source: clock,
      },
    ],
    assets: [],
    story: [],
    monetization: { gamePasses: [], products: [] },
    scenarios: [
      {
        name: "The clock is wound",
        covers: "Clock",
        steps: [
          { do: "join", who: "A" },
          { do: "go", who: "A", at: "Workspace/ClockKey" },
          { do: "use", who: "A", at: "Workspace/ClockKey" },
          {
            do: "expect",
            at: "Workspace/ClockKey",
            attribute: "Turns",
            op: "min",
            value: 1,
          },
        ],
      },
    ],
    tests: [],
  } as unknown as GameSpec);
}
