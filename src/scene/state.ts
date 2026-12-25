export type MapLayer = "Buildings" | "Roads" | "Land cover";
export type Gesture = "Open palm" | "Fist" | "Peace" | "Pointing";

/* Values the page controls write and the drawing loop reads every frame. */
export const sceneState = {
  layer: "Buildings" as MapLayer,
  gesture: "Open palm" as Gesture,
  rating: 4,
  sentiment: 1,
  paused: false,
  onCount: null as null | ((entered: number, left: number) => void),
};

/* Clouds that are resting listen here so a control can wake them. */
export const listeners = new Set<() => void>();

export const updateScene = (patch: Partial<typeof sceneState>) => {
  Object.assign(sceneState, patch);
  listeners.forEach((wake) => wake());
};
