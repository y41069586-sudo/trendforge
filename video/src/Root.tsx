import { Host, HOST_DURATION } from "./host/Host";
import { Cat, CAT_DURATION } from "./cat/Cat";
import { CakeThumb } from "./cake/Thumb";
import { DOG_DURATION, Dog } from "./dog/Dog";
import { CAKE_DURATION, Cake } from "./cake/Cake";
import { Keys, KEYS_DURATION } from "./keys/Keys";
import { Composition, type CalculateMetadataFunction } from "remotion";
import { Guide, GUIDE_DURATION, GUIDE_FPS } from "./guide/Guide";
import { GuideShort, SHORT_DURATION as GUIDE_SHORT_DURATION } from "./guide/GuideShort";
import { loadFonts } from "./fonts";
import { TWO_DURATION, TwoThings } from "./two/TwoThings";
import { ONE_DURATION, OneSentence } from "./one/OneSentence";
import { LAVA_DURATION, LavaObby } from "./lava/LavaObby";
import { HORROR_DURATION, HorrorGame } from "./horror/HorrorGame";
import { STEAL_DURATION, StealDragon } from "./steal/StealDragon";
import { FIRST_DURATION, FirstGame } from "./first/FirstGame";
import { VOLCANO_SECONDS, Volcano } from "./volcano/Volcano";
import { VolcanoThumb } from "./volcano/Thumb";
import { TRAIN_DURATION, TrainGame } from "./train/TrainGame";
import { AI_DURATION, CreateWithAi } from "./ai/CreateWithAi";
import { COUCH_DURATION, CatchMyCouch } from "./couch/CatchMyCouch";
import { STOP_DURATION, StopScripting } from "./stop/StopScripting";
import { KILL_DURATION, KillGame } from "./kill/KillGame";
import { UGLY_DURATION, UglyGame } from "./ugly/UglyGame";
import { AD_DURATION, WaitlistAd } from "./ad/WaitlistAd";
import { AD_FPS } from "./ad/kit";
import { THREE_DURATION, THREE_FPS, ThreeThings } from "./three/ThreeThings";
import { DANCE_DURATION, DANCE_FPS, DanceTower } from "./dance/DanceTower";
import { TOWN2_DURATION, TOWN2_FPS, Town2Preview } from "./town2/Town2Preview";
import { Town2 } from "./town2/Town2";
import { MONSTER_DURATION, MONSTER_FPS, MonsterAvatar, MonsterTown } from "./monster/MonsterTown";
import { FREEZE } from "./monster/MonsterStage";
import { HowTo3D } from "./howto/HowToStage";
import { HowTo } from "./howto/HowTo";
import { DURATION as HOWTO_DURATION, FPS as HOWTO_FPS } from "./howto/timing";
import { SHEET, Stick3D, StickSheet } from "./stickman/StickStage";
import { STICKMAN_DURATION, STICKMAN_FPS, Stickman } from "./stickman/Stickman";
import { DURATION as STICK_DURATION, FPS as STICK_FPS } from "./stickman/timing";
import { T_DIDNT } from "./monster/timing";
import { EXPLAINER_DURATION, EXPLAINER_FPS, Explainer } from "./explainer/Explainer";
import { SHORT_DURATION, SHORT_FPS, Short } from "./short/Short";
import { MONEY_FPS, MoneyShort, moneyDuration } from "./money/MoneyShort";
import { Launch } from "./Launch";
import { defaultLaunchProps, launchSchema, type LaunchProps } from "./schema";
import { DURATION, FPS } from "./timeline";

loadFonts();

const SIZES = {
  "16:9": { width: 1920, height: 1080 },
  "9:16": { width: 1080, height: 1920 },
} as const;

/** The `format` prop decides the canvas size – one composition, two outputs. */
const calculateMetadata: CalculateMetadataFunction<LaunchProps> = ({ props }) => ({
  ...SIZES[props.format],
  durationInFrames: DURATION,
  fps: FPS,
});

export function RemotionRoot() {
  const common = {
    component: Launch,
    durationInFrames: DURATION,
    fps: FPS,
    schema: launchSchema,
    calculateMetadata,
  } as const;
  return (
    <>
      {/* Generic entry for variants: pass --props, format decides the size */}
      <Composition id="Launch" {...common} {...SIZES["16:9"]} defaultProps={defaultLaunchProps} />
      {/* Convenience presets */}
      <Composition id="Launch-16x9" {...common} {...SIZES["16:9"]} defaultProps={{ ...defaultLaunchProps, format: "16:9" }} />
      <Composition id="Launch-9x16" {...common} {...SIZES["9:16"]} defaultProps={{ ...defaultLaunchProps, format: "9:16" }} />
      {/* TikTok waitlist ad, 60 fps. --props '{"url":"…"}' shows the waitlist URL under the CTA */}
      <Composition id="WaitlistAd" component={WaitlistAd} durationInFrames={AD_DURATION} fps={AD_FPS} width={1080} height={1920} defaultProps={{ url: "" }} />
      {/* TikTok "3 things before you build your next Roblox game", 30 s */}
      <Composition id="ThreeThings" component={ThreeThings} durationInFrames={THREE_DURATION} fps={THREE_FPS} width={1080} height={1920} />
      {/* TikTok "In this town" story with the trend dance, ~36 s */}
      <Composition id="DanceTower" component={DanceTower} durationInFrames={DANCE_DURATION} fps={DANCE_FPS} width={1080} height={1920} />
      <Composition id="HowTo" component={HowTo} durationInFrames={HOWTO_DURATION} fps={HOWTO_FPS} width={1080} height={1920} />
      <Composition id="HowToBlender" component={HowTo} durationInFrames={HOWTO_DURATION} fps={HOWTO_FPS} width={1080} height={1920} defaultProps={{ plates: true }} />
      <Composition id="Stickman" component={Stickman} durationInFrames={STICKMAN_DURATION} fps={STICKMAN_FPS} width={1080} height={1920} />
      <Composition id="StickmanBlender" component={Stickman} durationInFrames={STICKMAN_DURATION} fps={STICKMAN_FPS} width={1080} height={1920} defaultProps={{ plates: true }} />
      <Composition id="StickSheet" component={StickSheet} durationInFrames={SHEET.length} fps={STICK_FPS} width={1080} height={1920} />
      <Composition id="Stick3D" component={Stick3D} durationInFrames={STICK_DURATION} fps={STICK_FPS} width={1080} height={1920} />
      <Composition id="HowTo3D" component={HowTo3D} durationInFrames={HOWTO_DURATION} fps={HOWTO_FPS} width={1080} height={1920} />
      <Composition id="Town2-3D" component={Town2Preview} durationInFrames={TOWN2_DURATION} fps={TOWN2_FPS} width={1080} height={1920} />
      <Composition id="Town2" component={Town2} durationInFrames={TOWN2_DURATION} fps={TOWN2_FPS} width={1080} height={1920} />
      <Composition id="Town2Blender" component={Town2} durationInFrames={TOWN2_DURATION} fps={TOWN2_FPS} width={1080} height={1920} defaultProps={{ plate: "blender/town2-plate.mp4" }} />
      {/* 16:9 explainer, render with --scale=2 for 4K */}
      <Composition id="RisebrickExplainer" component={Explainer} durationInFrames={EXPLAINER_DURATION} fps={EXPLAINER_FPS} width={1920} height={1080} />
      <Composition id="RisebrickShort" component={Short} durationInFrames={SHORT_DURATION} fps={SHORT_FPS} width={1080} height={1920} />
      <Composition id="RobloxAiGuide" component={Guide} durationInFrames={GUIDE_DURATION} fps={GUIDE_FPS} width={1080} height={1920} />
      <Composition id="RobloxAiGuidePreview" component={Guide} durationInFrames={GUIDE_DURATION} fps={GUIDE_FPS} width={1080} height={1920} defaultProps={{ hideMascot: true }} />
      <Composition id="RobloxAiGuideShort" component={GuideShort} durationInFrames={GUIDE_SHORT_DURATION} fps={GUIDE_FPS} width={1080} height={1920} />
      <Composition id="MoneyEp1" component={MoneyShort} durationInFrames={moneyDuration("ep1")} fps={MONEY_FPS} width={1080} height={1920} defaultProps={{ episode: "ep1" }} />
      <Composition id="MonsterTown" component={MonsterTown} durationInFrames={MONSTER_DURATION} fps={MONSTER_FPS} width={1080} height={1920} />
      {/* Blender render as background plate (video/README.md, "Blender") */}
      <Composition id="MonsterTownBlender" component={MonsterTown} durationInFrames={MONSTER_DURATION} fps={MONSTER_FPS} width={1080} height={1920} defaultProps={{ plate: "blender/monster-plate.mp4" }} />
      <Composition id="MonsterTownBlenderNoMusic" component={MonsterTown} durationInFrames={MONSTER_DURATION} fps={MONSTER_FPS} width={1080} height={1920} defaultProps={{ plate: "blender/monster-plate.mp4", music: false }} />
      <Composition
        id="MonsterAvatarGiant"
        component={MonsterAvatar}
        durationInFrames={1}
        fps={MONSTER_FPS}
        width={1080}
        height={1080}
        defaultProps={{ at: FREEZE + 0.25, cam: { pos: [3, 16, 9] as [number, number, number], look: [0, 18, -7] as [number, number, number], fov: 46 } }}
      />
      <Composition
        id="MonsterAvatarHero"
        component={MonsterAvatar}
        durationInFrames={1}
        fps={MONSTER_FPS}
        width={1080}
        height={1080}
        defaultProps={{ at: T_DIDNT + 0.6, cam: { pos: [0.6, 6.0, -10] as [number, number, number], look: [0, 5.7, -5] as [number, number, number], fov: 40 } }}
      />
      <Composition id="TwoThings" component={TwoThings} durationInFrames={TWO_DURATION} fps={60} width={1080} height={1920} />
      <Composition id="OneSentence" component={OneSentence} durationInFrames={ONE_DURATION} fps={60} width={1080} height={1920} />
      <Composition id="LavaObby" component={LavaObby} durationInFrames={LAVA_DURATION} fps={60} width={1080} height={1920} />
      <Composition id="HorrorGame" component={HorrorGame} durationInFrames={HORROR_DURATION} fps={60} width={1080} height={1920} />
      <Composition id="StealDragon" component={StealDragon} durationInFrames={STEAL_DURATION} fps={60} width={1080} height={1920} />
      <Composition id="FirstGame" component={FirstGame} durationInFrames={FIRST_DURATION} fps={60} width={1080} height={1920} />
      <Composition id="Volcano" component={Volcano} durationInFrames={Math.round(VOLCANO_SECONDS * 60)} fps={60} width={1920} height={1080} />
      <Composition id="KeyboardEmpire" component={Keys} durationInFrames={KEYS_DURATION} fps={60} width={1920} height={1080} defaultProps={{ sound: true }} />
      <Composition id="CakeThumb" component={CakeThumb} durationInFrames={3} fps={30} width={1920} height={1080} />
      <Composition id="CakeStreet" component={Cake} durationInFrames={CAKE_DURATION} fps={60} width={1920} height={1080} defaultProps={{ sound: true }} />
      <Composition id="Cat" component={Cat} durationInFrames={CAT_DURATION} fps={60} width={1920} height={1080} defaultProps={{ sound: true, blur: 5 }} />
      <Composition id="Host" component={Host} durationInFrames={HOST_DURATION} fps={60} width={1920} height={1080} defaultProps={{ sound: true, blur: 5 }} />
      <Composition id="Dog" component={Dog} durationInFrames={DOG_DURATION} fps={60} width={1920} height={1080} defaultProps={{ sound: true }} />
      <Composition id="VolcanoThumb" component={VolcanoThumb} durationInFrames={4} fps={60} width={1920} height={1080} />
      <Composition id="TrainGame" component={TrainGame} durationInFrames={TRAIN_DURATION} fps={60} width={1080} height={1920} />
      <Composition id="CreateWithAi" component={CreateWithAi} durationInFrames={AI_DURATION} fps={60} width={1080} height={1920} />
      <Composition id="CatchMyCouch" component={CatchMyCouch} durationInFrames={COUCH_DURATION} fps={60} width={1080} height={1920} />
      <Composition id="StopScripting" component={StopScripting} durationInFrames={STOP_DURATION} fps={60} width={1080} height={1920} />
      <Composition id="KillGame" component={KillGame} durationInFrames={KILL_DURATION} fps={60} width={1080} height={1920} />
      <Composition id="UglyGame" component={UglyGame} durationInFrames={UGLY_DURATION} fps={60} width={1080} height={1920} />
    </>
  );
}
