/**
 * GameLoop — Fixed-cap requestAnimationFrame loop with delta time.
 */
export class GameLoop {
  /**
   * @param {Object} options
   * @param {(dt: number, elapsed: number) => void} options.onUpdate
   * @param {(dt: number, elapsed: number) => void} options.onRender
   * @param {number} [options.maxDeltaSeconds=0.05]
   */
  constructor({ onUpdate, onRender, maxDeltaSeconds = 0.05 }) {
    this.onUpdate = onUpdate;
    this.onRender = onRender;
    this.maxDeltaSeconds = maxDeltaSeconds;

    this.rafId = null;
    this.lastTime = 0;
    this.elapsed = 0;
    this.running = false;
    this._tick = this._tick.bind(this);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.rafId = requestAnimationFrame(this._tick);
  }

  stop() {
    if (!this.running) return;
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  _tick(now) {
    if (!this.running) return;

    const rawDt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    const dt = Math.min(Math.max(rawDt, 0), this.maxDeltaSeconds);
    this.elapsed += dt;

    this.onUpdate(dt, this.elapsed);
    this.onRender(dt, this.elapsed);

    this.rafId = requestAnimationFrame(this._tick);
  }
}
