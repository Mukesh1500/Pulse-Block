/**
 * Level 01: Ignition
 * Simple introductory 7x5 grid to verify movement, walls, and goal sync.
 */
export default Object.freeze({
  id: 1,
  name: "IGNITION",
  bpm: 100,
  moveLimit: 24,
  themeAccent: "#00f0ff",
  // Legend: 0=empty, 1=floor, 2=wall, 3=start, 4=goal, 5=pulse node
  grid: [
    [2, 2, 2, 2, 2, 2, 2],
    [2, 3, 1, 1, 5, 1, 2],
    [2, 1, 2, 1, 2, 1, 2],
    [2, 1, 1, 1, 1, 4, 2],
    [2, 2, 2, 2, 2, 2, 2],
  ],
  metadata: {
    phase: "01",
    description: "Baseline grid navigation sector.",
  },
});
