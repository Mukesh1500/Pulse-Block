/**
 * Level 04: Pulse Chaos
 * 20 required target blocks (16 static + 4 moving) + 6 decoy blocks,
 * dynamic tempo changes (120 -> 140 -> 150 BPM), tighter ±100ms GOOD window,
 * ordered beat-sensitive switches, and timed barriers.
 */
export default Object.freeze({
  id: 4,
  name: "PULSE CHAOS",
  bpm: 120,
  goodWindowMs: 100, // Tighter GOOD timing window (±100ms)
  tempoChanges: [
    { atMeasure: 4, bpm: 140 }, // Beat 16
    { atMeasure: 8, bpm: 150 }, // Beat 32
  ],
  moveLimit: null,
  maxHealth: 3,
  requireAllBlocks: true,
  themeAccent: "#ffb703",
  briefing: "20 targets, 6 × decoys! Tight ±100ms window. Tempo shifts 120 -> 140 -> 150 BPM.",
  showPatternLegend: true,
  // Legend: 0=empty, 1=floor, 2=wall, 3=start, 4=goal, 5=static pulse block (16 static + 4 moving = 20)
  grid: [
    [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    [2, 3, 1, 5, 1, 5, 1, 5, 1, 5, 1, 2],
    [2, 1, 5, 1, 5, 1, 5, 1, 5, 1, 5, 2],
    [2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    [2, 5, 1, 5, 1, 1, 1, 5, 1, 5, 1, 2],
    [2, 1, 5, 1, 5, 1, 5, 1, 1, 1, 4, 2],
    [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  ],
  movingBlocks: [
    {
      moveMode: "horizontal",
      pattern: "every_second",
      assignedBeat: 0,
      path: [
        { x: 2, y: 3 },
        { x: 3, y: 3 },
      ],
    },
    {
      moveMode: "horizontal",
      pattern: "offbeat",
      assignedBeat: 1,
      path: [
        { x: 4, y: 3 },
        { x: 5, y: 3 },
      ],
    },
    {
      moveMode: "horizontal",
      pattern: "every_beat",
      assignedBeat: 2,
      path: [
        { x: 6, y: 3 },
        { x: 7, y: 3 },
      ],
    },
    {
      moveMode: "vertical",
      pattern: "offbeat",
      assignedBeat: 3,
      path: [
        { x: 10, y: 3 },
        { x: 10, y: 4 },
      ],
    },
  ],
  decoyBlocks: [
    { x: 1, y: 2, pattern: "every_beat" },
    { x: 4, y: 1, pattern: "every_second" },
    { x: 6, y: 1, pattern: "offbeat" },
    { x: 8, y: 1, pattern: "every_beat" },
    { x: 1, y: 5, pattern: "offbeat" },
    { x: 8, y: 5, pattern: "every_second" },
  ],
  switches: [
    {
      id: "sw-seq-1",
      x: 1,
      y: 3,
      type: "toggle",
      order: 1,
      beatSensitive: true,
      color: "#00f0ff",
      targetIds: ["bar-seq-1"],
    },
    {
      id: "sw-seq-2",
      x: 5,
      y: 4,
      type: "toggle",
      order: 2,
      openDurationBeats: 8,
      color: "#ffb703",
      targetIds: ["bar-timed-1"],
    },
  ],
  barriers: [
    {
      id: "bar-seq-1",
      x: 6,
      y: 4,
      color: "#00f0ff",
    },
    {
      id: "bar-timed-1",
      x: 9,
      y: 5,
      color: "#ffb703",
      openDurationBeats: 8,
    },
  ],
  metadata: {
    phase: "16",
    description: "20 target blocks, 6 decoys, ±100ms GOOD window, tempo shifts, and ordered/timed puzzles.",
  },
});
