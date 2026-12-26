import { collection } from "./collection.ts";
import { conceptOf } from "./interiors.ts";
import type { World } from "./world.ts";
import type { Place } from "./places.ts";

// Functional clusters, not level templates. Each word names a model and a
// plus sign places a smaller object on the preceding supporting surface.
export const clusters = {
  waiting:
    "WaitingBench CoffeeTable+Journal Ficus VendingMachine WasteBin NoticeBoard Clock",
  study:
    "WritingDesk+Radio VisitorChair LibraryShelf StandingLamp RecordsRack NoticeBoard",
  care: "Bedside+Bouquet IVStand VisitorChair Curtain MedCart TwinWindow Clock EmergencyCross",
  rest: "Bedside+Portrait Wheelchair StandingLamp Ficus WashStation Blinds Mirror",
  sterile:
    "TheatreLight OxygenRig Sink MedCart IVStand Telemetry TwinPipes EmergencyCross",
  supplies:
    "DrugShelf DrugShelf WritingDesk+Microscope Stool MedCart WasteBin Clock",
  power: "Generator FuelCell Compressor Workbench FusePanel VentFan TwinPipes",
  transit: "RoadBarrier TrafficCone VentGrille WallLight Alarm",
  industrial: "Workbench CableDrum CrateStack Pallet Generator SafetyFence",
  dispatch: "CheckIn Luggage BaggageTrain Windsock Radar RunwayBeacon",
  approach: "Ambulance Grove TrafficCone LampPost Hedge",
  lounge: "Sofa CoffeeTable+Mug CoatTree Ficus FlowerBox TwinWindow",
  storage: "LibraryShelf Trolley WasteBin ToolTower RecordsRack Clock",
};
type Room = World["rooms"][number];
type Item = NonNullable<Room["dressing"]>["items"][number];
export function furnish(r: Room, seed: number, places?: Place[]): Item[] {
  const plan = r.dressing;
  if (!plan) return [];
  const items = plan.items.slice();
  seed += plan.variant ?? 0;
  const spots = items.some((i) => i.group === "Station")
    ? [
        [6, 13],
        [12, 12],
        [6, 6],
        [-9, -13],
        [10, 8],
        [-6, -12],
        [-12, -5],
        [13, 5],
      ]
    : r.kind === "hall"
      ? [
          [-9, 5],
          [9, -5],
          [9, 5],
          [-9, -5],
        ]
      : [
          [6, -10],
          [12, -12],
          [6, -5],
          [-9, -11],
          [10, 9],
          [-6, 10],
          [-12, -5],
          [13, 5],
        ];
  let slot = 0;
  // Composed rooms place whole working areas in arrange().
  for (const name of conceptOf(r, places) ? [] : (plan.groups ?? [])) {
    const recipe = clusters[name as keyof typeof clusters];
    if (typeof recipe !== "string")
      throw Error("Unknown furnishing group " + name);
    for (const pair of recipe.split(" ")) {
      let on: string | undefined;
      for (const key of pair.split("+")) {
        const model = collection.find((m) => m.key === key)!;
        const mount = model.mount;
        let [x, z] = spots[(slot + seed) % spots.length];
        let turn = 0;
        if (mount === "surface") {
          x = z = 0;
        } else if (mount === "wall") {
          turn = slot % 2 ? 2 : 0;
          z = (turn ? 1 : -1) * 15;
          x = slot % 3 === 0 ? -9 : 9;
          slot++;
        } else if (mount === "ceiling") {
          x = 10;
          z = -7;
        } else {
          slot++;
          turn = z > 0 ? 2 : 0;
        }
        const id = "Set" + items.length;
        items.push({
          id,
          model: key,
          x,
          z,
          turn,
          scale: r.kind === "hall" ? 0.72 : 1,
          mount,
          on,
          height: key === "TwinPipes" ? 2 : undefined,
          group: name,
        });
        on = id;
      }
    }
  }
  if (items.length > 48) throw Error("Room exceeds item budget");
  return items;
}
