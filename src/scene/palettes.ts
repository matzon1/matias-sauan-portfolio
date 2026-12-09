import { hex, ramp, type RGB } from "./color";

/**
 * Altitude is time of day: the valley is painted in morning light,
 * the rock band in afternoon gold and the summit snow in dusk alpenglow.
 * Ramps run darkest → lightest.
 */
export const RAMPS = {
  snowDusk: ramp("#3a2644", "#6c456c", "#a8668a", "#dc8f9e", "#f6c8be"),
  rockDusk: ramp("#21162b", "#3a2540", "#583452", "#7c4966", "#a5677c"),
  snowGold: ramp("#40405e", "#71708e", "#b2a8b8", "#ead2c0", "#fde8c6"),
  rockGold: ramp("#3a2c30", "#6a4c40", "#9a6e4c", "#c8945a", "#ecc07a"),
  scrub: ramp("#232c22", "#3a462e", "#5a6838", "#828e46", "#b0ac62"),
  forestFloor: ramp("#142019", "#1d3123", "#2a462b", "#3d5f33", "#587a3b"),
  meadow: ramp("#3b4a22", "#56682b", "#768834", "#9ea343", "#cbb651"),
  pine: ramp("#0e1a14", "#172c21", "#23402a", "#365a32", "#56793d"),
  water: ramp("#4f6878", "#6f8a96", "#9db1b7", "#c8d6d6", "#eef3ee"),
} as const;

export const FLOWERS = ramp("#e35a83", "#b0284a", "#f2c342", "#f6a6c4", "#e08a2a");

export const TRAIL = {
  dirt: ramp("#6f5136", "#b39468", "#d4b884"),
  scree: ramp("#7d6f73", "#c2b4a6", "#e2d6c6"),
  snow: ramp("#a07a92", "#f0d8d8", "#fff4ee"),
} as const;

export const BANK = ramp("#2c3424", "#4a4e3a", "#7a776a");

export interface SkyKey {
  at: number;
  bands: readonly RGB[];
  mountain: RGB;
}

/** Sky keyframes from morning (valley) to dusk (summit), top band first. */
export const SKY_KEYS: readonly SkyKey[] = [
  // Morning in the valley.
  { at: 0, bands: ["#7c94b2", "#8aa2bd", "#9bb0c7", "#afc0d1", "#c6d0d9"].map(hex), mountain: hex("#4d5c7e") },
  // Clear midday through the forest.
  { at: 0.32, bands: ["#2f6cbd", "#3b7cc9", "#4d8ed3", "#69a3dc", "#8fbbe3"].map(hex), mountain: hex("#3e5378") },
  // Golden hour on the rock band.
  { at: 0.66, bands: ["#5a74a6", "#8a8cb0", "#c89c9a", "#eab27e", "#f6cc84"].map(hex), mountain: hex("#5a4658") },
  // Sunset under the snowfields.
  { at: 0.88, bands: ["#6e5a8e", "#93668e", "#c07a8a", "#e29884", "#f2b482"].map(hex), mountain: hex("#4e3050") },
  // Dusk at the summit.
  { at: 1, bands: ["#7e507c", "#94608a", "#a96d90", "#bd7c95", "#d39098"].map(hex), mountain: hex("#47294a") },
];

export const SUN = hex("#fff3d6");
export const MOON = hex("#f7efec");
export const SNOW_WHITE = hex("#fbf4f2");
export const OUTLINE = hex("#1a1322");
