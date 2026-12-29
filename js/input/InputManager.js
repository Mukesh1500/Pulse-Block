import { GAME_CONFIG } from "../config/gameConfig.js";

const KEY_TO_DIR = {
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
};

/**
 * InputManager — Unified keyboard + mobile touch (swipe & D-pad) input foundation.
 */
export class InputManager {
  constructor(canvas, touchContainer) {
    this.canvas = canvas;
    this.touchContainer = touchContainer;

    this._moveHandlers = new Set();
    this._actionHandlers = new Set();
    this._pauseHandlers = new Set();
    this._restartHandlers = new Set();
    this._confirmHandlers = new Set();

    this._touchStartX = 0;
    this._touchStartY = 0;
    this._trackingTouch = false;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onTouchStart = this._onTouchStart.bind(this);
    this._onTouchEnd = this._onTouchEnd.bind(this);
    this._onDpadClick = this._onDpadClick.bind(this);

    window.addEventListener("keydown", this._onKeyDown);
    if (this.canvas) {
      this.canvas.addEventListener("touchstart", this._onTouchStart, { passive: true });
      this.canvas.addEventListener("touchend", this._onTouchEnd, { passive: true });
    }
    if (this.touchContainer) {
      this.touchContainer.addEventListener("click", this._onDpadClick);
    }
  }

  onMove(handler) {
    this._moveHandlers.add(handler);
  }

  onAction(handler) {
    this._actionHandlers.add(handler);
  }

  onPause(handler) {
    this._pauseHandlers.add(handler);
  }

  onRestart(handler) {
    this._restartHandlers.add(handler);
  }

  onConfirm(handler) {
    this._confirmHandlers.add(handler);
  }

  _emitMove(dir) {
    for (const h of this._moveHandlers) h(dir);
  }

  _onKeyDown(event) {
    const dir = KEY_TO_DIR[event.code];
    if (dir) {
      event.preventDefault();
      this._emitMove(dir);
      return;
    }

    if (event.code === "Escape" || event.code === "KeyP") {
      event.preventDefault();
      for (const h of this._pauseHandlers) h();
      return;
    }

    if (event.code === "KeyR") {
      event.preventDefault();
      for (const h of this._restartHandlers) h();
      return;
    }

    if (event.code === "Space") {
      if (event.repeat) return; // Prevent held key spamming
      const targetTag = event.target?.tagName;
      if (targetTag === "BUTTON") return;
      event.preventDefault();
      for (const h of this._actionHandlers) h();
      return;
    }

    if (event.code === "Enter") {
      const targetTag = event.target?.tagName;
      if (targetTag === "BUTTON") return;
      event.preventDefault();
      for (const h of this._confirmHandlers) h();
    }
  }

  _onTouchStart(event) {
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    this._touchStartX = touch.clientX;
    this._touchStartY = touch.clientY;
    this._trackingTouch = true;
  }

  _onTouchEnd(event) {
    if (!this._trackingTouch || event.changedTouches.length === 0) return;
    this._trackingTouch = false;

    const touch = event.changedTouches[0];
    const dx = touch.clientX - this._touchStartX;
    const dy = touch.clientY - this._touchStartY;
    const threshold = GAME_CONFIG.swipeThresholdPx;

    if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;

    if (Math.abs(dx) > Math.abs(dy)) {
      this._emitMove(dx > 0 ? "right" : "left");
    } else {
      this._emitMove(dy > 0 ? "down" : "up");
    }
  }

  _onDpadClick(event) {
    if (event.target.closest("[data-action='break']")) {
      for (const h of this._actionHandlers) h();
      return;
    }
    const btn = event.target.closest("[data-dir]");
    if (!btn) return;
    this._emitMove(btn.dataset.dir);
  }

  destroy() {
    window.removeEventListener("keydown", this._onKeyDown);
    if (this.canvas) {
      this.canvas.removeEventListener("touchstart", this._onTouchStart);
      this.canvas.removeEventListener("touchend", this._onTouchEnd);
    }
    if (this.touchContainer) {
      this.touchContainer.removeEventListener("click", this._onDpadClick);
    }
  }
}
