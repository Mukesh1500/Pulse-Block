/**
 * PulseBlock — Breakable rhythm block bound to a specific beat in the 4-beat bar.
 */
const BEAT_COLORS = Object.freeze([
  "#ff2e97", // Beat 1 (index 0)
  "#ffb703", // Beat 2 (index 1)
  "#9d4edd", // Beat 3 (index 2)
  "#00f0ff", // Beat 4 (index 3)
]);

export class PulseBlock {
  /**
   * @param {Object} options
   * @param {number} options.x Grid column
   * @param {number} options.y Grid row
   * @param {number} [options.assignedBeat=0] Beat index in 4-beat bar (0..3)
   * @param {string} [options.color] Optional custom neon color
   */
  constructor({
    x,
    y,
    assignedBeat = 0,
    color = null,
    locked = false,
    switchId = null,
    path = null,
    moveMode = null,
  }) {
    this.x = x;
    this.y = y;
    this.visualX = x;
    this.visualY = y;
    this.moveFromX = x;
    this.moveFromY = y;
    this.moveTimer = 0;
    this.moveDuration = 0.22; // Smooth slide duration in seconds

    this.assignedBeat = ((assignedBeat % 4) + 4) % 4;
    this.color = color || BEAT_COLORS[this.assignedBeat];
    this.alive = true;
    this.locked = Boolean(locked);
    this.switchId = switchId;
    this.shakeTimer = 0;

    // Optional predefined path for moving blocks (horizontal, vertical, or loop)
    this.path = Array.isArray(path) && path.length > 1 ? path.map((p) => ({ x: p.x, y: p.y })) : null;
    this.moveMode = moveMode;
    this.pathIndex = 0;
    this.pathDirection = 1; // 1 = forward, -1 = reverse (ping-pong for h/v)
    this.lastMoveBeat = -1;
  }

  get isMovingBlock() {
    return Boolean(this.path && this.path.length > 1);
  }

  /**
   * Computes the next path index without mutating state.
   */
  _getNextPathIndex() {
    if (!this.isMovingBlock) return this.pathIndex;
    if (this.moveMode === "path") {
      return (this.pathIndex + 1) % this.path.length;
    }
    let next = this.pathIndex + this.pathDirection;
    if (next >= this.path.length || next < 0) {
      next = this.pathIndex - this.pathDirection;
    }
    return Math.max(0, Math.min(next, this.path.length - 1));
  }

  /**
   * Returns unit direction vector { dx, dy } pointing toward the next beat step.
   */
  getNextDirection() {
    if (!this.isMovingBlock || !this.alive) return null;
    const nextPt = this.path[this._getNextPathIndex()];
    return {
      dx: Math.sign(nextPt.x - this.x),
      dy: Math.sign(nextPt.y - this.y),
    };
  }

  /**
   * Advances the block one step along its path synchronized to the musical beat.
   * Respects playable grid boundaries.
   */
  advanceOnBeat(beatIndex, grid = null) {
    if (!this.alive || !this.isMovingBlock) return;
    if (beatIndex <= this.lastMoveBeat) return;
    this.lastMoveBeat = beatIndex;

    let nextIndex;
    if (this.moveMode === "path") {
      nextIndex = (this.pathIndex + 1) % this.path.length;
    } else {
      nextIndex = this.pathIndex + this.pathDirection;
      if (nextIndex >= this.path.length || nextIndex < 0) {
        this.pathDirection *= -1;
        nextIndex = this.pathIndex + this.pathDirection;
      }
    }

    const candidate = this.path[nextIndex];
    if (grid && !grid.isWalkable(candidate.x, candidate.y)) {
      return; // Prevent moving outside playable area
    }

    this.moveFromX = this.visualX;
    this.moveFromY = this.visualY;
    this.pathIndex = nextIndex;
    this.x = candidate.x;
    this.y = candidate.y;
    this.moveTimer = 0;
  }

  /**
   * Returns true when this block is unlocked and its assigned beat matches the bar beat.
   * @param {number} beatInBar 0..3
   */
  isActiveOnBeat(beatInBar) {
    return (
      this.alive &&
      !this.locked &&
      this.assignedBeat === ((beatInBar % 4) + 4) % 4
    );
  }

  /**
   * Computes a normalized visual pulse (0..1) synchronized to the music.
   */
  getVisualPulse(beatState) {
    if (!this.alive || this.locked || !beatState?.isActive) return 0;
    if (this.isActiveOnBeat(beatState.beatInBar)) {
      return beatState.pulse;
    }
    // Anticipation glow during the last 18% of the beat immediately before this block's beat
    const nextBeat = (beatState.beatInBar + 1) % 4;
    if (nextBeat === this.assignedBeat && beatState.beatPhase > 0.82) {
      return ((beatState.beatPhase - 0.82) / 0.18) * 0.45;
    }
    return 0;
  }

  triggerShake() {
    this.shakeTimer = 0.18;
  }

  update(dt) {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }

    if (this.visualX !== this.x || this.visualY !== this.y) {
      this.moveTimer += dt;
      const t = Math.min(this.moveTimer / this.moveDuration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      this.visualX = this.moveFromX + (this.x - this.moveFromX) * eased;
      this.visualY = this.moveFromY + (this.y - this.moveFromY) * eased;
      if (t >= 1) {
        this.visualX = this.x;
        this.visualY = this.y;
      }
    }
  }

  destroy() {
    this.alive = false;
  }
}
