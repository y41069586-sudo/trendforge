import { AbsoluteFill, useVideoConfig } from "remotion";

export interface CameraState {
  /** Focus point in "world" (UI) coordinates */
  x: number;
  y: number;
  /** 1 = whole world fits the frame (with margin) */
  zoom: number;
  /** degrees */
  rotate: number;
  /** px, CSS blur applied to the whole world */
  blur?: number;
}

/**
 * Virtual camera. Everything inside lives in a fixed-size "world"; the camera
 * maps the focus point to the frame centre and applies zoom + rotation, so
 * zooms behave like real camera moves in both 16:9 and 9:16.
 */
export function Camera({
  state,
  worldWidth,
  worldHeight,
  margin = 0.92,
  children,
}: {
  state: CameraState;
  worldWidth: number;
  worldHeight: number;
  margin?: number;
  children: React.ReactNode;
}) {
  const { width, height } = useVideoConfig();
  const fit = Math.min(width / worldWidth, height / worldHeight) * margin;
  const scale = fit * state.zoom;
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          top: 0,
          width: worldWidth,
          height: worldHeight,
          transformOrigin: "0 0",
          transform: `translate(${width / 2}px, ${height / 2}px) rotate(${state.rotate}deg) scale(${scale}) translate(${-state.x}px, ${-state.y}px)`,
          filter: state.blur ? `blur(${state.blur / scale}px)` : undefined,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
}
