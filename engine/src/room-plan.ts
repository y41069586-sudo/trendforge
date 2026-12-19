import { type clusters, furnish } from "./furnish.ts";
import { arrange } from "./layout.ts";
import { World, assetsFor } from "./world.ts";

type Group = keyof typeof clusters;
type Room = World["rooms"][number];
type Item = NonNullable<Room["dressing"]>["items"][number];
// A work area has a facing seat and several independent supported objects.
// Reserve opposite corners for a visitor or supply area and keep both aisles free.
const activities: Partial<Record<Group, [string, string, string, string]>> = {
  storage: ["Ledger", "DeskLight", "Journal", "LibraryShelf"],
  study: ["Computer", "Phone", "Radio", "ToolTower"],
  industrial: ["Toolbox", "Mug", "Parcel", "ToolTower"],
  power: ["Radio", "DeskLight", "Toolbox", "SupplyChest"],
  supplies: ["TabletTray", "Medicine", "FirstAid", "DrugShelf"],
  sterile: ["FirstAid", "Flask", "TabletTray", "SupplyChest"],
  waiting: ["Computer", "Phone", "Journal", "CoatTree"],
  care: ["Portrait", "DeskLight", "Bouquet", "SupplyChest"],
  lounge: ["Radio", "Mug", "Journal", "LibraryShelf"],
  rest: ["Journal", "DeskLight", "Bouquet", "CoatTree"],
};
function station(group: Group): Item[] {
  const kit = activities[group];
  if (!kit) return [];
  const items: Item[] = [];
  function place(
    id: string,
    model: string,
    x: number,
    z: number,
    turn = 0,
    on?: string,
  ) {
    items.push({
      id,
      model,
      x,
      z,
      turn,
      scale: 1,
      group: "Station",
      mount: on ? "surface" : "floor",
      on,
    });
  }
  place("Desk", "WritingDesk", 9, -9);
  place("Work", kit[0], -0.75, -0.25, 0, "Desk");
  place("Side", kit[1], 1.5, 0, 0, "Desk");
  if (kit[0] === "Computer") place("Keys", "Keyboard", -0.75, 0.77, 0, "Desk");
  place("Seat", "VisitorChair", 9, -6, 2);
  place("Back", kit[3], 7, -13.5);
  place("Corner", group === "industrial" ? "CableDrum" : "Ficus", 13, -12);
  place("Table", "CoffeeTable", -9, 8, 2);
  place("Delivery", kit[2], 0, 0, 2, "Table");
  place(
    "Bench",
    ["power", "industrial", "supplies", "sterile"].includes(group)
      ? "SupplyChest"
      : "WaitingBench",
    -9,
    12,
    2,
  );
  place("Lamp", "StandingLamp", -13, 10);
  return items;
}
const functions: [RegExp, Group][] = [
  [
    /operating room|operationssaal|intensivstation|surgery|icu|sterile/,
    "sterile",
  ],
  [/pharmacy|apotheke|laboratory|labor|lab|supplies/, "supplies"],
  [/patientenzimmer|ward|patient|clinic|recovery|care/, "care"],
  [/admissions|reception|empfang|lobby|waiting|wartezimmer/, "waiting"],
  [/workshop|werkstatt|industrial|factory|fabrik/, "industrial"],
  [/power|generator|maschinenraum|technikraum|notstrom/, "power"],
  [/archive|archiv|warehouse|lager|cargo|storage/, "storage"],
  [/office|büro|study|library|control room|funkraum|bibliothek/, "study"],
  [/lounge|staff room|personalraum|break room/, "lounge"],
  [/rest|ruheraum/, "rest"],
  [/dispatch|airfield|flugfeld/, "dispatch"],
];
export function functionOf(label: string) {
  const text = label
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .toLowerCase()
    .replace(/[^a-zäöüß]+/g, " ")
    .trim();
  return functions.find(([pattern]) =>
    new RegExp("^(?:" + pattern.source + ")$").test(text),
  )?.[1];
}
export const minimumModels = 3;
function models(room: Room, seed: number) {
  return [
    ...new Set([
      ...furnish(room, seed).map((i) => i.model),
      ...(room.prop ? [room.prop] : []),
    ]),
  ];
}
// One bounded composition pass. Never replace authored items or infer a purpose
// from a lower-priority identifier when the designer specified a different use.
export function planRooms(input: World) {
  const world = structuredClone(input);
  const seed = world.seed ?? 0;
  const changes = [];
  for (const room of world.rooms) {
    if (room.kind !== "room" || room.dressing?.emptyReason) continue;
    const before = models(room, seed);
    if (before.length >= minimumModels) continue;
    const purpose = room.dressing?.purpose ?? room.sign ?? room.id;
    const group = functionOf(purpose);
    if (!group) continue;
    const plan = room.dressing ?? {
      purpose,
      items:
        world.rooms.length <= 10 && !room.prop && !room.hide
          ? station(group)
          : [],
    };
    const candidate = {
      ...room,
      dressing: { ...plan, groups: [...(plan.groups ?? []), group] },
    };
    const after = models(candidate, seed);
    const placement = arrange(candidate, assetsFor(after), seed);
    changes.push({
      room: room.id,
      purpose,
      group,
      before,
      after,
      positions: placement.map(({ id, box, relocated }) => ({
        id,
        box,
        relocated,
      })),
    });
    room.dressing = candidate.dressing;
  }
  return { world, changes };
}
export function composeDraft(draft: unknown) {
  if (
    !draft ||
    typeof draft !== "object" ||
    !("version" in draft) ||
    draft.version !== 3 ||
    !("world" in draft)
  )
    return;
  const parsed = World.safeParse(draft.world);
  if (!parsed.success) return;
  const { world, changes } = planRooms(parsed.data);
  return { draft: { ...draft, world }, changes };
}
