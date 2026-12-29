import { TILE_TYPES } from "../config/gameConfig.js";

/**
 * Grid — Immutable-layout model representing the level's 2D tile matrix.
 */
export class Grid {
  /**
   * @param {number[][]} layout
   */
  constructor(layout) {
    this.rows = layout.length;
    this.cols = this.rows > 0 ? layout[0].length : 0;
    this.tiles = layout.map((row) => [...row]);

    this.startPosition = { x: 0, y: 0 };
    this.goalPosition = { x: 0, y: 0 };
    this._scanMarkers();
  }

  _scanMarkers() {
    for (let y = 0; y < this.rows; y += 1) {
      for (let x = 0; x < this.cols; x += 1) {
        const tile = this.tiles[y][x];
        if (tile === TILE_TYPES.START) {
          this.startPosition = { x, y };
        } else if (tile === TILE_TYPES.GOAL) {
          this.goalPosition = { x, y };
        }
      }
    }
  }

  inBounds(x, y) {
    return x >= 0 && y >= 0 && x < this.cols && y < this.rows;
  }

  getTile(x, y) {
    if (!this.inBounds(x, y)) return TILE_TYPES.EMPTY;
    return this.tiles[y][x];
  }

  isWalkable(x, y) {
    const tile = this.getTile(x, y);
    return tile !== TILE_TYPES.EMPTY && tile !== TILE_TYPES.WALL;
  }
}
