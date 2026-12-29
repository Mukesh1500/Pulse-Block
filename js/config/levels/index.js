import level01 from "./level01.js";
import level02 from "./level02.js";
import level03 from "./level03.js";
import level04 from "./level04.js";
import level05 from "./level05.js";

/**
 * Reusable level registry for G0352: Pulse Blocks.
 */
export const LEVELS = Object.freeze([
  level01,
  level02,
  level03,
  level04,
  level05,
]);

export function getLevelByIndex(index) {
  const safeIndex = Math.max(0, Math.min(index, LEVELS.length - 1));
  return LEVELS[safeIndex];
}
