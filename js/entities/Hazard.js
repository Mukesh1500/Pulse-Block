/**
 * Hazard — Beat-synchronized environmental hazard ("laser" beam or "tile" trap).
 */
export class Hazard {
  /**
   * @param {Object} options
   * @param {string} options.id
   * @param {"laser" | "tile"} options.type
   * @param {Array<{x: number, y: number}>} options.cells Occupied grid cells
   * @param {number[]} [options.activeBeats=[0]] Bar beat indices (0..3) when active
   * @param {string} [options.color="#ff3b5c"]
   */
  constructor({ id, type = "tile", cells = [], activeBeats = [0], color = "#ff3b5c" }) {
    this.id = id;
    this.type = type;
    this.cells = cells.map((c) => ({ x: c.x, y: c.y }));
    this.activeBeats = [...activeBeats].map((b) => ((b % 4) + 4) % 4);
    this.color = color;
  }

  /**
   * Returns true when this hazard is actively damaging on the given bar beat.
   * @param {number} beatInBar 0..3
   */
  isActive(beatInBar) {
    const b = ((beatInBar % 4) + 4) % 4;
    return this.activeBeats.includes(b);
  }

  /**
   * Returns true on the beat immediately before activation (visual warning).
   * @param {number} beatInBar 0..3
   */
  isWarning(beatInBar) {
    const b = ((beatInBar % 4) + 4) % 4;
    if (this.isActive(b)) return false;
    const nextBeat = (b + 1) % 4;
    return this.activeBeats.includes(nextBeat);
  }

  /**
   * Checks whether grid cell (x, y) lies inside this hazard.
   */
  contains(x, y) {
    return this.cells.some((c) => c.x === x && c.y === y);
  }
}
