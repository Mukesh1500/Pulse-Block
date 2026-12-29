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
  requireAllBlocks: true,
  themeAccent: "#9d4edd",
  briefing: "Blocks move on the beat! Track their direction arrows and break them during their pulse.",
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
      // Horizontal patrol along row 1
      moveMode: "horizontal",
      assignedBeat: 0,
      path: [
        { x: 3, y: 1 },
        { x: 4, y: 1 },
        { x: 5, y: 1 },
        { x: 6, y: 1 },
      ],
    },
    {
      // Vertical patrol along col 8
      moveMode: "vertical",
      assignedBeat: 1,
      path: [
        { x: 8, y: 2 },
        { x: 8, y: 3 },
        { x: 8, y: 4 },
      ],
    },
    {
      // Predefined rectangular loop path in center arena
      moveMode: "path",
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
      // Horizontal patrol along row 5
      moveMode: "horizontal",
      assignedBeat: 3,
      path: [
        { x: 3, y: 5 },
        { x: 4, y: 5 },
        { x: 5, y: 5 },
        { x: 6, y: 5 },
      ],
    },
  ],
  metadata: {
    phase: "09",
    description: "Beat-synchronized horizontal, vertical, and looping pulse blocks at 120 BPM.",
  },
});
