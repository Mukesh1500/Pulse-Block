/**
 * Switch — Interactive floor switch supporting "toggle" and "pressure" modes.
 */
export class Switch {
  /**
   * @param {Object} options
   * @param {string} options.id
   * @param {number} options.x Grid column
   * @param {number} options.y Grid row
   * @param {"toggle" | "pressure"} [options.type="toggle"]
   * @param {string} [options.color="#00f0ff"]
   * @param {string[]} [options.targetIds=[]] Barrier IDs controlled by this switch
   */
  constructor({
    id,
    x,
    y,
    type = "toggle",
    color = "#00f0ff",
    targetIds = [],
    order = null,
    beatSensitive = false,
    openDurationBeats = null,
  }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.type = type;
    this.color = color;
    this.targetIds = [...targetIds];
    this.order = order; // Optional sequence step (1, 2, 3...)
    this.beatSensitive = Boolean(beatSensitive);
    this.openDurationBeats = openDurationBeats;
    this.active = false;
    this.animTimer = 0; // 0..1 activation ripple
  }

  triggerRipple() {
    this.animTimer = 1.0;
  }

  /**
   * Toggle switches flip on enter.
   * @returns {boolean} True if state changed.
   */
  onPlayerEnter() {
    if (this.type === "toggle") {
      this.active = !this.active;
      this.triggerRipple();
      return true;
    }
    if (this.type === "pressure" && !this.active) {
      this.active = true;
      this.triggerRipple();
      return true;
    }
    return false;
  }

  /**
   * Pressure switches deactivate when the player steps off.
   * @returns {boolean} True if state changed.
   */
  onPlayerLeave() {
    if (this.type === "pressure" && this.active) {
      this.active = false;
      this.triggerRipple();
      return true;
    }
    return false;
  }

  update(dt) {
    if (this.animTimer > 0) {
      this.animTimer = Math.max(0, this.animTimer - dt * 2.5);
    }
  }
}

/**
 * Barrier — Switch-controlled gate tile that opens when linked switch is active.
 */
export class Barrier {
  /**
   * @param {Object} options
   * @param {string} options.id
   * @param {number} options.x
   * @param {number} options.y
   * @param {string} [options.color="#ff2e97"]
   */
  constructor({ id, x, y, color = "#ff2e97", openDurationBeats = null }) {
    this.id = id;
    this.x = x;
    this.y = y;
    this.color = color;
    this.open = false;
    this.openDurationBeats = openDurationBeats;
    this.openUntilBeat = null;
  }
}
