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
  constructor({ x, y, assignedBeat = 0, color = null, locked = false, switchId = null }) {
    this.x = x;
    this.y = y;
    this.assignedBeat = ((assignedBeat % 4) + 4) % 4;
    this.color = color || BEAT_COLORS[this.assignedBeat];
    this.alive = true;
    this.locked = Boolean(locked);
    this.switchId = switchId;
    this.shakeTimer = 0;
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
  }

  destroy() {
    this.alive = false;
  }
}
