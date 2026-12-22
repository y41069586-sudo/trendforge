import type { World } from "./world.ts";
import { rgb, type Place } from "./places.ts";

type Room = World["rooms"][number];
/**
 * Room concepts. A zone is one working area of about 12 by 12 studs in a
 * corner. Coordinates start in that corner: u runs along the back wall, v into
 * the room, `turn` 0 faces the room from the back wall and 3 from the side
 * wall. The first entry is the reason the zone exists. If it does not fit, the
 * whole zone is skipped, so no chair or curtain is left without its bed.
 *
 * Entry: Model u v turn height. A leading plus sets it on the previous object.
 */
const zones = {
  bedBay: `InpatientBed 5.2 4.6 0; BedPanel 5.2 0 0 5.4; IVStand 1.3 1.2 0;
    VitalsStand 1.4 4.2 3; Bedside 9.3 1.4 0; +DeskLight -0.6 0; +Medicine 0.7 0.3;
    OverbedTable 9.7 4.6 0; VisitorChair 9.9 8.3 1; TwinWindow 0 6.4 3 4;
    CareChart 10 0 0 5; CurtainTrack 11.4 5.6 0; BayMarking 5.2 5.5 0;
    PanelLight 5.2 6.5 1`,
  washCorner: `SinkUnit 4 1.4 0; Mirror 4.6 0 0 5; Dispenser 7.6 0 0 4.4; Dispenser 1 0 0 4.4;
    LinenCart 1.6 6 3; LaundryHamper 1.6 9.6 3; WasteBin 8.4 1.2 0;
    WheeledScreen 5.4 10.8 0; CareChart 0 9.6 3 5; Extinguisher 10.2 0 0 5; WorkMat 4 4.2 0; PanelLight 5 6 1`,
  nurseCorner: `NurseDesk 6 6.6 0; SwivelChair 4.4 3.9 0; SwivelChair 8 3.7 2; FileCabinets 3.3 1.2 0;
    WallShelf 9 0 0 5; Whiteboard 0 6.4 3 4.6; MedCart 10 1.3 0; WasteBin 1.2 4.4 0;
    Ficus 1.6 10.4 0; Clock 5.4 0 0 8.6; PanelLight 6 6 1`,
  surgeryBay: `SurgicalTable 6.4 6.4 0; TheatreLight 6.4 6 0; InstrumentTable 10.4 7.4 1; OxygenRig 2.6 4 3;
    VitalsStand 3 8.6 3; IVStand 9.8 3.4 0; Stool 2.4 11 0; LightBoard 5 0 0 4.6; GaugePanel 0 6 3 4.6;
    WallCabinets 10 0 0 6; WorkMat 6.4 10.9 0`,
  scrubLine: `SinkUnit 3.6 1.3 0; SinkUnit 9 1.3 0; WallCabinets 3.6 0 0 6.2; Mirror 9 0 0 5; Dispenser 6.4 0 0 5;
    LinenCart 1.6 6.2 3; WasteBin 1.4 9.4 0; InstrumentTable 7.6 8.4 0;
    Whiteboard 0 6.4 3 4.8; WorkMat 6.2 4.2 0; PanelLight 6 6 1`,
  imaging: `LabBench 4 1.4 0; LightBoard 4 0 0 5.4; SwivelChair 4 4.2 2; ServerRack 9.4 1.5 0;
    Gurney 2.2 8 0; WallScreen 0 7 3 5; MedCart 10.6 8.6 1; IVStand 5.4 9.6 0; PanelLight 6 6 1`,
  medWall: `DrugShelf 2.4 1 0; DrugShelf 6.5 1 0; DrugShelf 10 1 0; LabBench 1.4 7.2 3; WallCabinets 0 7.2 3 6.4;
    SwivelChair 4.4 7.6 1; MedCart 9.6 6 1; BoxPile 9.4 9.8 0; PanelLight 6 6 1; WorkMat 7 3.6 0`,
  labCorner: `LabBench 4 1.4 0; BaseUnit 9.4 1.4 0; +Microscope 0 0; +Flask 1.6 0; WallCabinets 4 0 0 6.2; WallShelf 9.4 0 0 6;
    Fridge 1.6 5.6 3; Stool 4 4.2 0; Stool 9.4 4.2 0; WasteBin 1.2 8.4 0; CareChart 0 9.4 3 5; PanelLight 6 6 1`,
  dispensary: `NurseDesk 6 8 0; SwivelChair 6 5 0; DrugShelf 2.4 1 0; DrugShelf 6.5 1 0; DrugShelf 10 1 0;
    Service 0 5 3 5; Extinguisher 0 9.6 3 4.4; PanelLight 6 5 1`,
  seating: `WaitingBench 5 1.4 0; WaitingBench 1.4 7.4 3; CoffeeTable 5.6 6.6 0; +Journal 0.9 0.2; Ficus 1.6 1.4 0;
    MagazineRack 10 1 0; PosterPair 5 0 0 5; FramedPicture 0 7.4 3 5; Clock 9.9 0 0 7;
    AreaRug 6 6 0; PanelLight 6 6 1`,
  refreshments: `VendingMachine 2.2 1.7 0; WaterCooler 5.4 1.1 0; WasteBin 7.6 1.2 0; WaitingBench 1.4 7.2 3;
    NoticeBoard 9.2 0 0 5; FlowerBox 10 0.9 0; PosterPair 0 7.2 3 5; StandingLamp 1.4 11 0; PanelLight 6 6 1`,
  frontDesk: `NurseDesk 6 7.4 0; SwivelChair 4.2 4.6 0; SwivelChair 8.2 4.4 0; FileCabinets 4 1.2 0; WallScreen 5 0 0 6.4;
    KeyRack 10 0 0 5; Ficus 10.6 1.4 0; WallShelf 0 6 3 5; WasteBin 1.2 3.4 0; PanelLight 6 6 1`,
  deskBay: `WritingDesk 6 5 2; +Computer -0.6 0; +Phone 1.5 0.2; SwivelChair 6 2.4 0; FileCabinets 3.4 1.2 0; WallShelf 9.4 0 0 5.4;
    VisitorChair 4.6 8.4 2; VisitorChair 7.6 8.4 2; Whiteboard 0 6 3 4.6; StandingLamp 1.4 9.8 0; WasteBin 10 5 0;
    Ficus 10.4 1.4 0; AreaRug 6 5.6 0; PanelLight 6 6 1`,
  archiveRow: `LibraryShelf 2.6 0.9 0; LibraryShelf 7.4 0.9 0; FileCabinets 1.2 6.4 3; BoxPile 10.6 1.4 0;
    LibraryShelf 7.4 5.4 0; Trolley 7.4 9 0; +Parcel 0 0; Clock 0 6.4 3 7.4; BoxPile 1.6 10.8 3; Stool 4 4 0; PanelLight 6 7.6 1`,
  readingCorner: `Sofa 5 1.6 0; CoffeeTable 5 5.4 0; +Ledger -0.8 0; +Mug 1 0.2; LibraryShelf 0.9 6 3; StandingLamp 9.2 1.2 0;
    VisitorChair 5 8.8 2; FramedPicture 5 0 0 5; Ficus 1.5 10 0; RecordsRack 10 0 0 5; AreaRug 5.6 5.4 0; WarmPendant 5 5.4 0`,
  crateBay: `CrateStack 3.4 1.8 0; Pallet 9 2.2 0; +BoxPile 0 0; Trolley 1.6 7 3; +Toolbox 0 0; CableDrum 9.6 6.6 0; Crate 2 10.6 0;
    WallShelf 0 7 3 5; Extinguisher 7 0 0 4.4; NoticeBoard 3.4 0 0 6; HazardMat 6.6 5 0; PanelLight 6 6 1`,
  lockerRow: `Lockers 3 1 0; Lockers 8.7 1 0; WaitingBench 5.6 5.4 0; LaundryHamper 1.4 5 3; Hooks 0 9 3 5; WasteBin 1.2 11 0;
    Mirror 0 4.6 3 4; WorkMat 5.6 8 0; PanelLight 6 6 1`,
  kitchen: `KitchenUnit 4.4 1.3 0; SinkUnit 10.4 1.3 0; Fridge 1.4 4.4 3; WallCabinets 4.4 0 0 6.6; WallCabinets 10.4 0 0 6.6;
    DiningSet 7.4 7.8 0; WasteBin 1.2 7.2 0; PosterPair 0 9 3 5; WarmPendant 7.4 7.8 0; WorkMat 5.2 4 0`,
  sofaCorner: `Sofa 5 1.6 0; Sofa 1.6 7.2 3; CoffeeTable 6 6.4 0; +Mug -0.8 0; +Journal 0.8 0; StandingLamp 1.4 1.4 0; WallScreen 0 7.2 3 5;
    FramedPicture 5 0 0 5; WaterCooler 9.4 1.1 0; Ficus 11 1.6 0; AreaRug 6.4 6.6 0; WarmPendant 6 6.4 0`,
  switchBay: `SwitchGear 5 1.2 0; HazardMat 5 4.4 0; GaugePanel 0 6 3 4.6; ServerRack 10.8 1.5 0; Workbench 1.8 8 3;
    CableTray 5.6 2 0; CableDrum 9 9 1; Extinguisher 0 10.8 3 4.4; PanelLight 6 6 1`,
  generatorBay: `Generator 6 6 0; HazardMat 6 9.6 0; Manifold 4.4 1.2 0; FuelCell 9.4 1.4 0; FuelCell 11 4 0; PipeBank 0 6 3 5;
    GaugePanel 9 0 0 5.6; DuctRun 6 2 0; SafetyFence 1.2 8 3; PanelLight 6 6 1`,
  manifoldBay: `Manifold 4 1.3 0; Compressor 9.4 1.4 0; Pump 1.4 4.4 3; WaterTank 2.6 9 3; PipeBank 0 7 3 6; PipeBank 5 0 0 6;
    MopBucket 9.8 5 0; BoxPile 8.4 8.8 0; HazardMat 6.4 5.4 0; DuctRun 6 1.8 0; PanelLight 6 6 1`,
  toolBay: `Workbench 4 1.7 0; ToolBoard 9.4 0 0 5; ToolTower 9 1.3 0; Stool 4 4.4 0; SawnTimber 1.2 6.8 3;
    WallShelf 0 7 3 5.4; CableDrum 1.8 10.6 0; Pallet 8.6 8.4 0; +BoxPile 0 0; WorkMat 4.4 5 0; DuctRun 6 6 0; PanelLight 6 9 0`,
  checkIn: `CheckIn 6 6.2 0; SwivelChair 6 3.4 0; WallScreen 6 0 0 6.4; BaggageTrain 1.8 4 1; Luggage 2 9.4 0;
    Luggage 4.4 9.8 1; Ficus 10.6 1.4 0; Clock 10 0 0 7; WorkMat 6 9.6 0; PanelLight 6 6 1`,
  baggage: `BaggageTrain 4.6 5 0; Trolley 1.6 4 3; +Parcel 0 0; BoxPile 9.4 1.4 0; Pallet 9.4 6 0; +BoxPile 0 0; Luggage 2 8.6 0;
    Luggage 5 9 1; WallShelf 4 0 0 5; NoticeBoard 0 7 3 5; HazardMat 5 9.4 0; DuctRun 6 2 0; PanelLight 6 6 1`,
  // Open ground. Wall objects need a wall, so an open apron simply skips them.
  ambulanceBay: `Ambulance 6 6 0; ParkingBay 6 6 0; TrafficCone 2 2 0; TrafficCone 10 2 0; Gurney 1.9 7.4 0; Extinguisher 9 0 0 4.4;
    BumperRail 5 0 0 2.4; WallLight 4 0 0 7; WallLight 9 0 0 7; WheelStop 6 1.2 0`,
  garden: `Grove 5 4 0; GrassPatch 5.6 5.6 0; Hedge 4.6 10 0; Boulder 10 2.4 0; FlowerBox 10 6 1; Reeds 1.6 8 0; FlowerBox 10 10 1`,
  forecourt: `WaitingBench 5.4 1.6 0; LampPost 1.4 1.8 0; NoticeBoard 5.4 0 0 5; WasteBin 9.6 1.4 0; Planter 1.4 6 0; Planter 1.4 9 0;
    Hedge 6 10 0; GrassPatch 5.6 9 0`,
  delivery: `CrateStack 4 1.9 0; Pallet 9 2.2 0; +BoxPile 0 0; Trolley 1.6 6 3; BarrierGate 6 9.6 0; WheelStop 8 6 0; TrafficCone 10.6 6 0;
    WallLight 5 0 0 7; Service 9 0 0 5; HazardMat 6 5.6 0`,
  // Corridor sides are 4 studs deep and only have a back wall.
  hallTransport: `Gurney 4.4 2 1; IVStand 0.9 1.2 0; BumperRail 5.6 0 0 2.4; CareChart 9.6 0 0 5; Dispenser 1.4 0 0 4.4;
    FramedPicture 4.6 0 0 5.4; VisitorChair 9.6 1.2 0; PanelLight 6 2.4 0; CableTray 6 0.9 0`,
  hallLinen: `LinenCart 2.4 1.2 0; LaundryHamper 5.4 1.2 0; BumperRail 6 0 0 2.4; MopBucket 7.8 1 0; NoticeBoard 6 0 0 5;
    Extinguisher 10.6 0 0 4.4; WasteBin 9.8 1.1 0; PanelLight 6 2.4 0`,
  hallBench: `WaitingBench 4 1.2 0; Ficus 8.6 1 0; Handrail 6.4 0 0 3.9; PosterPair 4 0 0 5.4; WaterCooler 10.6 1 0; Clock 8.6 0 0 7;
    PanelLight 6 2.4 0; CableTray 6 0.9 0`,
  hallStore: `FileCabinets 3.6 1.1 0; WaitingBench 9 1.2 0; Handrail 6.4 0 0 5.4; WallScreen 8.6 0 0 6.4; KeyRack 3 0 0 7.4; PanelLight 6 2.4 0`,
} as const;
type Zone = keyof typeof zones;

type Concept = {
  /** Names of the areas above, or areas written out by a place design. */
  zones: string[];
  /** Open ground: no ceiling and no indoor furniture. */
  open?: boolean;
  /** Fills a corner that already holds a hiding place, pickup or landmark. */
  edge: string;
  /** Alternatives for walls without a door, straight ahead when entering. */
  focus: string[];
  floor: Ground;
};
/** Floor and walkway inlay. The walkway leads the eye from door to door. */
type Ground = {
  base: number[];
  aisle: number[];
  material: string;
  wall: number[];
  dado: number[];
};
const ground = (
  material: string,
  base: number[],
  aisle: number[],
  wall: number[],
  dado: number[],
): Ground => ({ material, base, aisle, wall, dado });
const vinyl = ground(
    "SmoothPlastic",
    [0.36, 0.45, 0.44],
    [0.52, 0.58, 0.54],
    [0.5, 0.58, 0.56],
    [0.2, 0.38, 0.38],
  ),
  marble = ground(
    "Marble",
    [0.42, 0.43, 0.42],
    [0.58, 0.57, 0.51],
    [0.58, 0.55, 0.47],
    [0.34, 0.24, 0.18],
  ),
  boards = ground(
    "WoodPlanks",
    [0.34, 0.24, 0.17],
    [0.44, 0.32, 0.22],
    [0.5, 0.46, 0.39],
    [0.24, 0.33, 0.31],
  ),
  screed = ground(
    "Concrete",
    [0.27, 0.29, 0.31],
    [0.37, 0.38, 0.38],
    [0.43, 0.44, 0.44],
    [0.28, 0.31, 0.35],
  ),
  plate = ground(
    "DiamondPlate",
    [0.24, 0.27, 0.3],
    [0.34, 0.37, 0.4],
    [0.36, 0.39, 0.42],
    [0.5, 0.38, 0.16],
  ),
  asphalt = ground(
    "Asphalt",
    [0.2, 0.22, 0.24],
    [0.45, 0.45, 0.42],
    [0.46, 0.34, 0.29],
    [0.3, 0.31, 0.32],
  );
const view = "TwinWindow 0 0 0 4.2; Radiator 0 0 0 0.8";
export const concepts: Record<string, Concept> = {
  care: {
    zones: ["bedBay", "bedBay", "washCorner", "nurseCorner"],
    edge: "BedPanel 7 0 0 5.4; VitalsStand 1.4 1.4 0; IVStand 4 1 0; Bedside 1.4 7 3; +Bouquet 0 0; CareChart 2.4 0 0 5; WallShelf 0 6 3 5; WasteBin 10.4 1.1 0; Dispenser 0 10 3 4.4; PanelLight 5 8 1",
    focus: [
      view + "; VisitorChair -2 1.4 0; Bedside 1 1.4 0; +Bouquet 0 0",
      "WallScreen 0 0 0 5.4; WaitingBench 0 1.4 0",
      "SinkUnit 0 1.3 0; Mirror 0 0 0 5.2; Dispenser 2.4 0 0 5",
    ],
    floor: vinyl,
  },
  rest: {
    zones: ["bedBay", "sofaCorner", "washCorner", "readingCorner"],
    edge: "Bedside 1.5 1.4 0; +Portrait 0 0; FramedPicture 5 0 0 5; CoatTree 10.4 1.2 0; StandingLamp 1.2 9 0; Hooks 0 6 3 5; Radiator 5 0 0 0.8; PanelLight 5 8 1",
    focus: [
      view + "; FlowerBox 0 1.6 0",
      "FramedPicture 0 0 0 5.4; Sofa 0 1.6 0",
    ],
    floor: boards,
  },
  sterile: {
    zones: ["surgeryBay", "scrubLine", "imaging", "nurseCorner"],
    edge: "InstrumentTable 2.2 1.3 0; WallCabinets 5 0 0 6.2; LinenCart 8 1.3 0; Dispenser 10.6 0 0 4.4; VitalsStand 1.2 6 3; GaugePanel 0 7 3 5; WasteBin 1.2 10 0; PanelLight 5 8 1",
    focus: [
      "LightBoard 0 0 0 4.8; InstrumentTable 0 1.4 0; Dispenser 3.8 0 0 4.4",
      "WallCabinets 0 0 0 6.2; LabBench 0 1.3 0",
    ],
    floor: vinyl,
  },
  supplies: {
    zones: ["medWall", "dispensary", "labCorner", "crateBay"],
    edge: "DrugShelf 2.4 1 0; WallShelf 6.6 0 0 5; BoxPile 6.8 1.3 0; Fridge 1.5 5 3; CareChart 10.4 0 0 5; WasteBin 10.4 1.1 0; PanelLight 5 8 1",
    focus: [
      "LabBench 0 1.4 0; WallCabinets 0 0 0 6.4",
      "Whiteboard 0 0 0 5; LinenCart 0 1.3 0",
    ],
    floor: vinyl,
  },
  waiting: {
    zones: ["seating", "refreshments", "frontDesk", "seating"],
    edge: "PosterPair 3 0 0 5; WaitingBench 4 1.3 0; Ficus 1.4 6 0; MagazineRack 9 0.8 0; NoticeBoard 0 7 3 5; WasteBin 1.2 10 0; PanelLight 5 8 1",
    focus: [
      "WallScreen 0 0 0 5; WaitingBench 0 1.4 0",
      "PosterPair 0 0 0 5.4; FlowerBox -2 0.8 0; FlowerBox 2 0.8 0",
    ],
    floor: marble,
  },
  study: {
    zones: ["deskBay", "archiveRow", "readingCorner", "archiveRow"],
    edge: "FileCabinets 4 1.2 0; WallShelf 4 0 0 6.6; BoxPile 9 1.3 0; Whiteboard 0 7 3 4.8; StandingLamp 1.2 10.6 0; Clock 9.4 0 0 7; PanelLight 5 8 1",
    focus: [
      "Whiteboard 0 0 0 5.8; FileCabinets 0 1.2 0",
      "LibraryShelf -1.8 0.8 0; Ficus 2.6 1.2 0; Clock 0 0 0 8.4",
    ],
    floor: boards,
  },
  storage: {
    zones: ["archiveRow", "crateBay", "lockerRow", "deskBay"],
    edge: "BoxPile 2.2 1.4 0; WallShelf 5.6 0 0 5; FileCabinets 7.6 1.2 0; Trolley 1.6 6 3; KeyRack 0 8 3 5; Extinguisher 0 10.6 3 4.4; PanelLight 5 8 1",
    focus: [
      "FileCabinets 0 1.2 0; WallShelf 0 0 0 7",
      "KeyRack 0 0 0 6; Trolley 0 1.4 0; +Parcel 0 0",
    ],
    floor: screed,
  },
  lounge: {
    zones: ["kitchen", "sofaCorner", "lockerRow", "readingCorner"],
    edge: "Hooks 3 0 0 5; WaterCooler 7 1 0; MagazineRack 10 0.8 0; PosterPair 0 7 3 5; Ficus 1.4 4 0; WasteBin 1.2 10 0; PanelLight 5 8 1",
    focus: [
      view + "; FlowerBox 0 1.6 0",
      "PosterPair 0 0 0 5.4; WaitingBench 0 1.4 0",
    ],
    floor: boards,
  },
  power: {
    zones: ["switchBay", "generatorBay", "manifoldBay", "toolBay"],
    edge: "Manifold 4 1.2 0; PipeBank 5 0 0 6; GaugePanel 0 7 3 5; FuelCell 9 1.3 0; MopBucket 1.2 9.8 0; DuctRun 6 2 0; PanelLight 5 8 1",
    focus: [
      "Manifold 0 1.2 0; GaugePanel 0 0 0 5.6",
      "VentFan 0 0 0 6.4; FuelCell -2.4 1.3 0; FuelCell 2.4 1.3 0; Extinguisher 0 0 0 3",
      "PipeBank 0 0 0 6.6; SupplyChest 0 1.3 0; +Toolbox 0 0",
    ],
    floor: plate,
  },
  industrial: {
    zones: ["toolBay", "crateBay", "generatorBay", "manifoldBay"],
    edge: "ToolTower 2 1.3 0; ToolBoard 7 0 0 5; BoxPile 7 1.3 0; PipeBank 0 6 3 7; Extinguisher 0 10.4 3 4.4; DuctRun 6 2 0; PanelLight 5 8 1",
    focus: [
      "ToolBoard 0 0 0 4.6; BaseUnit 0 1.3 0; +Toolbox 0 0",
      "PipeBank 0 0 0 6.6; CableDrum -2 1.6 0; BoxPile 2.2 1.3 0",
    ],
    floor: screed,
  },
  transit: {
    zones: ["lockerRow", "crateBay", "refreshments", "seating"],
    edge: "BoxPile 2 1.4 0; Extinguisher 5 0 0 4.4; Hooks 8 0 0 5; WaitingBench 1.4 7 3; PanelLight 5 8 1",
    focus: [
      "WaitingBench 0 1.4 0; NoticeBoard 0 0 0 5",
      "FramedPicture 0 0 0 5.4; FlowerBox 0 0.8 0",
    ],
    floor: vinyl,
  },
};
concepts.dispatch = {
  zones: ["checkIn", "seating", "baggage", "refreshments"],
  edge: "Luggage 2 1.4 0; WallScreen 5.6 0 0 5.6; WaitingBench 6 1.4 0; Ficus 1.4 6 0; NoticeBoard 0 8 3 5; PanelLight 5 8 1",
  focus: ["WallScreen 0 0 0 5.4; WaitingBench 0 1.4 0", view],
  floor: marble,
};
concepts.approach = {
  open: true,
  zones: ["ambulanceBay", "garden", "forecourt", "delivery"],
  edge: "Hedge 5 1.6 0; Planter 1.4 5 0; LampPost 1.4 9 0; GrassPatch 5.6 5.6 0",
  focus: [
    "Hedge -3.4 1.2 0; Hedge 3.4 1.2 0; WallLight 0 0 0 7",
    "FlowerBox -2.4 1 0; FlowerBox 2.4 1 0; PosterPair 0 0 0 5.4",
  ],
  floor: asphalt,
};
const corridor: Zone[] = [
  "hallTransport",
  "hallBench",
  "hallLinen",
  "hallStore",
];
const wear = "LooseSheets; CeilingDebris";
const worn =
  /abandon|verlassen|decay|verfallen|damaged|beschädigt|ruin|flooded|looted/i;

export type Entry = {
  model: string;
  u: number;
  v: number;
  turn: number;
  height?: number;
  on: boolean;
};
function parse(text: string): Entry[] {
  return text
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((s) => {
      const [name, u = "0", v = "0", turn = "0", height] = s.split(/\s+/);
      return {
        model: name.replace("+", ""),
        u: Number(u),
        v: Number(v),
        turn: Number(turn),
        height: height === undefined ? undefined : Number(height),
        on: name.startsWith("+"),
      };
    });
}
const custom = new WeakMap<Place, Concept>();
function designed(place: Place): Concept {
  let concept = custom.get(place);
  if (!concept) {
    const { material, ...tones } = place.floor;
    concept = {
      zones: place.zones,
      edge: place.edge,
      focus: place.focus,
      open: place.open,
      floor: {
        material,
        base: rgb(tones.base),
        aisle: rgb(tones.aisle),
        wall: rgb(tones.wall),
        dado: rgb(tones.dado),
      },
    };
    custom.set(place, concept);
  }
  return concept;
}
/** Concepts named by the groups of a room, in order. Own designs come first. */
function named(r: Room, places: Place[] = []): [string, Concept][] {
  return [...new Set(r.dressing?.groups)].flatMap((g) => {
    const own = places.find((p) => p.id === g);
    const concept = own
      ? designed(own)
      : Object.hasOwn(concepts, g)
        ? concepts[g]
        : undefined;
    return concept ? [[g, concept] as [string, Concept]] : [];
  });
}
/** The concept of a composed room, from its groups or stated purpose. */
export function conceptOf(r: Room, places?: Place[]) {
  if (r.dressing?.scheme !== "composed" || r.dressing.emptyReason) return;
  const concept = named(r, places)[0]?.[1];
  if ((r.kind === "yard") !== !!concept?.open) return;
  return concept;
}
/** What to place, in order. `arrange` decides what fits. */
export function compose(r: Room, seed: number, places?: Place[]) {
  const concept = conceptOf(r, places);
  if (!concept) return;
  const hall = r.kind === "hall";
  // A second group mixes in: intensive care borrows from the sterile side.
  const known = named(r, places).filter(([, c]) => !!c.open === !!concept.open);
  const list: string[] = hall ? corridor : concept.zones;
  const shift =
    (seed +
      (r.dressing!.variant ?? 0) +
      r.x * 5 +
      r.z * 3 +
      (r.floor ?? 0) +
      128) %
    4;
  // The first zone names the room and always comes first. The others and the
  // starting corner change from room to room.
  const rest = list.slice(1);
  const turn = (shift + (r.floor ?? 0) + 128) % rest.length;
  const own = [...rest.slice(turn), ...rest.slice(0, turn)];
  const lent = hall
    ? []
    : known.slice(1).flatMap(([, c]) => c.zones.slice(1, 3));
  const order = [
    ...new Set([list[0], ...own.flatMap((z, i) => [lent[i], z])]),
  ].filter((z) => z !== undefined);
  return {
    hall,
    zones: order.map((z, i) =>
      Object.hasOwn(zones, z)
        ? { name: z, entries: parse(zones[z as Zone]) }
        : { name: known[0][0] + i, entries: parse(z) },
    ),
    shift,
    // One finish per occupied corner, borrowed from the second group if there is one.
    edges: hall
      ? []
      : [concept.edge, known[1]?.[1].edge ?? concept.edge].map(parse),
    focus: hall ? [] : concept.focus.map(parse),
    marking: hall ? "GuideStripe" : undefined,
    wear:
      r.kind !== "yard" && worn.test(r.dressing!.condition ?? "")
        ? parse(wear).map((e) => e.model)
        : [],
  };
}
export function composedModels(
  r: Room,
  seed: number,
  places?: Place[],
): string[] {
  const plan = compose(r, seed, places);
  if (!plan) return [];
  return [
    ...new Set([
      ...plan.zones.flatMap((z) => z.entries.map((e) => e.model)),
      ...plan.edges.flat().map((e) => e.model),
      ...plan.focus.flat().map((e) => e.model),
      ...plan.wear,
      ...(plan.marking ? [plan.marking] : []),
    ]),
  ];
}
