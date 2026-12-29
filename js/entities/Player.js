import { GAME_CONFIG } from "../config/gameConfig.js";

/**
 * Player — Grid-based player sprite with smooth interpolated movement and bump feedback.
 */
export class Player {
  constructor(startX = 0, startY = 0) {
    this.gridX = startX;
    this.gridY = startY;
    this.visualX = startX;
    this.visualY = startY;

    this.moveFromX = startX;
    this.moveFromY = startY;
    this.moveToX = startX;
    this.moveToY = startY;
    this.moveTimer = 0;
    this.moveDuration = GAME_CONFIG.playerMoveDuration;
    this.isMoving = false;

    this.bumpX = 0;
    this.bumpY = 0;
    this.bumpTimer = 0;
  }

  reset(x, y) {
    this.gridX = x;
    this.gridY = y;
    this.visualX = x;
    this.visualY = y;
    this.moveFromX = x;
    this.moveFromY = y;
    this.moveToX = x;
    this.moveToY = y;
    this.moveTimer = 0;
    this.isMoving = false;
    this.bumpX = 0;
    this.bumpY = 0;
    this.bumpTimer = 0;
  }

  moveTo(targetX, targetY) {
    this.moveFromX = this.gridX;
    this.moveFromY = this.gridY;
    this.moveToX = targetX;
    this.moveToY = targetY;
    this.gridX = targetX;
    this.gridY = targetY;
    this.moveTimer = 0;
    this.isMoving = true;
  }

  bump(dx, dy) {
    this.bumpX = dx * 0.18;
    this.bumpY = dy * 0.18;
    this.bumpTimer = 0.12;
  }

  /**
   * Advances animation state.
   * @param {number} dt Delta time in seconds.
   * @returns {boolean} True on the frame a move finishes.
   */
  update(dt) {
    let completedMove = false;

    if (this.isMoving) {
      this.moveTimer += dt;
      const t = Math.min(this.moveTimer / this.moveDuration, 1);
      // Smooth cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      this.visualX = this.moveFromX + (this.moveToX - this.moveFromX) * eased;
      this.visualY = this.moveFromY + (this.moveToY - this.moveFromY) * eased;

      if (t >= 1) {
        this.visualX = this.moveToX;
        this.visualY = this.moveToY;
        this.isMoving = false;
        completedMove = true;
      }
    }

    if (this.bumpTimer > 0) {
      this.bumpTimer = Math.max(0, this.bumpTimer - dt);
      if (this.bumpTimer === 0) {
        this.bumpX = 0;
        this.bumpY = 0;
      }
    }

    return completedMove;
  }
}
