/* One colour field per scene. "point" and "accent" colour the cloud. */
export const themes = {
  landscape: { bg: "#0b3b2c", ink: "#f3efdf", point: "#e9e6cf", accent: "#ff6b3d" },
  town: { bg: "#9fd6ee", ink: "#0a2233", point: "#17506c", accent: "#c42a14" },
  pages: { bg: "#5a1230", ink: "#ffeef2", point: "#f3b3c4", accent: "#ffd98a" },
  cat: { bg: "#f28c28", ink: "#1f1206", point: "#1f1206", accent: "#fff3c4" },
  crowd: { bg: "#d5dee3", ink: "#12222e", point: "#12222e", accent: "#d92b1c" },
  hand: { bg: "#ee6a5b", ink: "#240808", point: "#4a0d12", accent: "#fff6ea" },
  star: { bg: "#1d2c86", ink: "#f2f1ff", point: "#8fa0f0", accent: "#ffd23f" },
  graph: { bg: "#c9bdf2", ink: "#1d1140", point: "#3a2580", accent: "#c81e5b" },
  face: { bg: "#ffdc3a", ink: "#221a00", point: "#a86400", accent: "#221a00" },
  wave: { bg: "#0b3b2c", ink: "#f3efdf", point: "#e9e6cf", accent: "#ff6b3d" },
} as const;

export type SceneName = keyof typeof themes;
