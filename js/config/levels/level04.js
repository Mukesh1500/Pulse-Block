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
  briefing: "Tempo shifts from 120 -> 140 -> 150 BPM on measure boundaries!",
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
