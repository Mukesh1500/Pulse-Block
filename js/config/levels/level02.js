/**
 * Level 02: Switch Synchronization
 * Combines interactive toggle & pressure floor switches with linked barriers at 100 BPM.
 */
export default Object.freeze({
  id: 2,
  name: "SWITCH SYNCHRONIZATION",
  bpm: 100,
  moveLimit: 40,
  requireAllBlocks: true,
  themeAccent: "#ff2e97",
  // Legend: 0=empty, 1=floor, 2=wall, 3=start, 4=goal, 5=pulse block
  grid: [
    [2, 2, 2, 2, 2, 2, 2, 2, 2],
    [2, 3, 1, 1, 2, 1, 5, 1, 2],
    [2, 1, 5, 1, 1, 1, 2, 1, 2],
    [2, 1, 2, 2, 2, 1, 2, 1, 2],
    [2, 1, 1, 5, 1, 1, 1, 4, 2],
    [2, 2, 2, 2, 2, 2, 2, 2, 2],
  ],
  switches: [
    {
      id: "sw-toggle-1",
      x: 1,
      y: 4,
      type: "toggle",
      color: "#00f0ff",
      targetIds: ["bar-1"],
    },
    {
      id: "sw-pressure-1",
      x: 5,
      y: 2,
      type: "pressure",
      color: "#ffb703",
      targetIds: ["bar-2"],
    },
  ],
  barriers: [
    {
      id: "bar-1",
      x: 4,
      y: 2,
      color: "#00f0ff",
    },
    {
      id: "bar-2",
      x: 6,
      y: 4,
      color: "#ffb703",
    },
  ],
  metadata: {
    phase: "05",
    description: "Use toggle and pressure switches to open linked barriers and clear the sector.",
  },
});
