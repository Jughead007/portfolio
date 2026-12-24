/* Values the page controls write and the render loop reads every frame. */
export type Gesture = "Open palm" | "Fist" | "Peace" | "Pointing";

export const sceneState = {
  gesture: "Open palm" as Gesture,
  rating: 4,
  sentiment: 1,
  paused: false,
  onCount: null as null | ((entered: number, left: number) => void),
};
