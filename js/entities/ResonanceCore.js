/**
 * ResonanceCore — Final boss-like rhythm target spawned after all 24 Level 5 blocks are cleared.
 * Requires 8 rhythm-matched hits with alternating beat patterns and ±45ms / ±80ms timing.
 */
const CORE_PATTERNS = Object.freeze(["every_beat", "every_second", "offbeat", "every_beat"]);

export class ResonanceCore {
  /**
   * @param {Object} options
   * @param {number} options.x Grid column
   * @param {number} options.y Grid row
   * @param {number} [options.maxHp=8]
   */
  constructor({ x, y, maxHp = 8 }) {
    this.x = x;
    this.y = y;
    this.maxHp = maxHp;
    this.hp = maxHp;
    this.active = false;
    this.destroyed = false;
    this.shielded = false;
    this.shakeTimer = 0;
    this.perfectMs = 45;
    this.goodMs = 80;
  }

  get pattern() {
    const stage = this.maxHp - this.hp;
    return CORE_PATTERNS[stage % CORE_PATTERNS.length];
  }

  get stabilityRatio() {
    return this.maxHp > 0 ? this.hp / this.maxHp : 0;
  }

  get color() {
    const ratio = this.stabilityRatio;
    if (ratio > 0.65) return "#00f0ff";
    if (ratio > 0.4) return "#ffb703";
    if (ratio > 0.2) return "#ff2e97";
    return "#ff3b5c";
  }

  spawn() {
    this.active = true;
    this.destroyed = false;
    this.hp = this.maxHp;
    this.shielded = false;
  }

  takeHit() {
    if (!this.active || this.destroyed || this.shielded) return false;
    this.hp = Math.max(0, this.hp - 1);
    this.shakeTimer = 0.22;
    if (this.hp === 0) {
      this.destroyed = true;
      this.active = false;
    } else if (this.hp === Math.floor(this.maxHp / 2)) {
      // Mid-fight shield stage: requires activating any environmental switch to break shield
      this.shielded = true;
    }
    return true;
  }

  triggerShake() {
    this.shakeTimer = 0.2;
  }

  update(dt) {
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
  }
}
