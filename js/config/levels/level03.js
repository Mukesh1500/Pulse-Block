/**
 * Level 03: Rhythm Rush
 * Introduces beat-synchronized moving pulse blocks (horizontal, vertical, predefined path)
 * at 120 BPM.
 */
export default Object.freeze({
  id: 3,
  name: "RHYTHM RUSH",
  bpm: 120,
  moveLimit: null,
  maxHealth: 3,
  requireAllBlocks: true,
  themeAccent: "#9d4edd",
  briefing: "Avoid red lasers & floor hazards! Amber marks the warning beat before activation.",
  // Legend: 0=empty, 1=floor, 2=wall, 3=start, 4=goal, 5=static pulse block
  grid: [
    [2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    [2, 3, 1, 1, 1, 1, 1, 1, 5, 2],
    [2, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    [2, 1, 2, 1, 1, 1, 1, 2, 1, 2],
    [2, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    [2, 5, 1, 1, 1, 1, 1, 1, 4, 2],
    [2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  ],
  movingBlocks: [
    {
      // Horizontal patrol along row 1 — pulses every beat
      moveMode: "horizontal",
      pattern: "every_beat",
      assignedBeat: 0,
      path: [
        { x: 3, y: 1 },
        { x: 4, y: 1 },
        { x: 5, y: 1 },
        { x: 6, y: 1 },
      ],
    },
    {
      // Vertical patrol along col 8 — pulses every second beat (1 & 3)
      moveMode: "vertical",
      pattern: "every_second",
      assignedBeat: 0,
      path: [
        { x: 8, y: 2 },
        { x: 8, y: 3 },
        { x: 8, y: 4 },
      ],
    },
    {
      // Predefined rectangular loop path in center arena — pulses on offbeats
      moveMode: "path",
      pattern: "offbeat",
      assignedBeat: 2,
      path: [
        { x: 3, y: 3 },
        { x: 4, y: 3 },
        { x: 5, y: 3 },
        { x: 5, y: 4 },
        { x: 4, y: 4 },
        { x: 3, y: 4 },
      ],
    },
    {
      // Horizontal patrol along row 5 — pulses every second beat (1 & 3)
      moveMode: "horizontal",
      pattern: "every_second",
      assignedBeat: 2,
      path: [
        { x: 3, y: 5 },
        { x: 4, y: 5 },
        { x: 5, y: 5 },
        { x: 6, y: 5 },
      ],
    },
  ],
  showPatternLegend: true,
  hazards: [
    {
      id: "laser-left",
      type: "laser",
      activeBeats: [1],
      cells: [
        { x: 2, y: 1 },
        { x: 2, y: 2 },
      ],
    },
    {
      id: "laser-right",
      type: "laser",
      activeBeats: [3],
      cells: [
        { x: 7, y: 4 },
        { x: 7, y: 5 },
      ],
    },
    {
      id: "tile-mid-a",
      type: "tile",
      activeBeats: [0, 2],
      cells: [{ x: 1, y: 3 }],
    },
    {
      id: "tile-mid-b",
      type: "tile",
      activeBeats: [2],
      cells: [{ x: 6, y: 3 }],
    },
  ],
  metadata: {
    phase: "11",
    description: "Beat-synchronized moving blocks, multiple rhythm patterns, and laser/floor hazards at 120 BPM.",
  },
});
