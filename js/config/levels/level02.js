/**
 * Level 02: Switch Synchronization
 * Single-screen stage with 12 pulse blocks, 3 environmental switches in sequence,
 * 3 linked barriers, locked blocks, and 15 attack charges (3-mistake buffer).
 */
export default Object.freeze({
  id: 2,
  name: "SWITCH SYNCHRONIZATION",
  bpm: 100,
  moveLimit: null,      // Strict resource cap is attackCharges (15)
  attackCharges: 15,
  requireAllBlocks: true,
  themeAccent: "#ff2e97",
  briefing: "Step on T/P switches in sequence to open barriers & unlock blocks. 15 charges for 12 targets.",
  // Legend: 0=empty, 1=floor, 2=wall, 3=start, 4=goal, 5=pulse block (12 total)
  grid: [
    [2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
    [2, 3, 1, 5, 1, 5, 2, 5, 1, 2],
    [2, 1, 5, 1, 5, 1, 1, 1, 5, 2],
    [2, 1, 2, 1, 2, 1, 2, 5, 1, 2],
    [2, 1, 5, 1, 5, 1, 5, 1, 5, 2],
    [2, 1, 1, 5, 1, 1, 1, 1, 4, 2],
    [2, 2, 2, 2, 2, 2, 2, 2, 2, 2],
  ],
  switches: [
    {
      id: "sw-toggle-1",
      x: 1,
      y: 5,
      type: "toggle",
      color: "#00f0ff",
      targetIds: ["bar-1"],
    },
    {
      id: "sw-toggle-2",
      x: 4,
      y: 5,
      type: "toggle",
      color: "#9d4edd",
      targetIds: ["bar-3"],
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
      x: 6,
      y: 2,
      color: "#00f0ff",
    },
    {
      id: "bar-3",
      x: 5,
      y: 3,
      color: "#9d4edd",
    },
    {
      id: "bar-2",
      x: 7,
      y: 5,
      color: "#ffb703",
    },
  ],
  // Pulse blocks locked until their linked switch is active
  lockedBlocks: [
    {
      x: 7,
      y: 1,
      switchId: "sw-toggle-1",
    },
    {
      x: 3,
      y: 5,
      switchId: "sw-toggle-2",
    },
  ],
  metadata: {
    phase: "08",
    description: "Activate 3 switches in sequence, break all 12 pulse blocks within 15 charges, and exit.",
  },
});
