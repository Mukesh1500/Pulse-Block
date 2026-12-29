/**
 * Global configuration for G0352: Pulse Blocks (Phase 01 Foundation).
 */

export const GAME_STATES = Object.freeze({
  MENU: "menu",
  PLAYING: "playing",
  PAUSED: "paused",
  LEVEL_COMPLETE: "level_complete",
  GAME_OVER: "game_over",
});

export const TILE_TYPES = Object.freeze({
  EMPTY: 0,      // Void / non-walkable space
  FLOOR: 1,      // Standard walkable grid cell
  WALL: 2,       // Solid neon obstacle
  START: 3,      // Player spawn cell
  GOAL: 4,       // Exit / sync target cell
  PULSE_NODE: 5, // Reserved visual marker for future rhythm mechanics
});

export const DIRECTIONS = Object.freeze({
  up:    Object.freeze({ dx: 0,  dy: -1 }),
  down:  Object.freeze({ dx: 0,  dy: 1 }),
  left:  Object.freeze({ dx: -1, dy: 0 }),
  right: Object.freeze({ dx: 1,  dy: 0 }),
});

export const GAME_CONFIG = Object.freeze({
  title: "G0352: Pulse Blocks",
  phase: "01",
  maxDeltaSeconds: 0.05,      // Clamp dt to avoid spiral/jumps on tab switch
  playerMoveDuration: 0.14,   // Smooth slide duration in seconds
  boardPaddingRatio: 0.1,     // Breathing room around the grid
  minTileSize: 28,
  maxTileSize: 88,
  swipeThresholdPx: 28,       // Minimum touch swipe distance
  rhythm: Object.freeze({
    perfectMs: 70,            // ±70ms for PERFECT
    goodMs: 150,              // ±150ms for GOOD
    scheduleAheadTime: 0.12,  // Lookahead window in seconds
    schedulerIntervalMs: 25,  // Scheduler timer interval
    masterVolume: 0.35,
  }),
  theme: Object.freeze({
    background: "#06070d",
    gridLine: "rgba(0, 240, 255, 0.16)",
    floorFill: "#0d1324",
    floorGlow: "rgba(0, 240, 255, 0.06)",
    wallFill: "#1a1230",
    wallStroke: "#9d4edd",
    startStroke: "rgba(0, 240, 255, 0.55)",
    goalCore: "#39ff14",
    goalGlow: "rgba(57, 255, 20, 0.55)",
    nodeCore: "#ff2e97",
    playerCore: "#00f0ff",
    playerAccent: "#ffffff",
    playerGlow: "rgba(0, 240, 255, 0.75)",
    judgementPerfect: "#39ff14",
    judgementGood: "#00f0ff",
    judgementMiss: "#ff3b5c",
  }),
});
