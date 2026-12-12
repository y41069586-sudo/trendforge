import { Composition, type CalculateMetadataFunction } from "remotion";
import { loadFonts } from "./fonts";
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
    </>
  );
}
