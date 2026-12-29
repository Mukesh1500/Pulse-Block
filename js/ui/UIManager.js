import { GAME_STATES } from "../config/gameConfig.js";

/**
 * UIManager — Synchronizes DOM overlays, HUD readouts, and mobile touch controls.
 */
export class UIManager {
  constructor() {
    this.hud = document.getElementById("hud");
    this.hudLevel = document.getElementById("hud-level");
    this.hudLevelName = document.getElementById("hud-level-name");
    this.hudBpm = document.getElementById("hud-bpm");
    this.hudMoves = document.getElementById("hud-moves");

    this.overlays = {
      [GAME_STATES.MENU]: document.getElementById("overlay-menu"),
      [GAME_STATES.PAUSED]: document.getElementById("overlay-paused"),
      [GAME_STATES.LEVEL_COMPLETE]: document.getElementById("overlay-complete"),
      [GAME_STATES.GAME_OVER]: document.getElementById("overlay-gameover"),
    };

    this.touchControls = document.getElementById("touch-controls");
    this.levelSelect = document.getElementById("level-select");
    this.completeLevel = document.getElementById("complete-level");
    this.completeMoves = document.getElementById("complete-moves");
    this.gameOverReason = document.getElementById("gameover-reason");

    this._isTouchDevice =
      window.matchMedia("(pointer: coarse)").matches || "ontouchstart" in window;
  }

  buildLevelSelector(levels, activeIndex, onSelect) {
    this.levelSelect.innerHTML = "";
    levels.forEach((level, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = idx === activeIndex ? "level-pill active" : "level-pill";
      btn.textContent = String(level.id).padStart(2, "0");
      btn.title = `${level.name} (${level.bpm} BPM)`;
      btn.addEventListener("click", () => onSelect(idx));
      this.levelSelect.appendChild(btn);
    });
  }

  setActiveLevelPill(activeIndex) {
    const pills = this.levelSelect.querySelectorAll(".level-pill");
    pills.forEach((pill, idx) => {
      pill.classList.toggle("active", idx === activeIndex);
    });
  }

  bindActions({ onPlay, onPause, onResume, onRestart, onNextLevel, onMenu }) {
    document.getElementById("btn-play")?.addEventListener("click", onPlay);
    document.getElementById("btn-pause")?.addEventListener("click", onPause);
    document.getElementById("btn-resume")?.addEventListener("click", onResume);
    document.getElementById("btn-restart-pause")?.addEventListener("click", onRestart);
    document.getElementById("btn-menu-pause")?.addEventListener("click", onMenu);
    document.getElementById("btn-next-level")?.addEventListener("click", onNextLevel);
    document.getElementById("btn-restart-complete")?.addEventListener("click", onRestart);
    document.getElementById("btn-menu-complete")?.addEventListener("click", onMenu);
    document.getElementById("btn-retry")?.addEventListener("click", onRestart);
    document.getElementById("btn-menu-gameover")?.addEventListener("click", onMenu);
  }

  syncState(state, snapshot) {
    // Hide all overlays, then show the active one (if any)
    Object.values(this.overlays).forEach((el) => el?.classList.add("hidden"));
    if (this.overlays[state]) {
      this.overlays[state].classList.remove("hidden");
    }

    const showHud = state !== GAME_STATES.MENU;
    this.hud?.classList.toggle("hidden", !showHud);

    const showTouch = state === GAME_STATES.PLAYING && this._isTouchDevice;
    this.touchControls?.classList.toggle("hidden", !showTouch);

    this.updateHud(snapshot);

    if (state === GAME_STATES.LEVEL_COMPLETE) {
      this.completeLevel.textContent = String(snapshot.levelNumber).padStart(2, "0");
      this.completeMoves.textContent = String(snapshot.moves);
    }

    if (state === GAME_STATES.GAME_OVER && this.gameOverReason) {
      this.gameOverReason.textContent = snapshot.gameOverReason || "Out of moves.";
    }
  }

  updateHud(snapshot) {
    if (!snapshot) return;
    const lvl = String(snapshot.levelNumber).padStart(2, "0");
    const total = String(snapshot.totalLevels).padStart(2, "0");
    this.hudLevel.textContent = `${lvl} / ${total}`;
    this.hudLevelName.textContent = snapshot.levelName;
    this.hudBpm.textContent = `${snapshot.bpm} BPM`;
    this.hudMoves.textContent =
      typeof snapshot.moveLimit === "number"
        ? `${snapshot.moves} / ${snapshot.moveLimit}`
        : String(snapshot.moves);
  }
}
