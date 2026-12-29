/**
 * Level 05: Final Resonance
 * Single-screen finale combining every mechanic from Levels 1–4:
 * 24 required target blocks (20 static + 4 moving), 4 decoy blocks,
 * ordered beat-sensitive switches, timed barrier, locked blocks, hazards,
 * 3 HP, strict 30 attack charges, ±100ms GOOD window, and 140 -> 150 -> 160 BPM.
 */
export default Object.freeze({
  id: 5,
  name: "FINAL RESONANCE",
  bpm: 140,
  goodWindowMs: 100,
  tempoChanges: [
    { atMeasure: 4, bpm: 150 }, // Beat 16
    { atMeasure: 8, bpm: 160 }, // Beat 32
  ],
  moveLimit: null,
  attackCharges: 40, // 24 standard blocks + 8 Resonance Core hits = 32 required (8-mistake buffer)
  maxHealth: 3,
  requireAllBlocks: true,
  hasResonanceCore: true,
  resonanceCorePos: { x: 6, y: 3 },
  resonanceCoreHp: 8,
  showPatternLegend: true,
  themeAccent: "#39ff14",
  briefing: "FINALE: 24 targets + Resonance Core (8 hits, ±45/±80ms). 40 charges, 140→160 BPM!",
  // Legend: 0=empty, 1=floor, 2=wall, 3=start, 4=goal, 5=static pulse block (20 static + 4 moving = 24)
  grid: [
    [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    [2, 3, 1, 5, 1, 5, 1, 5, 1, 5, 1, 5, 2],
    [2, 5, 1, 5, 1, 5, 1, 5, 1, 5, 1, 5, 2],
    [2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2],
    [2, 5, 1, 5, 1, 5, 1, 5, 1, 5, 1, 5, 2],
    [2, 1, 1, 5, 1, 5, 1, 5, 1, 1, 1, 4, 2],
    [2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  ],
  movingBlocks: [
    {
      moveMode: "horizontal",
      pattern: "every_beat",
      assignedBeat: 0,
      path: [
        { x: 2, y: 3 },
        { x: 3, y: 3 },
      ],
    },
    {
      moveMode: "horizontal",
      pattern: "every_second",
      assignedBeat: 0,
      path: [
        { x: 4, y: 3 },
        { x: 5, y: 3 },
      ],
    },
    {
      moveMode: "horizontal",
      pattern: "offbeat",
      assignedBeat: 2,
      path: [
        { x: 6, y: 3 },
        { x: 7, y: 3 },
      ],
    },
    {
      moveMode: "horizontal",
      pattern: "every_second",
      assignedBeat: 2,
      path: [
        { x: 8, y: 3 },
        { x: 9, y: 3 },
      ],
    },
  ],
  decoyBlocks: [
    { x: 2, y: 1, pattern: "every_beat" },
    { x: 6, y: 1, pattern: "offbeat" },
    { x: 10, y: 1, pattern: "every_second" },
    { x: 4, y: 5, pattern: "offbeat" },
  ],
  switches: [
    {
      id: "sw-final-1",
      x: 1,
      y: 3,
      type: "toggle",
      order: 1,
      beatSensitive: true,
      color: "#00f0ff",
      targetIds: ["bar-final-1"],
    },
    {
      id: "sw-final-2",
      x: 10,
      y: 3,
      type: "toggle",
      order: 2,
      openDurationBeats: 10,
      color: "#ffb703",
      targetIds: ["bar-final-2"],
    },
  ],
  barriers: [
    {
      id: "bar-final-1",
      x: 9,
      y: 5,
      color: "#00f0ff",
    },
    {
      id: "bar-final-2",
      x: 10,
      y: 5,
      color: "#ffb703",
      openDurationBeats: 10,
    },
  ],
  lockedBlocks: [
    { x: 11, y: 1, switchId: "sw-final-1" },
    { x: 11, y: 4, switchId: "sw-final-2" },
  ],
  hazards: [
    {
      id: "final-laser-1",
      type: "laser",
      activeBeats: [1],
      cells: [
        { x: 4, y: 1 },
        { x: 4, y: 2 },
      ],
    },
    {
      id: "final-laser-2",
      type: "laser",
      activeBeats: [3],
      cells: [
        { x: 8, y: 4 },
        { x: 8, y: 5 },
      ],
    },
    {
      id: "final-tile-1",
      type: "tile",
      activeBeats: [0, 2],
      cells: [{ x: 11, y: 3 }],
    },
  ],
  metadata: {
    phase: "17",
    description: "Final stage combining all mechanics at 140–160 BPM with 24 targets and 30 charges.",
  },
});
