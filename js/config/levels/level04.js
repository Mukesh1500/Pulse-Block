/**
 * Level 04: Phase Shift
 */
export default Object.freeze({
  id: 4,
  name: "PHASE SHIFT",
  bpm: 120,
  tempoChanges: [
    { atMeasure: 4, bpm: 140 }, // Beat 16
    { atMeasure: 8, bpm: 150 }, // Beat 32
  ],
  moveLimit: null,
  maxHealth: 3,
  requireAllBlocks: true,
  themeAccent: "#ffb703",
  briefing: "Avoid hollow × DECOY blocks (-100 pts)! Tempo shifts: 120 -> 140 -> 150 BPM.",
  showPatternLegend: true,
  decoyBlocks: [
    { x: 3, y: 1, pattern: "every_beat" },
    { x: 6, y: 3, pattern: "offbeat" },
    { x: 2, y: 5, pattern: "every_second" },
  ],
  movingBlocks: [
    {
      moveMode: "horizontal",
      pattern: "every_second",
      assignedBeat: 0,
      path: [
        { x: 5, y: 1 },
        { x: 6, y: 1 },
      ],
    },
    {
      moveMode: "vertical",
      pattern: "offbeat",
      assignedBeat: 1,
      path: [
        { x: 7, y: 2 },
        { x: 7, y: 3 },
      ],
    },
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
      y: 3,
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
      x: 5,
      y: 4,
      color: "#00f0ff",
    },
    {
      id: "bar-timed-1",
      x: 6,
      y: 4,
      color: "#ffb703",
      openDurationBeats: 8,
    },
  ],
  grid: [
    [2, 2, 2, 2, 2, 2, 2, 2, 2],
    [2, 3, 1, 1, 2, 1, 1, 5, 2],
    [2, 2, 2, 1, 2, 1, 2, 1, 2],
    [2, 5, 1, 1, 1, 1, 2, 1, 2],
    [2, 1, 2, 2, 2, 1, 1, 1, 2],
    [2, 1, 1, 1, 1, 2, 2, 4, 2],
    [2, 2, 2, 2, 2, 2, 2, 2, 2],
  ],
  metadata: {
    phase: "01",
    description: "Zig-zag routing layout.",
  },
});
