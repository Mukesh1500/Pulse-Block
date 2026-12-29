/**
 * Level 01: Pulse Awakening
 * Guided starter stage containing 8 pulse blocks with forgiving tutorial mode.
 */
export default Object.freeze({
  id: 1,
  name: "PULSE AWAKENING",
  bpm: 80,
  moveLimit: null,      // Unlimited attempts in tutorial mode
  tutorialMode: true,
  requireAllBlocks: true,
  themeAccent: "#00f0ff",
  // Legend: 0=empty, 1=floor, 2=wall, 3=start, 4=goal, 5=pulse block (8 total)
  grid: [
    [2, 2, 2, 2, 2, 2, 2, 2, 2],
    [2, 3, 1, 5, 1, 5, 1, 5, 2],
    [2, 1, 2, 1, 2, 1, 2, 1, 2],
    [2, 5, 1, 1, 5, 1, 1, 5, 2],
    [2, 1, 2, 1, 2, 1, 2, 1, 2],
    [2, 5, 1, 1, 5, 1, 1, 4, 2],
    [2, 2, 2, 2, 2, 2, 2, 2, 2],
  ],
  metadata: {
    phase: "04",
    description: "Guided starter stage: break all 8 pulse blocks on the beat, then sync the exit node.",
  },
});
