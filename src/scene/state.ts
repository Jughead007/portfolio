/* Values the page controls write and the render loop reads every frame. */
export type MapLayer = "Buildings" | "Roads" | "Land cover";
export type DocStep = "Read" | "Split" | "Summarise";
export type Gesture = "Open palm" | "Fist" | "Peace" | "Pointing";

export const sceneState = {
  layer: "Buildings" as MapLayer,
  step: "Read" as DocStep,
  gesture: "Open palm" as Gesture,
  rating: 4,
  sentiment: 1,
  paused: false,
  onCount: null as null | ((entered: number, left: number) => void),
};
